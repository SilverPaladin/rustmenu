use laravel::model::create;
use laravel::testing::prelude::*;

use app::models::{Collection, Column, Item, Screen, User};

async fn user() -> laravel::Result<User> {
    User::factory().create().await
}

async fn graph() -> laravel::Result<(Screen, Collection, Column, Item)> {
    let screen = create!(Screen { name: "Front Counter" }).await?;
    let collection = create!(Collection { name: "Beast Mode" }).await?;
    let column = create!(Column {
        screen: &screen,
        collection_id: Some(collection.id),
        name: "Left",
    })
    .await?;
    let item = create!(Item {
        collection: &collection,
        name: "Blue Razz",
    })
    .await?;
    Ok((screen, collection, column, item))
}

#[laravel::test]
async fn guests_are_redirected_from_the_dashboard_but_the_viewer_is_public(app: Application) -> laravel::Result<()> {
    app.get("/dashboard").await.assert_redirect();
    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Viewer/Index");

    Ok(())
}

#[laravel::test]
async fn users_can_manage_screens_columns_collections_and_items(app: Application) -> laravel::Result<()> {
    let user = user().await?;

    app.post("/screens")
        .acting_as(&user)
        .form([("name", "Main Screen")])
        .await
        .assert_redirect();
    app.assert_database_has("screens", json!({"name": "Main Screen"})).await;

    let screen = Screen::query()
        .filter(Screen::name.eq("Main Screen"))
        .first_or_fail()
        .await?;
    let collection = create!(Collection { name: "Disposables" }).await?;

    app.post(format!("/screens/{}/columns", screen.id))
        .acting_as(&user)
        .form([
            ("name", "Center".to_string()),
            ("collection_id", collection.id.to_string()),
        ])
        .await
        .assert_redirect();
    app.assert_database_has(
        "columns",
        json!({
            "screen_id": screen.id,
            "collection_id": collection.id,
            "name": "Center",
        }),
    )
    .await;

    app.post(format!("/collections/{}/items", collection.id))
        .acting_as(&user)
        .form([("name", "Watermelon Ice")])
        .await
        .assert_redirect();
    app.assert_database_has(
        "items",
        json!({"collection_id": collection.id, "name": "Watermelon Ice", "active": true}),
    )
    .await;

    let item = Item::query()
        .filter(Item::name.eq("Watermelon Ice"))
        .first_or_fail()
        .await?;
    app.patch(format!("/items/{}", item.id))
        .acting_as(&user)
        .json(json!({"active": false}))
        .await
        .assert_redirect();
    app.assert_database_has("items", json!({"id": item.id, "active": false}))
        .await;

    Ok(())
}

#[laravel::test]
async fn users_can_reorder_collection_items(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    let collection = create!(Collection { name: "Beast Mode" }).await?;
    let first = create!(Item {
        collection: &collection,
        name: "First",
        sort_order: 0,
    })
    .await?;
    let second = create!(Item {
        collection: &collection,
        name: "Second",
        sort_order: 1,
    })
    .await?;
    let third = create!(Item {
        collection: &collection,
        name: "Third",
        sort_order: 2,
    })
    .await?;

    app.patch(format!("/collections/{}/items/order", collection.id))
        .acting_as(&user)
        .json(json!({"item_ids": [third.id, first.id, second.id]}))
        .await
        .assert_redirect();

    let items = Item::query()
        .filter(Item::collection_id.eq(collection.id))
        .order_by(Item::sort_order)
        .get()
        .await?;
    assert_eq!(
        items.iter().map(|item| item.id).collect::<Vec<_>>(),
        vec![third.id, first.id, second.id]
    );
    assert_eq!(
        items.iter().map(|item| item.sort_order).collect::<Vec<_>>(),
        vec![0, 1, 2]
    );

    Ok(())
}

#[laravel::test]
async fn item_order_must_match_the_collection(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    let collection = create!(Collection { name: "Beast Mode" }).await?;
    let other_collection = create!(Collection { name: "Other" }).await?;
    let item = create!(Item {
        collection: &collection,
        name: "First",
        sort_order: 0,
    })
    .await?;
    let foreign_item = create!(Item {
        collection: &other_collection,
        name: "Foreign",
        sort_order: 0,
    })
    .await?;

    app.patch(format!("/collections/{}/items/order", collection.id))
        .json(json!({"item_ids": [item.id]}))
        .await
        .assert_unauthorized();

    app.patch(format!("/collections/{}/items/order", collection.id))
        .acting_as(&user)
        .json(json!({"item_ids": [item.id, foreign_item.id]}))
        .await
        .assert_unprocessable();
    app.assert_database_has("items", json!({"id": item.id, "sort_order": 0}))
        .await;
    app.assert_database_has("items", json!({"id": foreign_item.id, "sort_order": 0}))
        .await;

    Ok(())
}

#[laravel::test]
async fn deleting_a_screen_cascades_its_columns(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    let (screen, _collection, column, _item) = graph().await?;

    app.delete(format!("/screens/{}", screen.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    app.assert_database_missing("screens", json!({"id": screen.id})).await;
    app.assert_database_missing("columns", json!({"id": column.id})).await;

    Ok(())
}

#[laravel::test]
async fn deleting_a_collection_deletes_items_and_unassigns_columns(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    let (_screen, collection, column, item) = graph().await?;

    app.delete(format!("/collections/{}", collection.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    app.assert_database_missing("collections", json!({"id": collection.id}))
        .await;
    app.assert_database_missing("items", json!({"id": item.id})).await;
    app.assert_database_has("columns", json!({"id": column.id, "collection_id": null}))
        .await;

    Ok(())
}

#[laravel::test]
async fn viewer_mutations_are_public(app: Application) -> laravel::Result<()> {
    app.post("/viewer/screens")
        .form([("name", "Public Screen")])
        .await
        .assert_redirect();
    let screen = Screen::query()
        .filter(Screen::name.eq("Public Screen"))
        .first_or_fail()
        .await?;

    let collection = create!(Collection {
        name: "Public Collection"
    })
    .await?;
    app.post(format!("/viewer/screens/{}/columns", screen.id))
        .form([
            ("name", "Public Column".to_string()),
            ("collection_id", collection.id.to_string()),
        ])
        .await
        .assert_redirect();
    let column = Column::query()
        .filter(Column::name.eq("Public Column"))
        .first_or_fail()
        .await?;

    app.patch(format!("/viewer/columns/{}", column.id))
        .json(json!({"collection_id": null}))
        .await
        .assert_redirect();
    app.assert_database_has("columns", json!({"id": column.id, "collection_id": null}))
        .await;

    app.post(format!("/viewer/collections/{}/items", collection.id))
        .form([("name", "Public Item")])
        .await
        .assert_redirect();
    let item = Item::query()
        .filter(Item::name.eq("Public Item"))
        .first_or_fail()
        .await?;
    app.patch(format!("/viewer/items/{}", item.id))
        .json(json!({"active": false}))
        .await
        .assert_redirect();
    app.assert_database_has("items", json!({"id": item.id, "active": false}))
        .await;

    Ok(())
}

#[laravel::test]
async fn management_requires_authentication(app: Application) -> laravel::Result<()> {
    app.post("/screens").form([("name", "Nope")]).await.assert_redirect();
    app.assert_database_count("screens", 0).await;

    Ok(())
}

#[laravel::test]
async fn validation_rejects_blank_resource_names(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    app.post("/screens")
        .acting_as(&user)
        .form([("name", "")])
        .await
        .assert_redirect();
    app.assert_database_count("screens", 0).await;

    Ok(())
}

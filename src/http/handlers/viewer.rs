use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::Relation;
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::Sometimes;

use crate::actions::menu;
use crate::models::{Collection, Column, Item, Screen};

#[laravel::query]
pub struct ViewerQuery {
    screen: Option<u64>,
}

#[laravel::input]
#[validate(anyone)]
pub struct StoreScreen {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdateScreen {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct StoreColumn {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
    #[validate(exists(Collection::id))]
    collection_id: Option<u64>,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdateColumn {
    #[validate(required, min_length(1), max_length(255))]
    name: Sometimes<String>,
    #[validate(exists(Collection::id))]
    collection_id: Sometimes<Option<u64>>,
}

#[laravel::input]
#[validate(anyone)]
pub struct StoreCollection {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
    #[validate(max_length(255))]
    puff_count: Option<String>,
    #[validate(max_length(255))]
    volume: Option<String>,
    #[validate(min_value(10), max_value(80))]
    font_size: Option<i16>,
    #[validate(image, max_kilobytes(2048))]
    image: Option<UploadedFile>,
    #[validate(exists(Column::id))]
    column_id: Option<u64>,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdateCollection {
    #[validate(required, min_length(1), max_length(255))]
    name: Sometimes<String>,
    #[validate(max_length(255))]
    puff_count: Sometimes<Option<String>>,
    #[validate(max_length(255))]
    volume: Sometimes<Option<String>>,
    #[validate(min_value(10), max_value(80))]
    font_size: Sometimes<Option<i16>>,
    #[validate(image, max_kilobytes(2048))]
    image: Option<UploadedFile>,
    remove_image: Option<bool>,
}

#[laravel::input]
#[validate(anyone)]
pub struct StoreItem {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdateItem {
    #[validate(required, min_length(1), max_length(255))]
    name: Sometimes<String>,
    active: Sometimes<bool>,
}

pub async fn index(Query(query): Query<ViewerQuery>) -> laravel::Result<Page> {
    let screens = Screen::query().order_by(Screen::name).get().await?;
    let collections = Collection::query()
        .order_by(Collection::name)
        .with(Collection::items.query(|items| items.order_by(Item::sort_order).order_by(Item::name).order_by(Item::id)))
        .get()
        .await?;
    let mut screen = None;
    let mut error_message = None;

    if let Some(id) = query.screen {
        screen = Screen::query()
            .with(
                Screen::columns.query(|columns| columns.order_by(Column::id)).with(
                    Column::collection.with(
                        Collection::items
                            .query(|items| items.order_by(Item::sort_order).order_by(Item::name).order_by(Item::id)),
                    ),
                ),
            )
            .find(id)
            .await?;

        if screen.is_none() {
            error_message = Some(format!("Screen with ID {id} was not found."));
        }
    }

    Ok(inertia::render(
        "Viewer/Index",
        props! {
            screens,
            collections,
            screen,
            "errorMessage" => error_message,
        },
    ))
}

pub async fn viewer(query: Query<ViewerQuery>) -> laravel::Result<Page> {
    index(query).await
}

pub async fn store_screen(Valid(form): Valid<StoreScreen>) -> laravel::Result<Redirect> {
    let screen = menu::create_screen(form.name).await?;

    Ok(Redirect::to(route!(index, screen = screen.id)?))
}

pub async fn update_screen(screen: Screen, Valid(form): Valid<UpdateScreen>) -> laravel::Result<Redirect> {
    menu::update_screen(screen, form.name).await?;

    Ok(Redirect::back().with("status", "Screen updated."))
}

pub async fn destroy_screen(screen: Screen) -> laravel::Result<Redirect> {
    menu::delete_screen(screen).await?;

    Ok(Redirect::to("/viewer").with("status", "Screen deleted."))
}

pub async fn store_column(screen: Screen, Valid(form): Valid<StoreColumn>) -> laravel::Result<Redirect> {
    menu::create_column(&screen, form.name, form.collection_id).await?;

    Ok(Redirect::back().with("status", "Column added."))
}

pub async fn update_column(column: Column, Valid(form): Valid<UpdateColumn>) -> laravel::Result<Redirect> {
    menu::update_column(column, form.name, form.collection_id).await?;

    Ok(Redirect::back().with("status", "Column updated."))
}

pub async fn destroy_column(column: Column) -> laravel::Result<Redirect> {
    menu::delete_column(column).await?;

    Ok(Redirect::back().with("status", "Column deleted."))
}

pub async fn store_collection(Valid(form): Valid<StoreCollection>) -> laravel::Result<Redirect> {
    let column_id = form.column_id;
    let collection =
        menu::create_collection(form.name, form.puff_count, form.volume, form.font_size, form.image).await?;

    if let Some(column_id) = column_id {
        let mut column = Column::find_or_fail(column_id).await?;
        update!(column {
            collection_id: Some(collection.id)
        })
        .await?;
    }

    Ok(Redirect::back().with("status", "Collection created."))
}

pub async fn update_collection(
    collection: Collection,
    Valid(form): Valid<UpdateCollection>,
) -> laravel::Result<Redirect> {
    menu::update_collection(
        collection,
        form.name,
        form.puff_count,
        form.volume,
        form.font_size,
        form.image,
        form.remove_image,
    )
    .await?;

    Ok(Redirect::back().with("status", "Collection updated."))
}

pub async fn store_item(collection: Collection, Valid(form): Valid<StoreItem>) -> laravel::Result<Redirect> {
    menu::create_item(&collection, form.name).await?;

    Ok(Redirect::back().with("status", "Item added."))
}

pub async fn update_item(item: Item, Valid(form): Valid<UpdateItem>) -> laravel::Result<Redirect> {
    menu::update_item(item, form.name, form.active).await?;

    Ok(Redirect::back().with("status", "Item updated."))
}

pub async fn destroy_item(item: Item) -> laravel::Result<Redirect> {
    menu::delete_item(item).await?;

    Ok(Redirect::back().with("status", "Item deleted."))
}

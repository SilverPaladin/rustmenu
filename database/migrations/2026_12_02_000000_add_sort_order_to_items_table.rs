use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("items", |table| {
            table.integer("sort_order").default(0);
            table.index(["collection_id", "sort_order"]);
        })
        .await?;

    let items = db::query!(tx, "SELECT id, collection_id FROM items ORDER BY collection_id, name, id")
        .select()
        .await?;
    let mut current_collection_id = None::<u64>;
    let mut sort_order = 0_i32;

    for item in items {
        let id: u64 = item.try_get("id")?;
        let collection_id: u64 = item.try_get("collection_id")?;

        if current_collection_id != Some(collection_id) {
            current_collection_id = Some(collection_id);
            sort_order = 0;
        }

        db::query!(tx, "UPDATE items SET sort_order = {sort_order} WHERE id = {id}")
            .update()
            .await?;
        sort_order += 1;
    }

    Ok(())
}

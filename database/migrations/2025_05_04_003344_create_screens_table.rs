use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("screens", |table| {
            table.id();
            table.string("name");
            table.timestamps();
        })
        .await
}

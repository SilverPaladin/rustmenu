use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("columns", |table| {
            table.id();
            table.foreign_id("screen_id").constrained().cascade_on_delete();
            table
                .foreign_id("collection_id")
                .nullable()
                .constrained()
                .null_on_delete();
            table.string("name");
            table.timestamps();
        })
        .await
}

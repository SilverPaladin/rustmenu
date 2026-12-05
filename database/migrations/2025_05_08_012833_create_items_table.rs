use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("items", |table| {
            table.id();
            table
                .foreign_id("collection_id")
                .constrained()
                .cascade_on_delete();
            table.string("name");
            table.boolean("active").default(true);
            table.timestamps();
        })
        .await
}

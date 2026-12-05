use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("collections", |table| {
            table.id();
            table.string("name");
            table.string("image").nullable();
            table.string("image_name").nullable();
            table.string("puff_count").nullable();
            table.string("volume").nullable();
            table.small_integer("font_size").nullable();
            table.timestamps();
        })
        .await
}

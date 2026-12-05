use laravel::testing::prelude::*;

#[laravel::test]
async fn legacy_import_preserves_production_counts_and_skips_orphans(app: Application) -> laravel::Result<()> {
    app.command_args([
        "menu:import-legacy",
        r"C:\laragon\www\Menu\database\database.sqlite",
        r"C:\laragon\www\Menu\storage\app\public",
        "--skip-images",
    ])
    .await
    .assert_successful()
    .assert_output_contains("Imported 3 users, 4 screens, 13 columns, 24 collections, and 613 items.")
    .assert_error_output_contains("Skipped 53 orphaned items.");

    app.assert_database_count("users", 3).await;
    app.assert_database_count("screens", 4).await;
    app.assert_database_count("columns", 13).await;
    app.assert_database_count("collections", 24).await;
    app.assert_database_count("items", 613).await;

    Ok(())
}

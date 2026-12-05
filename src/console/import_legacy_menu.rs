use std::fs;
use std::path::{Path, PathBuf};

use laravel::console::{Console, command};
use laravel::db::{self, sqlx};
use sqlx::Row;

/// Import users and menu data from the legacy Laravel PHP SQLite database.
#[command("menu:import-legacy")]
pub async fn import_legacy_menu(
    /// Path to the legacy database.sqlite file.
    database_path: PathBuf,
    /// Path to the legacy storage/app/public directory.
    legacy_public_path: PathBuf,
    /// Copy collection images without importing database rows.
    #[arg(long)]
    images_only: bool,
    /// Import database rows without copying collection images.
    #[arg(long)]
    skip_images: bool,
    console: &mut Console,
) -> laravel::Result<u8> {
    if images_only && skip_images {
        console.error("Choose either --images-only or --skip-images, not both.");
        return Ok(1);
    }

    if !images_only && !import_database(&database_path, console).await? {
        return Ok(1);
    }

    if !skip_images {
        let (copied, skipped) = copy_collection_images(&legacy_public_path)?;
        console.info(format!(
            "Collection images copied: {copied}; already present: {skipped}."
        ));
    }

    console.success("Legacy import finished.");

    Ok(0)
}

async fn import_database(database_path: &Path, console: &mut Console) -> laravel::Result<bool> {
    let existing = db::query!(
        "SELECT (SELECT COUNT(*) FROM users) + (SELECT COUNT(*) FROM screens) + (SELECT COUNT(*) FROM collections) + (SELECT COUNT(*) FROM columns) + (SELECT COUNT(*) FROM items)"
    )
    .select_one_as::<i64>()
    .await?
    .unwrap_or(0);

    if existing > 0 {
        console.error("The target users/screens/collections/columns/items tables must be empty before importing.");
        return Ok(false);
    }

    let options = sqlx::sqlite::SqliteConnectOptions::new()
        .filename(database_path)
        .read_only(true);
    let legacy = sqlx::sqlite::SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(options)
        .await?;

    let users = sqlx::query(
        "SELECT id, name, email, email_verified_at, password, remember_token, created_at, updated_at FROM users ORDER BY id",
    )
    .fetch_all(&legacy)
    .await?;
    let screens = sqlx::query("SELECT id, name, created_at, updated_at FROM screens ORDER BY id")
        .fetch_all(&legacy)
        .await?;
    let collections = sqlx::query(
        "SELECT id, name, image, image_name, puff_count, volume, font_size, created_at, updated_at FROM collections ORDER BY id",
    )
    .fetch_all(&legacy)
    .await?;
    let columns =
        sqlx::query("SELECT id, screen_id, collection_id, name, created_at, updated_at FROM columns ORDER BY id")
            .fetch_all(&legacy)
            .await?;
    let items = sqlx::query(
        "SELECT items.id, items.collection_id, items.name, items.active, items.created_at, items.updated_at \
         FROM items JOIN collections ON collections.id = items.collection_id ORDER BY items.id",
    )
    .fetch_all(&legacy)
    .await?;
    let orphaned_items: i64 = sqlx::query(
        "SELECT COUNT(*) FROM items LEFT JOIN collections ON collections.id = items.collection_id WHERE collections.id IS NULL",
    )
    .fetch_one(&legacy)
    .await?
    .try_get(0)?;

    db::transaction(async |tx| {
        for row in &users {
            let id: i64 = row.try_get("id")?;
            let name: String = row.try_get("name")?;
            let email: String = row.try_get("email")?;
            let email_verified_at: Option<String> = row.try_get("email_verified_at")?;
            let password: String = row.try_get("password")?;
            let remember_token: Option<String> = row.try_get("remember_token")?;
            let created_at: Option<String> = row.try_get("created_at")?;
            let updated_at: Option<String> = row.try_get("updated_at")?;

            db::query!(tx, "INSERT INTO users (id, name, email, email_verified_at, password, remember_token, created_at, updated_at) VALUES ({id}, {name}, {email}, {email_verified_at}, {password}, {remember_token}, {created_at}, {updated_at})")
                .insert()
                .await?;
        }

        for row in &screens {
            let id: i64 = row.try_get("id")?;
            let name: String = row.try_get("name")?;
            let created_at: Option<String> = row.try_get("created_at")?;
            let updated_at: Option<String> = row.try_get("updated_at")?;

            db::query!(tx, "INSERT INTO screens (id, name, created_at, updated_at) VALUES ({id}, {name}, {created_at}, {updated_at})")
                .insert()
                .await?;
        }

        for row in &collections {
            let id: i64 = row.try_get("id")?;
            let name: String = row.try_get("name")?;
            let image: Option<String> = row.try_get("image")?;
            let image_name: Option<String> = row.try_get("image_name")?;
            let puff_count: Option<String> = row.try_get("puff_count")?;
            let volume: Option<String> = row.try_get("volume")?;
            let font_size: Option<i64> = row.try_get("font_size")?;
            let created_at: Option<String> = row.try_get("created_at")?;
            let updated_at: Option<String> = row.try_get("updated_at")?;

            db::query!(tx, "INSERT INTO collections (id, name, image, image_name, puff_count, volume, font_size, created_at, updated_at) VALUES ({id}, {name}, {image}, {image_name}, {puff_count}, {volume}, {font_size}, {created_at}, {updated_at})")
                .insert()
                .await?;
        }

        for row in &columns {
            let id: i64 = row.try_get("id")?;
            let screen_id: i64 = row.try_get("screen_id")?;
            let collection_id: Option<i64> = row.try_get("collection_id")?;
            let name: String = row.try_get("name")?;
            let created_at: Option<String> = row.try_get("created_at")?;
            let updated_at: Option<String> = row.try_get("updated_at")?;

            db::query!(tx, "INSERT INTO columns (id, screen_id, collection_id, name, created_at, updated_at) VALUES ({id}, {screen_id}, {collection_id}, {name}, {created_at}, {updated_at})")
                .insert()
                .await?;
        }

        for row in &items {
            let id: i64 = row.try_get("id")?;
            let collection_id: i64 = row.try_get("collection_id")?;
            let name: String = row.try_get("name")?;
            let active: bool = row.try_get("active")?;
            let created_at: Option<String> = row.try_get("created_at")?;
            let updated_at: Option<String> = row.try_get("updated_at")?;

            db::query!(tx, "INSERT INTO items (id, collection_id, name, active, created_at, updated_at) VALUES ({id}, {collection_id}, {name}, {active}, {created_at}, {updated_at})")
                .insert()
                .await?;
        }

        Ok(())
    })
    .await?;

    console.line(format!(
        "Imported {} users, {} screens, {} columns, {} collections, and {} items.",
        users.len(),
        screens.len(),
        columns.len(),
        collections.len(),
        items.len()
    ));
    console.warn(format!("Skipped {orphaned_items} orphaned items."));

    Ok(true)
}

fn copy_collection_images(legacy_public_path: &Path) -> laravel::Result<(usize, usize)> {
    let source = legacy_public_path.join("collection-images");
    let destination = Path::new("storage/app/public/collection-images");

    if !source.is_dir() {
        console_missing_images_warning();
        return Ok((0, 0));
    }

    copy_directory(&source, destination)
}

fn console_missing_images_warning() {
    tracing::warn!("legacy collection-images directory was not found");
}

fn copy_directory(source: &Path, destination: &Path) -> laravel::Result<(usize, usize)> {
    let mut copied = 0;
    let mut skipped = 0;

    fs::create_dir_all(destination)?;

    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let source_path = entry.path();
        let destination_path = destination.join(entry.file_name());
        let file_type = entry.file_type()?;

        if file_type.is_dir() {
            let (child_copied, child_skipped) = copy_directory(&source_path, &destination_path)?;
            copied += child_copied;
            skipped += child_skipped;
        } else if file_type.is_file() {
            if destination_path.exists() {
                skipped += 1;
            } else {
                fs::copy(&source_path, &destination_path)?;
                copied += 1;
            }
        }
    }

    Ok((copied, skipped))
}

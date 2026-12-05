use laravel::db::{self, col, values};
use laravel::http::UploadedFile;
use laravel::model::{create, update};
use laravel::storage;
use laravel::validation::{Sometimes, invalid};

use crate::models::{Collection, Column, Item, Screen};

pub async fn create_screen(name: String) -> laravel::Result<Screen> {
    create!(Screen { name }).await
}

pub async fn update_screen(mut screen: Screen, name: String) -> laravel::Result<Screen> {
    update!(screen { name }).await?;

    Ok(screen)
}

pub async fn delete_screen(screen: Screen) -> laravel::Result<()> {
    screen.delete().await
}

pub async fn create_column(screen: &Screen, name: String, collection_id: Option<u64>) -> laravel::Result<Column> {
    create!(Column {
        screen,
        name,
        collection_id,
    })
    .await
}

pub async fn update_column(
    mut column: Column,
    name: Sometimes<String>,
    collection_id: Sometimes<Option<u64>>,
) -> laravel::Result<Column> {
    let mut update = column.update();

    if let Some(name) = name.present() {
        update = update.name(name);
    }
    if let Some(collection_id) = collection_id.present() {
        update = update.collection_id(collection_id);
    }

    update.await?;

    Ok(column)
}

pub async fn delete_column(column: Column) -> laravel::Result<()> {
    column.delete().await
}

pub async fn create_collection(
    name: String,
    puff_count: Option<String>,
    volume: Option<String>,
    font_size: Option<i16>,
    image: Option<UploadedFile>,
) -> laravel::Result<Collection> {
    let (image_path, image_name) = store_image(image).await?;

    create!(Collection {
        name,
        puff_count,
        volume,
        font_size,
        image: image_path,
        image_name,
    })
    .await
}

pub async fn update_collection(
    mut collection: Collection,
    name: Sometimes<String>,
    puff_count: Sometimes<Option<String>>,
    volume: Sometimes<Option<String>>,
    font_size: Sometimes<Option<i16>>,
    image: Option<UploadedFile>,
    remove_image: Option<bool>,
) -> laravel::Result<Collection> {
    let old_image = collection.image.clone();
    let mut update = collection.update();

    if let Some(name) = name.present() {
        update = update.name(name);
    }
    if let Some(puff_count) = puff_count.present() {
        update = update.puff_count(puff_count);
    }
    if let Some(volume) = volume.present() {
        update = update.volume(volume);
    }
    if let Some(font_size) = font_size.present() {
        update = update.font_size(font_size);
    }
    if let Some(image) = image {
        let (path, image_name) = store_image(Some(image)).await?;
        update = update.image(path).image_name(image_name);
    } else if remove_image == Some(true) {
        update = update.image(None::<String>).image_name(None::<String>);
    }

    update.await?;

    if collection.image != old_image
        && let Some(old_image) = old_image
    {
        let _ = storage::disk("public")?.delete(&old_image).await;
    }

    Ok(collection)
}

pub async fn delete_collection(collection: Collection) -> laravel::Result<()> {
    let image = collection.image.clone();

    collection.delete().await?;

    if let Some(image) = image {
        let _ = storage::disk("public")?.delete(&image).await;
    }

    Ok(())
}

pub async fn create_item(collection: &Collection, name: String) -> laravel::Result<Item> {
    let highest: Option<i32> = Item::query()
        .filter(Item::collection_id.eq(collection.id))
        .max("sort_order")
        .await?;
    let sort_order = highest.unwrap_or(-1) + 1;

    create!(Item {
        collection,
        name,
        sort_order,
    })
    .await
}

pub async fn reorder_items(collection: Collection, item_ids: Vec<u64>) -> laravel::Result<()> {
    let items = Item::query()
        .filter(Item::collection_id.eq(collection.id))
        .get()
        .await?;

    if items.len() != item_ids.len() || items.iter().any(|item| !item_ids.contains(&item.id)) {
        invalid!(item_ids => "The item order must include exactly this collection's items.");
    }

    db::transaction(async |_| {
        for (position, id) in item_ids.iter().enumerate() {
            db::table("items")
                .filter(col("id").eq(*id))
                .update(values! { sort_order: position as i32 })
                .await?;
        }

        Ok(())
    })
    .await
}

pub async fn update_item(mut item: Item, name: Sometimes<String>, active: Sometimes<bool>) -> laravel::Result<Item> {
    let mut update = item.update();

    if let Some(name) = name.present() {
        update = update.name(name);
    }
    if let Some(active) = active.present() {
        update = update.active(active);
    }

    update.await?;

    Ok(item)
}

pub async fn delete_item(item: Item) -> laravel::Result<()> {
    item.delete().await
}

async fn store_image(image: Option<UploadedFile>) -> laravel::Result<(Option<String>, Option<String>)> {
    let Some(image) = image else {
        return Ok((None, None));
    };

    let image_name = image.client_name().to_owned();
    let path = image.store("collection-images").disk("public").await?;

    Ok((Some(path), Some(image_name)))
}

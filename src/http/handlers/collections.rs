use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::Relation;
use laravel::prelude::*;
use laravel::validation::Sometimes;

use crate::actions::menu;
use crate::models::{Collection, Column, Item};

pub mod items;

#[laravel::input]
#[validate(authenticated)]
pub struct StoreCollection {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
}

#[laravel::input]
#[validate(authenticated)]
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

pub async fn store(Valid(form): Valid<StoreCollection>) -> laravel::Result<Redirect> {
    let collection = menu::create_collection(form.name, None, None, None, None).await?;

    Ok(redirect!(show, &collection))
}

pub async fn show(collection: Collection) -> laravel::Result<Page> {
    let collection = Collection::query()
        .with((
            Collection::items.query(|items| items.order_by(Item::sort_order).order_by(Item::name).order_by(Item::id)),
            Collection::columns.with(Column::screen),
        ))
        .find_or_fail(collection.id)
        .await?;

    let collections = Collection::query().order_by(Collection::name).get().await?;

    Ok(inertia::render("Collections/Edit", props! { collection, collections }))
}

pub async fn update(collection: Collection, Valid(form): Valid<UpdateCollection>) -> laravel::Result<Redirect> {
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

pub async fn destroy(collection: Collection) -> laravel::Result<Redirect> {
    menu::delete_collection(collection).await?;

    Ok(Redirect::to("/dashboard").with("status", "Collection deleted."))
}

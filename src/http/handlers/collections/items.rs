use laravel::prelude::*;
use laravel::validation::Sometimes;

use crate::actions::menu;
use crate::models::{Collection, Item};

pub mod order;

#[laravel::input]
#[validate(authenticated)]
pub struct StoreItem {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateItem {
    #[validate(required, min_length(1), max_length(255))]
    name: Sometimes<String>,
    active: Sometimes<bool>,
}

pub async fn store(collection: Collection, Valid(form): Valid<StoreItem>) -> laravel::Result<Redirect> {
    menu::create_item(&collection, form.name).await?;

    Ok(Redirect::back().with("status", "Item added."))
}

pub async fn update(item: Item, Valid(form): Valid<UpdateItem>) -> laravel::Result<Redirect> {
    menu::update_item(item, form.name, form.active).await?;

    Ok(Redirect::back().with("status", "Item updated."))
}

pub async fn destroy(item: Item) -> laravel::Result<Redirect> {
    menu::delete_item(item).await?;

    Ok(Redirect::back().with("status", "Item deleted."))
}

use laravel::prelude::*;

use crate::actions::menu;
use crate::models::{Collection, Item};

#[laravel::input]
#[validate(authenticated)]
pub struct ReorderItems {
    #[validate(required, distinct, each(required, exists(Item::id)))]
    item_ids: Vec<u64>,
}

pub async fn update(collection: Collection, Valid(form): Valid<ReorderItems>) -> laravel::Result<Redirect> {
    menu::reorder_items(collection, form.item_ids).await?;

    Ok(Redirect::back().with("status", "Items reordered."))
}

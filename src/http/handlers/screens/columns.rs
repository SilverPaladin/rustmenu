use laravel::prelude::*;
use laravel::validation::Sometimes;

use crate::actions::menu;
use crate::models::{Collection, Column, Screen};

#[laravel::input]
#[validate(authenticated)]
pub struct StoreColumn {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
    #[validate(exists(Collection::id))]
    collection_id: Option<u64>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateColumn {
    #[validate(required, min_length(1), max_length(255))]
    name: Sometimes<String>,
    #[validate(exists(Collection::id))]
    collection_id: Sometimes<Option<u64>>,
}

pub async fn store(screen: Screen, Valid(form): Valid<StoreColumn>) -> laravel::Result<Redirect> {
    menu::create_column(&screen, form.name, form.collection_id).await?;

    Ok(Redirect::back().with("status", "Column added."))
}

pub async fn update(column: Column, Valid(form): Valid<UpdateColumn>) -> laravel::Result<Redirect> {
    menu::update_column(column, form.name, form.collection_id).await?;

    Ok(Redirect::back().with("status", "Column updated."))
}

pub async fn destroy(column: Column) -> laravel::Result<Redirect> {
    menu::delete_column(column).await?;

    Ok(Redirect::back().with("status", "Column deleted."))
}

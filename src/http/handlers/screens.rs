use laravel::inertia::{self, Page, props};
use laravel::model::Relation;
use laravel::prelude::*;

use crate::actions::menu;
use crate::models::{Collection, Column, Item, Screen};

pub mod columns;

#[laravel::input]
#[validate(authenticated)]
pub struct StoreScreen {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateScreen {
    #[validate(required, min_length(1), max_length(255))]
    name: String,
}

pub async fn store(Valid(form): Valid<StoreScreen>) -> laravel::Result<Redirect> {
    let screen = menu::create_screen(form.name).await?;

    Ok(redirect!(show, &screen))
}

pub async fn show(screen: Screen) -> laravel::Result<Page> {
    let screen = Screen::query()
        .with(
            Screen::columns.query(|columns| columns.order_by(Column::id)).with(
                Column::collection.with(
                    Collection::items
                        .query(|items| items.order_by(Item::sort_order).order_by(Item::name).order_by(Item::id)),
                ),
            ),
        )
        .find_or_fail(screen.id)
        .await?;

    let collections = Collection::query().order_by(Collection::name).get().await?;

    Ok(inertia::render("Screens/Edit", props! { screen, collections }))
}

pub async fn update(screen: Screen, Valid(form): Valid<UpdateScreen>) -> laravel::Result<Redirect> {
    menu::update_screen(screen, form.name).await?;

    Ok(Redirect::back().with("status", "Screen updated."))
}

pub async fn destroy(screen: Screen) -> laravel::Result<Redirect> {
    menu::delete_screen(screen).await?;

    Ok(Redirect::to("/dashboard").with("status", "Screen deleted."))
}

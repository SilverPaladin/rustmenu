use laravel::inertia::{self, Page, props};
use laravel::model::Relation;

use crate::models::{Collection, Column, Item, Screen};

#[laravel::auth::page(home)]
pub async fn show() -> laravel::Result<Page> {
    let screens = Screen::query()
        .order_by(Screen::name)
        .with(
            Screen::columns.query(|columns| columns.order_by(Column::id)).with(
                Column::collection.with(
                    Collection::items
                        .query(|items| items.order_by(Item::sort_order).order_by(Item::name).order_by(Item::id)),
                ),
            ),
        )
        .get()
        .await?;

    let collections = Collection::query()
        .order_by(Collection::name)
        .with((
            Collection::items.query(|items| items.order_by(Item::sort_order).order_by(Item::name).order_by(Item::id)),
            Collection::columns.with(Column::screen),
        ))
        .get()
        .await?;

    Ok(inertia::render("Dashboard", props! { screens, collections }))
}

use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Column, Item};

#[model]
pub struct Collection {
    pub id: u64,
    pub name: String,
    pub image: Option<String>,
    pub image_name: Option<String>,
    pub puff_count: Option<String>,
    pub volume: Option<String>,
    pub font_size: Option<i16>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub columns: HasMany<Column>,
    #[has_many]
    pub items: HasMany<Item>,
}

#[factory(Collection)]
pub struct CollectionFactory;

impl CollectionFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Collection> {
        create!(Collection { name: fake.words(2) })
    }
}

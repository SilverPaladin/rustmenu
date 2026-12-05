use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::Collection;

#[model]
pub struct Item {
    pub id: u64,
    pub collection_id: u64,
    pub name: String,
    #[default]
    pub active: bool,
    #[default]
    pub sort_order: i32,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub collection: BelongsTo<Collection>,
}

#[factory(Item)]
pub struct ItemFactory;

impl ItemFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Item> {
        create!(Item {
            collection: Collection::factory(),
            name: fake.words(3),
        })
    }

    pub fn inactive(self) -> Self {
        self.state(|item, _| item.active(false))
    }
}

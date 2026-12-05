use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Collection, Screen};

#[model]
pub struct Column {
    pub id: u64,
    pub screen_id: u64,
    pub collection_id: Option<u64>,
    pub name: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub screen: BelongsTo<Screen>,
    #[belongs_to]
    pub collection: BelongsTo<Option<Collection>>,
}

#[factory(Column)]
pub struct ColumnFactory;

impl ColumnFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Column> {
        create!(Column {
            screen: Screen::factory(),
            name: fake.words(2),
        })
    }
}

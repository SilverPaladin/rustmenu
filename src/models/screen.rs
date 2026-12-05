use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::Column;

#[model]
pub struct Screen {
    pub id: u64,
    pub name: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub columns: HasMany<Column>,
}

#[factory(Screen)]
pub struct ScreenFactory;

impl ScreenFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Screen> {
        create!(Screen { name: fake.words(2) })
    }
}

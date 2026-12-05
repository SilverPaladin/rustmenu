use laravel::inertia::{self, Config, Props, props};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::Serialize;

use crate::models::User;

pub struct HandleInertiaRequests;

#[derive(Serialize)]
struct SharedAuth {
    user: Option<SharedUser>,
}

#[derive(Serialize)]
struct SharedUser {
    id: u64,
    name: String,
    email: String,
    email_verified_at: Option<Timestamp>,
}

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let auth = SharedAuth {
            user: user.map(|user| SharedUser {
                id: user.id,
                name: user.name,
                email: user.email,
                email_verified_at: user.email_verified_at,
            }),
        };

        Ok(props! {
            name => laravel::config().app.name.clone(),
            auth => auth,
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
        })
    }

    fn configure(&self, config: Config) -> Config {
        config.encrypt_history(true)
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}

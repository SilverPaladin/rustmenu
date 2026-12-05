use laravel::auth::{Auth, Authenticated, EmailVerification};
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;

use crate::models::User;

#[laravel::input(fills = User)]
#[validate(authenticated)]
pub struct UpdateProfile {
    #[validate(required, max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email, ignore = user))]
    email: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteAccount {
    #[validate(required, current_password)]
    password: Password,
}

pub async fn show(Authenticated(user): Authenticated<User>) -> Page {
    inertia::render("Settings/Profile", props! { user })
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    verification: EmailVerification<User>,
    Valid(form): Valid<UpdateProfile>,
) -> laravel::Result<Redirect> {
    let email_changed = form.email != user.email;

    update!(user { ..form }).await?;

    if email_changed {
        update!(user {
            email_verified_at: None::<Timestamp>
        })
        .await?;
        verification.send_link(&user).await?;
    }

    Ok(Redirect::back().with("status", "Profile updated."))
}

pub async fn destroy(
    auth: Auth<User>,
    Authenticated(user): Authenticated<User>,
    Valid(_form): Valid<DeleteAccount>,
) -> laravel::Result<Redirect> {
    auth.logout().await?;
    user.delete().await?;

    Ok(Redirect::to("/"))
}

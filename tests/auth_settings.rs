use laravel::testing::prelude::*;

use app::models::User;

#[laravel::test]
async fn users_can_register_and_are_not_required_to_verify_email(app: Application) -> laravel::Result<()> {
    app.post("/register")
        .form([
            ("name", "Menu Admin"),
            ("email", "admin@example.com"),
            ("password", "correct horse battery staple"),
            ("password_confirmation", "correct horse battery staple"),
        ])
        .await
        .assert_redirect()
        .assert_authenticated();

    app.assert_database_has(
        "users",
        json!({
            "name": "Menu Admin",
            "email": "admin@example.com",
            "email_verified_at": null,
        }),
    )
    .await;
    // Registration signs the user in and verification is intentionally not enforced.

    Ok(())
}

#[laravel::test]
async fn users_can_log_in_and_log_out(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect()
        .assert_authenticated_as(&user);

    app.post("/logout")
        .acting_as(&user)
        .await
        .assert_redirect()
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn login_rejects_invalid_credentials(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "wrong-password")])
        .await
        .assert_redirect()
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn users_can_update_profile_and_password(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.patch("/settings/profile")
        .acting_as(&user)
        .form([("name", "New Name"), ("email", "new@example.com")])
        .await
        .assert_redirect();
    app.assert_database_has(
        "users",
        json!({"id": user.id, "name": "New Name", "email": "new@example.com"}),
    )
    .await;

    app.patch("/settings/password")
        .acting_as(&user)
        .form([
            ("current_password", "password"),
            ("password", "a much better password"),
            ("password_confirmation", "a much better password"),
        ])
        .await
        .assert_redirect();

    app.post("/login")
        .form([("email", "new@example.com"), ("password", "a much better password")])
        .await
        .assert_redirect()
        .assert_authenticated();

    Ok(())
}

#[laravel::test]
async fn account_deletion_requires_the_current_password(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.delete("/settings/profile")
        .acting_as(&user)
        .form([("password", "wrong-password")])
        .await
        .assert_redirect();
    app.assert_database_has("users", json!({"id": user.id})).await;

    app.delete("/settings/profile")
        .acting_as(&user)
        .form([("password", "password")])
        .await
        .assert_redirect();
    app.assert_database_missing("users", json!({"id": user.id})).await;

    Ok(())
}

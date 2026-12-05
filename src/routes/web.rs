use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::{PreventRequestForgery, Throttle};
use laravel::prelude::*;

use crate::http::handlers::{auth, collections, dashboard, passwords, screens, settings, verification, viewer};

pub fn routes(route: &mut Router) {
    route.get("/", viewer::index);
    route.get("/viewer", viewer::viewer);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
        route.get("/register", auth::show_register);
        route.post("/register", auth::register);
        route.get("/forgot-password", passwords::show_forgot_password);
        route.post("/forgot-password", passwords::send_reset_link);
        route.get("/reset-password/{token}", passwords::show_reset_password);
        route.post("/reset-password", passwords::reset_password);
    });

    route.middleware(Authenticate).group(|route| {
        route.get("/verify-email", verification::notice);
        route
            .post("/verify-email", verification::resend)
            .middleware(Throttle::per_minute(6).bucket("verification-resend"));
        route
            .get("/verify-email/{id}/{hash}", verification::verify)
            .middleware(Throttle::per_minute(6).bucket("verification-verify"));
        route.get("/confirm-password", auth::show_confirm_password);
        route.post("/confirm-password", auth::confirm_password);
        route.post("/logout", auth::logout);

        route.get("/dashboard", dashboard::show);

        route.post("/screens", screens::store);
        route.get("/screens/{screen}", screens::show);
        route.patch("/screens/{screen}", screens::update);
        route.delete("/screens/{screen}", screens::destroy);
        route.post("/screens/{screen}/columns", screens::columns::store);
        route.patch("/columns/{column}", screens::columns::update);
        route.delete("/columns/{column}", screens::columns::destroy);

        route.post("/collections", collections::store);
        route.get("/collections/{collection}", collections::show);
        route.patch("/collections/{collection}", collections::update);
        route.delete("/collections/{collection}", collections::destroy);
        route.post("/collections/{collection}/items", collections::items::store);
        route.patch(
            "/collections/{collection}/items/order",
            collections::items::order::update,
        );
        route.patch("/items/{item}", collections::items::update);
        route.delete("/items/{item}", collections::items::destroy);

        route.get("/settings", async || Redirect::to("/settings/profile"));
        route.get("/settings/profile", settings::profile::show);
        route.patch("/settings/profile", settings::profile::update);
        route.delete("/settings/profile", settings::profile::destroy);
        route.get("/settings/password", settings::password::show);
        route.patch("/settings/password", settings::password::update);
        route.get("/settings/appearance", settings::appearance::show);
    });

    route.post("/viewer/screens", viewer::store_screen);
    route.patch("/viewer/screens/{screen}", viewer::update_screen);
    route.delete("/viewer/screens/{screen}", viewer::destroy_screen);
    route.post("/viewer/screens/{screen}/columns", viewer::store_column);
    route.patch("/viewer/columns/{column}", viewer::update_column);
    route.delete("/viewer/columns/{column}", viewer::destroy_column);
    route.post("/viewer/collections", viewer::store_collection);
    route.patch("/viewer/collections/{collection}", viewer::update_collection);
    route.post("/viewer/collections/{collection}/items", viewer::store_item);
    route.patch("/viewer/items/{item}", viewer::update_item);
    route.delete("/viewer/items/{item}", viewer::destroy_item);

    route
        .fallback(async || laravel::abort(404))
        .without_middleware::<PreventRequestForgery>();
}

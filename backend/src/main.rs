mod app;
mod config;
mod contact;
mod error;
mod github;
mod health;
mod state;

use config::AppConfig;
use state::AppState;

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();

    let config = AppConfig::from_env();
    let addr = config.bind_addr();
    let state = AppState::from_config(&config);

    let listener = tokio::net::TcpListener::bind(&addr)
        .await
        .expect("failed to bind TCP listener");

    tracing::info!("listening on {}", addr);

    axum::serve(listener, app::build_router(state))
        .await
        .expect("server error");
}

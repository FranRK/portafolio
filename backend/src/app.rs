use axum::{
    Router,
    routing::{get, post},
};
use tower_http::{
    services::{ServeDir, ServeFile},
    trace::TraceLayer,
};

use crate::{contact, github, health, state::AppState};

pub fn build_router(state: AppState) -> Router {
    let static_files =
        ServeDir::new("./dist").not_found_service(ServeFile::new("./dist/index.html"));

    Router::new()
        .route("/api/health", get(health::health))
        .route("/api/github", get(github::get_repos))
        .route("/api/contact", post(contact::submit_contact))
        .fallback_service(static_files)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

#[cfg(test)]
mod tests {
    use std::time::Instant;

    use axum::{
        body::{Body, to_bytes},
        http::{Request, StatusCode, header},
    };
    use tower::ServiceExt;

    use super::*;
    use crate::{github::GithubRepo, state::CachedGithubRepos};

    fn test_state() -> AppState {
        AppState::new("FranRK".to_string(), None)
    }

    #[tokio::test]
    async fn health_endpoint_returns_expected_json() {
        let app = build_router(test_state());

        let response = app
            .oneshot(
                Request::builder()
                    .method("GET")
                    .uri("/api/health")
                    .body(Body::empty())
                    .expect("failed to build request"),
            )
            .await
            .expect("oneshot failed");

        assert_eq!(response.status(), StatusCode::OK);

        let body = to_bytes(response.into_body(), usize::MAX)
            .await
            .expect("failed to read response body");
        let json: serde_json::Value =
            serde_json::from_slice(&body).expect("response body is not valid JSON");

        assert_eq!(json["status"], "ok");
        assert_eq!(json["service"], "portfolio-backend");
    }

    #[tokio::test]
    async fn contact_endpoint_rejects_empty_fields() {
        let app = build_router(test_state());

        let payload = serde_json::json!({
            "name": "   ",
            "email": "ada@example.com",
            "message": "Hola"
        });

        let response = app
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/contact")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(payload.to_string()))
                    .expect("failed to build request"),
            )
            .await
            .expect("oneshot failed");

        assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    }

    #[tokio::test]
    async fn contact_endpoint_accepts_valid_payload() {
        let app = build_router(test_state());

        let payload = serde_json::json!({
            "name": "Ada Lovelace",
            "email": "ada@example.com",
            "message": "Gran portafolio!"
        });

        let response = app
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/contact")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(payload.to_string()))
                    .expect("failed to build request"),
            )
            .await
            .expect("oneshot failed");

        assert_eq!(response.status(), StatusCode::OK);

        let body = to_bytes(response.into_body(), usize::MAX)
            .await
            .expect("failed to read response body");
        let json: serde_json::Value =
            serde_json::from_slice(&body).expect("response body is not valid JSON");

        assert_eq!(json["ok"], true);
    }

    #[tokio::test]
    async fn github_endpoint_serves_cached_repos_and_validates_username() {
        let state = test_state();
        let cached_repo = GithubRepo {
            name: "portfolio".to_string(),
            description: Some("My portfolio".to_string()),
            html_url: "https://github.com/FranRK/portfolio".to_string(),
            language: Some("Rust".to_string()),
            stargazers_count: 42,
            forks_count: 7,
            updated_at: "2026-12-08T00:00:00Z".to_string(),
        };

        {
            let mut cache = state.github_cache.write().await;
            cache.insert(
                "franrk".to_string(),
                CachedGithubRepos {
                    fetched_at: Instant::now(),
                    repos: vec![cached_repo.clone()],
                },
            );
        }

        let response = build_router(state.clone())
            .oneshot(
                Request::builder()
                    .method("GET")
                    .uri("/api/github")
                    .body(Body::empty())
                    .expect("failed to build request"),
            )
            .await
            .expect("oneshot failed");

        assert_eq!(response.status(), StatusCode::OK);
        let body = to_bytes(response.into_body(), usize::MAX)
            .await
            .expect("failed to read response body");
        let repos: Vec<GithubRepo> =
            serde_json::from_slice(&body).expect("response body is not valid JSON");
        assert_eq!(repos, vec![cached_repo]);

        let invalid_response = build_router(state)
            .oneshot(
                Request::builder()
                    .method("GET")
                    .uri("/api/github?user=bad/user")
                    .body(Body::empty())
                    .expect("failed to build request"),
            )
            .await
            .expect("oneshot failed");

        assert_eq!(invalid_response.status(), StatusCode::BAD_REQUEST);
    }
}

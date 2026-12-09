use std::{
    collections::HashMap,
    env,
    sync::Arc,
    time::{Duration, Instant},
};

use axum::{
    Json, Router,
    extract::{Query, State},
    http::StatusCode,
    routing::{get, post},
};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;
use tower_http::{
    services::{ServeDir, ServeFile},
    trace::TraceLayer,
};

const GITHUB_CACHE_TTL: Duration = Duration::from_secs(600);
const DEFAULT_GITHUB_USER: &str = "FranRK";

#[derive(Clone)]
struct AppState {
    http_client: reqwest::Client,
    default_github_user: String,
    contact_webhook_url: Option<String>,
    github_cache: Arc<RwLock<HashMap<String, CachedGithubRepos>>>,
}

impl AppState {
    fn from_env() -> Self {
        let default_github_user = env::var("GITHUB_USER")
            .ok()
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty())
            .unwrap_or_else(|| DEFAULT_GITHUB_USER.to_string());

        let contact_webhook_url = env::var("CONTACT_WEBHOOK_URL")
            .ok()
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty());

        Self::new(default_github_user, contact_webhook_url)
    }

    fn new(default_github_user: String, contact_webhook_url: Option<String>) -> Self {
        let http_client = reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .build()
            .expect("failed to build reqwest client");

        Self {
            http_client,
            default_github_user,
            contact_webhook_url,
            github_cache: Arc::new(RwLock::new(HashMap::new())),
        }
    }
}

#[derive(Clone)]
struct CachedGithubRepos {
    fetched_at: Instant,
    repos: Vec<GithubRepo>,
}

#[derive(Serialize)]
struct HealthResponse {
    status: &'static str,
    service: &'static str,
}

#[derive(Deserialize)]
struct GithubQuery {
    user: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
struct GithubRepo {
    name: String,
    description: Option<String>,
    html_url: String,
    language: Option<String>,
    stargazers_count: u64,
    forks_count: u64,
    updated_at: String,
}

#[derive(Deserialize, Serialize)]
struct ContactRequest {
    name: String,
    email: String,
    message: String,
}

#[derive(Serialize)]
struct ContactResponse {
    ok: bool,
}

#[derive(Serialize)]
struct ErrorResponse {
    error: String,
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: "portfolio-backend",
    })
}

fn is_valid_github_username(user: &str) -> bool {
    !user.is_empty()
        && user.len() <= 39
        && !user.starts_with('-')
        && !user.ends_with('-')
        && user.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
}

async fn github_repos(
    State(state): State<AppState>,
    Query(query): Query<GithubQuery>,
) -> Result<Json<Vec<GithubRepo>>, (StatusCode, Json<ErrorResponse>)> {
    let requested_user = query
        .user
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .unwrap_or(&state.default_github_user);

    if !is_valid_github_username(requested_user) {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(ErrorResponse {
                error: "Invalid GitHub username".to_string(),
            }),
        ));
    }

    let cache_key = requested_user.to_ascii_lowercase();

    {
        let cache = state.github_cache.read().await;
        if let Some(entry) = cache
            .get(&cache_key)
            .filter(|entry| entry.fetched_at.elapsed() < GITHUB_CACHE_TTL)
        {
            return Ok(Json(entry.repos.clone()));
        }
    }

    let url =
        format!("https://api.github.com/users/{requested_user}/repos?sort=updated&per_page=6");

    let response = state
        .http_client
        .get(&url)
        .header(reqwest::header::USER_AGENT, "portfolio-backend")
        .header(reqwest::header::ACCEPT, "application/vnd.github+json")
        .send()
        .await
        .map_err(|err| {
            tracing::error!(error = %err, user = %requested_user, "failed to reach GitHub API");
            (
                StatusCode::BAD_GATEWAY,
                Json(ErrorResponse {
                    error: "Failed to fetch repositories from GitHub".to_string(),
                }),
            )
        })?;

    if !response.status().is_success() {
        let upstream_status = response.status();
        let status = if upstream_status == reqwest::StatusCode::NOT_FOUND {
            StatusCode::NOT_FOUND
        } else {
            StatusCode::BAD_GATEWAY
        };
        tracing::warn!(
            status = %upstream_status,
            user = %requested_user,
            "GitHub API returned non-success status"
        );
        return Err((
            status,
            Json(ErrorResponse {
                error: format!("GitHub API responded with status {upstream_status}"),
            }),
        ));
    }

    let repos: Vec<GithubRepo> = response.json().await.map_err(|err| {
        tracing::error!(error = %err, "failed to parse GitHub API response");
        (
            StatusCode::BAD_GATEWAY,
            Json(ErrorResponse {
                error: "Failed to parse GitHub API response".to_string(),
            }),
        )
    })?;

    {
        let mut cache = state.github_cache.write().await;
        cache.insert(
            cache_key,
            CachedGithubRepos {
                fetched_at: Instant::now(),
                repos: repos.clone(),
            },
        );
    }

    Ok(Json(repos))
}

async fn contact(
    State(state): State<AppState>,
    Json(payload): Json<ContactRequest>,
) -> Result<Json<ContactResponse>, (StatusCode, Json<ErrorResponse>)> {
    let name = payload.name.trim();
    let email = payload.email.trim();
    let message = payload.message.trim();

    if name.is_empty() || email.is_empty() || message.is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(ErrorResponse {
                error: "Fields name, email, and message must not be empty".to_string(),
            }),
        ));
    }

    if let Some(webhook_url) = &state.contact_webhook_url {
        let outgoing = ContactRequest {
            name: name.to_string(),
            email: email.to_string(),
            message: message.to_string(),
        };

        let response = state
            .http_client
            .post(webhook_url)
            .json(&outgoing)
            .send()
            .await
            .map_err(|err| {
                tracing::error!(error = %err, "failed to send contact webhook");
                (
                    StatusCode::BAD_GATEWAY,
                    Json(ErrorResponse {
                        error: "Failed to deliver contact message".to_string(),
                    }),
                )
            })?;

        if !response.status().is_success() {
            let upstream_status = response.status();
            tracing::error!(
                status = %upstream_status,
                "contact webhook returned non-success status"
            );
            return Err((
                StatusCode::BAD_GATEWAY,
                Json(ErrorResponse {
                    error: "Contact webhook rejected the message".to_string(),
                }),
            ));
        }
    } else {
        tracing::info!(
            name = %name,
            email = %email,
            message = %message,
            "contact message received"
        );
    }

    Ok(Json(ContactResponse { ok: true }))
}

fn build_app(state: AppState) -> Router {
    let static_files =
        ServeDir::new("./dist").not_found_service(ServeFile::new("./dist/index.html"));

    Router::new()
        .route("/api/health", get(health))
        .route("/api/github", get(github_repos))
        .route("/api/contact", post(contact))
        .fallback_service(static_files)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();

    let state = AppState::from_env();
    let port = env::var("PORT").unwrap_or_else(|_| "3000".to_string());
    let addr = format!("0.0.0.0:{port}");
    let listener = tokio::net::TcpListener::bind(&addr)
        .await
        .expect("failed to bind TCP listener");

    tracing::info!("listening on {}", addr);

    axum::serve(listener, build_app(state))
        .await
        .expect("server error");
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{
        body::{Body, to_bytes},
        http::{Request, header},
    };
    use tower::ServiceExt;

    fn test_state() -> AppState {
        AppState::new("FranRK".to_string(), None)
    }

    #[tokio::test]
    async fn health_endpoint_returns_expected_json() {
        let app = build_app(test_state());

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
        let app = build_app(test_state());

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
        let app = build_app(test_state());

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

        let response = build_app(state.clone())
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

        let invalid_response = build_app(state)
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

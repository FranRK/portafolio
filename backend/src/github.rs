use std::time::{Duration, Instant};

use axum::{
    Json,
    extract::{Query, State},
};
use serde::{Deserialize, Serialize};

use crate::{
    error::ApiError,
    state::{AppState, CachedGithubRepos},
};

pub const GITHUB_CACHE_TTL: Duration = Duration::from_secs(600);

#[derive(Deserialize)]
pub struct GithubQuery {
    pub user: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub struct GithubRepo {
    pub name: String,
    pub description: Option<String>,
    pub html_url: String,
    pub language: Option<String>,
    pub stargazers_count: u64,
    pub forks_count: u64,
    pub updated_at: String,
}

pub fn is_valid_github_username(user: &str) -> bool {
    !user.is_empty()
        && user.len() <= 39
        && !user.starts_with('-')
        && !user.ends_with('-')
        && user.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
}

pub async fn get_repos(
    State(state): State<AppState>,
    Query(query): Query<GithubQuery>,
) -> Result<Json<Vec<GithubRepo>>, ApiError> {
    let requested_user = query
        .user
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .unwrap_or(&state.default_github_user);

    if !is_valid_github_username(requested_user) {
        return Err(ApiError::BadRequest("Invalid GitHub username".to_string()));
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
            ApiError::BadGateway("Failed to fetch repositories from GitHub".to_string())
        })?;

    if !response.status().is_success() {
        let upstream_status = response.status();
        tracing::warn!(
            status = %upstream_status,
            user = %requested_user,
            "GitHub API returned non-success status"
        );
        let msg = format!("GitHub API responded with status {upstream_status}");
        return Err(if upstream_status == reqwest::StatusCode::NOT_FOUND {
            ApiError::NotFound(msg)
        } else {
            ApiError::BadGateway(msg)
        });
    }

    let repos: Vec<GithubRepo> = response.json().await.map_err(|err| {
        tracing::error!(error = %err, "failed to parse GitHub API response");
        ApiError::BadGateway("Failed to parse GitHub API response".to_string())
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

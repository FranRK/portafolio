use std::{
    collections::HashMap,
    sync::Arc,
    time::{Duration, Instant},
};

use tokio::sync::RwLock;

use crate::{config::AppConfig, github::GithubRepo};

#[derive(Clone)]
pub struct CachedGithubRepos {
    pub fetched_at: Instant,
    pub repos: Vec<GithubRepo>,
}

#[derive(Clone)]
pub struct AppState {
    pub http_client: reqwest::Client,
    pub default_github_user: String,
    pub contact_webhook_url: Option<String>,
    pub github_cache: Arc<RwLock<HashMap<String, CachedGithubRepos>>>,
}

impl AppState {
    pub fn from_config(config: &AppConfig) -> Self {
        Self::new(
            config.default_github_user.clone(),
            config.contact_webhook_url.clone(),
        )
    }

    pub fn new(default_github_user: String, contact_webhook_url: Option<String>) -> Self {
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

use axum::{Json, extract::State};
use serde::{Deserialize, Serialize};

use crate::{error::ApiError, state::AppState};

#[derive(Deserialize, Serialize)]
pub struct ContactRequest {
    pub name: String,
    pub email: String,
    pub message: String,
}

#[derive(Serialize)]
pub struct ContactResponse {
    pub ok: bool,
}

pub async fn submit_contact(
    State(state): State<AppState>,
    Json(payload): Json<ContactRequest>,
) -> Result<Json<ContactResponse>, ApiError> {
    let name = payload.name.trim();
    let email = payload.email.trim();
    let message = payload.message.trim();

    if name.is_empty() || email.is_empty() || message.is_empty() {
        return Err(ApiError::BadRequest(
            "Fields name, email, and message must not be empty".to_string(),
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
                ApiError::BadGateway("Failed to deliver contact message".to_string())
            })?;

        if !response.status().is_success() {
            let upstream_status = response.status();
            tracing::error!(
                status = %upstream_status,
                "contact webhook returned non-success status"
            );
            return Err(ApiError::BadGateway(
                "Contact webhook rejected the message".to_string(),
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

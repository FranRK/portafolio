export interface HealthResponse {
	status: string;
	service: string;
}

export interface GithubRepo {
	name: string;
	description: string | null;
	html_url: string;
	language: string | null;
	stargazers_count: number;
	forks_count: number;
	updated_at: string;
}

export interface ContactPayload {
	name: string;
	email: string;
	message: string;
}

export interface ContactResponse {
	ok: boolean;
}

export interface ApiErrorResponse {
	error?: string;
}

export async function fetchHealth(): Promise<HealthResponse> {
	const response = await fetch('/api/health');
	if (!response.ok) {
		throw new Error(`HTTP ${response.status}`);
	}
	return (await response.json()) as HealthResponse;
}

export async function fetchGithubRepos(userArg?: string): Promise<GithubRepo[]> {
	const query = userArg ? `?user=${encodeURIComponent(userArg)}` : '';
	const response = await fetch(`/api/github${query}`);

	if (!response.ok) {
		const errBody = (await response.json().catch(() => ({}))) as ApiErrorResponse;
		throw new Error(errBody.error ?? `HTTP ${response.status}`);
	}

	return (await response.json()) as GithubRepo[];
}

export async function postContactMessage(payload: ContactPayload): Promise<void> {
	const response = await fetch('/api/contact', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload)
	});

	if (!response.ok) {
		const errBody = (await response.json().catch(() => ({}))) as ApiErrorResponse;
		throw new Error(errBody.error ?? `HTTP ${response.status}`);
	}

	const data = (await response.json()) as ContactResponse;
	if (!data.ok) {
		throw new Error('Respuesta inesperada del servidor');
	}
}

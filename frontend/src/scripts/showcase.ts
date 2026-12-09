import { fetchHealth } from './api';

export async function refreshHealth(): Promise<void> {
	const healthDot = document.getElementById('health-dot');
	const healthText = document.getElementById('health-text');
	if (!healthDot || !healthText) return;

	try {
		const data = await fetchHealth();
		healthDot.className = 'health-dot is-online size-[7px] shrink-0 bg-dracula-green';
		healthText.className = 'health-text is-online text-dracula-green';
		healthText.textContent = `${data.status.toUpperCase()} · ${data.service}`;
	} catch (error) {
		const message = error instanceof Error ? error.message : 'unreachable';
		healthDot.className = 'health-dot is-offline size-[7px] shrink-0 bg-dracula-red';
		healthText.className = 'health-text is-offline text-dracula-red';
		healthText.textContent = `OFFLINE · ${message}`;
	}
}

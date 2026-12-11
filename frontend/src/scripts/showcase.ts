import { fetchHealth } from './api';

export async function refreshHealth(): Promise<void> {
	const healthDot = document.getElementById('health-dot');
	const healthText = document.getElementById('health-text');
	if (!healthDot || !healthText) return;

	try {
		const data = await fetchHealth();
		healthText.removeAttribute('data-i18n');
		healthDot.className = 'health-dot is-online size-2 shrink-0 rounded-none border border-ink bg-mint';
		healthText.className = 'health-text is-online font-semibold text-mint';
		healthText.textContent = `${data.status.toUpperCase()} · ${data.service}`;
	} catch (error) {
		const message = error instanceof Error ? error.message : 'unreachable';
		healthText.removeAttribute('data-i18n');
		healthDot.className = 'health-dot is-offline size-2 shrink-0 rounded-none border border-ink bg-crimson';
		healthText.className = 'health-text is-offline font-semibold text-crimson';
		healthText.textContent = `OFFLINE · ${message}`;
	}
}

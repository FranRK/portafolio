export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'portfolio-theme';

function getSystemTheme(): ResolvedTheme {
	if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
		return 'light';
	}
	return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getThemePreference(): ThemePreference {
	try {
		const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
		if (saved === 'light' || saved === 'dark') {
			return saved;
		}
	} catch {
		// Ignore storage access restrictions
	}
	return 'system';
}

export function getThemeState(): { preference: ThemePreference; resolved: ResolvedTheme } {
	const preference = getThemePreference();
	const resolved = preference === 'system' ? getSystemTheme() : preference;
	return { preference, resolved };
}

function syncThemeToggleButton(resolved: ResolvedTheme, preference: ThemePreference): void {
	const toggleBtn = document.getElementById('toggle-theme-btn') as HTMLButtonElement | null;
	if (!toggleBtn) return;

	const isDark = resolved === 'dark';
	const labelEl = document.getElementById('theme-toggle-label');
	if (labelEl) {
		labelEl.textContent = isDark ? 'Modo día' : 'Modo noche';
	} else {
		toggleBtn.textContent = isDark ? 'Modo día' : 'Modo noche';
	}
	toggleBtn.setAttribute('aria-pressed', String(isDark));
	toggleBtn.setAttribute(
		'title',
		preference === 'system'
			? `Tema siguiendo el sistema (${isDark ? 'nocturno' : 'claro'})`
			: `Tema manual (${isDark ? 'nocturno' : 'claro'})`
	);
}

export function setThemePreference(preference: ThemePreference): ResolvedTheme {
	const resolved = preference === 'system' ? getSystemTheme() : preference;
	document.documentElement.dataset.theme = resolved;

	try {
		if (preference === 'system') {
			window.localStorage.removeItem(THEME_STORAGE_KEY);
		} else {
			window.localStorage.setItem(THEME_STORAGE_KEY, preference);
		}
	} catch {
		// Ignore storage write errors
	}

	syncThemeToggleButton(resolved, preference);
	return resolved;
}

export function initTheme(): void {
	const { preference, resolved } = getThemeState();
	document.documentElement.dataset.theme = resolved;
	syncThemeToggleButton(resolved, preference);

	const toggleBtn = document.getElementById('toggle-theme-btn') as HTMLButtonElement | null;
	toggleBtn?.addEventListener('click', () => {
		const current = getThemeState();
		setThemePreference(current.resolved === 'dark' ? 'light' : 'dark');
	});

	if (typeof window.matchMedia === 'function') {
		const media = window.matchMedia('(prefers-color-scheme: dark)');
		media.addEventListener('change', () => {
			if (getThemePreference() === 'system') {
				setThemePreference('system');
			}
		});
	}
}

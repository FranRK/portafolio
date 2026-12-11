import { getLanguage, onLanguageChange } from './i18n';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'portfolio-theme';
const THEME_TRANSITION_MS = 480;

type ViewTransitionDocument = Document & {
	startViewTransition?: (updateCallback: () => void) => {
		ready: Promise<void>;
		finished: Promise<void>;
	};
};

let fallbackTransitionTimer: number | null = null;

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
	const isEn = getLanguage() === 'en';
	toggleBtn.setAttribute('aria-pressed', String(isDark));
	toggleBtn.setAttribute(
		'aria-label',
		isEn
			? isDark
				? 'Switch to light mode'
				: 'Switch to dark mode'
			: isDark
				? 'Cambiar a modo día'
				: 'Cambiar a modo noche'
	);
	toggleBtn.setAttribute(
		'title',
		isEn
			? preference === 'system'
				? `Following system theme (${isDark ? 'dark' : 'light'})`
				: `Manual theme (${isDark ? 'dark' : 'light'})`
			: preference === 'system'
				? `Tema siguiendo el sistema (${isDark ? 'nocturno' : 'claro'})`
				: `Tema manual (${isDark ? 'nocturno' : 'claro'})`
	);
}

function applyThemeToDom(resolved: ResolvedTheme, preference: ThemePreference): void {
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
}

function getTransitionOrigin(): { x: number; y: number; radius: number } {
	const toggleBtn = document.getElementById('toggle-theme-btn');
	const rect = toggleBtn?.getBoundingClientRect();
	const hasRect = Boolean(rect && rect.width > 0 && rect.height > 0);
	const x = hasRect && rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
	const y = hasRect && rect ? rect.top + rect.height / 2 : 24;
	const radius = Math.hypot(
		Math.max(x, window.innerWidth - x),
		Math.max(y, window.innerHeight - y)
	);
	return { x, y, radius };
}

function triggerFallbackTransition(applyFn: () => void): void {
	if (fallbackTransitionTimer !== null) {
		window.clearTimeout(fallbackTransitionTimer);
	}
	document.documentElement.classList.add('theme-transitioning');
	applyFn();
	fallbackTransitionTimer = window.setTimeout(() => {
		document.documentElement.classList.remove('theme-transitioning');
		fallbackTransitionTimer = null;
	}, THEME_TRANSITION_MS);
}

export function setThemePreference(preference: ThemePreference): ResolvedTheme {
	const prevResolved: ResolvedTheme =
		document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
	const resolved = preference === 'system' ? getSystemTheme() : preference;
	const reducedMotion =
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	if (resolved === prevResolved || reducedMotion) {
		applyThemeToDom(resolved, preference);
		return resolved;
	}

	const vtDoc = document as ViewTransitionDocument;
	if (typeof vtDoc.startViewTransition === 'function') {
		const { x, y, radius } = getTransitionOrigin();
		const transition = vtDoc.startViewTransition(() => {
			applyThemeToDom(resolved, preference);
		});
		transition.ready
			.then(() => {
				document.documentElement.animate(
					{
						clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]
					},
					{
						duration: THEME_TRANSITION_MS,
						easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
						pseudoElement: '::view-transition-new(root)'
					}
				);
			})
			.catch(() => {
				// Ignore skipped/aborted transitions on rapid toggles
			});
		return resolved;
	}

	triggerFallbackTransition(() => applyThemeToDom(resolved, preference));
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

	onLanguageChange(() => {
		const state = getThemeState();
		syncThemeToggleButton(state.resolved, state.preference);
	});
}

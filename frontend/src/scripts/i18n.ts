import { type Language, STATIC_TRANSLATIONS } from '../data/i18n';

const LANG_STORAGE_KEY = 'portfolio-lang';
const listeners = new Set<(lang: Language) => void>();

export function getLanguage(): Language {
	if (typeof document !== 'undefined') {
		const ds = document.documentElement.dataset.lang;
		if (ds === 'en' || ds === 'es') return ds;
	}
	try {
		const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
		if (saved === 'en' || saved === 'es') return saved;
	} catch {
		// Ignore storage restrictions
	}
	return 'es';
}

export function t(key: string, lang: Language = getLanguage()): string {
	return STATIC_TRANSLATIONS[lang][key] ?? STATIC_TRANSLATIONS.es[key] ?? '';
}

function syncLangButton(lang: Language): void {
	const btn = document.getElementById('toggle-lang-btn') as HTMLButtonElement | null;
	if (!btn) return;

	const isEn = lang === 'en';
	const codeEl = document.getElementById('lang-toggle-code');
	if (codeEl) {
		codeEl.textContent = isEn ? 'UK' : 'ARG';
	}
	const argFlag = btn.querySelector<SVGElement>('.lang-flag-arg');
	const ukFlag = btn.querySelector<SVGElement>('.lang-flag-uk');
	argFlag?.toggleAttribute('hidden', isEn);
	ukFlag?.toggleAttribute('hidden', !isEn);

	btn.setAttribute('aria-pressed', String(isEn));
	btn.setAttribute(
		'aria-label',
		isEn ? 'Language: English (UK). Switch to Spanish (ARG)' : 'Idioma: Español (ARG). Cambiar a inglés (UK)'
	);
	btn.setAttribute(
		'title',
		isEn ? 'Switch language to Español (ARG)' : 'Cambiar idioma a English (UK)'
	);
}

export function applyTranslations(lang: Language): void {
	const dict = STATIC_TRANSLATIONS[lang];

	for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
		const key = el.dataset.i18n;
		if (!key) continue;
		const val = dict[key];
		if (val === undefined) continue;

		const suffix = el.dataset.i18nSuffix ?? '';
		const prefix = el.dataset.i18nPrefix ?? '';
		if (el.dataset.i18nMode === 'prefix') {
			el.textContent = `${val}${suffix}`;
		} else if (el.dataset.i18nMode === 'suffix') {
			el.textContent = `${prefix}${val}`;
		} else {
			el.textContent = val;
		}
	}

	for (const el of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]')) {
		const key = el.dataset.i18nPlaceholder;
		if (!key) continue;
		const val = dict[key];
		if (val !== undefined) {
			el.placeholder = val;
		}
	}

	document.documentElement.lang = lang;
	document.documentElement.dataset.lang = lang;
	syncLangButton(lang);
}

export function setLanguage(lang: Language): void {
	try {
		window.localStorage.setItem(LANG_STORAGE_KEY, lang);
	} catch {
		// Ignore storage write errors
	}
	applyTranslations(lang);
	for (const cb of listeners) {
		cb(lang);
	}
}

export function onLanguageChange(callback: (lang: Language) => void): () => void {
	listeners.add(callback);
	return () => {
		listeners.delete(callback);
	};
}

export function initLanguage(): void {
	const initial = getLanguage();
	applyTranslations(initial);

	const btn = document.getElementById('toggle-lang-btn') as HTMLButtonElement | null;
	btn?.addEventListener('click', () => {
		const current = getLanguage();
		setLanguage(current === 'es' ? 'en' : 'es');
	});
}

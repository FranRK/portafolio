import { type Language, STATIC_TRANSLATIONS } from '../data/i18n';

const LANG_STORAGE_KEY = 'portfolio-lang';
const LANG_TRANSITION_MS = 380;
const listeners = new Set<(lang: Language) => void>();

type ViewTransitionDocument = Document & {
	startViewTransition?: (updateCallback: () => void) => {
		ready: Promise<void>;
		finished: Promise<void>;
	};
};

let fallbackLangTimer: number | null = null;
let btnFlipTimer: number | null = null;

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

function triggerButtonFlip(): void {
	const btn = document.getElementById('toggle-lang-btn');
	if (!btn) return;
	if (btnFlipTimer !== null) {
		window.clearTimeout(btnFlipTimer);
	}
	btn.classList.remove('is-lang-flipping');
	void btn.offsetWidth;
	btn.classList.add('is-lang-flipping');
	btnFlipTimer = window.setTimeout(() => {
		btn.classList.remove('is-lang-flipping');
		btnFlipTimer = null;
	}, LANG_TRANSITION_MS);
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
	const prevLang = getLanguage();
	const reducedMotion =
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	try {
		window.localStorage.setItem(LANG_STORAGE_KEY, lang);
	} catch {
		// Ignore storage write errors
	}

	const applyAll = () => {
		applyTranslations(lang);
		for (const cb of listeners) {
			cb(lang);
		}
	};

	if (prevLang === lang || reducedMotion) {
		applyAll();
		return;
	}

	triggerButtonFlip();

	const vtDoc = document as ViewTransitionDocument;
	if (typeof vtDoc.startViewTransition === 'function') {
		const goingEnglish = lang === 'en';
		const transition = vtDoc.startViewTransition(applyAll);
		transition.ready
			.then(() => {
				document.documentElement.animate(
					{
						clipPath: goingEnglish
							? ['inset(0 100% 0 0)', 'inset(0 0% 0 0)']
							: ['inset(0 0 0 100%)', 'inset(0 0 0 0%)'],
						transform: goingEnglish
							? ['translateX(-14px)', 'translateX(0px)']
							: ['translateX(14px)', 'translateX(0px)']
					},
					{
						duration: LANG_TRANSITION_MS,
						easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
						pseudoElement: '::view-transition-new(root)'
					}
				);
				document.documentElement.animate(
					{
						opacity: [1, 0.45],
						transform: goingEnglish
							? ['translateX(0px)', 'translateX(10px)']
							: ['translateX(0px)', 'translateX(-10px)']
					},
					{
						duration: LANG_TRANSITION_MS,
						easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
						pseudoElement: '::view-transition-old(root)'
					}
				);
			})
			.catch(() => {
				// Ignore skipped/aborted transitions on rapid clicks
			});
		return;
	}

	if (fallbackLangTimer !== null) {
		window.clearTimeout(fallbackLangTimer);
	}
	document.documentElement.classList.add('lang-transitioning');
	applyAll();
	fallbackLangTimer = window.setTimeout(() => {
		document.documentElement.classList.remove('lang-transitioning');
		fallbackLangTimer = null;
	}, LANG_TRANSITION_MS);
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

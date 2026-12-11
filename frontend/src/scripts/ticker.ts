import { type Language } from '../data/i18n';
import { getLanguage, onLanguageChange } from './i18n';

const TICKER_MESSAGES: Record<Language, readonly string[]> = {
	es: [
		'Ctrl + . para abrir o cerrar la consola',
		'tip: whoami | quiensoy — breve descripción',
		'tip: projects — lista repositorios en vivo',
		'tip: open github | open linkedin',
		'tip: open projects portafolio — abre el repo',
		'tip: open projects mariobros-uns --web — abre la ficha',
		'tip: mode dark | light | system — cambia el tema',
		'tip: clear — limpia la consola'
	],
	en: [
		'Ctrl + . to open or close the console',
		'tip: whoami | quiensoy — short summary',
		'tip: projects — list live repositories',
		'tip: open github | open linkedin',
		'tip: open projects portafolio — open repo',
		'tip: open projects mariobros-uns --web — open article',
		'tip: mode dark | light | system — switch theme',
		'tip: clear — clear the console'
	]
};

export function initCommandTicker(): void {
	const targets = document.querySelectorAll<HTMLElement>('[data-command-ticker]');
	if (targets.length === 0) return;

	let index = 0;

	const renderCurrent = (animate: boolean) => {
		const messages = TICKER_MESSAGES[getLanguage()];
		const nextText = messages[index % messages.length] ?? messages[0];

		if (!animate) {
			for (const el of targets) {
				el.textContent = nextText;
			}
			return;
		}

		for (const el of targets) {
			el.classList.add('is-swapping');
		}

		window.setTimeout(() => {
			for (const el of targets) {
				el.textContent = nextText;
				el.classList.remove('is-swapping');
			}
		}, 220);
	};

	onLanguageChange(() => {
		index = 0;
		renderCurrent(false);
	});

	renderCurrent(false);

	window.setInterval(() => {
		const messages = TICKER_MESSAGES[getLanguage()];
		index = (index + 1) % messages.length;
		renderCurrent(true);
	}, 3500);
}

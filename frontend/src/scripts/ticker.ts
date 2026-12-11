const TICKER_MESSAGES = [
	'Ctrl + . para abrir o cerrar la consola',
	'tip: whoami | quiensoy — breve descripción',
	'tip: projects — lista repositorios en vivo',
	'tip: open github | open linkedin',
	'tip: open projects portafolio — abre el repo',
	'tip: open projects mariobros-uns --web — abre la ficha',
	'tip: mode dark | light | system — cambia el tema',
	'tip: clear — limpia la consola'
] as const;

export function initCommandTicker(): void {
	const targets = document.querySelectorAll<HTMLElement>('[data-command-ticker]');
	if (targets.length === 0) return;

	let index = 0;

	window.setInterval(() => {
		index = (index + 1) % TICKER_MESSAGES.length;
		const nextText = TICKER_MESSAGES[index] ?? TICKER_MESSAGES[0];

		for (const el of targets) {
			el.classList.add('is-swapping');
		}

		window.setTimeout(() => {
			for (const el of targets) {
				el.textContent = nextText;
				el.classList.remove('is-swapping');
			}
		}, 220);
	}, 3500);
}

import { isEditableTarget } from './dom';

const SPREAD_ORDER = ['sobre-mi', 'proyectos', 'stack', 'contacto'] as const;

export function initMagazineSpreads(): void {
	const spreads = Array.from(document.querySelectorAll<HTMLElement>('[data-spread-id]'));
	if (spreads.length === 0) return;

	const navTabs = document.querySelectorAll<HTMLElement>('[data-spread-tab]');
	const goTriggers = document.querySelectorAll<HTMLElement>('[data-go-spread]');
	const prevBtn = document.getElementById('prev-spread-btn') as HTMLButtonElement | null;
	const nextBtn = document.getElementById('next-spread-btn') as HTMLButtonElement | null;
	const counterEl = document.getElementById('spread-counter');
	const terminalPanel = document.getElementById('terminal-panel');
	const wipModal = document.getElementById('wip-modal');

	const order = spreads.map((el) => el.dataset.spreadId ?? '').filter(Boolean);
	const spreadIds = order.length > 0 ? order : [...SPREAD_ORDER];

	let activeIndex = 0;

	function resolveInitialSpread(): string {
		const rawHash = window.location.hash.replace(/^#/, '').trim();
		return spreadIds.includes(rawHash) ? rawHash : spreadIds[0] ?? 'sobre-mi';
	}

	function showSpread(targetId: string, updateHash = true): void {
		const nextIdx = spreadIds.indexOf(targetId);
		if (nextIdx === -1) return;
		activeIndex = nextIdx;

		for (const section of spreads) {
			const isMatch = section.dataset.spreadId === targetId;
			section.hidden = !isMatch;
			section.classList.toggle('is-active', isMatch);
		}

		for (const tab of navTabs) {
			const isMatch = tab.dataset.spreadTab === targetId;
			tab.classList.toggle('is-active', isMatch);
			if (isMatch) {
				tab.setAttribute('aria-current', 'page');
			} else {
				tab.removeAttribute('aria-current');
			}
		}

		if (counterEl) {
			const currentLabel = String(activeIndex + 1).padStart(2, '0');
			const totalLabel = String(spreadIds.length).padStart(2, '0');
			counterEl.textContent = `Pliego ${currentLabel} / ${totalLabel}`;
		}

		if (prevBtn) prevBtn.disabled = activeIndex <= 0;
		if (nextBtn) nextBtn.disabled = activeIndex >= spreadIds.length - 1;

		if (updateHash && window.location.hash !== `#${targetId}`) {
			window.history.replaceState(null, '', `#${targetId}`);
		}
	}

	function stepSpread(delta: number): void {
		const target = spreadIds[activeIndex + delta];
		if (target) {
			showSpread(target);
		}
	}

	for (const tab of navTabs) {
		tab.addEventListener('click', (event: MouseEvent) => {
			const targetId = tab.dataset.spreadTab;
			if (!targetId) return;
			event.preventDefault();
			showSpread(targetId);
		});
	}

	for (const trigger of goTriggers) {
		trigger.addEventListener('click', (event: MouseEvent) => {
			const targetId = trigger.dataset.goSpread;
			if (!targetId) return;
			event.preventDefault();
			showSpread(targetId);
		});
	}

	prevBtn?.addEventListener('click', () => stepSpread(-1));
	nextBtn?.addEventListener('click', () => stepSpread(1));

	window.addEventListener('hashchange', () => {
		const targetId = resolveInitialSpread();
		showSpread(targetId, false);
	});

	document.addEventListener('keydown', (event: KeyboardEvent) => {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (isEditableTarget(event.target)) return;
		if (terminalPanel && !terminalPanel.hidden) return;
		if (wipModal && !wipModal.hidden) return;

		if (event.key === 'ArrowRight') {
			event.preventDefault();
			stepSpread(1);
		} else if (event.key === 'ArrowLeft') {
			event.preventDefault();
			stepSpread(-1);
		}
	});

	showSpread(resolveInitialSpread(), false);
}

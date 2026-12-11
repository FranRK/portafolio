import { isEditableTarget } from './dom';
import { getLanguage, onLanguageChange } from './i18n';

const SPREAD_ORDER = ['sobre-mi', 'proyectos', 'stack', 'contacto'] as const;
const FLIP_CLASSES = [
	'is-flipping-out-forward',
	'is-flipping-in-forward',
	'is-flipping-in-backward',
	'is-staying-under-backward'
] as const;
const FLIP_DURATION_MS = 620;

export function initMagazineSpreads(): void {
	const book = document.querySelector<HTMLElement>('.magazine-book');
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
	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

	let activeIndex = -1;
	let cleanupFlipTimer: number | null = null;
	let activeAnimatedSection: HTMLElement | null = null;
	let activeAnimationListener: ((event: AnimationEvent) => void) | null = null;

	function resolveInitialSpread(): string {
		const rawHash = window.location.hash.replace(/^#/, '').trim();
		return spreadIds.includes(rawHash) ? rawHash : spreadIds[0] ?? 'sobre-mi';
	}

	function clearPendingFlip(currentId: string): void {
		if (cleanupFlipTimer !== null) {
			window.clearTimeout(cleanupFlipTimer);
			cleanupFlipTimer = null;
		}
		if (activeAnimatedSection && activeAnimationListener) {
			activeAnimatedSection.removeEventListener('animationend', activeAnimationListener);
		}
		activeAnimatedSection = null;
		activeAnimationListener = null;
		if (book) book.style.minHeight = '';

		for (const section of spreads) {
			section.classList.remove(...FLIP_CLASSES);
			const isMatch = section.dataset.spreadId === currentId;
			section.hidden = !isMatch;
			section.classList.toggle('is-active', isMatch);
		}
	}

	function showSpread(targetId: string, updateHash = true, animate = true): void {
		const nextIdx = spreadIds.indexOf(targetId);
		if (nextIdx === -1) return;
		if (nextIdx === activeIndex) return;

		const prevIdx = activeIndex;
		const prevSection = prevIdx >= 0 ? spreads[prevIdx] ?? null : null;
		const nextSection = spreads[nextIdx] ?? null;
		if (!nextSection) return;

		const prevHeight = prevSection ? prevSection.offsetHeight : 0;
		clearPendingFlip(targetId);
		activeIndex = nextIdx;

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
			const prefix = getLanguage() === 'en' ? 'Spread' : 'Pliego';
			counterEl.textContent = `${prefix} ${currentLabel} / ${totalLabel}`;
		}

		if (prevBtn) prevBtn.disabled = activeIndex <= 0;
		if (nextBtn) nextBtn.disabled = activeIndex >= spreadIds.length - 1;

		if (updateHash && window.location.hash !== `#${targetId}`) {
			window.history.replaceState(null, '', `#${targetId}`);
		}

		const shouldAnimate =
			animate && prevSection !== null && prevSection !== nextSection && !reducedMotion.matches;

		if (!shouldAnimate) {
			return;
		}

		const isForward = nextIdx > prevIdx;
		prevSection.hidden = false;
		nextSection.hidden = false;

		if (book) {
			const maxHeight = Math.max(prevHeight, nextSection.offsetHeight);
			if (maxHeight > 0) {
				book.style.minHeight = `${maxHeight}px`;
			}
		}

		if (isForward) {
			prevSection.classList.add('is-flipping-out-forward');
			nextSection.classList.add('is-flipping-in-forward');
		} else {
			prevSection.classList.add('is-staying-under-backward');
			nextSection.classList.add('is-flipping-in-backward');
		}

		const watchedSection = isForward ? prevSection : nextSection;
		const finishFlip = () => clearPendingFlip(targetId);

		const expectedAnimation = isForward ? 'page-turn-out-forward' : 'page-turn-in-backward';
		activeAnimatedSection = watchedSection;
		activeAnimationListener = (event: AnimationEvent) => {
			if (event.target !== watchedSection || event.animationName !== expectedAnimation) return;
			finishFlip();
		};
		watchedSection.addEventListener('animationend', activeAnimationListener);
		cleanupFlipTimer = window.setTimeout(finishFlip, FLIP_DURATION_MS);

		if (window.scrollY > 36) {
			window.scrollTo({ top: 0, behavior: 'smooth' });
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

	onLanguageChange((lang) => {
		if (counterEl && activeIndex >= 0) {
			const currentLabel = String(activeIndex + 1).padStart(2, '0');
			const totalLabel = String(spreadIds.length).padStart(2, '0');
			const prefix = lang === 'en' ? 'Spread' : 'Pliego';
			counterEl.textContent = `${prefix} ${currentLabel} / ${totalLabel}`;
		}
	});

	showSpread(resolveInitialSpread(), false, false);
}

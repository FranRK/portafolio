import { isEditableTarget } from './dom';
import { getLanguage, onLanguageChange } from './i18n';

const SPREAD_ORDER = ['sobre-mi', 'proyectos', 'stack', 'contacto'] as const;
const FLIP_CLASSES = [
	'is-flipping-out-forward',
	'is-flipping-in-forward',
	'is-flipping-in-backward',
	'is-staying-under-backward'
] as const;
const FLIP_DURATION_MS = 680;
const SWIPE_DURATION_MS = 240;
const SWIPE_LOCK_DISTANCE_PX = 10;
const SWIPE_COMMIT_RATIO = 0.22;
const SWIPE_FLICK_MIN_PX = 36;
const SWIPE_FLICK_VELOCITY = 0.32;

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

	let swipeAxis: 'pending' | 'horizontal' | 'vertical' | null = null;
	let swipeStartX = 0;
	let swipeStartY = 0;
	let swipeStartTime = 0;
	let swipeLastDx = 0;
	let swipeDir: -1 | 0 | 1 = 0;
	let swipeWidth = 0;
	let swipeCurrentSection: HTMLElement | null = null;
	let swipeTargetSection: HTMLElement | null = null;
	let swipeSettleTimer: number | null = null;
	let suppressClickUntil = 0;

	function resetSwipeTarget(): void {
		if (!swipeTargetSection) return;
		swipeTargetSection.style.transition = '';
		swipeTargetSection.style.transform = '';
		swipeTargetSection.style.top = '';
		swipeTargetSection.classList.remove('is-swipe-target');
		const currentId = spreadIds[activeIndex];
		if (swipeTargetSection.dataset.spreadId !== currentId) {
			swipeTargetSection.hidden = true;
		}
		swipeTargetSection = null;
	}

	function resetSwipeStyles(): void {
		if (swipeSettleTimer !== null) {
			window.clearTimeout(swipeSettleTimer);
			swipeSettleTimer = null;
		}
		book?.classList.remove('is-swiping');
		if (book) book.style.minHeight = '';

		if (swipeCurrentSection) {
			swipeCurrentSection.style.transition = '';
			swipeCurrentSection.style.transform = '';
			swipeCurrentSection.classList.remove('is-swipe-current');
			swipeCurrentSection = null;
		}
		resetSwipeTarget();
		swipeAxis = null;
		swipeDir = 0;
		swipeLastDx = 0;
	}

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
		resetSwipeStyles();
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

	const swipeHost = book?.parentElement ?? book;

	book?.addEventListener(
		'click',
		(event: MouseEvent) => {
			if (Date.now() < suppressClickUntil) {
				event.preventDefault();
				event.stopPropagation();
			}
		},
		true
	);

	function settleSwipe(commit: boolean): void {
		const current = swipeCurrentSection;
		const target = swipeTargetSection;
		const dir = swipeDir;
		const width = swipeWidth;
		const targetId = target?.dataset.spreadId ?? '';
		swipeAxis = null;

		if (!current) {
			resetSwipeStyles();
			return;
		}

		const shouldTurn = commit && target !== null && targetId.length > 0;
		if (reducedMotion.matches) {
			resetSwipeStyles();
			if (shouldTurn) {
				showSpread(targetId, true, false);
				if (window.scrollY > 36) window.scrollTo({ top: 0, behavior: 'auto' });
			}
			return;
		}

		const ease = `transform ${SWIPE_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
		current.style.transition = ease;
		if (target) target.style.transition = ease;

		if (shouldTurn && target) {
			current.style.transform = `translate3d(${dir === 1 ? -width : width}px, 0, 0)`;
			target.style.transform = 'translate3d(0px, 0, 0)';
			swipeSettleTimer = window.setTimeout(() => {
				resetSwipeStyles();
				showSpread(targetId, true, false);
				if (window.scrollY > 36) {
					window.scrollTo({ top: 0, behavior: 'smooth' });
				}
			}, SWIPE_DURATION_MS);
		} else {
			current.style.transform = 'translate3d(0px, 0, 0)';
			if (target) {
				target.style.transform = `translate3d(${dir === 1 ? width : -width}px, 0, 0)`;
			}
			swipeSettleTimer = window.setTimeout(() => {
				resetSwipeStyles();
			}, SWIPE_DURATION_MS);
		}
	}

	swipeHost?.addEventListener(
		'touchstart',
		(event: TouchEvent) => {
			if (event.touches.length !== 1) return;
			if (terminalPanel && !terminalPanel.hidden) return;
			if (wipModal && !wipModal.hidden) return;
			if (isEditableTarget(event.target)) return;

			if (swipeSettleTimer !== null) {
				resetSwipeStyles();
			}

			const touch = event.touches[0];
			swipeStartX = touch.clientX;
			swipeStartY = touch.clientY;
			swipeStartTime = performance.now();
			swipeAxis = 'pending';
			swipeLastDx = 0;
			swipeDir = 0;
		},
		{ passive: true }
	);

	swipeHost?.addEventListener(
		'touchmove',
		(event: TouchEvent) => {
			if (swipeAxis === null || swipeAxis === 'vertical' || event.touches.length !== 1) return;

			const touch = event.touches[0];
			const dx = touch.clientX - swipeStartX;
			const dy = touch.clientY - swipeStartY;

			if (swipeAxis === 'pending') {
				if (Math.abs(dx) < SWIPE_LOCK_DISTANCE_PX && Math.abs(dy) < SWIPE_LOCK_DISTANCE_PX) {
					return;
				}
				if (Math.abs(dy) >= Math.abs(dx)) {
					swipeAxis = 'vertical';
					return;
				}
				swipeAxis = 'horizontal';
				suppressClickUntil = Date.now() + 450;
				const currentId = spreadIds[activeIndex];
				if (currentId) clearPendingFlip(currentId);
				swipeWidth = Math.max(book?.clientWidth ?? window.innerWidth, 1);
			}

			event.preventDefault();
			const dir: -1 | 1 = dx < 0 ? 1 : -1;

			if (dir !== swipeDir) {
				resetSwipeTarget();
				swipeDir = dir;
				swipeCurrentSection = spreads[activeIndex] ?? null;
				const candidateIdx = activeIndex + dir;
				swipeTargetSection =
					candidateIdx >= 0 && candidateIdx < spreads.length ? (spreads[candidateIdx] ?? null) : null;

				book?.classList.add('is-swiping');
				if (swipeCurrentSection) {
					swipeCurrentSection.style.transition = '';
					swipeCurrentSection.classList.add('is-swipe-current');
				}
				if (swipeTargetSection && swipeCurrentSection) {
					swipeTargetSection.hidden = false;
					swipeTargetSection.style.transition = '';
					swipeTargetSection.classList.add('is-swipe-target');

					const activeHeight = swipeCurrentSection.offsetHeight;
					const targetHeight = swipeTargetSection.offsetHeight;
					const maxHeight = Math.max(activeHeight, targetHeight);
					if (book && maxHeight > 0) {
						book.style.minHeight = `${maxHeight}px`;
					}
					const bookTop = book ? book.getBoundingClientRect().top + window.scrollY : 0;
					const scrolledInBook = Math.max(0, window.scrollY - bookTop);
					const topOffset = Math.min(scrolledInBook, Math.max(0, maxHeight - targetHeight));
					swipeTargetSection.style.top = `${topOffset}px`;
				}
			}

			swipeLastDx = dx;
			if (!swipeCurrentSection) return;

			if (swipeTargetSection) {
				const clampedDx =
					dir === 1 ? Math.min(0, Math.max(-swipeWidth, dx)) : Math.max(0, Math.min(swipeWidth, dx));
				const targetOffsetX = dir === 1 ? swipeWidth + clampedDx : clampedDx - swipeWidth;
				swipeCurrentSection.style.transform = `translate3d(${clampedDx}px, 0, 0)`;
				swipeTargetSection.style.transform = `translate3d(${targetOffsetX}px, 0, 0)`;
			} else {
				const resisted = Math.sign(dx) * Math.min(48, Math.abs(dx) * 0.22);
				swipeCurrentSection.style.transform = `translate3d(${resisted}px, 0, 0)`;
			}
		},
		{ passive: false }
	);

	swipeHost?.addEventListener(
		'touchend',
		() => {
			if (swipeAxis !== 'horizontal') {
				swipeAxis = null;
				return;
			}
			suppressClickUntil = Date.now() + 350;
			const elapsed = Math.max(1, performance.now() - swipeStartTime);
			const velocity = Math.abs(swipeLastDx) / elapsed;
			const shouldCommit =
				swipeTargetSection !== null &&
				(Math.abs(swipeLastDx) >= swipeWidth * SWIPE_COMMIT_RATIO ||
					(Math.abs(swipeLastDx) >= SWIPE_FLICK_MIN_PX && velocity >= SWIPE_FLICK_VELOCITY));
			settleSwipe(shouldCommit);
		},
		{ passive: true }
	);

	swipeHost?.addEventListener(
		'touchcancel',
		() => {
			if (swipeAxis !== 'horizontal') {
				swipeAxis = null;
				return;
			}
			settleSwipe(false);
		},
		{ passive: true }
	);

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

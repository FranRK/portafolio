import { attachContactHandler } from './contactForm';
import { initLanguage } from './i18n';
import { initMagazineSpreads } from './magazine';
import { refreshHealth } from './showcase';
import { initTerminal } from './terminal';
import { initTheme } from './theme';
import { initCommandTicker } from './ticker';

function initWipModal(): { isOpen: () => boolean; close: () => void } {
	const wipModal = document.getElementById('wip-modal');
	const closeWipBtn = document.getElementById('close-wip-btn') as HTMLButtonElement | null;

	function isOpen(): boolean {
		return Boolean(wipModal && !wipModal.hidden);
	}

	function close(): void {
		if (!wipModal) return;
		wipModal.hidden = true;
	}

	closeWipBtn?.addEventListener('click', close);
	wipModal?.addEventListener('click', (event: MouseEvent) => {
		if (event.target === wipModal) {
			close();
		}
	});

	return { isOpen, close };
}

function initEditionEasterEgg(): { isOpen: () => boolean; close: () => void } {
	const triggerBtn = document.getElementById('edition-number-btn') as HTMLButtonElement | null;
	const callout = document.getElementById('edition-easter-egg');
	let hideTimer: number | null = null;

	function isOpen(): boolean {
		return Boolean(callout && !callout.hidden);
	}

	function close(): void {
		if (!callout) return;
		if (hideTimer !== null) {
			window.clearTimeout(hideTimer);
			hideTimer = null;
		}
		callout.hidden = true;
		triggerBtn?.setAttribute('aria-expanded', 'false');
	}

	function open(): void {
		if (!callout) return;
		if (hideTimer !== null) {
			window.clearTimeout(hideTimer);
		}
		callout.hidden = false;
		triggerBtn?.setAttribute('aria-expanded', 'true');
		hideTimer = window.setTimeout(close, 3600);
	}

	triggerBtn?.addEventListener('click', (event: MouseEvent) => {
		event.stopPropagation();
		if (isOpen()) {
			close();
		} else {
			open();
		}
	});

	document.addEventListener('click', (event: MouseEvent) => {
		if (!isOpen()) return;
		const target = event.target as Node | null;
		if (target && (callout?.contains(target) || triggerBtn?.contains(target))) return;
		close();
	});

	return { isOpen, close };
}

export function initPortfolio(): void {
	initTheme();
	const wip = initWipModal();
	const editionEgg = initEditionEasterEgg();
	const terminal = initTerminal();
	initMagazineSpreads();
	initCommandTicker();
	initLanguage();

	document.addEventListener('keydown', (event: KeyboardEvent) => {
		if (event.key !== 'Escape') return;
		if (wip.isOpen()) {
			wip.close();
		} else if (editionEgg.isOpen()) {
			editionEgg.close();
		} else if (terminal.isOpen()) {
			terminal.close();
		}
	});

	const visualForm = document.getElementById('visual-contact-form') as HTMLFormElement | null;
	const visualName = document.getElementById('visual-name') as HTMLInputElement | null;
	const visualEmail = document.getElementById('visual-email') as HTMLInputElement | null;
	const visualMessage = document.getElementById('visual-message') as HTMLTextAreaElement | null;
	const visualSubmit = document.getElementById('visual-submit') as HTMLButtonElement | null;
	const visualFeedback = document.getElementById('visual-feedback');

	if (visualForm && visualName && visualEmail && visualMessage && visualSubmit && visualFeedback) {
		attachContactHandler(
			visualForm,
			visualName,
			visualEmail,
			visualMessage,
			visualSubmit,
			visualFeedback
		);
	}

	void refreshHealth();
	window.setInterval(() => {
		void refreshHealth();
	}, 30000);
}

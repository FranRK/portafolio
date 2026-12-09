import { attachContactHandler } from './contactForm';
import { loadShowcaseProjects, refreshHealth } from './showcase';
import { initTerminal } from './terminal';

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

export function initPortfolio(): void {
	const wip = initWipModal();
	const terminal = initTerminal();

	document.addEventListener('keydown', (event: KeyboardEvent) => {
		if (event.key !== 'Escape') return;
		if (wip.isOpen()) {
			wip.close();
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

	const refreshProjectsBtn = document.getElementById(
		'refresh-projects-btn'
	) as HTMLButtonElement | null;

	refreshProjectsBtn?.addEventListener('click', () => {
		void loadShowcaseProjects(refreshProjectsBtn);
	});

	void refreshHealth();
	void loadShowcaseProjects(refreshProjectsBtn);
	window.setInterval(() => {
		void refreshHealth();
	}, 30000);
}

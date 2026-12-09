import { PROFILE } from '../data/profile';
import { fetchGithubRepos } from './api';
import { attachContactHandler } from './contactForm';
import { appendLine, createSafeLink, isEditableTarget } from './dom';

const AVAILABLE_COMMANDS = [
	'help',
	'about',
	'projects',
	'stack',
	'linkedin',
	'contact',
	'clear'
] as const;

export interface TerminalController {
	isOpen: () => boolean;
	open: () => void;
	close: () => void;
	toggle: () => void;
}

export function initTerminal(): TerminalController {
	const terminalPanel = document.getElementById('terminal-panel');
	const toggleTerminalBtn = document.getElementById(
		'toggle-terminal-btn'
	) as HTMLButtonElement | null;
	const openTerminalHeroBtn = document.getElementById(
		'open-terminal-hero-btn'
	) as HTMLButtonElement | null;
	const closeTerminalBtn = document.getElementById(
		'close-terminal-btn'
	) as HTMLButtonElement | null;

	const terminalOutput = document.getElementById('terminal-output');
	const promptForm = document.getElementById('prompt-form');
	const commandInput = document.getElementById('command-input') as HTMLInputElement | null;
	const commandButtons = document.querySelectorAll<HTMLButtonElement>('[data-cmd]');

	const commandHistory: string[] = [];
	let historyCursor = 0;

	function scrollToBottom(): void {
		if (terminalOutput) {
			terminalOutput.scrollTop = terminalOutput.scrollHeight;
		}
	}

	function isOpen(): boolean {
		return Boolean(terminalPanel && !terminalPanel.hidden);
	}

	function open(): void {
		if (!terminalPanel) return;
		terminalPanel.hidden = false;
		toggleTerminalBtn?.setAttribute('aria-expanded', 'true');
		toggleTerminalBtn?.classList.add('is-active');
		openTerminalHeroBtn?.setAttribute('aria-expanded', 'true');
		if (openTerminalHeroBtn) openTerminalHeroBtn.textContent = 'Cerrar consola';
		scrollToBottom();
		commandInput?.focus({ preventScroll: true });
	}

	function close(): void {
		if (!terminalPanel) return;
		terminalPanel.hidden = true;
		toggleTerminalBtn?.setAttribute('aria-expanded', 'false');
		toggleTerminalBtn?.classList.remove('is-active');
		openTerminalHeroBtn?.setAttribute('aria-expanded', 'false');
		if (openTerminalHeroBtn) openTerminalHeroBtn.textContent = 'Abrir consola';
	}

	function toggle(): void {
		if (isOpen()) {
			close();
		} else {
			open();
		}
	}

	function createEntry(commandText?: string): { entry: HTMLDivElement; body: HTMLDivElement } {
		const entry = document.createElement('div');
		entry.className = 'flex flex-col gap-1.5';

		if (commandText !== undefined) {
			const cmdLine = document.createElement('div');
			cmdLine.className = 'flex items-center gap-2 text-dracula-ink';

			const promptSpan = document.createElement('span');
			promptSpan.className = 'font-bold text-dracula-purple';
			promptSpan.textContent = '$';

			const textSpan = document.createElement('span');
			textSpan.textContent = commandText;

			cmdLine.append(promptSpan, textSpan);
			entry.appendChild(cmdLine);
		}

		const body = document.createElement('div');
		body.className = 'border-l border-dracula-comment pl-3 text-dracula-ink';
		entry.appendChild(body);

		terminalOutput?.appendChild(entry);
		scrollToBottom();

		return { entry, body };
	}

	function renderHelp(container: HTMLElement): void {
		appendLine(container, 'Comandos disponibles:', 'text-dracula-purple');

		const grid = document.createElement('div');
		grid.className = 'my-1 grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-[95px_1fr]';

		const entries: Array<[string, string]> = [
			['help', 'Lista todos los comandos disponibles'],
			['about', 'Perfil, carrera y enlaces principales'],
			['projects', 'Consulta /api/github (opcional: projects <usuario>)'],
			['stack', 'Tecnologías y arquitectura del proyecto'],
			['linkedin', 'Enlace directo a mi perfil de LinkedIn'],
			['contact', 'Despliega formulario conectado a POST /api/contact'],
			['clear', 'Limpia el historial de la consola']
		];

		for (const [cmd, desc] of entries) {
			const cmdEl = document.createElement('span');
			cmdEl.className = 'text-dracula-green';
			cmdEl.textContent = cmd;

			const descEl = document.createElement('span');
			descEl.className = 'text-dracula-dim';
			descEl.textContent = desc;

			grid.append(cmdEl, descEl);
		}

		container.appendChild(grid);
		appendLine(
			container,
			'Atajos: ↑/↓ historial · Tab autocompletar · Ctrl+L limpiar · Esc cerrar',
			'text-dracula-dim'
		);
	}

	function renderAbout(container: HTMLElement): void {
		const box = document.createElement('div');
		box.className = 'border-y border-dracula-rule py-2.5';

		const title = document.createElement('h2');
		title.className = 'm-0 mb-1.5 text-[13px] font-semibold text-dracula-purple';
		title.textContent = `${PROFILE.name} — ${PROFILE.role}`;

		box.appendChild(title);

		for (const paragraph of PROFILE.bio) {
			const p = document.createElement('p');
			p.className = 'm-0 mb-1.5 text-dracula-soft';
			p.textContent = paragraph;
			box.appendChild(p);
		}

		const linksLine = document.createElement('div');
		linksLine.className = 'mt-2 flex flex-wrap gap-3';

		linksLine.append(
			createSafeLink(PROFILE.linkedinUrl, 'LinkedIn'),
			createSafeLink(PROFILE.githubUrl, `GitHub (${PROFILE.githubUser})`)
		);

		box.appendChild(linksLine);
		container.appendChild(box);
	}

	function renderLinkedin(container: HTMLElement): void {
		const box = document.createElement('div');
		box.className = 'border-y border-dracula-rule py-2.5';

		const title = document.createElement('div');
		title.className = 'mb-1.5 text-[13px] font-semibold text-dracula-purple';
		title.textContent = 'LinkedIn — Perfil profesional';

		const desc = document.createElement('div');
		desc.className = 'mb-1.5 text-dracula-dim';
		desc.textContent = `${PROFILE.name} (${PROFILE.role})`;

		const link = createSafeLink(PROFILE.linkedinUrl, PROFILE.linkedinUrl);

		box.append(title, desc, link);
		container.appendChild(box);
	}

	function renderStack(container: HTMLElement): void {
		appendLine(container, 'Stack técnico:', 'text-dracula-purple');

		const grid = document.createElement('div');
		grid.className = 'mt-1.5 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3';

		for (const group of PROFILE.stackGroups) {
			const box = document.createElement('div');
			box.className = 'border-y border-dracula-rule py-2.5';

			const title = document.createElement('h3');
			title.className = 'm-0 mb-1.5 text-[13px] font-semibold text-dracula-pink';
			title.textContent = group.title;

			const list = document.createElement('ul');
			list.className = 'm-0 pl-4 text-dracula-soft';

			for (const item of group.items) {
				const li = document.createElement('li');
				li.textContent = item;
				list.appendChild(li);
			}

			box.append(title, list);
			grid.appendChild(box);
		}

		container.appendChild(grid);
	}

	async function renderProjects(container: HTMLElement, userArg?: string): Promise<void> {
		const statusLine = appendLine(container, 'Consultando /api/github...', 'text-dracula-purple');

		try {
			const repos = await fetchGithubRepos(userArg);
			statusLine.remove();

			if (repos.length === 0) {
				appendLine(container, 'No se encontraron repositorios públicos.', 'text-dracula-dim');
				return;
			}

			appendLine(
				container,
				`Mostrando ${repos.length} repositorios actualizados recientemente:`,
				'text-dracula-green'
			);

			const grid = document.createElement('div');
			grid.className = 'mt-1.5 flex flex-col';

			for (const repo of repos) {
				const card = document.createElement('article');
				card.className =
					'repo-card flex flex-col gap-1 border-b border-dracula-rule border-l-2 border-l-transparent px-2.5 py-2 hover:border-l-dracula-purple hover:bg-dracula-hover';

				const link = createSafeLink(
					repo.html_url,
					repo.name,
					'repo-name break-words font-semibold text-dracula-cyan'
				);

				const desc = document.createElement('p');
				desc.className = 'm-0 text-xs text-dracula-soft';
				desc.textContent = repo.description ?? 'Sin descripción';

				const meta = document.createElement('div');
				meta.className = 'flex flex-wrap gap-3 text-[11px] text-dracula-dim';

				if (repo.language) {
					const lang = document.createElement('span');
					lang.className = 'text-dracula-pink';
					lang.textContent = repo.language;
					meta.appendChild(lang);
				}

				const stars = document.createElement('span');
				stars.className = 'text-dracula-yellow';
				stars.textContent = `★ ${repo.stargazers_count}`;

				const forks = document.createElement('span');
				forks.textContent = `⑂ ${repo.forks_count}`;

				const updated = document.createElement('span');
				updated.textContent = `upd ${repo.updated_at.slice(0, 10)}`;

				meta.append(stars, forks, updated);
				card.append(link, desc, meta);
				grid.appendChild(card);
			}

			container.appendChild(grid);
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Error desconocido';
			statusLine.className = 'text-dracula-red';
			statusLine.textContent = `Error al consultar GitHub: ${message}`;
		} finally {
			scrollToBottom();
		}
	}

	function renderContact(container: HTMLElement): void {
		appendLine(
			container,
			'Completá el formulario para enviar un mensaje al backend:',
			'text-dracula-purple'
		);

		const form = document.createElement('form');
		form.className =
			'contact-form mt-2 flex max-w-[540px] flex-col gap-2.5 border-t border-dracula-rule py-3';

		const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

		const inputClasses =
			'w-full border border-dracula-comment bg-dracula-surface px-2.5 py-2 font-mono text-[13px] text-dracula-ink placeholder:text-dracula-dim focus:border-dracula-purple focus:bg-dracula-bar';

		const nameField = document.createElement('div');
		nameField.className = 'flex flex-col gap-1';
		const nameLabel = document.createElement('label');
		nameLabel.className = 'text-xs text-dracula-dim';
		nameLabel.htmlFor = `contact-name-${uid}`;
		nameLabel.textContent = 'Nombre';
		const nameInput = document.createElement('input');
		nameInput.id = `contact-name-${uid}`;
		nameInput.className = inputClasses;
		nameInput.type = 'text';
		nameInput.required = true;
		nameInput.placeholder = 'Tu nombre';
		nameField.append(nameLabel, nameInput);

		const emailField = document.createElement('div');
		emailField.className = 'flex flex-col gap-1';
		const emailLabel = document.createElement('label');
		emailLabel.className = 'text-xs text-dracula-dim';
		emailLabel.htmlFor = `contact-email-${uid}`;
		emailLabel.textContent = 'Email';
		const emailInput = document.createElement('input');
		emailInput.id = `contact-email-${uid}`;
		emailInput.className = inputClasses;
		emailInput.type = 'email';
		emailInput.required = true;
		emailInput.placeholder = 'tu@email.com';
		emailField.append(emailLabel, emailInput);

		const msgField = document.createElement('div');
		msgField.className = 'flex flex-col gap-1';
		const msgLabel = document.createElement('label');
		msgLabel.className = 'text-xs text-dracula-dim';
		msgLabel.htmlFor = `contact-msg-${uid}`;
		msgLabel.textContent = 'Mensaje';
		const msgInput = document.createElement('textarea');
		msgInput.id = `contact-msg-${uid}`;
		msgInput.className = inputClasses;
		msgInput.rows = 3;
		msgInput.required = true;
		msgInput.placeholder = 'Contame sobre tu proyecto o consulta...';
		msgField.append(msgLabel, msgInput);

		const actions = document.createElement('div');
		actions.className = 'flex flex-wrap items-center gap-3.5';

		const submitBtn = document.createElement('button');
		submitBtn.type = 'submit';
		submitBtn.className =
			'cursor-pointer border border-dracula-purple bg-transparent px-4 py-1.5 font-mono text-[13px] font-semibold text-dracula-purple hover:bg-dracula-purple hover:text-dracula-bar disabled:cursor-not-allowed disabled:opacity-55';
		submitBtn.textContent = 'Enviar mensaje';

		const feedback = document.createElement('span');
		feedback.className = 'text-dracula-dim';

		actions.append(submitBtn, feedback);
		form.append(nameField, emailField, msgField, actions);

		attachContactHandler(form, nameInput, emailInput, msgInput, submitBtn, feedback, scrollToBottom);

		container.appendChild(form);
		nameInput.focus();
		scrollToBottom();
	}

	async function runCommand(rawInput: string): Promise<void> {
		const trimmed = rawInput.trim();
		if (!trimmed) return;

		commandHistory.push(trimmed);
		historyCursor = commandHistory.length;

		const parts = trimmed.split(/\s+/);
		const cmd = parts[0]?.toLowerCase() ?? '';
		const arg = parts[1];

		if (cmd === 'clear') {
			terminalOutput?.replaceChildren();
			return;
		}

		const { body } = createEntry(trimmed);

		switch (cmd) {
			case 'help':
				renderHelp(body);
				break;
			case 'about':
				renderAbout(body);
				break;
			case 'projects':
				await renderProjects(body, arg);
				break;
			case 'stack':
				renderStack(body);
				break;
			case 'linkedin':
				renderLinkedin(body);
				break;
			case 'contact':
				renderContact(body);
				break;
			default:
				appendLine(
					body,
					`Comando no encontrado: "${cmd}". Escribí "help" para ver los comandos disponibles.`,
					'text-dracula-red'
				);
		}

		scrollToBottom();
	}

	toggleTerminalBtn?.addEventListener('click', toggle);
	openTerminalHeroBtn?.addEventListener('click', toggle);
	closeTerminalBtn?.addEventListener('click', close);

	for (const button of commandButtons) {
		button.addEventListener('click', () => {
			const cmd = button.dataset.cmd;
			if (cmd) {
				void runCommand(cmd);
			}
		});
	}

	promptForm?.addEventListener('submit', (event: SubmitEvent) => {
		event.preventDefault();
		if (!commandInput) return;
		const value = commandInput.value;
		commandInput.value = '';
		void runCommand(value);
	});

	commandInput?.addEventListener('keydown', (event: KeyboardEvent) => {
		if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (historyCursor > 0) {
				historyCursor -= 1;
				commandInput.value = commandHistory[historyCursor] ?? '';
			}
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (historyCursor < commandHistory.length - 1) {
				historyCursor += 1;
				commandInput.value = commandHistory[historyCursor] ?? '';
			} else {
				historyCursor = commandHistory.length;
				commandInput.value = '';
			}
		} else if (event.key === 'Tab') {
			event.preventDefault();
			const current = commandInput.value.trim().toLowerCase();
			if (!current) return;
			const match = AVAILABLE_COMMANDS.find((cmd) => cmd.startsWith(current));
			if (match) {
				commandInput.value = match;
			}
		} else if (event.ctrlKey && event.key.toLowerCase() === 'l') {
			event.preventDefault();
			terminalOutput?.replaceChildren();
		}
	});

	document.addEventListener('keydown', (event: KeyboardEvent) => {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			toggle();
			return;
		}

		if (event.key === '`' && !event.ctrlKey && !event.metaKey && !event.altKey) {
			if (!isEditableTarget(event.target)) {
				event.preventDefault();
				toggle();
			}
		}
	});

	const { body } = createEntry();
	appendLine(body, `Consola interactiva de ${PROFILE.name}`, 'text-dracula-green');
	renderHelp(body);

	return { isOpen, open, close, toggle };
}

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
		scrollToBottom();
		commandInput?.focus();
	}

	function close(): void {
		if (!terminalPanel) return;
		terminalPanel.hidden = true;
		toggleTerminalBtn?.setAttribute('aria-expanded', 'false');
		toggleTerminalBtn?.classList.remove('is-active');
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
		entry.className = 'entry';

		if (commandText !== undefined) {
			const cmdLine = document.createElement('div');
			cmdLine.className = 'entry-cmd';

			const promptSpan = document.createElement('span');
			promptSpan.className = 'entry-prompt';
			promptSpan.textContent = '$';

			const textSpan = document.createElement('span');
			textSpan.textContent = commandText;

			cmdLine.append(promptSpan, textSpan);
			entry.appendChild(cmdLine);
		}

		const body = document.createElement('div');
		body.className = 'entry-body';
		entry.appendChild(body);

		terminalOutput?.appendChild(entry);
		scrollToBottom();

		return { entry, body };
	}

	function renderHelp(container: HTMLElement): void {
		appendLine(container, 'Comandos disponibles:', 'accent');

		const grid = document.createElement('div');
		grid.className = 'help-grid';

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
			cmdEl.className = 'ok';
			cmdEl.textContent = cmd;

			const descEl = document.createElement('span');
			descEl.className = 'muted';
			descEl.textContent = desc;

			grid.append(cmdEl, descEl);
		}

		container.appendChild(grid);
		appendLine(
			container,
			'Atajos: ↑/↓ historial · Tab autocompletar · Ctrl+L limpiar · Esc cerrar',
			'muted'
		);
	}

	function renderAbout(container: HTMLElement): void {
		const box = document.createElement('div');
		box.className = 'tui-box';

		const title = document.createElement('h2');
		title.className = 'tui-box-title';
		title.textContent = `${PROFILE.name} — ${PROFILE.role}`;

		box.appendChild(title);

		for (const paragraph of PROFILE.bio) {
			const p = document.createElement('p');
			p.style.margin = '0 0 6px';
			p.textContent = paragraph;
			box.appendChild(p);
		}

		const linksLine = document.createElement('div');
		linksLine.style.display = 'flex';
		linksLine.style.gap = '12px';
		linksLine.style.flexWrap = 'wrap';
		linksLine.style.marginTop = '8px';

		linksLine.append(
			createSafeLink(PROFILE.linkedinUrl, 'LinkedIn ↗'),
			createSafeLink(PROFILE.githubUrl, `GitHub (${PROFILE.githubUser}) ↗`)
		);

		box.appendChild(linksLine);
		container.appendChild(box);
	}

	function renderLinkedin(container: HTMLElement): void {
		const box = document.createElement('div');
		box.className = 'tui-box';

		const title = document.createElement('div');
		title.className = 'tui-box-title';
		title.textContent = 'LinkedIn — Perfil profesional';

		const desc = document.createElement('div');
		desc.className = 'muted';
		desc.style.marginBottom = '6px';
		desc.textContent = `${PROFILE.name} (${PROFILE.role})`;

		const link = createSafeLink(PROFILE.linkedinUrl, PROFILE.linkedinUrl);

		box.append(title, desc, link);
		container.appendChild(box);
	}

	function renderStack(container: HTMLElement): void {
		appendLine(container, 'Stack técnico:', 'accent');

		const grid = document.createElement('div');
		grid.className = 'stack-grid';

		for (const group of PROFILE.stackGroups) {
			const box = document.createElement('div');
			box.className = 'tui-box';

			const title = document.createElement('h3');
			title.className = 'tui-box-title';
			title.textContent = group.title;

			const list = document.createElement('ul');
			list.className = 'tui-list';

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
		const statusLine = appendLine(container, 'Consultando /api/github...', 'warn');

		try {
			const repos = await fetchGithubRepos(userArg);
			statusLine.remove();

			if (repos.length === 0) {
				appendLine(container, 'No se encontraron repositorios públicos.', 'muted');
				return;
			}

			appendLine(
				container,
				`Mostrando ${repos.length} repositorios actualizados recientemente:`,
				'ok'
			);

			const grid = document.createElement('div');
			grid.className = 'repos-grid';

			for (const repo of repos) {
				const card = document.createElement('article');
				card.className = 'repo-card';

				const link = createSafeLink(repo.html_url, repo.name, 'repo-name');

				const desc = document.createElement('p');
				desc.className = 'repo-desc';
				desc.textContent = repo.description ?? 'Sin descripción';

				const meta = document.createElement('div');
				meta.className = 'repo-meta';

				if (repo.language) {
					const lang = document.createElement('span');
					lang.className = 'repo-lang';
					lang.textContent = repo.language;
					meta.appendChild(lang);
				}

				const stars = document.createElement('span');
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
			statusLine.className = 'err';
			statusLine.textContent = `Error al consultar GitHub: ${message}`;
		} finally {
			scrollToBottom();
		}
	}

	function renderContact(container: HTMLElement): void {
		appendLine(container, 'Completá el formulario para enviar un mensaje al backend:', 'accent');

		const form = document.createElement('form');
		form.className = 'contact-form';

		const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

		const nameField = document.createElement('div');
		nameField.className = 'field';
		const nameLabel = document.createElement('label');
		nameLabel.htmlFor = `contact-name-${uid}`;
		nameLabel.textContent = '> nombre';
		const nameInput = document.createElement('input');
		nameInput.id = `contact-name-${uid}`;
		nameInput.type = 'text';
		nameInput.required = true;
		nameInput.placeholder = 'Tu nombre';
		nameField.append(nameLabel, nameInput);

		const emailField = document.createElement('div');
		emailField.className = 'field';
		const emailLabel = document.createElement('label');
		emailLabel.htmlFor = `contact-email-${uid}`;
		emailLabel.textContent = '> email';
		const emailInput = document.createElement('input');
		emailInput.id = `contact-email-${uid}`;
		emailInput.type = 'email';
		emailInput.required = true;
		emailInput.placeholder = 'tu@email.com';
		emailField.append(emailLabel, emailInput);

		const msgField = document.createElement('div');
		msgField.className = 'field';
		const msgLabel = document.createElement('label');
		msgLabel.htmlFor = `contact-msg-${uid}`;
		msgLabel.textContent = '> mensaje';
		const msgInput = document.createElement('textarea');
		msgInput.id = `contact-msg-${uid}`;
		msgInput.rows = 3;
		msgInput.required = true;
		msgInput.placeholder = 'Contame sobre tu proyecto o consulta...';
		msgField.append(msgLabel, msgInput);

		const actions = document.createElement('div');
		actions.className = 'form-actions';

		const submitBtn = document.createElement('button');
		submitBtn.type = 'submit';
		submitBtn.className = 'submit-btn';
		submitBtn.textContent = '[ enviar ]';

		const feedback = document.createElement('span');
		feedback.className = 'muted';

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
					'err'
				);
		}

		scrollToBottom();
	}

	toggleTerminalBtn?.addEventListener('click', toggle);
	openTerminalHeroBtn?.addEventListener('click', open);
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
	appendLine(body, `Consola interactiva de ${PROFILE.name}`, 'ok');
	renderHelp(body);

	return { isOpen, open, close, toggle };
}

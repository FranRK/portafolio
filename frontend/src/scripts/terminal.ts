import { PROFILE } from '../data/profile';
import { PROJECTS, type Project } from '../data/projects';
import { type GithubRepo, fetchGithubRepos } from './api';
import { attachContactHandler } from './contactForm';
import { appendLine, createSafeLink } from './dom';

const AVAILABLE_COMMANDS = [
	'whoami',
	'quiensoy',
	'projects',
	'open',
	'stack',
	'contact',
	'clear',
	'help'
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

	const commandHistory: string[] = [];
	let historyCursor = 0;
	let cachedGithubRepos: GithubRepo[] | null = null;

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

	function createEntry(commandText: string): HTMLDivElement {
		const entry = document.createElement('div');
		entry.className = 'flex flex-col gap-1';

		const cmdLine = document.createElement('div');
		cmdLine.className = 'flex items-center gap-2 text-dracula-ink';

		const promptSpan = document.createElement('span');
		promptSpan.className = 'font-semibold text-dracula-purple';
		promptSpan.textContent = `${PROFILE.shortHandle}@portafolio:~$`;

		const textSpan = document.createElement('span');
		textSpan.textContent = commandText;

		cmdLine.append(promptSpan, textSpan);

		const body = document.createElement('div');
		body.className = 'flex flex-col gap-1 pl-2 text-dracula-soft';

		entry.append(cmdLine, body);
		terminalOutput?.appendChild(entry);
		scrollToBottom();

		return body;
	}

	function openExternalUrl(url: string, container: HTMLElement): void {
		appendLine(container, `abriendo ${url}`, 'text-dracula-dim');
		window.open(url, '_blank', 'noopener,noreferrer');
	}

	function findCuratedProject(query: string): Project | undefined {
		const needle = query.trim().toLowerCase();
		return PROJECTS.find(
			(project) =>
				project.slug.toLowerCase() === needle || project.title.toLowerCase() === needle
		);
	}

	function renderWhoami(container: HTMLElement): void {
		appendLine(container, `${PROFILE.name} — ${PROFILE.role}`, 'text-dracula-purple');
		for (const paragraph of PROFILE.bio) {
			appendLine(container, paragraph, 'text-dracula-soft');
		}
		appendLine(
			container,
			`github: ${PROFILE.githubUrl} | linkedin: ${PROFILE.linkedinUrl}`,
			'text-dracula-dim'
		);
	}

	function renderHelp(container: HTMLElement): void {
		const lines: string[] = [
			'whoami / quiensoy               breve descripción',
			'projects [usuario]              lista repositorios (/api/github)',
			'open github | linkedin          abre red social en nueva pestaña',
			'open projects <nombre> [--web]  abre repo de GitHub o página del proyecto',
			'stack                           muestra stack técnico',
			'contact                         despliega formulario de contacto',
			'clear                           limpia la consola'
		];
		for (const line of lines) {
			appendLine(container, line, 'text-dracula-dim');
		}
	}

	function renderStack(container: HTMLElement): void {
		for (const group of PROFILE.stackGroups) {
			appendLine(container, `${group.title}: ${group.items.join(', ')}`, 'text-dracula-soft');
		}
	}

	async function renderProjects(container: HTMLElement, userArg?: string): Promise<void> {
		const statusLine = appendLine(container, 'consultando /api/github...', 'text-dracula-dim');

		try {
			const repos = await fetchGithubRepos(userArg);
			if (!userArg) {
				cachedGithubRepos = repos;
			}
			statusLine.remove();

			if (repos.length === 0) {
				appendLine(container, 'sin repositorios públicos.', 'text-dracula-dim');
				return;
			}

			for (const repo of repos) {
				const row = document.createElement('div');
				row.className = 'repo-card flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-0.5';

				const link = createSafeLink(
					repo.html_url,
					repo.name,
					'repo-name font-semibold text-dracula-cyan'
				);

				const lang = document.createElement('span');
				lang.className = 'text-xs text-dracula-pink';
				lang.textContent = repo.language ?? '-';

				const stars = document.createElement('span');
				stars.className = 'text-xs text-dracula-yellow';
				stars.textContent = `★${repo.stargazers_count}`;

				const desc = document.createElement('span');
				desc.className = 'text-xs text-dracula-soft';
				desc.textContent = repo.description ?? 'sin descripción';

				row.append(link, lang, stars, desc);
				container.appendChild(row);
			}

			appendLine(container, 'uso: open projects <nombre>', 'text-dracula-dim');
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Error desconocido';
			statusLine.className = 'text-dracula-red';
			statusLine.textContent = `error: ${message}`;
		} finally {
			scrollToBottom();
		}
	}

	async function handleOpen(container: HTMLElement, args: string[]): Promise<void> {
		const sub = args[0]?.toLowerCase() ?? '';

		if (sub === 'github') {
			openExternalUrl(PROFILE.githubUrl, container);
			return;
		}

		if (sub === 'linkedin') {
			openExternalUrl(PROFILE.linkedinUrl, container);
			return;
		}

		if (sub === 'projects' || sub === 'project') {
			const rest = args.slice(1);
			const preferWeb = rest.includes('--web');
			const nameTokens = rest.filter((token) => token !== '--web');
			const targetQuery = nameTokens.join(' ').trim();

			if (!targetQuery) {
				appendLine(container, 'uso: open projects <nombre> [--web]', 'text-dracula-dim');
				return;
			}

			const curated = findCuratedProject(targetQuery);
			if (curated) {
				if (preferWeb) {
					if (curated.hasDetailPage) {
						const path = `/proyectos/${curated.slug}`;
						appendLine(container, `abriendo ${path}`, 'text-dracula-dim');
						window.location.assign(path);
						return;
					}
					if (curated.liveUrl) {
						openExternalUrl(curated.liveUrl, container);
						return;
					}
				}

				if (curated.repoUrl) {
					openExternalUrl(curated.repoUrl, container);
					return;
				}
				if (curated.hasDetailPage) {
					const path = `/proyectos/${curated.slug}`;
					appendLine(container, `abriendo ${path}`, 'text-dracula-dim');
					window.location.assign(path);
					return;
				}
				if (curated.liveUrl) {
					openExternalUrl(curated.liveUrl, container);
					return;
				}
			}

			try {
				const repos = cachedGithubRepos ?? (await fetchGithubRepos());
				cachedGithubRepos = repos;
				const needle = targetQuery.toLowerCase();
				const ghRepo = repos.find((repo) => repo.name.toLowerCase() === needle);
				if (ghRepo) {
					openExternalUrl(ghRepo.html_url, container);
					return;
				}
			} catch {
				// Fall through to not found message
			}

			appendLine(container, `proyecto no encontrado: "${targetQuery}"`, 'text-dracula-red');
			return;
		}

		appendLine(
			container,
			'uso: open <github|linkedin> | open projects <nombre> [--web]',
			'text-dracula-dim'
		);
	}

	function renderContact(container: HTMLElement): void {
		const form = document.createElement('form');
		form.className = 'contact-form mt-1 flex max-w-[540px] flex-col gap-2.5 py-2';

		const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
		const inputClasses =
			'w-full border border-dracula-comment bg-dracula-surface px-2.5 py-1.5 font-mono text-[13px] text-dracula-ink placeholder:text-dracula-dim focus:border-dracula-purple focus:bg-dracula-bar';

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
		submitBtn.className = 'btn-primary';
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
		const args = parts.slice(1);

		if (cmd === 'clear') {
			terminalOutput?.replaceChildren();
			return;
		}

		const body = createEntry(trimmed);

		switch (cmd) {
			case 'whoami':
			case 'quiensoy':
			case 'about':
				renderWhoami(body);
				break;
			case 'projects':
				await renderProjects(body, args[0]);
				break;
			case 'open':
				await handleOpen(body, args);
				break;
			case 'stack':
				renderStack(body);
				break;
			case 'contact':
				renderContact(body);
				break;
			case 'help':
				renderHelp(body);
				break;
			default:
				appendLine(body, `sh: ${cmd}: comando no encontrado`, 'text-dracula-red');
		}

		scrollToBottom();
	}

	toggleTerminalBtn?.addEventListener('click', toggle);
	openTerminalHeroBtn?.addEventListener('click', toggle);
	closeTerminalBtn?.addEventListener('click', close);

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
		if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key === '.') {
			event.preventDefault();
			toggle();
		}
	});

	return { isOpen, open, close, toggle };
}

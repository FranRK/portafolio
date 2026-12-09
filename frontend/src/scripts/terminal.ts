import { PROFILE } from '../data/profile';
import { PROJECTS, type Project } from '../data/projects';
import { type GithubRepo, fetchGithubRepos } from './api';
import { attachContactHandler } from './contactForm';
import { appendLine, createSafeLink } from './dom';
import { createTypewriter, type TypeSegment } from './typewriter';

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

const VALID_COMMANDS = new Set<string>([...AVAILABLE_COMMANDS, 'about']);

interface HelpCommandSpec {
	keywords: readonly string[];
	args?: string;
	description: string;
}

const HELP_SPECS: readonly HelpCommandSpec[] = [
	{ keywords: ['whoami', 'quiensoy'], description: 'breve descripción' },
	{ keywords: ['projects'], args: '[usuario]', description: 'lista repositorios (/api/github)' },
	{
		keywords: ['open'],
		args: 'github | linkedin',
		description: 'abre red social en nueva pestaña'
	},
	{
		keywords: ['open'],
		args: 'projects <nombre> [--web]',
		description: 'abre repo de GitHub o página del proyecto'
	},
	{ keywords: ['stack'], description: 'muestra stack técnico' },
	{ keywords: ['contact'], description: 'despliega formulario de contacto' },
	{ keywords: ['clear'], description: 'limpia la consola' }
];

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
	const commandHighlight = document.getElementById('command-highlight');

	const commandHistory: string[] = [];
	let historyCursor = 0;
	let cachedGithubRepos: GithubRepo[] | null = null;
	let clearGeneration = 0;

	function scrollToBottom(): void {
		if (terminalOutput) {
			terminalOutput.scrollTop = terminalOutput.scrollHeight;
		}
	}

	const typewriter = createTypewriter(scrollToBottom);

	function clearOutput(): void {
		clearGeneration += 1;
		typewriter.cancel();
		terminalOutput?.replaceChildren();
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

	function renderHighlightedCommand(
		target: HTMLElement,
		rawText: string,
		boldKeyword: boolean
	): void {
		target.replaceChildren();
		const match = /^(\s*)(\S*)(.*)$/.exec(rawText);
		if (!match) return;

		const [, leading, token, rest] = match;
		if (leading) {
			target.appendChild(document.createTextNode(leading));
		}

		if (token) {
			const tokenSpan = document.createElement('span');
			const isKeyword = VALID_COMMANDS.has(token.toLowerCase());
			tokenSpan.className = isKeyword
				? boldKeyword
					? 'font-semibold text-dracula-green'
					: 'text-dracula-green'
				: 'text-dracula-ink';
			tokenSpan.textContent = token;
			target.appendChild(tokenSpan);
		}

		if (rest) {
			const restSpan = document.createElement('span');
			restSpan.className = 'text-dracula-ink';
			restSpan.textContent = rest;
			target.appendChild(restSpan);
		}
	}

	function syncCommandHighlight(): void {
		if (!commandHighlight || !commandInput) return;
		renderHighlightedCommand(commandHighlight, commandInput.value, false);
		commandHighlight.scrollLeft = commandInput.scrollLeft;
	}

	if (commandHighlight && commandInput) {
		commandInput.classList.remove('text-dracula-ink');
		commandInput.classList.add('text-transparent', 'caret-dracula-purple');
		syncCommandHighlight();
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
		renderHighlightedCommand(textSpan, commandText, true);

		cmdLine.append(promptSpan, textSpan);

		const body = document.createElement('div');
		body.className = 'flex flex-col gap-1 pl-2 text-dracula-soft';

		entry.append(cmdLine, body);
		terminalOutput?.appendChild(entry);
		scrollToBottom();

		return body;
	}

	async function openExternalUrl(url: string, container: HTMLElement): Promise<void> {
		window.open(url, '_blank', 'noopener,noreferrer');
		await typewriter.typeLine(container, `abriendo ${url}`, 'text-dracula-dim');
	}

	function findCuratedProject(query: string): Project | undefined {
		const needle = query.trim().toLowerCase();
		return PROJECTS.find(
			(project) =>
				project.slug.toLowerCase() === needle || project.title.toLowerCase() === needle
		);
	}

	async function renderWhoami(container: HTMLElement): Promise<void> {
		await typewriter.typeLines(container, [
			{ text: `${PROFILE.name} — ${PROFILE.role}`, className: 'text-dracula-purple' },
			...PROFILE.bio.map((paragraph) => ({ text: paragraph, className: 'text-dracula-soft' })),
			{
				text: `github: ${PROFILE.githubUrl} | linkedin: ${PROFILE.linkedinUrl}`,
				className: 'text-dracula-dim'
			}
		]);
	}

	async function renderHelp(container: HTMLElement): Promise<void> {
		const segments: TypeSegment[] = [];

		for (const spec of HELP_SPECS) {
			const row = document.createElement('div');
			row.className = 'flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-0.5';

			const cmdCol = document.createElement('span');
			cmdCol.className = 'sm:min-w-[32ch]';

			const keywordSpans = spec.keywords.map((keyword) => {
				const span = document.createElement('span');
				span.className = 'font-semibold text-dracula-green';
				return { span, keyword };
			});

			const argsSpan = document.createElement('span');
			argsSpan.className = 'text-dracula-cyan';

			const sepSpan = document.createElement('span');
			sepSpan.className = 'text-dracula-dim select-none';
			sepSpan.setAttribute('aria-hidden', 'true');
			sepSpan.textContent = '·';

			const descSpan = document.createElement('span');
			descSpan.className = 'text-dracula-dim';

			let mounted = false;
			const ensureRowMounted = () => {
				if (mounted) return;
				mounted = true;
				keywordSpans.forEach(({ span }, index) => {
					if (index > 0) {
						const slash = document.createElement('span');
						slash.className = 'text-dracula-dim';
						slash.textContent = ' / ';
						cmdCol.appendChild(slash);
					}
					cmdCol.appendChild(span);
				});
				if (spec.args) {
					cmdCol.appendChild(document.createTextNode(' '));
					cmdCol.appendChild(argsSpan);
				}
				row.append(cmdCol, sepSpan, descSpan);
				container.appendChild(row);
			};

			for (const { span, keyword } of keywordSpans) {
				segments.push({
					element: span,
					text: keyword,
					beforeType: ensureRowMounted
				});
			}

			if (spec.args) {
				segments.push({
					element: argsSpan,
					text: spec.args,
					beforeType: ensureRowMounted
				});
			}

			segments.push({
				element: descSpan,
				text: spec.description,
				beforeType: ensureRowMounted
			});
		}

		await typewriter.typeSegments(segments);
	}

	async function renderStack(container: HTMLElement): Promise<void> {
		await typewriter.typeLines(
			container,
			PROFILE.stackGroups.map((group) => ({
				text: `${group.title}: ${group.items.join(', ')}`,
				className: 'text-dracula-soft'
			}))
		);
	}

	async function renderProjects(container: HTMLElement, userArg?: string): Promise<void> {
		const myGeneration = clearGeneration;
		const statusLine = appendLine(container, 'consultando /api/github...', 'text-dracula-dim');

		try {
			const repos = await fetchGithubRepos(userArg);
			if (myGeneration !== clearGeneration) {
				return;
			}
			if (!userArg) {
				cachedGithubRepos = repos;
			}
			statusLine.remove();

			if (repos.length === 0) {
				await typewriter.typeLine(container, 'sin repositorios públicos.', 'text-dracula-dim');
				return;
			}

			const segments: TypeSegment[] = [];

			for (const repo of repos) {
				const row = document.createElement('div');
				row.className = 'repo-card flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-0.5';

				const link = createSafeLink(repo.html_url, '', 'repo-name font-semibold text-dracula-cyan');

				const lang = document.createElement('span');
				lang.className = 'text-xs text-dracula-pink';
				lang.textContent = repo.language ?? '-';

				const stars = document.createElement('span');
				stars.className = 'text-xs text-dracula-yellow';
				stars.textContent = `★${repo.stargazers_count}`;

				const desc = document.createElement('span');
				desc.className = 'text-xs text-dracula-soft';

				let mounted = false;
				const ensureRowMounted = () => {
					if (mounted) return;
					mounted = true;
					row.append(link, lang, stars, desc);
					container.appendChild(row);
				};

				segments.push(
					{
						element: link,
						text: repo.name,
						beforeType: ensureRowMounted
					},
					{
						element: desc,
						text: repo.description ?? 'sin descripción',
						beforeType: ensureRowMounted
					}
				);
			}

			const hintTextEl = document.createElement('span');
			let hintMounted = false;
			segments.push({
				element: hintTextEl,
				text: 'uso: open projects <nombre>',
				beforeType: () => {
					if (hintMounted) return;
					hintMounted = true;
					const line = appendLine(container, '', 'text-dracula-dim');
					line.appendChild(hintTextEl);
				}
			});

			await typewriter.typeSegments(segments);
		} catch (error) {
			if (myGeneration !== clearGeneration) {
				return;
			}
			const message = error instanceof Error ? error.message : 'Error desconocido';
			statusLine.className = 'text-dracula-red';
			statusLine.textContent = '';
			await typewriter.typeSegments([{ element: statusLine, text: `error: ${message}` }]);
		} finally {
			scrollToBottom();
		}
	}

	async function handleOpen(container: HTMLElement, args: string[]): Promise<void> {
		const sub = args[0]?.toLowerCase() ?? '';

		if (sub === 'github') {
			await openExternalUrl(PROFILE.githubUrl, container);
			return;
		}

		if (sub === 'linkedin') {
			await openExternalUrl(PROFILE.linkedinUrl, container);
			return;
		}

		if (sub === 'projects' || sub === 'project') {
			const rest = args.slice(1);
			const preferWeb = rest.includes('--web');
			const nameTokens = rest.filter((token) => token !== '--web');
			const targetQuery = nameTokens.join(' ').trim();

			if (!targetQuery) {
				await typewriter.typeLine(container, 'uso: open projects <nombre> [--web]', 'text-dracula-dim');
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
						await openExternalUrl(curated.liveUrl, container);
						return;
					}
				}

				if (curated.repoUrl) {
					await openExternalUrl(curated.repoUrl, container);
					return;
				}
				if (curated.hasDetailPage) {
					const path = `/proyectos/${curated.slug}`;
					appendLine(container, `abriendo ${path}`, 'text-dracula-dim');
					window.location.assign(path);
					return;
				}
				if (curated.liveUrl) {
					await openExternalUrl(curated.liveUrl, container);
					return;
				}
			}

			const myGeneration = clearGeneration;
			try {
				const repos = cachedGithubRepos ?? (await fetchGithubRepos());
				if (myGeneration !== clearGeneration) {
					return;
				}
				cachedGithubRepos = repos;
				const needle = targetQuery.toLowerCase();
				const ghRepo = repos.find((repo) => repo.name.toLowerCase() === needle);
				if (ghRepo) {
					await openExternalUrl(ghRepo.html_url, container);
					return;
				}
			} catch {
				// Fall through to not found message
			}

			if (myGeneration !== clearGeneration) {
				return;
			}
			await typewriter.typeLine(container, `proyecto no encontrado: "${targetQuery}"`, 'text-dracula-red');
			return;
		}

		await typewriter.typeLine(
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
			clearOutput();
			return;
		}

		typewriter.flush();
		const body = createEntry(trimmed);

		switch (cmd) {
			case 'whoami':
			case 'quiensoy':
			case 'about':
				await renderWhoami(body);
				break;
			case 'projects':
				await renderProjects(body, args[0]);
				break;
			case 'open':
				await handleOpen(body, args);
				break;
			case 'stack':
				await renderStack(body);
				break;
			case 'contact':
				renderContact(body);
				break;
			case 'help':
				await renderHelp(body);
				break;
			default:
				await typewriter.typeLine(body, `sh: ${cmd}: comando no encontrado`, 'text-dracula-red');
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
		syncCommandHighlight();
		void runCommand(value);
	});

	commandInput?.addEventListener('input', syncCommandHighlight);
	commandInput?.addEventListener('scroll', syncCommandHighlight);

	commandInput?.addEventListener('keydown', (event: KeyboardEvent) => {
		if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (historyCursor > 0) {
				historyCursor -= 1;
				commandInput.value = commandHistory[historyCursor] ?? '';
				syncCommandHighlight();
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
			syncCommandHighlight();
		} else if (event.key === 'Tab') {
			event.preventDefault();
			const current = commandInput.value.trim().toLowerCase();
			if (!current) return;
			const match = AVAILABLE_COMMANDS.find((cmd) => cmd.startsWith(current));
			if (match) {
				commandInput.value = match;
				syncCommandHighlight();
			}
		} else if (event.ctrlKey && event.key.toLowerCase() === 'l') {
			event.preventDefault();
			clearOutput();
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

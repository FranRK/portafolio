import { PROFILE } from '../data/profile';
import { PROJECTS, type Project } from '../data/projects';
import { type GithubRepo, fetchGithubRepos } from './api';
import { attachContactHandler } from './contactForm';
import { appendLine, createSafeLink } from './dom';
import { getLanguage, setLanguage, t } from './i18n';
import { getThemeState, setThemePreference, type ThemePreference } from './theme';
import { createTypewriter, type TypeSegment } from './typewriter';

const AVAILABLE_COMMANDS = [
	'whoami',
	'quiensoy',
	'projects',
	'open',
	'stack',
	'contact',
	'mode',
	'lang',
	'clear',
	'help'
] as const;

const VALID_COMMANDS = new Set<string>([...AVAILABLE_COMMANDS, 'about', 'theme', 'idioma']);

interface HelpCommandSpec {
	keywords: readonly string[];
	args?: string;
	descriptionEs: string;
	descriptionEn: string;
}

const HELP_SPECS: readonly HelpCommandSpec[] = [
	{
		keywords: ['whoami', 'quiensoy'],
		descriptionEs: 'breve descripción',
		descriptionEn: 'short summary'
	},
	{
		keywords: ['projects'],
		args: '[usuario]',
		descriptionEs: 'lista repositorios (/api/github)',
		descriptionEn: 'list repositories (/api/github)'
	},
	{
		keywords: ['open'],
		args: 'github | linkedin',
		descriptionEs: 'abre red social en nueva pestaña',
		descriptionEn: 'open social link in a new tab'
	},
	{
		keywords: ['open'],
		args: 'projects <nombre> [--web]',
		descriptionEs: 'abre repo de GitHub o página del proyecto',
		descriptionEn: 'open GitHub repo or project article'
	},
	{
		keywords: ['stack'],
		descriptionEs: 'muestra stack técnico',
		descriptionEn: 'show technical stack'
	},
	{
		keywords: ['contact'],
		descriptionEs: 'despliega formulario de contacto',
		descriptionEn: 'render contact form'
	},
	{
		keywords: ['mode'],
		args: '<light|dark|system>',
		descriptionEs: 'cambia entre modo claro y noche',
		descriptionEn: 'switch light or dark theme'
	},
	{
		keywords: ['lang'],
		args: '<arg|uk>',
		descriptionEs: 'cambia el idioma (ARG / UK)',
		descriptionEn: 'switch language (ARG / UK)'
	},
	{
		keywords: ['clear'],
		descriptionEs: 'limpia la consola',
		descriptionEn: 'clear the console'
	}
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
		if (openTerminalHeroBtn) openTerminalHeroBtn.textContent = t('cover.closeConsole');
		scrollToBottom();
		commandInput?.focus({ preventScroll: true });
	}

	function close(): void {
		if (!terminalPanel) return;
		terminalPanel.hidden = true;
		toggleTerminalBtn?.setAttribute('aria-expanded', 'false');
		toggleTerminalBtn?.classList.remove('is-active');
		openTerminalHeroBtn?.setAttribute('aria-expanded', 'false');
		if (openTerminalHeroBtn) openTerminalHeroBtn.textContent = t('cover.openConsole');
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
					? 'font-semibold text-mint underline decoration-mint/45 decoration-wavy underline-offset-2'
					: 'text-mint'
				: 'text-ink';
			tokenSpan.textContent = token;
			target.appendChild(tokenSpan);
		}

		if (rest) {
			const restSpan = document.createElement('span');
			restSpan.className = 'text-ink';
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
		commandInput.classList.remove('text-ink');
		commandInput.classList.add('text-transparent', 'caret-pop');
		syncCommandHighlight();
	}

	function createEntry(commandText: string): HTMLDivElement {
		const entry = document.createElement('div');
		entry.className = 'flex flex-col gap-1';

		const cmdLine = document.createElement('div');
		cmdLine.className = 'flex items-center gap-2 text-ink';

		const promptSpan = document.createElement('span');
		promptSpan.className = 'font-bold text-pop';
		promptSpan.textContent = `${PROFILE.shortHandle}@portafolio:~$`;

		const textSpan = document.createElement('span');
		renderHighlightedCommand(textSpan, commandText, true);

		cmdLine.append(promptSpan, textSpan);

		const body = document.createElement('div');
		body.className = 'flex flex-col gap-1 pl-2 text-graphite';

		entry.append(cmdLine, body);
		terminalOutput?.appendChild(entry);
		scrollToBottom();

		return body;
	}

	async function openExternalUrl(url: string, container: HTMLElement): Promise<void> {
		window.open(url, '_blank', 'noopener,noreferrer');
		await typewriter.typeLine(container, `abriendo ${url}`, 'text-muted');
	}

	function findCuratedProject(query: string): Project | undefined {
		const needle = query.trim().toLowerCase();
		return PROJECTS.find(
			(project) =>
				project.slug.toLowerCase() === needle || project.title.toLowerCase() === needle
		);
	}

	async function renderWhoami(container: HTMLElement): Promise<void> {
		const lang = getLanguage();
		await typewriter.typeLines(container, [
			{ text: `${PROFILE.name} — ${t('cover.role', lang)}`, className: 'font-bold text-pop' },
			{ text: t('cover.bio.0', lang), className: 'text-graphite' },
			{ text: t('cover.bio.1', lang), className: 'text-graphite' },
			{
				text: `github: ${PROFILE.githubUrl} | linkedin: ${PROFILE.linkedinUrl}`,
				className: 'text-muted'
			}
		]);
	}

	async function renderHelp(container: HTMLElement): Promise<void> {
		const segments: TypeSegment[] = [];

		for (const spec of HELP_SPECS) {
			const row = document.createElement('div');
			row.className = 'flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-0.5';

			const cmdCol = document.createElement('span');
			cmdCol.className = 'sm:min-w-[26ch]';

			const keywordSpans = spec.keywords.map((keyword) => {
				const span = document.createElement('span');
				span.className = 'font-semibold text-mint underline decoration-mint/45 decoration-wavy underline-offset-2';
				return { span, keyword };
			});

			const argsSpan = document.createElement('span');
			argsSpan.className = 'text-cobalt';

			const sepSpan = document.createElement('span');
			sepSpan.className = 'text-muted select-none';
			sepSpan.setAttribute('aria-hidden', 'true');
			sepSpan.textContent = '·';

			const descSpan = document.createElement('span');
			descSpan.className = 'text-muted';

			let mounted = false;
			const ensureRowMounted = () => {
				if (mounted) return;
				mounted = true;
				keywordSpans.forEach(({ span }, index) => {
					if (index > 0) {
						const slash = document.createElement('span');
						slash.className = 'text-muted';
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
				text: getLanguage() === 'en' ? spec.descriptionEn : spec.descriptionEs,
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
				className: 'text-graphite'
			}))
		);
	}

	async function renderProjects(container: HTMLElement, userArg?: string): Promise<void> {
		const myGeneration = clearGeneration;
		const statusLine = appendLine(container, 'consultando /api/github...', 'text-muted');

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
				await typewriter.typeLine(container, 'sin repositorios públicos.', 'text-muted');
				return;
			}

			const segments: TypeSegment[] = [];

			for (const repo of repos) {
				const row = document.createElement('div');
				row.className = 'repo-card flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-0.5';

				const link = createSafeLink(repo.html_url, '', 'repo-name font-semibold text-cobalt');

				const lang = document.createElement('span');
				lang.className = 'text-xs font-semibold text-pop';
				lang.textContent = repo.language ?? '-';

				const stars = document.createElement('span');
				stars.className = 'border border-ink bg-comic px-1 text-[11px] font-bold text-stamp';
				stars.textContent = `★${repo.stargazers_count}`;

				const desc = document.createElement('span');
				desc.className = 'text-xs text-graphite';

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
					const line = appendLine(container, '', 'text-muted');
					line.appendChild(hintTextEl);
				}
			});

			await typewriter.typeSegments(segments);
		} catch (error) {
			if (myGeneration !== clearGeneration) {
				return;
			}
			const message = error instanceof Error ? error.message : 'Error desconocido';
			statusLine.className = 'font-semibold text-crimson';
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
				await typewriter.typeLine(container, 'uso: open projects <nombre> [--web]', 'text-muted');
				return;
			}

			const curated = findCuratedProject(targetQuery);
			if (curated) {
				if (preferWeb) {
					if (curated.hasDetailPage) {
						const path = `/proyectos/${curated.slug}`;
						appendLine(container, `abriendo ${path}`, 'text-muted');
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
					appendLine(container, `abriendo ${path}`, 'text-muted');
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
			await typewriter.typeLine(
				container,
				`proyecto no encontrado: "${targetQuery}"`,
				'font-semibold text-crimson'
			);
			return;
		}

		await typewriter.typeLine(
			container,
			'uso: open <github|linkedin> | open projects <nombre> [--web]',
			'text-muted'
		);
	}

	async function handleMode(container: HTMLElement, args: string[]): Promise<void> {
		const raw = args[0]?.toLowerCase() ?? '';
		if (!raw) {
			const { preference, resolved } = getThemeState();
			const source = preference === 'system' ? 'sistema' : 'manual';
			await typewriter.typeLines(container, [
				{
					text: `tema actual: ${resolved} (${source})`,
					className: 'font-semibold text-mint'
				},
				{ text: 'uso: mode <light|dark|system>', className: 'text-muted' }
			]);
			return;
		}

		let nextPref: ThemePreference | null = null;
		if (raw === 'light' || raw === 'claro' || raw === 'dia' || raw === 'día') {
			nextPref = 'light';
		} else if (raw === 'dark' || raw === 'oscuro' || raw === 'noche') {
			nextPref = 'dark';
		} else if (raw === 'system' || raw === 'auto' || raw === 'sistema') {
			nextPref = 'system';
		}

		if (!nextPref) {
			await typewriter.typeLine(
				container,
				`modo inválido: "${raw}" — uso: mode <light|dark|system>`,
				'font-semibold text-crimson'
			);
			return;
		}

		const isEn = getLanguage() === 'en';
		const resolved = setThemePreference(nextPref);
		const msg = isEn
			? nextPref === 'system'
				? `automatic system theme (${resolved})`
				: nextPref === 'dark'
					? 'dark mode enabled (dark)'
					: 'light mode enabled (light)'
			: nextPref === 'system'
				? `tema automático según sistema (${resolved})`
				: nextPref === 'dark'
					? 'modo nocturno activado (dark)'
					: 'modo claro activado (light)';
		await typewriter.typeLine(container, msg, 'font-semibold text-mint');
	}

	async function handleLang(container: HTMLElement, args: string[]): Promise<void> {
		const raw = args[0]?.toLowerCase() ?? '';
		const current = getLanguage();
		if (!raw) {
			const label = current === 'en' ? 'UK (English)' : 'ARG (Español)';
			await typewriter.typeLines(container, [
				{
					text: current === 'en' ? `current language: ${label}` : `idioma actual: ${label}`,
					className: 'font-semibold text-mint'
				},
				{ text: 'uso: lang <arg|uk>', className: 'text-muted' }
			]);
			return;
		}

		if (raw === 'arg' || raw === 'es') {
			setLanguage('es');
			await typewriter.typeLine(container, 'idioma cambiado a Español (ARG)', 'font-semibold text-mint');
			return;
		}

		if (raw === 'uk' || raw === 'en') {
			setLanguage('en');
			await typewriter.typeLine(container, 'language switched to English (UK)', 'font-semibold text-mint');
			return;
		}

		await typewriter.typeLine(
			container,
			current === 'en'
				? `invalid language: "${raw}" — usage: lang <arg|uk>`
				: `idioma inválido: "${raw}" — uso: lang <arg|uk>`,
			'font-semibold text-crimson'
		);
	}

	function renderContact(container: HTMLElement): void {
		const form = document.createElement('form');
		form.noValidate = true;
		form.className = 'contact-form mt-1 flex max-w-[540px] flex-col gap-2.5 py-2';

		const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
		const inputClasses = 'notebook-field';

		const nameField = document.createElement('div');
		nameField.className = 'flex flex-col gap-1';
		const nameLabel = document.createElement('label');
		nameLabel.className = 'font-display text-xs font-bold text-ink';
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
		emailLabel.className = 'font-display text-xs font-bold text-ink';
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
		msgLabel.className = 'font-display text-xs font-bold text-ink';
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
		feedback.className = 'text-xs font-semibold text-graphite';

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
			case 'mode':
			case 'theme':
				await handleMode(body, args);
				break;
			case 'lang':
			case 'idioma':
				await handleLang(body, args);
				break;
			case 'help':
				await renderHelp(body);
				break;
			default:
				await typewriter.typeLine(body, `sh: ${cmd}: comando no encontrado`, 'font-semibold text-crimson');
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

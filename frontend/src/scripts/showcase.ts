import { PROFILE } from '../data/profile';
import { fetchGithubRepos, fetchHealth } from './api';
import { createSafeLink } from './dom';

export async function refreshHealth(): Promise<void> {
	const healthDot = document.getElementById('health-dot');
	const healthText = document.getElementById('health-text');
	if (!healthDot || !healthText) return;

	try {
		const data = await fetchHealth();
		healthDot.className = 'health-dot is-online';
		healthText.className = 'health-text is-online';
		healthText.textContent = `${data.status.toUpperCase()} · ${data.service}`;
	} catch (error) {
		const message = error instanceof Error ? error.message : 'unreachable';
		healthDot.className = 'health-dot is-offline';
		healthText.className = 'health-text is-offline';
		healthText.textContent = `OFFLINE · ${message}`;
	}
}

export async function loadShowcaseProjects(refreshBtn: HTMLButtonElement | null): Promise<void> {
	const projectsShowcase = document.getElementById('projects-showcase');
	if (!projectsShowcase) return;

	if (refreshBtn) refreshBtn.disabled = true;
	projectsShowcase.replaceChildren();

	const loadingBox = document.createElement('div');
	loadingBox.className = 'status-note';
	loadingBox.textContent = `Consultando repositorios de ${PROFILE.githubUser} en /api/github...`;
	projectsShowcase.appendChild(loadingBox);

	try {
		const repos = await fetchGithubRepos();
		projectsShowcase.replaceChildren();

		if (repos.length === 0) {
			const emptyBox = document.createElement('div');
			emptyBox.className = 'status-note';
			emptyBox.textContent = 'No se encontraron repositorios públicos.';
			projectsShowcase.appendChild(emptyBox);
			return;
		}

		const table = document.createElement('div');
		table.className = 'projects-table';

		const head = document.createElement('div');
		head.className = 'projects-head';
		for (const label of ['repositorio', 'descripción', 'lenguaje', 'stats', 'actualizado']) {
			const cell = document.createElement('span');
			cell.textContent = label;
			if (label === 'actualizado') cell.style.textAlign = 'right';
			head.appendChild(cell);
		}
		table.appendChild(head);

		for (const repo of repos) {
			const row = document.createElement('article');
			row.className = 'project-card';

			const titleLink = createSafeLink(repo.html_url, repo.name, 'project-title');

			const desc = document.createElement('p');
			desc.className = 'project-desc';
			desc.textContent = repo.description ?? 'Sin descripción';

			const lang = document.createElement('span');
			lang.className = 'project-lang';
			lang.textContent = repo.language ?? '—';

			const stats = document.createElement('span');
			stats.className = 'project-stats';
			stats.textContent = `★ ${repo.stargazers_count}  ⑂ ${repo.forks_count}`;

			const updated = document.createElement('span');
			updated.className = 'project-date';
			updated.textContent = repo.updated_at.slice(0, 10);

			row.append(titleLink, desc, lang, stats, updated);
			table.appendChild(row);
		}

		projectsShowcase.appendChild(table);
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Error desconocido';
		projectsShowcase.replaceChildren();
		const errBox = document.createElement('div');
		errBox.className = 'status-note is-error';
		errBox.textContent = `No se pudieron cargar los proyectos: ${message}`;
		projectsShowcase.appendChild(errBox);
	} finally {
		if (refreshBtn) refreshBtn.disabled = false;
	}
}

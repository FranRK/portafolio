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

		const grid = document.createElement('div');
		grid.className = 'projects-grid';

		for (const repo of repos) {
			const card = document.createElement('article');
			card.className = 'project-card';

			const top = document.createElement('div');
			top.className = 'project-card-top';

			const titleLink = createSafeLink(repo.html_url, repo.name, 'project-title');
			const extTag = document.createElement('span');
			extTag.className = 'project-ext';
			extTag.textContent = '[↗]';

			top.append(titleLink, extTag);

			const desc = document.createElement('p');
			desc.className = 'project-desc';
			desc.textContent = repo.description ?? 'Repositorio público sin descripción.';

			const meta = document.createElement('div');
			meta.className = 'project-meta';

			if (repo.language) {
				const lang = document.createElement('span');
				lang.className = 'project-lang';
				lang.textContent = `[${repo.language}]`;
				meta.appendChild(lang);
			}

			const stars = document.createElement('span');
			stars.textContent = `★ ${repo.stargazers_count}`;

			const forks = document.createElement('span');
			forks.textContent = `⑂ ${repo.forks_count}`;

			const updated = document.createElement('span');
			updated.textContent = `upd ${repo.updated_at.slice(0, 10)}`;

			meta.append(stars, forks, updated);
			card.append(top, desc, meta);
			grid.appendChild(card);
		}

		projectsShowcase.appendChild(grid);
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

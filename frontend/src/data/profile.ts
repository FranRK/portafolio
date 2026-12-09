export interface StackGroup {
	title: string;
	items: string[];
}

export interface ProfileData {
	name: string;
	role: string;
	shortHandle: string;
	githubUser: string;
	githubUrl: string;
	linkedinUrl: string;
	bio: string[];
	stackGroups: StackGroup[];
}

export const PROFILE: ProfileData = {
	name: 'Francisco Valentin Recalde',
	role: 'Estudiante de Ingeniería en Sistemas · 5.º año',
	shortHandle: 'fran-recalde',
	githubUser: 'FranRK',
	githubUrl: 'https://github.com/FranRK',
	linkedinUrl: 'https://www.linkedin.com/in/francisco-valentin-recalde-9622133a5/',
	bio: [
		'Cursando 5.º año de Ingeniería en Sistemas, enfocado en arquitectura de software, desarrollo backend con Rust y aplicaciones web rápidas y claras.',
		'Este portafolio combina una vista visual directa para recorrer proyectos, stack y contacto en segundos, junto con una consola interactiva en vivo conectada al backend.'
	],
	stackGroups: [
		{
			title: 'Backend & Sistemas',
			items: ['Rust (Edition 2024)', 'Axum 0.8 + Tokio', 'Tower-HTTP + Reqwest', 'Caché en memoria (RwLock)']
		},
		{
			title: 'Frontend & Web',
			items: ['Astro (Static Build)', 'TypeScript estricto', 'Diseño responsivo CSS Grid', 'TUI interactiva nativa']
		},
		{
			title: 'Infraestructura & Calidad',
			items: ['Dockerfile multi-stage', 'Debian Bookworm Slim', 'Playwright E2E', 'GitHub Actions CI/CD']
		}
	]
};

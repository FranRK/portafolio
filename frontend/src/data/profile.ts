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
	shortHandle: 'fran',
	githubUser: 'FranRK',
	githubUrl: 'https://github.com/FranRK',
	linkedinUrl: 'https://www.linkedin.com/in/francisco-valentin-recalde-9622133a5/',
	bio: [
		'Estudiante de 5.º año de Ingeniería en Sistemas. Enfocado en desarrollo backend con Rust, sistemas distribuidos y software web rápido sin sobrecarga innecesaria.',
		'Este sitio corre sobre un único binario Axum en Rust que sirve la API y los archivos estáticos de Astro.'
	],
	stackGroups: [
		{
			title: 'Backend & Sistemas',
			items: ['Rust (Edition 2024)', 'Axum 0.8 + Tokio', 'Tower-HTTP + Reqwest', 'Caché RwLock en RAM']
		},
		{
			title: 'Frontend & Web',
			items: ['Astro (Static Build)', 'TypeScript estricto', 'CSS Grid sin frameworks', 'TUI interactiva']
		},
		{
			title: 'Infra & Testing',
			items: ['Docker multi-stage', 'Debian Bookworm Slim', 'Playwright E2E', 'GitHub Actions CI/CD']
		}
	]
};

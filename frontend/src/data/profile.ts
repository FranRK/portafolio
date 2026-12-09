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
	role: 'Estudiante de Ingeniería en Sistemas, 5.º año',
	shortHandle: 'fran',
	githubUser: 'FranRK',
	githubUrl: 'https://github.com/FranRK',
	linkedinUrl: 'https://www.linkedin.com/in/francisco-valentin-recalde-9622133a5/',
	bio: [
		'Desarrollo software enfocado en backend con Rust, sistemas confiables y aplicaciones web directas sin sobrecarga.',
		'Este portafolio corre en un único binario Axum que sirve la API y los archivos estáticos de Astro.'
	],
	stackGroups: [
		{
			title: 'backend',
			items: ['Rust (Edition 2024)', 'Axum 0.8', 'Tokio', 'Tower-HTTP', 'Reqwest', 'RwLock cache']
		},
		{
			title: 'frontend',
			items: ['Astro (static)', 'TypeScript estricto', 'Tailwind CSS v4', 'Consola interactiva']
		},
		{
			title: 'infraestructura',
			items: ['Docker multi-stage', 'Debian Bookworm Slim', 'Playwright E2E', 'GitHub Actions']
		}
	]
};

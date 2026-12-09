export interface ProjectDetail {
	overview: string[];
	highlights: string[];
	architecture?: string;
}

export interface Project {
	slug: string;
	title: string;
	summary: string;
	category: string;
	year: string;
	role: string;
	stack: string[];
	featured: boolean;
	hasDetailPage: boolean;
	repoUrl?: string;
	liveUrl?: string;
	detail?: ProjectDetail;
}

export const PROJECTS: Project[] = [
	{
		slug: 'portafolio',
		title: 'portafolio',
		summary:
			'Portafolio personal en arquitectura monolítica de despliegue único: backend en Rust con Axum y frontend estático en Astro + Tailwind CSS v4, empaquetado en Docker multi-stage.',
		category: 'Rust + Astro',
		year: '2026',
		role: 'Autor y desarrollador',
		stack: ['Rust', 'Axum', 'Astro', 'Tailwind CSS v4', 'Docker', 'Playwright'],
		featured: true,
		hasDetailPage: true,
		repoUrl: 'https://github.com/FranRK/portafolio',
		liveUrl: 'https://portafolio-franciscorecalde.onrender.com/',
		detail: {
			overview: [
				'Diseñado para ejecutarse como un único binario nativo en producción sin runtime de Node.js, sirviendo tanto los archivos estáticos compilados como las rutas de API.',
				'Incluye barra de estado en vivo conectada a /api/health, consola interactiva opcional con comandos reales, caché en memoria con RwLock para consultas a GitHub y suite E2E automatizada en GitHub Actions.'
			],
			highlights: [
				'Backend modularizado por responsabilidad única (config, error, state, health, github, contact, app).',
				'Caché en RAM de 10 minutos con tokio::sync::RwLock para evitar exceder el límite de la API pública de GitHub.',
				'Pruebas unitarias con tower::ServiceExt::oneshot y pruebas End-to-End en Chromium contra el contenedor Docker.'
			],
			architecture:
				'Etapa 1 (node:22-slim) compila Astro estático → Etapa 2 (rust:1-slim-bookworm) compila el binario release → Etapa 3 (debian:bookworm-slim) ejecuta únicamente el binario sirviendo ./dist.'
		}
	},
	{
		slug: 'mariobros-uns',
		title: 'MarioBros-UNS',
		summary:
			'Implementación del clásico Mario Bros desarrollada en Java para la Universidad Nacional del Sur, aplicando programación orientada a objetos, físicas básicas, colisiones y gestión de niveles.',
		category: 'Java · UNS',
		year: '2025',
		role: 'Proyecto universitario (UNS)',
		stack: ['Java', 'POO', 'Arquitectura de juegos', 'Colisiones y entidades'],
		featured: true,
		hasDetailPage: true,
		repoUrl: 'https://github.com/FranRK/MarioBros-UNS',
		detail: {
			overview: [
				'Proyecto académico enfocado en diseñar un motor 2D limpio aplicando patrones de diseño orientados a objetos para separar lógica de entidades, renderizado, colisiones y estados del juego.',
				'Permitió consolidar modelado de dominios complejos, manejo de eventos por frame y organización modular de paquetes en Java.'
			],
			highlights: [
				'Jerarquía extensible de entidades (jugador, enemigos, plataformas, ítems y proyectiles).',
				'Detección de colisiones por grilla/bounding boxes y ciclo de actualización desacoplado de la interfaz gráfica.',
				'Control de estados de partida, puntuación, vidas y transiciones entre niveles.'
			],
			architecture:
				'Separación entre modelo lógico del mundo, controlador de ciclo de juego y capa gráfica encargada de dibujar sprites y animaciones.'
		}
	},
	{
		slug: 'arquitectura-uns',
		title: 'Proyecto de Arquitectura',
		summary:
			'Proyecto colaborativo junto a Tomás Hermida para Ingeniería en Sistemas (UNS), centrado en el análisis, diseño y documentación de arquitectura de software.',
		category: 'Arquitectura · UNS',
		year: '2025',
		role: 'Trabajo en equipo con Tomás Hermida',
		stack: ['Arquitectura de software', 'Diseño modular', 'Documentación técnica'],
		featured: true,
		hasDetailPage: true,
		detail: {
			overview: [
				'Trabajo desarrollado en conjunto con Tomás Hermida enfocado en decisiones arquitectónicas, descomposición en módulos, atributos de calidad y comunicación entre componentes.',
				'Esta ficha está preparada para ampliar con el repositorio oficial y diagramas específicos apenas se publiquen.'
			],
			highlights: [
				'Definición de responsabilidades por módulo, contratos claros y separación de capas.',
				'Evaluación de trade-offs entre mantenibilidad, rendimiento y escalabilidad.',
				'Trabajo colaborativo con foco en trazabilidad entre requerimientos y diseño técnico.'
			]
		}
	},
	{
		slug: 'proyecto-web-uns',
		title: 'Proyecto Web en Grupo',
		summary:
			'Aplicación web desarrollada en equipo durante la cursada en la UNS, combinando frontend interactivo, integración de servicios y flujo colaborativo con Git.',
		category: 'Desarrollo Web · UNS',
		year: '2025',
		role: 'Desarrollo web en grupo',
		stack: ['Web Full-Stack', 'HTML/CSS/JS', 'Trabajo colaborativo'],
		featured: false,
		hasDetailPage: false
	},
	{
		slug: 'cleanust',
		title: 'cleanust',
		summary:
			'Herramienta de línea de comandos escrita en Rust orientada a tareas de limpieza y automatización local con enfoque en velocidad y seguridad.',
		category: 'Rust',
		year: '2026',
		role: 'Autor',
		stack: ['Rust', 'CLI', 'Sistemas'],
		featured: false,
		hasDetailPage: false,
		repoUrl: 'https://github.com/FranRK/cleanust'
	}
];

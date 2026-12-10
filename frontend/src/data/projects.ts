export interface ProjectAuthor {
	name: string;
	role?: string;
}

export interface ProjectScreenshot {
	src: string;
	alt: string;
	caption: string;
}

export interface ProjectDetail {
	overview: string[];
	highlights: string[];
	architecture?: string;
	authors?: ProjectAuthor[];
	screenshots?: ProjectScreenshot[];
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
				'Etapa 1 (node:22-slim) compila Astro estático → Etapa 2 (rust:1-slim-bookworm) compila el binario release → Etapa 3 (debian:bookworm-slim) ejecuta únicamente el binario sirviendo ./dist.',
			screenshots: [
				{
					src: '/images/projects/portafolio/inicio.png',
					alt: 'Vista principal del portafolio con temática Dracula y grilla de proyectos',
					caption: 'Inicio · Presentación, grilla de proyectos y stack técnico'
				},
				{
					src: '/images/projects/portafolio/consola.png',
					alt: 'Consola interactiva abierta ejecutando help con palabras clave resaltadas',
					caption: 'Consola · Comandos reales, resaltado de sintaxis y animación de escritura'
				}
			]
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
				'Separación entre modelo lógico del mundo, controlador de ciclo de juego y capa gráfica encargada de dibujar sprites y animaciones.',
			authors: [
				{ name: 'Francisco Valentín Recalde' },
				{ name: 'Luca Staffa' },
				{ name: 'Caterina Carancini' },
				{ name: 'Joaquín Mendez' },
				{ name: 'Antonella Angelini' }
			],
			screenshots: [
				{
					src: '/images/projects/mariobros/menu-principal.png',
					alt: 'Pantalla de inicio de Super Mario Bros UNS con selector de Modo 1, Modo 2 y Ranking',
					caption: 'Menú principal · Selector Modo 1, Modo 2 y Ranking'
				},
				{
					src: '/images/projects/mariobros/jugando-mario.png',
					alt: 'Partida en curso de Mario en el Nivel 1-1 enfrentando enemigos y bloques',
					caption: 'Modo 1 · Partida en curso de Mario en World 1-1'
				},
				{
					src: '/images/projects/mariobros/jugando-peach.png',
					alt: 'Partida en curso del modo alternativo con Princesa Peach saltando en el Nivel 1-1',
					caption: 'Modo 2 · Partida en curso con Princesa Peach en World 1-1'
				}
			]
		}
	},
	{
		slug: 'ecoahorro',
		title: 'EcoAhorro Bahía',
		summary:
			'Plataforma web desarrollada junto al equipo de EcoAhorro para comparar precios de supermercados en Bahía Blanca, analizar historiales frente a la inflación y optimizar carritos de compra.',
		category: 'Arquitectura · UNS',
		year: '2026',
		role: 'Equipo de EcoAhorro',
		stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Prisma', 'Python / Scrapy', 'Leaflet'],
		featured: true,
		hasDetailPage: true,
		repoUrl: 'https://github.com/ignaciotomash/EcoAhorro-Bahia',
		liveUrl: 'https://ecoahorro-bahia.vercel.app',
		detail: {
			overview: [
				'Proyecto de Arquitectura y Diseño de Sistemas (Grupo N°8, UNS) orientado a mitigar la dispersión de precios en supermercados de Bahía Blanca (Cooperativa Obrera, Vea, Chango Más y La Banderita), unificando productos entre cadenas mediante código de barras EAN.',
				'Permite buscar y escanear productos, comparar su evolución histórica en ARS/USD con ajuste por inflación (ArgentinaDatos y DolarApi), ubicar 36 sucursales en un mapa interactivo con Leaflet y calcular la distribución óptima del carrito.'
			],
			highlights: [
				'Monolito modular en Next.js + Prisma sobre PostgreSQL con autenticación delegada en Clerk y API pública GET /api/productos/{ean}.',
				'Pipeline ETL desacoplado en Python (Scrapy, BeautifulSoup y Playwright) con relevamientos batch y persistencia resiliente ante fallos de scraping.',
				'Historial de precios en ARS y USD contrastado con inflación mensual y mapa geoespacial de sucursales en Bahía Blanca.'
			],
			architecture:
				'Pipeline ETL batch en Python (Scrapy + Playwright) → PostgreSQL compartido (catálogo maestro por EAN e históricos) ← Monolito modular Next.js (APIs internas, /api/productos/{ean}, Clerk) → Web desplegada en Vercel.',
			authors: [
				{ name: 'Francisco Valentin Recalde' },
				{ name: 'Ignacio Tomás Hermida' },
				{ name: 'Emiliano Sensini Serier' },
				{ name: 'Abril Valeria Arrutti' },
				{ name: 'Valentina Payarola' },
				{ name: 'Manuel Tejada Paronetto' }
			],
			screenshots: [
				{
					src: '/images/projects/ecoahorro/inicio.png',
					alt: 'Pantalla principal de EcoAhorro Bahía con buscador y productos destacados',
					caption: 'Inicio · Buscador de productos, escáner EAN y comparativa rápida'
				},
				{
					src: '/images/projects/ecoahorro/comparativa-historial.png',
					alt: 'Detalle de producto por EAN con precios por supermercado e historial en gráfico',
					caption: 'Producto · Comparativa entre supermercados e historial de precios'
				},
				{
					src: '/images/projects/ecoahorro/mapa-sucursales.png',
					alt: 'Mapa interactivo de sucursales de Bahía Blanca con Leaflet',
					caption: 'Sucursales · Mapa interactivo Leaflet de tiendas en Bahía Blanca'
				}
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

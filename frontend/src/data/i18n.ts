export type Language = 'es' | 'en';

export const STATIC_TRANSLATIONS: Record<Language, Record<string, string>> = {
	es: {
		'nav.cover': '01 Portada',
		'nav.projects': '02 Proyectos',
		'nav.stack': '03 Stack',
		'nav.contact': '04 Contacto',
		'topbar.brand': 'REVISTA FRAN',
		'topbar.console': 'Consola',
		'topbar.easterEgg': 'es mi número favorito',
		'bottom.prev': '← Anterior',
		'bottom.next': 'Siguiente →',
		'bottom.hint': '· Navegá con ← → o desde el índice',
		'bottom.mobileHint': 'Deslizá para pasar ↔',
		'wip.tag': 'EDICIÓN EN CURSO',
		'wip.title': 'Sitio en construcción',
		'wip.body':
			'Este portafolio está en desarrollo activo: sigo sumando proyectos y mejoras. Podés recorrer los pliegos de esta edición o abrir la consola Dev cuando quieras.',
		'wip.close': 'Abrir edición',
		'cover.tag': 'PORTADA · SOFTWARE & SISTEMAS',
		'cover.role': 'Estudiante de Ingeniería en Sistemas, 5.º año',
		'cover.bio.0':
			'Desarrollo software enfocado en backend con Rust, sistemas confiables y aplicaciones web directas sin sobrecarga.',
		'cover.bio.1':
			'Este portafolio corre en un único binario Axum que sirve la API y los archivos estáticos de Astro.',
		'cover.explore': 'Explorar proyectos →',
		'cover.openConsole': 'Abrir consola',
		'cover.closeConsole': 'Cerrar consola',
		'cover.cardTitle': 'FICHA DEL AUTOR',
		'cover.cardRev': 'REV. 2026',
		'cover.field.degree': 'carrera',
		'cover.field.stack': 'entorno',
		'cover.issueBadge': 'EN ESTE NÚMERO',
		'cover.issueCopy': '5 proyectos reales con demos en vivo, capturas interactivas y modo Dev oculto.',
		'cover.issueCta': 'Pasar al pliego 02 →',
		'projects.tag': 'PLIEGO 02 · REPORTAJE',
		'projects.title': 'Proyectos Destacados',
		'projects.hint': 'Pasá el cursor sobre una viñeta para ver capturas · Clic para abrir su artículo',
		'projects.viewDetail': 'Ver detalle',
		'projects.liveDemo': 'Demo en vivo',
		'projects.capturesPrefix': 'capturas',
		'projects.viewsSuffix': 'vistas',
		'stack.tag': 'PLIEGO 03 · FICHA TÉCNICA',
		'stack.title': 'Stack & Arquitectura',
		'stack.hint': 'herramientas detrás de cada proyecto',
		'stack.group.0.title': 'backend',
		'stack.group.1.title': 'frontend',
		'stack.group.2.title': 'infraestructura',
		'stack.item.ts': 'TypeScript estricto',
		'stack.item.console': 'Consola interactiva',
		'stack.prodTitle': 'Cómo corre esta edición en producción',
		'stack.prodBadge': 'Monolito multi-stage',
		'stack.step.0.title': 'Build estático',
		'stack.step.0.desc': 'Genera HTML, Tailwind CSS v4 y assets optimizados en ./dist sin runtime Node en producción.',
		'stack.step.1.title': 'Binario único :3000',
		'stack.step.1.desc': 'Sirve ./dist junto a /api/health, caché GitHub con RwLock y POST /api/contact.',
		'stack.step.2.title': 'Despliegue continuo',
		'stack.step.2.desc': 'Imagen Debian Slim multi-stage validada con Playwright Chromium en GitHub Actions.',
		'contact.tag': 'PLIEGO 04 · CORREO DEL LECTOR',
		'contact.title': 'Contacto',
		'contact.cardTitle': 'TARJETA POSTAL · CONTACTO DIRECTO',
		'contact.cardStatus': 'ABIERTO A CHARLAR',
		'contact.cardBody':
			'Podés escribirme por LinkedIn, revisar mis repositorios en GitHub o mandar un mensaje directo desde este formulario conectado al backend en Rust.',
		'contact.name': 'Nombre',
		'contact.namePlaceholder': 'Tu nombre',
		'contact.email': 'Email',
		'contact.emailPlaceholder': 'tu@email.com',
		'contact.message': 'Mensaje',
		'contact.messagePlaceholder': 'Contame sobre tu proyecto, propuesta o consulta',
		'contact.submit': 'Enviar mensaje',
		'terminal.badge': 'cuaderno · tty01',
		'terminal.close': 'Cerrar',
		'detail.backProjects': '← Volver a proyectos',
		'detail.articlePrefix': 'ARTÍCULO · ',
		'detail.viewGithub': 'Ver código en GitHub',
		'detail.openLive': 'Abrir demo en vivo',
		'detail.overview': 'Descripción técnica',
		'detail.highlights': 'Puntos clave',
		'detail.architecture': 'Arquitectura',
		'detail.stack': 'Stack utilizado',
		'detail.authors': 'Autores',
		'detail.ecosystemRepos': 'Repos del ecosistema',
		'detail.gallery': 'GALERÍA',
		'detail.screenshots': 'Capturas del proyecto',
		'detail.backZine': '← Volver a la revista',
		'detail.footerEdition': 'REVISTA FRAN · EDICIÓN 2026',

		// Curated project strings
		'project.portafolio.role': 'Autor y desarrollador',
		'project.portafolio.summary':
			'Portafolio personal en arquitectura monolítica de despliegue único: backend en Rust con Axum y frontend estático en Astro + Tailwind CSS v4, empaquetado en Docker multi-stage.',
		'project.portafolio.overview.0':
			'Diseñado para ejecutarse como un único binario nativo en producción sin runtime de Node.js, sirviendo tanto los archivos estáticos compilados como las rutas de API.',
		'project.portafolio.overview.1':
			'Incluye barra de estado en vivo conectada a /api/health, consola interactiva opcional con comandos reales, caché en memoria con RwLock para consultas a GitHub y suite E2E automatizada en GitHub Actions.',
		'project.portafolio.highlight.0':
			'Backend modularizado por responsabilidad única (config, error, state, health, github, contact, app).',
		'project.portafolio.highlight.1':
			'Caché en RAM de 10 minutos con tokio::sync::RwLock para evitar exceder el límite de la API pública de GitHub.',
		'project.portafolio.highlight.2':
			'Pruebas unitarias con tower::ServiceExt::oneshot y pruebas End-to-End en Chromium contra el contenedor Docker.',
		'project.portafolio.architecture':
			'Etapa 1 (node:22-slim) compila Astro estático → Etapa 2 (rust:1-slim-bookworm) compila el binario release → Etapa 3 (debian:bookworm-slim) ejecuta únicamente el binario sirviendo ./dist.',
		'project.portafolio.shot.0': 'Inicio · Presentación, grilla de proyectos y stack técnico',
		'project.portafolio.shot.1': 'Consola · Comandos reales, resaltado de sintaxis y animación de escritura',

		'project.mariobros-uns.role': 'Proyecto universitario (UNS)',
		'project.mariobros-uns.summary':
			'Implementación del clásico Mario Bros desarrollada en Java para la Universidad Nacional del Sur, aplicando programación orientada a objetos, físicas básicas, colisiones y gestión de niveles.',
		'project.mariobros-uns.overview.0':
			'Proyecto académico enfocado en diseñar un motor 2D limpio aplicando patrones de diseño orientados a objetos para separar lógica de entidades, renderizado, colisiones y estados del juego.',
		'project.mariobros-uns.overview.1':
			'Permitió consolidar modelado de dominios complejos, manejo de eventos por frame y organización modular de paquetes en Java.',
		'project.mariobros-uns.highlight.0':
			'Jerarquía extensible de entidades (jugador, enemigos, plataformas, ítems y proyectiles).',
		'project.mariobros-uns.highlight.1':
			'Detección de colisiones por grilla/bounding boxes y ciclo de actualización desacoplado de la interfaz gráfica.',
		'project.mariobros-uns.highlight.2':
			'Control de estados de partida, puntuación, vidas y transiciones entre niveles.',
		'project.mariobros-uns.architecture':
			'Separación entre modelo lógico del mundo, controlador de ciclo de juego y capa gráfica encargada de dibujar sprites y animaciones.',
		'project.mariobros-uns.shot.0': 'Menú principal · Selector Modo 1, Modo 2 y Ranking',
		'project.mariobros-uns.shot.1': 'Modo 1 · Partida en curso de Mario en World 1-1',
		'project.mariobros-uns.shot.2': 'Modo 2 · Partida en curso con Princesa Peach en World 1-1',

		'project.ecoahorro.category': 'Arquitectura · UNS',
		'project.ecoahorro.role': 'Equipo de EcoAhorro',
		'project.ecoahorro.summary':
			'Plataforma web desarrollada junto al equipo de EcoAhorro para comparar precios de supermercados en Bahía Blanca, analizar historiales frente a la inflación y optimizar carritos de compra.',
		'project.ecoahorro.overview.0':
			'Proyecto de Arquitectura y Diseño de Sistemas (Grupo N°8, UNS) orientado a mitigar la dispersión de precios en supermercados de Bahía Blanca (Cooperativa Obrera, Vea, Chango Más y La Banderita), unificando productos entre cadenas mediante código de barras EAN.',
		'project.ecoahorro.overview.1':
			'Permite buscar y escanear productos, comparar su evolución histórica en ARS/USD con ajuste por inflación (ArgentinaDatos y DolarApi), ubicar 36 sucursales en un mapa interactivo con Leaflet y calcular la distribución óptima del carrito.',
		'project.ecoahorro.highlight.0':
			'Monolito modular en Next.js + Prisma sobre PostgreSQL con autenticación delegada en Clerk y API pública GET /api/productos/{ean}.',
		'project.ecoahorro.highlight.1':
			'Pipeline ETL desacoplado en Python (Scrapy, BeautifulSoup y Playwright) con relevamientos batch y persistencia resiliente ante fallos de scraping.',
		'project.ecoahorro.highlight.2':
			'Historial de precios en ARS y USD contrastado con inflación mensual y mapa geoespacial de sucursales en Bahía Blanca.',
		'project.ecoahorro.architecture':
			'Pipeline ETL batch en Python (Scrapy + Playwright) → PostgreSQL compartido (catálogo maestro por EAN e históricos) ← Monolito modular Next.js (APIs internas, /api/productos/{ean}, Clerk) → Web desplegada en Vercel.',
		'project.ecoahorro.shot.0': 'Inicio · Buscador de productos, escáner EAN y comparativa rápida',
		'project.ecoahorro.shot.1': 'Producto · Comparativa entre supermercados e historial de precios',
		'project.ecoahorro.shot.2': 'Sucursales · Mapa interactivo Leaflet de tiendas en Bahía Blanca',

		'project.repairdash.title': 'RepairDash · Feedback App',
		'project.repairdash.category': 'Ingeniería Web · UNS',
		'project.repairdash.role': 'Equipo RepairDash',
		'project.repairdash.summary':
			'Microservicio de reputación, reviews mutuas y resolución de disputas para el ecosistema RepairDash (IAW 2026), integrado con Control Plane y Analytics Dashboard.',
		'project.repairdash.overview.0':
			'Proyecto de Ingeniería de Aplicaciones Web (IAW 2026, UNS) estructurado en tres etapas: planificación de arquitectura y contratos OpenAPI (Etapa 1), desarrollo individual de microservicios web en Next.js 16 + PostgreSQL/Prisma + Clerk y posterior integración colaborativa en Etapa 3.',
		'project.repairdash.overview.1':
			'Feedback App centraliza las reviews mutuas entre clientes y técnicos, bloqueo por reseñas pendientes, creación de reportes de disputa con evidencia multimedia en Cloudinary y resolución administrativa, conectándose además con los paneles compartidos Control Plane y Analytics Dashboard (Recharts) del ecosistema RepairDash.',
		'project.repairdash.highlight.0':
			'Reviews mutuas y sistema de reputación promedio con validación Zod y bloqueo ante reviews pendientes sin completar.',
		'project.repairdash.highlight.1':
			'Gestión de reportes y disputas con adjuntos multi-imagen en Cloudinary y resolución administrativa mediante rol feedbackAdmin en Clerk.',
		'project.repairdash.highlight.2':
			'Integración multi-servicio en Etapa 3 mediante APIs consolidadas para el Control Plane y el Analytics Dashboard con timeout, retries y circuit breaker.',
		'project.repairdash.architecture':
			'Etapa 1 (Contratos OpenAPI) → Feedback App (Next.js 16 + React 19 + Prisma/PostgreSQL + Clerk + Cloudinary) ↔ Microservicios RepairDash (Driver, Rider, Payments, Promotions) → Control Plane & Analytics Dashboard (Etapa 3) desplegados en Vercel.',
		'project.repairdash.repo.0': 'Etapa 1 · Documentación y contratos',
		'project.repairdash.repo.1': 'Etapa 3 · Control Plane',
		'project.repairdash.repo.2': 'Etapa 3 · Analytics Dashboard',
		'project.repairdash.shot.0': 'Bienvenida · Acceso Rider / Driver e inicio de sesión con Clerk',
		'project.repairdash.shot.1': 'Inicio · Resumen de valoración promedio, pendientes y disputas',
		'project.repairdash.shot.2': 'Reportes · Seguimiento de disputas enviadas, recibidas y resolución',

		'project.cleanust.role': 'Autor',
		'project.cleanust.summary':
			'Herramienta de línea de comandos escrita en Rust orientada a tareas de limpieza y automatización local con enfoque en velocidad y seguridad.',
		'chip.Arquitectura de juegos': 'Arquitectura de juegos',
		'chip.Colisiones y entidades': 'Colisiones y entidades',
		'chip.Trabajo colaborativo': 'Trabajo colaborativo',
		'chip.Sistemas': 'Sistemas'
	},
	en: {
		'nav.cover': '01 Cover',
		'nav.projects': '02 Projects',
		'nav.stack': '03 Stack',
		'nav.contact': '04 Contact',
		'topbar.brand': 'FRAN ZINE',
		'topbar.console': 'Console',
		'topbar.easterEgg': 'is my favourite number',
		'bottom.prev': '← Previous',
		'bottom.next': 'Next →',
		'bottom.hint': '· Navigate with ← → or from the index',
		'bottom.mobileHint': 'Swipe to turn ↔',
		'wip.tag': 'WORK IN PROGRESS',
		'wip.title': 'Site under construction',
		'wip.body':
			'This portfolio is under active development: I keep adding new projects and improvements. Feel free to browse the zine spreads or open the Dev console anytime.',
		'wip.close': 'Open edition',
		'cover.tag': 'COVER · SOFTWARE & SYSTEMS',
		'cover.role': 'Systems Engineering Student, 5th year',
		'cover.bio.0':
			'I build software focused on Rust backends, reliable systems and straightforward web applications without bloat.',
		'cover.bio.1':
			'This portfolio runs on a single Axum binary serving both the API and the static Astro build.',
		'cover.explore': 'Explore projects →',
		'cover.openConsole': 'Open console',
		'cover.closeConsole': 'Close console',
		'cover.cardTitle': 'AUTHOR FILE',
		'cover.cardRev': 'ISS. 2026',
		'cover.field.degree': 'degree',
		'cover.field.stack': 'stack',
		'cover.issueBadge': 'IN THIS ISSUE',
		'cover.issueCopy': '5 real projects with live demos, interactive previews and hidden Dev mode.',
		'cover.issueCta': 'Turn to spread 02 →',
		'projects.tag': 'SPREAD 02 · FEATURE',
		'projects.title': 'Featured Projects',
		'projects.hint': 'Hover a panel to preview screenshots · Click to open full article',
		'projects.viewDetail': 'View details',
		'projects.liveDemo': 'Live demo',
		'projects.capturesPrefix': 'captures',
		'projects.viewsSuffix': 'views',
		'stack.tag': 'SPREAD 03 · TECH SHEET',
		'stack.title': 'Stack & Architecture',
		'stack.hint': 'tools behind each project',
		'stack.group.0.title': 'backend',
		'stack.group.1.title': 'frontend',
		'stack.group.2.title': 'infrastructure',
		'stack.item.ts': 'Strict TypeScript',
		'stack.item.console': 'Interactive console',
		'stack.prodTitle': 'How this edition runs in production',
		'stack.prodBadge': 'Multi-stage monolith',
		'stack.step.0.title': 'Static build',
		'stack.step.0.desc': 'Generates optimised HTML, Tailwind CSS v4 and assets in ./dist with no Node runtime in production.',
		'stack.step.1.title': 'Single binary :3000',
		'stack.step.1.desc': 'Serves ./dist alongside /api/health, an RwLock GitHub cache and POST /api/contact.',
		'stack.step.2.title': 'Continuous deployment',
		'stack.step.2.desc': 'Multi-stage Debian Slim image verified with Chromium Playwright E2E in GitHub Actions.',
		'contact.tag': 'SPREAD 04 · READER MAIL',
		'contact.title': 'Contact',
		'contact.cardTitle': 'POSTCARD · DIRECT CONTACT',
		'contact.cardStatus': 'OPEN TO CHAT',
		'contact.cardBody':
			'You can reach me on LinkedIn, check out my repositories on GitHub or send a direct message from this form wired to the Rust backend.',
		'contact.name': 'Name',
		'contact.namePlaceholder': 'Your name',
		'contact.email': 'Email',
		'contact.emailPlaceholder': 'you@email.com',
		'contact.message': 'Message',
		'contact.messagePlaceholder': 'Tell me about your project, proposal or enquiry',
		'contact.submit': 'Send message',
		'terminal.badge': 'notebook · tty01',
		'terminal.close': 'Close',
		'detail.backProjects': '← Back to projects',
		'detail.articlePrefix': 'ARTICLE · ',
		'detail.viewGithub': 'View code on GitHub',
		'detail.openLive': 'Open live demo',
		'detail.overview': 'Technical overview',
		'detail.highlights': 'Key highlights',
		'detail.architecture': 'Architecture',
		'detail.stack': 'Tech stack',
		'detail.authors': 'Authors',
		'detail.ecosystemRepos': 'Ecosystem repos',
		'detail.gallery': 'GALLERY',
		'detail.screenshots': 'Project screenshots',
		'detail.backZine': '← Back to zine',
		'detail.footerEdition': 'FRAN ZINE · 2026 EDITION',

		// Curated project strings
		'project.portafolio.role': 'Author & developer',
		'project.portafolio.summary':
			'Personal portfolio in a single-deploy monolithic architecture: Rust backend with Axum and static Astro + Tailwind CSS v4 frontend, packaged with multi-stage Docker.',
		'project.portafolio.overview.0':
			'Designed to run as a single native production binary without a Node.js runtime, serving both the compiled static files and the API routes.',
		'project.portafolio.overview.1':
			'Includes a live status bar connected to /api/health, an optional interactive console with real commands, an in-memory RwLock cache for GitHub queries and an automated E2E suite in GitHub Actions.',
		'project.portafolio.highlight.0':
			'Single-responsibility modular backend (config, error, state, health, github, contact, app).',
		'project.portafolio.highlight.1':
			'10-minute in-RAM cache via tokio::sync::RwLock to avoid hitting GitHub public API rate limits.',
		'project.portafolio.highlight.2':
			'Unit tests using tower::ServiceExt::oneshot and Chromium End-to-End tests against the Docker container.',
		'project.portafolio.architecture':
			'Stage 1 (node:22-slim) builds static Astro → Stage 2 (rust:1-slim-bookworm) compiles release binary → Stage 3 (debian:bookworm-slim) runs only the binary serving ./dist.',
		'project.portafolio.shot.0': 'Home · Introduction, project grid and tech stack',
		'project.portafolio.shot.1': 'Console · Real commands, syntax highlighting and typing animation',

		'project.mariobros-uns.role': 'University project (UNS)',
		'project.mariobros-uns.summary':
			'Java implementation of the classic Mario Bros developed at Universidad Nacional del Sur, applying object-oriented programming, basic physics, collisions and level management.',
		'project.mariobros-uns.overview.0':
			'Academic project focused on designing a clean 2D engine with object-oriented design patterns to decouple entity logic, rendering, collisions and game states.',
		'project.mariobros-uns.overview.1':
			'Strengthened complex domain modelling, per-frame event handling and modular package architecture in Java.',
		'project.mariobros-uns.highlight.0':
			'Extensible entity hierarchy (player, enemies, platforms, items and projectiles).',
		'project.mariobros-uns.highlight.1':
			'Grid/bounding-box collision detection and an update loop decoupled from the UI layer.',
		'project.mariobros-uns.highlight.2':
			'Game state, score, lives and level-transition management.',
		'project.mariobros-uns.architecture':
			'Clear separation between the world logic model, game loop controller and graphical layer rendering sprites and animations.',
		'project.mariobros-uns.shot.0': 'Main menu · Mode 1, Mode 2 and Ranking selector',
		'project.mariobros-uns.shot.1': 'Mode 1 · Live Mario gameplay in World 1-1',
		'project.mariobros-uns.shot.2': 'Mode 2 · Live Princess Peach mode in World 1-1',

		'project.ecoahorro.category': 'Architecture · UNS',
		'project.ecoahorro.role': 'EcoAhorro Team',
		'project.ecoahorro.summary':
			'Web platform built with the EcoAhorro team to compare supermarket prices in Bahía Blanca, analyse price histories against inflation and optimise shopping baskets.',
		'project.ecoahorro.overview.0':
			'Systems Architecture & Design project (Group #8, UNS) aimed at reducing price dispersion across supermarkets in Bahía Blanca (Cooperativa Obrera, Vea, Chango Más and La Banderita), unifying products across chains by EAN barcode.',
		'project.ecoahorro.overview.1':
			'Lets users search and scan products, compare historical prices in ARS/USD adjusted for inflation (ArgentinaDatos and DolarApi), locate 36 stores on an interactive Leaflet map and compute the optimal basket split.',
		'project.ecoahorro.highlight.0':
			'Modular monolith in Next.js + Prisma on PostgreSQL with Clerk authentication and public GET /api/productos/{ean} endpoint.',
		'project.ecoahorro.highlight.1':
			'Decoupled Python ETL pipeline (Scrapy, BeautifulSoup and Playwright) with batch runs and resilient persistence against scraping failures.',
		'project.ecoahorro.highlight.2':
			'Price history in ARS & USD contrasted with monthly inflation plus an interactive geospatial store map of Bahía Blanca.',
		'project.ecoahorro.architecture':
			'Python batch ETL pipeline (Scrapy + Playwright) → Shared PostgreSQL (master EAN catalogue & history) ← Modular Next.js monolith (internal APIs, /api/productos/{ean}, Clerk) → Deployed on Vercel.',
		'project.ecoahorro.shot.0': 'Home · Product search, EAN scanner and quick comparison',
		'project.ecoahorro.shot.1': 'Product · Supermarket price comparison and historical chart',
		'project.ecoahorro.shot.2': 'Stores · Interactive Leaflet map of Bahía Blanca branches',

		'project.repairdash.title': 'RepairDash · Feedback App',
		'project.repairdash.category': 'Web Engineering · UNS',
		'project.repairdash.role': 'RepairDash Team',
		'project.repairdash.summary':
			'Mutual reviews, reputation and dispute resolution microservice for the RepairDash ecosystem (IAW 2026), integrated with Control Plane and Analytics Dashboard.',
		'project.repairdash.overview.0':
			'Web Applications Engineering (IAW 2026, UNS) three-stage project: architecture planning and OpenAPI contracts (Stage 1), individual Next.js 16 + PostgreSQL/Prisma + Clerk microservices (Stage 2), and multi-service integration in Stage 3.',
		'project.repairdash.overview.1':
			'Feedback App centralises mutual reviews between riders and drivers, blocking pending reviews, dispute reports with multi-image Cloudinary evidence and admin resolution, while feeding the shared Control Plane and Recharts Analytics Dashboard across RepairDash.',
		'project.repairdash.highlight.0':
			'Mutual reviews and average reputation scoring with Zod validation and enforcement for pending incomplete reviews.',
		'project.repairdash.highlight.1':
			'Dispute reporting with multi-image evidence stored in Cloudinary and admin resolution via the feedbackAdmin Clerk role.',
		'project.repairdash.highlight.2':
			'Stage 3 cross-service API integration powering the shared Control Plane and Analytics Dashboard with timeouts, retries and circuit breakers.',
		'project.repairdash.architecture':
			'Stage 1 (OpenAPI contracts) → Feedback App (Next.js 16 + React 19 + Prisma/PostgreSQL + Clerk + Cloudinary) ↔ RepairDash Microservices (Driver, Rider, Payments, Promotions) → Control Plane & Analytics Dashboard (Stage 3) on Vercel.',
		'project.repairdash.repo.0': 'Stage 1 · Architecture & API contracts',
		'project.repairdash.repo.1': 'Stage 3 · Control Plane',
		'project.repairdash.repo.2': 'Stage 3 · Analytics Dashboard',
		'project.repairdash.shot.0': 'Welcome · Rider / Driver access and Clerk authentication',
		'project.repairdash.shot.1': 'Home · Average rating overview, pending reviews and disputes',
		'project.repairdash.shot.2': 'Reports · Tracking sent and received disputes and resolutions',

		'project.cleanust.role': 'Author',
		'project.cleanust.summary':
			'Command-line tool written in Rust aimed at local cleanup and automation tasks with a focus on speed and safety.',
		'chip.Arquitectura de juegos': 'Game architecture',
		'chip.Colisiones y entidades': 'Collisions & entities',
		'chip.Trabajo colaborativo': 'Teamwork',
		'chip.Sistemas': 'Systems'
	}
};

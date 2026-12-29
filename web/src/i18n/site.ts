import type { Locale } from "./config";

/**
 * Copy for the inner pages of the public site, its menu and its footer. The home page is in home.ts.
 * Every statement about the product must be true today or carry its "in development" label:
 * institutional buyers verify these pages during due diligence.
 */
/** "blind" depends on whether the database already has the blind sheets; see lib/features.ts. */
type Status = "live" | "dev" | "none";

const es = {
  nav: { papers: "Papeles", who: "Quién ve qué", sale: "Venta privada", services: "Servicios", pricing: "Precio", security: "Seguridad", company: "Empresa", signIn: "Acceder", demo: "Abrir la demo", meet: "Pedir una reunión", main: "Principal", menu: "Menú", close: "Cerrar", skip: "Ir al contenido" },
  seal: { open: "Sello de lacre abierto", closed: "Sello de lacre cerrado" },
  footer: { tagline: "El orden de lo que has levantado.", product: "Producto", company: "Empresa", legal: "Legal", rights: "Todos los derechos reservados.", hosting: "Datos alojados en la Unión Europea", credits: "Relieve de la portada: Mapzen y AWS Terrain Tiles, con datos de Copernicus (EU-DEM, financiado por la Unión Europea), USGS y NOAA. Fronteras: Natural Earth." },

  security: {
    metaTitle: "Seguridad y confianza · Lacrion",
    metaDescription: "Dónde se alojan los datos, quién puede leerlos, qué se registra y qué funciones de Lacrion están disponibles hoy.",
    title: "Seguridad que puedes comprobar.",
    intro: "Esta página describe cómo protege Lacrion la información de una operación. Incluye lo que ya funciona y lo que todavía no, para que tu equipo de cumplimiento no tenga que preguntarlo.",
    updated: "Actualizada el 29 de diciembre de 2026",
    sections: [
      { h: "Aislamiento entre clientes", p: "Cada registro pertenece a una organización. La propia base de datos comprueba esa pertenencia en cada lectura y escritura mediante seguridad a nivel de fila (RLS), de modo que un fallo en la pantalla no abre datos ajenos. Lo verificamos con pruebas automáticas que intentan cruzar esa frontera." },
      { h: "Capa confidencial del activo", p: "El propietario, la dirección exacta y las notas reservadas se guardan en una tabla distinta de la ficha comercial. Solo la leen los administradores y las personas asignadas a ese activo." },
      { h: "Documentos", p: "Los PDF se guardan en un almacén privado, sin direcciones públicas. Cada apertura genera un enlace que caduca a los 60 segundos. De cada archivo se conserva su huella SHA-256, con la que se puede comprobar si el PDF guardado es idéntico al que se registró." },
      { h: "Registro de cambios", p: "Las altas, los cambios y las bajas quedan anotados con autor, fecha y campos afectados. Nadie puede editar ni borrar ese registro desde la aplicación, y nunca guarda los valores, para que no se convierta en otra vía de fuga." },
      { h: "Acceso del equipo", p: "Hay cuatro roles: propietario, administrador, miembro y lector. Las invitaciones son personales y caducan a los siete días." },
      { h: "Cifrado", p: "Las conexiones viajan cifradas con HTTPS. El proveedor de base de datos cifra la información almacenada con AES-256, según su documentación pública." },
    ],
    statusTitle: "Estado de cada función",
    statusHead: ["Función", "Estado"],
    status: [
      ["Aislamiento por organización en base de datos", "live"], ["Capa confidencial con acceso por persona", "live"], ["Almacén privado de documentos con huella SHA-256", "live"],
      ["Registro de altas, cambios y bajas", "live"], ["Cuatro roles de equipo", "live"], ["Fichas ciegas con aprobación de un administrador", "blind"], ["Registro de lecturas y descargas", "none"], ["Salas de datos por nivel de divulgación", "dev"],
      ["Doble factor de autenticación (MFA)", "none"], ["Inicio de sesión corporativo (SSO)", "none"], ["Certificación propia ISO 27001 o SOC 2", "none"],
    ] as [string, Status | "blind"][],
    statusLabels: { live: "Disponible", dev: "En desarrollo", none: "Todavía no" } as Record<Status, string>,
    providersTitle: "Proveedores que tratan datos",
    providersHead: ["Proveedor", "Para qué", "Dónde"],
    providers: [["Supabase", "Base de datos, acceso y documentos", "Irlanda (AWS eu-west-1)"], ["Vercel", "Alojamiento de la web y la aplicación", "Servidores de la aplicación en Dublín; distribución de la web en su red global"]],
    legalTitle: "Límites del servicio",
    legal: "Lacrion es una herramienta de gestión. No presta asesoramiento jurídico y registrar un mandato o un NDA no acredita su validez. Los textos legales están pendientes de revisión por un profesional independiente.",
    cta: "¿Tu equipo necesita un cuestionario de seguridad cumplimentado?", ctaLink: "Pídenoslo",
  },
  company: {
    metaTitle: "Empresa · Lacrion",
    metaDescription: "Quién está detrás de Lacrion, cómo gana dinero y en qué punto está el producto.",
    title: "Del lacre que cerraba una carta al expediente que cierra una venta.",
    intro: "Durante siglos, un sello de lacre decía dos cosas: quién respondía del contenido y que nadie lo había abierto antes de tiempo. Lacrion toma de ahí su nombre y su trabajo.",
    principlesTitle: "Cómo trabajamos",
    principles: [
      { h: "No competimos con nuestros clientes", p: "Lacrion no intermedia, no compra activos y no cobra comisión por operación. Tu cartera y tus inversores son tuyos." },
      { h: "Decidir es cosa de personas", p: "El cruce de inversores explica sus motivos y no contacta con nadie. Quien llama eres tú." },
      { h: "Decimos lo que falta", p: "Publicamos qué funciona, qué está en desarrollo y qué todavía no existe." },
    ],
    stageTitle: "En qué punto estamos",
    stage: "El producto está en funcionamiento y abrimos ahora el acceso a los primeros clientes en España y Portugal. Trabajamos con un grupo reducido para que cada firma tenga trato directo con quien construye la herramienta.",
    entityTitle: "Datos de la sociedad",
    entity: { name: "Denominación", cif: "NIF", address: "Domicilio", registry: "Registro" },
    cta: "Hablemos de tu cartera", ctaLink: "Pedir una reunión",
  },
};
export type SiteCopy = typeof es;

const en: SiteCopy = {
  nav: { papers: "Papers", who: "Who sees what", sale: "Private sale", services: "Services", pricing: "Pricing", security: "Security", company: "Company", signIn: "Sign in", demo: "Open the demo", meet: "Book a meeting", main: "Main", menu: "Menu", close: "Close", skip: "Skip to content" },
  seal: { open: "Open wax seal", closed: "Closed wax seal" },
  footer: { tagline: "What you have built, in order.", product: "Product", company: "Company", legal: "Legal", rights: "All rights reserved.", hosting: "Data hosted in the European Union", credits: "Relief on the home page: Mapzen and AWS Terrain Tiles, produced using Copernicus data (EU-DEM, funded by the European Union), USGS and NOAA. Borders: Natural Earth." },
  security: {
    metaTitle: "Security and trust · Lacrion",
    metaDescription: "Where data is hosted, who can read it, what is recorded and which Lacrion features are available today.",
    title: "Security you can check.",
    intro: "This page describes how Lacrion protects the information in a deal. It covers what already works and what does not yet, so your compliance team does not have to ask.",
    updated: "Updated 29 December 2026",
    sections: [
      { h: "Isolation between clients", p: "Every record belongs to one organisation. The database itself checks that on every read and write through row-level security (RLS), so a fault on screen does not open someone else's data. We verify it with automated tests that try to cross that boundary." },
      { h: "Confidential asset layer", p: "The owner, the exact address and reserved notes are stored in a separate table from the commercial file. Only administrators and the people assigned to that asset can read it." },
      { h: "Documents", p: "PDFs are kept in private storage with no public addresses. Each opening creates a link that expires after 60 seconds. Every file keeps its SHA-256 fingerprint, which lets you check whether the stored PDF is identical to the one that was registered." },
      { h: "Change log", p: "Creations, changes and deletions are recorded with author, date and the fields affected. Nobody can edit or delete that log from the application, and it never stores the values, so it cannot become another leak." },
      { h: "Team access", p: "There are four roles: owner, administrator, member and viewer. Invitations are personal and expire after seven days." },
      { h: "Encryption", p: "Connections are encrypted with HTTPS. The database provider encrypts stored data with AES-256, according to its public documentation." },
    ],
    statusTitle: "Status of every feature",
    statusHead: ["Feature", "Status"],
    status: [
      ["Per-organisation isolation in the database", "live"], ["Confidential layer with access per person", "live"], ["Private document storage with SHA-256 fingerprint", "live"],
      ["Log of creations, changes and deletions", "live"], ["Four team roles", "live"], ["Blind sheets approved by an administrator", "blind"], ["Log of reads and downloads", "none"], ["Data rooms by disclosure level", "dev"],
      ["Two-factor authentication (MFA)", "none"], ["Corporate sign-in (SSO)", "none"], ["Own ISO 27001 or SOC 2 certification", "none"],
    ],
    statusLabels: { live: "Available", dev: "In development", none: "Not yet" },
    providersTitle: "Providers that process data",
    providersHead: ["Provider", "Purpose", "Location"],
    providers: [["Supabase", "Database, sign-in and documents", "Ireland (AWS eu-west-1)"], ["Vercel", "Website and application hosting", "Application servers in Dublin; website delivered through its global network"]],
    legalTitle: "Limits of the service",
    legal: "Lacrion is a management tool. It does not provide legal advice, and recording a mandate or an NDA does not prove its validity. The legal texts are pending review by an independent professional.",
    cta: "Does your team need a completed security questionnaire?", ctaLink: "Ask us for it",
  },
  company: {
    metaTitle: "Company · Lacrion",
    metaDescription: "Who is behind Lacrion, how it makes money and where the product stands.",
    title: "From the wax that sealed a letter to the file that closes a sale.",
    intro: "For centuries a wax seal said two things: who answered for the contents, and that nobody had opened them early. In Spanish that wax is called lacre. Lacrion takes its name and its work from it.",
    principlesTitle: "How we work",
    principles: [
      { h: "We do not compete with our clients", p: "Lacrion does not broker, buy assets or charge a success fee. Your portfolio and your investors are yours." },
      { h: "People make the decisions", p: "Investor matching explains its reasons and contacts nobody. You are the one who calls." },
      { h: "We say what is missing", p: "We publish what works, what is in development and what does not exist yet." },
    ],
    stageTitle: "Where we are",
    stage: "The product is live and we are now opening access to the first clients in Spain and Portugal. We work with a small group so that each firm deals directly with the people building the tool.",
    entityTitle: "Company details",
    entity: { name: "Name", cif: "Tax ID", address: "Registered address", registry: "Registry" },
    cta: "Let us talk about your portfolio", ctaLink: "Book a meeting",
  },
};

export const getSite = (l: Locale): SiteCopy => (l === "es" ? es : en);

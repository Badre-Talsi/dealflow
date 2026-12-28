import type { Locale } from "./config";

const en = {
  lifecycle: {
    title: "From origination to closing, in one controlled sequence.",
    body: "Eight steps between the first contact and the signature. Every deal keeps its history of changes.",
    soon: "In development",
    stages: [
      { k: "01", title: "Origination", body: "Capture the asset, the seller and the confidential layer." },
      { k: "02", title: "Mandate", body: "Exclusivity, scope, fees and expiry alerts." },
      { k: "03", title: "Investor fit", body: "Stated criteria, explainable scores, no guesswork." },
      { k: "04", title: "Blind sheet", body: "Figures as ranges, a warning if reserved data slips in, and an administrator's approval." },
      { k: "05", title: "NDA", body: "Confidentiality before the information memorandum.", soon: true },
      { k: "06", title: "Data room", body: "Per-investor access, watermarking, revocation.", soon: true },
      { k: "07", title: "Offers & LOI", body: "Track non-binding offers stage by stage." },
      { k: "08", title: "Closing", body: "Due diligence and signing, with the deal's change history." },
    ],
  },
  redaction: {
    title: "Soon, the blind sheet will be drafted from the seller's pack.",
    body: "Today your team writes the sheet and Lacrion checks it. Later you will upload the information memorandum and Lacrion will propose the text, marking every detail that could identify the asset. An administrator will still have to approve it.",
    original: "Source document",
    blind: "Blind sheet · Level 1",
    fictional: "Fictional demo data",
    findingsTitle: "Confidentiality review",
    findings: [
      { label: "Owner identity", sev: "High" },
      { label: "Exact address", sev: "High" },
      { label: "Personal phone number", sev: "High" },
      { label: "Brokerage commission", sev: "Medium" },
      { label: "Precise room count", sev: "Low" },
    ],
    approval: "Requires admin approval before export",
    disclaimer: "Automated review reduces risk; it does not guarantee anonymity. Always review before sharing.",
    sourceText: [
      ["Hotel Mirador del Puerto, owned by ", "Inversiones Albaricoque SL", ", is a 4-star property at ", "Calle Ficticia 14, 29001 Málaga", ". 112 keys, 2025 revenue €9.4M, EBITDA €3.1M. Contact the owner directly on ", "+34 600 000 000", ". Asking price €38M; our fee is ", "2.5% paid by the seller", "."],
    ],
    blindText: [
      ["A ", "privately held", " 4-star hotel in a ", "prime waterfront location in Málaga", ". Approx. ", "110 keys", ", 2025 revenue c. €9.4M, EBITDA c. €3.1M (seller figures, unaudited). Guide price on request. Further information available after NDA."],
    ],
  },
  demo: {
    title: "See Lacrion with your own type of deal.",
    body: "We are onboarding a small group of design partners in Spain and Portugal. 30 minutes, no slides — a working session on how you run mandates today.",
    name: "Full name",
    email: "Work email",
    company: "Company",
    role: "Your role",
    roles: ["Hotel owner or operator", "Hotel broker", "Commercial broker", "Investment boutique", "Family office or its advisor", "Investment group", "Other"],
    submit: "Request a demo",
    sending: "Sending…",
    success: "Thank you. We will reply within one business day.",
    error: "Something went wrong. Please try again.",
    unavailable: "Demo requests are not connected yet in this preview.",
    privacy: "We use your details only to answer this request. See our privacy notice.",
  },
  footer: { tagline: "Where private deals become opportunities.", rights: "All rights reserved.", privacy: "Privacy", terms: "Terms", legal: "Legal notice", product: "Product", company: "Company", legalTitle: "Legal", signIn: "Sign in", hosting: "Data hosted in the EU" },
};

export type Dictionary = typeof en;

const es: Dictionary = {
  lifecycle: {
    title: "De la originación al cierre, en una secuencia controlada.",
    body: "Ocho pasos entre el primer contacto y la firma. Cada operación conserva su historial de cambios.",
    soon: "En desarrollo",
    stages: [
      { k: "01", title: "Originación", body: "Alta del activo, del vendedor y de su capa confidencial." },
      { k: "02", title: "Mandato", body: "Exclusividad, alcance, honorarios y alertas de vencimiento." },
      { k: "03", title: "Encaje inversor", body: "Criterios declarados y puntuación explicable, sin suposiciones." },
      { k: "04", title: "Ficha ciega", body: "Cifras por tramos, aviso si se cuela un dato reservado y aprobación de un administrador." },
      { k: "05", title: "NDA", body: "Confidencialidad antes del cuaderno de venta.", soon: true },
      { k: "06", title: "Data room", body: "Acceso por inversor, marca de agua y revocación.", soon: true },
      { k: "07", title: "Ofertas y LOI", body: "Seguimiento de ofertas no vinculantes por fase." },
      { k: "08", title: "Cierre", body: "Due diligence y firma, con el historial de cambios de la operación." },
    ],
  },
  redaction: {
    title: "Pronto, la ficha ciega saldrá del dossier del vendedor.",
    body: "Hoy la escribe tu equipo y Lacrion la revisa. Más adelante subirás el cuaderno de venta y Lacrion propondrá el texto, con cada dato que pueda identificar el activo señalado. Seguirá haciendo falta la aprobación de un administrador.",
    original: "Documento original",
    blind: "Ficha ciega · Nivel 1",
    fictional: "Datos ficticios de demostración",
    findingsTitle: "Revisión de confidencialidad",
    findings: [
      { label: "Identidad del propietario", sev: "Alta" },
      { label: "Dirección exacta", sev: "Alta" },
      { label: "Teléfono personal", sev: "Alta" },
      { label: "Honorarios de intermediación", sev: "Media" },
      { label: "Número exacto de habitaciones", sev: "Baja" },
    ],
    approval: "Requiere aprobación de un administrador antes de exportar",
    disclaimer: "La revisión automática reduce el riesgo; no garantiza el anonimato. Revisa siempre antes de compartir.",
    sourceText: [
      ["El Hotel Mirador del Puerto, propiedad de ", "Inversiones Albaricoque SL", ", es un 4 estrellas situado en ", "Calle Ficticia 14, 29001 Málaga", ". 112 habitaciones, ingresos 2025 de 9,4 M€, EBITDA 3,1 M€. Contactar con el propietario en el ", "+34 600 000 000", ". Precio solicitado 38 M€; nuestros honorarios son ", "el 2,5% a cargo del vendedor", "."],
    ],
    blindText: [
      ["Hotel de 4 estrellas ", "de propiedad privada", " en una ", "ubicación prime frente al mar en Málaga", ". Aprox. ", "110 habitaciones", ", ingresos 2025 c. 9,4 M€, EBITDA c. 3,1 M€ (cifras del vendedor, no auditadas). Precio orientativo bajo petición. Más información tras la firma de NDA."],
    ],
  },
  demo: {
    title: "Ve Lacrion con tu propio tipo de operación.",
    body: "Estamos incorporando un grupo reducido de design partners en España y Portugal. 30 minutos, sin diapositivas: una sesión de trabajo sobre cómo gestionas hoy tus mandatos.",
    name: "Nombre completo",
    email: "Email profesional",
    company: "Empresa",
    role: "Tu perfil",
    roles: ["Propietario u operador hotelero", "Broker hotelero", "Broker comercial", "Boutique de inversión", "Family office o su asesor", "Grupo de inversión", "Otro"],
    submit: "Solicitar demo",
    sending: "Enviando…",
    success: "Gracias. Te responderemos en un día laborable, en persona y a la dirección que nos has dado.",
    error: "Algo ha fallado. Inténtalo de nuevo.",
    unavailable: "Las solicitudes de demo aún no están conectadas en esta versión preliminar.",
    privacy: "Usaremos tus datos solo para responder a esta solicitud. Consulta nuestra política de privacidad.",
  },
  footer: { tagline: "Donde los deals privados se convierten en oportunidades.", rights: "Todos los derechos reservados.", privacy: "Privacidad", terms: "Condiciones", legal: "Aviso legal", product: "Producto", company: "Empresa", legalTitle: "Legal", signIn: "Acceder", hosting: "Datos alojados en la UE" },
};

const dictionaries: Record<Locale, Dictionary> = { en, es };
export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale];

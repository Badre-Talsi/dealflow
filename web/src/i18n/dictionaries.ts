import type { Locale } from "./config";

/** Meeting request form and the names of the legal pages. */
const en = {
  demo: {
    name: "Full name", email: "Work email", company: "Company or family", role: "Your role",
    roles: ["Owner or property-owning family", "Hotel group or operator", "Hotel broker", "Commercial broker", "Investment boutique", "Family office or its advisor", "Investment group", "Other"],
    submit: "Book a meeting", sending: "Sending…",
    success: "Thank you. We will reply within one business day.",
    error: "Something went wrong. Please try again.",
    unavailable: "Requests are not connected yet in this preview.",
    privacy: "We use your details only to answer this request. See our privacy notice.",
  },
  footer: { privacy: "Privacy", terms: "Terms", legal: "Legal notice" },
};

export type Dictionary = typeof en;

const es: Dictionary = {
  demo: {
    name: "Nombre completo", email: "Email profesional", company: "Empresa o familia", role: "Tu perfil",
    roles: ["Propietario o familia propietaria", "Grupo u operador hotelero", "Broker hotelero", "Broker comercial", "Boutique de inversión", "Family office o su asesor", "Grupo de inversión", "Otro"],
    submit: "Pedir una reunión", sending: "Enviando…",
    success: "Gracias. Te responderemos en un día laborable, en persona y a la dirección que nos has dado.",
    error: "Algo ha fallado. Inténtalo de nuevo.",
    unavailable: "Las solicitudes aún no están conectadas en esta versión preliminar.",
    privacy: "Usaremos tus datos solo para responder a esta solicitud. Consulta nuestra política de privacidad.",
  },
  footer: { privacy: "Privacidad", terms: "Condiciones", legal: "Aviso legal" },
};

const dictionaries: Record<Locale, Dictionary> = { en, es };
export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale];

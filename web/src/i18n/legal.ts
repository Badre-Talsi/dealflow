import type { Locale } from "./config";

/**
 * Legal identity of the website owner. Fields set to null are shown as "pending" on the
 * pages and keep the draft notice visible. Data provided by the founder (Dec 2026);
 * registry details and contact email still to be confirmed.
 */
export const ENTITY = {
  name: "EFIGAN LOGISTICS, S.L. (Sociedad Unipersonal)",
  brand: "Dealflow",
  cif: "B75481051",
  address: "Calle Margallo, 23, 43870 Amposta (Tarragona), España",
  registry: "Registro Mercantil de Tarragona, Sección 8, Hoja T-62940, Inscripción 1.ª (19/11/2024)" as string | null,
  // Contact for legal and data-protection requests: set LEGAL_CONTACT_EMAIL in Vercel (no redeploy of code needed).
  email: (process.env.LEGAL_CONTACT_EMAIL || null) as string | null,
  hostingRegion: "eu-west-1" as string | null, // Supabase project region (AWS Ireland)
  updated: "14/12/2026",
};

export const LEGAL_DOCS = ["aviso-legal", "privacidad", "condiciones", "cookies"] as const;
export type LegalDoc = (typeof LEGAL_DOCS)[number];

/** A paragraph is a list of chunks; `{ pending: label }` marks data still to be supplied. */
export type Chunk = string | { pending: string };
export type Section = { h: string; p: Chunk[][] };
export type LegalPage = { title: string; intro?: Chunk[]; sections: Section[] };

const v = (value: string | null, label: string): Chunk => (value ? value : { pending: label });

export const isDraft = () => !ENTITY.registry || !ENTITY.email || !ENTITY.hostingRegion;

export function legalLabels(l: Locale) {
  return l === "es"
    ? { back: "Volver al inicio", updated: "Última actualización", pending: "pendiente", draft: "Borrador en revisión. Algunos datos están pendientes de completar y el texto está pendiente de revisión por un profesional jurídico.", nav: { "aviso-legal": "Aviso legal", privacidad: "Privacidad", condiciones: "Condiciones", cookies: "Cookies" } }
    : { back: "Back to home", updated: "Last updated", pending: "pending", draft: "Draft under review. Some details are pending and the text is pending review by a legal professional. The Spanish version prevails.", nav: { "aviso-legal": "Legal notice", privacidad: "Privacy", condiciones: "Terms", cookies: "Cookies" } };
}

export function getLegalPage(doc: LegalDoc, l: Locale): LegalPage {
  const E = ENTITY;
  const email = v(E.email, l === "es" ? "email de contacto" : "contact email");
  const registry = v(E.registry, l === "es" ? "datos registrales" : "registry details");
  const regionName = E.hostingRegion === "eu-west-1" ? (l === "es" ? "Unión Europea, Irlanda" : "European Union, Ireland") : E.hostingRegion;
  const region = v(regionName, l === "es" ? "región del servidor" : "server region");
  const es = l === "es";

  if (doc === "aviso-legal") return es ? {
    title: "Aviso legal",
    sections: [
      { h: "1. Titular del sitio web", p: [
        ["En cumplimiento del artículo 10 de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI), se informa de que este sitio web y el servicio ", E.brand, " son titularidad de:"],
        ["Denominación social: ", E.name, "."], ["NIF: ", E.cif, "."], ["Domicilio social: ", E.address, "."],
        ["Datos registrales: ", registry, "."], ["Email de contacto: ", email, "."],
      ] },
      { h: "2. Objeto", p: [[E.brand, " es un software como servicio (SaaS) dirigido exclusivamente a profesionales y empresas para gestionar operaciones inmobiliarias privadas: activos, mandatos, inversores, compatibilidad y seguimiento de operaciones."]] },
      { h: "3. Ausencia de asesoramiento", p: [[E.brand, " es una herramienta de gestión. No presta asesoramiento jurídico, fiscal, financiero ni de inversión, no actúa como intermediario en las operaciones de sus usuarios y no verifica la validez legal de los mandatos que estos registran."]] },
      { h: "4. Propiedad intelectual e industrial", p: [["Los contenidos, diseño, código, marca y logotipos de este sitio pertenecen a su titular o se usan con autorización. Queda prohibida su reproducción, distribución o transformación sin consentimiento expreso. Los datos que cada cliente introduce en el servicio son de su propiedad."]] },
      { h: "5. Responsabilidad", p: [["El titular procura que la información del sitio sea correcta y esté actualizada, pero no garantiza la ausencia de errores ni la disponibilidad ininterrumpida. Los datos de ejemplo mostrados en la web son ficticios e ilustrativos."]] },
      { h: "6. Legislación y jurisdicción", p: [["Este aviso se rige por la legislación española. Para cualquier controversia, las partes se someten a los juzgados y tribunales del domicilio del titular, salvo que la normativa aplicable disponga otro fuero."]] },
    ],
  } : {
    title: "Legal notice",
    sections: [
      { h: "1. Website owner", p: [
        ["Under article 10 of Spanish Law 34/2002 (LSSI), this website and the ", E.brand, " service are owned by:"],
        ["Company name: ", E.name, "."], ["Tax ID (NIF): ", E.cif, "."], ["Registered office: ", E.address, "."],
        ["Registry details: ", registry, "."], ["Contact email: ", email, "."],
      ] },
      { h: "2. Purpose", p: [[E.brand, " is software as a service (SaaS) intended exclusively for professionals and businesses to manage private real estate transactions: assets, mandates, investors, matching and deal tracking."]] },
      { h: "3. No advice", p: [[E.brand, " is a workflow tool. It does not provide legal, tax, financial or investment advice, does not act as an intermediary in its users' transactions and does not verify the legal validity of the mandates they record."]] },
      { h: "4. Intellectual property", p: [["The content, design, code, brand and logos of this site belong to their owner or are used with permission. Reproduction without express consent is prohibited. Data each customer enters into the service remains the customer's property."]] },
      { h: "5. Liability", p: [["The owner aims to keep information accurate and up to date but does not guarantee it is error-free or permanently available. Sample data shown on the site is fictional and illustrative."]] },
      { h: "6. Governing law", p: [["This notice is governed by Spanish law. Disputes are submitted to the courts of the owner's registered office unless applicable law provides otherwise."]] },
    ],
  };

  if (doc === "privacidad") return es ? {
    title: "Política de privacidad",
    intro: ["Esta política explica cómo ", E.name, " trata los datos personales en este sitio web y en el servicio ", E.brand, ", conforme al Reglamento (UE) 2016/679 (RGPD) y a la Ley Orgánica 3/2018 (LOPDGDD)."],
    sections: [
      { h: "1. Responsable del tratamiento", p: [[E.name, ", NIF ", E.cif, ", con domicilio en ", E.address, ". Contacto: ", email, "."]] },
      { h: "2. Qué datos tratamos y para qué", p: [
        ["a) Solicitudes de demo: nombre, email profesional, empresa y perfil. Finalidad: responder a la solicitud y, en su caso, organizar la demostración. Base jurídica: aplicación de medidas precontractuales a petición del interesado (art. 6.1.b RGPD). Conservación: hasta 12 meses desde el último contacto si no se inicia una relación comercial."],
        ["b) Usuarios de la plataforma: nombre, email, organización, rol y datos técnicos de acceso. Finalidad: prestar el servicio contratado, gestionar la cuenta y la seguridad. Base jurídica: ejecución del contrato (art. 6.1.b RGPD) e interés legítimo en la seguridad del servicio (art. 6.1.f). Conservación: mientras dure la relación y, después, durante los plazos legales de prescripción."],
        ["c) Facturación (cuando esté disponible el pago): datos de facturación del cliente. Base jurídica: obligación legal (art. 6.1.c RGPD). Conservación: 6 años (art. 30 del Código de Comercio) y los plazos fiscales aplicables. Los datos de tarjeta los trata directamente el proveedor de pagos; nosotros no los almacenamos."],
      ] },
      { h: "3. Datos que nuestros clientes introducen en Dealflow", p: [["Los datos de inversores, propietarios, vendedores u otras personas que cada cliente registra en la plataforma los trata ese cliente como responsable del tratamiento. ", E.name, " actúa como encargado del tratamiento (art. 28 RGPD) y solo los trata siguiendo sus instrucciones para prestar el servicio. Cada cliente es responsable de contar con una base jurídica válida y de informar a esas personas."]] },
      { h: "4. Destinatarios y proveedores", p: [
        ["No vendemos ni cedemos datos a terceros. Para prestar el servicio utilizamos proveedores que actúan como encargados del tratamiento con contrato conforme al art. 28 RGPD:"],
        ["Supabase (base de datos, autenticación y almacenamiento; región: ", region, "), Vercel (alojamiento web) y Resend (envío de emails). Cuando se activen, Stripe (pagos) y un proveedor de inteligencia artificial para la redacción de borradores."],
        ["Algunos de estos proveedores están establecidos en Estados Unidos. Las transferencias internacionales se amparan en el Marco de Privacidad de Datos UE-EE. UU. o en las cláusulas contractuales tipo aprobadas por la Comisión Europea, según el proveedor."],
      ] },
      { h: "5. Decisiones automatizadas", p: [["La puntuación de compatibilidad entre activos e inversores es una ayuda orientativa basada en criterios registrados por el propio cliente. No produce efectos jurídicos: cualquier contacto requiere la decisión de una persona."]] },
      { h: "6. Tus derechos", p: [
        ["Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad escribiendo a ", email, " e indicando el derecho que ejerces."],
        ["Si consideras que no hemos atendido correctamente tu solicitud, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es)."],
      ] },
      { h: "7. Seguridad", p: [["Aplicamos medidas técnicas y organizativas adecuadas: cifrado en tránsito, aislamiento de los datos de cada organización mediante seguridad a nivel de fila en la base de datos, control de acceso por roles, restricción de los datos confidenciales y registro de actividad."]] },
    ],
  } : {
    title: "Privacy policy",
    intro: ["This policy explains how ", E.name, " processes personal data on this website and in the ", E.brand, " service, under Regulation (EU) 2016/679 (GDPR) and Spanish Organic Law 3/2018."],
    sections: [
      { h: "1. Controller", p: [[E.name, ", tax ID ", E.cif, ", registered office at ", E.address, ". Contact: ", email, "."]] },
      { h: "2. What we process and why", p: [
        ["a) Demo requests: name, work email, company and role. Purpose: answering the request and arranging the demo. Legal basis: pre-contractual steps at the data subject's request (art. 6.1.b GDPR). Retention: up to 12 months from last contact if no business relationship starts."],
        ["b) Platform users: name, email, organization, role and technical access data. Purpose: providing the service, managing the account and security. Legal basis: performance of the contract (art. 6.1.b) and legitimate interest in security (art. 6.1.f). Retention: for the duration of the relationship and then for statutory limitation periods."],
        ["c) Billing (once payments are available): customer billing details. Legal basis: legal obligation (art. 6.1.c). Retention: 6 years (Spanish Commercial Code, art. 30) plus applicable tax periods. Card data is processed directly by the payment provider and never stored by us."],
      ] },
      { h: "3. Data our customers enter into Dealflow", p: [["Data about investors, owners, sellers or other people that each customer records in the platform is controlled by that customer. ", E.name, " acts as processor (art. 28 GDPR) and processes it only on the customer's instructions to provide the service. Each customer is responsible for having a valid legal basis and informing those people."]] },
      { h: "4. Recipients and providers", p: [
        ["We do not sell or share data with third parties. We use processors bound by art. 28 GDPR agreements:"],
        ["Supabase (database, authentication and storage; region: ", region, "), Vercel (web hosting) and Resend (email delivery). Once enabled, Stripe (payments) and an artificial-intelligence provider for drafting."],
        ["Some providers are based in the United States. International transfers rely on the EU-US Data Privacy Framework or the European Commission's standard contractual clauses, depending on the provider."],
      ] },
      { h: "5. Automated decisions", p: [["The asset-investor compatibility score is an indicative aid based on criteria recorded by the customer. It has no legal effect: any contact requires a person's decision."]] },
      { h: "6. Your rights", p: [
        ["You may exercise your rights of access, rectification, erasure, objection, restriction and portability by writing to ", email, "."],
        ["You may also lodge a complaint with the Spanish Data Protection Agency (www.aepd.es)."],
      ] },
      { h: "7. Security", p: [["We apply appropriate technical and organizational measures: encryption in transit, per-organization isolation through database row-level security, role-based access, restricted confidential data and activity logging."]] },
    ],
  };

  if (doc === "condiciones") return es ? {
    title: "Condiciones del servicio",
    intro: ["Estas condiciones regulan el uso de ", E.brand, ", prestado por ", E.name, " (NIF ", E.cif, "). Al crear una cuenta, la empresa cliente las acepta."],
    sections: [
      { h: "1. Servicio y destinatarios", p: [[E.brand, " es un software de gestión para operaciones inmobiliarias privadas. Se presta exclusivamente a profesionales y empresas; no está dirigido a consumidores."]] },
      { h: "2. Cuenta y usuarios", p: [["El cliente es responsable de la exactitud de sus datos, de la custodia de sus credenciales y de los usuarios que invita y los roles que les asigna."]] },
      { h: "3. Prueba, planes y precios", p: [["Las nuevas organizaciones disponen de un periodo de prueba de 14 días. Los planes y precios vigentes se publican en la web y no incluyen IVA. Mientras el pago en línea no esté activado, la contratación se formalizará por escrito con el cliente. Finalizada la prueba sin suscripción activa, la cuenta puede pasar a modo de solo lectura."]] },
      { h: "4. Obligaciones del cliente", p: [
        ["El cliente garantiza que tiene derecho a introducir la información que registra, incluidos los datos de terceros, y que cuenta con una base jurídica válida para tratarlos."],
        ["El registro de un mandato en la plataforma no acredita por sí mismo una autorización legal. El cliente es el único responsable de sus mandatos, acuerdos de confidencialidad (NDA), honorarios y del cumplimiento de la normativa aplicable a su actividad, incluida la de prevención del blanqueo de capitales cuando corresponda."],
      ] },
      { h: "5. Funciones de inteligencia artificial", p: [["Los textos generados con IA son borradores que el cliente debe revisar. La detección de datos identificativos reduce el riesgo pero no garantiza el anonimato. Ningún documento externo se comparte sin la aprobación de una persona autorizada del cliente."]] },
      { h: "6. Confidencialidad y datos", p: [["Los datos del cliente son de su propiedad. ", E.name, " los trata como encargado del tratamiento conforme al art. 28 RGPD, mantiene su confidencialidad y no los utiliza para fines propios. El cliente puede solicitar la exportación y la supresión de sus datos al finalizar la relación."]] },
      { h: "7. Disponibilidad y responsabilidad", p: [["Se procura una disponibilidad continuada, sin garantizarla. Salvo dolo o culpa grave, la responsabilidad total de ", E.name, " frente al cliente se limita al importe pagado por este en los 12 meses anteriores al hecho que la origine, y no incluye lucro cesante ni pérdida de operaciones."]] },
      { h: "8. Suspensión y baja", p: [["El cliente puede darse de baja en cualquier momento. El servicio puede suspenderse en caso de impago o uso contrario a la ley o a estas condiciones."]] },
      { h: "9. Cambios, ley y jurisdicción", p: [["Los cambios relevantes se comunicarán con antelación razonable. Estas condiciones se rigen por la ley española y las partes se someten a los juzgados y tribunales del domicilio del titular."]] },
    ],
  } : {
    title: "Terms of service",
    intro: ["These terms govern the use of ", E.brand, ", provided by ", E.name, " (tax ID ", E.cif, "). By creating an account the customer business accepts them."],
    sections: [
      { h: "1. Service and users", p: [[E.brand, " is workflow software for private real estate transactions, provided exclusively to professionals and businesses, not to consumers."]] },
      { h: "2. Account", p: [["The customer is responsible for the accuracy of its data, safekeeping of credentials and the users it invites and the roles it assigns."]] },
      { h: "3. Trial, plans and prices", p: [["New organizations get a 14-day trial. Current plans and prices are published on the website and exclude VAT. Until online payment is enabled, subscriptions are agreed in writing. After the trial without an active subscription the account may become read-only."]] },
      { h: "4. Customer obligations", p: [
        ["The customer warrants that it is entitled to enter the information it records, including third-party data, and has a valid legal basis to process it."],
        ["Recording a mandate is not by itself proof of legal authority. The customer is solely responsible for its mandates, NDAs, fees and compliance with the rules applicable to its activity, including anti-money-laundering rules where relevant."],
      ] },
      { h: "5. Artificial intelligence features", p: [["AI-generated texts are drafts the customer must review. Detection of identifying details reduces risk but does not guarantee anonymity. No external document is shared without approval by an authorized person."]] },
      { h: "6. Confidentiality and data", p: [["Customer data belongs to the customer. ", E.name, " processes it as processor under art. 28 GDPR, keeps it confidential and does not use it for its own purposes. The customer may request export and deletion at the end of the relationship."]] },
      { h: "7. Availability and liability", p: [["Continuous availability is aimed for but not guaranteed. Except for wilful misconduct or gross negligence, total liability is limited to the amounts paid by the customer in the 12 months preceding the event and excludes lost profits or lost deals."]] },
      { h: "8. Suspension and termination", p: [["The customer may cancel at any time. The service may be suspended for non-payment or unlawful use."]] },
      { h: "9. Changes and governing law", p: [["Material changes will be notified reasonably in advance. Spanish law applies and the courts of the owner's registered office have jurisdiction."]] },
    ],
  };

  return es ? {
    title: "Política de cookies",
    sections: [
      { h: "1. Qué cookies usamos", p: [
        ["Este sitio solo utiliza cookies técnicas, necesarias para que el servicio funcione. No utilizamos cookies de analítica, publicidad ni seguimiento de terceros."],
        ["• sb-…-auth-token (Supabase): mantiene la sesión iniciada en la aplicación. Duración: la de la sesión, renovada automáticamente."],
        ["• df_org (propia): recuerda la organización con la que trabajas. Duración: 12 meses."],
      ] },
      { h: "2. Consentimiento", p: [["Conforme al artículo 22.2 de la LSSI, las cookies estrictamente necesarias para prestar un servicio solicitado por el usuario no requieren consentimiento. Si en el futuro se incorporan cookies de otro tipo, se solicitará tu consentimiento previo mediante un aviso."]] },
      { h: "3. Cómo desactivarlas", p: [["Puedes eliminar o bloquear las cookies desde la configuración de tu navegador. Si bloqueas las cookies técnicas no podrás iniciar sesión en la aplicación."]] },
    ],
  } : {
    title: "Cookie policy",
    sections: [
      { h: "1. Cookies we use", p: [
        ["This site only uses technical cookies required for the service to work. We use no analytics, advertising or third-party tracking cookies."],
        ["• sb-…-auth-token (Supabase): keeps you signed in to the app. Duration: the session, renewed automatically."],
        ["• df_org (first party): remembers the organization you are working in. Duration: 12 months."],
      ] },
      { h: "2. Consent", p: [["Under article 22.2 of Spanish Law 34/2002 (LSSI), cookies strictly necessary for a service requested by the user do not require consent. If other cookies are added in future, prior consent will be requested."]] },
      { h: "3. How to disable them", p: [["You can delete or block cookies in your browser settings. Blocking technical cookies prevents signing in to the app."]] },
    ],
  };
}

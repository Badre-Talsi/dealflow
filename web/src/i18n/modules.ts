import type { Locale } from "./config";

/** Labels for the core modules: assets, mandates, investors, pipeline. */
const es = {
  common: {
    new: "Nuevo", save: "Guardar", cancel: "Cancelar", edit: "Editar", delete: "Eliminar", back: "Volver",
    search: "Buscar…", all: "Todos", none: "—", filter: "Filtrar", actions: "Acciones", required: "Obligatorio",
    deleteConfirm: "¿Eliminar definitivamente? Esta acción no se puede deshacer.",
    errors: {
      generic: "No se ha podido guardar. Revisa los datos e inténtalo de nuevo.",
      duplicate: "Ya existe un registro con esa referencia o email.",
      limit: "Has alcanzado el límite de tu plan.",
      readonly: "Tu suscripción no está activa: modo solo lectura.",
      forbidden: "Tu rol no permite esta acción.",
      phone: "Teléfono en formato internacional, p. ej. +34600000000.",
      dates: "La fecha de fin debe ser posterior a la de inicio.",
      tickets: "El ticket máximo debe ser mayor que el mínimo.",
    },
  },
  categories: {
    hotel: "Hotel", resort: "Resort", commercial: "Comercial", office: "Oficinas", residential_portfolio: "Cartera residencial",
    industrial: "Industrial / logístico", land: "Suelo", development: "Promoción", mixed_use: "Uso mixto", other: "Otro",
  } as Record<string, string>,
  assetStatus: { draft: "Borrador", active: "En comercialización", on_hold: "En pausa", under_offer: "Con oferta", sold: "Vendido", withdrawn: "Retirado" } as Record<string, string>,
  assets: {
    title: "Activos", sub: "Inventario de oportunidades de inversión de tu organización.",
    empty: "Aún no has registrado ningún activo.", emptyCta: "Registrar el primer activo",
    newTitle: "Nuevo activo", editTitle: "Editar activo",
    sections: { general: "Datos generales", location: "Ubicación", financial: "Datos económicos", confidential: "Información confidencial", notes: "Notas internas" },
    f: {
      reference: "Referencia interna", name: "Nombre del activo", category: "Categoría", property_type: "Tipología", status: "Estado",
      country: "País", region: "Región / provincia", city: "Ciudad", units: "Habitaciones / unidades", surface: "Superficie (m²)",
      currency: "Divisa", asking_price: "Precio solicitado", yield: "Rentabilidad (%)", occupancy: "Ocupación (%)",
      exact_address: "Dirección exacta", owner_name: "Propietario", seller_name: "Vendedor / contacto", internal_notes: "Notas internas",
    },
    confidentialHint: "Solo visible para administradores y personas asignadas al activo. Nunca se incluye en teasers.",
    confidentialHidden: "Información restringida: solo administradores y personas asignadas pueden verla.",
    cols: { ref: "Ref.", asset: "Activo", location: "Ubicación", price: "Precio", status: "Estado" },
    mandates: "Mandatos", noMandates: "Sin mandato registrado.", addMandate: "Registrar mandato",
    deals: "Operaciones", createDeal: "Abrir operación en el pipeline",
    matches: "Inversores compatibles", noMatches: "Ningún inversor registrado encaja todavía con este activo.",
    matchesHint: "Según los criterios registrados en tu CRM. Ninguno ha mostrado interés por este activo salvo que así conste.",
  },
  mandateType: { sell_side: "Venta", buy_side: "Compra", advisory: "Asesoramiento", introduction: "Presentación", other: "Otro" } as Record<string, string>,
  exclusivity: { exclusive: "Exclusiva", non_exclusive: "No exclusiva", co_exclusive: "Coexclusiva", unknown: "Sin confirmar" } as Record<string, string>,
  signature: { not_signed: "Sin firmar", pending: "Pendiente de firma", signed: "Firmado", expired: "Vencido", cancelled: "Cancelado" } as Record<string, string>,
  verification: {
    unverified: "No verificado", document_attached: "Documento adjunto", reviewed_internally: "Revisado internamente", legal_review_confirmed: "Revisión legal declarada",
  } as Record<string, string>,
  alerts: { expired: "Vencido", expiring_30d: "Vence en < 30 días", expiring_60d: "Vence en < 60 días", no_end_date: "Sin fecha de fin", ok: "Vigente" } as Record<string, string>,
  mandates: {
    title: "Mandatos", sub: "Autorizaciones registradas para comercializar activos.",
    disclaimer: "Un mandato registrado no acredita por sí mismo una autorización legal. Verifica siempre el documento firmado.",
    empty: "No hay mandatos registrados.", newTitle: "Registrar mandato", noAssets: "Registra primero un activo.",
    f: {
      asset: "Activo", reference: "Referencia del mandato", client: "Cliente / mandante", intermediary: "Intermediario autorizado",
      type: "Tipo de mandato", exclusivity: "Exclusividad", start: "Inicio", end: "Vencimiento", commission: "Honorarios (%)",
      signature: "Estado de firma", scope: "Alcance y territorio", verification: "Verificación",
    },
    cols: { ref: "Ref.", asset: "Activo", client: "Mandante", type: "Tipo", end: "Vencimiento", alert: "Situación", verification: "Verificación" },
    markReviewed: "Marcar como revisado",
  },
  investorType: {
    family_office: "Family office", private_equity: "Private equity", fund: "Fondo / gestora", reit: "SOCIMI / REIT", hotel_operator: "Operador hotelero",
    hnwi: "Inversor particular (HNWI)", developer: "Promotor", corporate: "Corporativo", other: "Otro",
  } as Record<string, string>,
  relationship: { prospect: "Prospecto", contacted: "Contactado", engaged: "En conversación", active: "Activo", dormant: "Inactivo", do_not_contact: "No contactar" } as Record<string, string>,
  strategies: { core: "Core", core_plus: "Core+", value_add: "Value-add", opportunistic: "Oportunista", development: "Desarrollo" } as Record<string, string>,
  criteriaSource: { stated_by_investor: "Declarado por el inversor", inferred_by_user: "Inferido por nosotros", imported: "Importado", public_source: "Fuente pública" } as Record<string, string>,
  investors: {
    title: "Inversores", sub: "Tu red de compradores y sus criterios de inversión.",
    empty: "Aún no has registrado inversores.", newTitle: "Nuevo inversor", editTitle: "Editar inversor",
    f: {
      name: "Nombre", company: "Entidad", type: "Tipo de inversor", country: "País", email: "Email profesional", phone: "Teléfono",
      website: "Web", contact: "Persona de contacto", relationship: "Relación", source: "Origen del contacto", followup: "Próximo seguimiento", notes: "Notas internas",
    },
    cols: { investor: "Inversor", type: "Tipo", country: "País", relationship: "Relación", followup: "Seguimiento" },
    criteria: "Criterios de inversión", noCriteria: "Sin criterios registrados. Sin criterios no aparecerá en el matching.",
    addCriteria: "Añadir criterio",
    c: { categories: "Tipos de activo", countries: "Países", min: "Ticket mínimo (€)", max: "Ticket máximo (€)", strategies: "Estrategias", source: "Origen del criterio", evidence: "Evidencia", evidenceHint: "P. ej. «Email del 2 nov. 2026» o «Reunión en SIMA»." },
    gdpr: "Base jurídica: interés legítimo (contacto profesional B2B). Respeta siempre su derecho de oposición.",
  },
  pipeline: {
    title: "Pipeline", sub: "Operaciones en curso por fase.", empty: "Sin operaciones.", newDeal: "Nueva operación",
    f: { title: "Nombre de la operación", asset: "Activo", value: "Valor estimado (€)", commission: "Honorarios (%)", close: "Cierre previsto" },
    move: "Mover", total: "Valor en pipeline", fees: "Honorarios previstos",
  },
  dashboard: {
    kpis: { assets: "Activos en comercialización", mandates: "Mandatos vigentes", expiring: "Mandatos por vencer", investors: "Inversores", deals: "Operaciones abiertas", pipeline: "Valor en pipeline" },
    alertsTitle: "Mandatos que requieren atención", noAlerts: "Ningún mandato vence en los próximos 60 días.",
    vaultEyebrow: "Espacio confidencial",
    demo: { title: "Datos de demostración", body: "Carga activos, mandatos, inversores y operaciones ficticios para enseñar Dealflow a un cliente. Todo queda marcado como DEMO y se borra con un clic.", load: "Cargar datos de demostración", clear: "Borrar datos de demostración", loaded: "Datos de demostración cargados.", cleared: "Datos de demostración borrados.", exists: "Los datos de demostración ya están cargados.", forbidden: "Solo un administrador puede hacerlo.", generic: "No se ha podido completar. Inténtalo de nuevo.", confirm: "¿Borrar todos los datos marcados como DEMO?" },
    pipelineTitle: "Pipeline por fase", pipelineEmpty: "Aún no hay operaciones abiertas.", pipelineCta: "Ver pipeline",
    securityTitle: "Estado de seguridad",
    security: { members: "Personas con acceso", isolation: "Aislamiento por organización", isolationOn: "Activo", region: "Región de los datos", regionValue: "UE · Irlanda", transport: "Conexión", transportValue: "Cifrada (HTTPS)" },
  },
};

export type ModuleDictionary = typeof es;

const en: ModuleDictionary = {
  common: {
    new: "New", save: "Save", cancel: "Cancel", edit: "Edit", delete: "Delete", back: "Back",
    search: "Search…", all: "All", none: "—", filter: "Filter", actions: "Actions", required: "Required",
    deleteConfirm: "Delete permanently? This cannot be undone.",
    errors: {
      generic: "Could not save. Check the data and try again.",
      duplicate: "A record with that reference or email already exists.",
      limit: "Your plan limit has been reached.",
      readonly: "Your subscription is inactive: read-only mode.",
      forbidden: "Your role does not allow this action.",
      phone: "Use international format, e.g. +34600000000.",
      dates: "End date must be after start date.",
      tickets: "Maximum ticket must be greater than minimum.",
    },
  },
  categories: {
    hotel: "Hotel", resort: "Resort", commercial: "Retail / commercial", office: "Office", residential_portfolio: "Residential portfolio",
    industrial: "Industrial / logistics", land: "Land", development: "Development", mixed_use: "Mixed use", other: "Other",
  },
  assetStatus: { draft: "Draft", active: "On the market", on_hold: "On hold", under_offer: "Under offer", sold: "Sold", withdrawn: "Withdrawn" },
  assets: {
    title: "Assets", sub: "Your organization's investment opportunity inventory.",
    empty: "No assets registered yet.", emptyCta: "Register your first asset",
    newTitle: "New asset", editTitle: "Edit asset",
    sections: { general: "General", location: "Location", financial: "Financials", confidential: "Confidential information", notes: "Internal notes" },
    f: {
      reference: "Internal reference", name: "Asset name", category: "Category", property_type: "Property type", status: "Status",
      country: "Country", region: "Region", city: "City", units: "Keys / units", surface: "Area (sqm)",
      currency: "Currency", asking_price: "Asking price", yield: "Yield (%)", occupancy: "Occupancy (%)",
      exact_address: "Exact address", owner_name: "Owner", seller_name: "Seller / contact", internal_notes: "Internal notes",
    },
    confidentialHint: "Visible only to admins and people assigned to the asset. Never included in teasers.",
    confidentialHidden: "Restricted: only admins and assigned people can see this.",
    cols: { ref: "Ref.", asset: "Asset", location: "Location", price: "Price", status: "Status" },
    mandates: "Mandates", noMandates: "No mandate registered.", addMandate: "Register mandate",
    deals: "Deals", createDeal: "Open a deal in the pipeline",
    matches: "Compatible investors", noMatches: "No registered investor matches this asset yet.",
    matchesHint: "Based on criteria recorded in your CRM. No investor has shown interest in this asset unless recorded.",
  },
  mandateType: { sell_side: "Sell-side", buy_side: "Buy-side", advisory: "Advisory", introduction: "Introduction", other: "Other" },
  exclusivity: { exclusive: "Exclusive", non_exclusive: "Non-exclusive", co_exclusive: "Co-exclusive", unknown: "Unconfirmed" },
  signature: { not_signed: "Not signed", pending: "Pending signature", signed: "Signed", expired: "Expired", cancelled: "Cancelled" },
  verification: { unverified: "Unverified", document_attached: "Document attached", reviewed_internally: "Reviewed internally", legal_review_confirmed: "Legal review declared" },
  alerts: { expired: "Expired", expiring_30d: "Expires < 30 days", expiring_60d: "Expires < 60 days", no_end_date: "No end date", ok: "Current" },
  mandates: {
    title: "Mandates", sub: "Registered authorizations to market assets.",
    disclaimer: "A registered mandate is not by itself proof of legal authority. Always verify the signed document.",
    empty: "No mandates registered.", newTitle: "Register mandate", noAssets: "Register an asset first.",
    f: {
      asset: "Asset", reference: "Mandate reference", client: "Client / principal", intermediary: "Authorized intermediary",
      type: "Mandate type", exclusivity: "Exclusivity", start: "Start", end: "Expiry", commission: "Fee (%)",
      signature: "Signature status", scope: "Scope and territory", verification: "Verification",
    },
    cols: { ref: "Ref.", asset: "Asset", client: "Principal", type: "Type", end: "Expiry", alert: "Status", verification: "Verification" },
    markReviewed: "Mark as reviewed",
  },
  investorType: {
    family_office: "Family office", private_equity: "Private equity", fund: "Fund / manager", reit: "REIT", hotel_operator: "Hotel operator",
    hnwi: "Private investor (HNWI)", developer: "Developer", corporate: "Corporate", other: "Other",
  },
  relationship: { prospect: "Prospect", contacted: "Contacted", engaged: "In discussion", active: "Active", dormant: "Dormant", do_not_contact: "Do not contact" },
  strategies: { core: "Core", core_plus: "Core+", value_add: "Value-add", opportunistic: "Opportunistic", development: "Development" },
  criteriaSource: { stated_by_investor: "Stated by investor", inferred_by_user: "Inferred by us", imported: "Imported", public_source: "Public source" },
  investors: {
    title: "Investors", sub: "Your buyer network and their investment criteria.",
    empty: "No investors registered yet.", newTitle: "New investor", editTitle: "Edit investor",
    f: {
      name: "Name", company: "Entity", type: "Investor type", country: "Country", email: "Work email", phone: "Phone",
      website: "Website", contact: "Contact person", relationship: "Relationship", source: "Source", followup: "Next follow-up", notes: "Internal notes",
    },
    cols: { investor: "Investor", type: "Type", country: "Country", relationship: "Relationship", followup: "Follow-up" },
    criteria: "Investment criteria", noCriteria: "No criteria recorded. Without criteria this investor will not appear in matching.",
    addCriteria: "Add criteria",
    c: { categories: "Asset types", countries: "Countries", min: "Minimum ticket (€)", max: "Maximum ticket (€)", strategies: "Strategies", source: "Source of criteria", evidence: "Evidence", evidenceHint: "E.g. “Email of 2 Nov 2026” or “Meeting at MIPIM”." },
    gdpr: "Legal basis: legitimate interest (B2B professional contact). Always respect their right to object.",
  },
  pipeline: {
    title: "Pipeline", sub: "Deals in progress by stage.", empty: "No deals.", newDeal: "New deal",
    f: { title: "Deal name", asset: "Asset", value: "Estimated value (€)", commission: "Fee (%)", close: "Expected close" },
    move: "Move", total: "Pipeline value", fees: "Expected fees",
  },
  dashboard: {
    kpis: { assets: "Assets on the market", mandates: "Current mandates", expiring: "Mandates expiring", investors: "Investors", deals: "Open deals", pipeline: "Pipeline value" },
    alertsTitle: "Mandates needing attention", noAlerts: "No mandate expires in the next 60 days.",
    vaultEyebrow: "Confidential workspace",
    demo: { title: "Demo data", body: "Load fictional assets, mandates, investors and deals to show Dealflow to a client. Everything is marked DEMO and is removed with one click.", load: "Load demo data", clear: "Remove demo data", loaded: "Demo data loaded.", cleared: "Demo data removed.", exists: "Demo data is already loaded.", forbidden: "Only an administrator can do this.", generic: "Could not complete. Please try again.", confirm: "Remove all records marked DEMO?" },
    pipelineTitle: "Pipeline by stage", pipelineEmpty: "No open deals yet.", pipelineCta: "Open pipeline",
    securityTitle: "Security status",
    security: { members: "People with access", isolation: "Per-organisation isolation", isolationOn: "Active", region: "Data region", regionValue: "EU · Ireland", transport: "Connection", transportValue: "Encrypted (HTTPS)" },
  },
};

const dicts: Record<Locale, ModuleDictionary> = { es, en };
export const getModuleDictionary = (l: Locale) => dicts[l];

export const COUNTRY_OPTIONS: [string, string][] = [
  ["ES", "España"], ["PT", "Portugal"], ["FR", "France"], ["IT", "Italia"], ["GB", "United Kingdom"], ["DE", "Deutschland"],
  ["AD", "Andorra"], ["MA", "Maroc"], ["AE", "UAE"], ["US", "United States"],
];

import type { AssetId } from "@/lib/sample-portfolio";
import type { ReasonKey } from "@/lib/matching";
import type { Locale } from "./config";

/**
 * Copy for the home page. Everything the application does not do yet carries its state next to it.
 * People, companies and buildings are fictional, and the page says so.
 */
export type ServiceState = "live" | "soon" | "blind";
type Service = { name: string; body: string; open: string; state: ServiceState };

const es = {
  meta: {
    title: "Lacrion: papeles, deuda y venta privada de tus inmuebles",
    description: "Para familias propietarias, family offices, grupos hoteleros y brokers. Ordena los papeles de cada inmueble, decide quién ve cada dato y prepara una venta sin desvelar quién vende.",
  },
  openDemo: "Abrir la demo", meet: "Pedir una reunión", live: "Funciona hoy", soon: "En preparación", fictional: "Familia e inmuebles ficticios",
  flight: {
    hint: "Baja para recorrer la cartera", route: "Recorrido de la cartera", stops: ["Cartera", "Papeles", "Fechas", "Valor", "Venta", "Futuro"],
    map: "Mapa de España y Portugal con los inmuebles", hiddenName: "Hotel en Illes Balears",
  },
  assets: {
    H01: { name: "Hotel Ejemplo Costa del Sol", place: "Málaga" }, R02: { name: "Resort Ejemplo Algarve", place: "Faro" }, O03: { name: "Oficinas Ejemplo Castellana", place: "Madrid" },
    L04: { name: "Nave Ejemplo Zaragoza", place: "Zaragoza" }, H05: { name: "Hotel Ejemplo Ibiza", place: "Ibiza" }, V06: { name: "Residencial Ejemplo Valencia", place: "València" },
  } as Record<AssetId, { name: string; place: string }>,
  scenes: {
    all: { h: "Todo lo que tu familia ha levantado", p: "Papeles, deuda y valor de cada inmueble, bajo tu control." },
    papers: {
      h: "El hotel con el que empezó todo", p: "Décadas de papeles entre carpetas, correos y cajones. Lacrion los reúne y te dice cuáles faltan.",
      card: "Hotel Ejemplo Costa del Sol: 5 de 8 papeles listos", rows: [["Licencia de actividad", "Falta", true], ["Seguro", "Vence en 22 días", true], ["Planos", "No coinciden con Catastro", true], ["Los otros 5", "Revisados", false]] as [string, string, boolean][],
      note: "La revisión de los ocho papeles está en preparación.",
    },
    dates: {
      h: "La fecha que nadie apuntó", p: "Un seguro, un préstamo, un contrato. Te avisamos antes de que venza, no después.",
      card: "Lo próximo en toda la cartera", rows: [["Seguro", "Hotel Ejemplo Costa del Sol", "22 días", true], ["Revisión de la renta", "Oficinas Ejemplo Castellana", "2 meses", false], ["Vence la deuda", "Hotel Ejemplo Costa del Sol", "9 meses", false], ["El inquilino puede salir", "Nave Ejemplo Zaragoza", "10 meses", false]] as [string, string, string, boolean][],
      note: "Hoy avisa de los mandatos de venta. Las demás fechas están en preparación.",
    },
    value: {
      h: "La decisión que lleváis años aplazando", p: "Mantener, mejorar, refinanciar o vender. Con números que puedes comprobar.",
      card: (a: string, b: string) => `Nave Ejemplo Zaragoza: entre ${a} y ${b}`, paths: { keep: "Mantener", improve: "Mejorar", refinance: "Refinanciar", sell: "Vender" },
      note: "En preparación. Lo que tendríais en cinco años si todo va normal: vender es dinero seguro hoy y el resto depende de los supuestos.",
    },
    sale: {
      h: "Vender sin que se entere nadie", p: "El hotel de la isla sigue ahí. Pero desde fuera solo se ve esto.",
      card: "Lo que ve el mercado", rows: [["Qué es", "Hotel en Illes Balears"], ["Tamaño", "150 – 200 habitaciones"], ["Nombre", ""], ["Dirección", ""], ["Propietario", ""]] as [string, string][],
    },
    future: { h: "Y un día, entregarlo en orden", p: (n: number, s: number, v: string) => `${n} inmuebles, ${s} sociedades y ${v} de valor orientativo. Quien venga detrás sabrá qué hay, qué se debe y dónde está cada papel.`, on: "Seguir leyendo" },
  },
  hidden: "Dato oculto",
  badYear: {
    h: "¿Aguantaría un mal año?", p: "Mueve una barra. Verás qué le pasa a toda la cartera, no solo a un edificio.",
    sliders: { rent: "Los hoteles ingresan menos", rate: "Suben los intereses", yields: "El mercado pide más rentabilidad" }, points: "puntos",
    rows: { value: "Valor de la cartera", ltv: "Deuda sobre el valor", left: "Queda al año tras intereses" }, today: "Hoy",
    verdict: { and: "y", one: "no cubriría sus intereses.", many: "no cubrirían sus intereses.", pass: "Todos cubren sus intereses. El más justo es {name}: gana {times} veces lo que paga de intereses." },
    note: "Cartera ficticia y cálculo orientativo. Supone que los gastos del hotel bajan la mitad que sus ingresos y que toda la deuda cambia de interés. En la aplicación, esta pantalla está en preparación.",
  },
  papers: {
    h: "Trae los papeles como estén", p: "Escaneados, fotos de móvil o PDF con nombres sin sentido. Nada se guarda hasta que una persona lo confirma.",
    note: "Hoy guardas cada PDF con su autor, su fecha y una huella digital que delata cualquier cambio. El reparto automático en los ocho papeles está en preparación.",
    cta: "Probar con seis papeles", figure: "Bandeja con los ocho papeles de un inmueble. Usa las flechas para recorrerlos.", rest: "Ocho papeles por inmueble", restBody: "Recórrelos con el ratón o con el dedo.",
    list: [["Escritura de propiedad", "Revisado", false], ["Nota simple", "Revisado", false], ["Licencia de actividad", "Falta. No está en la carpeta recibida", true], ["Certificado energético", "Revisado", false], ["Contratos", "Revisado", false], ["Seguro", "Vence en 22 días", true], ["Recibo del IBI", "Revisado", false], ["Planos", "No coinciden. Planos: 8.400 m². Catastro: 8.150 m²", true]] as [string, string, boolean][],
  },
  who: {
    h: "Cada persona ve solo lo que le toca", p: "Pulsa quién mira. El expediente es el mismo; lo que se ve, no.", label: "Quién mira el expediente",
    fields: ["Dirección", "Propietario", "Valor", "Deuda", "Papeles"],
    /** `null` is a hidden value. "value", "debt" and "range" are filled in with the sums of the page. */
    roles: [
      { name: "Tú", title: "Hotel Ejemplo Costa del Sol", body: "Lo ves todo: es tuyo.", rows: ["Calle Ficticia 10, Málaga", "Costa Ficticia, S.L.", "value", "debt", "5 de 8 listos"] },
      { name: "Tu gestor", title: "Hotel Ejemplo Costa del Sol", body: "Ve lo que necesita para trabajar, solo en los inmuebles que le asignas.", rows: ["Calle Ficticia 10, Málaga", "Costa Ficticia, S.L.", null, null, "5 de 8 listos"] },
      { name: "Tu broker", title: "Hotel Ejemplo Costa del Sol", body: "Prepara la venta sin ver a nombre de quién está ni cuánto se debe.", rows: ["Calle Ficticia 10, Málaga", null, "range", null, "5 de 8 listos"] },
      { name: "Un comprador", title: "Hotel en Andalucía", body: "Antes de firmar la confidencialidad, solo ve tramos.", rows: [null, null, "30 – 40 M€", null, null] },
    ] as { name: string; title: string; body: string; rows: (string | null)[] }[],
    range: (a: string, b: string) => `${a} a ${b}`,
    note: "Los permisos por persona de tu equipo funcionan hoy. El acceso para brokers y compradores está en preparación.",
  },
  sale: {
    h: "Primero, en silencio", p: "Tu broker aporta los compradores que conoce. Lacrion los compara con el inmueble y explica cada punto. Nadie recibe nada hasta que tú lo autorizas.",
    of100: "de 100", fits: "Encaja", fails: "No encaja", cta: "Preparar una venta", buyer: "Family office ejemplo, Madrid",
    reasons: {
      category: "Busca hoteles y resorts.", country: "Invierte en España y Portugal.", region: "Prefiere Andalucía o Illes Balears, y está en Andalucía.",
      strategy: "Quiere algo con margen de mejora, y este hotel lo tiene.", ticket: "Invierte entre 20 y 60 M€, y se piden 38 M€.", yield: "Pide al menos un 5,5 % de rentabilidad, y da un 6,1 %.",
    } as Partial<Record<ReasonKey, string>>,
    note: "Datos ficticios, puntuados con las mismas reglas que la aplicación.",
    sheet: {
      code: "Ficha confidencial 7C41E9B2", title: "Hotel en Andalucía, España",
      facts: [["Precio orientativo", "30 – 40 M€"], ["Rentabilidad", "6 – 7 %"], ["Habitaciones", "100 – 150"], ["Superficie", "7.500 – 10.000\u00a0m²"]] as [string, string][],
      body: "Hotel vacacional de cuatro estrellas a pie de playa, abierto todo el año y con gestión propia. Se vende el inmueble con el negocio en marcha.",
      pointsTitle: "Puntos destacados", points: ["Terraza y piscina renovadas en los últimos años", "Margen de mejora en restauración y eventos", "Venta libre de contrato de gestión"],
      contactTitle: "Contacto", contact: "Laura Ejemplo. Indica el código 7C41E9B2.",
      scope: "Información orientativa facilitada por la parte vendedora y sin verificar. Las cifras se dan por tramos. No es una oferta, una tasación ni asesoramiento.",
    },
  },
  services: {
    h: "Todo lo que hace Lacrion", p: "Pulsa cualquiera para verlo en la demo. Lo que está en preparación, lo decimos.",
    groups: [
      { name: "Conocer lo que tienes", items: [
        { name: "Mi cartera", body: "Valor, deuda y resultado de cada inmueble, y la suma.", open: "cartera", state: "soon" }, { name: "Mapa en relieve", body: "Todos tus inmuebles sobre el terreno real.", open: "mapa", state: "soon" },
        { name: "Sociedades", body: "Qué empresa es dueña de qué, y en qué parte.", open: "sociedades", state: "soon" }, { name: "Documentos", body: "Archivos con autor, fecha y huella digital.", open: "documentos", state: "live" },
        { name: "Pasaporte", body: "Los ocho papeles que te pedirán, revisados.", open: "inmueble/H01/pasaporte", state: "soon" } ] },
      { name: "Decidir a tiempo", items: [
        { name: "Hoy", body: "Los mandatos que vencen y lo que falta, cada mañana.", open: "hoy", state: "live" }, { name: "Plan de valor", body: "Un rango de valor y cuatro caminos comparados.", open: "inmueble/H01/valor", state: "soon" },
        { name: "¿Y si…?", body: "Qué pasa si bajan los ingresos o suben los intereses.", open: "cartera", state: "soon" }, { name: "Encargos", body: "Quién tiene el mandato de venta y hasta cuándo.", open: "operaciones", state: "live" } ] },
      { name: "Vender en privado", items: [
        { name: "Ficha ciega", body: "Avisa si el texto delata el inmueble.", open: "fichas", state: "blind" }, { name: "Compradores", body: "Quién encaja, con el motivo de cada punto.", open: "compradores", state: "live" },
        { name: "Operaciones", body: "En qué punto está cada venta.", open: "operaciones", state: "live" }, { name: "Quién ve qué", body: "Permisos por persona y por inmueble.", open: "accesos", state: "live" },
        { name: "Registro", body: "Quién cambió qué, y cuándo.", open: "registro", state: "live" } ] },
    ] as { name: string; items: Service[] }[],
  },
  app: {
    h: "La aplicación, tal como funciona hoy", p: "Pantallas reales con datos de demostración. Puedes cargar los mismos datos en tu cuenta de prueba.",
    screens: [
      { id: "panel", name: "Hoy", body: "Lo que vence, lo que falta y el valor en curso.", alt: "Pantalla Hoy de Lacrion con los mandatos que vencen y las operaciones por fase" },
      { id: "cruce", name: "Compradores", body: "Quién encaja con cada inmueble y por qué.", alt: "Cruce de inversores con la puntuación y los motivos de cada encaje" },
      { id: "operaciones", name: "Operaciones", body: "Cada venta en su fase, con honorarios previstos.", alt: "Tablero de operaciones por fase" },
      { id: "activo", name: "Ficha del inmueble", body: "Datos comerciales y capa confidencial aparte.", alt: "Ficha de un activo con su capa confidencial" },
    ],
  },
  trust: {
    h: "Nos confías el trabajo de una vida", p: "Por eso te contamos también lo que todavía no tenemos.", figure: "Puerta de cámara acorazada con su rueda.",
    rows: [
      ["¿Dónde están los datos?", "Base de datos y documentos en Irlanda, dentro de la Unión Europea."],
      ["¿Quién ve quién es el dueño?", "Los administradores y las personas asignadas al inmueble. El resto del equipo trabaja sin ese dato."],
      ["¿Y si alguien cambia un documento?", "Cada archivo guarda su autor, su fecha y una huella digital. Si cambia, se nota."],
      ["¿Qué queda registrado?", "Cada alta, cambio y baja, con autor y hora. Todavía no anota quién lee o descarga."],
      ["¿Cobráis comisión si vendo?", "No. Lacrion cobra una suscripción. No intermedia, no compra inmuebles y no contacta con tus compradores."],
      ["¿Tenéis ISO 27001 o SOC 2?", "Todavía no. La página de seguridad dice qué funciona, qué está en desarrollo y qué falta."],
    ] as [string, string][],
    cta: "Leer la página de seguridad",
  },
  start: {
    h: "Empieza con un solo inmueble",
    steps: [["Eliges uno", "El que tenga más papeles pendientes o una decisión cerca."], ["Lo ordenamos contigo", "Nos das lo que tengas, como esté. Te decimos qué falta y a quién pedirlo."], ["Decides si sigues", "Las condiciones se acuerdan antes de empezar. No cobramos comisión si vendes."]] as [string, string][],
    plans: [["Familias y grupos", "Propietarios, family offices, fondos"], ["Starter", "Broker independiente"], ["Professional", "Equipo de intermediación"], ["Agency", "Boutique consolidada"]] as [string, string][],
    price: ["Al mes", "A medida", "79 €", "199 €", "449 €"],
    rows: [["Usuarios", "Los que necesites", "1", "3", "10"], ["Inmuebles", "Toda la cartera", "15", "75", "300"], ["Compradores registrados", "Según tu cartera", "300", "2.000", "10.000"]],
    note: "Precios de acceso anticipado, sin IVA. Con pago anual, dos meses gratis. 14 días de prueba en los planes para brokers.",
  },
  meeting: {
    h: "Piensa en un inmueble. Te enseñamos cómo quedaría.", p: "Treinta minutos, en español o en inglés. No hace falta que nos digas cuál es.",
    origin: "El nombre viene del lacre. Un sello decía dos cosas: quién respondía de una carta y que nadie la había abierto antes de tiempo. Hacemos ese mismo trabajo con tus inmuebles.",
  },
};
export type HomeCopy = typeof es;

const en: HomeCopy = {
  meta: {
    title: "Lacrion: papers, debt and private sale of your properties",
    description: "For property-owning families, family offices, hotel groups and brokers. Put each property's papers in order, decide who sees what, and prepare a sale without revealing who is selling.",
  },
  openDemo: "Open the demo (in Spanish)", meet: "Book a meeting", live: "Works today", soon: "Being prepared", fictional: "Fictional family and properties",
  flight: {
    hint: "Scroll to visit the portfolio", route: "Tour of the portfolio", stops: ["Portfolio", "Papers", "Dates", "Value", "Sale", "Future"],
    map: "Map of Spain and Portugal with the properties", hiddenName: "Hotel in the Balearic Islands",
  },
  assets: {
    H01: { name: "Sample Hotel Costa del Sol", place: "Málaga" }, R02: { name: "Sample Resort Algarve", place: "Faro" }, O03: { name: "Sample Offices Castellana", place: "Madrid" },
    L04: { name: "Sample Warehouse Zaragoza", place: "Zaragoza" }, H05: { name: "Sample Hotel Ibiza", place: "Ibiza" }, V06: { name: "Sample Homes Valencia", place: "Valencia" },
  },
  scenes: {
    all: { h: "Everything your family has built", p: "The papers, debt and value of every property, under your control." },
    papers: {
      h: "The hotel where it all began", p: "Decades of papers in folders, emails and drawers. Lacrion brings them together and tells you which ones are missing.",
      card: "Sample Hotel Costa del Sol: 5 of 8 papers ready", rows: [["Operating licence", "Missing", true], ["Insurance", "Expires in 22 days", true], ["Plans", "Do not match the cadastre", true], ["The other 5", "Reviewed", false]],
      note: "The review of the eight papers is being prepared.",
    },
    dates: {
      h: "The date nobody wrote down", p: "An insurance policy, a loan, a lease. We warn you before it expires, not after.",
      card: "What comes next across the portfolio", rows: [["Insurance", "Sample Hotel Costa del Sol", "22 days", true], ["Rent review", "Sample Offices Castellana", "2 months", false], ["Loan matures", "Sample Hotel Costa del Sol", "9 months", false], ["The tenant can leave", "Sample Warehouse Zaragoza", "10 months", false]],
      note: "Today it warns about sale mandates. The other dates are being prepared.",
    },
    value: {
      h: "The decision you keep putting off", p: "Keep, improve, refinance or sell. With numbers you can check.",
      card: (a, b) => `Sample Warehouse Zaragoza: between ${a} and ${b}`, paths: { keep: "Keep", improve: "Improve", refinance: "Refinance", sell: "Sell" },
      note: "Being prepared. What you would have in five years if things go as assumed: selling is certain money today, the rest depends on the assumptions.",
    },
    sale: {
      h: "Sell without anyone finding out", p: "The hotel on the island is still there. But from outside, this is all there is to see.",
      card: "What the market sees", rows: [["What it is", "Hotel in the Balearic Islands"], ["Size", "150 – 200 rooms"], ["Name", ""], ["Address", ""], ["Owner", ""]],
    },
    future: { h: "And one day, hand it over in order", p: (n, s, v) => `${n} properties, ${s} companies and ${v} of indicative value. Whoever comes next will know what there is, what is owed and where every paper is.`, on: "Keep reading" },
  },
  hidden: "Hidden",
  badYear: {
    h: "Would it survive a bad year?", p: "Move a slider. You will see what happens to the whole portfolio, not just one building.",
    sliders: { rent: "Hotels earn less", rate: "Interest rates go up", yields: "The market asks for a higher yield" }, points: "points",
    rows: { value: "Portfolio value", ltv: "Debt over value", left: "Left each year after interest" }, today: "Today",
    verdict: { and: "and", one: "would not cover its interest.", many: "would not cover their interest.", pass: "All of them cover their interest. The tightest is {name}: it earns {times} times what it pays in interest." },
    note: "Fictional portfolio and indicative sums. It assumes that hotel costs fall half as much as income and that all the debt is repriced. In the application, this screen is being prepared.",
  },
  papers: {
    h: "Bring the papers as they are", p: "Scans, phone photos or PDFs with meaningless names. Nothing is saved until a person confirms it.",
    note: "Today you store each PDF with its author, its date and a digital fingerprint that gives away any change. Sorting them into the eight papers automatically is being prepared.",
    cta: "Try it with six papers", figure: "Tray with the eight papers of a property. Use the arrow keys to go through them.", rest: "Eight papers per property", restBody: "Go through them with the mouse or your finger.",
    list: [["Title deed", "Reviewed", false], ["Registry extract", "Reviewed", false], ["Operating licence", "Missing. Not in the folder received", true], ["Energy certificate", "Reviewed", false], ["Contracts", "Reviewed", false], ["Insurance", "Expires in 22 days", true], ["Property tax receipt", "Reviewed", false], ["Plans", "Mismatch. Plans: 8,400 m². Cadastre: 8,150 m²", true]],
  },
  who: {
    h: "Each person sees only their part", p: "Choose who is looking. The file is the same; what they see is not.", label: "Who is looking at the file",
    fields: ["Address", "Owner", "Value", "Debt", "Papers"],
    roles: [
      { name: "You", title: "Sample Hotel Costa del Sol", body: "You see everything: it is yours.", rows: ["Calle Ficticia 10, Málaga", "Costa Ficticia, S.L.", "value", "debt", "5 of 8 ready"] },
      { name: "Your manager", title: "Sample Hotel Costa del Sol", body: "Sees what they need for their work, only in the properties you assign.", rows: ["Calle Ficticia 10, Málaga", "Costa Ficticia, S.L.", null, null, "5 of 8 ready"] },
      { name: "Your broker", title: "Sample Hotel Costa del Sol", body: "Prepares the sale without seeing whose name it is in or how much is owed.", rows: ["Calle Ficticia 10, Málaga", null, "range", null, "5 of 8 ready"] },
      { name: "A buyer", title: "Hotel in Andalusia", body: "Before signing the NDA, they only see ranges.", rows: [null, null, "€30M – €40M", null, null] },
    ],
    range: (a, b) => `${a} to ${b}`,
    note: "Permissions for each person on your team work today. Access for brokers and buyers is being prepared.",
  },
  sale: {
    h: "First, quietly", p: "Your broker brings the buyers they know. Lacrion compares them with the property and explains every point. Nobody receives anything until you allow it.",
    of100: "out of 100", fits: "Fits", fails: "Does not fit", cta: "Prepare a sale", buyer: "Sample family office, Madrid",
    reasons: {
      category: "Looks for hotels and resorts.", country: "Invests in Spain and Portugal.", region: "Prefers Andalusia or the Balearic Islands, and it is in Andalusia.",
      strategy: "Wants something with room to improve, and this hotel has it.", ticket: "Invests between €20M and €60M, and the price is €38M.", yield: "Asks for a yield of at least 5.5%, and it gives 6.1%.",
    },
    note: "Fictional data, scored with the same rules as the application.",
    sheet: {
      code: "Confidential sheet 7C41E9B2", title: "Hotel in Andalusia, Spain",
      facts: [["Indicative price", "€30M – €40M"], ["Yield", "6 – 7%"], ["Rooms", "100 – 150"], ["Area", "7,500 – 10,000\u00a0m²"]],
      body: "Four-star beachfront holiday hotel, open all year and run by its owner. The property is sold with the business in operation.",
      pointsTitle: "Highlights", points: ["Terrace and pool renovated in recent years", "Room to improve restaurants and events", "Sold free of any management contract"],
      contactTitle: "Contact", contact: "Laura Ejemplo. Quote code 7C41E9B2.",
      scope: "Indicative information provided by the seller and not verified. Figures are given as ranges. It is not an offer, an appraisal or advice.",
    },
  },
  services: {
    h: "Everything Lacrion does", p: "Choose any of them to see it in the demo, which is in Spanish. If something is being prepared, we say so.",
    groups: [
      { name: "Know what you have", items: [
        { name: "My portfolio", body: "Value, debt and result of each property, and the total.", open: "cartera", state: "soon" }, { name: "Relief map", body: "All your properties on the real terrain.", open: "mapa", state: "soon" },
        { name: "Companies", body: "Which company owns what, and how much of it.", open: "sociedades", state: "soon" }, { name: "Documents", body: "Files with author, date and digital fingerprint.", open: "documentos", state: "live" },
        { name: "Passport", body: "The eight papers you will be asked for, reviewed.", open: "inmueble/H01/pasaporte", state: "soon" } ] },
      { name: "Decide in time", items: [
        { name: "Today", body: "Expiring mandates and missing items, every morning.", open: "hoy", state: "live" }, { name: "Value plan", body: "A value range and four paths compared.", open: "inmueble/H01/valor", state: "soon" },
        { name: "What if…?", body: "What happens if income falls or interest goes up.", open: "cartera", state: "soon" }, { name: "Mandates", body: "Who holds the sale mandate, and until when.", open: "operaciones", state: "live" } ] },
      { name: "Sell in private", items: [
        { name: "Blind sheet", body: "Warns you if the text gives the property away.", open: "fichas", state: "blind" }, { name: "Buyers", body: "Who fits, with the reason for every point.", open: "compradores", state: "live" },
        { name: "Deals", body: "Where each sale stands.", open: "operaciones", state: "live" }, { name: "Who sees what", body: "Permissions by person and by property.", open: "accesos", state: "live" },
        { name: "Log", body: "Who changed what, and when.", open: "registro", state: "live" } ] },
    ],
  },
  app: {
    h: "The application, as it works today", p: "Real screens with demo data, shown in Spanish. You can load the same data into your trial account.",
    screens: [
      { id: "panel", name: "Today", body: "What expires, what is missing and live value.", alt: "Lacrion Today screen with expiring mandates and deals by stage" },
      { id: "cruce", name: "Buyers", body: "Who fits each property, and why.", alt: "Investor matching with scores and the reasons for each fit" },
      { id: "operaciones", name: "Deals", body: "Every sale at its stage, with expected fees.", alt: "Deal board by stage" },
      { id: "activo", name: "Property file", body: "Commercial data and a separate confidential layer.", alt: "Asset file with its confidential layer" },
    ],
  },
  trust: {
    h: "You trust us with a life's work", p: "That is why we also tell you what we do not have yet.", figure: "Vault door with its dial.",
    rows: [
      ["Where is the data?", "Database and documents in Ireland, inside the European Union."],
      ["Who can see who the owner is?", "Administrators and the people assigned to the property. The rest of the team works without that information."],
      ["What if someone changes a document?", "Each file keeps its author, its date and a digital fingerprint. If it changes, it shows."],
      ["What is recorded?", "Every addition, change and deletion, with author and time. It does not record who reads or downloads yet."],
      ["Do you charge commission if I sell?", "No. Lacrion charges a subscription. It does not broker, does not buy property and does not contact your buyers."],
      ["Do you have ISO 27001 or SOC 2?", "Not yet. The security page says what works, what is in development and what is missing."],
    ],
    cta: "Read the security page",
  },
  start: {
    h: "Start with a single property",
    steps: [["You choose one", "The one with the most papers pending or a decision coming up."], ["We put it in order with you", "You give us what you have, as it is. We tell you what is missing and who to ask."], ["You decide whether to go on", "Terms are agreed before we start. We charge no commission if you sell."]],
    plans: [["Families and groups", "Owners, family offices, funds"], ["Starter", "Independent broker"], ["Professional", "Brokerage team"], ["Agency", "Established boutique"]],
    price: ["Per month", "Tailored", "€79", "€199", "€449"],
    rows: [["Users", "As many as you need", "1", "3", "10"], ["Properties", "The whole portfolio", "15", "75", "300"], ["Registered buyers", "To match your portfolio", "300", "2,000", "10,000"]],
    note: "Early-access prices, excluding VAT. Two months free with yearly payment. 14-day trial on the broker plans.",
  },
  meeting: {
    h: "Think of one property. We will show you how it would look.", p: "Thirty minutes, in English or Spanish. You do not need to tell us which one it is.",
    origin: "The name comes from lacre, Spanish for sealing wax. A seal said two things: who answered for a letter, and that nobody had opened it early. We do the same job for your properties.",
  },
};

export const getHome = (lang: Locale): HomeCopy => (lang === "es" ? es : en);

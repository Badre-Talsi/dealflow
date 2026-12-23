/**
 * Region names that may appear in the shareable view. "Region / province" is free text, so a person
 * could type a street or a hotel name there: only names on this list are shown, and provinces are
 * widened to their autonomous community. Anything else shows the country alone.
 */
const ES: Record<string, string[]> = {
  "Andalucía": ["andalucia", "andalusia", "almeria", "cadiz", "cordoba", "granada", "huelva", "jaen", "malaga", "sevilla", "costa del sol"],
  "Aragón": ["aragon", "huesca", "teruel", "zaragoza"],
  "Asturias": ["asturias", "principado de asturias"],
  "Canarias": ["canarias", "islas canarias", "canary islands", "las palmas", "santa cruz de tenerife", "tenerife", "gran canaria", "fuerteventura", "lanzarote"],
  "Cantabria": ["cantabria"],
  "Castilla y León": ["castilla y leon", "avila", "burgos", "leon", "palencia", "salamanca", "segovia", "soria", "valladolid", "zamora"],
  "Castilla-La Mancha": ["castilla-la mancha", "castilla la mancha", "albacete", "ciudad real", "cuenca", "guadalajara", "toledo"],
  "Cataluña": ["cataluna", "catalunya", "catalonia", "barcelona", "girona", "gerona", "lleida", "lerida", "tarragona"],
  "Comunitat Valenciana": ["comunitat valenciana", "comunidad valenciana", "valencia", "alicante", "alacant", "castellon", "castello"],
  "Extremadura": ["extremadura", "badajoz", "caceres"],
  "Galicia": ["galicia", "a coruna", "la coruna", "lugo", "ourense", "orense", "pontevedra"],
  "Illes Balears": ["illes balears", "islas baleares", "baleares", "balearic islands", "mallorca", "menorca", "ibiza", "eivissa", "formentera"],
  "La Rioja": ["la rioja"],
  "Madrid": ["madrid", "comunidad de madrid"],
  "Murcia": ["murcia", "region de murcia"],
  "Navarra": ["navarra", "comunidad foral de navarra"],
  "País Vasco": ["pais vasco", "euskadi", "basque country", "alava", "araba", "bizkaia", "vizcaya", "gipuzkoa", "guipuzcoa"],
};
const same = (...names: string[]) => Object.fromEntries(names.map((n) => [n, [plain(n)]]));
const REGIONS: Record<string, Record<string, string[]>> = {
  ES,
  PT: { ...same("Norte", "Centro", "Alentejo", "Algarve", "Madeira", "Açores"), Lisboa: ["lisboa", "lisbon", "area metropolitana de lisboa"] },
  FR: same("Île-de-France", "Provence-Alpes-Côte d'Azur", "Auvergne-Rhône-Alpes", "Occitanie", "Nouvelle-Aquitaine", "Bretagne", "Normandie", "Hauts-de-France", "Grand Est", "Pays de la Loire", "Centre-Val de Loire", "Bourgogne-Franche-Comté", "Corse"),
  IT: same("Lombardia", "Lazio", "Veneto", "Toscana", "Piemonte", "Emilia-Romagna", "Campania", "Sicilia", "Sardegna", "Puglia", "Liguria"),
  GB: same("London", "England", "Scotland", "Wales", "Northern Ireland", "South East", "South West", "North West", "North East", "East Midlands", "West Midlands", "East of England"),
  DE: same("Bayern", "Berlin", "Hamburg", "Hessen", "Nordrhein-Westfalen", "Baden-Württemberg", "Sachsen", "Niedersachsen"),
  AE: same("Dubai", "Abu Dhabi", "Sharjah", "Ras Al Khaimah"),
};

function plain(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Canonical region name, or null when the text is not a known region of that country. */
export function knownRegion(country: string, text: string | null | undefined): string | null {
  if (!text) return null;
  const key = plain(text);
  return Object.entries(REGIONS[country] ?? {}).find(([, names]) => names.includes(key))?.[0] ?? null;
}

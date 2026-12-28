// node --experimental-strip-types scripts/unit-blind-check.mts
// What the blind sheet check must catch, and what it must leave alone.
import { findLeaks, type Secrets } from "../web/src/lib/blind-check.ts";
const S: Secrets = { owner: "Inversiones Peñalba 1987, S.L.", seller: "Marta Quirós", address: "Calle de la Almudaina 14, 3º, Marbella", name: "Hotel Torre Bermeja", city: "Marbella", references: ["MAD-014", "M-2026-7"], clients: ["Grupo Zahorí"], figures: [184, 9200, 38_500_000, 6] };
let bad = 0;
const t = (name: string, text: string, want: string[], contact = "", s = S) => {
  const got = findLeaks(text, contact, s).map((f) => `${f.level}:${f.key}`).sort(), ok = JSON.stringify(got) === JSON.stringify([...want].sort());
  if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", name, ok ? "" : JSON.stringify(got));
};
t("clean text", "Hotel de cuatro estrellas en Andalucía, con entre 150 y 200 habitaciones y precio de 25 a 50 M€.", []);
t("owner without accents or company form", "Vende INVERSIONES PENALBA 1987 en directo.", ["block:owner"]);
t("part of the owner", "La familia Peñalba lo gestiona.", ["warn:part"]);
t("seller", "Trato con Marta Quirós.", ["block:seller"]);
t("address without number", "En la calle de la Almudaina.", ["block:address"]);
t("asset name split by punctuation", "Conocido como Hotel Torre-Bermeja", ["block:name"]);
t("name across two lines", "Es el hotel torre\nbermeja", ["block:name"]);
t("references", "Expediente mad 014 y M-2026-7", ["block:reference", "block:reference"]);
t("mandate client", "Encargo de grupo zahori", ["block:client"]);
t("town is a warning", "A pie de playa en Marbella", ["warn:city"]);
t("exact price in millions", "Se piden 38,5 millones", ["warn:figure"]);
t("exact price in full", "Se piden 38.500.000 €", ["warn:figure"]);
t("exact rooms", "Tiene 184 habitaciones", ["warn:figure"]);
t("small numbers are not reported", "Seis plantas, 6 salas", []);
t("owner in the contact line", "Texto limpio", ["block:owner"], "Inversiones Peñalba 1987");
t("contact details in the text", "Escribe a ventas@ejemplo.es o llama al +34 600 123 456", ["warn:email", "warn:phone"]);
t("website, which also carries part of the name", "Más en www.torre.com", ["warn:part", "warn:web"]);
t("cadastral reference", "Catastro 9872023VH5797S0001WX", ["block:cadastral"]);
t("contact line may carry its own phone", "Texto limpio", [], "Ana Ruiz, +34 600 111 222");
t("a common single word is not a name", "Un hotel con playa", [], "", { name: "Hotel", owner: "Playa" });
t("no confidential data at all", "Hotel en Andalucía", [], "", {});
t("word inside another word is not reported", "Zona bermejana", []);
console.log(bad ? `${bad} FAILED` : "all passed"); process.exit(bad ? 1 : 0);

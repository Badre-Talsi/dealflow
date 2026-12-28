import "server-only";
import { Document, Font, Page, Path, StyleSheet, Svg, Circle, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { ModuleDictionary } from "@/i18n/modules";
import type { ShareSheet } from "@/lib/share-sheet";
import { REGULAR, SEMIBOLD } from "@/lib/pdf-fonts";

Font.register({ family: "Public Sans", fonts: [{ src: REGULAR, fontWeight: 400 }, { src: SEMIBOLD, fontWeight: 600 }] });
Font.registerHyphenationCallback((word) => [word]);

const INK = "#101a2c", NAVY = "#0b1a33", MUTED = "#566075", LINE = "#d3d9e2";
const s = StyleSheet.create({
  page: { fontFamily: "Public Sans", fontSize: 10.5, lineHeight: 1.5, color: INK, paddingBottom: 96 },
  head: { backgroundColor: NAVY, color: "#fff", paddingHorizontal: 48, paddingTop: 30, paddingBottom: 30 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { flexDirection: "row", alignItems: "center", fontSize: 14, fontWeight: 600 },
  title: { fontSize: 27, lineHeight: 1.15, fontWeight: 600, marginTop: 34 },
  body: { paddingHorizontal: 48, paddingTop: 26 },
  figures: { flexDirection: "row", borderTopWidth: 1.5, borderTopColor: INK, borderBottomWidth: 0.75, borderBottomColor: LINE, marginBottom: 22 },
  figure: { flexGrow: 1, flexBasis: 0, paddingVertical: 10, paddingRight: 10 },
  label: { fontSize: 8.5, color: MUTED },
  value: { fontSize: 13.5, fontWeight: 600, lineHeight: 1.35 },
  h2: { fontSize: 13, fontWeight: 600, marginTop: 16, marginBottom: 5 },
  item: { flexDirection: "row", paddingVertical: 5, borderBottomWidth: 0.75, borderBottomColor: LINE },
  foot: { position: "absolute", left: 48, right: 48, bottom: 30, borderTopWidth: 0.75, borderTopColor: LINE, paddingTop: 9, fontSize: 8, lineHeight: 1.45, color: MUTED },
});

type Props = { code: string; facts: ShareSheet; summary: string; highlights: string[]; contact: string; date: string; lang: "es" | "en"; t: ModuleDictionary["share"] };

/** The document only receives finished, banded text: the asset itself never reaches this file. */
export function renderBlindPdf({ code, facts, summary, highlights, contact, date, lang, t }: Props) {
  const day = new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" }).format(new Date(date));
  const profile: [string, string][] = [[t.type, facts.category], [t.area, facts.place], [t.strategy, facts.strategies.join(", ")]];
  return renderToBuffer(
    <Document title={`${t.pdf.kicker} ${code}`} author="Lacrion" creator="Lacrion" producer="Lacrion" language={lang}>
      <Page size="A4" style={s.page}>
        <View style={s.head}>
          <View style={s.row}>
            <View style={s.brand}>
              <Svg width={20} height={20} viewBox="0 0 64 64" style={{ marginRight: 7 }}><Circle cx="32" cy="32" r="29" stroke="#fff" strokeWidth={4} fill="none" /><Path d="M25 15v33h19" stroke="#fff" strokeWidth={5.5} fill="none" /><Path d="M16 31h32" stroke="#fff" strokeWidth={6.5} fill="none" /></Svg>
              <Text>Lacrion</Text>
            </View>
            <Text style={{ fontSize: 9.5 }}>{t.pdf.kicker} {code}</Text>
          </View>
          <Text style={s.title}>{facts.title}</Text>
        </View>
        <View style={s.body}>
          {facts.figures.length > 0 && <View style={s.figures}>{facts.figures.map((f) => <View key={f.key} style={s.figure}><Text style={s.label}>{t.f[f.key]}</Text><Text style={s.value}>{f.value}</Text></View>)}</View>}
          <Text>{summary}</Text>
          {highlights.length > 0 && <><Text style={s.h2} minPresenceAhead={40}>{t.highlights}</Text>{highlights.map((h, i) => <View key={i} style={s.item} wrap={false}><Text>{h}</Text></View>)}</>}
          <Text style={s.h2} minPresenceAhead={40}>{t.profile}</Text>
          {profile.filter(([, v]) => v).map(([k, v]) => <View key={k} style={s.item} wrap={false}><Text style={{ width: 120, color: MUTED }}>{k}</Text><Text style={{ flex: 1 }}>{v}</Text></View>)}
          {contact !== "" && <View wrap={false}><Text style={s.h2}>{t.contact}</Text><Text>{contact}. {t.pdf.quote} {code}.</Text></View>}
        </View>
        <Text style={s.foot} fixed>{t.pdf.legal} {day}.</Text>
      </Page>
    </Document>,
  );
}

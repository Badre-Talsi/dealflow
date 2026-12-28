import { NextResponse } from "next/server";
import { hasLocale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { isStale, loadBlindSheet } from "@/lib/blind-sheet";
import { loadShareSheet } from "@/lib/share-sheet";
import { renderBlindPdf } from "@/lib/blind-pdf";

/** Only an approved sheet whose figures are still right can be downloaded. */
export async function GET(request: Request, { params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: l, id } = await params;
  const lang = hasLocale(l) ? l : "es";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse(null, { status: 404 });
  const { sheet } = await loadBlindSheet(lang, id);
  const now = sheet && (await loadShareSheet(sheet.lang, id));
  if (!sheet || !now) return new NextResponse(null, { status: 404 });
  if (sheet.status !== "approved" || isStale(sheet.facts, now)) return NextResponse.redirect(new URL(`/${lang}/app/assets/${id}/share`, request.url), 303);
  const pdf = await renderBlindPdf({ code: sheet.code, facts: sheet.facts!, summary: sheet.summary, highlights: sheet.highlights, contact: sheet.contact, date: sheet.approved_at!, lang: sheet.lang, t: getModuleDictionary(sheet.lang).share });
  // The file name, like the document, carries the code and never the asset.
  return new NextResponse(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="Lacrion-${sheet.code}.pdf"`, "Cache-Control": "private, no-store" } });
}

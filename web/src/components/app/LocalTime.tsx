"use client";
import { useSyncExternalStore } from "react";

const never = () => () => {};
const format = (iso: string, lang: string, timeZone?: string) =>
  new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(iso));

/** Date and time in the reader's own time zone; UTC, and labelled as such, until the page is live. */
export function LocalTime({ iso, lang }: { iso: string; lang: string }) {
  const text = useSyncExternalStore(never, () => format(iso, lang), () => `${format(iso, lang, "UTC")} UTC`);
  return <time dateTime={iso} title={iso} className="whitespace-nowrap">{text}</time>;
}

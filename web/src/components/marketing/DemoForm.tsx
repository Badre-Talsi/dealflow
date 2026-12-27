"use client";
import { useState, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";

type Status = "idle" | "sending" | "ok" | "error" | "unavailable";

export function DemoForm({ t, lang }: { t: Dictionary["demo"]; lang: string }) {
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, lang }),
      });
      setStatus(res.ok ? "ok" : res.status === 503 ? "unavailable" : "error");
    } catch {
      setStatus("error");
    }
  }

  const field = "w-full rounded-[3px] border border-muted bg-white px-3 min-h-[46px] py-2.5 text-[16px] font-normal";
  if (status === "ok") return <p className="rounded-lg bg-verified/10 p-6 text-[17px] text-ink-900">{t.success}</p>;

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
      <label className="grid content-start gap-1.5 [&>*]:min-w-0 text-[15px] font-semibold">{t.name}<input required name="name" autoComplete="name" maxLength={120} className={field} /></label>
      <label className="grid content-start gap-1.5 [&>*]:min-w-0 text-[15px] font-semibold">{t.email}<input required type="email" name="email" autoComplete="email" maxLength={200} className={field} /></label>
      <label className="grid content-start gap-1.5 [&>*]:min-w-0 text-[15px] font-semibold">{t.company}<input required name="company" autoComplete="organization" maxLength={160} className={field} /></label>
      <label className="grid content-start gap-1.5 [&>*]:min-w-0 text-[15px] font-semibold">{t.role}
        <select name="role" className={field} defaultValue={t.roles[0]}>{t.roles.map((r) => <option key={r}>{r}</option>)}</select>
      </label>
      {/* Honeypot against bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={status === "sending"} className="btn btn-dark disabled:opacity-60">
          {status === "sending" ? t.sending : t.submit}
        </button>
        <a href={`/${lang}/legal/privacidad`} className="text-[13.5px] leading-5 text-muted underline-offset-2 hover:underline">{t.privacy}</a>
      </div>
      {status === "error" && <p className="text-[15px] text-danger sm:col-span-2">{t.error}</p>}
      {status === "unavailable" && <p className="text-[15px] text-warning sm:col-span-2">{t.unavailable}</p>}
    </form>
  );
}

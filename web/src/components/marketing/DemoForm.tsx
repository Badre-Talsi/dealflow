"use client";
import { useState, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { vaultSignal } from "@/components/app/VaultStage";

type Status = "idle" | "sending" | "ok" | "error" | "unavailable";

export function DemoForm({ t, lang }: { t: Dictionary["demo"]; lang: string }) {
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    vaultSignal("unlock");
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

  const field = "w-full rounded-md border border-line bg-white px-3 py-2.5 text-[14px] outline-none transition focus:border-ink-600 focus:ring-2 focus:ring-ink-600/15";
  if (status === "ok") return <p className="rounded-lg bg-verified/10 p-5 text-[14px] text-ink-900">{t.success}</p>;

  return (
    <form onSubmit={onSubmit} onInput={() => vaultSignal("key")} className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1.5 text-[12.5px] text-muted">{t.name}<input required name="name" autoComplete="name" maxLength={120} className={field} /></label>
      <label className="grid gap-1.5 text-[12.5px] text-muted">{t.email}<input required type="email" name="email" autoComplete="email" maxLength={200} className={field} /></label>
      <label className="grid gap-1.5 text-[12.5px] text-muted">{t.company}<input required name="company" autoComplete="organization" maxLength={160} className={field} /></label>
      <label className="grid gap-1.5 text-[12.5px] text-muted">{t.role}
        <select name="role" className={field} defaultValue={t.roles[0]}>{t.roles.map((r) => <option key={r}>{r}</option>)}</select>
      </label>
      {/* Honeypot against bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={status === "sending"} className="rounded-md bg-ink-900 px-5 py-2.5 text-[14px] font-medium text-paper transition hover:bg-ink-700 disabled:opacity-60">
          {status === "sending" ? t.sending : t.submit}
        </button>
        <a href={`/${lang}/legal/privacidad`} className="text-[12px] text-muted underline-offset-2 hover:underline">{t.privacy}</a>
      </div>
      {status === "error" && <p className="text-[13px] text-danger sm:col-span-2">{t.error}</p>}
      {status === "unavailable" && <p className="text-[13px] text-warning sm:col-span-2">{t.unavailable}</p>}
    </form>
  );
}

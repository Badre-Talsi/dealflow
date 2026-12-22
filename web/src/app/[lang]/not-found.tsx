import Link from "next/link";
import { Logo } from "@/components/marketing/Logo";

/** Shown in both languages: not-found pages do not receive the locale. */
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col bg-ink-950 px-5 py-6 text-paper sm:px-10">
      <Link href="/es" aria-label="Lacrion"><Logo inverted /></Link>
      <div className="my-auto max-w-[760px] py-16">
        <h1 className="h-hero">Este expediente no existe o ya no está disponible.</h1>
        <p className="lead mt-6 !text-muted-dark" lang="en">This file does not exist or is no longer available.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/es" className="btn btn-brass">Volver al inicio</Link>
          <Link href="/en" className="btn btn-ghost" lang="en">Back to home</Link>
        </div>
      </div>
    </main>
  );
}

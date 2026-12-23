"use client";
import { useEffect, type MouseEvent } from "react";
import { buttonClass } from "@/components/ui/primitives";

export const PEEL_MS = 240;

/** The two views of an asset. Plain links: Next.js would preload the page behind a <Link>. */
export function ViewTabs({ internal, shareable, current, href, onShare }: { internal: string; shareable: string; current: "internal" | "share"; href: string; onShare?: (e: MouseEvent<HTMLAnchorElement>) => void }) {
  const on = buttonClass("primary"), off = buttonClass("secondary");
  return (
    <nav className="flex gap-1">
      {current === "internal" ? <span className={on} aria-current="page">{internal}</span> : <a href={href} className={off}>{internal}</a>}
      {current === "share" ? <span className={on} aria-current="page">{shareable}</span> : <a href={href} onClick={onShare} className={off}>{shareable}</a>}
    </nav>
  );
}

/**
 * Leaves the internal view for the shareable one. Order matters: the confidential values are deleted
 * from the page first; only then does the (already empty) layer lift off and fade; then everything
 * else is removed and the shareable page is loaded from scratch, replacing this entry in the history
 * so that "Back" does not return to the confidential data.
 */
export function ShareSwitch(p: { internal: string; shareable: string; href: string }) {
  // If the browser ever restores this page from memory after leaving, ask the server for it again.
  useEffect(() => {
    const again = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    addEventListener("pageshow", again);
    return () => removeEventListener("pageshow", again);
  }, []);

  function leave(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // open in another tab as usual
    e.preventDefault();
    const view = document.querySelector<HTMLElement>("[data-internal-view]");
    const go = () => { view?.replaceChildren(); location.replace(p.href); };
    view?.querySelectorAll<HTMLElement>("[data-secret]").forEach((el) => {
      const bar = document.createElement("span");
      bar.className = "blank";
      el.replaceChildren(bar);
    });
    if (!view || matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
    view.classList.add("peeling");
    setTimeout(go, PEEL_MS);
  }
  return <ViewTabs internal={p.internal} shareable={p.shareable} current="internal" href={p.href} onShare={leave} />;
}

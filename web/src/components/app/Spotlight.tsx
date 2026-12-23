"use client";
import { useEffect } from "react";

/** Brings one element into view when a page opens on it. */
export function Spotlight({ id }: { id: string }) {
  useEffect(() => { document.getElementById(id)?.scrollIntoView({ block: "center", inline: "center" }); }, [id]);
  return null;
}

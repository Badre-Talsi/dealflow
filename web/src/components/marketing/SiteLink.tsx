import Link from "next/link";
import type { ComponentProps } from "react";

/**
 * Link for the public site. Links to a section of the landing page use a normal browser navigation:
 * the client router opens the page but does not scroll to the section when coming from another page.
 */
export function SiteLink({ href, ...rest }: Omit<ComponentProps<"a">, "href"> & { href: string }) {
  return href.includes("#") ? <a href={href} {...rest} /> : <Link href={href} {...rest} />;
}

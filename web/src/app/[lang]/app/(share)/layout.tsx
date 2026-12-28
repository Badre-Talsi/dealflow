import { LogoMark } from "@/components/marketing/Logo";
import { appRoot } from "@/lib/app-font";

/**
 * Frame for shareable views. It deliberately has no workspace menu, organisation or links to other
 * records: Next.js preloads the pages behind its links, and that would bring confidential data here.
 */
export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${appRoot} min-h-screen`}>
      <header className="on-navy bg-ink-950 text-white">
        <div className="mx-auto flex h-12 max-w-[1120px] items-center px-4">
          <span className="flex items-center gap-2 text-[18px] font-semibold"><LogoMark inverted className="h-6 w-6" />Lacrion</span>
        </div>
      </header>
      <main className="mx-auto max-w-[1120px] px-4 py-5">{children}</main>
    </div>
  );
}

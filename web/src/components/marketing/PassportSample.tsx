import type { SiteCopy } from "@/i18n/site";
import { Seal } from "./Seal";

/** Fictional example of a Passport. Static on purpose: the feature is still being prepared. */
export function PassportSample({ t }: { t: SiteCopy["passport"]["sample"] }) {
  return (
    <article className="border-2 border-ink-950 bg-white text-ink-900">
      <div className="grid grid-cols-[minmax(0,1fr)_76px] items-center gap-5 bg-ink-950 px-5 py-6 text-paper sm:grid-cols-[minmax(0,1fr)_104px] sm:px-7">
        <div>
          <p className="text-[15px] text-muted-dark">{t.kicker}</p>
          <h3 className="mt-1 text-[24px] font-semibold leading-tight sm:text-[29px]">{t.name}</h3>
          <p className="mt-1.5 text-[15px] text-muted-dark">{t.progress}</p>
        </div>
        <Seal pending label={t.sealLabel} />
      </div>
      <div className="px-5 py-6 sm:px-7">
        <dl className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3">
          {t.facts.map(([k, v]) => <div key={k}><dt className="text-[14px] text-muted">{k}</dt><dd className="font-semibold [overflow-wrap:anywhere]">{v}</dd></div>)}
        </dl>
        <h4 className="mt-7 text-[18px] font-semibold">{t.docsTitle}</h4>
        <ul className="mt-1">
          {t.docs.map(([name, state, bad]) => (
            <li key={name} className="grid gap-x-5 border-b border-line py-2.5 sm:grid-cols-[1fr_1.4fr]">
              <span className="font-semibold">{name}</span><span className={bad ? "font-semibold text-wax" : "text-muted"}>{state}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 border-t-2 border-ink-950 pt-3.5 text-[14px] leading-[1.5] text-muted">{t.scope}</p>
      </div>
    </article>
  );
}

/** Illustrative product preview built in HTML/CSS (crisp at any size, no video weight). All data fictional. */
const columns = [
  { name: "Investor matching", n: 4, cards: [["Hotel 4★ · Málaga", "€38M", "92%"], ["Resort · Algarve", "€54M", "81%"]] },
  { name: "NDA signed", n: 3, cards: [["Office · Madrid CBD", "€71M", "7 NDAs"], ["Hotel 3★ · Sevilla", "€16M", "3 NDAs"]] },
  { name: "Due diligence", n: 2, cards: [["Logistics · Valencia", "€29M", "DD 64%"]] },
  { name: "Offer received", n: 1, cards: [["Hotel 5★ · Ibiza", "€112M", "2 offers"]] },
];

export function HeroProduct() {
  return (
    <div className="relative mx-auto w-full max-w-[1100px] text-left" aria-hidden="true">
      <div className="overflow-hidden rounded-xl border border-line-dark bg-ink-900 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.7)]">
        <div className="flex items-center justify-between border-b border-line-dark px-4 py-2.5 text-[11px] text-muted-dark">
          <span>Iberia Hotel Partners <span className="mx-1.5 opacity-40">/</span> <span className="text-paper">Pipeline</span></span>
          <span className="font-mono opacity-60">Illustrative data</span>
        </div>
        <div className="grid grid-cols-[52px_1fr] sm:grid-cols-[180px_1fr]">
          <nav className="hidden border-r border-line-dark p-3 text-[12px] text-muted-dark sm:block">
            {["Dashboard", "Assets", "Mandates", "Investors", "Pipeline", "Blind Deal Studio", "Deal Rooms"].map((x) => (
              <div key={x} className={`mb-0.5 rounded-md px-2.5 py-1.5 ${x === "Pipeline" ? "bg-ink-800 text-paper" : ""}`}>{x}</div>
            ))}
          </nav>
          <div className="border-r border-line-dark sm:hidden" />
          <div className="p-4 sm:p-5">
            <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[["Active mandates", "18", "2 expiring"], ["Pipeline value", "€412M", "+€54M this month"], ["Qualified investors", "1,240", "86 with recent contact"], ["NDAs signed", "7", "this quarter"]].map(([k, v, s]) => (
                <div key={k} className="rounded-lg border border-line-dark bg-ink-950/40 p-3">
                  <div className="text-[10.5px] uppercase tracking-[0.08em] text-muted-dark">{k}</div>
                  <div className="mt-1 text-xl font-medium tracking-tight text-paper">{v}</div>
                  <div className="mt-0.5 text-[11px] text-muted-dark">{s}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {columns.map((c) => (
                <div key={c.name} className="rounded-lg bg-ink-950/30 p-2.5">
                  <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-muted-dark">
                    <span>{c.name}</span><span className="font-mono">{c.n}</span>
                  </div>
                  {c.cards.map(([t, v, m]) => (
                    <div key={t} className="mb-2 rounded-md border border-line-dark bg-ink-800 p-2.5">
                      <div className="text-[12px] text-paper">{t}</div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px]">
                        <span className="text-muted-dark">{v}</span>
                        <span className="rounded bg-ink-700 px-1.5 py-0.5 font-mono text-[10px] text-brass-soft">{m}</span>
                      </div>
                      <div className="mt-2 h-[3px] w-full rounded bg-ink-700"><div className="pipeline-pulse h-full w-2/3 rounded bg-brass/80" /></div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating: confidentiality review */}
      <div className="float-slow absolute -left-6 top-[38%] hidden w-[250px] rounded-lg border border-line bg-paper p-3.5 text-ink-900 shadow-2xl lg:block">
        <div className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">Confidentiality review</div>
        <div className="mt-2 space-y-1.5 text-[12px]">
          {[["Owner identity", "bg-danger"], ["Exact address", "bg-danger"], ["Commission", "bg-warning"]].map(([l, c]) => (
            <div key={l} className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${c}`} />{l}<span className="ml-auto inline-block h-2.5 w-14 rounded-sm bg-ink-900" /></div>
          ))}
        </div>
        <div className="mt-3 border-t border-line pt-2 text-[11px] text-muted">Awaiting admin approval</div>
      </div>

      {/* Floating: match */}
      <div className="float-slower absolute -right-6 top-[14%] hidden w-[230px] rounded-lg border border-line bg-paper p-3.5 text-ink-900 shadow-2xl lg:block">
        <div className="flex items-center justify-between">
          <div className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">Match</div>
          <div className="font-mono text-[13px] font-medium text-verified">92</div>
        </div>
        <div className="mt-1 text-[13px] font-medium">Family office · Madrid</div>
        <div className="mt-2 flex flex-wrap gap-1">
          {["Hotels", "Spain", "€20–60M"].map((r) => <span key={r} className="rounded bg-mist px-1.5 py-0.5 text-[10.5px]">{r}</span>)}
        </div>
        <div className="mt-2 text-[10.5px] text-muted">Criteria stated by investor · Oct 2026</div>
      </div>
    </div>
  );
}

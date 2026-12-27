const FAR = [[0, 150, 90], [430, 120, 110], [560, 170, 90], [670, 95, 120], [810, 150, 130], [960, 110, 100], [1080, 165, 140], [1240, 90, 110], [1370, 140, 120], [1500, 115, 100]];
const NEAR = [[-10, 215, 80], [390, 200, 90], [500, 225, 120], [700, 190, 100], [850, 220, 150], [1040, 205, 120], [1200, 225, 160], [1400, 195, 130]];
const FRONT = Array.from({ length: 48 }, (_, i) => { const f = Math.floor(i / 8), c = i % 8; return { x: 94 + c * 28, y: 78 + f * 28, n: 1 + ((f * 5 + c * 7) % 3) }; });
const SIDE = Array.from({ length: 12 }, (_, i) => { const f = Math.floor(i / 2), c = i % 2; return { x: 334 + c * 24, y: 84 + f * 28 + c * 9, n: 1 + ((f + c) % 3) }; });

/** The hotel lights up as its file opens: dark for the market, fully lit in due diligence. `level` goes from 0 to 3. */
export function Skyline({ level }: { level: number }) {
  return (
    <svg className="skyline" viewBox="0 0 1600 300" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      {FAR.map(([x, y, w]) => <rect key={x} x={x} y={y} width={w} height="300" fill="#10233f" />)}
      {NEAR.map(([x, y, w]) => <rect key={x} x={x} y={y} width={w} height="300" fill="#0d1d36" />)}
      <path d="M320 62l64 26v212h-64z" fill="#122747" /><rect x="80" y="62" width="240" height="238" fill="#1b335c" />
      <rect x="72" y="54" width="256" height="8" fill="#3b5a8f" /><path d="M328 54l64 27v8l-64-27z" fill="#28426f" />
      {FRONT.map((w) => <rect key={`${w.x}-${w.y}`} x={w.x} y={w.y} width="15" height="17" className="window" data-on={w.n <= level} />)}
      {SIDE.map((w) => <path key={`${w.x}-${w.y}`} d={`M${w.x} ${w.y}l12 5v17l-12-5z`} className="window" data-on={w.n <= level} />)}
      <rect x="60" y="252" width="280" height="7" fill="#4a6aa3" /><rect x="80" y="259" width="240" height="41" fill="#0f2140" />
      {[96, 146, 236, 286].map((x) => <rect key={x} x={x} y="259" width="4" height="41" fill="#4a6aa3" />)}
      <rect x="178" y="264" width="44" height="36" className="window" data-on={level > 0} /><rect y="296" width="1600" height="4" fill="#081428" />
    </svg>
  );
}

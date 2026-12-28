/** Facade window: position, size and the file level from which it is lit. */
type Window = { x: number; y: number; w: number; h: number; n: number };
const grid = (x0: number, y0: number, cols: number, rows: number, dx: number, seed: number): Window[] =>
  Array.from({ length: cols * rows }, (_, i) => { const r = Math.floor(i / cols), c = i % cols; return { x: x0 + c * dx, y: y0 + r * 34, w: 12, h: 21, n: 1 + ((r * 5 + c * 7 + seed) % 3) }; });

const WINDOWS = [...grid(84, 134, 6, 3, 28, 0), ...grid(269, 100, 7, 4, 32, 1), ...grid(516, 134, 6, 3, 28, 2)];
const ARCHES = [...Array.from({ length: 6 }, (_, i) => 82 + i * 28), ...Array.from({ length: 6 }, (_, i) => 514 + i * 28)];
const DOORS = [268, 300, 428, 460];
const FAR = "M700 292V206h64v-22h70v108M834 214h58v-34h26v-12h40v124M958 226h82v66M1040 196h54v-16h48v112M1142 220h70v72M1212 190h88v102M1300 212h60v-28h74v108M1434 202h92v90M1526 224h74";
const TREES = [34, 52, 694, 712, 730];

/** Line elevation of a hotel. It lights up as its file opens: dark for the market, fully lit in due diligence. `level` goes from 0 to 3. */
export function Skyline({ level }: { level: number }) {
  return (
    <svg className="skyline" viewBox="0 0 1600 300" preserveAspectRatio="xMinYMax slice" fill="none" aria-hidden="true">
      <path d={FAR} stroke="#1f3761" />
      <g fill="#0e1f3d" stroke="#7d9aca">
        <path d="M74 122h180v170H74zM506 122h180v170H506z" /><path d="M254 88h252v204H254z" />
        <path d="M68 116h186v6H68zM506 116h186v6H506zM248 80h264v8H248z" /><path d="M330 80l50-18 50 18z" />
        <path d="M380 62V46m0 1h15v8h-15" />
      </g>
      <path d="M74 236h180M506 236h180M254 232h252M254 238h252" stroke="#7d9aca" />
      <path d={WINDOWS.map((w) => `M${w.x - 3} ${w.y + w.h + 2}h${w.w + 6}`).join("")} stroke="#5674a8" />
      {WINDOWS.map((w) => <rect key={`${w.x}-${w.y}`} x={w.x} y={w.y} width={w.w} height={w.h} className="window" data-on={w.n <= level} />)}
      {ARCHES.map((x, i) => <path key={x} d={`M${x} 292v-32a8 8 0 0 1 16 0v32z`} className="window" data-on={1 + (i % 3) <= level} />)}
      {DOORS.map((x, i) => <path key={x} d={`M${x} 292v-32a10 10 0 0 1 20 0v32z`} className="window" data-on={1 + ((i + 1) % 3) <= level} />)}
      <path d="M340 292v-26a40 22 0 0 1 80 0v26z" className="window" data-on={level > 0} />
      <path d="M380 244v48M360 249v43M400 249v43M328 266h104" stroke="#7d9aca" />
      <path d={TREES.map((x, i) => { const t = 214 + (i % 3) * 14; return `M${x} 292V${t + 44}M${x} ${t}c7 16 8 32 0 46c-8-14-7-30 0-46z`; }).join("")} fill="#0e1f3d" stroke="#5674a8" />
      <path d="M0 292.5h1600" stroke="#7d9aca" /><path d="M0 293h1600v7H0z" fill="#081428" />
    </svg>
  );
}

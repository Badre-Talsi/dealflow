import type { AssetId } from "@/lib/sample-portfolio";
import { ASPECT, toPicture } from "./world/geo";

export type MapAsset = { id: AssetId; at: [number, number]; name: string; place: string; price: string; value: number; debt: number; color: string };

/** The same map without 3D, for browsers that cannot draw it. Column height is value; the pale part is debt. */
export function StillMap({ label, relief, assets, region, outside }: { label: string; relief: string; assets: MapAsset[]; region: [number, number, number]; outside: boolean }) {
  const H = 1000 * ASPECT, xy = (lon: number, lat: number) => { const [u, v] = toPicture(lon, lat); return [u * 1000, v * H]; };
  const [cx, cy] = xy(region[0], region[1]);
  return (
    <div className="still"><div style={{ backgroundImage: `url(${relief})` }}>
      <svg viewBox={`0 0 1000 ${H}`} role="img" aria-label={label}>
        {outside ? <circle cx={cx} cy={cy} r={region[2] / 1.62} fill="#c3272f" fillOpacity=".34" stroke="#ff6b70" /> : [...assets].sort((a, b) => b.at[1] - a.at[1]).map((a) => {
          const [x, y] = xy(...a.at);
          return (
            <g key={a.id}>
              <rect x={x - 6} y={y - a.debt} width="12" height={a.debt} fill="#8ea6cf" /><rect x={x - 6} y={y - a.value} width="12" height={Math.max(0, a.value - a.debt)} fill={a.color} />
              <text x={x} y={y} dy="1.2em" fontSize="14" fontWeight="600" textAnchor="middle" fill="#0f1b30" stroke="#fff" strokeWidth="3" paintOrder="stroke">{a.place}</text>
            </g>
          );
        })}
      </svg>
    </div></div>
  );
}

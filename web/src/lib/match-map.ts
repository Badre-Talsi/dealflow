/** Geometry of the matching map. Distance comes from the score and nothing else; the angle only spreads nodes out. */
export const MAP_MAX = 30;
export const RINGS = [90, 75, 60] as const;
export const radiusFor = (score: number) => 130 + (100 - score) * 2.1;

export type Placed<T> = T & { x: number; y: number; r: number };
type Item = { id: string; score: number; near: boolean };
type Box = { x0: number; y0: number; x1: number; y1: number };

/**
 * Places items (already sorted by score) in evenly spaced slots around the centre, so two of them
 * never overlap even with the same score. Returns pixels from the centre, with y downwards.
 * What does not fit without overlapping is left out and counted by the caller.
 */
export function layoutMap<T extends Item>(items: T[], width: number, height: number) {
  const top = items.slice(0, MAP_MAX);
  const outer = Math.max(radiusFor(60), ...top.map((i) => radiusFor(i.score)));
  const scale = Math.max(0.1, (Math.min(width, height) / 2 - 24) / outer);
  const roomy = Math.min(top.length, 14);
  const size = top.length <= 14 && (2 * Math.PI * radiusFor(100) * scale) / Math.max(1, roomy) >= 40 ? 34 : 26;
  const n = Math.min(top.length, Math.max(1, Math.floor((2 * Math.PI * radiusFor(100) * scale) / (size + 2))));

  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let stride = Math.max(1, Math.round(n * 0.382));
  while (gcd(stride, n) !== 1) stride++;
  const offset = n % 2 ? 0.25 : 0.5; // keeps the top free for the ring labels
  const nodes: Placed<T>[] = top.slice(0, n).map((item, i) => {
    const angle = (((i * stride) % n) + offset) / n * 2 * Math.PI, r = radiusFor(item.score) * scale;
    return { ...item, r, x: Math.sin(angle) * r, y: -Math.cos(angle) * r };
  });
  // Each ring label goes to the free gap nearest the top; if nodes fill the whole ring, it is left out.
  const slot = (2 * Math.PI) / Math.max(1, n), base = n % 2 ? -0.25 * slot : 0;
  const labels = RINGS.flatMap((ring) => {
    const r = radiusFor(ring) * scale;
    for (let k = 0; k < Math.max(1, n); k++) {
      const a = base + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * slot, x = Math.sin(a) * r, y = -Math.cos(a) * r;
      if (nodes.every((p) => Math.abs(p.x - x) > size / 2 + 11 || Math.abs(p.y - y) > size / 2 + 9)) return [{ ring, x, y }];
    }
    return [];
  });
  return { nodes, scale, size, labels };
}

/** Which names can be written next to their node without covering another node or name. */
export function visibleNames(nodes: Placed<Item & { name: string }>[], size: number, width: number) {
  const hit = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const taken: Box[] = [
    { x0: -75, y0: -28, x1: 75, y1: 64 },
    ...nodes.map((p) => ({ x0: p.x - size / 2, y0: p.y - size / 2, x1: p.x + size / 2, y1: p.y + size / 2 })),
  ];
  const shown = new Set<string>();
  for (const p of nodes) {
    const w = Math.min(230, p.name.length * 6.1) / 2 + 2, y = p.y < 0 ? p.y - size / 2 - 22 : p.y + size / 2 + 4;
    const box = { x0: p.x - w, y0: y, x1: p.x + w, y1: y + 18 };
    if (box.x0 < -width / 2 || box.x1 > width / 2 || taken.some((b) => hit(b, box))) continue;
    taken.push(box); shown.add(p.id);
  }
  return shown;
}

import { BoxGeometry, ConeGeometry, CylinderGeometry, Shape, ShapeGeometry, SphereGeometry, type BufferGeometry } from "three";
import type { AssetId } from "@/lib/sample-portfolio";

/** Architect's models made of boxes: plaster, glass, lit windows, water and trees. Fictional buildings. */
export type Material = "plaster" | "glass" | "light" | "water" | "green" | "ground" | "road" | "sea";
export const DISC = 2.93;

export function workshop() {
  const parts: Record<Material, BufferGeometry[]> = { plaster: [], glass: [], light: [], water: [], green: [], ground: [], road: [], sea: [] };
  const box = (m: Material, x: number, y: number, z: number, w: number, h: number, d: number) => { parts[m].push(new BoxGeometry(w, h, d).translate(x, y + h / 2, z)); };
  const disc = (m: Material, y: number, r: number, h: number) => { parts[m].push(new CylinderGeometry(r, r, h, 72).translate(0, y + h / 2, 0)); };
  const tree = (x: number, z: number, s = 1) => {
    parts.plaster.push(new CylinderGeometry(0.018 * s, 0.025 * s, 0.16 * s, 5).translate(x, 0.08 * s, z));
    parts.green.push(new SphereGeometry(0.11 * s, 10, 8).scale(1, 1.15, 1).translate(x, 0.25 * s, z));
  };
  const palm = (x: number, z: number, s = 1) => {
    parts.plaster.push(new CylinderGeometry(0.012 * s, 0.02 * s, 0.36 * s, 5).translate(x, 0.18 * s, z));
    for (let i = 0; i < 7; i++) parts.green.push(new ConeGeometry(0.026 * s, 0.2 * s, 3).translate(0, 0.1 * s, 0).rotateZ(1.85).rotateY(i * 0.9).translate(x, 0.36 * s, z));
  };
  /** Sea up to the edge of the disc, from `z0` towards the viewer. */
  const sea = (z0: number) => {
    const R = 2.94, a = Math.asin(z0 / R), half = new Shape();
    half.absarc(0, 0, R, -Math.PI + a, -a, false);
    parts.sea.push(new ShapeGeometry(half, 48).rotateX(-Math.PI / 2).translate(0, 0.062, 0));
  };
  // Always the same sequence, so the same windows are lit on every visit.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** One storey: slab, recessed glass, mullions and some lit windows. */
  const floor = (x: number, y: number, z: number, w: number, d: number, h: number, { step = 0.16, lit = 0.42, edge = 0.03 } = {}) => {
    box("plaster", x, y, z, w + edge * 2, h * 0.2, d + edge * 2);
    box("glass", x, y + h * 0.2, z, w - 0.02, h * 0.8, d - 0.02);
    box("plaster", x, y + h - 0.004, z, w + edge, 0.022, d + edge);
    const face = (length: number, at: number, side: boolean) => {
      const n = Math.round(length / step);
      for (let i = 0; i < n; i++) {
        const o = ((i + 0.5) / n) * length - length / 2, q = ((i + 1) / n) * length - length / 2, pane = (length / n) * 0.62;
        if (random() < lit) { if (side) box("light", at, y + h * 0.28, z + o, 0.012, h * 0.56, pane); else box("light", x + o, y + h * 0.28, at, pane, h * 0.56, 0.012); }
        if (i < n - 1) { if (side) box("plaster", at, y + h * 0.2, z + q, 0.03, h * 0.8, 0.022); else box("plaster", x + q, y + h * 0.2, at, 0.022, h * 0.8, 0.03); }
      }
    };
    face(w, z + d / 2, false); face(w, z - d / 2, false); face(d, x + w / 2, true); face(d, x - w / 2, true);
  };
  return { parts, box, disc, tree, palm, sea, floor, random };
}
type Workshop = ReturnType<typeof workshop>;

export const BUILD: Record<AssetId, (t: Workshop) => void> = {
  /** Stepped beach hotel with its pool. */
  H01(t) {
    for (let i = 0; i < 6; i++) {
      t.floor(-0.35 + i * 0.04, 0.06 + i * 0.2, -0.45, 2.3 - i * 0.16, 0.62, 0.2, { lit: 0.5 });
      if (i < 4) t.floor(-1.2, 0.06 + i * 0.2, 0.35 - i * 0.05, 0.62, 1.05 - i * 0.1, 0.2, { lit: 0.45 });
    }
    t.box("plaster", -0.15, 1.26, -0.45, 1.3, 0.05, 0.5); t.box("plaster", 0.1, 1.31, -0.5, 0.3, 0.12, 0.24);
    t.box("ground", 0.35, 0.05, 0.5, 1.9, 0.03, 0.95); t.box("water", 0.3, 0.075, 0.48, 1.15, 0.02, 0.42); t.box("water", 1.02, 0.075, 0.62, 0.35, 0.02, 0.3);
    for (const x of [-0.25, 0, 0.25, 0.5, 0.75]) t.box("plaster", x, 0.08, 0.84, 0.07, 0.025, 0.16);
    for (const [x, z, s] of [[-0.55, 0.9, 1.1], [1.35, 0.15, 1.2], [1.45, 0.75, 1], [1.2, 1.1, 1.25], [-0.6, 1.35, 1], [0.2, 1.25, 0.9], [0.7, 1.4, 1.1], [1.55, -0.5, 1.1], [-1.75, 1, 1]]) t.palm(x, z, s);
    t.sea(1.95);
  },
  R02(t) {
    for (let k = 0; k < 5; k++) for (let i = 0; i < 2; i++) { const a = -0.9 + k * 0.45; t.floor(Math.sin(a) * 1.75, 0.06 + i * 0.2, -Math.cos(a) * 1.35 + 0.5, 0.62, 0.5, 0.2, { lit: 0.5 }); }
    t.box("water", 0, 0.06, 0.55, 1.3, 0.02, 0.5);
    for (let i = 0; i < 14; i++) t.palm(-1.9 + t.random() * 3.8, 0.9 + t.random() * 0.9, 1 + t.random() * 0.4);
    t.sea(2.05);
  },
  /** Offices: podium and a nine-storey tower among its neighbours. */
  O03(t) {
    t.floor(0, 0.06, 0, 2, 1.2, 0.26, { lit: 0.7, step: 0.2 });
    for (let i = 0; i < 9; i++) t.floor(-0.22, 0.36 + i * 0.235, -0.05, 1.15, 0.78, 0.235, { lit: 0.46, step: 0.13, edge: 0.012 });
    t.box("plaster", -0.22, 2.475, -0.05, 1.18, 0.06, 0.82); t.box("glass", -0.22, 2.535, -0.05, 0.6, 0.14, 0.4);
    for (let i = 0; i < 3; i++) t.floor(0.85, 0.32 + i * 0.235, 0.05, 0.5, 0.72, 0.235, { lit: 0.5 });
    t.box("plaster", 0.85, 1.025, 0.05, 0.56, 0.04, 0.78);
    for (const [x, z, w, h, d] of [[-2.1, -1.3, 0.8, 0.9, 0.7], [-1.1, -1.9, 0.9, 0.7, 0.6], [0.3, -1.9, 1, 1.15, 0.6], [1.6, -1.6, 0.8, 0.8, 0.8], [2.3, -0.3, 0.7, 0.65, 1], [2.1, 1.3, 0.8, 0.5, 0.7], [-2.4, 0.2, 0.6, 0.6, 1], [-2.1, 1.6, 0.8, 0.45, 0.6]]) t.box("plaster", x, 0.05, z, w, h, d);
    for (let i = 0; i < 9; i++) t.tree(-1.5 + i * 0.38, 1.05, 0.9);
    for (let i = 0; i < 8; i++) t.tree(-1.3 + i * 0.38, 1.95, 0.9);
    t.box("road", 0, 0.045, 1.5, 6.2, 0.012, 0.5);
  },
  /** Warehouse with roof lights and loading docks. */
  L04(t) {
    t.box("plaster", -0.1, 0.05, -0.35, 3.5, 0.5, 1.7); t.box("glass", -0.1, 0.4, 0.505, 3.4, 0.1, 0.02);
    for (let i = 0; i < 9; i++) t.box("light", -1.55 + i * 0.36, 0.55, -0.35, 0.1, 0.03, 1.4);
    for (let i = 0; i < 10; i++) {
      const x = -1.6 + i * 0.33;
      t.box(i % 3 ? "glass" : "light", x, 0.06, 0.51, 0.2, 0.22, 0.02);
      if (i % 3 === 1 || i === 6) { t.box("plaster", x, 0.09, 0.85, 0.15, 0.17, 0.5); t.box("glass", x, 0.07, 1.17, 0.14, 0.13, 0.1); }
    }
    t.floor(1.95, 0.05, -0.1, 0.5, 0.9, 0.22, { lit: 0.7 }); t.floor(1.95, 0.27, -0.1, 0.5, 0.9, 0.22, { lit: 0.5 }); t.box("plaster", 1.95, 0.49, -0.1, 0.56, 0.04, 0.96);
    t.box("road", 0, 0.045, 1.75, 6.2, 0.012, 0.42);
    for (let i = 0; i < 9; i++) t.tree(-2 + i * 0.5, 2.2, 0.8);
  },
  H05(t) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) t.floor(-1 + j * 0.72 + i * 0.3, 0.06 + i * 0.24, -0.4 + (j % 2) * 0.24, 0.66, 0.8, 0.24, { lit: 0.5, edge: 0.015 });
    t.box("ground", 0.1, 0.05, 0.85, 2.4, 0.03, 0.7); t.box("water", 0.1, 0.075, 0.85, 1.7, 0.02, 0.32);
    for (let i = 0; i < 10; i++) t.palm(-1.8 + i * 0.4, 1.45 + t.random() * 0.3, 1.1);
    t.sea(2.05);
  },
  V06(t) {
    for (const x of [-0.95, 0.95]) { for (let i = 0; i < 6; i++) t.floor(x, 0.06 + i * 0.2, -0.5, 1.3, 0.55, 0.2, { lit: 0.5 }); t.box("plaster", x, 1.26, -0.5, 1.36, 0.05, 0.61); }
    for (let i = 0; i < 4; i++) t.floor(0, 0.06 + i * 0.2, 0.75, 1.4, 0.5, 0.2, { lit: 0.5 });
    t.box("plaster", 0, 0.86, 0.75, 1.46, 0.05, 0.56);
    for (let i = 0; i < 12; i++) t.tree(-2 + t.random() * 4, 1.3 + t.random() * 0.9, 1);
  },
};
/** Height of each model, to place its label just above. */
export const TOP: Record<AssetId, number> = { H01: 2.1, R02: 1.5, O03: 3.1, L04: 1.75, H05: 2, V06: 2 };

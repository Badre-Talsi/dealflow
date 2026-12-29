import {
  BoxGeometry, type BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, RingGeometry, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { AssetId } from "@/lib/sample-portfolio";
import { ASPECT, toWorld } from "./geo";
import { BUILD, DISC, type Material, TOP, workshop } from "./models";

/**
 * Relief of the Iberian peninsula with one model per property. One camera, one light that tells the
 * time of day (dusk, night, dawn). It only draws when something moves, and it gives up sharpness
 * before smoothness on slow machines.
 */
export type View = {
  /** Point the camera looks at, distance, pitch and turn (degrees), and offset of the picture on the screen. */
  x: number; z: number; d: number; p: number; y: number; ox: number; oy: number;
  /** 0 to 1: value columns, what the market sees, night and dawn. */
  columns: number; outside: number; night: number; dawn: number;
};
/** Screen position of each label: x, y, in front of the camera, and how close the model is (0 to 1). */
export type Spot = [x: number, y: number, front: boolean, near: number];
export type World = {
  look(v: Partial<View>, now?: boolean): void;
  place(id: AssetId): { x: number; z: number };
  zone: { x: number; z: number };
  ease(v: number): void; drift(v: number): void; active(v: boolean): void;
  dispose(): void;
};
type Input = {
  canvas: HTMLCanvasElement; relief: string; heights: string; low: boolean;
  assets: { id: AssetId; at: [number, number]; value: number; debt: number; color: string }[];
  /** The property shown as the market sees it, and its region. */
  hidden: { id: AssetId; region: [number, number, number] };
  onDraw: (spots: Record<AssetId, Spot>, zone: Spot, view: View) => void;
};

const SEA = "#0a1a33";
const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error(`Could not load ${src}`)); i.src = src; });
const clamp = (v: number) => Math.max(0, Math.min(1, v)), smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };

export async function createWorld({ canvas, relief, heights, low, assets, hidden, onDraw }: Input): Promise<World> {
  const [reliefImg, heightImg] = await Promise.all([load(relief), load(heights)]);
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  let ratio = Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2);
  gl.setPixelRatio(ratio);
  gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.shadowMap.autoUpdate = false;
  const scene = new Scene(), background = new Color(SEA), fog = new Fog("#16305a", 200, 600);
  scene.background = background; scene.fog = fog;
  const cam = new PerspectiveCamera(30, 1, 0.1, 900);
  const sky = new HemisphereLight("#ffffff", "#5c7db8", 1.95), sun = new DirectionalLight("#fff3df", 2.05);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.camera.near = 1;
  scene.add(sky, sun, sun.target);

  // ---------- Terrain ----------
  const cv = document.createElement("canvas"), hw = (cv.width = heightImg.width), hh = (cv.height = heightImg.height), cx = cv.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(heightImg, 0, 0);
  const px = cx.getImageData(0, 0, hw, hh).data;
  const height = (x: number, z: number) => {
    const u = Math.max(0, Math.min(hw - 1.001, (x / 100 + 0.5) * hw - 0.5)), v = Math.max(0, Math.min(hh - 1.001, (z / 100 / ASPECT + 0.5) * hh - 0.5));
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, at = (a: number, b: number) => px[(b * hw + a) * 4];
    const s = (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
    return (s / 255) ** 2 * 3600 * 0.00072;
  };
  // The ground is flat under each model, so that no hill cuts through it.
  const flat = assets.map((a) => { const [x, z] = toWorld(...a.at); return [x, z, height(x, z)]; });
  const ground = (x: number, z: number) => {
    let y = height(x, z);
    for (const [a, b, h] of flat) { const d = Math.hypot(x - a, z - b); if (d < 6.2) { const q = smooth((d - 3.3) / 2.9); y = Math.max(h - 0.06, 0) * (1 - q) + y * q; } }
    return y;
  };
  const map = new CanvasTexture(reliefImg); map.colorSpace = SRGBColorSpace; map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const cells = low ? 300 : 520, land = new PlaneGeometry(100, 100 * ASPECT, cells, Math.round(cells * ASPECT)).rotateX(-Math.PI / 2);
  {
    const p = land.attributes.position, up = new Float32Array(p.count * 3), tint = new Float32Array(p.count * 4).fill(1);
    for (let i = 0; i < p.count; i++) {
      p.setY(i, ground(p.getX(i), p.getZ(i))); up[i * 3 + 1] = 1;
      // The edge of the terrain melts into the sea: no cut line.
      tint[i * 4 + 3] = smooth(Math.min(50 - Math.abs(p.getX(i)), 50 * ASPECT - Math.abs(p.getZ(i))) / 7);
    }
    land.setAttribute("normal", new Float32BufferAttribute(up, 3)); land.setAttribute("color", new Float32BufferAttribute(tint, 4));
  }
  const earth = new Mesh(land, new MeshLambertMaterial({ map, vertexColors: true, transparent: true })); earth.receiveShadow = true;
  const bedMat = new MeshBasicMaterial({ color: SEA, fog: false }), bed = new Mesh(new PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), bedMat); bed.position.y = -0.05;
  scene.add(earth, bed);

  // ---------- Models and value columns ----------
  const lambert = (color: string) => new MeshLambertMaterial({ color });
  const mats: Record<Material, MeshLambertMaterial | MeshBasicMaterial> = { plaster: lambert("#f6f3ec"), glass: lambert("#2a4676"), light: new MeshBasicMaterial({ color: "#ffd68a" }), water: lambert("#2f74b8"), green: lambert("#8fa58c"), ground: lambert("#e4dccb"), road: lambert("#a9b4c8"), sea: lambert("#1d5a9c") };
  const merge = (xs: BufferGeometry[]) => mergeGeometries(xs.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); return q; }));
  const unit = () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const sites = assets.map((a) => {
    const [x, z] = toWorld(...a.at), y = height(x, z) + 0.02, root = new Group(); root.position.set(x, y, z);
    const t = workshop(); t.disc("plaster", -0.5, 3.05, 0.54); t.disc("ground", 0.035, 2.95, 0.012); BUILD[a.id](t);
    const model = new Group(); model.visible = false;
    for (const k of Object.keys(t.parts) as Material[]) {
      if (!t.parts[k].length) continue;
      const g = merge(t.parts[k]);
      if (k === "road") { // the road stops at the edge of the disc
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const b = Math.min(Math.abs(p.getZ(i)), DISC - 0.01), reach = Math.sqrt(DISC ** 2 - b * b); if (Math.abs(p.getX(i)) > reach) p.setX(i, Math.sign(p.getX(i)) * reach); }
      }
      const m = new Mesh(g, mats[k]); m.castShadow = k === "plaster" || k === "glass" || k === "green"; m.receiveShadow = k !== "light"; model.add(m);
    }
    const column = new Group(), debt = new Mesh(unit(), lambert("#8ea6cf")), equity = new Mesh(unit(), lambert(a.color)); column.add(debt, equity);
    root.add(model, column); scene.add(root);
    return { id: a.id, x, y, z, model, column, debt, equity, h: a.value * 0.115, hDebt: Math.min(a.value, a.debt) * 0.115, near: 0 };
  });
  // From outside: one large circle per region, without building or column.
  const fill = new MeshBasicMaterial({ color: "#c3272f", transparent: true, opacity: 0, depthTest: false }), rim = new MeshBasicMaterial({ color: "#ff6b70", transparent: true, opacity: 0, depthTest: false, side: DoubleSide });
  const zone = new Group(); zone.add(new Mesh(new CircleGeometry(1, 96).rotateX(-Math.PI / 2), fill), new Mesh(new RingGeometry(0.982, 1, 128).rotateX(-Math.PI / 2), rim)); zone.children.forEach((o) => { o.renderOrder = 5; });
  { const [x, z] = toWorld(hidden.region[0], hidden.region[1]); zone.position.set(x, 0.6, z); zone.scale.setScalar(hidden.region[2] / 16.2); } scene.add(zone);

  // ---------- Camera, light and loop ----------
  const now: View = { x: 0, z: 0, d: 120, p: 52, y: 0, ox: 0, oy: 0, columns: 1, outside: 0, night: 0, dawn: 0 }, goal: View = { ...now }, keys = Object.keys(goal) as (keyof View)[];
  let dirty = true, running = true, gone = false, ease = 0.11, drift = 0, turn = 0, W = 1, H = 1, slow = 0, last = 0, frame = 0;
  const c = (q: string) => new Color(q), v3 = new Vector3();
  const tone = { day: c("#ffffff"), night: c("#7f9fe0"), dawn: c("#ffe3cf"), sun: c("#fff3df"), moon: c("#a9c0ff"), sunrise: c("#ffc58f"), sea: c(SEA), seaNight: c("#040b1a"), haze: c("#16305a"), hazeNight: c("#081630"), hazeDawn: c("#4a5a86") };
  const box = canvas.parentElement!;
  const measure = () => { W = Math.max(1, box.clientWidth); H = Math.max(1, box.clientHeight); gl.setSize(W, H, false); cam.aspect = W / H; dirty = true; };
  const aim = () => {
    // Tall, narrow screens need more distance to show the same width.
    const d = now.d * Math.max(1, 1.45 / cam.aspect) ** 0.82, p = (now.p * Math.PI) / 180, y = ((now.y + turn) * Math.PI) / 180;
    const top = Math.min(height(now.x, now.z), 3) + (now.d < 30 ? 0.9 * (1 - now.d / 30) : 0);
    cam.position.set(now.x + Math.sin(y) * Math.cos(p) * d, top + Math.sin(p) * d, now.z + Math.cos(y) * Math.cos(p) * d); cam.lookAt(now.x, top, now.z);
    cam.near = Math.max(0.1, d * 0.05); cam.far = d * 12 + 60; cam.setViewOffset(W, H, -now.ox * W, -now.oy * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    fog.near = d * 1.35; fog.far = d * 4.2 + 40;
  };
  const spot = (near: number): Spot => { v3.project(cam); return [((v3.x + 1) / 2) * W, ((1 - v3.y) / 2) * H, v3.z < 1, near]; };
  const draw = () => {
    aim();
    const n = now.night, a = now.dawn;
    sky.intensity = 1.95 - 1.42 * n - 0.35 * a; sky.color.copy(tone.day).lerp(tone.night, n).lerp(tone.dawn, a * 0.6);
    sun.intensity = 2.05 - 1.72 * n + 0.5 * a; sun.color.copy(tone.sun).lerp(tone.moon, n).lerp(tone.sunrise, a);
    background.copy(tone.sea).lerp(tone.seaNight, n); bedMat.color.copy(background); fog.color.copy(tone.haze).lerp(tone.hazeNight, n).lerp(tone.hazeDawn, a);
    let best: (typeof sites)[number] | null = null;
    const width = Math.max(0.35, Math.min(1.25, now.d / 80)) * 1.25;
    for (const s of sites) {
      const k = (s.near = smooth(clamp((40 - now.d) / 18) * clamp((6 - Math.hypot(s.x - now.x, s.z - now.z)) / 3) * (1 - now.outside)));
      s.model.visible = k > 0.01; s.model.scale.setScalar(0.86 + 0.14 * k); s.model.position.y = -(1 - k) * 2.9;
      const col = now.columns * (1 - k) * (1 - now.outside); s.column.visible = col > 0.01;
      s.debt.scale.set(width, Math.max(0.001, s.hDebt * col), width); s.equity.position.y = s.hDebt * col; s.equity.scale.set(width, Math.max(0.001, (s.h - s.hDebt) * col), width);
      if (k > 0.02 && (!best || k > best.near)) best = s;
    }
    const e = sun.shadow.camera, half = best ? 5 : 56;
    if (best) { sun.position.set(best.x - 9.3, best.y + 9.6, best.z - 5.2); sun.target.position.set(best.x, best.y, best.z); }
    else { sun.position.set(-62, 64, -44); sun.target.position.set(0, 0, 0); }
    e.left = e.bottom = -half; e.right = e.top = half; e.far = best ? 40 : 260; e.updateProjectionMatrix(); sun.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true;
    fill.opacity = 0.3 * now.outside; rim.opacity = now.outside; zone.visible = now.outside > 0.01;
    gl.render(scene, cam);
    const spots = {} as Record<AssetId, Spot>;
    for (const s of sites) { v3.set(s.x, s.y + (s.near > 0.5 ? TOP[s.id] : s.h * now.columns + 0.4), s.z); spots[s.id] = spot(s.near); }
    v3.copy(zone.position);
    onDraw(spots, spot(0), now);
  };
  const loop = (t: number) => {
    if (gone) return;
    frame = requestAnimationFrame(loop);
    if (!running) return;
    const dt = Math.min(60, t - last || 16), k = 1 - (1 - ease) ** (dt / 16.7);
    last = t;
    let moving = false;
    for (const q of keys) { const e = goal[q] - now[q]; if (Math.abs(e) > (q === "d" ? 0.003 * now.d : 0.0015)) { now[q] += e * k; moving = true; } else now[q] = goal[q]; }
    if (drift && slow < 12) { turn = Math.sin(t / 5200) * drift; moving = true; } else if (turn) { turn = Math.abs(turn) < 0.01 ? 0 : turn * 0.9; moving = true; }
    if (!moving && !dirty) return;
    dirty = false; draw();
    if (dt > 45) slow++; else if (slow) slow -= 0.25;
    if (slow > 14 && ratio > 1) { ratio = 1; gl.setPixelRatio(1); measure(); slow = 0; }
  };
  measure();
  const watch = new ResizeObserver(measure); watch.observe(box);
  frame = requestAnimationFrame(loop);

  const at = (id: AssetId) => { const s = sites.find((q) => q.id === id)!; return { x: s.x, z: s.z }; };
  return {
    look(v, immediately) { Object.assign(goal, v); if (immediately) Object.assign(now, goal); dirty = true; },
    place: at, zone: { x: zone.position.x, z: zone.position.z },
    ease(v) { ease = v; }, drift(v) { drift = v; dirty = true; }, active(v) { if (v !== running) { running = v; dirty = true; } },
    dispose() {
      gone = true; cancelAnimationFrame(frame); watch.disconnect();
      scene.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshBasicMaterial).dispose(); } });
      map.dispose(); gl.dispose(); gl.forceContextLoss();
    },
  };
}

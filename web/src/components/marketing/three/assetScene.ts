import * as THREE from "three";
import type { SceneApi } from "./useScene";

/**
 * The sealed asset: an architectural model of a fictional hotel inside its district.
 * At night the building is closed behind brass louvres; as `progress` advances through the four
 * disclosure levels the louvres turn, the veil retracts, the floors separate and day breaks.
 * progress 0 = hero, 1 = level 1, 2 = level 2, 3 = level 3, 4 = level 4.
 */
const FLOORS = 10, FH = 0.46, BW = 4.4, BD = 2.5, FIN = 0.17;
const PODIUM_H = 0.95;

/** Camera angle, distance, height and target height per progress step. */
const VIEWS = [[0.62, 24, 5.2, 3.0], [0.42, 19, 3.4, 3.2], [0.72, 17.5, 5.4, 3.2], [0.98, 20.5, 9.6, 3.9], [0.66, 27.5, 14.2, 5.3]];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

/** Interpolates a list of keyframes (one per progress unit) with eased segments. */
function key(vals: number[], p: number) {
  const i = Math.min(vals.length - 2, Math.max(0, Math.floor(p)));
  const t = clamp01(p - i), e = t * t * (3 - 2 * t);
  return vals[i] + (vals[i + 1] - vals[i]) * e;
}
function keyColor(cols: THREE.Color[], p: number, out: THREE.Color) {
  const i = Math.min(cols.length - 2, Math.max(0, Math.floor(p)));
  const t = clamp01(p - i);
  return out.copy(cols[i]).lerp(cols[i + 1], t * t * (3 - 2 * t));
}
const C = (...hex: string[]) => hex.map((h) => new THREE.Color(h));

/** Background per progress step. Shared with the page so copy and scene change together. */
export const SKY = ["#060e1a", "#07111f", "#0d1c30", "#1a3049", "#e9e7e1"];

export function createAssetScene(canvas: HTMLCanvasElement, opts: { reduced: boolean }): SceneApi {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 160);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  /* ---------------- Studio environment for reflections ---------------- */
  {
    const env = new THREE.Scene();
    const box = new THREE.BoxGeometry(1, 1, 1);
    const wall = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: "#0b1626", side: THREE.BackSide }));
    wall.scale.setScalar(40);
    env.add(wall);
    const soft = (color: string, k: number, pos: [number, number, number], scale: [number, number, number]) => {
      const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }));
      m.position.set(...pos); m.scale.set(...scale); env.add(m);
    };
    soft("#ffdcae", 9, [-16, 6, 8], [0.5, 12, 7]);
    soft("#b9cbe6", 5, [18, 8, 3], [0.5, 12, 6]);
    soft("#ffd9a6", 7, [19, 3, -8], [0.5, 5, 5]);
    soft("#ffffff", 4, [0, 19, 0], [16, 0.5, 10]);
    soft("#ffce93", 5, [3, 3, 19], [5, 5, 0.5]);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = track(pm.fromScene(env, 0.03).texture);
    pm.dispose(); box.dispose();
  }

  const fog = new THREE.Fog("#060e1a", 24, 62);
  scene.fog = fog;
  scene.background = new THREE.Color("#060e1a");

  /* ---------------- Light ---------------- */
  const sun = new THREE.DirectionalLight("#ffffff", 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -13, near: 1, far: 70 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  const hemi = new THREE.HemisphereLight("#9db7dd", "#1b2432", 1);
  const inner = new THREE.PointLight("#ffbf78", 0, 16, 1.6);
  scene.add(sun, sun.target, hemi, inner);

  const uNight = { value: 1 };
  const uTime = { value: 0 };

  /* ---------------- Ground and district ---------------- */
  const groundMat = track(new THREE.MeshStandardMaterial({ color: "#1a2738", roughness: 0.92, metalness: 0, envMapIntensity: 0.25 }));
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(200, 200)), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  const unit = track(new THREE.BoxGeometry(1, 1, 1)); unit.translate(0, 0.5, 0);
  const blockMat = track(new THREE.MeshStandardMaterial({ color: "#25354a", roughness: 0.85, metalness: 0, envMapIntensity: 0.35 }));
  // Lit windows after dark, scored floor lines by day.
  blockMat.onBeforeCompile = (s) => {
    s.uniforms.uNight = uNight;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBL; varying vec3 vBS; varying vec3 vBN; flat varying float vBR;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vBL = position; vBN = normal; vBR = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 4375.85);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vBL; varying vec3 vBS; varying vec3 vBN; flat varying float vBR; uniform float uNight;
      float bh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (abs(vBN.y) < 0.5) {
          bool sx = abs(vBN.x) > 0.5;
          float len = sx ? vBS.z : vBS.x, along = (sx ? vBL.z : vBL.x) + 0.5;
          vec2 n = max(vec2(1.0), floor(vec2(len / 0.17, vBS.y / 0.27)));
          vec2 c = vec2(along, vBL.y) * n; vec2 id = floor(c); vec2 f = fract(c);
          float aa = clamp(1.15 - fwidth(c.x) * 1.5, 0.0, 1.0);
          float w = smoothstep(0.24, 0.28, f.x) * smoothstep(0.76, 0.72, f.x) * smoothstep(0.28, 0.33, f.y) * smoothstep(0.76, 0.71, f.y);
          float rn = bh(id + vBR * 91.0 + (sx ? 17.0 : 0.0) + (vBN.x + vBN.z) * 5.0);
          diffuseColor.rgb *= 1.0 - w * 0.22 * aa;
          totalEmissiveRadiance += w * step(0.87, rn) * uNight * aa * mix(vec3(0.95, 0.60, 0.30), vec3(0.50, 0.58, 0.70), step(0.965, rn)) * (0.10 + 0.40 * bh(id + 3.0));
        }`);
  };
  // Keeps every camera position looking at the asset over the rooftops.
  const clearance = (x: number, z: number) => VIEWS.reduce((lim, [ang, R, y]) => {
    const cx = Math.sin(ang) * R, cz = Math.cos(ang) * R, t = (x * cx + z * cz) / (R * R);
    if (t < 0.12 || t > 1.25) return lim;
    const side = Math.hypot(x - cx * t, z - cz * t);
    return side < 3.4 + t * 3 ? Math.min(lim, 0.35 + y * t * (0.3 + side * 0.03)) : lim;
  }, 99);
  const plinthMat = track(new THREE.MeshStandardMaterial({ color: "#202e42", roughness: 0.95, envMapIntensity: 0.25 }));
  {
    const r = rng(23);
    const blocks: number[][] = [], plinths: number[][] = [];
    const step = 6.4;
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 4; j++) {
      const cx = i * step, cz = j * step * 0.82;
      if (Math.hypot(cx, cz) > 34) continue;
      const own = i === 0 && j === 0;
      plinths.push([cx, cz, step - 1.25, 0.08, step * 0.82 - 1.15]);
      if (own) continue;
      const nx = 2, nz = 2, sx = (step - 1.7) / nx, sz = (step * 0.82 - 1.6) / nz;
      const front = j > 0 && Math.abs(i) < 2; // keep the view to the asset clear
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
        if (r() < 0.12) continue;
        const near = Math.exp(-Math.hypot(cx, cz) / 16);
        let h = 0.7 + r() * 1.7 + (r() < 0.3 ? r() * 3.2 : 0) * (0.5 + near);
        if (front) h = 0.35 + r() * 0.75;
        const w = sx * (0.72 + r() * 0.24), d = sz * (0.72 + r() * 0.24);
        const x = cx + (a - 0.5) * sx, z = cz + (b - 0.5) * sz;
        h = Math.min(h, clearance(x, z));
        blocks.push([x, z, w, h, d]);
        if (h > 2.4 && r() < 0.6) blocks.push([x + w * 0.08, z - d * 0.06, w * 0.6, h + 0.45 + r() * 0.8, d * 0.6]);
      }
    }
    const inst = (data: number[][], mat: THREE.Material, y: number) => {
      const m = new THREE.InstancedMesh(unit, mat, data.length);
      const mt = new THREE.Matrix4();
      data.forEach(([x, z, w, h, d], k) => m.setMatrixAt(k, mt.makeScale(w, h, d).setPosition(x, y, z)));
      m.castShadow = m.receiveShadow = true;
      scene.add(m); disposables.push(m);
    };
    inst(plinths, plinthMat, 0);
    inst(blocks, blockMat, 0.08);
  }

  /* ---------------- The asset ---------------- */
  const asset = new THREE.Group();
  asset.position.y = 0.08;
  scene.add(asset);

  const stone = track(new THREE.MeshStandardMaterial({ color: "#d9d2c4", roughness: 0.7, envMapIntensity: 0.5 }));
  const wallMat = track(new THREE.MeshStandardMaterial({ color: "#efe9dc", roughness: 0.85, envMapIntensity: 0.4 }));
  const coreMat = track(new THREE.MeshStandardMaterial({ color: "#8d8371", roughness: 0.8, envMapIntensity: 0.4 }));
  const brass = track(new THREE.MeshStandardMaterial({ color: "#cfae78", roughness: 0.34, metalness: 0.88, envMapIntensity: 1.25 }));
  const glass = track(new THREE.MeshStandardMaterial({ color: "#9db4c9", roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.22, envMapIntensity: 1.3, depthWrite: false }));
  const lampMat = track(new THREE.MeshBasicMaterial({ color: "#ffc27c", toneMapped: false }));
  const bedMat = track(new THREE.MeshStandardMaterial({ color: "#a98656", roughness: 0.8, envMapIntensity: 0.4 }));

  // Podium: lobby and terrace, always in place
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, parent: THREE.Object3D = asset) => {
    const m = new THREE.Mesh(unit, mat);
    m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
    parent.add(m); return m;
  };
  box(BW + 1.25, 0.1, BD + 1.35, 0, 0, 0, stone);
  box(BW + 0.7, PODIUM_H - 0.22, BD + 0.75, 0, 0.1, 0, glass).castShadow = false;
  box(BW + 1.05, 0.12, BD + 1.15, 0, PODIUM_H - 0.12, 0, stone);
  box(BW - 0.5, 0.03, BD - 0.4, 0, PODIUM_H - 0.17, 0, lampMat).castShadow = false;
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) box(0.05, PODIUM_H - 0.2, 0.05, -BW / 2 - 0.3 + (i * (BW + 0.6)) / 7, 0.1, s * (BD / 2 + 0.42), brass);
  box(BW - 1.4, PODIUM_H - 0.24, 0.9, 0, 0.1, -0.2, bedMat); // reception core
  box(1.3, 0.05, 0.75, 0, 0.62, BD / 2 + 0.85, brass); // entrance canopy

  // Typical floors, instanced: slab, glazing, partitions, corridor, core, beds, ceiling light
  type Part = { mesh: THREE.InstancedMesh; items: { floor: number; m: THREE.Matrix4 }[] };
  const parts: Part[] = [];
  const perFloor = (mat: THREE.Material, list: [number, number, number, number, number, number][], shadow = true, top = false) => {
    const n = FLOORS + (top ? 1 : 0);
    const mesh = new THREE.InstancedMesh(unit, mat, list.length * n);
    const items: Part["items"] = [];
    for (let f = 0; f < n; f++) list.forEach(([w, h, d, x, y, z]) => items.push({ floor: f, m: new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z) }));
    mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false;
    asset.add(mesh); disposables.push(mesh); parts.push({ mesh, items });
    return mesh;
  };
  const wh = FH - 0.07;
  perFloor(stone, [[BW, 0.06, BD, 0, 0, 0]], true, true);
  perFloor(coreMat, [[0.62, wh, 0.5, 0, 0.06, 0]]);
  const rooms = 7, rw = BW / rooms;
  const walls: [number, number, number, number, number, number][] = [];
  const beds: typeof walls = [];
  for (let i = 1; i < rooms; i++) for (const s of [-1, 1]) walls.push([0.025, wh, BD / 2 - 0.24, -BW / 2 + i * rw, 0.06, s * (BD / 4 + 0.09)]);
  for (const s of [-1, 1]) for (const sx of [-1, 1]) walls.push([BW / 2 - 0.36, wh, 0.025, sx * (BW / 4 + 0.13), 0.06, s * 0.17]);
  for (let i = 0; i < rooms; i++) for (const s of [-1, 1]) beds.push([0.2, 0.07, 0.3, -BW / 2 + (i + 0.5) * rw, 0.06, s * 0.52]);
  perFloor(wallMat, walls);
  perFloor(bedMat, beds, false);
  const lamps = perFloor(lampMat, [[BW - 0.3, 0.012, BD - 0.3, 0, FH - 0.03, 0]], false);
  perFloor(glass, [[BW + 0.02, wh, BD + 0.02, 0, 0.06, 0]], false);

  // Brass louvres: closed they form a solid veil, open they stand edge-on
  const H = FLOORS * FH + 0.06;
  type Fin = { x: number; z: number; rot: number; dir: number; o: number; j: number };
  const jr = rng(5);
  const fins: Fin[] = [];
  const off = 0.13;
  const nx = Math.round((BW + 2 * off) / FIN), nz = Math.round((BD + 2 * off) / FIN);
  for (let i = 0; i < nx; i++) for (const s of [-1, 1]) fins.push({ x: -(BW + 2 * off) / 2 + ((i + 0.5) * (BW + 2 * off)) / nx, z: s * (BD / 2 + off), rot: 0, dir: -1, o: i / nx, j: (jr() - 0.5) * 0.07 });
  for (let i = 0; i < nz; i++) for (const s of [-1, 1]) fins.push({ x: s * (BW / 2 + off), z: -(BD + 2 * off) / 2 + ((i + 0.5) * (BD + 2 * off)) / nz, rot: Math.PI / 2, dir: 1, o: i / nz, j: (jr() - 0.5) * 0.07 });
  const finMesh = new THREE.InstancedMesh(unit, brass, fins.length);
  finMesh.castShadow = finMesh.receiveShadow = true; finMesh.frustumCulled = false;
  asset.add(finMesh); disposables.push(finMesh);
  const cap = box(BW + 2 * off + 0.16, 0.07, BD + 2 * off + 0.16, 0, PODIUM_H + H, 0, brass);

  // Rooftop: pool deck and pergola, revealed once the veil is gone
  const roof = new THREE.Group(); asset.add(roof);
  const water = track(new THREE.MeshStandardMaterial({ color: "#3f7f93", roughness: 0.06, metalness: 0.1, envMapIntensity: 1.4 }));
  box(1.7, 0.05, 0.75, -0.85, 0, 0.35, water, roof);
  box(1.1, 0.36, 0.9, 1.25, 0, -0.35, wallMat, roof);
  for (let i = 0; i < 9; i++) box(0.04, 0.04, 1.5, 0.5 + i * 0.19, 0.46, 0.15, brass, roof);

  /* ---------------- Street lamps ---------------- */
  const lampGeo = track(new THREE.SphereGeometry(0.045, 8, 6));
  const streetMat = track(new THREE.MeshBasicMaterial({ color: "#ffb25e" }));
  {
    const list: [number, number][] = [];
    for (let i = -4; i <= 4; i++) for (let k = -14; k <= 12; k++) { if (Math.hypot((i + 0.5) * 6.4, k * 2) < 30) list.push([(i + 0.5) * 6.4, k * 2]); if (Math.hypot(k * 2, (i + 0.5) * 5.248) < 30) list.push([k * 2, (i + 0.5) * 5.248]); }
    const m = new THREE.InstancedMesh(lampGeo, streetMat, list.length), t4 = new THREE.Matrix4();
    list.forEach(([x, z], k) => m.setMatrixAt(k, t4.makeTranslation(x, 0.42, z)));
    scene.add(m); disposables.push(m);
  }

  /* ---------------- Keyframes ---------------- */
  const sky = C(...SKY), ambient = C("#8d9bb2", "#8d9bb2", "#9aa9c0", "#b3c0d0", "#e9eef5"), low = C("#161b24", "#161b24", "#1c232e", "#353f4c", "#b9ad99");
  const sunCol = C("#aebfd8", "#aebfd8", "#bccbe0", "#ead9c6", "#ffe6c4");
  const gCol = C("#121a26", "#121a26", "#1a2533", "#36465a", "#c9c3b6"), bCol = C("#1f2a39", "#1f2a39", "#283547", "#4a5a6e", "#e6e1d6"), pCol = C("#182130", "#182130", "#202c3c", "#415167", "#d8d2c5");
  const wallCol = C("#efe9dc", "#efe9dc", "#efe9dc", "#efe9dc", "#ffffff");

  let w = 1, h = 1, target = 0, p = 0, first = true, dpr = 1, slow = 0, lastT = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  const pose = () => {
    // Floors separate at levels 3 and 4
    const spread = key([0, 0, 0, 0.14, 0.42], p);
    for (const { mesh, items } of parts) {
      items.forEach((it, k) => {
        m4.copy(it.m);
        m4.elements[13] += PODIUM_H + it.floor * (FH + spread);
        mesh.setMatrixAt(k, m4);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    // Louvres turn between levels 1 and 2, then sink into the podium one after another
    fins.forEach((f, k) => {
      const turn = smooth(1.05 + f.o * 0.35, 1.6 + f.o * 0.35, p) * 0.62 + smooth(2.0, 2.4, p) * 0.38;
      const sink = smooth(2.2 + f.o * 0.35, 2.6 + f.o * 0.35, p);
      const breathe = p < 1.05 && !opts.reduced ? Math.max(0, Math.sin(uTime.value * 0.55 - f.o * 5.0) - 0.72) * 0.9 : 0;
      q.setFromAxisAngle(up, f.rot + f.dir * (turn * (Math.PI / 2) + breathe) + f.j);
      pos.set(f.x, PODIUM_H, f.z);
      scl.set(FIN * 1.06, Math.max(0.0001, H * (1 - sink)), 0.022);
      finMesh.setMatrixAt(k, m4.compose(pos, q, scl));
    });
    finMesh.instanceMatrix.needsUpdate = true;
    finMesh.visible = p < 2.96;
    cap.position.y = PODIUM_H + H + FLOORS * spread + smooth(2.3, 2.9, p) * 0.5;
    cap.visible = p < 2.9;
    cap.scale.y = 0.07 * (1 - smooth(2.4, 2.9, p)) + 0.0001;
    roof.position.y = PODIUM_H + H + FLOORS * spread; roof.visible = p > 2.45;
  };

  const mood = () => {
    keyColor(sky, p, fog.color); (scene.background as THREE.Color).copy(fog.color);
    keyColor(ambient, p, hemi.color); keyColor(low, p, hemi.groundColor); keyColor(sunCol, p, sun.color);
    keyColor(gCol, p, groundMat.color); keyColor(bCol, p, blockMat.color); keyColor(pCol, p, plinthMat.color); keyColor(wallCol, p, wallMat.color);
    hemi.intensity = key([0.9, 0.95, 1.2, 1.5, 1.15], p);
    sun.intensity = key([1.5, 1.5, 1.7, 2.4, 4.0], p);
    const a = key([2.5, 2.35, 2.0, 1.4, 0.85], p), e = key([0.62, 0.6, 0.62, 0.72, 0.92], p);
    sun.position.set(Math.sin(a) * Math.cos(e) * 30, Math.sin(e) * 30, Math.cos(a) * Math.cos(e) * 30);
    uNight.value = key([1, 1, 0.95, 0.6, 0], p);
    streetMat.visible = p < 3.7;
    inner.intensity = key([5, 5, 6, 5, 0], p);
    inner.position.set(0, 0.55, BD / 2 + 1.1);
    scene.environmentIntensity = key([1.0, 1.05, 1.05, 0.9, 0.6], p);
    const lamp = key([1.0, 1.0, 1.15, 1.0, 0.0], p);
    lampMat.color.set("#ffb768").multiplyScalar(lamp * 0.95 + 0.05);
    lamps.visible = p < 3.75;
    glass.opacity = key([0.24, 0.24, 0.2, 0.12, 0.08], p);
    renderer.toneMappingExposure = key([1.15, 1.2, 1.12, 1.0, 0.86], p);
    fog.near = key([22, 20, 20, 24, 30], p); fog.far = key([56, 54, 54, 60, 62], p);
  };

  const place = () => {
    const mobile = w < 760;
    const ang = key(VIEWS.map((v) => v[0]), p) + pointer.x * 0.05 + (opts.reduced ? 0 : Math.sin(uTime.value * 0.12) * 0.025);
    const far = mobile ? key([1.42, 1.5, 1.6, 1.9, 1.75], p) : 1;
    const R = key(VIEWS.map((v) => v[1]), p) * far;
    fog.near *= far; fog.far *= far; // the haze keeps its distance to the asset
    const y = key(VIEWS.map((v) => v[2]), p) - pointer.y * 0.35;
    const ly = key(VIEWS.map((v) => v[3]), p);
    camera.position.set(Math.sin(ang) * R, y, Math.cos(ang) * R);
    camera.lookAt(0, ly, 0);
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, w < 760 ? 1.5 : 1.75);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (w >= 1024) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    camera.updateProjectionMatrix();
  };

  resize();
  return {
    resize,
    setPointer(x, y) { pointer.tx = x; pointer.ty = y; },
    setProgress(v) { target = v; },
    render(t) {
      // Adapt resolution on slower graphics cards instead of dropping frames
      const dt = t - lastT; lastT = t;
      if (dt > 0.034 && dt < 0.4) slow++; else if (slow > 0) slow -= 0.5;
      if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); slow = 0; }
      uTime.value = t;
      p += (target - p) * (opts.reduced || first ? 1 : Math.min(1, Math.max(0.016, dt) * 6)); first = false;
      if (Math.abs(target - p) < 0.0005) p = target;
      pointer.x += (pointer.tx - pointer.x) * 0.05; pointer.y += (pointer.ty - pointer.y) * 0.05;
      pose(); mood(); place();
      renderer.render(scene, camera);
    },
    dispose() { sun.shadow.map?.dispose(); disposables.forEach((d) => d.dispose()); renderer.dispose(); },
  };
}

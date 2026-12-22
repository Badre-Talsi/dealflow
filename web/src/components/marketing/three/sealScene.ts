import * as THREE from "three";
import type { SceneApi } from "./useScene";

/** A pressed wax seal: relief comes from a height function (irregular rim, struck disc, ring and L mark). */
export function createSealScene(canvas: HTMLCanvasElement, { reduced }: { reduced: boolean }): SceneApi {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 9.2);

  // Studio environment: two softboxes and a rim light
  const env = new THREE.Scene();
  env.background = new THREE.Color("#1c2432");
  const panel = (color: string, k: number, pos: [number, number, number], size: [number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  panel("#ffe9cc", 7, [6, 7, 3], [6, 3]); panel("#bcd0ee", 3, [-9, -2, 2], [2, 8]); panel("#ffcf8f", 4, [2, -8, 1], [7, 1.5]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(env, 0.03);
  scene.environment = envRT.texture;

  const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const band = (d: number, w: number, s = 0.022) => 1 - smooth(w - s, w + s, Math.abs(d));
  const seg = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
    const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  };
  const edge = (a: number) => 1.84 + 0.1 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 5 + 2.1) + 0.035 * Math.sin(a * 9 + 4);
  const height = (r: number, a: number) => {
    const e = edge(a), x = Math.cos(a) * r, y = Math.sin(a) * r;
    let h = 0.34 * Math.sqrt(Math.max(0, 1 - Math.pow(r / e, 6)));             // poured body
    h += 0.17 * smooth(1.3, 1.46, r) * (1 - smooth(1.5, e, r));                 // lip pushed up by the stamp
    h -= 0.12 * (1 - smooth(1.29, 1.35, r));                                    // struck floor
    h += 0.055 * band(r - 1.17, 0.022) + 0.03 * band(r - 1.05, 0.008);          // rings
    const l = Math.min(seg(x, y, -0.3, 0.64, -0.3, -0.58), seg(x, y, -0.3, -0.58, 0.42, -0.58));
    h += 0.085 * (1 - smooth(0.075, 0.12, l));                                  // L
    const bar = Math.max(Math.abs(x) - 0.76, (Math.abs(y - 0.02) - 0.1) * 1.0);
    h += 0.13 * (1 - smooth(-0.012, 0.03, bar));                                // redaction bar
    return h + 0.006 * Math.sin(x * 9 + Math.sin(y * 7)) * smooth(1.35, 1.5, r);
  };
  const R = 260, A = 420, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const wax = new THREE.Color("#7c1d1b"), brass = new THREE.Color("#d9b06c"), c = new THREE.Color();
  for (let i = 0; i <= R; i++) for (let k = 0; k <= A; k++) {
    const a = (k / A) * Math.PI * 2, r = (i / R) * edge(a), x = Math.cos(a) * r, y = Math.sin(a) * r;
    pos.push(x, y, height(r, a));
    const bar = Math.max(Math.abs(x) - 0.76, Math.abs(y - 0.02) - 0.1);
    c.copy(wax).lerp(brass, 1 - smooth(-0.004, 0.016, bar)); col.push(c.r, c.g, c.b);
    if (i < R && k < A) { const p = i * (A + 1) + k; idx.push(p, p + A + 1, p + 1, p + 1, p + A + 1, p + A + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.44, clearcoat: 0.4, clearcoatRoughness: 0.3, metalness: 0.05, side: THREE.DoubleSide });
  const seal = new THREE.Mesh(geo, mat);
  const group = new THREE.Group(); group.add(seal); scene.add(group);
  const key = new THREE.DirectionalLight("#fff0dc", 3.6); key.position.set(5, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight("#8fb2e6", 1.2); rim.position.set(-6, -3, 2); scene.add(rim);

  let px = 0, py = 0, sx = 0, sy = 0;
  const resize = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.position.z = 9.2 * Math.max(1, 0.98 / camera.aspect); camera.updateProjectionMatrix();
  };
  resize();
  return {
    resize,
    setPointer(x, y) { px = x; py = y; },
    render(t) {
      sx += (px - sx) * 0.05; sy += (py - sy) * 0.05;
      const drift = reduced ? 0 : Math.sin(t * 0.45);
      group.rotation.set(-0.42 + sy * 0.18, -0.34 + sx * 0.32 + drift * 0.09, 0.04);
      renderer.render(scene, camera);
    },
    dispose() { geo.dispose(); mat.dispose(); envRT.dispose(); pmrem.dispose(); renderer.dispose(); },
  };
}

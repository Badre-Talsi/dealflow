import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * Sign-in scene: a brushed-metal vault dial built around the Dealflow seal.
 * The rings turn as the visitor types ("key"), the bolts retract on submit ("unlock")
 * and slide back in if sign-in fails ("lock"). Decorative only.
 */
export type VaultSignal = "key" | "unlock" | "lock";

export function createVaultScene(canvas: HTMLCanvasElement, opts: { reduced: boolean }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 17);

  const disposables: { dispose(): void }[] = [envTex, pmrem];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  const brass = track(new THREE.MeshStandardMaterial({ color: "#c9a067", metalness: 1, roughness: 0.32 }));
  const brassDim = track(new THREE.MeshStandardMaterial({ color: "#8a6a3f", metalness: 1, roughness: 0.45 }));
  const steel = track(new THREE.MeshStandardMaterial({ color: "#1d2b40", metalness: 0.9, roughness: 0.38 }));
  const steelDark = track(new THREE.MeshStandardMaterial({ color: "#0e1828", metalness: 0.85, roughness: 0.5 }));
  const paper = track(new THREE.MeshStandardMaterial({ color: "#e9e4da", metalness: 0.6, roughness: 0.3 }));

  const lathe = (pts: [number, number][], seg = 128) =>
    track(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
  const faceUp = (m: THREE.Object3D) => { m.rotation.x = Math.PI / 2; return m; };

  const dial = new THREE.Group();
  scene.add(dial);

  // Outer housing (thick bezel)
  const housing = faceUp(new THREE.Mesh(lathe([[3.55, -0.5], [4.25, -0.5], [4.35, -0.3], [4.35, 0.25], [4.2, 0.4], [3.75, 0.4], [3.55, 0.2]]), steel));
  dial.add(housing);
  const lip = new THREE.Mesh(track(new THREE.TorusGeometry(4.3, 0.045, 12, 160)), brass);
  lip.position.z = 0.33;
  dial.add(lip);

  // Outer ring with graduation ticks
  const outer = new THREE.Group();
  outer.add(faceUp(new THREE.Mesh(lathe([[2.75, -0.2], [3.5, -0.2], [3.5, 0.3], [2.75, 0.3]]), steelDark)));
  const tickGeo = track(new THREE.BoxGeometry(0.03, 0.18, 0.04));
  const ticks = new THREE.InstancedMesh(tickGeo, brass, 120);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const major = i % 10 === 0, mid = i % 5 === 0;
    const len = major ? 2.4 : mid ? 1.6 : 1;
    pos.set(Math.sin(a) * (3.32 - 0.09 * (len - 1)), Math.cos(a) * (3.32 - 0.09 * (len - 1)), 0.32);
    q.setFromAxisAngle(zAxis, -a);
    s.set(major ? 1.8 : 1, len, 1);
    ticks.setMatrixAt(i, m4.compose(pos, q, s));
  }
  outer.add(ticks);
  dial.add(outer);

  // Middle ring: knurled grip
  const middle = new THREE.Group();
  middle.add(faceUp(new THREE.Mesh(lathe([[1.95, -0.1], [2.65, -0.1], [2.68, 0.5], [2.55, 0.62], [2.0, 0.62], [1.95, 0.5]]), steel)));
  const gripGeo = track(new THREE.BoxGeometry(0.06, 0.12, 0.5));
  const grips = new THREE.InstancedMesh(gripGeo, steelDark, 72);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    pos.set(Math.sin(a) * 2.68, Math.cos(a) * 2.68, 0.25);
    q.setFromAxisAngle(zAxis, -a);
    grips.setMatrixAt(i, m4.compose(pos, q, s.set(1, 1, 1)));
  }
  middle.add(grips);
  const notch = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.42, 0.08)), brass);
  notch.position.set(0, 2.3, 0.64);
  middle.add(notch);
  dial.add(middle);

  // Inner face with the seal
  const inner = new THREE.Group();
  inner.add(faceUp(new THREE.Mesh(lathe([[0, 0.45], [1.85, 0.45], [1.92, 0.38], [1.92, 0.0], [0, 0.0]]), steelDark)));
  const sealRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.55, 0.05, 12, 120)), paper);
  sealRing.position.z = 0.48;
  inner.add(sealRing);
  const sealRing2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.3, 0.018, 8, 120)), brassDim);
  sealRing2.position.z = 0.47;
  inner.add(sealRing2);
  // The "D": stroke built from an outer and inner D outline.
  const unit = 0.11; // logo units (32px viewBox) -> world
  const dShape = (x0: number, y0: number, y1: number) => {
    const r = (y1 - y0) / 2;
    const sh = new THREE.Shape();
    sh.moveTo(x0, y0);
    sh.lineTo(16.2, y0);
    sh.absarc(16.2, (y0 + y1) / 2, r, -Math.PI / 2, Math.PI / 2, false);
    sh.lineTo(x0, y1);
    sh.lineTo(x0, y0);
    return sh;
  };
  const outerD = dShape(9.95, 7.45, 24.55);
  const innerD = dShape(12.05, 9.55, 22.45);
  outerD.holes.push(new THREE.Path(innerD.getPoints(48).reverse()));
  const dGeo = track(new THREE.ExtrudeGeometry(outerD, { depth: 1.2, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.18, bevelSegments: 3, curveSegments: 48 }));
  dGeo.translate(-16, -16, 0);
  dGeo.scale(unit, -unit, unit);
  const dMesh = new THREE.Mesh(dGeo, paper);
  dMesh.position.z = 0.48;
  inner.add(dMesh);
  const barGeo = track(new THREE.BoxGeometry(17 * unit, 2.8 * unit, 0.24));
  const bar = new THREE.Mesh(barGeo, brass);
  bar.position.z = 0.72;
  inner.add(bar);
  dial.add(inner);

  // Locking bolts
  const bolts = new THREE.Group();
  const boltGeo = track(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 32));
  const boltList: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const b = new THREE.Mesh(boltGeo, brass);
    b.userData.a = a;
    b.rotation.z = -a;
    bolts.add(b);
    boltList.push(b);
  }
  dial.add(bolts);

  // Lights for highlights on top of the environment
  const key = new THREE.DirectionalLight("#ffe2b8", 2.2);
  key.position.set(-6, 7, 9);
  const rim = new THREE.DirectionalLight("#7aa2d6", 1.4);
  rim.position.set(8, -4, 3);
  scene.add(key, rim);

  /* ---------------- State ---------------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let w = 1, h = 1;
  let spinOuter = 0, spinOuterT = 0, spinMiddle = 0, spinMiddleT = 0;
  let open = 0, openT = 0;
  let keyCount = 0;

  const signal = (sig: VaultSignal) => {
    if (sig === "key") {
      keyCount++;
      spinOuterT += (keyCount % 2 ? 1 : -1) * (Math.PI / 30) * 3;
      spinMiddleT -= (keyCount % 2 ? 1 : -1) * (Math.PI / 36) * 2;
    } else if (sig === "unlock") {
      openT = 1;
      spinOuterT += Math.PI * 0.75;
      spinMiddleT -= Math.PI * 0.5;
    } else {
      openT = 0;
      spinOuterT -= Math.PI / 6;
    }
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = 12.5 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.position.z = Math.max(fit / Math.min(1, camera.aspect), 15);
    camera.updateProjectionMatrix();
  };

  const render = (t: number) => {
    const k = opts.reduced ? 1 : 0.08;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    spinOuter += (spinOuterT - spinOuter) * k;
    spinMiddle += (spinMiddleT - spinMiddle) * k;
    open += (openT - open) * (opts.reduced ? 1 : 0.06);

    const idle = opts.reduced ? 0 : t;
    outer.rotation.z = spinOuter + idle * 0.05;
    middle.rotation.z = spinMiddle - idle * 0.03;
    inner.rotation.z = Math.sin(idle * 0.3) * 0.03;
    boltList.forEach((b) => {
      const a = b.userData.a as number;
      const r = 4.3 + 0.25 * (1 - open) - 0.55 * open;
      b.position.set(Math.sin(a) * r, Math.cos(a) * r, 0);
    });
    dial.rotation.y = -0.38 + pointer.x * 0.18 + Math.sin(idle * 0.25) * 0.04;
    dial.rotation.x = 0.16 + pointer.y * 0.12;
    dial.position.z = open * 0.6;
    renderer.render(scene, camera);
  };

  resize();
  return {
    resize,
    render,
    signal,
    setPointer(x: number, y: number) { pointer.tx = x; pointer.ty = y; },
    dispose() {
      disposables.forEach((d) => d.dispose());
      ticks.dispose();
      grips.dispose();
      renderer.dispose();
    },
  };
}

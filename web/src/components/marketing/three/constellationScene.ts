import * as THREE from "three";
import type { SceneApi } from "./useScene";

/**
 * Matching constellation: the asset sits at the centre, the investor universe orbits around it,
 * and the best matches are linked by beams whose brightness follows their score.
 */
export type ConstellationMatch = { name: string; score: number };

/** Colours given as display values (the renderer outputs them untouched). */
const lin = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
const BG = lin("#060e1a");
const toneOf = (s: number) => lin(s >= 85 ? "#3fbf8f" : s >= 70 ? "#e0b67c" : "#7f8ea3");

function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
}

export function createConstellationScene(
  canvas: HTMLCanvasElement,
  opts: { reduced: boolean; labelsRoot: HTMLElement | null; matches: ConstellationMatch[] },
): SceneApi & { focus(i: number | null): void } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(BG, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 1.5, 15);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const uTime = { value: 0 };

  const world = new THREE.Group();
  scene.add(world);

  /* Asset at the centre */
  const core = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.75, 0)), track(new THREE.MeshBasicMaterial({ color: lin("#d9ae73"), wireframe: false })));
  const coreWire = new THREE.LineSegments(track(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.15, 0))), track(new THREE.LineBasicMaterial({ color: lin("#e0b67c"), transparent: true, opacity: 0.55 })));
  world.add(core, coreWire);

  /* Orbit rings */
  const ringMat = track(new THREE.LineBasicMaterial({ color: lin("#34496a"), transparent: true, opacity: 0.8 }));
  [3, 4.6, 6.2].forEach((r, i) => {
    const pts = new THREE.EllipseCurve(0, 0, r, r).getPoints(160).map((p) => new THREE.Vector3(p.x, 0, p.y));
    const ring = new THREE.LineLoop(track(new THREE.BufferGeometry().setFromPoints(pts)), ringMat);
    ring.rotation.x = 0.25 * (i - 1);
    ring.rotation.z = 0.18 * i;
    world.add(ring);
  });

  /* Investor universe (points) */
  const r = rng(5);
  const count = 160;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const rad = 3 + r() * 4.2, th = r() * Math.PI * 2, ph = (r() - 0.5) * 1.2;
    pos.set([Math.cos(th) * Math.cos(ph) * rad, Math.sin(ph) * rad * 0.7, Math.sin(th) * Math.cos(ph) * rad], i * 3);
  }
  const pg = track(new THREE.BufferGeometry());
  pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pointsMat = track(new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uPx; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = uPx * 34.0 / -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.1,d); gl_FragColor=vec4(vec3(0.55,0.65,0.8)*a*0.55,1.0); }`,
  }));
  world.add(new THREE.Points(pg, pointsMat));

  /* Featured matches */
  type Node = { mesh: THREE.Mesh; beam: THREE.ShaderMaterial; pos: THREE.Vector3; label?: HTMLElement; score: number; hi: number };
  const nodes: Node[] = [];
  const nodeGeo = track(new THREE.SphereGeometry(0.2, 24, 16));
  const anchors = [new THREE.Vector3(3.2, 2.2, 1.4), new THREE.Vector3(-4.0, -1.4, 1.8), new THREE.Vector3(1.6, -2.6, -4.4)];
  opts.matches.slice(0, 3).forEach((m, i) => {
    const p = anchors[i].clone().setLength(2.6 + (100 - m.score) / 12);
    const color = toneOf(m.score);
    const mesh = new THREE.Mesh(nodeGeo, track(new THREE.MeshBasicMaterial({ color })));
    mesh.position.copy(p);
    world.add(mesh);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), p.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.9, 0)), p);
    const beam = track(new THREE.ShaderMaterial({
      uniforms: { uTime, uColor: { value: color }, uStrength: { value: m.score / 100 }, uHi: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime; uniform vec3 uColor; uniform float uStrength; uniform float uHi; varying vec2 vUv;
        void main(){
          float d = fract(vUv.x - uTime * (0.25 + uStrength * 0.3));
          float pulse = smoothstep(0.82, 1.0, d);
          float a = (0.12 + pulse * 0.9) * pow(uStrength, 1.6) * (1.0 + uHi * 1.6);
          gl_FragColor = vec4(uColor * a, 1.0);
        }`,
    }));
    world.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 48, 0.03 + (m.score / 100) * 0.03, 8, false)), beam));
    const node: Node = { mesh, beam, pos: p, score: m.score, hi: 0 };
    if (opts.labelsRoot) {
      const el = document.createElement("div");
      el.className = "constellation-label";
      const sc = document.createElement("b"); sc.textContent = String(m.score); sc.style.color = `#${color.getHexString()}`;
      const nm = document.createElement("span"); nm.textContent = m.name;
      el.append(sc, nm);
      opts.labelsRoot.appendChild(el);
      node.label = el;
    }
    nodes.push(node);
  });

  let w = 1, h = 1, focused: number | null = null;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const v = new THREE.Vector3();

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width); h = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 1 ? 17 : 12.5;
    camera.updateProjectionMatrix();
    pointsMat.uniforms.uPx.value = dpr;
  };

  const render = (t: number) => {
    uTime.value = opts.reduced ? 0 : t;
    pointer.x += (pointer.tx - pointer.x) * 0.05; pointer.y += (pointer.ty - pointer.y) * 0.05;
    world.rotation.y = (opts.reduced ? 0.3 : t * 0.08) + pointer.x * 0.35;
    world.rotation.x = 0.12 + pointer.y * 0.15;
    core.rotation.y = opts.reduced ? 0.4 : t * 0.5;
    coreWire.rotation.y = opts.reduced ? 0.2 : -t * 0.3;
    camera.lookAt(0, 0, 0);
    world.updateMatrixWorld();
    nodes.forEach((n, i) => {
      const target = focused === null ? 0 : focused === i ? 1 : -0.6;
      n.hi += (target - n.hi) * 0.12;
      n.beam.uniforms.uHi.value = n.hi;
      n.mesh.scale.setScalar(1 + Math.max(0, n.hi) * 0.6 + (opts.reduced ? 0 : Math.sin(t * 2 + i) * 0.08));
      if (n.label) {
        v.copy(n.pos).applyMatrix4(world.matrixWorld).project(camera);
        const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
        const flip = x > w * 0.62;
        n.label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)${flip ? " translateX(calc(-100% - 24px))" : ""}`;
        n.label.style.opacity = String(focused === null || focused === i ? 1 : 0.35);
      }
    });
    renderer.render(scene, camera);
  };

  resize();
  return {
    resize, render,
    setPointer(x, y) { pointer.tx = x; pointer.ty = y; },
    focus(i) { focused = i; },
    dispose() { nodes.forEach((n) => n.label?.remove()); disposables.forEach((d) => d.dispose()); renderer.dispose(); },
  };
}

import * as THREE from "three";
import type { SceneApi } from "./useScene";

/**
 * "Deal corridor": the eight stages of an operation as gates along a lit track.
 * Each gate is closed by two sealed sliding doors that part as the deal (a brass orb) reaches them;
 * passed gates stay open and lit.
 */
export type CorridorStage = { k: string; title: string; soon?: boolean };

/** Colours given as display values (the renderer outputs them untouched). */
const lin = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
const BG = lin("#060e1a");
const BRASS = lin("#e0b67c");
const DIM = lin("#34496a");
const SOON = lin("#3a4a60");

export function createCorridorScene(
  canvas: HTMLCanvasElement,
  opts: { reduced: boolean; labelsRoot: HTMLElement | null; stages: CorridorStage[]; soonLabel: string },
): SceneApi {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setClearColor(BG, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 10, 46);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  const N = opts.stages.length;
  const gap = 6.5;
  const pts: THREE.Vector3[] = [];
  for (let i = -1; i <= N; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.75) * 2.6, 0, -i * gap));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const tAt = (g: number) => (g + 1) / (N + 1); // gate index -> curve parameter

  const uniforms = { uTime: { value: 0 }, uHead: { value: 0 } };

  /* Floor grid */
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(200, 200)),
    track(new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `
        varying vec3 vW; varying float vD;
        float line(float c, float w){ float f=abs(fract(c-0.5)-0.5); float aa=fwidth(c); return 1.0-smoothstep(w,w+aa*1.2,f); }
        void main(){
          vec2 p = vW.xz / 1.3;
          float g = max(line(p.x,0.012), line(p.y,0.012));
          vec3 col = vec3(0.028,0.050,0.086) + g*vec3(0.07,0.10,0.15);
          float fog = smoothstep(10.0, 46.0, vD);
          gl_FragColor = vec4(mix(col, vec3(0.0235,0.055,0.102), fog), 1.0);
        }`,
    })),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  /* Track */
  const trackMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(curve, 400, 0.035, 6, false)),
    track(new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `
        uniform float uHead; uniform float uTime; varying vec2 vUv; varying float vD;
        void main(){
          float done = step(vUv.x, uHead);
          float pulse = exp(-pow((vUv.x - uHead) * 60.0, 2.0));
          float dash = step(0.5, fract(vUv.x * 160.0 - uTime * 0.6));
          vec3 col = mix(vec3(0.17,0.25,0.36) * (0.5 + 0.5*dash), vec3(0.88,0.71,0.48), done) + pulse * vec3(1.0,0.85,0.6);
          float fog = smoothstep(10.0, 46.0, vD);
          gl_FragColor = vec4(mix(col, vec3(0.0235,0.055,0.102), fog), 1.0);
        }`,
    })),
  );
  trackMesh.position.y = 0.02;
  scene.add(trackMesh);

  /* Gates */
  const barGeoV = track(new THREE.BoxGeometry(0.045, 4.2, 0.045));
  const barGeoH = track(new THREE.BoxGeometry(3.345, 0.045, 0.045));
  const portalGeo = track(new THREE.PlaneGeometry(3.3, 4.1));
  const padGeo = track(new THREE.BoxGeometry(3.6, 0.03, 0.5));
  const leafGeo = track(new THREE.PlaneGeometry(1.6, 4.05));
  const makeLeaf = (sideSign: number, uOpen: { value: number }, uOn: { value: number }) => track(new THREE.ShaderMaterial({
    uniforms: { uOpen, uOn, uSide: { value: sideSign } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `
      uniform float uOpen; uniform float uOn; uniform float uSide; varying vec2 vUv; varying float vD;
      float ln(float d, float w){ float a=fwidth(d); return 1.0-smoothstep(w, w+a*1.5, abs(d)); }
      void main(){
        // Distance to the seam between both doors, in world units
        float x = (uSide > 0.0 ? vUv.x : 1.0 - vUv.x) * 1.6;
        float y = (vUv.y - 0.5) * 4.05;
        float rr = length(vec2(x, y));
        vec3 brass = vec3(0.90, 0.70, 0.44);
        vec3 base = mix(vec3(0.050,0.082,0.130), vec3(0.085,0.125,0.185), vUv.y) + 0.025 * smoothstep(0.75, 0.0, abs(fract(x*1.25+y*0.22)-0.5));
        float ribs = ln(fract(x / 0.2) - 0.5, 0.012) * 0.16 * step(0.72, rr);
        float border = max(max(ln(vUv.y - 0.012, 0.004), ln(vUv.y - 0.988, 0.004)), max(ln(x - 0.02, 0.012), ln(x - 1.58, 0.012)));
        float ring = max(ln(rr - 0.62, 0.016), ln(rr - 0.52, 0.007));
        float bar = step(abs(y), 0.055) * step(x, 0.44);
        vec3 metal = mix(vec3(0.42,0.52,0.66), brass, max(uOn, 0.55));
        vec3 col = base + ribs * vec3(0.35,0.45,0.6);
        col = mix(col, metal, clamp(border * 0.7 + ring + bar, 0.0, 1.0));
        col += brass * exp(-x * 3.2) * uOn * 0.38;
        float a = mix(0.94, 0.30, uOpen);
        float fog = smoothstep(10.0, 46.0, vD);
        gl_FragColor = vec4(mix(col, vec3(0.0235,0.055,0.102), fog), a);
      }`,
  }));
  type Gate = { leaves: THREE.Mesh[]; uOpen: { value: number }; uNear: { value: number }; group: THREE.Group; mat: THREE.MeshBasicMaterial; portal: THREE.ShaderMaterial; on: number; soon: boolean; label?: HTMLElement; top: THREE.Vector3 };
  const gates: Gate[] = [];
  opts.stages.forEach((s, i) => {
    const t = tAt(i);
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const group = new THREE.Group();
    group.position.copy(p);
    group.rotation.y = Math.atan2(tan.x, tan.z);
    const mat = track(new THREE.MeshBasicMaterial({ color: s.soon ? SOON : DIM }));
    const l = new THREE.Mesh(barGeoV, mat); l.position.set(-1.65, 2.1, 0);
    const r = new THREE.Mesh(barGeoV, mat); r.position.set(1.65, 2.1, 0);
    const top = new THREE.Mesh(barGeoH, mat); top.position.set(0, 4.2, 0);
    const pad = new THREE.Mesh(padGeo, mat); pad.position.set(0, 0.03, 0);
    const portal = track(new THREE.ShaderMaterial({
      uniforms: { uOn: { value: 0 }, uTime: uniforms.uTime, uSoon: { value: s.soon ? 1 : 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uOn; uniform float uTime; uniform float uSoon; varying vec2 vUv;
        void main(){
          vec2 d = min(vUv, 1.0 - vUv);
          float edge = exp(-min(d.x, d.y) * 16.0);
          float scan = exp(-pow((vUv.y - fract(uTime * 0.25)) * 30.0, 2.0)) * 0.25;
          float idle = edge * 0.08 + scan * 0.15;
          vec3 brass = vec3(0.95, 0.72, 0.42);
          vec3 cool = vec3(0.35, 0.48, 0.66);
          vec3 col = mix(cool * idle * (1.0 - uSoon * 0.5), brass * (edge * 0.5 + 0.035 + scan * 0.6), uOn);
          gl_FragColor = vec4(col, 1.0);
        }`,
    }));
    const portalMesh = new THREE.Mesh(portalGeo, portal);
    portalMesh.position.set(0, 2.1, 0);
    const uOpen = { value: 0 }, uNear = { value: 0 };
    const leaves = [-1, 1].map((sd) => {
      const m = new THREE.Mesh(leafGeo, makeLeaf(sd, uOpen, uNear));
      m.position.set(sd * 0.8, 2.1, 0); m.renderOrder = 2;
      return m;
    });
    group.add(l, r, top, pad, portalMesh, ...leaves);
    scene.add(group);
    const gate: Gate = { leaves, uOpen, uNear, group, mat, portal, on: 0, soon: !!s.soon, top: new THREE.Vector3() };
    gate.top.copy(p).add(new THREE.Vector3(0, 4.55, 0));
    if (opts.labelsRoot) {
      const el = document.createElement("div");
      el.className = "corridor-label";
      const k = document.createElement("span"); k.className = "corridor-label-k"; k.textContent = s.k;
      const tt = document.createElement("span"); tt.textContent = s.title;
      el.append(k, tt);
      if (s.soon) { const so = document.createElement("span"); so.className = "corridor-label-soon"; so.textContent = opts.soonLabel; el.append(so); }
      opts.labelsRoot.appendChild(el);
      gate.label = el;
    }
    gates.push(gate);
  });

  /* Closing seal at the end of the track */
  const seal = new THREE.Group();
  const endP = curve.getPoint(1), endT = curve.getTangent(1);
  seal.position.set(endP.x, 2.4, endP.z);
  seal.rotation.y = Math.atan2(endT.x, endT.z);
  const sealMat = track(new THREE.MeshBasicMaterial({ color: BRASS, transparent: true, opacity: 0.25 }));
  const sealRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.9, 0.05, 12, 120)), sealMat);
  const sealRing2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.55, 0.02, 8, 120)), sealMat);
  seal.add(sealRing, sealRing2);
  scene.add(seal);

  /* The deal orb */
  const orb = new THREE.Mesh(
    track(new THREE.IcosahedronGeometry(0.32, 4)),
    track(new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.0-max(dot(vN,vV),0.0),2.0); vec3 c=mix(vec3(0.95,0.75,0.45), vec3(1.0,0.95,0.85), f); gl_FragColor=vec4(c,1.0); }`,
    })),
  );
  scene.add(orb);
  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,214,150,0.9)"); grd.addColorStop(0.25, "rgba(230,175,100,0.35)"); grd.addColorStop(1, "rgba(230,175,100,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    return track(new THREE.CanvasTexture(c));
  })();
  const glow = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
  glow.scale.setScalar(3.2);
  scene.add(glow);
  const floorGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(5, 5)), track(new THREE.MeshBasicMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 })));
  floorGlow.rotation.x = -Math.PI / 2;
  scene.add(floorGlow);

  /* State */
  let w = 1, h = 1, progress = 0, shown = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), v = new THREE.Vector3();
  let first = true;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 760 ? 55 : 42;
    if (w >= 1024) camera.setViewOffset(w, h, -w * 0.24, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };

  const render = (time: number) => {
    uniforms.uTime.value = opts.reduced ? 0 : time;
    pointer.x += (pointer.tx - pointer.x) * 0.05; pointer.y += (pointer.ty - pointer.y) * 0.05;
    shown += (progress - shown) * (opts.reduced || first ? 1 : 0.09);
    const g = shown * N - 0.5; // -0.5 .. N-0.5 in gate units
    const t = THREE.MathUtils.clamp(tAt(g), 0.001, 0.999);
    uniforms.uHead.value = t;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const bob = opts.reduced ? 0 : Math.sin(time * 2) * 0.08;
    orb.position.set(p.x, 1.25 + bob, p.z);
    glow.position.copy(orb.position);
    floorGlow.position.set(p.x, 0.03, p.z);

    const side = new THREE.Vector3(tan.z, 0, -tan.x).normalize();
    const desired = p.clone().addScaledVector(tan, -6.5).addScaledVector(side, (w < 760 ? -3 : -6.5) + pointer.x * 1.2).add(new THREE.Vector3(0, 6.2 - pointer.y * 0.8, 0));
    const target = p.clone().addScaledVector(tan, 5).add(new THREE.Vector3(0, 1.2, 0));
    if (first) { camPos.copy(desired); look.copy(target); first = false; }
    camPos.lerp(desired, opts.reduced ? 1 : 0.08);
    look.lerp(target, opts.reduced ? 1 : 0.08);
    camera.position.copy(camPos);
    camera.lookAt(look);

    gates.forEach((gt, i) => {
      const passed = g >= i - 0.02 ? 1 : 0;
      gt.on += (passed - gt.on) * (opts.reduced ? 1 : 0.1);
      gt.portal.uniforms.uOn.value = gt.on;
      // Doors part while the deal approaches and are fully open before it crosses
      const o = THREE.MathUtils.smoothstep(g, i - 0.78, i - 0.22);
      gt.uOpen.value = o;
      gt.uNear.value = THREE.MathUtils.smoothstep(g, i - 1.2, i - 0.5);
      gt.leaves[0].position.x = -0.8 - o * 1.52; gt.leaves[1].position.x = 0.8 + o * 1.52;
      gt.mat.color.copy(gt.soon ? SOON : DIM).lerp(BRASS, gt.on * (gt.soon ? 0.6 : 1));
      if (gt.label) {
        v.copy(gt.top).project(camera);
        const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
        const dist = camera.position.distanceTo(gt.top);
        const vis = v.z < 1 && x > -80 && x < w + 80 && y > -40 && y < h && dist < 34;
        gt.label.style.opacity = vis ? String(Math.min(1, (34 - dist) / 10)) : "0";
        gt.label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        gt.label.classList.toggle("is-on", passed === 1);
      }
    });
    const closed = THREE.MathUtils.clamp((g - (N - 1)) / 0.5, 0, 1);
    sealMat.opacity = 0.2 + closed * 0.8;
    sealRing.rotation.z = (opts.reduced ? 0 : time * 0.3) + closed * Math.PI;
    sealRing2.rotation.y = closed * Math.PI;
    renderer.render(scene, camera);
  };

  resize();
  return {
    resize,
    render,
    setPointer(x, y) { pointer.tx = x; pointer.ty = y; },
    setProgress(p) { progress = THREE.MathUtils.clamp(p, 0, 1); },
    dispose() {
      gates.forEach((g) => g.label?.remove());
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}

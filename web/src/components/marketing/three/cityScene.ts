import * as THREE from "three";

/**
 * Dealflow hero scene (WebGL). A night-time architectural model of a city:
 * dark volumes with lit windows, a sweeping "origination" scan across the ground and
 * a few brass-lit off-market assets linked by animated deal-flow arcs.
 * Everything shown is fictional and decorative.
 */
export type CityOptions = {
  reduced: boolean;
  labelsRoot?: HTMLElement | null;
  labels?: string[];
  onFrame?: (fps: number) => void;
};

type Building = { x: number; z: number; w: number; d: number; h: number; hot: number; seed: number; delay: number };

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function buildCity(cols: number, rows: number): Building[] {
  const r = rng(11);
  const out: Building[] = [];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (i % 5 === 4 || j % 4 === 3) continue; // streets
      if (r() < 0.08) continue; // plazas
      const x = (i - cols / 2 + 0.5) * 1.05;
      const z = (j - rows / 2 + 0.5) * 1.05;
      const dist = Math.hypot(x / (cols * 0.5), z / (rows * 0.5));
      const centre = Math.max(0, 1 - dist);
      let h = 0.35 + r() * 1.1 + Math.pow(centre, 1.8) * (1.2 + r() * 5.6);
      if (r() < 0.04 && centre > 0.45) h += 2 + r() * 2.2; // landmark towers
      const w = 0.62 + r() * 0.24;
      const d = 0.62 + r() * 0.24;
      out.push({ x, z, w, d, h, hot: 0, seed: r() * 100, delay: dist * 1.4 + r() * 0.35 });
    }
  }
  // Off-market assets: mid-rise buildings near the centre, spread around.
  const candidates = out
    .map((b, idx) => ({ b, idx, s: b.h * (1 - Math.hypot(b.x, b.z) / 18) }))
    .filter((c) => c.b.h > 2.2 && c.b.h < 9 && Math.hypot(c.b.x, c.b.z) < 9)
    .sort((a, b) => b.s - a.s);
  const chosen: Building[] = [];
  for (const c of candidates) {
    if (chosen.every((o) => Math.hypot(o.x - c.b.x, o.z - c.b.z) > 3.2)) chosen.push(c.b);
    if (chosen.length === 5) break;
  }
  chosen.forEach((b) => (b.hot = 1));
  return out;
}

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

/** Colours given as display values (the renderer outputs them untouched). */
const lin = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
const FOG = lin("#060e1a");

export function createCityScene(canvas: HTMLCanvasElement, opts: CityOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(FOG, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders write display-ready colours

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  let mobile = false;
  const city = () => (mobile ? buildCity(17, 15) : buildCity(31, 22));
  let buildings = city();

  const uniforms = {
    uTime: { value: 0 },
    uGrow: { value: opts.reduced ? 99 : 0 },
    uFog: { value: new THREE.Vector3(FOG.r, FOG.g, FOG.b) },
    uFogDensity: { value: 0.03 },
  };

  /* ---------------- Buildings (instanced) ---------------- */
  const boxGeo = track(new THREE.BoxGeometry(1, 1, 1));
  boxGeo.translate(0, 0.5, 0);
  const buildingMat = track(
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec3 aSize;
        attribute float aHot;
        attribute float aSeed;
        attribute float aDelay;
        uniform float uGrow;
        varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal; varying vec3 vSize;
        varying float vHot; varying float vSeed; varying float vDepth; varying float vRise;
        void main() {
          float rise = clamp((uGrow - aDelay) / 1.1, 0.0, 1.0);
          rise = 1.0 - pow(1.0 - rise, 3.0);
          vec3 p = position;
          p.y *= max(rise, 0.002);
          vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
          vWorld = world.xyz;
          vNormal = normal;
          vLocal = position;
          vSize = vec3(aSize.x, aSize.y * max(rise, 0.002), aSize.z);
          vHot = aHot; vSeed = aSeed; vRise = rise;
          vec4 mv = viewMatrix * world;
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform vec3 uFog; uniform float uFogDensity;
        varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal; varying vec3 vSize;
        varying float vHot; varying float vSeed; varying float vDepth; varying float vRise;
        ${NOISE}
        void main() {
          vec3 n = normalize(vNormal);
          float isTop = step(0.5, abs(n.y));
          bool sideX = abs(n.x) > 0.5;
          float faceW = sideX ? vSize.z : vSize.x;
          float u = sideX ? (vLocal.z + 0.5) * vSize.z : (vLocal.x + 0.5) * vSize.x;
          float y = vLocal.y * vSize.y;

          vec3 L = normalize(vec3(-0.55, 0.75, 0.4));
          float diff = max(dot(n, L), 0.0);
          vec3 col = mix(vec3(0.030, 0.052, 0.090), vec3(0.085, 0.125, 0.185), diff);
          col *= mix(0.55, 1.0, smoothstep(0.0, 5.0, vWorld.y));

          // windows
          vec2 cell = vec2(u / 0.15, y / 0.24);
          vec2 id = floor(cell);
          vec2 f = fract(cell);
          float win = step(0.25, f.x) * step(f.x, 0.75) * step(0.32, f.y) * step(f.y, 0.78);
          float rnd = hash(id + vec2(vSeed * 13.7, vSeed * 3.1) + n.xz * 7.3);
          float lit = step(0.80 - vHot * 0.38, rnd);
          float blink = step(0.5, fract(rnd * 9.0 + uTime * 0.04 * (0.4 + rnd)));
          lit *= mix(1.0, blink, step(0.93, rnd));
          float inFace = step(0.1, u) * step(u, faceW - 0.1) * step(0.18, y) * step(y, vSize.y - 0.14);
          vec3 cool = vec3(0.62, 0.70, 0.80) * (0.20 + 0.25 * rnd);
          vec3 warm = vec3(1.0, 0.76, 0.45) * (0.55 + 0.35 * rnd);
          vec3 winCol = mix(rnd > 0.9 ? warm * 0.45 : cool, warm, vHot);
          col += (1.0 - isTop) * win * inFace * (lit * winCol + (1.0 - lit) * vec3(0.012, 0.022, 0.04));

          // architectural edges
          vec2 e2 = isTop > 0.5
            ? vec2(min((vLocal.x + 0.5) * vSize.x, (0.5 - vLocal.x) * vSize.x), min((vLocal.z + 0.5) * vSize.z, (0.5 - vLocal.z) * vSize.z))
            : vec2(min(u, faceW - u), min(y, vSize.y - y));
          float ed = min(e2.x, e2.y);
          float aa = fwidth(ed);
          float edge = 1.0 - smoothstep(0.008, 0.008 + aa * 1.5, ed);
          vec3 edgeCol = mix(vec3(0.36, 0.46, 0.60), vec3(0.95, 0.74, 0.46), vHot);
          col = mix(col, edgeCol, edge * mix(0.45, 0.95, vHot));

          // off-market assets glow from within
          col += vHot * vec3(0.72, 0.52, 0.28) * (0.10 + 0.12 * smoothstep(0.0, vSize.y, y));
          col += vHot * isTop * vec3(0.55, 0.40, 0.22) * 0.25;

          // origination scan
          float rad = length(vWorld.xz);
          float wave = mod(uTime * 3.2, 46.0) - 4.0;
          float band = exp(-pow((rad - wave) * 1.4, 2.0));
          col += band * vec3(0.78, 0.60, 0.36) * (0.12 + edge * 0.6);

          float fogF = 1.0 - exp(-pow(uFogDensity * vDepth, 2.0));
          col = mix(col, uFog, clamp(fogF, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  let mesh: THREE.InstancedMesh | null = null;

  const buildMesh = () => {
    if (mesh) {
      scene.remove(mesh);
      mesh.dispose();
    }
    const n = buildings.length;
    const m = new THREE.InstancedMesh(boxGeo, buildingMat, n);
    const size = new Float32Array(n * 3), hot = new Float32Array(n), seed = new Float32Array(n), delay = new Float32Array(n);
    const mat = new THREE.Matrix4();
    buildings.forEach((b, i) => {
      mat.makeScale(b.w, b.h, b.d).setPosition(b.x, 0, b.z);
      m.setMatrixAt(i, mat);
      size.set([b.w, b.h, b.d], i * 3);
      hot[i] = b.hot; seed[i] = b.seed; delay[i] = b.delay;
    });
    m.geometry = boxGeo.clone();
    m.geometry.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 3));
    m.geometry.setAttribute("aHot", new THREE.InstancedBufferAttribute(hot, 1));
    m.geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 1));
    m.geometry.setAttribute("aDelay", new THREE.InstancedBufferAttribute(delay, 1));
    m.frustumCulled = false;
    scene.add(m);
    mesh = m;
  };

  /* ---------------- Ground ---------------- */
  const ground = new THREE.Mesh(
    track(new THREE.PlaneGeometry(220, 220)),
    track(
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: /* glsl */ `
          varying vec3 vWorld; varying float vDepth;
          void main() {
            vec4 w = modelMatrix * vec4(position, 1.0);
            vWorld = w.xyz;
            vec4 mv = viewMatrix * w;
            vDepth = -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uFog; uniform float uFogDensity;
          varying vec3 vWorld; varying float vDepth;
          float line(float c, float w) { float f = abs(fract(c - 0.5) - 0.5); float aa = fwidth(c); return 1.0 - smoothstep(w, w + aa * 1.2, f); }
          void main() {
            vec2 p = vWorld.xz / 1.05;
            float minor = max(line(p.x, 0.01), line(p.y, 0.01));
            float major = max(line(p.x / 5.0, 0.004), line(p.y / 4.0, 0.005));
            vec3 col = vec3(0.028, 0.050, 0.086);
            col += minor * vec3(0.06, 0.09, 0.13) * 0.55 + major * vec3(0.10, 0.14, 0.20) * 0.8;
            float rad = length(vWorld.xz);
            col += vec3(0.05, 0.07, 0.11) * exp(-rad * 0.12);
            float wave = mod(uTime * 3.2, 46.0) - 4.0;
            float ring = exp(-pow((rad - wave) * 2.4, 2.0));
            float trail = smoothstep(wave - 7.0, wave, rad) * step(rad, wave);
            col += ring * vec3(0.85, 0.64, 0.38) * 0.55 + trail * vec3(0.40, 0.30, 0.18) * 0.06 * (minor + major);
            float fogF = 1.0 - exp(-pow(uFogDensity * vDepth, 2.0));
            gl_FragColor = vec4(mix(col, uFog, clamp(fogF, 0.0, 1.0)), 1.0);
          }`,
      }),
    ),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  /* ---------------- Beacons, arcs and dust ---------------- */
  const fx = new THREE.Group();
  scene.add(fx);
  const beamGeo = track(new THREE.CylinderGeometry(0.015, 0.12, 1, 24, 1, true));
  beamGeo.translate(0, 0.5, 0);
  const additive = (frag: string, vert?: string) =>
    track(
      new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader:
          vert ??
          /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: frag,
      }),
    );
  const beamMat = additive(/* glsl */ `
    uniform float uTime; varying vec2 vUv;
    void main() {
      float a = pow(1.0 - vUv.y, 3.0) * 0.38;
      a *= 0.75 + 0.25 * sin(uTime * 2.0 + vUv.y * 12.0);
      gl_FragColor = vec4(vec3(0.95, 0.72, 0.42) * a, 1.0);
    }`);
  const ringGeo = track(new THREE.RingGeometry(0.0, 1.0, 64));
  const ringMat = additive(/* glsl */ `
    uniform float uTime; varying vec2 vUv;
    void main() {
      float r = length(vUv - 0.5) * 2.0;
      float t = fract(uTime * 0.45);
      float ring = exp(-pow((r - t) * 18.0, 2.0)) * (1.0 - t);
      float core = exp(-r * 6.0) * 0.35;
      gl_FragColor = vec4(vec3(0.95, 0.72, 0.42) * (ring * 0.9 + core), 1.0);
    }`);
  const shieldGeo = track(new THREE.BoxGeometry(1, 1, 1));
  shieldGeo.translate(0, 0.5, 0);
  const shieldMats: THREE.ShaderMaterial[] = [];
  const makeShieldMat = (size: THREE.Vector3) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uGrow: uniforms.uGrow, uSize: { value: size } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec3 vLocal; varying vec3 vN;
        void main() { vLocal = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform float uGrow; uniform vec3 uSize; varying vec3 vLocal; varying vec3 vN;
        void main() {
          vec3 n = abs(normalize(vN));
          bool sideX = n.x > 0.5; bool top = n.y > 0.5;
          float fw = sideX ? uSize.z : uSize.x;
          float u = sideX ? (vLocal.z + 0.5) * uSize.z : (vLocal.x + 0.5) * uSize.x;
          float y = vLocal.y * uSize.y;
          vec2 e = top ? vec2(min((vLocal.x + 0.5) * uSize.x, (0.5 - vLocal.x) * uSize.x), min((vLocal.z + 0.5) * uSize.z, (0.5 - vLocal.z) * uSize.z))
                       : vec2(min(u, fw - u), min(y, uSize.y - y));
          float ed = min(e.x, e.y);
          float edge = 1.0 - smoothstep(0.0, 0.03 + fwidth(ed) * 1.5, ed);
          float lines = top ? 0.0 : smoothstep(0.92, 1.0, fract(y * 2.2 - uTime * 0.35)) * 0.35;
          float sweep = exp(-pow((y - mod(uTime * 1.4, uSize.y + 2.0) + 1.0) * 2.5, 2.0));
          float appear = smoothstep(2.4, 3.4, uGrow);
          vec3 col = vec3(0.98, 0.84, 0.62);
          float a = (edge * 0.85 + lines + sweep * 0.45 + 0.035) * appear;
          gl_FragColor = vec4(col * a, 1.0);
        }`,
    });
    shieldMats.push(m);
    return m;
  };

  const arcMat = additive(/* glsl */ `
    uniform float uTime; varying vec2 vUv;
    void main() {
      float d = fract(vUv.x - uTime * 0.18);
      float pulse = smoothstep(0.86, 1.0, d) * 1.3;
      gl_FragColor = vec4(vec3(0.92, 0.70, 0.42) * (0.16 + pulse), 1.0);
    }`);

  const dustCount = 520;
  const dustGeo = track(new THREE.BufferGeometry());
  const dustPos = new Float32Array(dustCount * 3);
  const dr = rng(3);
  for (let i = 0; i < dustCount; i++) dustPos.set([(dr() - 0.5) * 40, dr() * 12, (dr() - 0.5) * 30], i * 3);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = track(
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uPx: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime; uniform float uPx; varying float vA;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * 0.18, 12.0);
          p.x += sin(uTime * 0.2 + position.z) * 0.3;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = smoothstep(0.0, 2.0, p.y) * (1.0 - smoothstep(8.0, 12.0, p.y)) * smoothstep(45.0, 15.0, -mv.z);
          gl_PointSize = uPx * 2.2 * (18.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vA * 0.5;
          gl_FragColor = vec4(vec3(0.85, 0.72, 0.52) * a, 1.0);
        }`,
    }),
  );
  scene.add(new THREE.Points(dustGeo, dustMat));

  let hotSpots: THREE.Vector3[] = [];
  const labelEls: HTMLElement[] = [];

  const buildFx = () => {
    fx.children.slice().forEach((c) => {
      fx.remove(c);
      if (c instanceof THREE.Mesh && c.geometry !== beamGeo && c.geometry !== ringGeo && c.geometry !== shieldGeo) c.geometry.dispose();
    });
    shieldMats.splice(0).forEach((m) => m.dispose());
    const hot = buildings.filter((b) => b.hot);
    hotSpots = hot.map((b) => new THREE.Vector3(b.x, b.h + 0.45, b.z));
    hot.forEach((b) => {
      // Protective vault around each off-market asset
      const size = new THREE.Vector3(b.w + 0.34, b.h + 0.45, b.d + 0.34);
      const shield = new THREE.Mesh(shieldGeo, makeShieldMat(size));
      shield.scale.copy(size);
      shield.position.set(b.x, 0, b.z);
      fx.add(shield);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(b.x, b.h + 0.45, b.z);
      beam.scale.set(1, 4.5, 1);
      fx.add(beam);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(b.x, 0.02, b.z);
      ring.scale.setScalar(1.9);
      fx.add(ring);
    });
    for (let i = 0; i < hot.length; i++) {
      const a = hotSpots[i], b = hotSpots[(i + 2) % hot.length];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y = Math.max(a.y, b.y) + a.distanceTo(b) * 0.45;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.022, 6, false), arcMat);
      fx.add(tube);
    }
    // labels
    labelEls.forEach((el) => el.remove());
    labelEls.length = 0;
    if (opts.labelsRoot && !mobile) {
      hot.forEach((_, i) => {
        const el = document.createElement("div");
        el.className = "city-label";
        const code = opts.labels?.[i] ?? `A-0${i + 1}`;
        el.innerHTML = `<span class="city-label-dot"></span><span class="city-label-code"></span><svg class="city-label-lock" viewBox="0 0 12 14" aria-hidden="true"><rect x="1" y="6" width="10" height="7.5" rx="1.5"/><path d="M3.5 6V4.2a2.5 2.5 0 0 1 5 0V6" fill="none"/></svg>`;
        (el.querySelector(".city-label-code") as HTMLElement).textContent = code;
        opts.labelsRoot!.appendChild(el);
        labelEls.push(el);
      });
    }
  };

  /* ---------------- Camera, sizing, interaction ---------------- */
  let w = 1, h = 1;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let scroll = 0, scrollT = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const nowMobile = w < 760;
    if (nowMobile !== mobile || !mesh) {
      mobile = nowMobile;
      buildings = city();
      buildMesh();
      buildFx();
    }
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Shift the city to the right on desktop (copy sits on the left), down on mobile.
    if (mobile) camera.setViewOffset(w, h, 0, -h * 0.3, w, h);
    else camera.setViewOffset(w, h, -w * 0.19, -h * 0.1, w, h);
    camera.updateProjectionMatrix();
    dustMat.uniforms.uPx.value = dpr;
  };

  const v = new THREE.Vector3();
  const place = (t: number) => {
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    scroll += (scrollT - scroll) * 0.08;
    const ang = -0.75 + t * 0.022 + pointer.x * 0.22;
    const R = (mobile ? 34 : 33) - scroll * 8;
    const H = (mobile ? 17 : 14.5) + scroll * 9 - pointer.y * 1.4;
    camera.position.set(Math.sin(ang) * R, H, Math.cos(ang) * R);
    camera.lookAt(0, 0.6 - scroll * 1.2, 0);
  };

  const updateLabels = () => {
    labelEls.forEach((el, i) => {
      const p = hotSpots[i];
      if (!p) return;
      v.set(p.x, p.y + 0.15, p.z).project(camera);
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      const visible = v.z < 1 && x > 0 && x < w && y > 0 && y < h && uniforms.uGrow.value > 2.2;
      el.style.opacity = visible ? "1" : "0";
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  };

  const render = (t: number) => {
    uniforms.uTime.value = t;
    place(t);
    renderer.render(scene, camera);
    updateLabels();
  };

  resize();
  return {
    resize,
    render,
    setPointer(x: number, y: number) { pointer.tx = x; pointer.ty = y; },
    setScroll(p: number) { scrollT = Math.min(1, Math.max(0, p)); },
    setGrow(g: number) { uniforms.uGrow.value = g; },
    dispose() {
      labelEls.forEach((el) => el.remove());
      fx.children.forEach((c) => { if (c instanceof THREE.Mesh && c.geometry !== beamGeo && c.geometry !== ringGeo && c.geometry !== shieldGeo) c.geometry.dispose(); });
      shieldMats.forEach((m) => m.dispose());
      mesh?.geometry.dispose();
      mesh?.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}

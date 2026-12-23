"use client";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute, type Group } from "three";
import { radiusFor, RINGS, type Placed } from "@/lib/match-map";

type Node = Placed<{ id: string; score: number; near: boolean }>;
const INK = "#0b1628", INK_SIDE = "#1a2a42", GOLD = "#c29b5f", FIT = "#1e3a5f", FIT_SIDE = "#12233b", NEAR = "#4f5d70", RULE = "#d5dbe4", WHITE = "#ffffff";
const SETTLE_MS = 220;

/** Flat strips between two points, as one mesh: solid lines for fits, dashes for near matches. */
function strips(nodes: Node[], dashed: boolean) {
  const v: number[] = [], w = 0.7;
  for (const n of nodes) {
    const ux = n.x / n.r, uy = -n.y / n.r;
    const step = dashed ? 9 : n.r, len = dashed ? 5 : n.r;
    for (let a = 0; a < n.r; a += step) {
      const b = Math.min(a + len, n.r), px = -uy * w, py = ux * w;
      const p = [ux * a + px, uy * a + py, ux * a - px, uy * a - py, ux * b - px, uy * b - py, ux * b + px, uy * b + py];
      v.push(p[0], p[1], 0, p[2], p[3], 0, p[4], p[5], 0, p[0], p[1], 0, p[4], p[5], 0, p[6], p[7], 0);
    }
  }
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(v, 3));
}

function Lines({ nodes, dashed, color }: { nodes: Node[]; dashed: boolean; color: string }) {
  const geometry = useMemo(() => strips(nodes, dashed), [nodes, dashed]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} position-z={2}><meshBasicMaterial color={color} /></mesh>;
}

/** Starts tilted and lays flat in under 250 ms: that is when the depth shows. At rest it is seen from above, so distances are exact. */
function Settle({ still, onReady, children }: { still: boolean; onReady: () => void; children: React.ReactNode }) {
  const group = useRef<Group>(null), start = useRef(0), done = useRef(false);
  const invalidate = useThree((s) => s.invalidate);
  useFrame(() => {
    if (done.current || !group.current) return;
    const now = performance.now();
    if (!start.current) start.current = now;
    const k = still ? 1 : Math.min(1, (now - start.current) / SETTLE_MS);
    group.current.rotation.x = -0.95 * (1 - k) ** 3;
    if (k < 1) invalidate();
    else { done.current = true; onReady(); }
  });
  return <group ref={group}>{children}</group>;
}

export default function MapScene({ nodes, size, scale, still, onReady, onFail }: { nodes: Node[]; size: number; scale: number; still: boolean; onReady: () => void; onFail: () => void }) {
  const r = size / 2, d = r + 2;
  return (
    <Canvas
      orthographic flat frameloop="demand" dpr={[1, 2]} aria-hidden="true"
      camera={{ position: [0, 0, 1000], near: 1, far: 3000, zoom: 1 }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onFail)}
    >
      <Settle still={still} onReady={onReady}>
        {RINGS.map((s) => (
          <mesh key={s}><ringGeometry args={[radiusFor(s) * scale - 0.5, radiusFor(s) * scale + 0.5, 128]} /><meshBasicMaterial color={RULE} /></mesh>
        ))}
        <Lines nodes={nodes.filter((n) => !n.near)} dashed={false} color={FIT} />
        <Lines nodes={nodes.filter((n) => n.near)} dashed color={NEAR} />
        <mesh position-z={8}><boxGeometry args={[50, 50, 16]} /><meshBasicMaterial color={GOLD} /></mesh>
        <mesh position-z={18}>
          <boxGeometry args={[47, 47, 36]} />
          {[0, 1, 2, 3, 4, 5].map((i) => <meshBasicMaterial key={i} attach={`material-${i}`} color={i === 4 ? INK : INK_SIDE} />)}
        </mesh>
        {nodes.map((n) => n.near ? (
          <group key={n.id} position={[n.x, -n.y, 10]}>
            <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[d, d, 14, 4]} /><meshBasicMaterial color={NEAR} /></mesh>
            <mesh position-z={7.5}><circleGeometry args={[d - 2.6, 4]} /><meshBasicMaterial color={WHITE} /></mesh>
          </group>
        ) : (
          <mesh key={n.id} position={[n.x, -n.y, 10]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[r, r, 14, 48]} />
            <meshBasicMaterial attach="material-0" color={FIT_SIDE} /><meshBasicMaterial attach="material-1" color={FIT} /><meshBasicMaterial attach="material-2" color={FIT} />
          </mesh>
        ))}
      </Settle>
    </Canvas>
  );
}

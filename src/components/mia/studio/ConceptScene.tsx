"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { DeckColors, DeckEffect, DeckStyle } from "@/lib/mia/deck";

export type ConceptSceneProps = {
  effects: DeckEffect[];
  colors: DeckColors;
  style: DeckStyle;
  /** false : une seule image, sans boucle d'animation. */
  animate: boolean;
  /** false : la scène est hors écran, la boucle s'arrête. */
  visible: boolean;
  lite: boolean;
};

const FORMATIONS: Record<DeckStyle, Formation[]> = {
  onirique: ["sphere", "spiral", "wave"],
  elegant: ["ring", "wave", "sphere"],
  futuriste: ["grid", "helix", "ring"],
  festif: ["star", "spiral", "sphere"],
  intime: ["wave", "ring", "sphere"],
};

type Formation = "sphere" | "ring" | "spiral" | "wave" | "grid" | "helix" | "star";

export default function ConceptScene(props: ConceptSceneProps) {
  return (
    <Canvas
      dpr={[1, props.lite ? 1.25 : 1.5]}
      frameloop={props.animate && props.visible ? "always" : "demand"}
      camera={{ position: [0, 5, 20], fov: 44 }}
      gl={{ antialias: !props.lite, powerPreference: "low-power", alpha: false }}
      aria-hidden
    >
      <SceneContent {...props} />
    </Canvas>
  );
}

function SceneContent({ effects, colors, style, animate, lite }: ConceptSceneProps) {
  const night = useMemo(() => new THREE.Color(colors.night), [colors.night]);
  const show = (effect: DeckEffect) => effects.includes(effect);
  const drones = show("drones") || effects.length === 0;
  return (
    <>
      <color attach="background" args={[night]} />
      <fog attach="fog" args={[night, 18, 48]} />
      <Rig animate={animate} />
      <Invalidate deps={`${effects.join(",")}|${colors.night}${colors.primary}${colors.secondary}${colors.accent}|${style}`} />
      <Ground colors={colors} />
      {drones ? <DroneSwarm colors={colors} style={style} count={lite ? 180 : 420} animate={animate} /> : null}
      {show("lasers") ? <Lasers colors={colors} beams={lite ? 6 : 10} animate={animate} /> : null}
      {show("mapping") ? <MappingFacade colors={colors} animate={animate} /> : null}
      {show("immersif") || show("scene") ? <Motes colors={colors} count={lite ? 120 : 300} animate={animate} /> : null}
    </>
  );
}

/** En mode « demand », redessine une image quand la présentation change. */
function Invalidate({ deps }: { deps: string }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
    const timer = window.setTimeout(() => invalidate(), 50);
    return () => window.clearTimeout(timer);
  }, [deps, invalidate]);
  return null;
}

/** Légère parallaxe de caméra au pointeur. */
const LOOK_AT = new THREE.Vector3(0, 6.2, 0);

function Rig({ animate }: { animate: boolean }) {
  const { camera, pointer, invalidate } = useThree();
  useEffect(() => {
    camera.lookAt(LOOK_AT);
    invalidate();
  }, [camera, invalidate]);
  useFrame((_, delta) => {
    if (!animate) return;
    const k = 1 - Math.pow(0.002, delta);
    camera.position.x += (pointer.x * 2.2 - camera.position.x) * k;
    camera.position.y += (5 + pointer.y * 1.2 - camera.position.y) * k;
    camera.lookAt(LOOK_AT);
  });
  return null;
}

function Ground({ colors }: { colors: DeckColors }) {
  const grid = useMemo(() => {
    const helper = new THREE.GridHelper(60, 40, colors.primary, colors.secondary);
    const material = helper.material as THREE.Material;
    material.transparent = true;
    material.opacity = 0.12;
    return helper;
  }, [colors.primary, colors.secondary]);
  return <primitive object={grid} position={[0, 0, 0]} />;
}

function formationPoint(kind: Formation, i: number, n: number, out: THREE.Vector3) {
  const t = i / n;
  switch (kind) {
    case "sphere": {
      const phi = Math.acos(1 - 2 * (i + 0.5) / n);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return out.set(Math.cos(theta) * Math.sin(phi) * 4.2, 7 + Math.cos(phi) * 4.2, Math.sin(theta) * Math.sin(phi) * 4.2);
    }
    case "ring": {
      const a = t * Math.PI * 2;
      const band = (i % 3) * 0.35;
      return out.set(Math.cos(a) * (5 + band), 7 + Math.sin(a * 3) * 0.3, Math.sin(a) * (1.2 + band));
    }
    case "spiral": {
      const a = t * Math.PI * 10;
      const r = 0.6 + t * 5.2;
      return out.set(Math.cos(a) * r, 3 + t * 8, Math.sin(a) * r * 0.5);
    }
    case "wave": {
      const cols = Math.ceil(Math.sqrt(n * 2));
      const x = (i % cols) / cols - 0.5;
      const z = Math.floor(i / cols) / (n / cols) - 0.5;
      return out.set(x * 14, 7 + Math.sin(x * 9) * 0.9 + Math.cos(z * 7) * 0.5, z * 5);
    }
    case "grid": {
      const cols = Math.ceil(Math.sqrt(n));
      const x = (i % cols) / (cols - 1) - 0.5;
      const y = Math.floor(i / cols) / (cols - 1) - 0.5;
      return out.set(x * 11, 7 + y * 7, 0);
    }
    case "helix": {
      const a = t * Math.PI * 8;
      const side = i % 2 === 0 ? 0 : Math.PI;
      return out.set(Math.cos(a + side) * 2.6, 2.5 + t * 10, Math.sin(a + side) * 2.6);
    }
    case "star": {
      const a = t * Math.PI * 2;
      const r = 2.2 + 3 * Math.abs(Math.cos(a * 2.5));
      return out.set(Math.cos(a) * r, 7 + Math.sin(a) * r, ((i % 5) - 2) * 0.2);
    }
  }
}

function DroneSwarm({ colors, style, count, animate }: { colors: DeckColors; style: DeckStyle; count: number; animate: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const formations = FORMATIONS[style];
  const targets = useMemo(
    () =>
      formations.map((kind) => {
        const points = new Float32Array(count * 3);
        const v = new THREE.Vector3();
        for (let i = 0; i < count; i += 1) {
          formationPoint(kind, i, count, v);
          points.set([v.x, v.y, v.z], i * 3);
        }
        return points;
      }),
    [formations, count]
  );
  const current = useMemo(() => Float32Array.from(targets[0]), [targets]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const palette = useMemo(() => {
    const a = new THREE.Color(colors.primary);
    const b = new THREE.Color(colors.secondary);
    const c = new THREE.Color(colors.accent);
    return { a, b, c };
  }, [colors.primary, colors.secondary, colors.accent]);
  const colorTarget = useMemo(() => new Float32Array(count * 3), [count]);
  const colorNow = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) arr.set([0.6, 0.6, 0.8], i * 3);
    return arr;
  }, [count]);

  useMemo(() => {
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const t = i / count;
      tmp.copy(palette.a).lerp(palette.b, t);
      if (i % 9 === 0) tmp.copy(palette.c);
      colorTarget.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
  }, [palette, colorTarget, count]);

  const scratch = useMemo(() => new THREE.Color(), []);
  const clock = useRef(0);
  const first = useRef(true);
  useFrame((_, delta) => {
    const node = mesh.current;
    if (!node) return;
    clock.current += animate ? delta : 0;
    const phase = clock.current / 5;
    const index = Math.floor(phase) % targets.length;
    const target = targets[index];
    const k = first.current || !animate ? 1 : 1 - Math.pow(0.08, delta);
    const ck = first.current || !animate ? 1 : 1 - Math.pow(0.05, delta);
    const color = scratch;
    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      current[o] += (target[o] - current[o]) * k;
      current[o + 1] += (target[o + 1] - current[o + 1]) * k;
      current[o + 2] += (target[o + 2] - current[o + 2]) * k;
      const shimmer = animate ? Math.sin(clock.current * 2 + i) * 0.04 : 0;
      dummy.position.set(current[o], current[o + 1] + shimmer, current[o + 2]);
      dummy.updateMatrix();
      node.setMatrixAt(i, dummy.matrix);
      colorNow[o] += (colorTarget[o] - colorNow[o]) * ck;
      colorNow[o + 1] += (colorTarget[o + 1] - colorNow[o + 1]) * ck;
      colorNow[o + 2] += (colorTarget[o + 2] - colorNow[o + 2]) * ck;
      color.setRGB(colorNow[o], colorNow[o + 1], colorNow[o + 2]);
      node.setColorAt(i, color);
    }
    node.instanceMatrix.needsUpdate = true;
    if (node.instanceColor) node.instanceColor.needsUpdate = true;
    first.current = false;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[0.085, 8, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

function Lasers({ colors, beams, animate }: { colors: DeckColors; beams: number; animate: boolean }) {
  const group = useRef<THREE.Group>(null);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: colors.accent,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [colors.accent]
  );
  const geometry = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.015, 0.06, 26, 6, 1, true);
    g.translate(0, 13, 0);
    return g;
  }, []);
  const time = useRef(0);
  useFrame((_, delta) => {
    if (!group.current) return;
    time.current += animate ? delta : 0;
    group.current.children.forEach((beam, i) => {
      const spread = (i / Math.max(1, beams - 1) - 0.5) * 1.3;
      beam.rotation.z = spread + Math.sin(time.current * 0.8 + i * 0.5) * 0.25;
      beam.rotation.x = -0.35 + Math.cos(time.current * 0.6 + i) * 0.12;
    });
    material.opacity = 0.25 + Math.sin(time.current * 3) * 0.08;
  });
  return (
    <group ref={group} position={[0, 0.05, -3]}>
      {Array.from({ length: beams }, (_, i) => (
        <mesh key={i} geometry={geometry} material={material} />
      ))}
    </group>
  );
}

const facadeVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const facadeFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uNight;
varying vec2 vUv;
void main() {
  vec2 cell = floor(vUv * vec2(9.0, 6.0));
  vec2 local = fract(vUv * vec2(9.0, 6.0));
  float window = step(0.12, local.x) * step(local.x, 0.88) * step(0.15, local.y) * step(local.y, 0.85);
  float sweep = 0.5 + 0.5 * sin(uTime * 1.2 - vUv.x * 6.0 + cell.y * 0.7);
  float pulse = 0.5 + 0.5 * sin(uTime * 0.7 + cell.x * 1.3 + cell.y * 2.1);
  vec3 color = mix(uA, uB, vUv.y + 0.3 * sin(uTime * 0.4));
  vec3 lit = mix(uNight * 1.4, color, window * mix(0.25, 1.0, sweep * pulse));
  float frame = 1.0 - window;
  lit += color * frame * 0.08;
  gl_FragColor = vec4(lit, 1.0);
}`;

function MappingFacade({ colors, animate }: { colors: DeckColors; animate: boolean }) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uA: { value: new THREE.Color(colors.primary) },
      uB: { value: new THREE.Color(colors.secondary) },
      uNight: { value: new THREE.Color(colors.night) },
    }),
    []
  );
  const targets = useMemo(
    () => ({ a: new THREE.Color(colors.primary), b: new THREE.Color(colors.secondary), n: new THREE.Color(colors.night) }),
    [colors.primary, colors.secondary, colors.night]
  );
  useFrame((_, delta) => {
    if (animate) uniforms.uTime.value += delta;
    const k = animate ? 1 - Math.pow(0.05, delta) : 1;
    uniforms.uA.value.lerp(targets.a, k);
    uniforms.uB.value.lerp(targets.b, k);
    uniforms.uNight.value.lerp(targets.n, k);
  });
  return (
    <mesh position={[0, 5.5, -11]}>
      <planeGeometry args={[18, 10]} />
      <shaderMaterial vertexShader={facadeVertex} fragmentShader={facadeFragment} uniforms={uniforms} />
    </mesh>
  );
}

function Motes({ colors, count, animate }: { colors: DeckColors; count: number; animate: boolean }) {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const a = (i * 2.399) % (Math.PI * 2);
      const r = 3 + ((i * 7.13) % 9);
      arr.set([Math.cos(a) * r, 0.3 + ((i * 3.7) % 5), Math.sin(a) * r * 0.6], i * 3);
    }
    return arr;
  }, [count]);
  useFrame((_, delta) => {
    if (!points.current || !animate) return;
    points.current.rotation.y += delta * 0.05;
  });
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={colors.accent}
        size={0.09}
        transparent
        opacity={0.7}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

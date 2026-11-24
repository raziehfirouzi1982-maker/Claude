import React, {useMemo} from 'react';
import * as THREE from 'three';
import {makeEarthGeo, makePersonGeo, makeStarGeo} from './three-kit';
import {rnd} from './common';

/** fresnel rim shader for ghosts / bubbles */
export const useFresnelMat = (color: string, power = 2.2, intensity = 1.6, base = 0.05) =>
  useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: {uColor: {value: new THREE.Color(color)}, uPow: {value: power}, uInt: {value: intensity}, uBase: {value: base}, uOpacity: {value: 1}},
        vertexShader: `varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 uColor; uniform float uPow; uniform float uInt; uniform float uBase; uniform float uOpacity; varying vec3 vN; varying vec3 vV;
          void main(){ float f = pow(1.0 - abs(dot(vN, vV)), uPow); gl_FragColor = vec4(uColor * (f*uInt + uBase), (f + uBase) * uOpacity); }`,
      }),
    [color, power, intensity, base],
  );

export const Star3D: React.FC<{p: [number, number, number]; s: number; rot?: number; spin?: number; emissive?: number; color?: string}> = ({
  p, s, rot = 0, spin = 0, emissive = 4, color = '#eaf6ff',
}) => {
  const geo = useMemo(() => makeStarGeo(), []);
  return (
    <group position={p} scale={s} rotation={[0, spin, rot]}>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={emissive} roughness={0.3} />
      </mesh>
      <pointLight intensity={8 * s} distance={4 * s + 2} color={color} />
    </group>
  );
};

export const Person: React.FC<{
  p?: [number, number, number]; s?: number; color?: string; emissive?: string; ei?: number; ry?: number; opacity?: number;
}> = ({p = [0, 0, 0], s = 1, color = '#2be3a6', emissive = '#0a6b4f', ei = 0.6, ry = 0, opacity = 1}) => {
  const geo = useMemo(() => makePersonGeo(1), []);
  return (
    <mesh geometry={geo} position={p} scale={s} rotation={[0, ry, 0]}>
      <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={ei} roughness={0.85} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
};

/** Earth that can assemble from shards: a = 0 scattered .. 1 assembled */
export const Earth: React.FC<{p?: [number, number, number]; s?: number; ry?: number; a?: number; glow?: number; rx?: number}> = ({
  p = [0, 0, 0], s = 1, ry = 0, a = 1, glow = 0.15, rx = 0.25,
}) => {
  const base = useMemo(() => makeEarthGeo(5), []);
  const live = useMemo(() => base.clone(), [base]);
  const meta = useMemo(() => {
    const pos = base.attributes.position as THREE.BufferAttribute;
    const n = pos.count / 3;
    const cen: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) {
      const c = new THREE.Vector3();
      for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(pos, i * 3 + k));
      cen.push(c.divideScalar(3));
    }
    return {n, cen};
  }, [base]);
  // update shard positions
  if (a < 1) {
    const src = base.attributes.position as THREE.BufferAttribute;
    const dst = live.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < meta.n; i++) {
      const delay = rnd(i * 3.7) * 0.5;
      const q = Math.min(1, Math.max(0, (a - delay) / 0.5));
      const e = 1 - Math.pow(1 - q, 4);
      const c = meta.cen[i];
      const dist = (1 - e) * (2.5 + rnd(i) * 4);
      const ang = (1 - e) * (rnd(i + 2) - 0.5) * 6;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(src, i * 3 + k).sub(c);
        const x = v.x * cs - v.y * sn, y = v.x * sn + v.y * cs;
        v.set(x, y, v.z).multiplyScalar(0.3 + 0.7 * e).add(c.clone().multiplyScalar(1 + dist));
        dst.setXYZ(i * 3 + k, v.x, v.y, v.z);
      }
    }
    dst.needsUpdate = true;
  } else {
    (live.attributes.position as THREE.BufferAttribute).copy(base.attributes.position as THREE.BufferAttribute);
    live.attributes.position.needsUpdate = true;
  }
  const atm = useFresnelMat('#6fd8ff', 2.4, 2.2, 0.0);
  atm.uniforms.uOpacity.value = glow * 1.6 * Math.min(1, a * a);
  return (
    <group position={p} scale={s} rotation={[rx, ry, 0.1]}>
      <mesh geometry={live}>
        <meshStandardMaterial vertexColors roughness={0.9} metalness={0} emissive="#0b2a55" emissiveIntensity={0.1} />
      </mesh>
      <mesh scale={1.1}>
        <sphereGeometry args={[1, 48, 48]} />
        <primitive object={atm} attach="material" />
      </mesh>
    </group>
  );
};

/** crowd of figures as InstancedMesh. grow: radius of revealed ring */
export const Crowd: React.FC<{count: number; spacing: number; grow: number; color: string; emissive: string; y?: number; seedJitter?: number}> = ({
  count, spacing, grow, color, emissive, y = 0, seedJitter = 0.35,
}) => {
  const geo = useMemo(() => makePersonGeo(0), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color, emissive, emissiveIntensity: 0.45, roughness: 0.85}), [color, emissive]);
  const slots = useMemo(() => {
    const side = Math.ceil(Math.sqrt(count));
    const arr: {x: number; z: number; d: number; r: number}[] = [];
    for (let i = 0; i < side; i++)
      for (let j = 0; j < side; j++) {
        const x = (i - (side - 1) / 2) * spacing + (rnd(i * 31 + j) - 0.5) * spacing * seedJitter;
        const z = (j - (side - 1) / 2) * spacing + (rnd(i * 17 + j * 3) - 0.5) * spacing * seedJitter;
        arr.push({x, z, d: Math.hypot(x, z), r: rnd(i * 7 + j * 13)});
      }
    return arr.sort((a, b) => a.d - b.d).slice(0, count);
  }, [count, spacing]);
  const mesh = useMemo(() => new THREE.InstancedMesh(geo, mat, count), [geo, mat, count]);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  slots.forEach((sl, i) => {
    const k = Math.min(1, Math.max(0, (grow - sl.d) / (spacing * 1.6)));
    const e = k <= 0 ? 0 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); // back-out
    const sc = Math.max(0.0001, e) * (0.65 + sl.r * 0.2);
    q.setFromEuler(new THREE.Euler(0, sl.r * 6.28, 0));
    m.compose(new THREE.Vector3(sl.x, y, sl.z), q, new THREE.Vector3(sc, sc, sc));
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** many little worlds (bubbles with ring) */
export const Worlds: React.FC<{n: number; reveal: number; t: number}> = ({n, reveal, t}) => {
  const items = useMemo(
    () =>
      Array.from({length: n}).map((_, i) => {
        const r = 2.5 + Math.pow(rnd(i * 5.1), 0.7) * 26;
        const a = rnd(i * 2.3) * Math.PI * 2;
        return {
          x: Math.cos(a) * r, y: (rnd(i * 9.7) - 0.5) * 34, z: -Math.sin(a) * r * 0.8 - rnd(i) * 30,
          s: 0.3 + rnd(i * 4.4) * 0.9, hue: rnd(i * 8.8), order: rnd(i * 1.9), ring: rnd(i * 6.6) > 0.5, tilt: rnd(i * 3.3) - 0.5,
        };
      }),
    [n],
  );
  const fres = useFresnelMat('#ff8a7a', 1.8, 2.0, 0.08);
  const cols = ['#ff6f61', '#ffb26b', '#7ef0c5', '#9fb7ff'];
  return (
    <group>
      {items.map((it, i) => {
        const k = Math.min(1, Math.max(0, (reveal - it.order) * 4));
        if (k <= 0) return null;
        const e = 1 - Math.pow(1 - k, 3);
        const bob = Math.sin(t * 0.9 + i) * 0.25;
        const col = cols[Math.floor(it.hue * cols.length)];
        return (
          <group key={i} position={[it.x, it.y + bob, it.z]} scale={it.s * e} rotation={[it.tilt, t * 0.4 + i, it.tilt * 0.6]}>
            <mesh>
              <icosahedronGeometry args={[1, 2]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.35} flatShading roughness={0.5} />
            </mesh>
            <mesh scale={1.15}>
              <sphereGeometry args={[1, 24, 24]} />
              <primitive object={fres} attach="material" />
            </mesh>
            {it.ring && (
              <mesh rotation={[Math.PI / 2.3, 0, 0]}>
                <torusGeometry args={[1.7, 0.05, 6, 48]} />
                <meshStandardMaterial color="#fff" emissive={col} emissiveIntensity={1.5} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};


/** star with a smeared motion trail, path(t) gives position */
export const StarTrail: React.FC<{t: number; path: (t: number) => [number, number, number]; s: number; n?: number; dt?: number; emissive?: number; color?: string; rotSpeed?: number}> = ({
  t, path, s, n = 9, dt = 0.022, emissive = 3, color = '#eaf6ff', rotSpeed = 1.6,
}) => {
  const geo = useMemo(() => makeStarGeo(0.12), []);
  return (
    <group>
      {Array.from({length: n}).map((_, i) => {
        const tt = t - i * dt;
        const p = path(tt);
        if (i === 0)
          return (
            <group key={i} position={p} scale={s} rotation={[0, Math.sin(tt * 2) * 0.5, tt * rotSpeed]}>
              <mesh geometry={geo}>
                <meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={emissive} roughness={0.3} />
              </mesh>
              <pointLight intensity={8 * s} distance={4 * s + 2} color={color} />
            </group>
          );
        return (
          <mesh key={i} geometry={geo} position={p} scale={s * (1 - i / n) * 0.9} rotation={[0, 0, tt * rotSpeed]}>
            <meshBasicMaterial color={color} transparent opacity={0.35 * (1 - i / n)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** flat jagged flames like the reference burning house; animated "on twos" */
const flameShape = (seed: number) => {
  const sh = new THREE.Shape();
  sh.moveTo(-0.5, 0);
  const pts = 5;
  for (let i = 0; i < pts; i++) {
    const x0 = -0.5 + (i + 0.5) / pts;
    const h = 0.55 + rnd(seed * 13 + i) * 0.7;
    sh.lineTo(x0 - 0.04, h * 0.55);
    sh.lineTo(x0 + 0.03 * (rnd(seed + i) - 0.5), h);
    sh.lineTo(x0 + 0.06, h * 0.5);
  }
  sh.lineTo(0.5, 0);
  sh.closePath();
  return new THREE.ShapeGeometry(sh);
};
export const Flames: React.FC<{p: [number, number, number]; s: number; k: number; frame: number; color?: string; core?: string}> = ({p, s, k, frame, color = '#ff5a1a', core = '#fff0c8'}) => {
  const geos = useMemo(() => [0, 1, 2, 3].map(flameShape), []);
  const step = Math.floor(frame / 2) % 4;
  if (k <= 0) return null;
  return (
    <group position={p} scale={[s, s * k, s]}>
      <mesh geometry={geos[step]} position={[0, 0, -0.05]}>
        <meshBasicMaterial color={color} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos[(step + 2) % 4]} position={[0, 0, 0]} scale={[0.7, 0.62, 1]}>
        <meshBasicMaterial color={core} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/** matte coral "crown-like" ringed worlds tumbling (crown scene palette) */
export const RingWorld: React.FC<{p: [number, number, number]; s: number; rot: [number, number, number]; color?: string}> = ({p, s, rot, color = '#ff7466'}) => (
  <group position={p} scale={s} rotation={rot}>
    <mesh>
      <sphereGeometry args={[0.62, 40, 30]} />
      <meshStandardMaterial color={color} roughness={0.75} emissive="#5a0a10" emissiveIntensity={0.25} />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[1.05, 1.05, 0.22, 64, 1, true]} />
      <meshStandardMaterial color={color} roughness={0.7} side={THREE.DoubleSide} emissive="#5a0a10" emissiveIntensity={0.25} />
    </mesh>
  </group>
);

import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BloomFX} from './Bloom';
import {W, H, rnd} from './common';

/** 4-point star with curved sides, extruded */
export const makeStarGeo = (depth = 0.18) => {
  const s = new THREE.Shape();
  const R = 1, ctrl = 0.14;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 2;
    const b = a + Math.PI / 2;
    const p = [Math.cos(a) * R, Math.sin(a) * R];
    const q = [Math.cos(b) * R, Math.sin(b) * R];
    const m = (a + b) / 2;
    if (i === 0) s.moveTo(p[0], p[1]);
    s.bezierCurveTo(Math.cos(m) * ctrl + p[0] * 0.08, Math.sin(m) * ctrl + p[1] * 0.08, Math.cos(m) * ctrl + q[0] * 0.08, Math.sin(m) * ctrl + q[1] * 0.08, q[0], q[1]);
  }
  const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 24});
  g.center();
  return g;
};

/** iconic human figure: smooth head, torso, arms, legs (indexed => smooth shading) */
export const makePersonGeo = (detail = 1) => {
  const rs = detail > 0 ? 16 : 7, cs = detail > 0 ? 4 : 2;
  const parts: THREE.BufferGeometry[] = [];
  const head = new THREE.SphereGeometry(0.165, rs + 4, rs); head.translate(0, 1.53, 0); parts.push(head);
  const torso = new THREE.CapsuleGeometry(0.19, 0.38, cs, rs); torso.scale(1.25, 1, 0.72); torso.translate(0, 1.04, 0); parts.push(torso);
  for (const sx of [-1, 1]) {
    const leg = new THREE.CapsuleGeometry(0.085, 0.62, cs, rs); leg.translate(sx * 0.1, 0.4, 0); parts.push(leg);
    const arm = new THREE.CapsuleGeometry(0.065, 0.52, cs, rs); arm.rotateZ(sx * 0.13); arm.translate(sx * 0.31, 0.98, 0); parts.push(arm);
  }
  return mergeGeometries(parts);
};

/** stylised smooth earth (icon-like): non-indexed so it can assemble from shards, smooth sphere normals */
export const makeEarthGeo = (detail = 5) => {
  const g = new THREE.IcosahedronGeometry(1, detail).toNonIndexed();
  const pos = g.attributes.position as THREE.BufferAttribute;
  const cols: number[] = [];
  const noise = (x: number, y: number, z: number) =>
    Math.sin(x * 2.6 + 1.3) * Math.cos(y * 2.2 - 0.4) + Math.sin(z * 3.1 + x * 1.2) * 0.6 + Math.cos(y * 4.1 + z * 2.2) * 0.25;
  const v = new THREE.Vector3();
  const sea = new THREE.Color('#1d62e6'), sea2 = new THREE.Color('#2fa0ff'), land = new THREE.Color('#2fe3a0'), land2 = new THREE.Color('#9dffd8'), ice = new THREE.Color('#f4fbff');
  const nrm: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const n = noise(v.x, v.y, v.z);
    let c: THREE.Color;
    if (Math.abs(v.y) > 0.9) c = ice;
    else if (n > 0.3) c = land.clone().lerp(land2, Math.min(1, (n - 0.3) * 1.2));
    else if (n > 0.22) c = land2;
    else c = sea.clone().lerp(sea2, Math.max(0, Math.min(1, (n + 0.6) / 1.1)));
    cols.push(c.r, c.g, c.b);
    nrm.push(v.x, v.y, v.z);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return g;
};

/** canvas texture with shaped Persian text */
export const useTextTexture = (text: string, opts: {w?: number; h?: number; size?: number; color?: string; weight?: number; bg?: string} = {}) =>
  useMemo(() => {
    const {w = 1024, h = 512, size = 300, color = '#fff', weight = 900, bg} = opts;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    ctx.direction = 'rtl';
    ctx.font = `${weight} ${size}px Vazirmatn`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + size * 0.08);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text]);

export const CamRig: React.FC<{pos: [number, number, number]; look?: [number, number, number]; fov?: number; roll?: number}> = ({pos, look = [0, 0, 0], fov, roll = 0}) => {
  const {camera} = useThree();
  camera.position.set(...pos);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.lookAt(...look);
  if (fov && (camera as THREE.PerspectiveCamera).fov !== fov) {
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

export const Stage3D: React.FC<{
  children: React.ReactNode; bloom?: number; radius?: number; threshold?: number; fov?: number; bg?: string; exposure?: number;
}> = ({children, bloom = 1, radius = 0.6, threshold = 0.55, fov = 35, exposure = 1}) => (
  <ThreeCanvas
    width={W}
    height={H}
    style={{position: 'absolute', inset: 0}}
    gl={{alpha: false, antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure}}
    camera={{position: [0, 0, 10], fov, near: 0.05, far: 500}}
  >
    {children}
    <BloomFX strength={bloom} radius={radius} threshold={threshold} />
  </ThreeCanvas>
);

/** vertical gradient background + floor glow, set as scene.background */
export const BgGradient: React.FC<{stops: [number, string][]; glow?: string; glowY?: number}> = ({stops, glow, glowY = 0.62}) => {
  const {scene} = useThree();
  const key = JSON.stringify(stops) + glow + glowY;
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 270; c.height = 480;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 480);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 270, 480);
    if (glow) {
      const r = ctx.createRadialGradient(135, 480 * glowY, 0, 135, 480 * glowY, 260);
      r.addColorStop(0, glow); r.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = r; ctx.fillRect(0, 0, 270, 480);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [key]);
  scene.background = tex;
  return null;
};

/** perspective floor with distance gradient (bright near the lens, dark at the horizon) like the reference */
export const GradFloor: React.FC<{near: string; mid: string; far: string; y?: number; d0?: number; d1?: number; edge?: number}> = ({near, mid, far, y = 0, d0 = 2, d1 = 16, edge}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {uN: {value: new THREE.Color(near)}, uM: {value: new THREE.Color(mid)}, uF: {value: new THREE.Color(far)}, uC: {value: new THREE.Vector3()}, d0: {value: d0}, d1: {value: d1}},
        vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform vec3 uN; uniform vec3 uM; uniform vec3 uF; uniform vec3 uC; uniform float d0; uniform float d1; varying vec3 vW;
          void main(){ float d = distance(vW.xz, uC.xz); float k = smoothstep(d0, d1, d);
            vec3 c = k < .5 ? mix(uN, uM, k*2.) : mix(uM, uF, (k-.5)*2.); gl_FragColor = vec4(c,1.0); }`,
      }),
    [near, mid, far, d0, d1],
  );
  const {camera} = useThree();
  mat.uniforms.uC.value.copy(camera.position);
  return (
    <mesh position={[0, y, edge !== undefined ? edge + 30 : 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[600, edge !== undefined ? 60 : 600]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

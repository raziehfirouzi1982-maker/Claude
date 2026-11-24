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

/** iconic human figure: head, torso, arms, legs */
export const makePersonGeo = (detail = 1) => {
  const rs = detail > 0 ? 10 : 6, cs = detail > 0 ? 3 : 2;
  const parts: THREE.BufferGeometry[] = [];
  const head = new THREE.IcosahedronGeometry(0.16, detail + 1); head.translate(0, 1.53, 0); parts.push(head);
  const torso = new THREE.CapsuleGeometry(0.19, 0.38, cs, rs); torso.scale(1.25, 1, 0.72); torso.translate(0, 1.04, 0); parts.push(torso);
  for (const sx of [-1, 1]) {
    const leg = new THREE.CapsuleGeometry(0.085, 0.62, cs, rs); leg.translate(sx * 0.1, 0.4, 0); parts.push(leg);
    const arm = new THREE.CapsuleGeometry(0.065, 0.52, cs, rs); arm.rotateZ(sx * 0.13); arm.translate(sx * 0.31, 0.98, 0); parts.push(arm);
  }
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  g.computeVertexNormals();
  return g;
};

/** low-poly earth: displaced icosphere with vertex colors, non-indexed for shatter/assembly */
export const makeEarthGeo = (detail = 4) => {
  const g = new THREE.IcosahedronGeometry(1, detail).toNonIndexed();
  const pos = g.attributes.position as THREE.BufferAttribute;
  const cols: number[] = [];
  const noise = (x: number, y: number, z: number) =>
    Math.sin(x * 3.1 + 1.3) * Math.cos(y * 2.7 - 0.4) + Math.sin(z * 3.9 + x * 1.2) * 0.6 + Math.cos(y * 5.1 + z * 2.2) * 0.3;
  const v = new THREE.Vector3();
  const land = new THREE.Color('#3fd18b'), sand = new THREE.Color('#e9c58a'), sea = new THREE.Color('#1c5fd6'), deep = new THREE.Color('#123a8f'), snow = new THREE.Color('#f2fbff');
  for (let i = 0; i < pos.count; i += 3) {
    // per-face color for crisp low-poly
    const c = new THREE.Vector3();
    for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, i + k); c.add(v); }
    c.divideScalar(3).normalize();
    const n = noise(c.x, c.y, c.z);
    let col: THREE.Color;
    if (Math.abs(c.y) > 0.88) col = snow;
    else if (n > 0.55) col = land.clone().lerp(new THREE.Color('#1f9c5f'), rnd(i) * 0.6);
    else if (n > 0.4) col = sand;
    else if (n > -0.2) col = sea.clone().lerp(deep, rnd(i + 7) * 0.5);
    else col = deep;
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(pos, i + k);
      const h = n > 0.4 ? 1.035 + (n - 0.4) * 0.05 : 1.0;
      v.normalize().multiplyScalar(h);
      pos.setXYZ(i + k, v.x, v.y, v.z);
      cols.push(col.r, col.g, col.b);
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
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

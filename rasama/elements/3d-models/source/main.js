import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as M from './models.js';
import { buildBatteryPack } from './battery.js';

async function fonts() {
  const list = [['Vaz', 'vazirmatn-arabic-400-normal', '400', 'U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFF'], ['Vaz', 'vazirmatn-arabic-700-normal', '700', 'U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFF'], ['Vaz', 'vazirmatn-arabic-900-normal', '900', 'U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFF'],
  ['Vaz', 'vazirmatn-latin-400-normal', '400', 'U+0000-00FF,U+2000-206F,U+2190-21FF'], ['Vaz', 'vazirmatn-latin-700-normal', '700', 'U+0000-00FF,U+2000-206F,U+2190-21FF'], ['Vaz', 'vazirmatn-latin-900-normal', '900', 'U+0000-00FF,U+2000-206F,U+2190-21FF'],
  ['Nastaliq', 'noto-nastaliq-urdu-arabic-700-normal', '700', 'U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFF']];
  for (const [fam, f, w, ur] of list) { const ff = new FontFace(fam, `url(fonts/${f}.woff2)`, { weight: w, unicodeRange: ur }); await ff.load(); document.fonts.add(ff); }
  // weights 800 map to 900
  const f8 = new FontFace('Vaz', 'url(fonts/vazirmatn-arabic-900-normal.woff2)', { weight: '800', unicodeRange: 'U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFF' }); await f8.load(); document.fonts.add(f8);
  const f8l = new FontFace('Vaz', 'url(fonts/vazirmatn-latin-900-normal.woff2)', { weight: '800', unicodeRange: 'U+0000-00FF,U+2000-206F' }); await f8l.load(); document.fonts.add(f8l);
}

export const W = 1080, H = 1920;
export let renderer, scene, camera, objs = {}, lights = {}, bgMat;

async function init() {
  await fonts();
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); document.body.appendChild(renderer.domElement);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.75;
  camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 400);
  // studio backdrop: view-dependent gradient sphere
  bgMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { cTop: { value: new THREE.Color('#e9edf2') }, cBot: { value: new THREE.Color('#c3cad3') }, cMid: { value: new THREE.Color('#f3f5f8') }, uShift: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 cTop,cBot,cMid; uniform float uShift; varying vec3 vP; void main(){ float y=vP.y+uShift; vec3 c = y>0.? mix(cMid,cTop,smoothstep(0.,.6,y)) : mix(cMid,cBot,smoothstep(0.,.5,-y)); gl_FragColor=vec4(c,1.); }` });
  const bg = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), bgMat); bg.frustumCulled = false; scene.add(bg); objs.bg = bg;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ color: '#1d2a3a', opacity: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); objs.floor = floor;
  // lights
  const key = new THREE.DirectionalLight('#fff7ee', 2.4); key.position.set(-6, 14, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 60; key.shadow.radius = 6; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; scene.add(key); scene.add(key.target); lights.key = key;
  const rim = new THREE.DirectionalLight('#dfefff', 1.6); rim.position.set(8, 6, -10); scene.add(rim); lights.rim = rim;
  const fill = new THREE.DirectionalLight('#ffffff', 0.5); fill.position.set(6, 2, 10); scene.add(fill); lights.fill = fill;
  const sweep = new THREE.PointLight('#ffffff', 0, 30, 1.5); scene.add(sweep); lights.sweep = sweep;
  M.initMats();
  objs.station = M.buildStation(); objs.panel = M.buildPanel(); objs.bigbag = M.buildBigBag(); objs.smallbag = M.buildSmallBag(); objs.carton = M.buildCarton(); objs.battery = buildBatteryPack();
  for (const k of ['station', 'panel', 'bigbag', 'smallbag', 'carton', 'battery']) { scene.add(objs[k]); objs[k].visible = false; }
  objs.carton.traverse(m => { if (m.isMesh && m.material.transparent) m.castShadow = false; });
  objs.station.traverse(m => { if (m.isMesh && m.material.transparent) m.castShadow = false; });
  await new Promise(res => { const chk = () => ((window._waitTex || []).every(t => t.image && t.image.complete !== false && (t.image.width || t.image.naturalWidth)) ? res() : setTimeout(chk, 50)); chk(); });
  window.THREE = THREE; window.S = { renderer, scene, camera, objs, lights, M, bgMat };
  // ?timeline=<path> loads a motion (module exporting setup(S) and renderAt(t)); without it, show('station') poses one model
  const tlp = new URLSearchParams(location.search).get('timeline');
  if (tlp) { const tl = await import(tlp); await tl.setup(window.S); window.renderAt = (t) => tl.renderAt(t); }
  window.show = (name, az = 25, el = 12, r = 13, ty = 1.6) => { for (const k of ['station', 'panel', 'bigbag', 'smallbag', 'carton', 'battery']) objs[k].visible = k === name; const a = az * Math.PI / 180, e = el * Math.PI / 180; camera.position.set(Math.sin(a) * Math.cos(e) * r, ty + Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r); camera.lookAt(0, ty, 0); renderer.render(scene, camera); };
  if (!tlp) show('station');
  window.READY = true;
}
init().catch(e => { console.error('INIT', e.stack || e); window.ERR = String(e.stack || e); });

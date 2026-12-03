// ตัดหญ้าให้วัว — เกม FPS สำหรับไลฟ์ TikTok แนวนอน
import * as THREE from 'three';
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';
import { buildBank } from './synth.js';
import { buildFx, outdoorIR } from './fx2.js';

// ================= ตั้งค่า =================
const TITLE = 'ตัดไม่หมด ไม่ลงไลฟ์';
const VERSION = '24-11 เหรียญ17';
const CONFIG = {
  wsUrl: `ws://${location.host || 'localhost:47890'}`,
  musicVolume: 0.15,           // เพลงประกอบ 15%
  sfxVolume: 0.55,
  tengCutVolume: 1.2,          // เสียงใบมีดตัดตัวไอ้เท่งแบบต่อเนื่อง
  fightVolume: 0.6,            // เสียงต่อสู้ไอ้เท่ง
  voiceVolume: 1.6,            // เสียงพูด (สิริ)
  mowVolume: 0.6,              // เสียงเครื่อง+ตัดหญ้า (1 = เท่าเดิม)
  bladeSize: 1.5,              // ขนาดใบมีด (ระยะตัดเท่ากับวงใบมีดที่เห็นเสมอ)
  swingSpeed: 2.3, swingAngle: 0.26,   // ความเร็ว/ความกว้างการโยกแขน (มากไปตาลาย)
  snakes: 2, snakeSlowSec: 20, snakeSlow: .5,   // งูบองหลาในพงหญ้า: จำนวน, โดนฉกเดินช้ากี่วิ, เหลือความเร็วกี่เท่า
  walk: 3.9, sprint: 5.4,
  autoAfterIdle: 20,           // ไม่มีคนบังคับกี่วินาที บอทตัดแทน (0 = ปิด)
  maxOverflow: 60000,          // หญ้าที่รอขึ้นเมื่อทุ่งเต็ม
  chat: { enabled: true, cooldown: 5, amount: 20 },
  likeRewards: false,          // true = กดใจครบ 100 ครั้ง ลดหญ้า 20 ต้น
  // ชุดของขวัญเดียวกับ football-push: side 'help' = ช่วยตัด, 'block' = แกล้ง
  gifts: [
    { gift: 'Rose',            coins: 1,     side: 'help',  fx: 'sickle',  n: 100,   label: 'เกี่ยวหญ้า',   sub: '-100',     thumb: 'sickle' },
    { gift: 'Finger Heart',    coins: 5,     side: 'help',  fx: 'herb',    sec: 10,  label: 'น้ำสมุนไพร',   sub: 'วิ่งเร็ว 10 วิ', thumb: 'herb' },
    { gift: 'Hand Heart',      coins: 100,   side: 'help',  fx: 'cows',    n: 3000,  label: 'วัว 3 ตัว',    sub: '-3,000',   thumb: 'cow' },
    { gift: 'Galaxy',          coins: 1000,  side: 'help',  fx: 'tractor', n: 10000, label: 'รถไถลุย',      sub: '-10,000',  thumb: 'tractor' },
    { gift: 'Lion',            coins: 29999, side: 'help',  fx: 'gold',              label: 'วัวทองยักษ์',  sub: 'เกลี้ยงทุ่ง!',  thumb: 'gold' },
    { gift: 'TikTok',          coins: 1,     side: 'block', fx: 'grow',    n: 100,   label: 'หญ้างอก',      sub: '+100',     thumb: 'sprout' },
    { gift: 'Spinning Soccer', coins: 5,     side: 'block', fx: 'stall',             label: 'เครื่องดับ',   sub: 'สตาร์ทใหม่', thumb: 'engine' },
    { gift: 'Confetti',        coins: 100,   side: 'block', fx: 'rain',    n: 3000, sec: 15, label: 'ฝนตกหนัก', sub: '+3,000', thumb: 'raincloud' },
    { gift: 'Fireworks',       coins: 1088,  side: 'block', fx: 'bull',    n: 10000, sec: 20, label: 'วัวบ้าขวิด', sub: '+10,000', thumb: 'bull' },
    { gift: 'Sam the Whale',   coins: 30000, side: 'block', fx: 'flood',             label: 'หญ้าท่วมทุ่ง', sub: 'เต็มทุ่ง!',    thumb: 'tallgrass' },
  ],
};
const CDN = 'https://p16-webcast.tiktokcdn.com/img/';
const GIFT_ICONS = {
  'Rose': CDN + 'maliva/webcast-va/eba3a9bb85c33e017f3648eaf88d7189~tplv-obj.webp',
  'Finger Heart': CDN + 'maliva/webcast-va/a4c4dc437fd3a6632aba149769491f49.png~tplv-obj.webp',
  'Hand Heart': CDN + 'alisg/webcast-sg/resource/374dfe46d5b09ce1db19be06202d34f5.png~tplv-obj.webp',
  'Galaxy': CDN + 'maliva/webcast-va/resource/79a02148079526539f7599150da9fd28.png~tplv-obj.webp',
  'Lion': CDN + 'maliva/webcast-va/4fb89af2082a290b37d704e20f4fe729~tplv-obj.webp',
  'TikTok': CDN + 'maliva/webcast-va/802a21ae29f9fae5abe3693de9f874bd~tplv-obj.webp',
  'Spinning Soccer': CDN + 'alisg/webcast-sg/resource/74a30ed3492d3e7d317efe7e10c3ba51.png~tplv-obj.webp',
  'Confetti': CDN + 'alisg/webcast-sg/resource/472bf660b0804bb37f616d173edb8a9d.png~tplv-obj.webp',
  'Fireworks': CDN + 'maliva/webcast-va/9494c8a0bc5c03521ef65368e59cc2b8~tplv-obj.webp',
  'Sam the Whale': CDN + 'maliva/webcast-va/f48a1887eb88238738996bb997b31c0f.png~tplv-obj.webp',
};
const GIFT_EMOJI = { 'Rose': '🌹', 'Finger Heart': '🫰', 'Hand Heart': '🫶', 'Galaxy': '🌌', 'Lion': '🦁', 'TikTok': '🎵', 'Spinning Soccer': '⚽', 'Confetti': '🎊', 'Fireworks': '🎆', 'Sam the Whale': '🐳' };

const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const pick = a => a[Math.floor(Math.random() * a.length)];
const fmt = n => Math.round(n).toLocaleString('en-US');

// ================= ฉาก =================
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
const MAX_PIXELS = 2.4e6;   // ~1080p: ไลฟ์ส่ง 1080p อยู่แล้ว เกินนี้เปลือง GPU เปล่า
let quality = 1;
const basePR = () => Math.min(devicePixelRatio, 1.5, Math.sqrt(MAX_PIXELS / Math.max(1, innerWidth * innerHeight)));
const baseFov = () => (innerWidth / innerHeight < 1.5 ? 76 : 70);   // 4:3 จอแคบกว่า เปิดมุมกล้องชดเชย
const fitView = () => { renderer.setPixelRatio(Math.max(.5, basePR() * quality)); renderer.setSize(innerWidth, innerHeight); };
renderer.setPixelRatio(basePR());
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 420);
camera.rotation.order = 'YXZ';
scene.fog = new THREE.Fog(0xcfe6ee, 55, 260);
const hemi = new THREE.HemisphereLight(0xdff2ff, 0x6f8a3c, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);

const PRESETS = [
  { top: 0x3f9be0, mid: 0x9fd6f5, low: 0xf3f2d8, sun: 0xfff1d2, si: 2.6, hi: 1.25, fog: 0xd3e9ee, dir: [0.55, 0.75, 0.35] },   // สาย
  { top: 0x5f8fd0, mid: 0xf6c98e, low: 0xffe3b0, sun: 0xffc98a, si: 2.9, hi: 1.05, fog: 0xf3dcb8, dir: [0.8, 0.42, -0.2] },   // เย็น
  { top: 0x4aa6d8, mid: 0xb6e2ee, low: 0xeef6dc, sun: 0xfff8e6, si: 2.4, hi: 1.4, fog: 0xdcefe9, dir: [-0.45, 0.85, 0.3] },   // เช้า
];
const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sd: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: new THREE.Color() }, dim: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sd, sc; uniform float dim;
    void main(){ vec3 n = normalize(d); float h = max(n.y, 0.); vec3 c = mix(low, mid, smoothstep(0., .22, h)); c = mix(c, top, smoothstep(.15, .75, h));
    float s = max(dot(n, sd), 0.); c += sc * (pow(s, 900.) * 3. + pow(s, 24.) * .28 + pow(s, 5.) * .1);
    c = mix(c, vec3(.36,.42,.48) * (1. + .25 * h), dim * .85); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
}));
sky.frustumCulled = false; scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
// กลางวัน-กลางคืนในสวนเดียว: 1 วันในเกม = DAY_LEN วินาที (เช้า → สาย → บ่าย → เย็น → โพล้เพล้ → กลางคืน → เช้ามืด)
const DAY_LEN = 600, DAY_START = .03;
const DUSK = { top: 0x2b3d78, mid: 0xd07a52, low: 0xffb272, sun: 0xff9a5a, si: 1.5, hi: .85, fog: 0xc08a70, dir: [.85, .3, -.35] }, NIGHT = { top: 0x0b1a3f, mid: 0x1d3566, low: 0x3d5a86, sun: 0xa9c4ff, si: 1.15, hi: .82, fog: 0x2a426b, dir: [-.4, .7, .45] }, DAWN = { top: 0x3a5590, mid: 0xe0a084, low: 0xffd6ae, sun: 0xffc59a, si: 1.5, hi: .95, fog: 0xd6b8a4, dir: [-.75, .34, .4] };
const KEYF = [[0, PRESETS[2]], [.2, PRESETS[0]], [.46, PRESETS[0]], [.58, PRESETS[1]], [.655, DUSK], [.71, NIGHT], [.92, NIGHT], [.965, DAWN], [1, PRESETS[2]]];
const preset = { si: 2.4, hi: 1.3, cloud: 1 }; let nightK = 0, dayT = 0, dayNo = 0; const _ca = new THREE.Color(), _va = new THREE.Vector3(), _vb = new THREE.Vector3();
const dayPhase = () => time / DAY_LEN + DAY_START;
function applyDay(force) {
  const raw = dayPhase(), ph = raw % 1; dayNo = Math.floor(raw); let k = 0; while (k < KEYF.length - 2 && ph >= KEYF[k + 1][0]) k++; const [t0, a] = KEYF[k], [t1, b] = KEYF[k + 1]; let u = (ph - t0) / (t1 - t0); u = u * u * (3 - 2 * u);
  const mix = (o, n) => o.setHex(a[n]).lerp(_ca.setHex(b[n]), u); mix(skyU.top.value, 'top'); mix(skyU.mid.value, 'mid'); mix(skyU.low.value, 'low'); mix(skyU.sc.value, 'sun'); mix(sun.color, 'sun'); mix(scene.fog.color, 'fog'); preset.si = lerp(a.si, b.si, u); preset.hi = lerp(a.hi, b.hi, u); skyU.sd.value.copy(_va.set(...a.dir).normalize().lerp(_vb.set(...b.dir).normalize(), u)).normalize();
  const was = nightK; nightK = clamp((ph - .655) / .05, 0, 1) * clamp((.965 - ph) / .05, 0, 1); preset.cloud = 1 - .65 * nightK; scene.environmentIntensity = .45 * (1 - .6 * nightK); stars.material.opacity = nightK; stars.visible = fliesP.visible = nightK > .02; for (const l of lamps) l.material.opacity = nightK * .85;
  if (!force && was > 0 && nightK === 0 && ph > .9) Snd.hit('rooster', .5);
  if (!envRT) { const es = new THREE.Scene(); es.add(sky); envRT = pmrem.fromScene(es, 0, 1, 500); scene.add(sky); scene.environment = envRT.texture; }
}
const stars = (() => { const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = .08 + Math.random() * .9, q = Math.sqrt(1 - Math.min(1, y * y)); p.set([Math.cos(a) * q * 365, y * 365, Math.sin(a) * q * 365], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
const FLY = { t: { value: 0 }, k: { value: 0 } };
const fliesP = (() => { const n = 220, p = new Float32Array(n * 3), d = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([(Math.random() - .5) * 46, .3 + Math.random() * 2.3, (Math.random() - .5) * 46], i * 3); d[i] = Math.random() * 6.28; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(d, 1)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: FLY, vertexShader: 'attribute float seed; uniform float t, k; varying float a; void main(){ vec3 p = position; p.x += sin(t * .6 + seed * 3.) * 1.2; p.y += sin(t * .9 + seed * 5.) * .4; p.z += cos(t * .5 + seed * 2.) * 1.2; vec4 m = modelViewMatrix * vec4(p, 1.); a = k * pow(.5 + .5 * sin(t * 2. + seed * 7.), 3.); gl_PointSize = clamp(150. / -m.z, 2., 26.); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; float g = pow(max(0., 1. - d), 2.); gl_FragColor = vec4(vec3(.85, 1., .35) * g, g * a); }' })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
const lamps = [];

// เมฆ
const puff = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const px = 128 + rnd(-80, 80), py = 74 + rnd(-24, 18), r = rnd(18, 44) * (1 - Math.abs(px - 128) / 190); const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); } return new THREE.CanvasTexture(c); })();
const clouds = [];
for (let i = 0; i < 16; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: .85, fog: false, depthWrite: false }));
  const a = i / 16 * 6.283 + rnd(.3), r = rnd(230, 330); s.position.set(Math.cos(a) * r, rnd(62, 135), Math.sin(a) * r); const k = rnd(60, 120); s.scale.set(k, k * .42, 1); s.userData = { a, r, v: rnd(.002, .005) }; clouds.push(s); scene.add(s);
}

// ================= โหลดโมเดล =================
const MODELS = {};
const uTime = { value: 0 };
const NAMES = ['mower', 'cow', 'tractor', 'coconut', 'areca', 'banana', 'rubber', 'house', 'birdcage', 'fence', 'hay', 'rubbersheet', 'karst', 'chicken', 'cocodrink', 'sickle', 'sprout', 'tallgrass', 'raincloud', 'stump', 'herb', 'cobra'];
const loader = new GLTFLoader();
let loaded = 0;
await Promise.all(NAMES.map(async n => {
  const g = await loader.loadAsync(`models/${n}.glb`);
  g.scene.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = n !== 'karst'; o.receiveShadow = true;
    const part = partName(o, n);
    if (part === 'leaf') {   // ใบไม้ไหวตามลม
      o.material = o.material.clone(); o.material.side = THREE.DoubleSide;
      o.material.onBeforeCompile = s => { s.uniforms.uTime = uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float sw = .035 * max(0., position.y - 1.); transformed.x += sin(uTime * 1.3 + position.y * .6 + position.x * .7) * sw; transformed.z += cos(uTime * 1.1 + position.x * .9) * sw * .8;'); };
    }
  });
  MODELS[n] = g.scene; $('go').textContent = `กำลังโหลด ${Math.round(++loaded / NAMES.length * 100)}%`;
}));
function partName(o, model) { for (let p = o; p; p = p.parent) if (p.name.startsWith(model + '_')) return p.name.slice(model.length + 1).replace(/[._]?\d+$/, ''); return ''; }
function inst(name) {   // สำเนาโมเดลแบบแยกชิ้นส่วน
  const g = MODELS[name].clone(true); const parts = {};
  g.traverse(o => { if (o.name.startsWith(name + '_') && !parts[o.name.slice(name.length + 1)]) parts[o.name.slice(name.length + 1)] = o; });
  return { g, parts };
}
const tinted = new Map();   // วัสดุย้อมสีใช้ร่วมกันทุกตัว (ไม่สร้างใหม่ทุกครั้งที่วัวเกิด)
function retint(g, fn, key) { g.traverse(o => { if (!o.isMesh) return; const k = key && key + o.material.uuid; let m = k && tinted.get(k); if (!m) { m = o.material.clone(); fn(m); if (k) tinted.set(k, m); } o.material = m; }); }
function scatter(name, list, shadow = true, split = false) {
  if (split) { const sec = Array.from({ length: 8 }, () => []); for (const it of list) sec[Math.floor((Math.atan2(it[1], it[0]) / 6.2832 + 1) * 8) % 8].push(it); for (const l of sec) if (l.length) scatter(name, l, shadow); return; }   // แบ่ง 8 ทิศ ทิศที่ไม่อยู่ในจอไม่ต้องวาด   // วางหลายต้นด้วย InstancedMesh: [x, z, rotY, scale, y]
  const root = MODELS[name]; root.updateMatrixWorld(true); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  root.traverse(o => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length); im.castShadow = shadow && o.castShadow; im.receiveShadow = shadow;
    list.forEach(([x, z, r, s, y = 0], i) => { m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m.multiply(o.matrixWorld)); });
    im.computeBoundingSphere(); scene.add(im);
  });
}

async function loadModel(n) { if (MODELS[n]) return MODELS[n]; const g = await loader.loadAsync(`models/${n}.glb`); g.scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return MODELS[n] = g.scene; }

// ================= ทุ่งหญ้า =================
const SP = 0.28, FW = 412 * SP, FD = 300 * SP, HX = FW / 2, HZ = FD / 2, GRASS = 120000;   // สวน 115×84 ม. หญ้า 120,000 ต้นพอดีทุกด่าน
// ฉากวางไว้กับทุ่งเดิม 48×36: ของในทุ่งกระจายตามสัดส่วน ของนอกทุ่งเลื่อนออกตามขอบใหม่
const DX = HX - 24, DZ = HZ - 18, WAVE_R = Math.hypot(FW, FD) + 2;
const OUT = (x, z) => Math.abs(x) < 24 && Math.abs(z) < 18 ? [x * HX / 24, z * HZ / 18] : [Math.abs(x) >= 24 ? x + Math.sign(x) * DX : x, Math.abs(z) >= 18 ? z + Math.sign(z) * DZ : z * (Math.abs(x) >= 24 ? HZ / 18 : 1)];
const GW = 412, GH = 300, N = GW * GH;
const LV_H = [0.07, 0.52, 0.92, 1.35], HMAX = 1.6;
const lvl = new Uint8Array(N), cur = new Float32Array(N), delay = new Float32Array(N), hitAt = new Float32Array(N), ok = new Uint8Array(N).fill(1), active = new Uint8Array(N);
let activeList = [];
const tex = new Uint8Array(N * 2);
const grassTex = new THREE.DataTexture(tex, GW, GH, THREE.RGFormat, THREE.UnsignedByteType); grassTex.magFilter = grassTex.minFilter = THREE.LinearFilter;
const OBST = [[-13, -8, .5], [11.5, 7.5, .45], [-6, 10.5, .55], [16, -9, .5], [3, -3.5, .5], [-18, 5, .9]].map(([x, z, q]) => [...OUT(x, z), q]);   // ต้นไม้/ตอในทุ่ง
const cx = i => -HX + ((i % GW) + .5) * SP, cz = i => -HZ + (Math.floor(i / GW) + .5) * SP;
for (let i = 0; i < N; i++) for (const [x, z, r] of OBST) if (Math.hypot(cx(i) - x, cz(i) - z) < r) ok[i] = 0;
// ตัดมุมทุ่งให้โค้ง จนเหลือช่องหญ้า GRASS ช่องพอดี
const trimmed = new Uint8Array(N);
{ const e = i => (Math.abs(cx(i)) / HX) ** 6 + (Math.abs(cz(i)) / HZ) ** 6, L = []; for (let i = 0; i < N; i++) if (ok[i]) L.push(i); L.sort((a, b) => e(b) - e(a)); for (let k = 0; k < L.length - GRASS; k++) { ok[L[k]] = 0; trimmed[L[k]] = 1; } }
const okCount = ok.reduce((a, b) => a + b, 0);
let total = 0, pending = 0, initial = 1, peak = 1;
const left = () => total + pending;
// ลำดับสุ่มแบบคงที่ไว้เติมหญ้ากระจายทั้งทุ่ง
const perm = new Uint32Array(N).map((_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
let permAt = 0;
function wake(i) { if (!active[i]) { active[i] = 1; activeList.push(i); } }
function setLevel(i, v, d = 0) { total += v - lvl[i]; lvl[i] = v; delay[i] = d; wake(i); }
function writeTex(i) { tex[i * 2] = clamp(cur[i] / HMAX * 255, 0, 255); }
function animGrass(dt) {
  if (!activeList.length) return;
  let w = 0; const A = activeList;
  for (let q = 0, n = A.length; q < n; q++) { const i = A[q];
    if (delay[i] > 0) { delay[i] -= dt; A[w++] = i; continue; }
    const t = LV_H[lvl[i]]; const was = cur[i];
    if (t < was) { if (was - t > .2 && Math.random() < (delay[i] < 0 ? .35 : 0)) clip(cx(i), was * .6, cz(i), 1); cur[i] = t; }
    else cur[i] = Math.min(t, was + Math.max(.02, (t - was) * 7 * dt + .25 * dt));
    writeTex(i);
    if (Math.abs(cur[i] - t) > .004) A[w++] = i; else { cur[i] = t; active[i] = 0; delay[i] = 0; }
  }
  A.length = w; grassTex.needsUpdate = true;
}
// เพิ่มหญ้า: center = รอบจุดนั้นก่อน, ไม่มี = กระจายทั้งทุ่ง
function addGrass(n, center, wave = .08) {
  n = Math.round(n); const want = n;
  if (center) {
    const R = 9, list = [];
    const x0 = Math.max(0, Math.floor((center.x - R + HX) / SP)), x1 = Math.min(GW - 1, Math.floor((center.x + R + HX) / SP)), z0 = Math.max(0, Math.floor((center.z - R + HZ) / SP)), z1 = Math.min(GH - 1, Math.floor((center.z + R + HZ) / SP));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = z * GW + x; if (!ok[i] || lvl[i] > 2) continue; const d = Math.hypot(cx(i) - center.x, cz(i) - center.z); if (d < R) list.push([i, d + Math.random() * .6 + lvl[i] * 4.5, d]); }
    list.sort((a, b) => a[1] - b[1]);
    for (const [i, , d] of list) { if (n <= 0) break; setLevel(i, lvl[i] + 1, d * wave); n--; }
  }
  for (let L = 0; L < 3 && n > 0; L++) for (let k = 0; k < N && n > 0; k++) { const i = perm[permAt = (permAt + 1) % N]; if (ok[i] && lvl[i] === L) { setLevel(i, L + 1, Math.random() * .8); n--; } }
  if (n > 0) pending = Math.min(CONFIG.maxOverflow, pending + n);
  return want;
}
// ลดหญ้า n ต้น จากใกล้จุด center ออกไป (ตัดเป็นวงคลื่น)
function removeGrass(n, center) {
  n = Math.round(Math.min(n, left())); const want = n, B = Array.from({ length: 300 }, () => []);
  for (let i = 0; i < N; i++) if (lvl[i]) B[Math.min(299, Math.floor(Math.hypot(cx(i) - center.x, cz(i) - center.z) * 2))].push(i);
  for (let b = 0; b < 300 && n > 0; b++) for (const i of B[b]) { if (n <= 0) break; const t = Math.min(lvl[i], n); setLevel(i, lvl[i] - t, .02 + Math.min(1.6, b * .035)); n -= t; }
  if (n > 0) pending = Math.max(0, pending - n);
  return want;
}
// ตัดในวงกลม คืนจำนวนที่ตัดได้
let mowShade = 160;
function cutAt(x, z, r, { full = false, parts = .25, max = 1e9 } = {}) {
  let got = 0; const now = uTime.value;
  const x0 = Math.max(0, Math.floor((x - r + HX) / SP)), x1 = Math.min(GW - 1, Math.floor((x + r + HX) / SP)), z0 = Math.max(0, Math.floor((z - r + HZ) / SP)), z1 = Math.min(GH - 1, Math.floor((z + r + HZ) / SP));
  for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
    const i = gz * GW + gx; if (!lvl[i] || got >= max) continue;
    const dx = cx(i) - x, dz = cz(i) - z; if (dx * dx + dz * dz > r * r) continue;
    if (!full) { if (now - hitAt[i] < .13) continue; hitAt[i] = now; }
    const t = full ? Math.min(lvl[i], max - got) : 1; got += t; const h = cur[i];
    setLevel(i, lvl[i] - t, 0); tex[i * 2 + 1] = mowShade;
    if (Math.random() < parts) clip(cx(i), h * .5 + .1, cz(i), 1 + (Math.random() < .5), dx, dz);
  }
  return got;
}
function levelAt(x, z) { const gx = Math.floor((x + HX) / SP), gz = Math.floor((z + HZ) / SP); return gx < 0 || gz < 0 || gx >= GW || gz >= GH ? 0 : lvl[gz * GW + gx]; }

const gU = { uTex: { value: grassTex }, uTime, uBlade: { value: new THREE.Vector4(0, -99, 0, 1) }, uFeet: { value: new THREE.Vector3() }, uWind: { value: 1 } };
const NOISE = 'float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); } float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }\n';
const grassMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
grassMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, gU);
  s.vertexShader = `attribute vec4 aOff; attribute vec2 aCell; attribute vec3 aBl; uniform sampler2D uTex; uniform float uTime, uWind; uniform vec4 uBlade; uniform vec3 uFeet; varying vec3 vG;\n${NOISE}` + s.vertexShader
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(sin(aOff.z + aBl.x) * .28, 1., cos(aOff.z + aBl.x) * .28));')
    .replace('#include <begin_vertex>', `
      vec2 tx = texelFetch(uTex, ivec2(aCell), 0).rg; float H = tx.r * ${HMAX.toFixed(2)};
      float tall = smoothstep(.1, .45, H), t = position.y, rs = aOff.w;
      float ang = aOff.z + aBl.x, ca = cos(ang), sa = sin(ang);
      float hgt = H * (aBl.y * (.82 + .36 * rs));
      float wd = position.x * mix(1.5, 1.0 + H * .35, tall);
      float lean = aBl.z * hgt * t * t;
      vec3 p = vec3(ca * wd + sa * (lean + position.z), hgt * t, -sa * wd + ca * (lean + position.z));
      p.xz += aOff.xy + vec2(sa, ca) * .07 * (1. + aBl.z);
      float g1 = nz(p.xz * .16 + vec2(uTime * .55, uTime * .3)), g2 = sin(uTime * 3.1 + p.x * 1.7 + p.z * 1.2 + rs * 3.);
      vec2 w = (vec2(.85, .5) * (g1 - .35) * .9 + g2 * .07) * uWind; p.xz += w * t * t * hgt * .62; p.y -= dot(w, w) * t * t * hgt * .18;
      vec2 bd = p.xz - uBlade.xz; float bl = length(bd); float bf = smoothstep(uBlade.w * 1.7, uBlade.w * .5, bl) * t; p.xz += bd / max(bl, .01) * bf * min(hgt, .9) * .55; p.y *= 1. - bf * .35;
      vec2 fd = p.xz - uFeet.xz; float fl = length(fd); float ff = smoothstep(.85, .1, fl) * t; p.xz += fd / max(fl, .01) * ff * .4; p.y *= 1. - ff * .5;
      vec3 transformed = p;
      float pat = nz(aOff.xy * .22) * .65 + nz(aOff.xy * .9) * .35;
      vec3 base = mix(vec3(.028,.105,.016), vec3(.04,.14,.02), pat), tip = mix(vec3(.17,.46,.05), vec3(.40,.62,.10), pat * .75 + rs * .25);
      tip = mix(tip, vec3(.66,.66,.27), smoothstep(.75, 1.3, H) * .55 * step(.35, rs));
      vec3 tl = mix(base, tip, pow(t, 1.15)); tl *= .8 + g1 * .5 * t;
      vec3 cut = mix(vec3(.20,.42,.07), vec3(.33,.55,.12), tx.g) * (.72 + .4 * t);
      vG = mix(cut, tl, tall);`);
  s.fragmentShader = 'varying vec3 vG;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vG;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
};
function tuftGeo(blades, width) {
  const pos = [], bl = [], idx = [];
  for (let b = 0; b < blades; b++) {
    const a = b / blades * 6.283 + rnd(.8), h = rnd(.68, 1.08), ln = rnd(.12, .55), o = pos.length / 3;
    for (const [x, y] of [[-.5, 0], [.5, 0], [-.42, .5], [.42, .5], [0, 1]]) { pos.push(x * width, y, 0); bl.push(a, h, ln); }
    idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4);
  }
  return { pos: new THREE.Float32BufferAttribute(pos, 3), bl: new THREE.Float32BufferAttribute(bl, 3), idx };
}
const chunks = []; const CH = 22;
{
  const near = tuftGeo(8, .052), far = tuftGeo(3, .12), mini = tuftGeo(2, .2);
  for (let z0 = 0; z0 < GH; z0 += CH) for (let x0 = 0; x0 < GW; x0 += CH) {
    const off = [], cell = [];
    for (let z = z0; z < Math.min(GH, z0 + CH); z++) for (let x = x0; x < Math.min(GW, x0 + CH); x++) { const i = z * GW + x; if (!ok[i]) continue; off.push(cx(i) + rnd(-.12, .12), cz(i) + rnd(-.12, .12), rnd(6.283), Math.random()); cell.push(x, z); }
    const ao = new THREE.InstancedBufferAttribute(new Float32Array(off), 4), ac = new THREE.InstancedBufferAttribute(new Float32Array(cell), 2);
    const mk = g => { const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', g.pos); geo.setAttribute('normal', g.pos); geo.setAttribute('aBl', g.bl); geo.setIndex(g.idx); geo.setAttribute('aOff', ao); geo.setAttribute('aCell', ac); geo.instanceCount = cell.length / 2; const c = new THREE.Vector3(-HX + (x0 + CH / 2) * SP, .6, -HZ + (z0 + CH / 2) * SP); geo.boundingSphere = new THREE.Sphere(c, CH * SP * .75 + 1); const m = new THREE.Mesh(geo, grassMat); m.receiveShadow = true; scene.add(m); return m; };
    const c = { x0, z0, tall: true, x: -HX + (x0 + CH / 2) * SP, z: -HZ + (z0 + CH / 2) * SP, near: mk(near), far: mk(far), mini: mk(mini) }; chunks.push(c);
  }
}
// พื้นดิน
{
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = s => {
    s.uniforms.uTex = gU.uTex;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = `varying vec3 vW; uniform sampler2D uTex;\n${NOISE}` + s.fragmentShader.replace('#include <color_fragment>', `
      vec2 uv = (vW.xz + vec2(${HX.toFixed(3)}, ${HZ.toFixed(3)})) / vec2(${(GW * SP).toFixed(3)}, ${(GH * SP).toFixed(3)}); vec2 f = texture2D(uTex, uv).rg;
      float in1 = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
      float n = nz(vW.xz * .5) * .5 + nz(vW.xz * 2.3) * .3 + nz(vW.xz * 9.) * .2;
      vec3 lawn = mix(vec3(.17,.34,.06), vec3(.30,.48,.11), n); vec3 cut = mix(vec3(.20,.40,.07), vec3(.34,.54,.13), f.g) * (.78 + .45 * n);
      vec3 unc = vec3(.035,.10,.016) * (.7 + n * .6); vec3 fld = mix(cut, unc, smoothstep(.06, .24, f.r));
      float path = smoothstep(1.5, .9, abs(vW.x - sin(vW.z * .25) * .8)) * step(vW.z, ${(-HZ).toFixed(3)}) * smoothstep(${(-60 - DZ).toFixed(2)}, ${(-20 - DZ).toFixed(2)}, vW.z);
      path = max(path, smoothstep(1.1, .2, abs(abs(vW.x) - ${(HX + 2.2).toFixed(3)}) ) * .35 * step(abs(vW.z), ${(HZ + 6).toFixed(3)}) * nz(vW.xz * .8));
      lawn = mix(lawn, mix(vec3(.52,.32,.17), vec3(.66,.44,.26), n), path);
      diffuseColor.rgb = mix(lawn, fld, in1);`);
  };
  const g = new THREE.Mesh(new THREE.CircleGeometry(300, 48).rotateX(-Math.PI / 2), mat); g.receiveShadow = true; scene.add(g);
}

// ================= ของรอบทุ่ง (บ้านๆ แดนใต้) =================
{
  const mk = (n, x, z, r = 0, s = 1) => { const g = MODELS[n].clone(true); const o = OUT(x, z); g.position.set(o[0], 0, o[1]); g.rotation.y = r; g.scale.setScalar(s); scene.add(g); return g; };
  mk('house', -9, -27.5, .06, 1.15); mk('birdcage', -3.2, -22.2, .5); mk('birdcage', -15.5, -22.4, 2.2); mk('rubbersheet', -20.5, -22.6, .15); mk('rubbersheet', -20.2, -24, .1);
  const fl = []; for (let x = -HX; x < HX - 1; x += 3.06) { fl.push([x + 1.2, HZ + .9, 0, 1]); if (Math.abs(x + 1) > 2) fl.push([x + 1.2, -HZ - .9, 0, 1]); } for (let z = -HZ + .7; z < HZ - .4; z += 3.06) { fl.push([HX + .9, z + .8, Math.PI / 2, 1]); fl.push([-HX - .9, z + .8, Math.PI / 2, 1]); } for (const [x, z, r] of [[12, -27, 0], [15, -27, 0], [18, -27, 0], [21, -27, 0], [10.4, -25.4, 1.57], [10.4, -22.4, 1.57], [22.8, -25.4, 1.57], [22.8, -22.4, 1.57]]) fl.push([x, z - DZ, r, 1]);
  scatter('fence', fl);
  const tree = (n, pts) => scatter(n, pts.map(([x, z, s = 1]) => [...OUT(x, z), rnd(6.28), s * rnd(.88, 1.15)]));
  tree('coconut', [[-13, -8, .8], [11.5, 7.5, .75], [-26, -21], [-29, 4], [-28, 14], [27, -14], [28.5, -3], [27.5, 15], [10, 22], [-12, 23], [0, 26], [20, 24], [-22, 24], [7, -31], [-20, -33], [30, 25]]);
  tree('rubber', [[-6, 10.5, .7]]);
  tree('banana', [[-18, 5, .9], [-17.4, -25], [-18.5, -27.5], [-16.8, -29], [1.5, -29], [2.8, -31], [26.5, 5], [27.5, 7], [-27, -8], [-27.6, -5.5], [16, 21.5], [-3, 21.5], [-5, 22.5]]);
  tree('areca', [[-21, -23], [-1, -33], [26.8, -20], [29, 9.5], [-28, -15], [-30, -1], [4, 23], [-18, 21.5], [24, 21]]);
  mk('stump', 16, -9, 0, 1.1); mk('stump', 3, -3.5, 1, 1);
  // สวนยางแถวตรงรอบนอก
  const rub = []; for (let x = -96; x <= 96; x += 6.2) for (let k = 0; k < 3; k++) { if (k > 0 || Math.abs(x) > 3) rub.push([x + rnd(-.5, .5), 33 + DZ + k * 7 + rnd(.8), rnd(6.28), rnd(.9, 1.25)]); rub.push([x, -42 - DZ - k * 7, rnd(6.28), rnd(.9, 1.25)]); } for (let z = -32 - DZ; z < 30 + DZ; z += 6.2) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) rub.push([s * (38 + DX + k * 7), z + rnd(.8), rnd(6.28), rnd(.9, 1.2)]);
  scatter('rubber', rub, false, true);
  scatter('karst', [[-95, -150, .2, 3.1], [30, -175, -.15, 3.4], [130, -120, -.8, 2.8], [-165, -20, 1.4, 3], [165, 30, -1.5, 2.8], [-60, 165, 3, 3], [90, 160, 3.4, 2.6]], false, true);
  // หญ้าตกแต่งนอกรั้ว
  const tg = []; for (let i = 0; i < 460; i++) { const a = rnd(6.283), x = Math.cos(a) * rnd(27 + DX, 36 + DX), z = Math.sin(a) * rnd(22 + DZ, 31 + DZ); if (Math.abs(x) < HX + 2 && Math.abs(z) < HZ + 2) continue; if (z < -HZ && z > -33 - DZ && x > -24 && x < 24) continue; tg.push([x, z, rnd(6.28), rnd(.35, .75)]); } scatter('tallgrass', tg, false, true);
}
// ไฟบ้านกับร้านน้ำชาตอนกลางคืน
{ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,226,150,1)'); g.addColorStop(.25, 'rgba(255,190,90,.5)'); g.addColorStop(1, 'rgba(255,160,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); for (const [X, y, z, k] of [[-11, 3.9, -27.6, 4], [-7.1, 3.9, -27.6, 4], [5, 3, -21.2, 5], [1, 2.6, -21, 2.4], [16, 2.6, -25, 3]]) { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); l.position.set(X, y, z - DZ); l.scale.setScalar(k); scene.add(l); lamps.push(l); } }
const hay = MODELS.hay.clone(true); hay.position.set(16.5, 0, -22.6 - DZ); scene.add(hay);

// ================= วัว =================
function makeCow(kind) {
  const { g, parts } = inst('cow');
  if (kind === 'bull') retint(g, m => { m.color.setHex(0x5c4a44); }, 'bull');
  if (kind === 'gold') retint(g, m => { m.vertexColors = false; m.color.setHex(0xffc531); m.metalness = .85; m.roughness = .25; m.emissive.setHex(0x8a5200); m.emissiveIntensity = .55; }, 'gold');
  if (kind === 'white') retint(g, m => m.color.setHex(0xfff2e4).multiplyScalar(1.15), 'white');
  if (kind === 'brown') retint(g, m => m.color.setHex(0xb98468), 'brown');
  return { g, parts, ph: rnd(6), gait: 0, eat: 0, spd: 0 };
}
function animCow(c, dt) {
  c.ph += dt * (2 + c.spd * 2.1); const sw = Math.min(.75, c.spd * .22); const p = c.parts;
  p.legFL.rotation.x = Math.sin(c.ph) * sw; p.legBR.rotation.x = Math.sin(c.ph + .4) * sw; p.legFR.rotation.x = -Math.sin(c.ph) * sw; p.legBL.rotation.x = -Math.sin(c.ph + .4) * sw;
  c.hd = damp(c.hd || 0, c.eat ? .95 : 0, 6, dt); p.head.rotation.x = c.hd + Math.sin(c.ph * (c.eat ? 2.2 : .5)) * (c.eat ? .12 : .05);
  p.tail.rotation.z = Math.sin(c.ph * .8) * .35; p.body.position.y = Math.abs(Math.sin(c.ph)) * sw * .07;
}
const penCows = ['tan', 'white', 'brown', 'tan'].map((k, i) => { const c = makeCow(k); const x = 12.8 + i * 2.5; c.g.position.set(x, 0, -24.6 - DZ + (i % 2) * .5); c.g.rotation.y = Math.atan2(16.5 - x, 2.5); c.base = c.g.position.clone(); c.t = rnd(4); scene.add(c.g); return c; });
const chickens = Array.from({ length: 6 }, () => { const g = MODELS.chicken.clone(true); g.position.set(rnd(-14, 0), 0, rnd(-23, -20.5) - DZ); scene.add(g); return { g, t: 0, a: rnd(6.28), run: 0 }; });

// ================= เศษหญ้า + กระดาษโปรย =================
const PN = 1100, P = { x: new Float32Array(PN * 3), v: new Float32Array(PN * 3), r: new Float32Array(PN * 3), life: new Float32Array(PN), s: new Float32Array(PN) };
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, 1, 0], 3)); pGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
const pMesh = new THREE.InstancedMesh(pGeo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), PN); pMesh.frustumCulled = false; pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pMesh);
let pAt = 0; const _c = new THREE.Color(); const _o = new THREE.Object3D();
for (let i = 0; i < PN; i++) { pMesh.setColorAt(i, _c.set(0x77bb33)); P.life[i] = 0; }
function spawnP(x, y, z, vx, vy, vz, life, size, col) { const i = pAt = (pAt + 1) % PN; P.x.set([x, y, z], i * 3); P.v.set([vx, vy, vz], i * 3); P.r.set([rnd(6), rnd(6), rnd(6)], i * 3); P.life[i] = life; P.s[i] = size; pMesh.setColorAt(i, _c.set(col)); pMesh.instanceColor.needsUpdate = true; }
const CLIPC = ['#5fa52c', '#7cc23a', '#97d24a', '#4b8f24', '#c3dc6a'];
function clip(x, y, z, n, dx = 0, dz = 0) { for (let k = 0; k < n; k++) spawnP(x + rnd(-.1, .1), y, z + rnd(-.1, .1), rnd(-1.4, 1.4) + dx * 1.6, rnd(1.4, 4), rnd(-1.4, 1.4) + dz * 1.6, rnd(.6, 1.2), rnd(.1, .26), pick(CLIPC)); }
function confetti(x, y, z, n) { for (let k = 0; k < n; k++) spawnP(x + rnd(-6, 6), y + rnd(3), z + rnd(-6, 6), rnd(-2, 2), rnd(1, 5), rnd(-2, 2), rnd(2, 4), rnd(.12, .26), pick(['#ff5a45', '#ffd23e', '#7be34b', '#4fc3f7', '#ff8ad0'])); }
function animParts(dt) {
  for (let i = 0; i < PN; i++) {
    if (P.life[i] <= 0) { if (P.s[i]) { P.s[i] = 0; _o.scale.setScalar(0); _o.updateMatrix(); pMesh.setMatrixAt(i, _o.matrix); } continue; }
    P.life[i] -= dt; const k = i * 3; P.v[k + 1] -= 8.5 * dt; const dr = Math.exp(-1.6 * dt); P.v[k] *= dr; P.v[k + 2] *= dr; if (P.v[k + 1] < -2.4) P.v[k + 1] = -2.4;
    P.x[k] += P.v[k] * dt; P.x[k + 1] += P.v[k + 1] * dt; P.x[k + 2] += P.v[k + 2] * dt; if (P.x[k + 1] < .04) { P.x[k + 1] = .04; P.v[k] = P.v[k + 2] = 0; } else { P.r[k] += dt * 7; P.r[k + 1] += dt * 5; }
    _o.position.set(P.x[k], P.x[k + 1], P.x[k + 2]); _o.rotation.set(P.r[k], P.r[k + 1], P.r[k + 2]); const s = P.s[i] * Math.min(1, P.life[i] * 3); _o.scale.set(s * .35, s, s); _o.updateMatrix(); pMesh.setMatrixAt(i, _o.matrix);
  }
  pMesh.instanceMatrix.needsUpdate = true;
}
// วงคลื่น
const rings = [];
const ringGeo = new THREE.RingGeometry(.86, 1, 64).rotateX(-Math.PI / 2);
function ring(x, z, col, max, sp) { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, .35, z); scene.add(m); rings.push({ m, r: .2, max, sp }); }
// ฝน
const RN = 1500, rainPos = new Float32Array(RN * 6); for (let i = 0; i < RN; i++) { const x = rnd(-16, 16), y = rnd(0, 14), z = rnd(-16, 16); rainPos.set([x, y, z, x + .08, y + .75, z + .03], i * 6); }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3)); const rainM = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xcfe6f5, transparent: true, opacity: .55 })); rainM.visible = false; rainM.frustumCulled = false; scene.add(rainM);
// เสาไฟชี้ต้นที่เหลือ
const BN = 90, beacon = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .09, 5, 6, 1, true).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: .55, depthWrite: false }), BN); beacon.frustumCulled = false; beacon.count = 0; scene.add(beacon);

// ================= ผู้เล่น + เครื่องตัดหญ้า =================
const pl = { dash: 0, x: 0, z: HZ - 2, yaw: 0, pitch: -.27, vx: 0, vz: 0, kx: 0, kz: 0, stun: 0, fall: 0, safe: 0, bob: 0, shake: 0 };
const FALL = 2.3, FALL_AIR = .6, FALL_UP = .75;   // โดนวัวชน: เวลาล้มทั้งหมด / ช่วงลอย / ช่วงลุก (วินาที)
const rig = new THREE.Group(); scene.add(rig);
const mower = inst('mower'); const MS = 1.15, TILT = .4; mower.g.scale.setScalar(MS); rig.add(mower.g);
mower.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
mower.parts.arms.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); if (z > .2) a.setY(i, a.getY(i) - (z - .2) * 1.15); } o.geometry.computeVertexNormals(); });   // งอศอกลงให้พ้นจอ
const blade = mower.parts.blade; blade.rotation.order = 'XYZ';
const discTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); for (let i = 0; i < 150; i++) { x.strokeStyle = `rgba(${pick(['255,255,255', '200,215,225', '70,80,90'])},${rnd(.03, .16)})`; x.lineWidth = rnd(1, 4); x.beginPath(); const r = rnd(20, 124), a = rnd(6.28); x.arc(0, 0, r, a, a + rnd(1, 4)); x.stroke(); } x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 124, 0, 7); x.stroke(); return new THREE.CanvasTexture(c); })();
const disc = new THREE.Mesh(new THREE.CircleGeometry(.36, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: discTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); blade.parent.add(disc); disc.position.copy(blade.position); disc.position.y += .02; disc.rotation.order = 'XYZ';
let swing = 0, swPh = 0, rpm = 0, spinA = 0, pose = 0, bladeW = new THREE.Vector3(), herbT = 0, drinkT = 9, slowT = 0, speedT = 0, load = 0, jerk = 0;
let stall = 0;   // >0 = เครื่องดับ (ความคืบหน้าสตาร์ท 1→0)
const keys = {}; let lmb = false, auto = Q.has('auto'), idleT = 0, started = false, state = 'play', round = 1, time = 0, locked = false, autoIdle = false;

// ================= เสียง =================
// เตรียมเสียงไว้ตั้งแต่โหลด ไม่ให้ค้างตอนคลิกเริ่ม
const BANK = buildBank(new OfflineAudioContext(1, 1, 48000));
buildFx().then(f => Object.assign(BANK, f)).catch(e => console.error('fx2', e));
const Snd = {
  ctx: null, muted: false, music: null,
  init() {
    if (this.ctx) return; const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = C.createGain(); this.out.gain.value = CONFIG.sfxVolume; this.lim = C.createDynamicsCompressor(); Object.assign(this.lim.threshold, { value: -9 }); this.lim.ratio.value = 10; this.lim.knee.value = 6; this.lim.attack.value = .002; this.lim.release.value = .14; this.out.connect(this.lim).connect(C.destination);
    const nb = this.nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // เครื่องยนต์ 2 จังหวะ
    this.eg = C.createGain(); this.eg.gain.value = 0; const lp = this.elp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const sh = C.createWaveShaper(); sh.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4));
    this.o1 = C.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = C.createOscillator(); this.o2.type = 'square'; const g2 = C.createGain(); g2.gain.value = .4; this.o1.connect(sh); this.o2.connect(g2).connect(sh); this.bgGain = C.createGain(); this.bgGain.connect(this.out); sh.connect(lp).connect(this.eg).connect(this.bgGain); this.o1.start(); this.o2.start();
    // เสียงใบมีดกินหญ้า + ฝน
    const ns = C.createBufferSource(); ns.buffer = nb; ns.loop = true; const bp = this.cbp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = .7; this.cg = C.createGain(); this.cg.gain.value = 0; ns.connect(bp).connect(this.cg).connect(this.bgGain);
    const rl = C.createBiquadFilter(); rl.type = 'highpass'; rl.frequency.value = 900; this.rg = C.createGain(); this.rg.gain.value = 0; ns.connect(rl).connect(this.rg).connect(this.out); ns.start();
    { const o = C.createOscillator(), g1 = C.createGain(), l1 = C.createOscillator(), lg1 = C.createGain(), g2 = C.createGain(), l2 = C.createOscillator(), lg2 = C.createGain(); o.type = 'triangle'; o.frequency.value = 4250; g1.gain.value = .5; l1.type = 'sine'; l1.frequency.value = 27; lg1.gain.value = .5; l1.connect(lg1).connect(g1.gain); g2.gain.value = .5; l2.type = 'square'; l2.frequency.value = .85; lg2.gain.value = .5; l2.connect(lg2).connect(g2.gain); this.ng = C.createGain(); this.ng.gain.value = 0; o.connect(g1).connect(g2).connect(this.ng).connect(this.out); o.start(); l1.start(); l2.start(); }   // จิ้งหรีดกลางคืน
    fetch('sfx/teng_cut.wav').then(r => r.arrayBuffer()).then(a => C.decodeAudioData(a)).then(b => { BANK.flesh = [b]; }).catch(() => {});   // เสียงฟันเนื้ออัดจริง (CC0)
    this.preloadDemon();
    this.bank = BANK; this.eg2 = 1;
    for (const n of ['start', 'cows', 'tractor', 'bull', 'rain', 'stall', 'herb', 'snake', 'teng', 'tengrage', 'tengwin', 'tenglose', 'fever', 'win', 'gold', 'flood']) fetch(`voice/${n}.m4a`).then(r => r.arrayBuffer()).then(a => C.decodeAudioData(a)).then(b => { let m = 0; for (const x of b.getChannelData(0)) m = Math.max(m, Math.abs(x)); b._norm = .95 / Math.max(.05, m); this.voices[n] = b; }).catch(() => {});
    this.music = new Audio('music.mp3'); this.music.loop = true; this.music.volume = CONFIG.musicVolume; this.music.play().catch(() => {});
  },
  engine(r, ld, rain, gr = 0) { if (!this.ctx) return; const t = this.ctx.currentTime, f = r < .02 ? 20 : 42 + r * 92 - ld * 14; this.o1.frequency.setTargetAtTime(f, t, .05); this.o2.frequency.setTargetAtTime(f * .5, t, .05); this.eg.gain.setTargetAtTime(r < .02 ? 0 : (.035 + r * .05) * CONFIG.mowVolume * (teng?.active ? .5 - .25 * gr : 1), t, .07); this.elp.frequency.setTargetAtTime(400 + r * 1500, t, .08); this.cg.gain.setTargetAtTime(Math.min(.32, ld * .34) * CONFIG.mowVolume * (1 - .85 * gr), t, .05); this.cbp.frequency.setTargetAtTime(2400 + ld * 2200, t, .05); this.flesh(gr, t); this.rg.gain.setTargetAtTime(rain * .12, t, .4); },
  tone(f, d, { type = 'sine', v = .2, to, at = 0 } = {}) { if (!this.ctx) return; const C = this.ctx, t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .05); },
  noise(d, { f = 800, to = 100, v = .4 } = {}) { if (!this.ctx) return; const C = this.ctx, t = C.currentTime, s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.nb; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(this.out); s.start(t); s.stop(t + d); },
  // เล่นเสียงจากคลัง: v ความดัง, rate ระดับเสียง, pan ซ้าย-ขวา, at หน่วงเวลา
  hit(name, v = .5, { rate = 1, pan = 0, at = 0, soft = false } = {}) {
    if (!this.bank) return; const C = this.ctx, set = this.bank[name]; if (!set) return; let out = this.out;
    if (soft) { if (!this.fbus) { const lp = C.createBiquadFilter(), sh = C.createBiquadFilter(), g = this.fbus = C.createGain(); g.gain.value = CONFIG.fightVolume; sh.type = 'highshelf'; sh.frequency.value = 2600; sh.gain.value = -4; lp.type = "lowpass"; lp.frequency.value = 8000; lp.Q.value = .4; g.connect(sh).connect(lp).connect(this.out); } out = this.fbus; }
    let bf = pick(set); if (set.length > 1 && bf === set._last) bf = set[(set.indexOf(bf) + 1) % set.length]; set._last = bf; const s = C.createBufferSource(), g = C.createGain(), p = C.createStereoPanner(); s.buffer = bf; s.playbackRate.value = rate; g.gain.value = v; p.pan.value = clamp(pan, -.9, .9); s.connect(g).connect(p).connect(out); s.start(C.currentTime + at);
  },
  moo(v = .2, p = 1) { this.hit('moo', Math.min(.9, v * 1.5), { rate: p * rnd(.95, 1.05), pan: rnd(-.4, .4) }); },
  place(x, z) { const dx = x - pl.x, dz = z - pl.z, d = Math.hypot(dx, dz); return { d, vol: 1 / (1 + d * d * .02), pan: d < .5 ? 0 : (dx * Math.cos(pl.yaw) - dz * Math.sin(pl.yaw)) / d * .8 }; },
  good() { [523, 659, 784].forEach((f, i) => this.tone(f, .22, { type: 'triangle', v: .16, at: i * .06 })); }, bad() { [330, 262, 196].forEach((f, i) => this.tone(f, .24, { type: 'square', v: .07, at: i * .07 })); },
  fanfare() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, .4, { type: 'triangle', v: .2, at: i * .13 })); },
  // เสียงพูด: ปรับระดับทุกไฟล์ให้เต็ม แล้วดันผ่านคอมเพรสเซอร์ (ดังกว่าเล่นไฟล์ตรงๆ มาก) ระหว่างพูดลดเสียงเอฟเฟกต์ลง
  makeVoiceBus() { const C = this.ctx; this.vout = C.createGain(); this.vout.gain.value = CONFIG.voiceVolume; const k = C.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 7; k.knee.value = 8; k.attack.value = .003; k.release.value = .12; const mk = C.createGain(); mk.gain.value = .9; this.vout.connect(k).connect(mk).connect(this.lim2 = C.createWaveShaper()); this.lim2.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.6) * .9); this.lim2.oversample = '4x'; this.lim2.connect(C.destination); },
  voices: {}, say(n) {
    if (!this.ctx || this.muted || uTime.value - (this.lastSay?.[n] ?? -99) < 6) return; (this.lastSay ||= {})[n] = uTime.value; const C = this.ctx, pri = ['win', 'gold', 'teng', 'tengwin'].includes(n); if (C.currentTime < (this.sayEnd || 0) && !pri) return;
    if (!this.vout) this.makeVoiceBus();
    const play = b => { try { this.vsrc?.stop(); } catch {} const s = this.vsrc = C.createBufferSource(); s.buffer = b; const g = C.createGain(); g.gain.value = b._norm; s.connect(g).connect(this.vout); s.start(); this.sayEnd = C.currentTime + b.duration; const o = this.out.gain; o.cancelScheduledValues(C.currentTime); o.setTargetAtTime(CONFIG.sfxVolume * .5, C.currentTime, .05); o.setTargetAtTime(CONFIG.sfxVolume, C.currentTime + b.duration, .2); };
    if (this.voices[n]) return play(this.voices[n]); fetch(`voice/${n}.m4a`).then(r => r.arrayBuffer()).then(a => C.decodeAudioData(a)).then(b => { let m = 0; for (const x of b.getChannelData(0)) m = Math.max(m, Math.abs(x)); b._norm = .95 / Math.max(.05, m); this.voices[n] = b; if (!this.muted) play(b); }).catch(() => {});
  },
  // ใบมีดกินเนื้อ: วนต่อเนื่อง ดังตามแรงที่โดน
  flesh(k, t) { if (!this.fl) { if (k < .02 || !this.bank?.flesh) return; const C = this.ctx, s = C.createBufferSource(), g = C.createGain(), lp = C.createBiquadFilter(); s.buffer = this.bank.flesh[0]; s.loop = true; lp.type = 'lowpass'; lp.frequency.value = 7000; lp.Q.value = .4; g.gain.value = 0; s.connect(lp).connect(g).connect(this.out); s.start(); this.fl = { s, g, lp }; } const f = this.fl; f.g.gain.setTargetAtTime(k * CONFIG.tengCutVolume, t, k > .3 ? .03 : .07); f.s.playbackRate.setTargetAtTime(.9 + k * .14, t, .1); f.lp.frequency.setTargetAtTime(4200 + k * 3200, t, .1); },
  night(k) { if (!this.ng || Math.abs((this.nk ?? -1) - k) < .02) return; this.nk = k; this.ng.gain.setTargetAtTime(k * .02, this.ctx.currentTime, .6); },
  // เสียงไอ้เท่ง: เสียงพูดดัดให้ทุ้ม แหบ คำราม และก้อง  คืนความยาว (วินาที) ให้ตัวละครขยับปากตาม
  demonIn() {   // ทุ้มลงพอเป็นตัวละคร แต่พยัญชนะต้องชัด: ไม่สั่น ไม่แตก ก้องนิดเดียว
    if (this.dIn) return this.dIn; const C = this.ctx; if (!this.vout) this.makeVoiceBus(); const i = this.dIn = C.createGain(), hp = C.createBiquadFilter(), lo = C.createBiquadFilter(), mud = C.createBiquadFilter(), pk = C.createBiquadFilter(), cv = C.createConvolver(), w = C.createGain(); hp.type = 'highpass'; hp.frequency.value = 85; lo.type = 'lowshelf'; lo.frequency.value = 200; lo.gain.value = 3; mud.type = 'peaking'; mud.frequency.value = 420; mud.Q.value = .9; mud.gain.value = -3; pk.type = 'peaking'; pk.frequency.value = 2600; pk.Q.value = .8; pk.gain.value = 4; cv.buffer = outdoorIR(C, .35); w.gain.value = .05; i.connect(hp).connect(lo).connect(mud).connect(pk).connect(this.vout); pk.connect(cv).connect(w).connect(this.vout); return i;
  },
  async demon(n, force) {
    if (!this.ctx || this.muted) return 0; const C = this.ctx; if (!force && C.currentTime < (this.sayEnd || 0)) return 0; const key = 'teng/' + n; let b = this.voices[key];
    if (!b) { try { b = await fetch(`voice/${key}.m4a`).then(r => r.arrayBuffer()).then(a => C.decodeAudioData(a)); } catch { return 0; } let m = 0; for (const x of b.getChannelData(0)) m = Math.max(m, Math.abs(x)); b._norm = .95 / Math.max(.05, m); this.voices[key] = b; }
    const i = this.demonIn(), s = C.createBufferSource(), g = C.createGain(), rate = .86; try { this.dSrc?.stop(); } catch {} this.dSrc = s; s.buffer = b; s.playbackRate.value = rate; g.gain.value = b._norm * 1.15; s.connect(g).connect(i); s.start(); const len = b.duration / rate; this.sayEnd = Math.max(this.sayEnd || 0, C.currentTime + len); const o = this.out.gain; o.cancelScheduledValues(C.currentTime); o.setTargetAtTime(CONFIG.sfxVolume * .4, C.currentTime, .04); o.setTargetAtTime(CONFIG.sfxVolume, C.currentTime + len, .15); return len;
  },
  // ตอนกระแทกหนัก เสียงเครื่อง/เพลง/กลองหลบให้แวบหนึ่ง หมัดเลยเด่น
  slam(k = .5) { if (!this.eg || !this.ctx) return; const t = this.ctx.currentTime, d = 1 - .3 * k; for (const g of [this.bgGain]) if (g) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(d, t, .008); g.gain.setTargetAtTime(1, t + .12 + .2 * k, .12); } },
  preloadDemon() { for (const [k, n] of Object.entries({ come: 3, idle: 5, hit: 3, tired: 2, rage: 1, win: 2, perfect: 2, parry: 1, end: 1, laugh: 2, fly: 1 })) for (let i = 0; i < n; i++) fetch(`voice/teng/${k}${i}.m4a`).then(r => r.arrayBuffer()).then(a => this.ctx.decodeAudioData(a)).then(b => { let m = 0; for (const x of b.getChannelData(0)) m = Math.max(m, Math.abs(x)); b._norm = .95 / Math.max(.05, m); this.voices[`teng/${k}${i}`] = b; }).catch(() => {}); },
  duck(on) { if (this.music) this.music.volume = CONFIG.musicVolume * (on ? .35 : 1); },
  mute() { this.muted = !this.muted; if (this.muted) try { this.vsrc?.stop(); } catch {} this.sayEnd = 0; this.out?.gain.cancelScheduledValues(0); if (this.out) this.out.gain.value = this.muted ? 0 : CONFIG.sfxVolume; if (this.music) this.music.muted = this.muted; },
};

// ================= หน้าจอ =================
const thumbs = {};
function makeThumbs() {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(220, 220); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .01, 100); s.add(new THREE.HemisphereLight(0xffffff, 0x99aa77, 2.6)); const dl = new THREE.DirectionalLight(0xffffff, 3); dl.position.set(3, 5, 4); s.add(dl);
  const V = { sickle: [-.1, .25, 1], herb: [.2, .12, 1], cow: [.9, .35, 1], tractor: [.9, .4, 1], gold: [.9, .3, 1], bull: [-.8, .25, 1], engine: [.9, .6, -.45], sprout: [0, .25, 1], raincloud: [.15, .05, 1], tallgrass: [0, .15, 1] };
  for (const [k, d] of Object.entries(V)) {
    let g; if (k === 'gold' || k === 'bull') g = makeCow(k).g; else if (k === 'engine' || k === 'mower') { const m = inst('mower'); m.parts.arms.removeFromParent(); g = m.g; } else g = MODELS[k].clone(true); if (k === 'herb') g.traverse(o => { if (o.name.startsWith('herb_hand')) o.visible = false; }), g.getObjectByName('herb_hand')?.removeFromParent(), g.scale.set(1.8, 1, 1.8), g.rotation.z = -.5;
    if (k === 'bull') retint(g, m => m.color.setHex(0x8a5a50)); g.traverse(o => { if (o.isMesh && o.material.metalness > .5 && k !== 'gold') { o.material = o.material.clone(); o.material.metalness = .2; } if (o.isMesh && k === 'gold') { o.material = o.material.clone(); o.material.metalness = .25; } });
    s.add(g); g.updateMatrixWorld(true); let box = new THREE.Box3().setFromObject(g); if (k === 'engine') box = new THREE.Box3(new THREE.Vector3(-.17, -.14, .38), new THREE.Vector3(.17, .2, .74)); if (k === 'mower') box = new THREE.Box3(new THREE.Vector3(-.3, -.2, -1.7), new THREE.Vector3(.3, .12, -1.05));
    if (k === 'cow') { for (const [dx, dz, sc] of [[-1.5, -.6, .85], [1.5, -.6, .85]]) { const c2 = MODELS.cow.clone(true); c2.position.set(dx, 0, dz); c2.scale.setScalar(sc); s.add(c2); c2.name = 'x2'; } box.expandByScalar(.25); }
    const c = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2; cam.position.copy(c).add(new THREE.Vector3(...d).normalize().multiplyScalar(rad * (k === 'herb' ? 3.5 : k === 'tractor' || k === 'cow' ? 3.5 : 4))); cam.lookAt(c); r.render(s, cam); thumbs[k] = r.domElement.toDataURL(); s.remove(g); s.children.filter(o => o.name === 'x2').forEach(o => s.remove(o));
  }
  r.dispose(); r.forceContextLoss();
}
// วาดรูปพร้อมเงาลง canvas ครั้งเดียว (ไม่ใช้ CSS filter เพราะต้องเบลอใหม่ทุกเฟรม กิน GPU มาก)
function icon(src, onerror) {
  const c = document.createElement('canvas'); c.width = c.height = 176; const i = new Image(); i.referrerPolicy = 'no-referrer'; if (onerror) i.onerror = onerror;
  i.onload = () => { const x = c.getContext('2d'), P = 16, B = 176 - P * 2, k = Math.min(B / i.naturalWidth, B / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k, a = [(176 - w) / 2, (176 - h) / 2, w, h]; x.imageSmoothingQuality = 'high'; for (const [col, bl, oy] of [['rgba(0,0,0,.4)', 9, 6], ['rgba(22,36,13,.95)', 6, 0], ['#ffffff', 4, 0]]) { x.shadowColor = col; x.shadowBlur = bl; x.shadowOffsetY = oy; x.drawImage(i, ...a); } x.shadowColor = 'transparent'; x.drawImage(i, ...a); };
  i.src = src; return c;
}
function giftImg(name) { const w = document.createElement('span'); w.style.cssText = 'display:grid;place-items:center;width:100%;height:100%'; const fb = () => { w.textContent = GIFT_EMOJI[name] || '🎁'; }; if (GIFT_ICONS[name]) w.append(icon(GIFT_ICONS[name], fb)); else fb(); return w; }
function renderGifts() {
  for (const [id, side, head] of [['colH', 'help', 'ช่วยตัด'], ['colB', 'block', 'แกล้ง']]) {
    const col = $(id); col.textContent = ''; const h = document.createElement('h3'); h.className = 'st'; h.textContent = head; col.append(h);
    for (const g of CONFIG.gifts.filter(x => x.side === side)) { const d = document.createElement('div'); d.className = 'gr'; d.id = 'g-' + g.fx; const a = document.createElement('span'); a.className = 'g'; a.append(giftImg(g.gift)); const r = document.createElement('span'); r.className = 'r'; r.append(icon(thumbs[g.thumb])); const t = document.createElement('span'); t.className = 't st'; t.append(g.label); const b = document.createElement('b'); b.textContent = g.sub; t.append(b); const eq = document.createElement('span'); eq.className = 'eq st'; eq.textContent = '='; d.append(a, eq, r, t); col.append(d); }
  }
}
function big(text, sub = '', col = '#fff') { const e = $('big'); e.textContent = text; e.style.color = col; if (text === TITLE) { const [w, ...y] = TITLE.split(' '), q = document.createElement('span'); q.style.color = '#fff'; q.textContent = w; e.textContent = ''; e.append(q, ' ' + y.join(' ')); } if (sub) { const s = document.createElement('small'); s.textContent = sub; e.append(s); } e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function flash(a = .7) { const e = $('flash'); e.style.transition = 'none'; e.style.opacity = a; void e.offsetWidth; e.style.transition = 'opacity .7s'; e.style.opacity = 0; }
const setIf = (el, k, v, fn) => { const K = '_' + k; if (el[K] !== v) { el[K] = v; fn(v); } };
let hudF = 0, bdT = 0, shown = 0, lastLeft = 0, numT = 0, hudT = 0;
function hud(dt) {
  const L = left(); shown = Math.abs(L - shown) < 2 ? L : damp(shown, L, 9, dt); numT -= dt; if ((hudF -= dt) > 0) { if ((hudT -= dt) > 0) return; } hudF = .05; const nEl = $('num'); const s = fmt(shown); if (nEl.textContent !== s) nEl.textContent = s;
  if (L > lastLeft + 15) { nEl.className = 'up'; numT = .6; } else if (L < lastLeft - 60) { nEl.className = 'down'; numT = .5; } lastLeft = L; if (numT < 0 && nEl.className) nEl.className = '';
  peak = Math.max(peak, L); const f = $('fill'); setIf(f, 'sx', clamp(shown / peak, 0, 1).toFixed(3), v => { f.style.transform = `scaleX(${v})`; }); setIf(f, 'cl', shown > initial * 1.02 ? 'over' : '', v => { f.className = v; }); setIf($('pct'), 'tx', L > initial * 1.02 ? `หญ้าล้น ${Math.round(L / initial * 100)}%` : `ตัดแล้ว ${Math.floor((1 - L / initial) * 100)}%`, v => { $('pct').textContent = v; });
  if ((hudT -= dt) > 0) return; hudT = .25;
  const m = Math.floor(time / 60), sec = Math.floor(time % 60); $('tm').textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  const ch = []; if (slowT > 0) ch.push(['โดนงูฉก เดินช้า ' + Math.ceil(slowT), 1]); if (herbT > 0) ch.push(['น้ำสมุนไพร ' + Math.ceil(herbT), 0]); if (speedT > 0) ch.push(['วิ่งไว ' + Math.ceil(speedT), 0]); if (cowsHelp.length + cowQueue) ch.push([`วัวช่วยกิน ${cowsHelp.length + cowQueue} ตัว`, 0]); if (tractors.some(t => t.q > 0)) ch.push([`รถไถ -${fmt(tractors.reduce((a, t) => a + t.q, 0))}`, 0]); if (rainT > 0) ch.push(['ฝนตก ' + Math.ceil(rainT), 1]); if (bulls.length) ch.push([`วัวบ้า ${Math.ceil(Math.max(...bulls.map(b => b.t)))}`, 1]); if (pending > 0) ch.push([`หญ้ารอขึ้น ${fmt(pending)}`, 1]);
  const box = $('chips'); setIf(box, 'sig', JSON.stringify(ch.slice(0, 4)), () => { box.textContent = ''; for (const [t, b] of ch.slice(0, 4)) { const d = document.createElement('div'); d.className = 'chip st' + (b ? ' b' : ''); d.textContent = t; box.append(d); } });
  const bd = $('boards'); if ((bdT -= .25) > 0) { drawMap(); return; } bdT = 1; bd.textContent = ''; for (const [side, cls, name] of [['help', 'h', 'สายช่วย (เหรียญ)'], ['block', 'b', 'สายแกล้ง (เหรียญ)']]) { const top = topOf(side); const h = document.createElement('div'); h.className = cls; h.style.fontSize = '3.2rem'; h.textContent = top.length ? name : ''; bd.append(h); top.slice(0, 3).forEach((u, i) => { const d = document.createElement('div'); d.textContent = `${i + 1}. ${u.name} ${fmt(u.n)}`; bd.append(d); }); }
  drawMap();
}
const mapC = $('map'); mapC.width = GW; mapC.height = GH; const mctx = mapC.getContext('2d'); const mc2 = document.createElement('canvas'); mc2.width = GW; mc2.height = GH; const mc2x = mc2.getContext('2d'); const mimg = mc2x.createImageData(GW, GH);
function drawMap() {
  const C = [[176, 214, 96], [62, 135, 40], [38, 104, 30], [20, 74, 26]]; for (let i = 0; i < N; i++) { const c = ok[i] ? C[lvl[i]] : trimmed[i] ? C[0] : [120, 84, 50], k = i * 4; mimg.data[k] = c[0]; mimg.data[k + 1] = c[1]; mimg.data[k + 2] = c[2]; mimg.data[k + 3] = 255; } mc2x.putImageData(mimg, 0, 0);
  mctx.imageSmoothingEnabled = false; mctx.drawImage(mc2, 0, 0); const X = x => (x + HX) / SP, Y = z => (z + HZ) / SP; const dot = (x, z, r, c) => { mctx.fillStyle = c; mctx.strokeStyle = '#2b1a0c'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(X(x), Y(z), r, 0, 7); mctx.fill(); mctx.stroke(); };
  for (const c of cowsHelp) dot(c.g.position.x, c.g.position.z, 7, '#ffcf8a'); for (const t of tractors) dot(t.g.position.x, t.g.position.z, 10, '#4fb4ff'); for (const b of bulls) dot(b.g.position.x, b.g.position.z, 9, '#ff3b2a'); for (const k of pickups) dot(k.g.position.x, k.g.position.z, 6, '#ffffff');
  for (const o of south?.list?.() || []) dot(o.x, o.z, 7, o.color || '#ffd23e'); for (const o of [...(fun?.list() || []), ...(teng?.list() || [])]) dot(o.x, o.z, o.r || 5, o.color);
  if (L0()) { mctx.fillStyle = '#ffe14a'; for (let i = 0; i < N; i++) if (lvl[i]) { mctx.beginPath(); mctx.arc(X(cx(i)), Y(cz(i)), 5, 0, 7); mctx.fill(); } }
  mctx.save(); mctx.translate(X(pl.x), Y(pl.z)); mctx.rotate(-pl.yaw); mctx.fillStyle = '#ffffff'; mctx.strokeStyle = '#c21807'; mctx.lineWidth = 4; mctx.beginPath(); mctx.moveTo(0, -17); mctx.lineTo(12, 12); mctx.lineTo(0, 6); mctx.lineTo(-12, 12); mctx.closePath(); mctx.fill(); mctx.stroke(); mctx.restore();
}
const L0 = () => total > 0 && total <= 90 && pending === 0;
const callTeng = () => { if (state === 'play' && started && teng && !teng.state) teng.spawn(); };   // เรียกบอสมาทันที (ปุ่ม B)
function buildPanel() {
  const p = $('panel'); p.textContent = ''; const add = (t, cls, fn) => { const b = document.createElement('button'); b.textContent = t; b.className = cls; b.onclick = e => { e.stopPropagation(); fn(); b.blur(); }; p.append(b); };
  const T = document.createElement('div'); T.textContent = 'แผงทดสอบ รุ่น ' + VERSION + ' (ปุ่ม 1-5 ช่วย, 6-0 แกล้ง)'; p.append(T);
  CONFIG.gifts.forEach(g => add(g.gift, g.side === 'block' ? 'b' : '', () => mock(g))); add('แชท: ตัด', '', () => handle({ type: 'chat', user: 'c' + Math.random(), nickname: 'คนดู', comment: 'ตัดเลย' })); add('แชท: งู', 'b', () => handle({ type: 'chat', user: 'c' + Math.random(), nickname: 'คนดู', comment: 'งู' })); add('แชท: วัว', '', () => handle({ type: 'chat', user: 'c' + Math.random(), nickname: 'คนดู', comment: 'วัว' })); add('แชท: โต', 'b', () => handle({ type: 'chat', user: 'c' + Math.random(), nickname: 'คนดู', comment: 'โตๆ' }));
  add('เรียกไอ้เท่ง (B)', 'b', callTeng); add('เหลือ 60 ต้น', 'o', () => { removeGrass(left() - 60, { x: -20, z: -15 }); });  add('ล้างข้อมูล เริ่มใหม่', 'o', () => { people.clear(); startRound(1); });
}
let mockN = 0; const mock = g => { const n = ++mockN % 4; handle({ type: 'gift', user: 'tester' + n, nickname: ['น้องแตง', 'พี่บ่าวนคร', 'สาวตรัง', 'ลุงพัทลุง'][n], giftName: g.gift, count: 1, diamonds: g.coins }); };

// ================= ของขวัญ =================
const people = new Map();   // user → { name, help, block }
function credit(who, side, n) { let u = people.get(who.user); if (!u) { if (people.size > 800) { const k = [...people.entries()].sort((a, b) => a[1].help + a[1].block - b[1].help - b[1].block).slice(0, 200); k.forEach(([id]) => people.delete(id)); } people.set(who.user, u = { name: who.nickname || who.user, help: 0, block: 0 }); } u.name = who.nickname || u.name; u[side] += n; fun?.credit(who, side, n); }
/* คะแนนผู้สนับสนุน = เหรียญของขวัญล้วน (คอมเมนต์ไม่ได้คะแนน) */
const topOf = side => [...people.values()].filter(u => u[side] > 0).map(u => ({ name: u.name, n: u[side] })).sort((a, b) => b.n - a.n);
const held = [];   // ของขวัญที่มาตอนจบด่าน ใช้ตอนเริ่มด่านใหม่
const ahead = (d = 4.5) => ({ x: clamp(pl.x - Math.sin(pl.yaw) * d, -HX + 1, HX - 1), z: clamp(pl.z - Math.cos(pl.yaw) * d, -HZ + 1, HZ - 1) });
const chatAt = new Map(); let likeSum = 0;
// ไอคอนในรายการเด้งเบาๆ ตอนมีคนส่งชิ้นนั้น
function pulse(fx) { const e = $('g-' + fx); if (!e) return; e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: .3 }, { transform: 'scale(1)' }], { duration: 550, easing: 'ease-out' }); }
const evq = [];
function handle(ev) {   // เข้าคิวก่อน: ของขวัญรัวๆ จากคนเดียวกันรวมเป็นก้อนเดียว
  if (ev.type === 'gift') { const l = evq[evq.length - 1]; if (l && l.type === 'gift' && l.user === ev.user && l.giftName === ev.giftName) { l.count = (Math.floor(l.count) || 1) + (Math.floor(ev.count) || 1); l.diamonds = (l.diamonds | 0) + (ev.diamonds | 0); return; } evq.push({ ...ev }); }
  else if (evq.length < 2000 && (ev.type === 'chat' || ev.type === 'like')) evq.push(ev);
}
function drainEvents() { const t = performance.now(); while (evq.length && performance.now() - t < 3) { const ev = evq.shift(); try { handleNow(ev); } catch (e) { console.error('event', e); } } }
function handleNow(ev) {
  if (ev.type === 'like') { if (!CONFIG.likeRewards) return; likeSum += ev.count || 1; if (likeSum < 100) return; const n = Math.floor(likeSum / 100); likeSum %= 100; if (state === 'play') removeGrass(20 * n, ahead()); return; }
  if (ev.type !== 'gift' && ev.type !== 'chat') return;
  if (state !== 'play') { if (ev.type === 'gift' && held.length < 300) held.push(ev); return; }
  const who = { user: String(ev.user || 'viewer'), nickname: String(ev.nickname || ev.user || 'คนดู').slice(0, 40), avatar: ev.avatar };
  if (ev.type === 'chat') {
    if (fun?.chat(who, ev.comment || '')) return; if (!CONFIG.chat.enabled) return; const t = String(ev.comment || ''), h = t.search(/ตัด|ช่วย|cut/i), b = t.search(/โต|งอก|grow/i); if (h < 0 && b < 0) return; const now = performance.now(); if (now - (chatAt.get(who.user) || -1e9) < CONFIG.chat.cooldown * 1000) return; chatAt.set(who.user, now); if (chatAt.size > 2000) chatAt.clear();
    const help = h >= 0 && (b < 0 || h < b), n = CONFIG.chat.amount; if (help) { removeGrass(n, ahead()); Snd.tone(880, .12, { v: .1 }); } else { addGrass(n, ahead()); Snd.tone(300, .12, { v: .1 }); }
    fun?.reactText(who, help ? -n : n, help ? 'help' : 'block', 0); return;
  }
  const count = clamp(Math.floor(ev.count) || 1, 1, 9999); let g = CONFIG.gifts.find(x => x.gift.toLowerCase() === String(ev.giftName || '').toLowerCase());
  if (!g) {   // ของขวัญนอกชุด: นับตามเพชร ให้ฝั่งที่คนนี้ส่งบ่อยกว่า (ยังไม่เคยส่ง = ช่วยตัด)
    const u = people.get(who.user), side = u && u.block > u.help ? 'block' : 'help', n = Math.max(1, ev.diamonds | 0) * 20; if (ev.giftImage && ev.giftName && !GIFT_ICONS[ev.giftName]) GIFT_ICONS[ev.giftName] = ev.giftImage;
    credit(who, side, Math.max(1, ev.diamonds | 0)); side === 'help' ? (removeGrass(n, ahead()), Snd.good()) : (addGrass(n, ahead()), Snd.bad()); fun?.reactText(who, (side === 'help' ? '-' : '+') + fmt(n), side, 1); return;
  }
  credit(who, g.side, g.coins * count); g.side === 'help' ? Snd.good() : Snd.bad();
  FX[g.fx](g, count, who); fun?.react(who, g, count); pulse(g.fx); try { south?.onGift?.(g.gift, count, who.nickname); } catch (e) { console.error('south', e); }
}
const cowsHelp = [], tractors = [], bulls = [], pickups = [], golds = [], floods = []; const cowNames = []; let cowQueue = 0, rainT = 0, rainLeft = 0, rainK = 0, sicklePool = [];
const FX = {
  sickle(g, c) { const a = ahead(); removeGrass(g.n * c, a); ring(a.x, a.z, 0x9dff5a, Math.min(9, 1.6 * Math.sqrt(c) + .6), 12); for (let i = 0; i < Math.min(4, c); i++) { if (sicklePool.length > 14) break; const s = MODELS.sickle.clone(true); s.scale.setScalar(2.2); scene.add(s); sicklePool.push({ s, t: 0, a, o: i * 1.57 + rnd(1) }); } },
  grow(g, c) { const a = ahead(5); addGrass(g.n * c, a); ring(a.x, a.z, 0xff7a4a, Math.min(9, 1.6 * Math.sqrt(c) + .6), 10); },
  herb(g, c) { herbT = Math.min(120, herbT + g.sec * c); if (drinkT > 1.4) { drinkT = 0; for (let i = 0; i < 4; i++) Snd.tone(210 + i * 35, .13, { type: 'sine', v: .22, to: 330 + i * 40, at: .35 + i * .19 }); } Snd.say('herb'); },
  cows(g, c, who) { cowQueue += 3 * c; for (let i = 0; i < Math.min(30, 3 * c) && cowNames.length < 90; i++) cowNames.push(who.nickname); Snd.moo(.35); Snd.say('cows'); },
  tractor(g, c, who) { for (let i = 0; i < c; i++) { if (tractors.length < 3) spawnTractor(g.n, who.nickname); else tractors[i % 3].q += g.n; } pl.shake = .4; Snd.say('tractor'); },
  gold(g, c, who) { golds.push({ t: 0, r: 0, who }); flash(); Snd.fanfare(); Snd.moo(.5, .6); Snd.say('gold'); },
  stall(g, c) { if (stall <= 0) { stall = 1; Snd.noise(.5, { f: 500, to: 60, v: .5 }); Snd.say('stall'); } else stall = Math.min(1.6, stall + .4); },
  rain(g, c) { rainT = Math.min(120, rainT + g.sec * c); rainLeft += g.n * c; Snd.noise(1.6, { f: 300, to: 50, v: .7 }); flash(.5); Snd.say('rain'); },
  bull(g, c, who) { addGrass(g.n * c, null); for (let i = 0; i < c; i++) if (bulls.length < 3) spawnBull(g.sec, who.nickname); else bulls[i % 3].t += g.sec; Snd.hit('bellow', .85, { rate: .85 }); pl.shake = .5; Snd.say('bull'); },
  flood(g, c, who) { floods.push({ r: 0, x: pl.x, z: pl.z, done: new Uint8Array(N) }); flash(); pl.shake = 1; Snd.noise(2, { f: 400, to: 40, v: .8 }); Snd.say('flood'); },
};
function densest(px, pz, yaw, wide = 0) {   // หาจุดหญ้าที่น่าไปตัดที่สุด
  const S = 12, best = { s: 1e9, x: 0, z: 0 }; for (let z = 0; z < GH; z += S) for (let x = 0; x < GW; x += S) { let n = 0, sx = 0, sz = 0; for (let b = z; b < Math.min(GH, z + S); b++) for (let a = x; a < Math.min(GW, x + S); a++) if (lvl[b * GW + a]) { n++; sx += a; sz += b; } if (!n) continue; const wx = -HX + (sx / n + .5) * SP, wz = -HZ + (sz / n + .5) * SP, d = Math.hypot(wx - px, wz - pz); const turn = yaw === null ? 0 : Math.abs(angDiff(Math.atan2(px - wx, pz - wz), yaw)); const s = d + turn * 1.8 * (d < .8 ? 0 : 1) - n * .02 + rnd(wide); if (s < best.s) Object.assign(best, { s, x: wx, z: wz, n }); } return best.s < 1e9 ? best : null;
}
function nearestTuft(px, pz, r = 4) { let bd = r * r, bi = -1; const x0 = Math.max(0, Math.floor((px - r + HX) / SP)), x1 = Math.min(GW - 1, Math.floor((px + r + HX) / SP)), z0 = Math.max(0, Math.floor((pz - r + HZ) / SP)), z1 = Math.min(GH - 1, Math.floor((pz + r + HZ) / SP)); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = z * GW + x; if (!lvl[i]) continue; const d = (cx(i) - px) ** 2 + (cz(i) - pz) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; }
function spawnTractor(q, nm) { const t = inst('tractor'); t.q = q; if (nm) fun?.tag(t.g, nm, 3.7, { color: '#A6F25C', size: 1.8 }); t.dir = pick([-1, 1]); t.st = 'in'; t.g.position.set(-t.dir * (HX + 9), 0, 0); t.life = 0; scene.add(t.g); tractors.push(t); nextLane(t); }
function nextLane(t) { let bz = 0, bn = -1; for (let z = 2; z < FD; z += 2) { if (tractors.some(o => o !== t && Math.abs(o.g.position.z - (z - HZ)) < 4)) continue; let n = 0; for (let g = Math.max(0, Math.floor((z - 2.2) / SP)); g < Math.min(GH, (z + 2.2) / SP); g++) for (let x = 0; x < GW; x++) n += lvl[g * GW + x]; n += rnd(30); if (n > bn) { bn = n; bz = z - HZ; } } t.g.position.z = bz; t.g.rotation.y = t.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
function spawnBull(sec, nm) { const b = makeCow('bull'); const s = pick([-1, 1]); b.g.scale.setScalar(1.35); if (nm) fun?.tag(b.g, nm, 3.2, { color: '#FF7A66', size: 1.5 }); b.g.position.set(s * (HX - 1), 0, rnd(-12, 12)); b.t = sec; b.st = 'aim'; b.st_t = 1.4; b.vx = b.vz = 0; scene.add(b.g); bulls.push(b); const e = new THREE.Sprite(angerMat); e.scale.set(1.1, 1.1, 1); e.position.y = 2.5; b.g.add(e); }
const angerTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '104px sans-serif'; x.textAlign = 'center'; x.fillText('💢', 64, 100); return new THREE.CanvasTexture(c); })(), angerMat = new THREE.SpriteMaterial({ map: angerTex, depthTest: true });

function updateFx(dt) {
  // วัวช่วยกิน
  while (cowQueue > 0 && cowsHelp.length < 12) { cowQueue--; const c = makeCow(pick(['tan', 'white', 'brown'])); c.g.position.set(rnd(12, 20), 0, -HZ - 1 - rnd(2)); c.q = 1000; c.t = 0; c.re = 0; { const nm = cowNames.shift(); if (nm) fun?.tag(c.g, nm, 2.6, { color: '#A6F25C', size: 1.15 }); } scene.add(c.g); cowsHelp.push(c); }
  for (let k = cowsHelp.length - 1; k >= 0; k--) {
    const c = cowsHelp[k], p = c.g.position; c.t += dt; c.re -= dt;
    const i = nearestTuft(p.x, p.z, 2.2); let tx, tz; if (i >= 0) { tx = cx(i); tz = cz(i); } else { if (c.re <= 0 || !c.go) { c.go = densest(p.x, p.z, null, 12); c.re = 1; } tx = c.go?.x ?? p.x; tz = c.go?.z ?? p.z; }
    const a = Math.atan2(tx - p.x, tz - p.z), hd = c.g.rotation.y + clamp(angDiff(a, c.g.rotation.y), -5 * dt, 5 * dt); c.g.rotation.y = hd; c.spd = i >= 0 ? 3 : 5; c.eat = i >= 0; p.x += Math.sin(hd) * c.spd * dt; p.z += Math.cos(hd) * c.spd * dt;
    const got = cutAt(p.x + Math.sin(hd) * 1.1, p.z + Math.cos(hd) * 1.1, 1.25, { full: true, parts: .12, max: c.q }); c.q -= got; if (got && Math.random() < dt * .4) Snd.moo(.1, rnd(.9, 1.2)); animCow(c, dt);
    if (c.q <= 0 || c.t > 25 || left() === 0) { if (c.q > 0 && left() > 0) removeGrass(c.q, p); confetti2(p); scene.remove(c.g); cowsHelp.splice(k, 1); }
  }
  // รถไถ
  for (let k = tractors.length - 1; k >= 0; k--) {
    const t = tractors[k], p = t.g.position; t.life += dt; p.x += t.dir * 13 * dt; p.y = Math.abs(Math.sin(t.life * 17)) * .05; for (const n of ['wBL', 'wBR']) t.parts[n].rotation.x += dt * 18; for (const n of ['wFL', 'wFR']) t.parts[n].rotation.x += dt * 30; t.parts.reel.rotation.x += dt * 22;
    for (const off of [-1.4, 0, 1.4]) { const n = cutAt(p.x - t.dir * .6, p.z + off, 1.25, { full: true, parts: .16, max: t.q }); t.q -= n; } if (Math.hypot(p.x - pl.x, p.z - pl.z) < 9) pl.shake = Math.max(pl.shake, .18); if (Math.random() < dt * 6) Snd.tone(rnd(60, 75), .12, { type: 'sawtooth', v: .07 });
    if (t.q <= 0 || left() === 0 || t.life > 60) { if (t.q > 0 && left() > 0) removeGrass(t.q, p); t.q = 0; }
    if (Math.abs(p.x) > HX + 9 && Math.sign(p.x) === t.dir) { if (t.q <= 0) { scene.remove(t.g); tractors.splice(k, 1); } else { t.dir *= -1; nextLane(t); } }
  }
  // วัวบ้า
  for (let k = bulls.length - 1; k >= 0; k--) {
    const b = bulls[k], p = b.g.position, dx = pl.x - p.x, dz = pl.z - p.z, d = Math.hypot(dx, dz); b.t -= dt; b.st_t -= dt;
    if (b.st === 'aim') { b.spd = .6; const a = Math.atan2(dx, dz); b.g.rotation.y += clamp(angDiff(a, b.g.rotation.y), -4 * dt, 4 * dt); b.ph += dt * 8; b.eat = 1; const w = Snd.place(p.x, p.z); if (!b.snorted && b.st_t < .85) { b.snorted = 1; Snd.hit('snort', .25 + .6 * w.vol, { rate: rnd(.85, 1), pan: w.pan }); Snd.hit('hoof', .3 + .4 * w.vol, { rate: .8, pan: w.pan, at: .3 }); Snd.hit('hoof', .3 + .4 * w.vol, { rate: .75, pan: w.pan, at: .55 }); } if (b.st_t <= 0) { b.st = 'run'; b.st_t = clamp(d / 10 + .5, .8, 2.4); b.a = Math.atan2(dx + pl.vx * .25, dz + pl.vz * .25); b.snorted = 0; b.hf = 0; b.hn = 0; Snd.hit('bellow', .3 + .6 * w.vol, { rate: rnd(.88, 1), pan: w.pan }); } }
    else { if ((b.hf -= dt) <= 0) { const w = Snd.place(p.x, p.z); Snd.hit('hoof', .95 * w.vol, { rate: rnd(.85, 1.1), pan: w.pan }); if (d < 7) pl.shake = Math.max(pl.shake, .22 * (1 - d / 7)); b.hf = [.065, .075, .065, .15][b.hn++ % 4]; } b.eat = .6; b.spd = 11; b.g.rotation.y = b.a; p.x += Math.sin(b.a) * 10.5 * dt; p.z += Math.cos(b.a) * 10.5 * dt; if (Math.random() < dt * 30) spawnP(p.x, .1, p.z, rnd(-1, 1), rnd(1, 2), rnd(-1, 1), .5, .3, '#a07850'); if (d < 1.5 && pl.fall <= 0 && pl.safe <= 0 && pl.dash <= 0) { pl.kx = Math.sin(b.a) * 20; pl.kz = Math.cos(b.a) * 20; pl.fall = FALL; pl.fallHit = false; pl.safe = FALL + 1.2; pl.stun = Math.max(pl.stun, FALL); pl.shake = 1.4; clip(pl.x, .5, pl.z, 24); Snd.hit('impact', 1.15); Snd.hit('snort', .5, { rate: .9, at: .42 }); Snd.hit('bellow', .4, { rate: .8, at: .75, pan: .3 }); $('vig').style.transition = 'none'; $('vig').style.opacity = 1; void $('vig').offsetWidth; $('vig').style.transition = 'opacity 1.2s'; $('vig').style.opacity = 0; b.st_t = 0; } if (b.st_t <= 0 || Math.abs(p.x) > HX || Math.abs(p.z) > HZ) { p.x = clamp(p.x, -HX, HX); p.z = clamp(p.z, -HZ, HZ); b.st = 'aim'; b.st_t = rnd(.9, 1.5); } }
    animCow(b, dt); if (b.t <= 0) { confetti2(p); scene.remove(b.g); bulls.splice(k, 1); }
  }
  // ฝน
  if (rainT > 0) { const dur = rainT; rainT = Math.max(0, rainT - dt); const n = rainT <= 0 ? rainLeft : Math.min(rainLeft, Math.floor(rainLeft / dur * dt + Math.random())); if (n > 0) { addGrass(n, null); rainLeft -= n; } if (Math.random() < dt * .12) { flash(.35); Snd.noise(1.8, { f: 260, to: 40, v: .6 }); } }
  rainK = damp(rainK, rainT > 0 ? 1 : 0, 1.6, dt); rainM.visible = rainK > .03; rainM.material.opacity = .55 * rainK;
  if (rainM.visible) { rainM.position.set(camera.position.x, 0, camera.position.z); for (let i = 0; i < RN; i++) { let y = rainPos[i * 6 + 1] - 17 * dt; if (y < 0) y += 14; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 4] = y + .75; } rainGeo.attributes.position.needsUpdate = true; }
  skyU.dim.value = rainK; sun.intensity = preset.si * (1 - .72 * rainK); hemi.intensity = preset.hi * (1 - .25 * rainK); gU.uWind.value = 1 + rainK * 1.2; scene.fog.far = 260 - rainK * 130; for (const c of clouds) { const u = c.userData; u.a += u.v * dt; c.position.x = Math.cos(u.a) * u.r; c.position.z = Math.sin(u.a) * u.r; c.material.color.setScalar(1 - rainK * .5); }
  // วัวทองยักษ์ : ตกจากฟ้า แล้วคลื่นทองกวาดทั้งทุ่ง
  for (let k = golds.length - 1; k >= 0; k--) {
    const g = golds[k]; g.t += dt; if (!g.c) { g.c = makeCow('gold'); g.c.g.scale.setScalar(5.5); fun?.tag(g.c.g, g.who.nickname, 2.5, { color: '#FFE27A', size: 8 }); const a = ahead(14); g.x = a.x; g.z = a.z; g.c.g.rotation.y = Math.atan2(pl.x - a.x, pl.z - a.z); scene.add(g.c.g); }
    const fall = Math.max(0, 1.2 - g.t) / 1.2; g.c.g.position.set(g.x, fall * fall * 45, g.z); g.c.spd = g.t > 1.2 ? .5 : 0; animCow(g.c, dt);
    if (g.t > 1.2) { if (!g.hit) { g.hit = 1; pl.shake = 1.2; flash(.6); Snd.noise(1.4, { f: 700, to: 30, v: 1 }); for (let i = 0; i < 4; i++) ring(g.x, g.z, 0xffd23e, WAVE_R + i * 4, 22 - i); } g.r += dt * 21; waveCells(g.x, g.z, g.r, 21 * dt + .4, i => { if (lvl[i]) { setLevel(i, 0); if (Math.random() < .1) spawnP(cx(i), .4, cz(i), rnd(-1, 1), rnd(3, 6), rnd(-1, 1), 1, .25, '#ffd23e'); } }); if (g.r > WAVE_R) { pending = rainLeft = rainT = 0; for (let i = 0; i < N; i++) if (lvl[i]) setLevel(i, 0); scene.remove(g.c.g); golds.splice(k, 1); } }
  }
  for (let k = floods.length - 1; k >= 0; k--) { const f = floods[k]; if (!f.s) { f.s = 1; for (let i = 0; i < 3; i++) ring(f.x, f.z, 0x3fae2a, WAVE_R, 24 - i * 2); } f.r += dt * 22; waveCells(f.x, f.z, f.r, 22 * dt + .4, i => { if (ok[i] && lvl[i] < 3 && !f.done[i]) { f.done[i] = 1; setLevel(i, lvl[i] + 1); } }); pl.shake = Math.max(pl.shake, .25); if (f.r > WAVE_R) { for (let i = 0; i < N; i++) if (ok[i] && lvl[i] < 3 && !f.done[i]) setLevel(i, lvl[i] + 1); floods.splice(k, 1); } }
  // ทุ่งเต็ม: หญ้าที่รออยู่ค่อยๆ ขึ้น
  if (pending > 0) { let n = Math.min(pending, Math.ceil(220 * dt)); for (let k = 0; k < 400 && n > 0; k++) { const i = perm[permAt = (permAt + 1) % N]; if (ok[i] && lvl[i] < 3 && Math.hypot(cx(i) - pl.x, cz(i) - pl.z) > 5) { setLevel(i, lvl[i] + 1); n--; pending--; } } }
  for (let k = sicklePool.length - 1; k >= 0; k--) { const s = sicklePool[k]; s.t += dt; const a = s.o + s.t * 9, r = .4 + s.t * 1.8; s.s.position.set(s.a.x + Math.cos(a) * r, .7, s.a.z + Math.sin(a) * r); s.s.rotation.set(1.5, 0, a * 2.2); if (s.t > .8) { scene.remove(s.s); sicklePool.splice(k, 1); } }
  for (let k = rings.length - 1; k >= 0; k--) { const r = rings[k]; r.r += r.sp * dt; r.m.scale.setScalar(r.r); r.m.material.opacity = .85 * Math.max(0, 1 - r.r / r.max); if (r.r > r.max) { scene.remove(r.m); r.m.material.dispose(); rings.splice(k, 1); } }
  // มะพร้าวเย็นๆ (เก็บแล้ววิ่งไว)
  if (state === 'play' && pickups.length < 2 && Math.random() < dt / 22) { const g = MODELS.cocodrink.clone(true); g.scale.setScalar(1.9); g.position.set(rnd(-HX + 3, HX - 3), .3, rnd(-HZ + 3, HZ - 3)); scene.add(g); pickups.push({ g }); }
  for (let k = pickups.length - 1; k >= 0; k--) { const g = pickups[k].g; g.rotation.y += dt * 2; g.position.y = 1 + Math.sin(uTime.value * 2.5) * .15; if (Math.hypot(g.position.x - pl.x, g.position.z - pl.z) < 1.5) { speedT += 8; Snd.good(); scene.remove(g); pickups.splice(k, 1); } }
  herbT = Math.max(0, herbT - dt); slowT = Math.max(0, slowT - dt); updateSnakes(dt); speedT = Math.max(0, speedT - dt);
}
// ================= งูบองหลา =================
const snakes = [], SEGN = 26; let snakeWait = 8;
function grassSpot(minD) { for (let k = 0; k < 60; k++) { const i = Math.floor(Math.random() * N); if (!lvl[i]) continue; const x = cx(i), z = cz(i); if (Math.hypot(x - pl.x, z - pl.z) > minD && Math.abs(x) < HX - 1.5 && Math.abs(z) < HZ - 1.5) return { x, z }; } return null; }
function makeSnake() {
  const m = inst('cobra'), g = new THREE.Group(), head = m.parts.head, seg = m.parts.seg; head.removeFromParent(); g.add(head); const segs = [];
  for (let i = 0; i < SEGN; i++) { const s = seg.clone(true), k = i < 5 ? .95 : 1 - ((i - 5) / (SEGN - 5)) * .78; s.scale.set(k, k, Math.max(k, .62)); g.add(s); segs.push(s); }
  g.scale.setScalar(1); scene.add(g); return { g, head, segs, trail: [], st: 'roam', t: 0, up: 0, a: rnd(6.28), x: 0, z: 0, ph: rnd(6), lunge: 0, go: null };
}
const SNAKE_LANES = [[0, 4.9, 0], [-1.9, 5.3, .35], [1.9, 5.3, .35], [-1.15, 7.2, 1.0], [1.15, 7.2, 1.0]];   // ข้าง, ระยะหน้า, ความสูงป้าย
function addSnake(name, x, z) {   // งูที่คนดูปล่อย: โผล่ตรงหน้าให้เห็นชื่อ แล้วเลื้อยไล่ฉก
  const free = snakes.filter(s => s.free); if (free.length >= 5) { const o = free[0]; scene.remove(o.g); snakes.splice(snakes.indexOf(o), 1); }
  const lat = rnd(-2.2, 2.2), f = rnd(5.5, 7.5), sy = Math.sin(pl.yaw), cy = Math.cos(pl.yaw), p = x === undefined ? { x: clamp(pl.x - sy * f + cy * lat, -HX + 1, HX - 1), z: clamp(pl.z - cy * f - sy * lat, -HZ + 1, HZ - 1) } : { x, z };
  const s = makeSnake(); s.x = p.x; s.z = p.z; s.free = 1; s.k = 1.55; s.lane = [0, 1, 2, 3, 4].find(i => !snakes.some(o => o.free && o.lane === i)) ?? 0; [s.lat, s.front, s.tagUp] = SNAKE_LANES[s.lane]; s.st = 'rise'; s.t = 0; s.a = Math.atan2(pl.x - p.x, pl.z - p.z); s.trail = Array.from({ length: 80 }, (_, i) => [p.x - Math.sin(s.a) * i * .05, p.z - Math.cos(s.a) * i * .05]);
  if (name && fun) { s.tagO = new THREE.Object3D(); s.g.add(s.tagO); fun.tag(s.tagO, name, 0, { color: '#FF9A86', size: .9 }); } snakes.push(s); const w = Snd.place(p.x, p.z); Snd.hit('hiss', .75, { pan: w.pan, rate: rnd(.9, 1.1) }); for (let i = 0; i < 12; i++) clip(p.x + rnd(-.4, .4), .4, p.z + rnd(-.4, .4), 1);
}
function clearSnakes() { for (const s of snakes) scene.remove(s.g); snakes.length = 0; snakeWait = 8; }
function updateSnakes(dt) {
  if (state !== 'play' || !started) return;
  snakeWait -= dt; if (snakes.filter(s => !s.free).length < CONFIG.snakes && snakeWait <= 0 && total > 1500) { const p = grassSpot(9); snakeWait = 6; if (p) { const s = makeSnake(); s.x = p.x; s.z = p.z; s.trail = Array.from({ length: 80 }, (_, i) => [p.x, p.z + i * .05]); snakes.push(s); } }
  for (let k = snakes.length - 1; k >= 0; k--) {
    const s = snakes[k], dx = pl.x - s.x, dz = pl.z - s.z, d = Math.hypot(dx, dz), face = Math.atan2(dx, dz); s.t += dt; s.ph += dt * 6; let sp = 0;
    if (s.st === 'rise' || s.st === 'gloat') {   // เลื้อยนำหน้าให้เห็นตัวกับชื่อ แม้คนตัดกำลังวิ่งอยู่
      const sy = Math.sin(pl.yaw), cy = Math.cos(pl.yaw), f = s.front, tx = clamp(pl.x - sy * f + cy * s.lat, -HX + .6, HX - .6), tz = clamp(pl.z - cy * f - sy * s.lat, -HZ + .6, HZ - .6); s.x = damp(s.x, tx, 5, dt); s.z = damp(s.z, tz, 5, dt); s.a += clamp(angDiff(face, s.a), -8 * dt, 8 * dt);
      if (s.st === 'rise' ? s.t > 2.4 : s.t > 2.6) { s.st = s.st === 'rise' ? 'hunt' : 'flee'; s.t = 0; }
    }
    else if (s.st === 'hunt') { sp = 4.2; s.go = { x: pl.x, z: pl.z }; if (d < 3.1) { s.st = 'strike'; s.t = 0; s.bit = 0; s.a = face; s.lx = s.x; s.lz = s.z; Snd.hit('hiss', .6, { rate: 1.5 }); } else if (s.t > 4) { s.st = 'gloat'; s.t = 0; } }
    else if (s.st === 'roam') { if (!s.go || Math.hypot(s.go.x - s.x, s.go.z - s.z) < .6 || s.t > 7) { s.go = grassSpot(0) || s.go; if (s.go) { const gd = Math.hypot(s.go.x - s.x, s.go.z - s.z), q = Math.min(1, 6 / Math.max(gd, .1)); s.go = { x: lerp(s.x, s.go.x, q), z: lerp(s.z, s.go.z, q) }; } s.t = 0; } sp = .9; if (d < 4.4 && levelAt(s.x, s.z) > 0) { s.st = 'warn'; s.t = 0; const w = Snd.place(s.x, s.z); Snd.hit('hiss', .5 + .4 * w.vol, { pan: w.pan }); } }
    else if (s.st === 'warn') { s.a += clamp(angDiff(face, s.a), -6 * dt, 6 * dt); if (d > 5.6) { s.st = 'flee'; s.t = 0; } else if (s.t > .95) { s.st = 'strike'; s.t = 0; s.bit = 0; s.a = face; s.lx = s.x; s.lz = s.z; Snd.hit('hiss', .6, { rate: 1.5 }); } }
    else if (s.st === 'strike') { const u = Math.min(1, s.t / .2); s.lunge = u; if (s.t < .2) { s.x = s.lx + Math.sin(s.a) * 1.9 * u; s.z = s.lz + Math.cos(s.a) * 1.9 * u; } if (!s.bit && s.t > .1 && Math.hypot(pl.x - s.x, pl.z - s.z) < 1.35) { s.bit = 1; slowT = Math.max(slowT, s.free ? 6 : CONFIG.snakeSlowSec); pl.shake = .8; Snd.hit('bite', 1); Snd.say('snake'); const v = $('vig'); v.style.transition = 'none'; v.style.opacity = .8; void v.offsetWidth; v.style.transition = 'opacity 1s'; v.style.opacity = 0; } if (s.t > .5) { s.st = s.free ? 'gloat' : 'flee'; s.t = 0; s.lunge = 0; if (s.free) Snd.hit('hiss', .35, { rate: .9 }); } }
    else { sp = 3.6; if (!s.fl) s.fl = face + Math.PI + rnd(-.6, .6); s.lunge = 0; s.go = { x: clamp(s.x + Math.sin(s.fl) * 4, -HX + 1, HX - 1), z: clamp(s.z + Math.cos(s.fl) * 4, -HZ + 1, HZ - 1) }; if (s.t > 3.5) { s.fl = 0; s.go = null; s.st = s.free || s.t > 9 || !levelAt(s.x, s.z) ? 'gone' : 'roam'; s.t = 0; } }
    if (sp && s.go) { const a = Math.atan2(s.go.x - s.x, s.go.z - s.z) + Math.sin(s.ph) * .55; s.a += clamp(angDiff(a, s.a), -4.5 * dt, 4.5 * dt); s.x = clamp(s.x + Math.sin(s.a) * sp * dt, -HX, HX); s.z = clamp(s.z + Math.cos(s.a) * sp * dt, -HZ, HZ); }
    const up = s.st === 'warn' || s.st === 'rise' || s.st === 'gloat' ? 1 : s.st === 'strike' ? .75 : s.st === 'hunt' ? .6 : .1; if (s.tagO) s.tagO.position.set(s.x, .75 + s.up * 1.25 + (s.tagUp || 0), s.z); s.up = damp(s.up, up, s.st === 'warn' ? 8 : 12, dt);
    if (!s.trail.length || Math.hypot(s.trail[0][0] - s.x, s.trail[0][1] - s.z) > .05) { s.trail.unshift([s.x, s.z]); if (s.trail.length > (s.k ? 130 : 90)) s.trail.pop(); }
    s.head.position.set(s.x, lerp(-.02, 0, s.up), s.z); s.head.rotation.order = 'YXZ'; s.head.rotation.set((1 - s.up) * 1.35 + (s.st === 'strike' ? .55 * s.lunge : 0), s.a, s.st === 'warn' ? Math.sin(s.t * 7) * .09 : 0); const hk = s.k || 1; s.head.scale.set((.5 + .8 * s.up) * hk, (.6 + .7 * s.up) * hk, 1.25 * hk); if (s.k && !s.big) { s.big = 1; for (const g of s.segs) g.scale.multiplyScalar(s.k); }
    s.segs.forEach((g, i) => { const n = Math.min(s.trail.length - 2, 1 + i * (s.k ? 3 : 2)), p = s.trail[n], q = s.trail[n + 1] || p; g.position.set(p[0], 0, p[1]); g.rotation.y = Math.atan2(p[0] - q[0], p[1] - q[1]); });
    if (s.st === 'gone' || (s.st === 'roam' && levelAt(s.x, s.z) === 0 && s.t > 4 && d > 8)) { scene.remove(s.g); snakes.splice(k, 1); snakeWait = 7; }
  }
}
function confetti2(p) { for (let i = 0; i < 24; i++) spawnP(p.x + rnd(-.6, .6), rnd(.4, 1.6), p.z + rnd(-.6, .6), rnd(-3, 3), rnd(1, 4), rnd(-3, 3), .9, .3, pick(['#fff4d8', '#ffe08a', '#ffffff'])); }
function waveCells(x, z, r, w, fn) { for (let i = 0; i < N; i++) { const d = Math.hypot(cx(i) - x, cz(i) - z); if (d <= r && d > r - w - 1) fn(i); } }

// ================= เดิน / ตัด =================
let combo = 0, comboT = 0, praiseAt = 300, cutRate = 0, aiGo = null, aiT = 0;
const PRAISE = ['หรอย!', 'หรอยแรง!', 'หรอยจังฮู้!', 'ได้แรงอก!', 'มันส์แรง!', 'เกลี้ยงแปล้!'];
let dashCd = 0;
function doDash(dir) {   // พุ่งหลบ: ไปทางที่กดเดิน (ไม่กด = ถอยหลัง) ระหว่างพุ่งไม่โดนโจมตี
  if (state !== 'play' || dashCd > 0 || pl.stun > 0 || pl.fall > 0) return; let x, z;
  if (dir) [x, z] = dir; else { const mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), mz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), a = mx || mz ? [mx, mz] : [0, 1], s = Math.sin(pl.yaw), c = Math.cos(pl.yaw); x = a[0] * c + a[1] * s; z = -a[0] * s + a[1] * c; const l = Math.hypot(x, z); x /= l; z /= l; }
  pl.kx = x * 13; pl.kz = z * 13; pl.dash = .38; dashCd = 1; Snd.hit('dash', .6, { rate: rnd(.95, 1.1) });
}
function pullStart() { if (stall <= 0) return; stall -= .17; jerk = 1; Snd.noise(.22, { f: 1600, to: 300, v: .35 }); Snd.tone(70, .2, { type: 'sawtooth', v: .14, to: 45 }); if (stall <= .01) { stall = 0; Snd.good(); } }
// ขวดน้ำสมุนไพร: ยกขึ้นดื่มหน้ากล้อง
const herb = inst('herb'); herb.g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } }); herb.g.visible = false; camera.add(herb.g); scene.add(camera);
function updateDrink(dt) {
  drinkT += dt; herb.g.visible = drinkT < 1.4 && state === 'play' && started; if (!herb.g.visible) return;
  const up = clamp(drinkT / .3, 0, 1) * clamp((1.4 - drinkT) / .3, 0, 1), e = up * up * (3 - 2 * up), tl = clamp((drinkT - .2) / .3, 0, 1) * clamp((1.25 - drinkT) / .25, 0, 1);
  herb.g.position.set(lerp(.34, .1, e), lerp(-.75, -.2, e) + tl * .05 + Math.sin(drinkT * 22) * .004 * tl, lerp(-.5, -.52, e)); herb.g.rotation.set(tl * .85, -.3, .22 * e);
}
let grindK = 0, feverK = 0, pullT = 0, noCut = 0, detour = 0, detSide = 1;
function updatePlayer(dt) {
  let mx = 0, mz = 0, run = keys.ShiftLeft || keys.ShiftRight; const bot = auto || autoIdle;
  if (bot && state === 'play' && started) {
    aiT -= dt; const gd = golds[0]?.c ? golds[0] : null; const bt = teng?.target(); { if (teng?.finishing && Math.random() < dt * 6) teng.mash(); const bd = teng?.botDash(); if (bd && stall <= 0) doDash(bd); } const ka = bt ? teng.keepAway() : 0; const i = gd || bt ? -1 : nearestTuft(bladeW.x, bladeW.z, 2.4); let tx, tz; if (i >= 0 && Math.abs(angDiff(Math.atan2(pl.x - cx(i), pl.z - cz(i)), pl.yaw)) < 1.5) { tx = cx(i); tz = cz(i); } else { if (gd) aiGo = gd; else if (bt) aiGo = bt; else if (aiT <= 0 || !aiGo) { aiGo = densest(pl.x, pl.z, pl.yaw); aiT = .7; } tx = aiGo?.x ?? 0; tz = aiGo?.z ?? 0; }
    const want = Math.atan2(pl.x - tx, pl.z - tz), df = angDiff(want, pl.yaw), dist = Math.hypot(tx - pl.x, tz - pl.z); pl.yv = damp(pl.yv || 0, clamp(df * 2.6, -1.7, 1.7), 7, dt); pl.yaw += pl.yv * dt; pl.pitch = damp(pl.pitch, -.27, 3, dt); const al = Math.max(0, Math.cos(df)); mz = gd ? 0 : bt ? (dist > ka + .5 ? -al : dist < ka ? .7 : 0) : dist < 1.5 ? .6 : Math.abs(df) > .5 ? -.2 * al : -al;
    noCut = bt ? 0 : noCut + dt; if (noCut > 4) { detour = 1.3; noCut = 1.5; detSide = Math.random() < .5 ? 1 : -1; aiT = 0; } if ((detour -= dt) > 0 && !gd) { mx = detSide; mz = .35; }
    if (stall > 0 && (pullT -= dt) < 0) { pullT = .32; pullStart(); }
    for (const b of bulls) if (b.st === 'run' && Math.hypot(b.g.position.x - pl.x, b.g.position.z - pl.z) < 5) mx = .9;
  } else { mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); mz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); }
  if (state !== 'play' || !started) mx = mz = 0;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } pl.stun = Math.max(0, pl.stun - dt); pl.fall = Math.max(0, pl.fall - dt); pl.safe = Math.max(0, pl.safe - dt); pl.dash = Math.max(0, pl.dash - dt); dashCd = Math.max(0, dashCd - dt);
  const fu = FALL - pl.fall;   // วินาทีนับจากโดนชน
  if (pl.fall > 0 && !pl.fallHit && fu >= FALL_AIR) { pl.fallHit = true; pl.shake = 1; clip(pl.x, .35, pl.z, 30); Snd.hit('impact', .7, { rate: .7 }); }
  const ease = k => k * k * (3 - 2 * k), fk = pl.fall <= 0 ? 0 : fu < FALL_AIR ? ease(fu / FALL_AIR) : pl.fall < FALL_UP ? ease(pl.fall / FALL_UP) : 1;   // 0 ยืน → 1 นอนหงาย
  let sp = (run ? CONFIG.sprint : CONFIG.walk) * (slowT > 0 ? CONFIG.snakeSlow : 1) * (fun?.fever ? 1.15 : 1) * (herbT > 0 ? 1.75 : speedT > 0 ? 1.45 : 1) * (stall > 0 ? .55 : 1) * (pl.stun > 0 ? .1 : 1) * (rainT > 0 ? .88 : 1);
  const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw); pl.vx = damp(pl.vx, (mx * c + mz * s) * sp, 10, dt); pl.vz = damp(pl.vz, (-mx * s + mz * c) * sp, 10, dt); pl.kx = damp(pl.kx, 0, 4, dt); pl.kz = damp(pl.kz, 0, 4, dt);
  pl.x = clamp(pl.x + (pl.vx + pl.kx) * dt, -HX + .1, HX - .1); pl.z = clamp(pl.z + (pl.vz + pl.kz) * dt, -HZ + .1, HZ - .1);
  for (const [ox, oz, r] of OBST) { const dx = pl.x - ox, dz = pl.z - oz, d = Math.hypot(dx, dz), m = r + .35; if (d < m && d > 0) { pl.x = ox + dx / d * m; pl.z = oz + dz / d * m; if (bot) { pl.x += c * 1.6 * dt; pl.z -= s * 1.6 * dt; } } }
  const spd = Math.hypot(pl.vx, pl.vz); pl.bob += spd * dt * 2.1;
  // เครื่องตัดหญ้า
  const on = state === 'play' && started && stall <= 0 && pl.stun <= 0; const want = on ? (lmb || bot || spd > .4 || teng?.active ? 1 : .28) : stall > 0 || state !== 'play' ? 0 : .28; rpm = damp(rpm, want, want > rpm ? 7 : 4, dt); pose = damp(pose, stall > 0 ? 1 : 0, 7, dt); jerk = damp(jerk, 0, 9, dt);
  swPh += dt * CONFIG.swingSpeed * rpm; swing = damp(swing, Math.sin(swPh) * CONFIG.swingAngle * clamp((rpm - .3) * 1.6, 0, 1), 6, dt);
  rig.position.set(pl.x, 0, pl.z); rig.rotation.y = pl.yaw; const vib = rpm * .0007;
  const by = Math.sin(pl.bob * 2) * .006, bx = Math.sin(pl.bob) * .007;
  mower.g.position.set(lerp(.05 - swing * .14, -.5, pose) + bx + rnd(-vib, vib), lerp(.79 + (pl.pitch + .27) * .1, 1.2 + jerk * .07, pose) + by + rnd(-vib, vib) - Math.min(.5, pl.stun) * .5 * (1 - fk) - fk * 1.1, lerp(-.72, -1.05, pose) + jerk * .1 * pose);
  mower.g.rotation.order = 'YXZ'; mower.g.rotation.set(lerp(-TILT, .18 + jerk * .16, pose), lerp(-swing, 1.95, pose), lerp(swing * .1, 0, pose)); mower.parts.arms.visible = pose < .3;
  spinA += dt * rpm * 46; blade.rotation.set(lerp(TILT, 0, pose), spinA, 0); disc.rotation.set(lerp(TILT, 0, pose), spinA * .13, 0); disc.material.opacity = clamp((rpm - .2) * .75, 0, .6);
  rig.updateMatrixWorld(true); disc.getWorldPosition(bladeW);
  const fv = fun?.fever || 0; feverK = damp(feverK, fv, 6, dt); const bz = CONFIG.bladeSize * (1 + feverK * .8), R = .36 * MS * bz * 1.06; /* ระยะตัด = วงใบมีดที่เห็นจริง */ disc.material.color.set(fv ? 0xffe27a : 0xffffff); blade.scale.set(bz, 1, bz); disc.scale.setScalar(bz); if (fv && rpm > .6 && Math.random() < dt * 40) spawnP(bladeW.x + rnd(-1, 1), .2, bladeW.z + rnd(-1, 1), rnd(-1, 1), rnd(1, 3), rnd(-1, 1), .7, .2, pick(['#ffd23e', '#fff3b0', '#ff8ad0'])); gU.uBlade.value.set(bladeW.x, bladeW.y, bladeW.z, rpm > .5 && pose < .2 ? R : .01); gU.uFeet.value.set(pl.x, 0, pl.z);
  let got = 0; if (rpm > .55 && pose < .2 && state === 'play') { mowShade = 60 + 180 * (.5 + .5 * Math.cos(pl.yaw)) | 0; got = cutAt(bladeW.x, bladeW.z, R, { parts: .3, full: fv > 0 }); fun?.cut(got); }
  cutRate = damp(cutRate, got / Math.max(dt, .001), 8, dt); load = damp(load, clamp(cutRate / 110, 0, 1), 10, dt); myCut += got;
  if (got) { noCut = 0; combo += got; comboT = 2; } else if ((comboT -= dt) < 0) { combo = 0; praiseAt = 300; }
  const ce = $('combo'); if (combo > 60) { ce.classList.add('on'); if (combo >= praiseAt) { const w = PRAISE[Math.min(PRAISE.length - 1, Math.floor(Math.log2(praiseAt / 300)))]; ce.dataset.w = w; praiseAt *= 2; ce.classList.remove('k'); void ce.offsetWidth; ce.classList.add('k'); Snd.tone(660 + Math.min(600, praiseAt * .1), .25, { type: 'triangle', v: .15 }); } ce.textContent = `${combo < 300 ? '' : (ce.dataset.w || '') + ' '}ตัดรัว ${fmt(combo)}`; } else ce.classList.remove('on');
  grindK = damp(grindK, teng?.grind || 0, 11, dt); Snd.engine(state === 'play' ? rpm : 0, Math.max(load, grindK), rainK, grindK);
  $('stall').classList.toggle('on', stall > 0 && state === 'play'); if (stall > 0) $('stall').querySelector('.pb i').style.width = clamp((1 - stall) * 100, 0, 100) + '%';
  // กล้อง
  pl.shake = damp(pl.shake, 0, 4, dt); const sk = pl.shake * .05;
  if (state === 'play' && started) { camera.position.set(pl.x + rnd(-sk, sk), 1.66 + Math.sin(pl.bob * 2) * .012 + rnd(-sk, sk) + (pl.stun > 0 && pl.fall <= 0 ? -.14 * Math.sin(Math.min(1, pl.stun) * Math.PI) : 0) - fk * 1.2 + (pl.fall > 0 ? fu < FALL_AIR ? Math.sin(fu / FALL_AIR * Math.PI) * .95 : Math.abs(Math.sin((fu - FALL_AIR) * 9)) * .16 * Math.exp(-(fu - FALL_AIR) * 4) : 0), pl.z + rnd(-sk, sk)); camera.rotation.set(lerp(pl.pitch, .72, fk) + rnd(-sk, sk) * .3, pl.yaw, pl.fall > 0 ? fk * .38 : pl.stun > 0 ? Math.sin(pl.stun * 5) * .16 : 0); const fov = baseFov() + (pl.dash > 0 ? 5 : 0) + (herbT > 0 ? 9 : speedT > 0 ? 6 : 0) + (run && spd > 4 ? 4 : 0); if (Math.abs(camera.fov - fov) > .05) { camera.fov = damp(camera.fov, fov, 6, dt); camera.updateProjectionMatrix(); } rig.visible = true; }
}
let myCut = 0;

// ================= ด่าน =================
let teng = null;    // บอสปีศาจไอ้เท่ง (teng.js)
let fun = null;     // ระบบชวนเล่น (fun.js)
let south = null;   // กิจกรรมแดนใต้ (south.js)
function clearFx() { south?.clear?.(); fun?.clear(); teng?.clear(); cowNames.length = 0; for (const a of [cowsHelp, tractors, bulls, pickups]) { for (const o of a) scene.remove(o.g); a.length = 0; } for (const g of golds) if (g.c) scene.remove(g.c.g); golds.length = floods.length = 0; cowQueue = 0; clearSnakes(); rainT = rainLeft = herbT = slowT = speedT = stall = 0; }
function startRound(r, saved) {
  round = r; clearFx(); state = 'play'; $('win').classList.remove('on'); $('hud').style.display = ''; fun?.start();  tex.fill(0); total = 0; activeList = []; active.fill(0); delay.fill(0); pending = 0; combo = 0; praiseAt = 300;
  for (let i = 0; i < N; i++) { const v = saved ? saved.l.charCodeAt(i) - 48 : 1; lvl[i] = ok[i] ? clamp(v || 0, 0, 3) : 0; total += lvl[i]; cur[i] = ok[i] ? LV_H[lvl[i]] : 0; writeTex(i); tex[i * 2 + 1] = 140; } grassTex.needsUpdate = true;
  if (saved) { pending = saved.p || 0; initial = saved.i || total; peak = saved.pk || total; time = saved.t || 0; myCut = saved.m || 0; } else { initial = peak = left(); time = 0; myCut = 0; pl.x = 0; pl.z = HZ - 2; pl.yaw = 0; pl.pitch = -.27; for (const u of people.values()) u.help = u.block = 0; } applyDay(true);
  pl.kx = pl.kz = pl.stun = pl.fall = pl.safe = pl.dash = 0; shown = lastLeft = left(); if (started && !saved) { big(TITLE, `หญ้า ${fmt(left())} ต้น`, '#FFD23E'); Snd.say('start'); } const q = held.splice(0); q.forEach(e => handle(e)); save();
}
let winT = 0; const WIN_SEC = 14;
function win() {
  state = 'win'; winT = WIN_SEC; clearFx(); Snd.fanfare(); Snd.say('win'); flash(.6); const w = $('win'); w.textContent = ''; const el = (t, c, txt, p = w) => { const e = document.createElement(t); if (c) e.className = c; if (txt) e.textContent = txt; p.append(e); return e; };
  try { localStorage.removeItem(KEY); } catch {} el('h2', 'st', 'ตัดหมดแล้ว ลงไลฟ์ได้!'); el('div', 's st', `ใช้เวลา ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')} นาที  ตัดเอง ${fmt(myCut)} ต้น`); const w2 = el('div', 'w2'); for (const [side, t] of [['help', 'สายช่วยอันดับ 1'], ['block', 'สายแกล้งอันดับ 1']]) { const d = el('div', 'st', '', w2); el('b', '', t, d); const tp = topOf(side).slice(0, 3); if (!tp.length) el('p', '', 'ยังไม่มี', d); tp.forEach((u, i) => el('p', '', `${i + 1}. ${u.name}`, d)); } fun?.winText((c, tx) => el('div', c + ' st', tx)); el('div', 'n st', '').id = 'nx'; setTimeout(() => state === 'win' && w.classList.add('on'), 700);
  $('hud').style.display = 'none'; $('big').classList.remove('on');
}
function updateWin(dt) {
  winT -= dt; const t = WIN_SEC - winT; camera.position.set(16.5 + Math.sin(t * .35) * 5, 2.5, -13.4 - DZ - Math.min(1.5, t * .15)); camera.lookAt(16.5, 3.1, -24 - DZ); camera.fov = 55; camera.updateProjectionMatrix(); rig.visible = false; if (Math.random() < dt * 9) confetti(17, 5, -23 - DZ, 12); if (Math.random() < dt * .8) Snd.moo(.16, rnd(.85, 1.2)); const nx = $('nx'); if (nx && !nx.textContent) nx.textContent = 'กด R เริ่มใหม่';
}
const KEY = 'grass-cow-save';
const saveBuf = new Uint8Array(N), dec = new TextDecoder();
function save() { try { for (let i = 0; i < N; i++) saveBuf[i] = 48 + lvl[i]; localStorage.setItem(KEY, JSON.stringify({ n: N, l: dec.decode(saveBuf), p: pending + rainLeft, i: initial, pk: peak, t: time, m: myCut, r: round, u: [...people].slice(-300) })); } catch {} }
const saveIdle = () => (window.requestIdleCallback ? requestIdleCallback(() => { if (state === 'play') save(); }, { timeout: 1500 }) : save());

// ================= วงจรหลัก =================
let lodT = 0, frameNo = 0, errs = 0, last = performance.now(), saveT = 5, adapt = -6, lost = false, slow = 0;
function frame(now) {
  requestAnimationFrame(frame); if (lost || now - last < (Q.has('uncap') ? 0 : 13.6)) return;   // จอ 120Hz ก็วิ่ง 60 พอ เหลือ GPU ให้โปรแกรมไลฟ์
  let dt = (now - last) / 1000; last = now; const real = dt; if (dt > .012 && dt < .021) dt = 1 / 60;   // จังหวะเฟรมนิ่ง ไม่สั่นตามความคลาดเคลื่อนของจอ
  try { tick(Math.min(dt, .05)); errs = 0; } catch (e) { if (errs++ < 3) console.error('tick', e); if (errs > 180) return restart(); }   // พังเฟรมเดียวไม่ให้จอค้าง
  renderer.shadowMap.needsUpdate = (frameNo++ & 1) === 0; renderer.render(scene, camera);
  // เครื่องช้า: ลดความละเอียด เครื่องว่าง: ค่อยๆ คืนกลับ
  if (!document.hidden && real < .25) { slow = damp(slow || real, real, 1.5, real); adapt += real; if (slow > 1 / 50 && adapt > 2.5 && quality > .6) { adapt = 0; quality = Math.max(.6, quality - .12); calm = Math.min(120, calm * 2); fitView(); } else if (slow < 1 / 57 && quality < 1 && adapt > calm) { adapt = 0; quality = Math.min(1, quality + .08); fitView(); } }
}
let calm = 15;
function restart() { if (state === 'play') save(); try { sessionStorage.setItem('gc-resume', '1'); } catch {} location.reload(); }   // กู้ตัวเอง: เซฟแล้วโหลดใหม่ เล่นต่อจากเดิม
$('c').addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; setTimeout(restart, 800); });
// วาดของที่ยังไม่เคยโผล่ไว้ล่วงหน้า 1 ครั้ง กันกระตุกตอนของขวัญมา
function prewarm() {
  const g = new THREE.Group(), vis = [rainM.visible, herb.g.visible, beacon.count]; for (const k of ['bull', 'gold', 'white', 'brown']) g.add(makeCow(k).g); for (const k in MODELS) g.add(MODELS[k].clone(true)); g.add(new THREE.Sprite(angerMat)); g.add(new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  g.scale.setScalar(.01); g.position.set(camera.position.x, -6, camera.position.z); const culled = []; g.traverse(o => { if (o.isMesh || o.isSprite) { culled.push(o); o.frustumCulled = false; } });
  rainM.visible = herb.g.visible = true; scene.add(g); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); scene.remove(g); [rainM.visible, herb.g.visible, beacon.count] = vis;
}
function tick(dt) {
  dt *= teng?.timeScale ?? 1;   // หยุดจังหวะตอนตีโดน / สโลว์ตอนล้มบอส
  uTime.value += dt; if (state === 'play' && started) time += dt;
  if (started && CONFIG.autoAfterIdle && !auto) { idleT += dt; autoIdle = idleT > CONFIG.autoAfterIdle; }
  drainEvents(); updatePlayer(dt); updateDrink(dt); updateFx(dt); if (state === 'play' && started) { south?.update?.(dt); fun?.update(dt); teng?.update(dt); } fun?.always(dt); animGrass(dt); animParts(dt);
  if ((dayT -= dt) < 0) { dayT = .12; if (state === 'play') applyDay(); } FLY.t.value += dt; FLY.k.value = nightK; stars.position.copy(camera.position); fliesP.position.set(camera.position.x, 0, camera.position.z); Snd.night(nightK * (state === 'play' ? 1 : .4));
  if (state === 'win') updateWin(dt); else if (!started) { const t = uTime.value * .1; camera.position.set(Math.sin(t) * 5 + 2, 3.1, HZ - 6); camera.lookAt(Math.sin(t) * 2, 2.6, -18); rig.visible = false; }
  if ((lodT -= dt) < 0) { lodT = .3; for (const c of chunks) { c.tall = false; for (let z = c.z0; z < Math.min(GH, c.z0 + CH) && !c.tall; z++) for (let x = c.x0; x < Math.min(GW, c.x0 + CH); x++) if (cur[z * GW + x] > .12) { c.tall = true; break; } } }
  for (const c of chunks) { const d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z), n = d < (c.tall ? 13 : 8); const m = d > 34; c.near.visible = n; c.far.visible = !n && !m && (c.tall || d < 26); c.mini.visible = m && c.tall; }   // ตรงที่ตัดแล้วไกลๆ ใช้สีพื้นแทน
  const eat = state === 'win'; for (const c of penCows) { c.t -= dt; if (c.t < 0) { c.t = rnd(3, 7); c.eat = eat || Math.random() < .5; if (!eat && Math.random() < .12) Snd.moo(.05, rnd(.9, 1.2)); } if (eat) { c.eat = 1; c.g.position.y = Math.abs(Math.sin(uTime.value * 5 + c.ph * .01)) * .12; } else c.g.position.y = 0; c.spd = 0; animCow(c, dt); }
  hay.scale.setScalar(.25 + .85 * clamp(1 - left() / Math.max(initial, left(), 1), 0, 1));
  for (const k of chickens) { const p = k.g.position, d = Math.hypot(p.x - pl.x, p.z - pl.z); k.t -= dt; if (d < 3) { k.a = Math.atan2(p.x - pl.x, p.z - pl.z); k.run = 1.2; } if (k.t < 0) { k.t = rnd(1, 3); k.a += rnd(-1.5, 1.5); k.w = Math.random() < .6; } k.run -= dt; const v = k.run > 0 ? 4.5 : k.w ? .7 : 0; p.x += Math.sin(k.a) * v * dt; p.z += Math.cos(k.a) * v * dt; if (p.x < -16 || p.x > 8 || p.z < -24 - DZ || p.z > -14 - DZ) { k.a = Math.atan2(-5 - p.x, -20 - DZ - p.z); p.x = clamp(p.x, -16, 8); p.z = clamp(p.z, -24 - DZ, -14 - DZ); } k.g.rotation.y = k.a; p.y = v ? Math.abs(Math.sin(uTime.value * 14)) * .06 : 0; k.g.rotation.x = !v && Math.sin(uTime.value * 5 + k.a) > .3 ? .5 : 0; }
  sun.target.position.set(camera.position.x, 0, camera.position.z); if (!camera.userData.snap || camera.userData.snap.distanceTo(sun.target.position) > 1) camera.userData.snap = sun.target.position.clone(); sun.target.position.copy(camera.userData.snap); sun.position.copy(sun.target.position).addScaledVector(skyU.sd.value, 60); sky.position.copy(camera.position);
  if (L0()) { let n = 0; for (let i = 0; i < N && n < BN; i++) if (lvl[i]) { _o.position.set(cx(i), 0, cz(i)); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1 + Math.sin(uTime.value * 5) * .1, 1); _o.updateMatrix(); beacon.setMatrixAt(n++, _o.matrix); } beacon.count = n; beacon.instanceMatrix.needsUpdate = true; } else beacon.count = 0;
  if (state === 'play' && started && left() === 0 && !rainLeft && !golds.length && !floods.length) win();
  hud(dt); if ((saveT -= dt) < 0) { saveT = 8; if (state === 'play') saveIdle(); }
  $('resume').style.display = started && !locked && !auto && !autoIdle && stall <= 0 && state === 'play' && document.pointerLockElement !== $('c') && !dragging ? 'block' : 'none';
}

// ================= ปุ่ม =================
let dragging = false;
function begin() { if (started) return; started = true; $('start').style.display = 'none'; Snd.init(); Snd.ctx.resume(); big(TITLE, `หญ้า ${fmt(left())} ต้น`, '#FFD23E'); Snd.say('start'); }
function lock() { try { $('c').requestPointerLock?.()?.catch?.(() => {}); } catch {} }
$('start').addEventListener('click', () => { begin(); lock(); });
$('c').addEventListener('mousedown', e => { if (e.button === 0) lmb = true; dragging = true; idleT = 0; if (!document.pointerLockElement) lock(); if (stall > 0) pullStart(); else if (teng?.finishing) teng.mash(); });
addEventListener('mouseup', () => { lmb = dragging = false; });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === $('c'); if (!locked) { lmb = false; for (const k in keys) keys[k] = false; } });
addEventListener('blur', () => { lmb = dragging = false; for (const k in keys) keys[k] = false; });
addEventListener('mousemove', e => { if (!started || (!locked && !dragging)) return; idleT = 0; autoIdle = false; if (auto) return; pl.yaw -= clamp(e.movementX, -200, 200) * .0022; pl.pitch = clamp(pl.pitch - clamp(e.movementY, -200, 200) * .0019, -1.0, .6); });
addEventListener('keydown', e => {
  if (!started) { if (e.code === 'Space' || e.code === 'Enter') { begin(); lock(); } return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return; keys[e.code] = true; if (/^(Key[WASD]|Arrow|Shift|Space)/.test(e.code)) { idleT = 0; autoIdle = false; } if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
  if (e.code === 'Space') { if (stall > 0) pullStart(); else if (teng?.finishing) teng.mash(); else doDash(); } else if (e.code === 'KeyP') { auto = !auto; autoIdle = false; idleT = 0; } else if (e.code === 'KeyR' && state === 'win') { camera.fov = baseFov(); camera.updateProjectionMatrix(); startRound(1); } else if (e.code === 'KeyB') callTeng(); else if (e.code === 'KeyM') Snd.mute(); else if (e.code === 'KeyN') { if (Snd.music) Snd.music.paused ? Snd.music.play() : Snd.music.pause(); } else if (e.code === 'KeyT') { $('panel').classList.toggle('on'); if ($('panel').classList.contains('on')) document.exitPointerLock?.(); } else if (e.code === 'KeyF') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); }
  else if (/^Digit\d$/.test(e.code) && $('panel').classList.contains('on')) { const d = +e.code[5]; mock(CONFIG.gifts[(d + 9) % 10]); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('resize', () => { fitView(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
addEventListener('beforeunload', () => { if (state === 'play') save(); });

// ================= เซิร์ฟเวอร์ =================
function connect() {
  let ws; try { ws = new WebSocket(CONFIG.wsUrl); } catch { return setTimeout(connect, 3000); }
  ws.onmessage = m => { let ev; try { ev = JSON.parse(m.data); } catch { return; } if (ev.type === 'live') { $('dot').className = ev.on ? 'on' : ''; $('stx').textContent = ev.on ? 'ไลฟ์อยู่' : ev.waiting ? 'รอไลฟ์เริ่ม' : 'โหมดทดสอบ'; } else if (ev.type === 'status') $('stat').title = ev.text; else if (ev.type === 'gifts') { for (const [k, v] of Object.entries(ev.icons || {})) if (v?.image) GIFT_ICONS[k] = v.image; renderGifts(); } else handle(ev); };
  ws.onclose = () => { $('dot').className = ''; $('stx').textContent = 'หลุดการเชื่อมต่อ'; setTimeout(connect, 3000); };
}

// เปิดจาก start.command (หน้าต่างแอป): จัดเนื้อที่เกมให้เป็น 4:3 พอดี
try { if (!window.toolbar.visible && !Q.has('free') && !sessionStorage.getItem('gc-sized')) { sessionStorage.setItem('gc-sized', '1'); const dh = outerHeight - innerHeight, dw = outerWidth - innerWidth, h = Math.min(840, screen.availHeight - dh - 20), w = Math.round(h * 4 / 3); window.resizeTo(w + dw, h + dh); } } catch {}
camera.fov = baseFov(); camera.updateProjectionMatrix(); fitView(); makeThumbs(); renderGifts(); buildPanel();
let resumed = false; try { resumed = !!sessionStorage.getItem('gc-resume'); } catch {}
// สั่งรีเซ็ตกลับด่าน 1 ครั้งเดียวตอนเปิด/รีเฟรชครั้งถัดไป: เปลี่ยนข้อความใน RESET_ID
const SCORE_ID = 'coins-1';   // เปลี่ยนวิธีนับคะแนน: ล้างคะแนนเก่าครั้งเดียว ไม่แตะจำนวนหญ้า
const RESET_ID = '2026-11-24-3';
let sv = null; try { if (localStorage.getItem('gc-reset') !== RESET_ID) { localStorage.setItem('gc-reset', RESET_ID); for (const k of [KEY, 'gc-life', 'gc-day', 'gc-mut']) localStorage.removeItem(k); } sv = JSON.parse(localStorage.getItem(KEY)); if (localStorage.getItem('gc-score') !== SCORE_ID) { localStorage.setItem('gc-score', SCORE_ID); localStorage.removeItem('gc-day'); if (sv) sv.u = []; } } catch {} if (sv && sv.n === N && sv.l?.length === N && (!Q.has('new') || resumed)) { for (const [k, v] of sv.u || []) people.set(k, v); startRound(sv.r || 1, sv); if (left() === 0) startRound(1); } else startRound(sv && !Q.has('new') ? sv.r || 1 : 1);   // เซฟจากทุ่งขนาดเก่า: คงเลขด่าน เริ่มหญ้าใหม่
$('go').textContent = 'คลิกเพื่อเริ่ม'; connect(); if (auto) begin();
const southApi = { THREE, scene, MODELS, loadModel, inst, scatter, pl, camera, CONFIG, HX, HZ, OBST, cutAt, addGrass, removeGrass, ahead, big: () => {}, confetti2, ring, spawnP, Snd, left, get state() { return state; }, get myCut() { return myCut; }, boost(sec) { speedT += sec; }, stun(sec) { pl.stun = Math.max(pl.stun, sec); } };
const funApi = {}; Object.defineProperties(funApi, Object.getOwnPropertyDescriptors(southApi));
Object.assign(funApi, { makeCow, animCow, nearestTuft, densest, levelAt, cx, cz, credit, addSnake, bladeW, bigText: big, nightNo: () => (nightK > .8 ? round * 100 + dayNo : -1), auto: () => auto || autoIdle, helpCows: n => { cowQueue += n; }, cutting: () => state === 'play' && rpm > .55 && pose < .2, initial: () => initial, busy: () => golds.length > 0 || floods.length > 0 });
Object.assign(funApi, { addFever: (v, quiet) => fun?.addFever(v, quiet), fever: () => fun?.fever || 0 });
import('./fun.js').then(m => m.initFun(funApi)).then(async f => { fun = f; teng = await import('./teng.js').then(m => m.initTeng(funApi)).catch(e => (console.error('teng.js', e), null)); fun.start(); const g = fun.warm(); if (teng) g.add(teng.warm()); g.scale.setScalar(.01); g.position.set(camera.position.x, -6, camera.position.z); g.traverse(o => { o.frustumCulled = false; }); scene.add(g); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); scene.remove(g); }).catch(e => console.error('fun.js', e));
if (await fetch('south.js', { method: 'HEAD' }).then(r => r.ok).catch(() => false)) import('./south.js').then(m => m.initSouth?.(southApi)).then(s => { south = s || null; if (!started) prewarm(); }).catch(e => console.error('south.js', e));
prewarm(); requestAnimationFrame(frame); try { if (sessionStorage.getItem('gc-resume')) { sessionStorage.removeItem('gc-resume'); begin(); } } catch {}
window.game = { get teng() { return teng; }, doDash, get fun() { return fun; }, win, CONFIG, handle, mock, tick, pl, camera, scene, renderer, people, startRound, removeGrass, addGrass, begin, render: () => renderer.render(scene, camera), snakes, Snd, pullStart, prewarm, restart, setTime(v) { time = v; applyDay(); }, get info() { return { nightK, day: dayPhase(), quality, queue: evq.length, slowT, herbT, state, left: left(), total, pending, initial, round, time, stall, rainT, bulls: bulls.length, cows: cowsHelp.length, tractors: tractors.length, pr: renderer.getPixelRatio(), ms: slow * 1000, myCut, held: held.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, music: Snd.music && { v: Snd.music.volume, paused: Snd.music.paused } }; }, set auto(v) { auto = v; } };

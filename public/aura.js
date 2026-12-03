// ออร่าของขวัญแพง: วงแสงใต้ตัว + เสาแสง + ประกายลอย + ขอบจอเรืองแสง + กรอบเรืองบนรายการของขวัญ
// แบ่งตามเหรียญ: 100+ = ระดับ 1, 1,000+ = ระดับ 2, 20,000+ = ระดับ 3 (จัดเต็ม)
const COLORS = {   // [สีหลัก, สีรอง]
  'Hand Heart': ['#ff7ac8', '#ffd1ee'], 'Galaxy': ['#8f6bff', '#53d8ff'], 'Lion': ['#ffc531', '#fff3b0'],
  'Confetti': ['#4fb8ff', '#d4f1ff'], 'Fireworks': ['#ff4a26', '#ffb13b'], 'Sam the Whale': ['#23e08a', '#b8ff5a'],
};
const tierOf = coins => (coins >= 20000 ? 3 : coins >= 1000 ? 2 : coins >= 100 ? 1 : 0);
const SEC = [0, 4, 8, 12];

export function createAura(api) {
  const { THREE, scene, pl, spawnP } = api;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cfg = name => api.CONFIG.gifts.find(g => g.gift === name);
  const colors = g => COLORS[g?.gift] || (g?.side === 'block' ? ['#ff4a26', '#ffb13b'] : ['#ffd23e', '#fff3b0']);

  // ---------- พื้นผิว ----------
  const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const ringTex = canvas(512, 512, x => {   // วงลายกลีบดอกไม้แบบลายไทย
    x.translate(256, 256); x.strokeStyle = x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 16;
    for (const [r, w] of [[240, 7], [222, 3], [150, 5], [84, 4]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    for (let i = 0; i < 16; i++) { x.save(); x.rotate(i * Math.PI / 8); x.lineWidth = 4; x.beginPath(); x.moveTo(0, -154); x.quadraticCurveTo(27, -184, 0, -219); x.quadraticCurveTo(-27, -184, 0, -154); x.stroke(); x.beginPath(); x.arc(0, -186, 6, 0, 7); x.fill(); x.restore(); }
    for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.lineWidth = 5; x.beginPath(); x.moveTo(0, -88); x.quadraticCurveTo(34, -116, 0, -147); x.quadraticCurveTo(-34, -116, 0, -88); x.globalAlpha = 0.45; x.fill(); x.globalAlpha = 1; x.stroke(); x.restore(); }
  });
  const pillarTex = canvas(128, 256, x => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#000'); g.addColorStop(0.75, '#777'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, 128, 256); x.globalCompositeOperation = 'multiply'; for (let i = 0; i < 128; i += 8) { const v = 110 + Math.floor(145 * Math.random()); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 8, 256); } });
  pillarTex.wrapS = THREE.RepeatWrapping; pillarTex.repeat.x = 2;
  const glowTex = canvas(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), tube = new THREE.CylinderGeometry(1, 0.82, 1, 32, 1, true).translate(0, 0.5, 0);
  const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false };
  const COUNT = 70, seed = new Float32Array(COUNT * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3)); spGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const sparkMat = (c1, c2) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, r: { value: 1 }, h: { value: 3 }, a: { value: 1 }, px: { value: 1 }, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, map: { value: glowTex } },
    vertexShader: 'attribute vec4 seed; uniform float t,r,h,px; varying float k; varying float m; void main(){ k = fract(seed.x + t * (.22 + seed.y * .3)); m = seed.z; float an = seed.w * 6.283 + t * (.6 + seed.y) ; float rr = r * (.55 + .5 * seed.z) * (1. - .35 * k); vec4 mv = modelViewMatrix * vec4(cos(an) * rr, k * h, sin(an) * rr, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = px * (.16 + .2 * seed.y) / max(.3, -mv.z); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 c1,c2; uniform float a; varying float k; varying float m; void main(){ float al = texture2D(map, gl_PointCoord).a * sin(k * 3.1416) * a; gl_FragColor = vec4(mix(c1, c2, m) * 1.5, al); }',
  });

  // ---------- ออร่า 1 ดวง ----------
  const live = [];
  function add(kind, target, tier, [c1, c2], { r = 2, h = 4, life = Infinity, y = 0.1, halo = true, opacity = 1 } = {}) {
    if (live.length > 22) return null;
    const g = new THREE.Group(); scene.add(g);
    const mk = (geo, tex, col, o, extra = {}) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ ...ADD, map: tex, color: col, opacity: 0, side: THREE.DoubleSide, ...extra })); m.userData.o = o * opacity; m.frustumCulled = false; m.renderOrder = 6; g.add(m); return m; };
    const a = { kind, target, g, t: 0, life, r, h, y, tier, fade: 0, dead: false };
    // วงพื้นลอยเหนือยอดหญ้านิดหน่อย ไม่ให้หญ้าบัง
    a.ring = mk(flat, ringTex, c1, 0.95, { depthTest: false }); a.ring2 = mk(flat, ringTex, c2, 0.5, { depthTest: false }); a.ring2.scale.setScalar(0.62);
    a.disc = mk(flat, glowTex, c1, tier >= 3 ? 0.22 : 0.4, { depthTest: false });
    if (tier >= 1) { a.p1 = mk(tube, pillarTex, c1, [0, 0.34, 0.4, 0.2][tier]); if (tier >= 2) a.p2 = mk(tube, pillarTex, c2, [0, 0, 0.28, 0.12][tier]); }
    if (halo) { a.halo = new THREE.Sprite(new THREE.SpriteMaterial({ ...ADD, map: glowTex, color: c1, opacity: 0 })); a.halo.userData.o = (tier >= 3 ? 0.2 : 0.42) * opacity; a.halo.position.y = h * 0.32; a.halo.scale.setScalar(r * 2.9); g.add(a.halo); }
    a.sp = new THREE.Points(spGeo, sparkMat(c1, c2)); a.sp.frustumCulled = false; a.sp.material.uniforms.r.value = r * 1.15; a.sp.material.uniforms.h.value = h; g.add(a.sp); a.spO = opacity;
    live.push(a); place(a); return a;
  }
  function place(a) { const p = a.target === pl ? pl : a.target.position; a.g.position.set(p.x, (a.target === pl ? 0 : Math.max(0, p.y)) + a.y, p.z); }
  function kill(a) { scene.remove(a.g); a.g.traverse(o => o.material?.dispose?.()); }
  const inScene = o => o.parent === scene;

  // ตามหาตัวที่ของขวัญเรียกออกมา (รถไถ วัวบ้า วัวทอง วัวช่วยกิน) โดยไม่ต้องแก้ game.js
  const known = new WeakSet(scene.children); let scanT = 0;
  function scan() {
    for (const o of scene.children) {
      if (known.has(o)) continue; known.add(o);
      if (o.getObjectByName?.('tractor_body')) add('tractor', o, 2, colors(cfg('Galaxy')), { r: 3, h: 6.5 });
      else if (o.getObjectByName?.('cow_body')) {
        const s = o.scale.x;
        if (s > 3) add('gold', o, 3, colors(cfg('Lion')), { r: 9, h: 26 });
        else if (s > 1.2) add('bull', o, 2, colors(cfg('Fireworks')), { r: 2.3, h: 4.6 });
        else add('cow', o, 1, colors(cfg('Hand Heart')), { r: 1.45, h: 2.7, halo: false, opacity: 0.75 });
      }
    }
  }

  // ---------- ขอบจอ + รายการของขวัญ + การ์ด ----------
  const css = document.createElement('style');
  css.textContent = `
  #auraEdge { position: absolute; inset: 0; opacity: 0; visibility: hidden; transition: opacity .5s, visibility 0s .5s; pointer-events: none; }
  #auraEdge.on { opacity: var(--ao, .8); visibility: visible; transition: opacity .5s; animation: aEdge 1.1s infinite alternate ease-in-out; }
  #auraEdge::before { content: ''; position: absolute; inset: 0; box-shadow: inset 0 0 var(--aw, 14rem) var(--a1), inset 0 0 calc(var(--aw, 14rem) * .35) var(--a2); }
  #auraEdge::after { content: ''; position: absolute; inset: 0; opacity: .55; background: conic-gradient(transparent 0 8%, var(--a1) 12%, transparent 18% 41%, var(--a2) 46%, transparent 52% 74%, var(--a1) 79%, transparent 85%); -webkit-mask: radial-gradient(ellipse at center, transparent 62%, #000 100%); mask: radial-gradient(ellipse at center, transparent 62%, #000 100%); }
  @keyframes aSpin { to { transform: rotate(360deg); } } @keyframes aEdge { from { opacity: calc(var(--ao, .8) * .7); } to { opacity: var(--ao, .8); } }
  .gr.aura .r, .gr.aura .g { position: relative; }
  .gr.aura .r::before, .gr.aura3 .g::before { content: ''; position: absolute; z-index: -1; inset: -1.1rem; border-radius: 50%; background: radial-gradient(circle, var(--a2) 0, var(--a1) 34%, transparent 68%); opacity: .75; animation: aRow 1.3s infinite alternate ease-in-out; }
  .gr.aura2 .r::after, .gr.aura3 .r::after { content: ''; position: absolute; z-index: -1; inset: -2rem; border-radius: 50%; background: repeating-conic-gradient(var(--a1) 0 9deg, transparent 9deg 30deg); -webkit-mask: radial-gradient(circle, #000 25%, transparent 68%); mask: radial-gradient(circle, #000 25%, transparent 68%); animation: aSpin 7s linear infinite; }
  .gr.aura { isolation: isolate; }
  @keyframes aRow { from { transform: scale(.86); opacity: .5; } to { transform: scale(1.1); opacity: .85; } }
  .card.aura { border-color: var(--a2) !important; animation: cin .25s, aCard .7s .25s infinite alternate ease-in-out !important; }
  @keyframes aCard { from { box-shadow: 0 0 1.2rem var(--a1); } to { box-shadow: 0 0 4.5rem var(--a1), 0 0 1.6rem var(--a2); } }`;
  document.head.append(css);
  const edge = document.createElement('div'); edge.id = 'auraEdge'; const ui = document.getElementById('ui') || document.body; ui.prepend(edge);
  const setVars = (el, [a, b]) => { el.style.setProperty('--a1', a); el.style.setProperty('--a2', b); };
  let edgeT = 0, edgeTier = 0, rowT = 0;
  function rows() { for (const g of api.CONFIG.gifts) { const t = tierOf(g.coins), el = document.getElementById('g-' + g.fx); if (!el || !t || el.classList.contains('aura')) continue; setVars(el, colors(g)); el.classList.add('aura', 'aura' + t); } }
  let cardMark = null; const feed = document.getElementById('feed');
  if (feed) new MutationObserver(ms => { if (!cardMark || performance.now() - cardMark.at > 400) return; for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('card') && cardMark) { setVars(n, cardMark.c); n.classList.add('aura'); cardMark = null; } }).observe(feed, { childList: true });

  // ---------- ของขวัญเข้ามา ----------
  const shocks = [];   // วงคลื่นที่รอปล่อย
  function onGift(name) {
    const g = cfg(name), tier = tierOf(g?.coins || 0); if (!tier) return;
    const c = colors(g); cardMark = { c, at: performance.now() };
    if (edgeT <= 0 || tier >= edgeTier) { edgeTier = tier; setVars(edge, c); edge.style.setProperty('--ao', [0, 0.4, 0.6, 0.75][tier]); edge.style.setProperty('--aw', [0, 7, 10, 12][tier] + 'rem'); }
    edgeT = Math.min(20, Math.max(edgeT, SEC[tier])); edge.classList.add('on');
    if (tier >= 2) {
      const old = live.find(a => a.kind === 'player'); if (old) { if (old.tier > tier) { old.life = Math.max(old.life, old.t + SEC[tier]); return; } old.life = old.t; old.kind = 'old'; }
      add('player', pl, tier, c, { r: tier === 3 ? 3.6 : 2.6, h: tier === 3 ? 6 : 4, life: SEC[tier], halo: false, opacity: 0.6 });
    }
    for (let i = 0; i < tier * 2; i++) shocks.push({ t: i * 0.16, c: c[i % 2], max: 7 + tier * 7 });
    const f = api.ahead(6); for (let i = 0; i < 14 * tier; i++) spawnP(f.x + rnd(-2.5, 2.5), rnd(0.4, 2), f.z + rnd(-2.5, 2.5), rnd(-4, 4), rnd(3, 7 + tier), rnd(-4, 4), rnd(1, 1.8), rnd(0.16, 0.34), c[i % 2]);
    if (tier === 3) { const far = api.ahead(15); const o = { position: new THREE.Vector3(far.x, 0, far.z) }; if (name !== 'Lion') add('sky', o, 3, c, { r: 5, h: 45, life: 9 }); }
  }

  let time = 0;
  function update(dt) {
    time += dt; if ((scanT -= dt) <= 0) { scanT = 0.15; scan(); } if ((rowT -= dt) <= 0) { rowT = 1; rows(); }
    if (edgeT > 0 && (edgeT -= dt) <= 0) edge.classList.remove('on');
    for (let i = shocks.length - 1; i >= 0; i--) { const s = shocks[i]; if ((s.t -= dt) <= 0) { api.ring(pl.x, pl.z, s.c, s.max, 13); shocks.splice(i, 1); } }
    const px = innerHeight * Math.min(devicePixelRatio, 1.5) * 0.9;
    for (let i = live.length - 1; i >= 0; i--) {
      const a = live[i]; a.t += dt; const gone = a.t > a.life || (a.target.isObject3D && !inScene(a.target));
      a.fade = clamp(a.fade + (gone ? -dt * 2 : dt * 2.5), 0, 1);
      if (gone && a.fade <= 0) { kill(a); live.splice(i, 1); continue; }
      if (!gone || !a.target.isObject3D) place(a);
      const k = a.fade, pulse = 1 + 0.07 * Math.sin(time * 5 + i), R = a.r * pulse * (0.6 + 0.4 * k);
      a.ring.scale.set(R, 1, R); a.ring.rotation.y = time * 0.7; a.ring2.scale.set(R * 0.62, 1, R * 0.62); a.ring2.rotation.y = -time * 1.1; a.disc.scale.set(R * 1.15, 1, R * 1.15);
      if (a.p1) { a.p1.scale.set(R * 0.92, a.h * k, R * 0.92); a.p1.rotation.y = time * 0.9; } if (a.p2) { a.p2.scale.set(R * 0.7, a.h * 0.75 * k, R * 0.7); a.p2.rotation.y = -time * 1.4; }
      // อยู่ใกล้กล้องมาก = จางลง กันแสงบังจอ
      const d = a.target === pl ? 99 : Math.hypot(a.g.position.x - pl.x, a.g.position.z - pl.z), near = clamp((d - a.r * 0.8) / (a.r * 0.9), 0.15, 1);
      a.g.traverse(o => { if (o.userData.o) o.material.opacity = o.userData.o * k * (o === a.p1 || o === a.p2 || o === a.halo ? near : 1) * (0.88 + 0.12 * Math.sin(time * 9 + i)); });
      if (a.kind === 'player') { if (a.p1) a.p1.visible = false; if (a.p2) a.p2.visible = false; }   // รอบตัวเราเอง: วงพื้น + ประกายพอ ไม่บังจอ
      const u = a.sp.material.uniforms; u.t.value = time + i * 3.7; u.px.value = px * (a.tier >= 3 ? 1.7 : 1.1); u.a.value = k * a.spO;
    }
  }
  function clear() { for (const a of live) kill(a); live.length = shocks.length = 0; edgeT = 0; edge.classList.remove('on'); }
  return { onGift, update, clear, get count() { return live.length; }, get list() { return live.map(a => a.kind); } };
}

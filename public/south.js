// กิจกรรมสไตล์คนใต้: ภารกิจยายนุ้ย, ร้านน้ำชา, โนรา, หนังตะลุง, ลิงปามะพร้าว, ทุเรียนหล่น, แพะเดินเล่น
// แยกจาก game.js ทั้งหมด คุยกันผ่าน api (ดู initSouth) — ปิดได้โดยไม่เรียก initSouth
import { createAura } from './aura.js';
const REWARD = { base: 250, step: 50, max: 600 };     // ทำภารกิจสำเร็จ = ลดหญ้า (เพิ่มตามจำนวนที่ทำติดกัน)
const PENALTY = 100;                                  // ภารกิจล้มเหลว = หญ้าเพิ่ม
const GAP = [14, 22];                                 // พักระหว่างภารกิจ (วินาที)
const TEA = { range: 3.4, cooldown: 45, boost: 8 };
const MODELS = ['granny', 'teashop', 'sidecar', 'kolae', 'nora', 'puppet', 'monkey', 'goat', 'petai', 'durian', 'teaglass', 'drums', 'chicken'];

// api จาก game.js: { THREE, scene, loadModel, pl, HX, HZ, OBST, cutAt, addGrass, removeGrass, ahead, big, ring, spawnP, confetti2, Snd, left, state, boost? }
export async function initSouth(api) {
  const { THREE, scene, pl, Snd } = api;
  const W = api.HX, D = api.HZ;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gy = () => 0;
  const root = new THREE.Group(); root.name = 'south'; scene.add(root);
  const src = {};
  await Promise.all(MODELS.map(n => api.loadModel(n).then(m => { src[n] = m; }).catch(() => {})));
  const fwd = () => ({ x: -Math.sin(pl.yaw), z: -Math.cos(pl.yaw) });
  const myCut = () => api.myCut ?? window.game?.info?.myCut ?? 0;
  const snd = {
    mission() { [392, 523, 659].forEach((f, i) => Snd.tone(f, .2, { type: 'triangle', v: .16, at: i * .1 })); },
    win2() { Snd.good(); Snd.tone(1047, .3, { type: 'triangle', v: .16, at: .2 }); }, pickup() { Snd.tone(780, .12, { v: .16 }); Snd.tone(1170, .18, { v: .16, at: .08 }); },
    bad() { Snd.bad(); }, hit() { Snd.noise(.25, { f: 420, to: 60, v: .6 }); Snd.tone(120, .25, { type: 'square', v: .14, to: 50 }); }, thud() { Snd.noise(.16, { f: 240, to: 60, v: .3 }); },
    chicken() { [0, .1, .24].forEach((t, i) => Snd.tone(900 + i * 120, .09, { type: 'sawtooth', v: .06, to: 620, at: t })); },
    monkey() { [0, .09, .18, .27].forEach((t, i) => Snd.tone(700 + (i % 2) * 260, .08, { type: 'triangle', v: .12, to: 1100, at: t })); },
  };
  const sound = n => { try { snd[n]?.(); } catch {} };
  const burst = (x, z, cols = ['#ffd23e', '#b8f565', '#fff4d8'], n = 18) => { for (let i = 0; i < n; i++) api.spawnP(x + rnd(-.4, .4), rnd(.2, 1), z + rnd(-.4, .4), rnd(-3, 3), rnd(2, 5), rnd(-3, 3), .9, .24, pick(cols)); };
  const make = (n, x, z, ry = 0, s = 1, y = null) => {
    const g = new THREE.Group(); if (src[n]) g.add(src[n].clone(true));
    g.position.set(x, y ?? 0, z); g.rotation.y = ry; g.scale.setScalar(s); root.add(g);
    g.part = suffix => { let r = null; g.traverse(o => { if (!r && o.name.endsWith('_' + suffix)) r = o; }); return r; };
    return g;
  };

  const aura = createAura(api);   // ออร่าของขวัญแพง

  // ---------- HUD ----------
  const css = document.createElement('style');
  css.textContent = `
  #mis { position: absolute; right: 2.4rem; bottom: 24.6rem; width: 33rem; transform: translateX(115%); transition: transform .35s cubic-bezier(.2,1.4,.4,1); text-align: right; }
  #mis.on { transform: none; } #mis .t { font-size: 3.5rem; line-height: 1.15; white-space: nowrap; } #mis .p { display: flex; justify-content: space-between; font-size: 3.2rem; line-height: 1.15; color: #FFD23E; } #mis .h { display: none; font-size: 3.6rem; line-height: 1.2; color: #FFD23E; }
  #mis.ok .t { color: #9CFF5A; } #mis.no .t { color: #FF8C78; } #mis.ok .h, #mis.no .h { display: block; } #mis.ok .p, #mis.no .p, #mis.ok .bar, #mis.no .bar { display: none; }
  #mis .bar { height: 1.4rem; border-radius: .7rem; background: rgba(22,36,13,.7); overflow: hidden; margin-top: .3rem; } #mis .bar i { display: block; height: 100%; width: 0; background: #FFD23E; }
  #say { position: absolute; left: 50%; bottom: 22.6rem; transform: translateX(-50%) scale(.6); opacity: 0; transition: .25s; width: max-content; max-width: 92rem; padding: .3rem 2.6rem .5rem; border-radius: 3rem; background: #fff6dc; color: #2b1a0c; font-size: 3.4rem; line-height: 1.2; text-align: center; box-shadow: 0 .5rem 0 rgba(43,26,12,.5); }
  #say.on { opacity: 1; transform: translateX(-50%); } #say b { color: #c2301c; }`;
  document.head.append(css);
  const host = document.getElementById('hud') || document.getElementById('ui') || document.body;
  const mis = document.createElement('div'); mis.id = 'mis'; mis.className = 'st';
  mis.innerHTML = '<div class="h"></div><div class="t"></div><div class="p"><span class="c"></span><span class="s"></span></div><div class="bar"><i></i></div>';
  const say = document.createElement('div'); say.id = 'say';
  host.append(mis, say);
  const q = s => mis.querySelector(s); let sayT = 0;
  const talk = (who, text, sec = 3.2) => { say.innerHTML = ''; const b = document.createElement('b'); b.textContent = who + ' '; say.append(b, text); say.classList.add('on'); sayT = sec; };

  // ---------- ฉากรอบทุ่ง ----------
  const [tx, tz, tr] = [5, -D - 3.7, 0];
  const tea = make('teashop', tx, tz, tr, 1.15);
  const sign = document.createElement('canvas'); sign.width = 1024; sign.height = 256;
  const g2 = sign.getContext('2d'); g2.fillStyle = '#7a3b16'; g2.fillRect(0, 0, 1024, 256); g2.strokeStyle = '#ffd23e'; g2.lineWidth = 18; g2.strokeRect(12, 12, 1000, 232);
  const drawSign = () => { g2.fillStyle = '#7a3b16'; g2.fillRect(24, 24, 976, 208); g2.fillStyle = '#fff6dc'; g2.font = '700 128px Mitr, Thonburi, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('ร้านน้ำชา หรอย', 512, 132); tex.needsUpdate = true; };
  const tex = new THREE.CanvasTexture(sign); tex.colorSpace = THREE.SRGBColorSpace; drawSign(); document.fonts?.load('700 40px Mitr', 'ร้าน').then(drawSign).catch(() => {});
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 0.46), new THREE.MeshBasicMaterial({ map: tex })); sm.position.set(0, 2.95, 1.54); tea.add(sm);
  const glass = make('teaglass', tx, tz, 0, 1.5); glass.position.y = gy(tx, tz) + 3.9;
  let teaCd = 4;
  const [gx, gz, gr] = [0.9, -D - 2.3, 0];
  const gran = make('granny', gx, gz, gr, 1.25);
  const ex = document.createElement('canvas'); ex.width = ex.height = 128; { const c = ex.getContext('2d'); c.font = '900 120px Mitr, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.strokeStyle = '#4b2a10'; c.strokeText('!', 64, 68); c.fillStyle = '#ffd23e'; c.fillText('!', 64, 68); }
  const excl = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(ex), transparent: true, depthWrite: false })); excl.scale.setScalar(1); excl.position.y = 2.2; gran.add(excl);
  const sc = [-20.5, -D - 3.2, 0.5]; make('sidecar', sc[0], sc[1], sc[2], 1.2);
  make('kolae', W + 5.4, -8.6, 0.12, 1);
  const nr = [-8, D + 3.9, Math.PI];
  const nora = make('nora', nr[0], nr[1], nr[2], 1.25); make('drums', nr[0] + 2.5, nr[1] + 0.2, nr[2], 1.2);
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.22, 28), new THREE.MeshLambertMaterial({ color: '#b5713a' })); stage.position.set(nr[0], gy(nr[0], nr[1]) + 0.11, nr[1]); stage.receiveShadow = true; root.add(stage); nora.position.y += 0.22;
  const pup = make('puppet', 0, -D - 9, 0, 3.2); pup.position.y = -16; pup.visible = false; let pupT = 0;
  const i2 = g => (g.position.z > 0 ? 20 : -1);
  const goats = [0, 1, 2].map(i => { const g = make('goat', rnd(-20, -2), [-D - 2, D + 2.1, -D - 2.9][i], 0, rnd(0.95, 1.2)); g.tx = g.position.x; g.wait = rnd(1, 5); g.legs = ['legFL', 'legFR', 'legBL', 'legBR'].map(g.part); return g; });
  const monks = [[-W - 2, 8], [W + 2, -3]].map(([x, z]) => {
    const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.6, 9), new THREE.MeshLambertMaterial({ color: '#8d7048' })); perch.position.set(x, gy(x, z) + 1.3, z); perch.castShadow = true; root.add(perch);
    const m = make('monkey', x, z, 0, 1.5); m.position.y += 2.35; m.base = m.position.y; return m;
  });

  // ---------- ของที่ขว้าง/หล่น ----------
  const drops = [];   // {obj, t, dur, from, to, shadow, hit}
  const ringGeo = new THREE.RingGeometry(0.82, 1, 36).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const marker = (r, color) => { const m = new THREE.Group(); const mk = (geo, o) => { const a = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, depthTest: false })); a.renderOrder = 5; m.add(a); return a; }; mk(ringGeo, 0.95); m.disc = mk(discGeo, 0.35); m.scale.setScalar(r); root.add(m); return m; };
  const free = m => { root.remove(m); m.traverse(o => { if (o.material && m.disc && !Array.isArray(o.material)) o.material.dispose(); }); };
  function drop(model, from, to, dur, r, onHit, spin = 6) {
    if (drops.length > 12) return;
    const obj = make(model, 0, 0, 0, model === 'durian' ? 1.8 : 1.2); obj.position.copy(from);
    const mk = marker(r, '#ff3b24'); mk.position.set(to.x, gy(to.x, to.z) + 0.08, to.z);
    drops.push({ obj, mk, t: 0, dur, from: from.clone(), to: to.clone(), r, onHit, spin });
  }
  const pxz = () => pl;
  const dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const lead = (k, spread) => { const p = pxz(), f = fwd(); return new THREE.Vector3(clamp(p.x + f.x * k + rnd(-spread, spread), -W + 1, W - 1), 0, clamp(p.z + f.z * k + rnd(-spread, spread), -D + 1, D - 1)); };
  function bonk(x, z, msg) { const dx = pl.x - x, dz = pl.z - z, d = Math.hypot(dx, dz) || 1; pl.stun = Math.max(pl.stun, .7); pl.shake = .9; pl.kx = dx / d * 4; pl.kz = dz / d * 4; sound('hit'); talk('', msg, 1.6); }
  function monkeyThrow(n = 1) {
    const m = pick(monks); m.wave = 1.2; sound('monkey');
    for (let i = 0; i < n; i++) setTimeout(() => { if (!playing()) return; const to = lead(rnd(0, 3), 1.6); drop('durian', m.position.clone().add(new THREE.Vector3(0, 1, 0)), to, 1.5, 1.3, () => bonk(to.x, to.z, 'โดนทุเรียนลิง เจ็บแรง!'), 9); }, i * 350);
  }

  // ---------- ไอเทมสะตอ / ไก่ ----------
  const beamGeo = new THREE.CylinderGeometry(0.35, 0.35, 9, 14, 1, true).translate(0, 4.5, 0);
  const bc = document.createElement('canvas'); bc.width = 4; bc.height = 128; { const c = bc.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#000'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, 4, 128); }
  const beamTex = new THREE.CanvasTexture(bc);
  const beam = color => new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color, map: beamTex, fog: false, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  const items = [];
  function spot(min, max) { for (let i = 0; i < 40; i++) { const x = rnd(-W + 2, W - 2), z = rnd(-D + 2, D - 2), d = dist(pxz(), x, z); if (d > min && d < max && !api.OBST.some(o => dist({ x: o[0], z: o[1] }, x, z) < o[2] + 1.6)) return [x, z]; } return [rnd(-W / 2, W / 2), rnd(-D / 2, D / 2)]; }
  function item(model, kind, min, max, scale, color) { const [x, z] = spot(min, max); const g = make(model, x, z, rnd(0, 6), scale); g.kind = kind; const b = beam(color); b.scale.setScalar(1 / scale); g.add(b); g.beam = b; items.push(g); return g; }
  function clearItems() { for (const g of items) { root.remove(g); g.beam.material.dispose(); } items.length = 0; }

  // ---------- ภารกิจยายนุ้ย ----------
  const playing = () => api.state === 'play';
  let cur = null, gap = 12, streak = 0, closeT = 0, lastCut = myCut(), lastKind = '';
  const KINDS = {
    cut: () => { const n = pick([300, 400, 500]); return { title: `ตัด ${n} ต้นให้ทัน`, say: `ตัดหญ้าให้ยาย ${n} ต้น เร็วๆ ตะ วัวหิวแล้ว!`, need: n, time: 24, tick(m, dt, cut) { m.n += cut; } }; },
    petai: () => ({ title: 'เก็บสะตอ 3 ฝัก', say: 'ช่วยยายเก็บสะตอที แกงกะทิขาดสะตอไม่หรอย!', need: 3, time: 32, start() { for (let i = 0; i < 3; i++) item('petai', 'petai', 6, 20, 1.15, '#a8ff4a'); }, pick: 1.9 }),
    hen: () => ({ title: 'ไล่จับไก่ 3 ตัว', say: 'ไก่ยายหลุดเล้า! ไปจับให้ทีลูกเหอ', need: 3, time: 38, start() { for (let i = 0; i < 3; i++) item('chicken', 'hen', 7, 18, 1.5, '#ffd23e'); }, pick: 1.7 }),
    durian: () => ({ title: 'หลบทุเรียนหล่น', say: 'ระวังหัว! ลมพัดทุเรียนหล่นแล้ว หลบวงแดงให้ดี', need: 14, time: 15, survive: true, next: 0.8, tick(m, dt) { m.n += dt; m.next -= dt; if (m.next <= 0) { m.next = rnd(0.7, 1.15); const to = lead(rnd(0, 4), 2.2); drop('durian', to.clone().setY(13), to, 1.35, 1.35, () => { if (cur === m) { m.hp = (m.hp ?? 2) - 1; if (m.hp < 0) finish(false); } bonk(to.x, to.z, 'โป๊ก! โดนทุเรียน'); }); } } }),
    nora: () => ({ title: 'เข้าวงโนรา', say: 'โนราลงโรงแล้ว วิ่งเข้าวงทองไปรับพรตะ!', need: 4, time: 26, start(m) { const [x, z] = spot(9, 17); m.spot = [x, z]; m.mk = marker(3, '#ffd23e'); m.mk.position.set(x, gy(x, z) + 0.09, z); m.dancer = make('nora', x, z, 0, 1.35); m.beam = beam('#ffd23e'); m.beam.material.opacity = 0.13; m.beam.scale.set(3, 1, 3); m.beam.position.set(x, gy(x, z), z); root.add(m.beam); }, tick(m, dt) { if (dist(pxz(), ...m.spot) < 3) m.n += dt; danceNora(m.dancer, clock * 1.5); m.mk.disc.material.opacity = 0.25 + 0.15 * Math.sin(clock * 6); }, end(m) { free(m.mk); root.remove(m.dancer); root.remove(m.beam); m.beam.material.dispose(); } }),
  };
  function begin(kind) {
    const k = kind || pick(Object.keys(KINDS).filter(x => x !== lastKind)); lastKind = k;
    cur = { kind: k, n: 0, t: 0, ...KINDS[k]() }; cur.start?.(cur); closeT = 0; q('.bar i').style.width = 0;
    mis.className = 'st on'; q('.h').textContent = 'ยายนุ้ยใช้'; q('.t').textContent = cur.title; talk('ยายนุ้ย:', cur.say, 4); sound('mission'); gran.wave = 2.5;
  }
  function finish(ok) {
    const m = cur; if (!m) return; cur = null; m.end?.(m); clearItems(); closeT = 2.6; gap = rnd(...GAP);
    mis.classList.add(ok ? 'ok' : 'no'); const p = pxz();
    if (ok) {
      const win = Math.min(REWARD.max, REWARD.base + REWARD.step * streak++); q('.h').textContent = streak > 1 ? `สำเร็จ ${streak} ครั้งติด!` : 'สำเร็จ!'; q('.t').textContent = `หญ้าลด ${win} ต้น`;
      talk('ยายนุ้ย:', pick(['หรอยจังฮู้! ยายชอบแรง', 'เก่งแรงลูกเหอ ได้แรงอก!', 'พอดีแหละ วัวยายยิ้มแล้ว']), 2.8); api.removeGrass(Math.min(win, Math.max(0, api.left() - 40)), api.ahead()); api.ring(p.x, p.z, 0xffd23e, 9, 12); sound('win2'); gran.jump = 1; api.boost?.(m.kind === 'petai' ? 10 : 6);
    } else { streak = 0; q('.h').textContent = 'ไม่ทันแล้ว'; q('.t').textContent = `หญ้าเพิ่ม ${PENALTY} ต้น`; talk('ยายนุ้ย:', pick(['ไม่ไหวๆ ช้าแรง!', 'พันพรือเล่า ยายรอจนหลับ', 'ไม่พรือ เอาใหม่ต่ะ']), 2.8); api.addGrass(PENALTY, api.ahead(5)); sound('bad'); }
  }

  // ---------- ท่าทาง ----------
  let clock = 0;
  const rest = new Map(); const turn = (o, ax, v) => { if (!o) return; if (!rest.has(o)) rest.set(o, o.rotation.clone()); o.rotation[ax] = rest.get(o)[ax] + v; };
  const partCache = new WeakMap();
  const part = (g, n) => { let c = partCache.get(g); if (!c) partCache.set(g, c = {}); return n in c ? c[n] : (c[n] = g.part(n)); };
  function danceNora(g, t) {
    turn(part(g, 'armL'), 'z', 0.35 * Math.sin(t * 3)); turn(part(g, 'armR'), 'z', 0.35 * Math.sin(t * 3 + 1.4)); turn(part(g, 'armL'), 'x', 0.3 * Math.sin(t * 1.5)); turn(part(g, 'armR'), 'x', -0.3 * Math.sin(t * 1.5));
    turn(part(g, 'head'), 'z', 0.16 * Math.sin(t * 3)); turn(part(g, 'head'), 'y', 0.4 * Math.sin(t * 1.5)); g.children[0].position.y = 0.07 * Math.abs(Math.sin(t * 3)); g.children[0].rotation.y = 0.5 * Math.sin(t * 0.75);
  }
  const face = (g, x, z, k = 1) => { const a = Math.atan2(x - g.position.x, z - g.position.z); let d = a - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, k); };

  function update(dt) {
    clock += dt; const p = pxz(), on = playing(); aura.update(dt);
    if (sayT > 0 && (sayT -= dt) <= 0) say.classList.remove('on');
    // ยายนุ้ย โนรา แพะ ลิง
    face(gran, p.x, p.z, dt * 4); gran.wave = Math.max(0, (gran.wave || 0) - dt); gran.jump = Math.max(0, (gran.jump || 0) - dt * 0.5);
    turn(part(gran, 'armL'), 'x', gran.wave > 0 ? -2.2 + 0.5 * Math.sin(clock * 14) : 0.08 * Math.sin(clock * 2)); turn(part(gran, 'head'), 'z', 0.06 * Math.sin(clock * 1.7)); gran.children[0].position.y = gran.jump ? 0.35 * Math.abs(Math.sin(gran.jump * 12)) : 0;
    excl.visible = !!cur; excl.position.y = 2.2 + 0.1 * Math.sin(clock * 5);
    danceNora(nora, noraT > 0 ? clock * 1.8 : clock * 0.6); noraT = Math.max(0, noraT - dt);
    for (const g of goats) {
      const dx = g.tx - g.position.x; if (Math.abs(dx) < 0.1) { g.wait -= dt; turn(part(g, 'head'), 'x', g.wait > 1 ? 0.6 + 0.12 * Math.sin(clock * 7) : 0); if (g.wait <= 0) { g.tx = clamp(g.position.x + rnd(-7, 7), -21, i2(g)); g.wait = rnd(2, 6); } for (const [i, l] of g.legs.entries()) turn(l, 'x', 0); }
      else { const s = Math.sign(dx); g.position.x += s * Math.min(Math.abs(dx), dt * 1.1); face(g, g.position.x + s, g.position.z, dt * 5); g.position.y = gy(g.position.x, g.position.z); turn(part(g, 'head'), 'x', 0); g.legs.forEach((l, i) => turn(l, 'x', 0.45 * Math.sin(clock * 8 + (i % 3 ? Math.PI : 0)))); }
    }
    for (const m of monks) { face(m, p.x, p.z, dt * 5); m.wave = Math.max(0, (m.wave || 0) - dt); const a = m.wave > 0 ? -2 + 0.9 * Math.sin(clock * 18) : 0.15 * Math.sin(clock * 3); turn(part(m, 'armL'), 'x', a); turn(part(m, 'armR'), 'x', m.wave > 0 ? -a * 0.6 : -a); m.position.y = m.base + (m.wave > 0 ? 0.25 * Math.abs(Math.sin(clock * 12)) : 0); }
    // หนังตะลุงโผล่หลังทุ่ง
    if (pupT > 0) { pupT -= dt; const k = clamp(Math.min(pupT, pupLen - pupT) / 0.7, 0, 1); pup.position.y = -16 + 16 * (1 - (1 - k) ** 3); turn(part(pup, 'armL'), 'z', 0.5 * Math.sin(clock * 7)); turn(part(pup, 'armR'), 'z', 0.4 * Math.sin(clock * 6 + 1)); turn(part(pup, 'jaw'), 'z', -0.16 * Math.abs(Math.sin(clock * 11))); pup.rotation.z = 0.06 * Math.sin(clock * 4); if (pupT <= 0) pup.visible = false; }
    // ของตก
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.t += dt; const k = Math.min(1, d.t / d.dur); d.obj.position.lerpVectors(d.from, d.to, k); if (d.from.y < 8) d.obj.position.y += Math.sin(k * Math.PI) * 5; else d.obj.position.y = d.from.y * (1 - k * k); d.obj.position.y += 0.1; d.obj.rotation.x += dt * d.spin; d.obj.rotation.z += dt * d.spin * 0.6; d.mk.disc.scale.setScalar(Math.max(0.05, k));
      if (k >= 1) { drops.splice(i, 1); free(d.mk); root.remove(d.obj); burst(d.to.x, d.to.z); if (on && dist(p, d.to.x, d.to.z) < d.r) d.onHit(); else sound('thud'); }
    }
    // ร้านน้ำชา
    teaCd = Math.max(0, teaCd - dt); glass.visible = teaCd <= 0; glass.rotation.y += dt * 2; glass.position.y = gy(tx, tz) + 4.0 + 0.15 * Math.sin(clock * 3);
    if (on && teaCd <= 0 && teaNear(p)) { teaCd = TEA.cooldown; talk('ร้านน้ำชา:', 'ชาชักร้อนๆ แรงมาเต็ม!', 2.4); api.boost?.(TEA.boost); sound('pickup'); }
    // ไอเทม
    for (let i = items.length - 1; i >= 0; i--) {
      const g = items[i]; g.beam.material.opacity = 0.22 + 0.1 * Math.sin(clock * 5);
      if (g.kind === 'hen') { const d = dist(p, g.position.x, g.position.z); if (d < 5.5 && on) { const a = Math.atan2(g.position.x - p.x, g.position.z - p.z) + 0.7 * Math.sin(clock * 2 + i * 2), s = 2.7 * dt; g.position.x = clamp(g.position.x + Math.sin(a) * s, -W + 1, W - 1); g.position.z = clamp(g.position.z + Math.cos(a) * s, -D + 1, D - 1); g.rotation.y = a; g.children[0].position.y = 0.2 * Math.abs(Math.sin(clock * 16)); if (Math.random() < dt * 0.8) sound('chicken'); } else g.children[0].position.y = 0; g.position.y = gy(g.position.x, g.position.z) + 0.15; }
      else { g.rotation.y += dt * 2; g.position.y = gy(g.position.x, g.position.z) + 0.75 + 0.15 * Math.sin(clock * 3 + i); }
      if (on && cur?.pick && dist(p, g.position.x, g.position.z) < cur.pick) { items.splice(i, 1); root.remove(g); g.beam.material.dispose(); cur.n++; sound(g.kind === 'hen' ? 'chicken' : 'pickup'); burst(g.position.x, g.position.z); if (cur.n < cur.need) talk('', g.kind === 'hen' ? pick(['จับได้แล้ว!', 'หมับ!', 'กระต๊าก!']) : pick(['ได้สะตอแล้ว!', 'เหม็นหรอย!']), 1.2); }
    }
    // ภารกิจ
    const total = myCut(), cut = Math.max(0, total - lastCut); lastCut = total;
    if (!on) { return; }
    if (closeT > 0 && (closeT -= dt) <= 0) mis.classList.remove('on');
    if (!cur) { if ((gap -= dt) <= 0 && closeT <= 0 && api.left() > 700) begin(); return; }
    cur.t += dt; cur.tick?.(cur, dt, cut);
    if (!cur) return;
    const left = Math.max(0, cur.time - cur.t); q('.c').textContent = cur.survive ? `พลาดได้ ${Math.max(0, cur.hp ?? 2)}` : cur.kind === 'nora' ? `${Math.max(0, Math.ceil(cur.need - cur.n))} วิในวง` : `${Math.min(cur.need, Math.floor(cur.n))} / ${cur.need}`; q('.s').textContent = Math.ceil(left) + ' วิ'; q('.bar i').style.width = clamp(cur.n / cur.need, 0, 1) * 100 + '%';
    if (cur.n >= cur.need) finish(true); else if (left <= 0) finish(false);
  }
  let noraT = 0, pupLen = 4;
  const teaNear = p => p.z < -D + 2.4 && Math.abs(p.x - tx) < TEA.range;
  function puppetShow(text, sec = 4, side = 'help') {
    const p = pxz(), f = fwd();
    // โผล่ทางที่ผู้เล่นกำลังมอง นอกรั้ว
    const R = Math.hypot(W, D) + 5; pup.position.x = clamp(p.x + f.x * R * 2, -W - 12, W + 12); pup.position.z = clamp(p.z + f.z * R * 2, -D - 14, D + 14);
    if (Math.abs(pup.position.x) < W + 11 && Math.abs(pup.position.z) < D + 13) pup.position.z = (f.z < 0 ? -1 : 1) * (D + 14);
    pup.rotation.y = Math.atan2(p.x - pup.position.x, p.z - pup.position.z); pup.visible = true; pupLen = pupT = sec; talk('อ้ายหนูนุ้ย:', text, sec - 0.4);
  }
  // ให้ game.js เรียกเมื่อมีของขวัญ (ตัวเอฟเฟกต์หลักอยู่ใน game.js, ตรงนี้เป็นมุกเสริม)
  function onGift(name, count, nick) {
    aura.onGift(name, count);
    const who = String(nick || 'คนดู').slice(0, 16);
    if (name === 'Hand Heart') noraT = 14;
    else if (name === 'Confetti') puppetShow(`${who} เรียกฝนมาแล้ว เปียกแหล่ๆ!`, 4.5, 'block');
    else if (name === 'Galaxy') { noraT = 18; puppetShow(`${who} ส่งรถไถมาแล้ว หลบๆ ต่ะ!`, 5); }
    else if (name === 'Fireworks') { puppetShow(`วัวชนของ ${who} หลุดแล้ว เผ่นเร็ว!`, 5, 'block'); monkeyThrow(3); }
    else if (name === 'Lion') { noraT = 30; puppetShow(`${who} ใจใหญ่แรง! วัวทองมาแล้ว`, 7); gran.jump = 3; }
    else if (name === 'Sam the Whale') puppetShow(`${who} แกล้งหนักแรง! หญ้าท่วมหัวแล้ว`, 7, 'block');
    else if (name === 'Spinning Soccer') monkeyThrow(1);
  }
  function clear() {   // จบด่าน/เริ่มด่านใหม่: เก็บของทุกอย่าง ไม่ให้รางวัล ไม่ลงโทษ
    const m = cur; cur = null; m?.end?.(m); clearItems(); aura.clear();
    for (const d of drops) { free(d.mk); root.remove(d.obj); } drops.length = 0;
    mis.classList.remove('on'); say.classList.remove('on'); sayT = closeT = noraT = pupT = 0; pup.visible = false; gap = 10; teaCd = 4; lastCut = myCut();
  }
  const list = () => {   // จุดบนแผนที่
    const a = items.map(g => ({ x: g.position.x, z: g.position.z, color: g.kind === 'hen' ? '#ffd23e' : '#c8ff5a' }));
    if (cur?.spot) a.push({ x: cur.spot[0], z: cur.spot[1], color: '#ffd23e' });
    for (const d of drops) a.push({ x: d.to.x, z: d.to.z, color: '#ff3b2a' });
    if (teaCd <= 0) a.push({ x: tx, z: -D + 0.6, color: '#ff9f43' });
    return a;
  };
  const me = { update, clear, list, onGift, begin, finish, puppetShow, monkeyThrow, aura, get mission() { return cur; } };
  window.southGame = me; return me;
}

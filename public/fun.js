// ระบบชวนคนดูมีส่วนร่วม: ชื่อบนหัว, วัว/งูประจำตัว, หญ้าทอง, โอ่งสมบัติ, โหมดหรอย, ยศ, แชมป์วันนี้
export const FUN = {
  cow: { cooldown: 5, quota: 40, life: 40, max: 10 },       // พิมพ์ "วัว" = วัวมีชื่อเราลงมากินหญ้า
  snake: { cooldown: 5 },                                  // พิมพ์ "งู" = ปล่อยงูมีชื่อเรา
  gold: { count: 10, cut: 60, fever: .12 }, jars: 2,
  fever: { need: 1500, sec: 10 },
};
const RANKS = [[0, 'มือใหม่'], [5000, 'เด็กเลี้ยงวัว'], [20000, 'คนสวน'], [60000, 'มือตัดประจำบ้าน'], [150000, 'เซียนหญ้า'], [400000, 'ตำนานแดนใต้']];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export async function initFun(api) {
  const { THREE, scene, pl, Snd, HX, HZ, OBST, CONFIG } = api, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fmt = n => Math.round(n).toLocaleString('en-US'), $ = id => document.getElementById(id), now = () => performance.now() / 1000;
  const root = new THREE.Group(); scene.add(root);
  await Promise.all(['jar', 'petai'].map(n => api.loadModel(n).catch(() => {}))); await document.fonts?.load('700 60px Mitr', 'กข').catch(() => {});

  // ---------- ป้ายชื่อลอยบนหัว ----------
  const tagCache = new Map();
  function tag(obj, text, y, { color = '#ffffff', size = 1 } = {}) {
    text = String(text || '').slice(0, 18); if (!text) return; const key = text + color; let m = tagCache.get(key);
    if (!m) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d'); let fs = 68; x.font = `700 ${fs}px Mitr, Thonburi, sans-serif`; const w = x.measureText(text).width; if (w > 480) { fs = Math.floor(fs * 480 / w); x.font = `700 ${fs}px Mitr, Thonburi, sans-serif`; }
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#16240D'; x.strokeText(text, 256, 60); x.fillStyle = color; x.fillText(text, 256, 60);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }); tagCache.set(key, m); if (tagCache.size > 70) { const [k, o] = tagCache.entries().next().value; tagCache.delete(k); o.map.dispose(); o.dispose(); }
    } else { tagCache.delete(key); tagCache.set(key, m); }
    const s = new THREE.Sprite(m); const k = size / (obj.scale.x || 1); s.scale.set(3.4 * k, .744 * k, 1); s.position.y = y; s.renderOrder = 4; obj.add(s); return s;
  }

  // ---------- วัวประจำตัวคนดู ----------
  const cows = []; const cd = new Map(); const cool = (who, k, s) => { const key = who.user + k, t = now(); if (t - (cd.get(key) ?? -1e9) < s) return false; cd.set(key, t); if (cd.size > 3000) for (const [a, b] of cd) if (t - b > 120) cd.delete(a); return true; };
  function joinCow(who) {
    if (!cool(who, 'cow', FUN.cow.cooldown)) return false; if (cows.length >= FUN.cow.max) { const o = cows.shift(); if (o.q > 0) api.removeGrass(o.q, o.g.position); api.confetti2(o.g.position); root.remove(o.g); }   // เต็มแล้วตัวเก่าสุดกลับคอก คนใหม่ได้เห็นวัวตัวเองเสมอ
    const c = api.makeCow(pick(['tan', 'white', 'brown'])), a = pl.yaw + rnd(-.45, .45), r = rnd(7, 11); c.g.scale.setScalar(.8); c.g.position.set(clamp(pl.x - Math.sin(a) * r, -HX + 2, HX - 2), 0, clamp(pl.z - Math.cos(a) * r, -HZ + 2, HZ - 2)); c.q = FUN.cow.quota; c.t = 0; c.re = 0; tag(c.g, who.nickname, 2.8, { color: '#FFF3B0', size: 1.05 }); api.confetti2(c.g.position); root.add(c.g); cows.push(c); Snd.moo(.14, rnd(1, 1.3)); reactText(who, 'วัวลงทุ่ง', 'help', 1); return true;
  }
  function updateCows(dt) {
    for (let k = cows.length - 1; k >= 0; k--) {
      const c = cows[k], p = c.g.position; c.t += dt; c.re -= dt; const i = c.q > 0 ? api.nearestTuft(p.x, p.z, 3) : -1; let tx, tz;
      if (i >= 0) { tx = api.cx(i); tz = api.cz(i); } else { if (c.re <= 0 || !c.go) { c.re = 2; c.go = c.q > 0 ? api.densest(p.x, p.z, null, 10) : { x: p.x + rnd(-6, 6), z: p.z + rnd(-6, 6) }; } tx = c.go?.x ?? p.x; tz = c.go?.z ?? p.z; }
      const a = Math.atan2(tx - p.x, tz - p.z), d = Math.atan2(Math.sin(a - c.g.rotation.y), Math.cos(a - c.g.rotation.y)); c.g.rotation.y += clamp(d, -3 * dt, 3 * dt); c.eat = i >= 0 ? 1 : 0; c.spd = c.eat ? .9 : 1.6; p.x = clamp(p.x + Math.sin(c.g.rotation.y) * c.spd * dt, -HX, HX); p.z = clamp(p.z + Math.cos(c.g.rotation.y) * c.spd * dt, -HZ, HZ);
      for (const [ox, oz, r] of OBST) { const dx = p.x - ox, dz = p.z - oz, q = Math.hypot(dx, dz); if (q < r + .8 && q > 0) { p.x = ox + dx / q * (r + .8); p.z = oz + dz / q * (r + .8); } }
      if (c.q > 0 && Math.random() < dt * 3) c.q -= api.cutAt(p.x + Math.sin(c.g.rotation.y), p.z + Math.cos(c.g.rotation.y), .55, { full: true, parts: .1, max: c.q });
      api.animCow(c, dt); if (c.t > FUN.cow.life) { if (c.q > 0) api.removeGrass(c.q, p); api.confetti2(p); root.remove(c.g); cows.splice(k, 1); }
    }
  }

  // ---------- หญ้าทอง + โอ่งสมบัติ ----------
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd23e, emissive: 0xc98a00, emissiveIntensity: .9, roughness: .4, side: THREE.DoubleSide }), golds = [], jars = []; let goldT = 1, jarT = 12;
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,160,.95)'); g.addColorStop(.4, 'rgba(255,205,60,.35)'); g.addColorStop(1, 'rgba(255,190,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const spot = min => { for (let i = 0; i < 50; i++) { const x = rnd(-HX + 3, HX - 3), z = rnd(-HZ + 3, HZ - 3); if (Math.hypot(x - pl.x, z - pl.z) > min && api.levelAt(x, z) && !OBST.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + 2)) return [x, z]; } return null; };
  function addGold() { const p = spot(6); if (!p) return; const g = api.MODELS.sprout.clone(true); g.traverse(o => { if (o.isMesh) { o.material = goldMat; o.castShadow = false; } }); g.position.set(p[0], 0, p[1]); g.scale.setScalar(1.9); const s = new THREE.Sprite(glowMat); s.scale.setScalar(1.3); s.position.y = .55; g.add(s); root.add(g); golds.push(g); }
  function addJar() { const p = spot(8); if (!p || !api.MODELS.jar) return; const g = api.MODELS.jar.clone(true); g.position.set(p[0], 0, p[1]); g.scale.setScalar(1.15); root.add(g); jars.push(g); }
  let goldRun = 0, goldAt = 0;
  function updateLoot(dt) {
    const want = FUN.gold.count; if ((goldT -= dt) < 0) { goldT = golds.length < want / 2 ? .4 : 8; if (golds.length < want && api.left() > 800) addGold(); } if ((jarT -= dt) < 0) { jarT = 30; if (jars.length < FUN.jars && api.left() > 800) addJar(); }
    const b = api.bladeW, t = now();
    for (let k = golds.length - 1; k >= 0; k--) { const g = golds[k]; g.rotation.y += dt * 1.2; g.children[g.children.length - 1].material.opacity = .85; if (Math.hypot(g.position.x - b.x, g.position.z - b.z) > 1.35 || !api.cutting()) continue; root.remove(g); golds.splice(k, 1); goldRun = t - goldAt < 12 ? Math.min(8, goldRun + 1) : 0; goldAt = t; api.removeGrass(FUN.gold.cut, g.position); addFever(FUN.gold.fever); api.ring(g.position.x, g.position.z, 0xffd23e, 4, 9); for (let i = 0; i < 16; i++) api.spawnP(g.position.x, .5, g.position.z, rnd(-3, 3), rnd(2, 5), rnd(-3, 3), .9, .22, pick(['#ffd23e', '#fff3b0'])); [0, 4, 7].forEach((n, i) => Snd.tone(660 * 2 ** ((goldRun + n) / 12), .22, { type: 'triangle', v: .16, at: i * .06 })); }
    for (let k = jars.length - 1; k >= 0; k--) { const g = jars[k]; g.rotation.y += dt * .4; if (Math.hypot(g.position.x - b.x, g.position.z - b.z) > 1.4 || !api.cutting()) continue; root.remove(g); jars.splice(k, 1); openJar(g.position); }
  }
  function openJar(p) {
    Snd.noise(.3, { f: 3000, to: 500, v: .5 }); Snd.tone(1300, .12, { v: .14 }); for (let i = 0; i < 22; i++) api.spawnP(p.x, .6, p.z, rnd(-4, 4), rnd(2, 6), rnd(-4, 4), 1, .26, pick(['#8d4a2b', '#b5653a', '#ffd23e']));
    const r = Math.random(); if (r < .28) { api.boost(8); Snd.good(); } else if (r < .5) { addFever(1); } else if (r < .72) { api.removeGrass(600, p); api.ring(p.x, p.z, 0x9dff5a, 8, 12); Snd.good(); } else if (r < .86) { api.helpCows(1); Snd.moo(.3); } else { api.addSnake('', p.x, p.z); Snd.bad(); }
  }

  // ---------- ตอบกลับคนส่ง: ชื่อ + ผลลอยขึ้นในฉากข้างหน้าเรา (มากสุด 5 ป้าย, คนเดิมรวมป้ายเดียว) ----------
  const LANES = [[0, 0], [-1.95, 0], [1.95, 0], [-.98, .78], [.98, .78]], labels = Array.from({ length: 5 }, (_, i) => { const c = document.createElement('canvas'); c.width = 512; c.height = 176; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.renderOrder = 6; s.visible = false; scene.add(s); return { s, c, t, i, life: 0, key: '', prio: 0 }; });
  function drawLabel(l) { const x = l.c.getContext('2d'); x.clearRect(0, 0, 512, 176); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#16240D'; const put = (t, y, fs, col) => { x.font = `700 ${fs}px Mitr, Thonburi, sans-serif`; const w = x.measureText(t).width; if (w > 484) x.font = `700 ${Math.floor(fs * 484 / w)}px Mitr, Thonburi, sans-serif`; x.lineWidth = 15; x.strokeText(t, 256, y); x.fillStyle = col; x.fillText(t, 256, y); }; put(l.name, 48, 58, '#ffffff'); put(l.text, 124, 76, l.side === 'help' ? '#A6F25C' : '#FF7A66'); l.t.needsUpdate = true; }
  function reactText(who, val, side, prio) {
    const num = typeof val === 'number', key = who.user + side + (num ? '' : val); let l = labels.find(q => q.life > 0 && q.key === key);
    if (l) { if (num) { l.sum += val; l.text = (l.sum > 0 ? '+' : '-') + fmt(Math.abs(l.sum)); drawLabel(l); } else { l.n++; l.text = val + ' x' + l.n; drawLabel(l); } l.life = Math.max(l.life, 1.5); l.pop = 1; return; }
    l = labels.find(q => q.life <= 0) || (prio > 0 ? labels.filter(q => q.prio < prio).sort((a, b) => a.life - b.life)[0] : null); if (!l) return;   // ป้ายเต็ม: คอมเมนต์ข้ามไปก่อน ของขวัญแทรกได้
    l.key = key; l.prio = prio; l.side = side; l.name = String(who.nickname || who.user).slice(0, 18); l.sum = num ? val : 0; l.n = 1; l.text = num ? (val > 0 ? '+' : '-') + fmt(Math.abs(val)) : val; l.life = prio > 1 ? 3 : prio ? 2.2 : 1.7; l.max = l.life; l.size = prio > 1 ? 2.3 : prio ? 1.95 : 1.7; l.pop = 1; l.y = .55 + LANES[l.i][1]; l.f = 5.6; drawLabel(l);
  }
  const FXT = { sickle: g => -g.n, grow: g => g.n, herb: () => 'น้ำสมุนไพร', cows: () => 'วัว 3 ตัว', tractor: () => 'รถไถ', gold: () => 'วัวทองยักษ์', stall: () => 'เครื่องดับ', rain: () => 'ฝนตก', bull: () => 'วัวบ้า', flood: () => 'หญ้าท่วมทุ่ง' };
  function react(who, g, count) { const v = FXT[g.fx](g); reactText(who, typeof v === 'number' ? v * count : v, g.side, g.coins >= 100 ? 2 : 1); }
  function updateLabels(dt) {   // ลอยอยู่หน้ากล้องเป็นช่องๆ ไม่ซ้อนกัน
    const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw); for (const l of labels) { if (l.life <= 0) { l.s.visible = false; continue; } l.life -= dt; l.pop = Math.max(0, l.pop - dt * 4); l.y += dt * .28; const q = LANES[l.i][0], k = Math.min(1, (l.max - l.life) * 6 + .2) * (1 + l.pop * .18), z = l.size * k; l.s.visible = true; l.s.position.set(pl.x - s * l.f + c * q, l.y + .55, pl.z - c * l.f - s * q); l.s.scale.set(z, z * .344, 1); l.s.material.opacity = Math.min(1, Math.max(0, l.life) * 2.5); }
  }

  // ---------- โหมดหรอย ----------
  let fever = 0, feverT = 0, feverLook = 0;
  function addFever(v, quiet) { if (feverT > 0) return; fever = Math.min(1, fever + v); if (fever >= 1) { fever = 0; feverT = FUN.fever.sec; if (!quiet) { Snd.say('fever'); [523, 659, 784, 1047].forEach((f, i) => Snd.tone(f, .3, { type: 'triangle', v: .17, at: i * .07 })); } api.ring(pl.x, pl.z, 0xffd23e, 12, 16); } }
  function cut(n) { if (!n) return; addFever(n / FUN.fever.need); const was = life; life += n; const a = rankOf(was), b = rankOf(life); if (b > a) { api.bigText('ยศใหม่! ' + RANKS[b][1], 'ตัดรวม ' + fmt(life) + ' ต้น'); Snd.fanfare(); } }
  // ---------- ยศ ----------
  let life = load('gc-life', 0) | 0, lifeSaved = life, saveT = 5; const rankOf = n => { let r = 0; RANKS.forEach(([v], i) => { if (n >= v) r = i; }); return r; };

  // ---------- แชมป์วันนี้ ----------
  const today = () => new Date().toLocaleDateString('sv'); let day = load('gc-day', null); if (day?.d !== today()) day = { d: today(), u: {} }; let dayDirty = false;
  function credit(who, side, n) { if (day.d !== today()) day = { d: today(), u: {} }; const u = day.u[who.user] ||= { n: '', help: 0, block: 0 }; u.n = who.nickname || u.n; u[side] += n; dayDirty = true; const ks = Object.keys(day.u); if (ks.length > 600) for (const k of ks.sort((a, b) => day.u[a].help + day.u[a].block - day.u[b].help - day.u[b].block).slice(0, 200)) delete day.u[k]; }
  const champ = side => { let b = null; for (const k in day.u) if (day.u[k][side] > (b?.[side] || 0)) b = day.u[k]; return b; };

  // ---------- HUD ----------
  const css = document.createElement('style'); css.textContent = `
  #fv { height: 1.5rem; margin-top: .5rem; border: .35rem solid #fff; border-radius: 1rem; background: rgba(22,36,13,.72); overflow: hidden; } #fv i { display: block; height: 100%; width: 100%; background: #FFC93C; transform-origin: left; transform: scaleX(0); will-change: transform; } #fv.on i { background: #FF6BD0; }
#win .day { font-size: 3.6rem; color: #FFD98A; margin-top: .4rem; }`; document.head.append(css);
  const fv = document.createElement('div'); fv.id = 'fv'; fv.innerHTML = '<i></i>'; $('top').append(fv);
  const HINTS = ['พิมพ์ <b class="h">ตัด = -20</b> &nbsp; พิมพ์ <b class="b">โต = +20</b>', 'พิมพ์ <b class="h">วัว</b> = วัวชื่อคุณลงทุ่ง', 'พิมพ์ <b class="b">งู</b> = ปล่อยงูชื่อคุณ'], hint = $('chat'); let hi = 0, hintT = 6, hudT = 0;
  const set = (el, k, v, fn) => { if (el['_' + k] !== v) { el['_' + k] = v; fn(v); } };
  function hud(dt) {
    if ((hudT -= dt) > 0) return; hudT = .1; set(fv, 'p', (feverT > 0 ? feverT / FUN.fever.sec : fever).toFixed(2), v => { fv.firstChild.style.transform = `scaleX(${v})`; }); set(fv, 'c', feverT > 0 ? 'on' : '', v => { fv.className = v; });
  }
  let half = false;
  return {
    tag, cut, credit, react, reactText,
    get fever() { return feverT > 0 ? 1 : 0; },
    chat(who, t) { t = String(t).trim(); if (/ตัด|โต/.test(t)) return false; if (/วัว/.test(t)) { joinCow(who); return true; } if (/งู/.test(t)) { if (cool(who, 'snake', FUN.snake.cooldown)) { api.addSnake(who.nickname); } return true; } return false; },
    winText(add) { const h = champ('help'), b = champ('block'); if (h || b) add('day', `แชมป์วันนี้  ช่วย: ${h ? h.n : 'ยังว่าง'}   แกล้ง: ${b ? b.n : 'ยังว่าง'}`); },
    list() { return [...golds.map(g => ({ x: g.position.x, z: g.position.z, color: '#ffd23e' })), ...jars.map(g => ({ x: g.position.x, z: g.position.z, color: '#c0683a' })), ...cows.map(c => ({ x: c.g.position.x, z: c.g.position.z, color: '#fff3b0' }))]; },
    start() { half = false; },
    clear() { for (const a of [cows]) { for (const c of a) root.remove(c.g); a.length = 0; } for (const a of [golds, jars]) { for (const g of a) root.remove(g); a.length = 0; } fever = feverT = 0; for (const l of labels) { l.life = 0; l.s.visible = false; } goldT = 1; jarT = 12; },
    update(dt) {
      feverT = Math.max(0, feverT - dt); if (feverT <= 0 && !api.cutting()) fever = Math.max(0, fever - dt * .012); updateCows(dt); updateLoot(dt); updateLabels(dt); hud(dt);
      if (!half && api.left() < api.initial() / 2 && api.left() > 0) { half = true; Snd.moo(.3); Snd.moo(.25, 1.2); Snd.good(); }
      if ((hintT -= dt) < 0) { hintT = 6; hi = (hi + 1) % HINTS.length; hint.innerHTML = HINTS[hi]; }
    },
    always(dt) { if ((saveT -= dt) < 0) { saveT = 5; if (life !== lifeSaved) { lifeSaved = life; store('gc-life', life); } if (dayDirty) { dayDirty = false; store('gc-day', day); } } },
    warm() { const g = new THREE.Group(); for (const n of ['jar']) if (api.MODELS[n]) g.add(api.MODELS[n].clone(true)); const s = api.MODELS.sprout.clone(true); s.traverse(o => { if (o.isMesh) o.material = goldMat; }); g.add(s, new THREE.Sprite(glowMat)); return g; },
    addFever, joinCow, get state() { return { fever, feverT, cows: cows.length, golds: golds.length, jars: jars.length, life, day: Object.keys(day.u).length }; },
  };
}

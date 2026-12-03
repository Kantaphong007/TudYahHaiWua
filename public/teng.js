// บอสปีศาจไอ้เท่ง: โผล่คืนละครั้ง, ทุกแผลที่ตีทำหญ้าขาดด้วย, หลบเฉียดแล้วสวนแรง, ตีโต้ลูกพร้าว, ปิดฉากกดรัวส่งลอยฟ้า, เดินหนีได้ไม่เสียอะไร
export const TENG = {
  time: 150, hp: 3200, hearts: 5,
  dps: 46, openMul: 2, counterMul: 2.5, parry: 90,   // แรงใบมีดต่อวิ, คูณตอนเปิดช่อง, คูณตอนสวนหลังหลบเฉียด, ตีลูกพร้าวกลับ
  grassPer: 210, grassCut: 260,                        // ทุกๆ ดาเมจเท่านี้ หญ้ารอบๆ ขาดเท่านี้
  reward: 2500, mash: 150, fail: 800, leave: 20,      // ปิดฉากลดหญ้า + ต่อครั้งที่กดรัว, แพ้เพิ่มหญ้า, เดินห่างเกินกี่เมตรแล้วมันเลิก
};
const LINES = { come: 3, idle: 5, hit: 3, tired: 2, rage: 1, win: 2, perfect: 2, parry: 1, end: 1, laugh: 2, fly: 1 };   // ไฟล์เสียงพูด voice/teng/<ชื่อ><เลข>.m4a
export async function initTeng(api) {
  const { THREE, scene, pl, Snd, HX, HZ, OBST } = api, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = id => document.getElementById(id), ease = t => t * t * (3 - 2 * t);
  const root = new THREE.Group(); scene.add(root); await Promise.all([api.loadModel('teng'), api.loadModel('cocodrink').catch(() => {})]);
  // เสียงต่อสู้: จังหวะใหญ่ (big) เล่นเสมอ เสียงเล็กเว้นช่วง ไม่ซ้อนกัน
  let bigAt = -1e9, smallAt = -1e9; function fx(n, v, o = {}, big = false) { const t = performance.now(); if (big) { if (t - bigAt < 110) return; bigAt = t; } else { if (t - bigAt < 160 || t - smallAt < 90) return; smallAt = t; } Snd.hit(n, v, { ...o, soft: true }); }
  let b = null, lastNight = -1, slowUntil = 0, stop = 0;

  // ---------- สัญญาณเตือนบนพื้น ----------
  const warnMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  const coneGeo = new THREE.RingGeometry(.4, 4.8, 28, 1, Math.PI / 2 - .95, 1.9).rotateX(-Math.PI / 2).rotateY(Math.PI), discGeo = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), laneGeo = new THREE.PlaneGeometry(2.6, 15).rotateX(-Math.PI / 2).translate(0, 0, 7.5), waveGeo = new THREE.RingGeometry(.9, 1, 72).rotateX(-Math.PI / 2);
  const mk = (geo, c, o) => { const m = new THREE.Mesh(geo, warnMat(c, o)); m.position.y = .12; m.renderOrder = 3; m.visible = false; root.add(m); return m; };
  const cone = mk(coneGeo, 0xff2a1a, .3), lane = mk(laneGeo, 0xff2a1a, .3), wave = mk(waveGeo, 0xffb13b, .9), land = mk(discGeo, 0xff2a1a, .3);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const auraMat = new THREE.SpriteMaterial({ map: glowTex, color: 0x8a2be2, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), starMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffe14a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

  // ---------- ตัวบอส ----------
  function spawn() {
    const a = pl.yaw; let x = clamp(pl.x - Math.sin(a) * 11, -HX + 5, HX - 5), z = clamp(pl.z - Math.cos(a) * 11, -HZ + 5, HZ - 5); if (Math.hypot(x - pl.x, z - pl.z) < 6) { x = pl.x * .3; z = pl.z * .3; }
    const { g, parts } = api.inst('teng'), mats = []; g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive.setHex(0xffffff); o.material.emissiveIntensity = 0; mats.push(o.material); o.frustumCulled = false; } });
    const aura = new THREE.Sprite(auraMat); aura.scale.setScalar(7); aura.position.y = 1.7; aura.renderOrder = -1; g.add(aura); const stars = [0, 1, 2].map(() => { const s = new THREE.Sprite(starMat); s.scale.setScalar(.5); s.visible = false; g.add(s); return s; });
    root.add(g); b = { g, parts, mats, aura, stars, x, z, y: -4, a: Math.atan2(pl.x - x, pl.z - z), hp: TENG.hp, max: TENG.hp, t: TENG.time, st: 'rise', s: 0, hearts: TENG.hearts, inv: 0, flash: 0, n: 0, rage: false, walk: 0, gacc: 0, counter: 0, far: 0, talkT: 6, mash: 0, acc: 0, accT: 0, dead: 0, last: '' };
    g.scale.setScalar(.96); fx('reveal', .8, {}, true); Snd.say('teng'); pl.shake = .6; api.ring(x, z, 0x8a2be2, 14, 10); lo = 0; talk('come', 3);
  }
  const go = (st, d = 0) => { b.st = st; b.s = 0; b.d = d; b.did = false; cone.visible = lane.visible = land.visible = false; };
  const speed = () => (b.rage ? 1.3 : 1), open = () => b.st === 'tired' || b.st === 'dizzy' || b.st === 'finish';
  const toPl = () => { const dx = pl.x - b.x, dz = pl.z - b.z; return { dx, dz, d: Math.hypot(dx, dz) || 1, a: Math.atan2(dx, dz) }; };
  const turn = (to, k, dt) => { const df = Math.atan2(Math.sin(to - b.a), Math.cos(to - b.a)); b.a += clamp(df, -k * dt, k * dt); };
  function choose() {
    const { d } = toPl(); if (b.n >= (b.rage ? 3 : 2)) { b.n = 0; talk('tired'); return go('tired', 2.6); } b.n++;
    const opt = d > 6.5 ? ['throw', 'throw', 'charge', 'stomp'] : d > 4.2 ? ['stomp', 'throw', 'charge', 'slash'] : ['slash', 'slash', 'stomp']; let k = pick(opt); if (k === b.last && Math.random() < .6) k = pick(opt); b.last = k;
    if (k === 'slash') { go('slash', .8 / speed()); fx('toss', .4, { rate: .7 }); } else if (k === 'stomp') { go('stomp', .85 / speed()); fx('toss', .4, { rate: .6 }); b.jx = b.x; b.jz = b.z; const t = toPl(), f = Math.max(0, t.d - 3.6); b.tx = clamp(b.x + t.dx / t.d * Math.min(f, 6), -HX + 3, HX - 3); b.tz = clamp(b.z + t.dz / t.d * Math.min(f, 6), -HZ + 3, HZ - 3); } else if (k === 'throw') { go('throw', 9); b.left = b.rage ? 5 : 3; b.next = .45; } else { go('aim', .85 / speed()); fx('step', .6, { rate: .8 }); }
  }
  // ---------- ผู้เล่นโดน / บอสโดน ----------
  function hurtPlayer(dx, dz, pow, fall = false) {
    if (!b || b.dead || b.inv > 0 || pl.dash > 0 || pl.fall > 0) { if (b && !b.dead && pl.dash > 0 && b.inv <= 0) perfect(); return false; }
    const l = Math.hypot(dx, dz) || 1; pl.kx = dx / l * pow; pl.kz = dz / l * pow; pl.stun = Math.max(pl.stun, .4); pl.shake = .9; b.inv = 1.3; b.hearts--; fx('oof', .85, {}, true); const v = $('vig'); v.style.transition = 'none'; v.style.opacity = .8; void v.offsetWidth; v.style.transition = 'opacity .8s'; v.style.opacity = 0; if (b.hearts <= 0) end(false); else if (Math.random() < .35) talk('laugh', .5); return true;
  }
  // หลบเฉียด: ภาพช้าแวบหนึ่ง แล้วช่วงสั้นๆ ใบมีดแรงขึ้น
  function perfect() { if (b.dodged) return; b.dodged = 1; b.counter = 2.2; slowUntil = performance.now() + 380; fx('perfect', .7, {}, true); api.ring(pl.x, pl.z, 0x7fe3ff, 7, 16); talk('perfect'); }
  // พูด (เสียง): สำคัญ = แทรกได้ ไม่งั้นรอให้พูดจบก่อน
  let talkEnd = 0, lastLine = ''; const FORCE = ['come', 'rage', 'end', 'win', 'fly', 'perfect', 'parry'];
  function talk(k, delay = 0) { if (!b && k !== 'fly') return; if (delay) return setTimeout(() => b && talk(k), delay * 1000); const now = performance.now(); if (now < talkEnd && !['end', 'win', 'fly', 'rage'].includes(k)) return; let i = Math.floor(Math.random() * LINES[k]); if (LINES[k] > 1 && k + i === lastLine) i = (i + 1) % LINES[k]; lastLine = k + i; if (b) b.talkT = rnd(9, 13); Snd.demon(k + i, FORCE.includes(k)).then(len => { if (len) talkEnd = performance.now() + len * 1000; }); }
  const speaking = () => performance.now() < talkEnd;
  function damage(n, x, z, big) {
    if (!b || b.dead || b.st === 'rise' || b.st === 'roar') return; if (b.st === 'finish') return; const k = b.counter > 0 ? TENG.counterMul : open() ? TENG.openMul : 1; n *= k; b.gacc += n; while (b.gacc >= TENG.grassPer) { b.gacc -= TENG.grassPer; const c = { x: b.x + rnd(-3, 3), z: b.z + rnd(-3, 3) }; api.removeGrass(TENG.grassCut, c); api.ring(b.x, b.z, 0x9dff5a, 9, 18); if (Math.random() < .22) talk('hit'); } b.hp -= n; b.flash = Math.min(1, b.flash + (big ? 1 : .22)); b.acc += n; b.accX = x; b.accZ = z; b.accBig = open() || b.counter > 0 || big;
    if (big) { number(n, x, z, true); b.acc = 0; hitStop(.07); }
    if (!b.rage && b.hp < b.max * .5 && b.hp > 0 && !b.dead) { b.rage = true; go('roar', 1.4); fx('roarfx', .8, {}, true); talk('rage', .5); pl.shake = .8; auraMat.color.setHex(0xff2a1a); api.ring(b.x, b.z, 0xff2a1a, 12, 18); const t = toPl(); if (t.d < 7) { pl.kx = t.dx / t.d * 9; pl.kz = t.dz / t.d * 9; } } else if (b.hp <= 0) finish();
  }
  // ปิดฉาก: กด Space/คลิกรัวๆ แล้วส่งลอยฟ้า
  function finish() { b.hp = 0; go('finish', 2.4); b.mash = 0; while (shots.length) drop(shots.length - 1); wave.visible = false; talk('end'); fx('crit', .7, { rate: .8 }, true); slowUntil = performance.now() + 250; }
  function mash() { if (!b || b.st !== 'finish') return; b.mash++; b.flash = 1; hitStop(.03); fx('mash', .6, { rate: Math.min(1.35, .9 + b.mash * .02) }); number(b.mash, b.x, b.z, true); pl.shake = Math.max(pl.shake, .12); for (let i = 0; i < 6; i++) api.spawnP(b.x + rnd(-.6, .6), rnd(1, 2.6), b.z + rnd(-.6, .6), rnd(-4, 4), rnd(2, 5), rnd(-4, 4), .6, .2, pick(['#ffd23e', '#ffffff', '#ff8ad0'])); }
  const hitStop = s => { stop = performance.now() + s * 1000; };
  // ตัวเลขดาเมจลอย (ใช้ซ้ำ)
  const nums = []; const numPool = Array.from({ length: 10 }, () => { const c = document.createElement('canvas'); c.width = 192; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.renderOrder = 9; s.visible = false; root.add(s); return { s, c, t, life: 0 }; }); let np = 0;
  function number(n, x, z, big) { const p = numPool[np = (np + 1) % 10], X = p.c.getContext('2d'); X.clearRect(0, 0, 192, 96); X.font = `700 ${big ? 78 : 60}px Mitr, sans-serif`; X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = 14; X.strokeStyle = '#1a0d05'; const t = String(Math.round(n)); X.strokeText(t, 96, 52); X.fillStyle = big ? '#FFC93C' : '#ffffff'; X.fillText(t, 96, 52); p.t.needsUpdate = true; p.s.position.set(x + rnd(-.5, .5), 2.3 + rnd(0, .6), z + rnd(-.3, .3)); p.s.scale.set(big ? 1.9 : 1.3, big ? .95 : .65, 1); p.life = .8; p.s.visible = true; }
  function end(win, gone) {
    if (b.dead) return; b.win = win; b.dead = win ? 2.6 : 1.6; b.max0 = b.dead; go('dead'); while (shots.length) drop(shots.length - 1); wave.visible = false; if (gone) { talk('laugh'); return; }
    if (win) { slowUntil = performance.now() + 700; fx('launch', .85, {}, true); talk('fly', .4); Snd.say('tengwin'); { const m = Math.min(25, b.mash), c = TENG.reward + m * TENG.mash; api.removeGrass(c, b); number(c, b.x, b.z, true); } api.addFever(1, true); b.fx = pl.x - b.x; b.fz = pl.z - b.z; { const l = Math.hypot(b.fx, b.fz) || 1; b.fx /= -l; b.fz /= -l; } pl.shake = .8; for (let i = 0; i < 4; i++) api.ring(b.x, b.z, pick([0xffd23e, 0x8a2be2, 0xff8ad0]), 10 + i * 6, 14); for (let i = 0; i < 90; i++) api.spawnP(b.x + rnd(-1, 1), rnd(.5, 3.4), b.z + rnd(-1, 1), rnd(-7, 7), rnd(3, 9), rnd(-7, 7), rnd(1, 2), rnd(.2, .45), pick(['#8a2be2', '#ffd23e', '#3a2f40', '#ff8ad0'])); }
    else { talk('win'); Snd.say('tenglose'); api.addGrass(TENG.fail, b); api.ring(b.x, b.z, 0xff2a1a, 16, 14); }
  }
  // ---------- ลูกพร้าว ----------
  const shots = [];
  function throwOne() {
    const t = toPl(), T = .95 / (b.rage ? 1.12 : 1), k = .65, x = clamp(pl.x + pl.vx * T * k + rnd(-.7, .7), -HX, HX), z = clamp(pl.z + pl.vz * T * k + rnd(-.7, .7), -HZ, HZ); const o = api.MODELS.cocodrink.clone(true); o.scale.setScalar(2.1); root.add(o); const m = new THREE.Mesh(discGeo, warnMat(0xff2a1a, .32)); m.position.set(x, .12, z); m.scale.setScalar(1.35); m.renderOrder = 3; root.add(m);
    shots.push({ o, m, t: 0, T, x0: b.x + Math.sin(b.a) * .9, z0: b.z + Math.cos(b.a) * .9, y0: 2.6, x, z, back: false }); fx('toss', .6, { rate: rnd(.9, 1.1) });
  }
  const drop = k => { const p = shots[k]; root.remove(p.o); root.remove(p.m); p.m.material.dispose(); shots.splice(k, 1); };
  function updateShots(dt) {
    for (let k = shots.length - 1; k >= 0; k--) {
      const p = shots[k]; if (!p) continue; p.t += dt; const u = Math.min(1, p.t / p.T); if (p.back && b) { p.x = b.x; p.z = b.z; }
      p.o.position.set(p.x0 + (p.x - p.x0) * u, p.back ? .6 + 1.2 * u : p.y0 * (1 - u) + Math.sin(u * Math.PI) * 2.6 + .25, p.z0 + (p.z - p.z0) * u); p.o.rotation.x += dt * 11; p.o.rotation.z += dt * 8; p.m.material.opacity = p.back ? 0 : .18 + .4 * u;
      if (!p.back && u > .5 && api.cutting() && p.o.position.y < 2.4 && Math.hypot(p.o.position.x - api.bladeW.x, p.o.position.z - api.bladeW.z) < 1.75) {   // ตีโต้
        p.back = true; p.x0 = p.o.position.x; p.z0 = p.o.position.z; p.t = 0; p.T = .34; fx('clang', .7, { rate: .92 }, true); hitStop(.06); pl.shake = Math.max(pl.shake, .25); for (let i = 0; i < 14; i++) api.spawnP(p.x0, .7, p.z0, rnd(-4, 4), rnd(2, 5), rnd(-4, 4), .5, .16, pick(['#ffd23e', '#ffffff', '#ffb13b'])); continue;
      }
      if (u >= 1) { if (p.back) { if (b && !b.dead) { damage(TENG.parry / (b.counter > 0 ? TENG.counterMul : open() ? TENG.openMul : 1), b.x, b.z, true); talk('parry'); fx('tok', .85, {}, true); } } else { const w = Snd.place(p.x, p.z); fx('splat', .2 + .4 * w.vol, { pan: w.pan }); for (let i = 0; i < 12; i++) api.spawnP(p.x, .2, p.z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), .7, .2, pick(['#7fbf45', '#f4f1df'])); if (Math.hypot(pl.x - p.x, pl.z - p.z) < 1.35) hurtPlayer(pl.x - p.x0, pl.z - p.z0, 6); } const at = shots.indexOf(p); if (at >= 0) drop(at); }
    }
  }
  let lo = 0;
  // ---------- อัปเดต ----------
  function pose(dt) {
    const p = b.parts, t = performance.now() / 1000, L = (o, k, v, s = 12) => { o.rotation[k] += (v - o.rotation[k]) * (1 - Math.exp(-s * dt)); }; const w = Math.sin(b.walk * 5) * (b.mv ? .55 : 0); L(p.legL, 'x', w); L(p.legR, 'x', -w); let aR = -w * .6, aL = w * .6, aRz = 0, lean = 0, head = Math.sin(t * 2.2) * .05, hz = 0;
    if (b.st === 'slash') { const u = b.s / b.d; aR = u < 1 ? -2.6 * ease(Math.min(1, u * 1.3)) : 1.1; lean = u < 1 ? -.18 : .4; } else if (b.st === 'stomp') { aR = aL = -2.4; lean = -.1; } else if (b.st === 'throw') { aL = b.next < .22 ? -2.7 : .7; } else if (b.st === 'aim') { lean = .35; aR = aL = .9; head = .2; } else if (b.st === 'charge') { lean = .6; aR = aL = -1.2; head = -.3; } else if (open()) { lean = .3; aR = aL = .35; head = .35 + Math.sin(t * 6) * .08; hz = Math.sin(t * 4) * .25; } else if (b.st === 'roar' || b.st === 'rise') { aR = aL = -2.5 + Math.sin(t * 30) * .08; lean = -.25; head = -.35; aRz = .3; } else { aL = -.9 + Math.sin(t * 3) * .12; }   // ชี้นิ้วตามแบบไอ้เท่ง
    L(p.armR, 'x', aR, b.st === 'slash' && b.s > b.d ? 34 : 13); L(p.armL, 'x', aL, 15); L(p.armR, 'z', -aRz); L(p.armL, 'z', aRz); L(p.body, 'x', lean * .35); if (speaking()) head += Math.abs(Math.sin(t * 17)) * -.16; L(p.head, 'x', head, 20); L(p.head, 'z', hz); b.g.rotation.x += (lean * .45 - b.g.rotation.x) * (1 - Math.exp(-9 * dt));
    b.flash = Math.max(0, b.flash - dt * 6); const red = b.rage && !open() ? .1 + .06 * Math.sin(t * 9) : 0; for (const m of b.mats) { if (b.flash > .05) { m.emissive.setHex(0xffffff); m.emissiveIntensity = b.flash * .55; } else { m.emissive.setHex(open() ? 0xffd23e : 0xff2010); m.emissiveIntensity = open() ? .16 + .1 * Math.sin(t * 10) : red; } }
    auraMat.opacity = .28 + Math.sin(t * 4) * .07 + (b.rage ? .15 : 0); b.stars.forEach((s, i) => { s.visible = open(); const a = t * 4 + i * 2.09; s.position.set(Math.cos(a) * .7, 3.6 + Math.sin(t * 6 + i) * .08, Math.sin(a) * .7); });
  }
  function update(dt) {
    if (!b) { const n = api.nightNo(); if (n >= 0 && n !== lastNight && api.left() > 4000 && !api.busy()) { lastNight = n; spawn(); } return; }
    b.s += dt; b.inv = Math.max(0, b.inv - dt); const T = toPl(); b.mv = false;
    if (b.dead) { b.dead -= dt; const u = 1 - b.dead / b.max0; if (b.win) { b.x += b.fx * 22 * dt; b.z += b.fz * 22 * dt; b.g.rotation.x -= dt * 9; b.g.rotation.z += dt * 4; b.g.position.y = 34 * u - 6 * u * u; if (u > .8) b.g.scale.setScalar(Math.max(.01, .96 * (1 - (u - .8) * 5))); if (Math.random() < dt * 40) api.spawnP(b.x, b.g.position.y + 1, b.z, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), 1, .35, pick(['#ffd23e', '#ff8ad0', '#8a2be2'])); } else b.g.position.y = -ease(u) * 4.5; b.g.position.x = b.x; b.g.position.z = b.z; updateShots(dt); if (b.dead <= 0) { root.remove(b.g); b.mats.forEach(m => m.dispose()); auraMat.color.setHex(0x8a2be2); b = null; cone.visible = lane.visible = land.visible = wave.visible = false; } return; }
    if (b.st !== 'finish') { b.t -= dt; if (b.t <= 0) return end(false, true); } b.counter = Math.max(0, b.counter - dt); b.far = T.d > TENG.leave ? b.far + dt : 0; if (b.far > 5) return end(false, true); if ((b.talkT -= dt) < 0 && b.st !== 'finish') talk('idle');
    if (b.st === 'finish') { if (b.s > b.d) return end(true); }
    const sp = speed();
    if (b.st === 'rise') { b.y = -4 * (1 - ease(Math.min(1, b.s / 1.4))); if (Math.random() < dt * 40) api.spawnP(b.x + rnd(-1, 1), .1, b.z + rnd(-1, 1), rnd(-2, 2), rnd(1, 4), rnd(-2, 2), .8, .3, pick(['#8a2be2', '#4b2a10'])); if (b.s > 1.9) go('walk', rnd(.4, .8)); }
    else if (b.st === 'walk') { b.y = 0; turn(T.a, 3.4 * sp, dt); if (T.d > 3.4) { b.mv = true; b.walk += dt * sp; const v = 2.5 * sp; b.x += Math.sin(b.a) * v * dt; b.z += Math.cos(b.a) * v * dt; if ((lo -= dt) < 0) { lo = .42 / sp; { const w = Snd.place(b.x, b.z); fx('step', .2 + .55 * w.vol, { pan: w.pan, rate: rnd(.9, 1.05) }); } } } if (b.s > b.d / sp) choose(); }
    else if (b.st === 'slash') {
      if (b.s < b.d) { turn(T.a, 2.2, dt); cone.visible = true; cone.position.set(b.x, .12, b.z); cone.rotation.y = b.a; cone.material.opacity = .12 + .42 * (b.s / b.d); }
      else if (!b.did) { b.did = true; b.dodged = 0; cone.visible = false; fx('slash', .8, { rate: rnd(.9, 1) }, true); const df = Math.abs(Math.atan2(Math.sin(T.a - b.a), Math.cos(T.a - b.a))); api.cutAt(b.x + Math.sin(b.a) * 2.6, b.z + Math.cos(b.a) * 2.6, 2.2, { full: true, parts: .25 }); if (T.d < 4.9 && df < 1.0) hurtPlayer(T.dx, T.dz, 12); }
      if (b.s > b.d + .7 / sp) go('walk', rnd(.35, .75));
    } else if (b.st === 'stomp') {
      const u = Math.min(1, b.s / b.d); land.visible = u < 1; land.position.set(b.tx, .12, b.tz); land.scale.setScalar(1.8); land.material.opacity = .15 + .4 * u; b.x = b.jx + (b.tx - b.jx) * ease(u); b.z = b.jz + (b.tz - b.jz) * ease(u); b.y = Math.sin(u * Math.PI) * 3.4;
      if (u >= 1 && !b.did) { b.did = true; b.dodged = 0; b.y = 0; wave.visible = true; b.wr = .5; b.wx = b.x; b.wz = b.z; b.whit = false; fx('stomp', .9, {}, true); Snd.slam(.6); pl.shake = Math.max(pl.shake, .7 * Math.max(0, 1 - T.d / 14)); for (let i = 0; i < 30; i++) { const a = rnd(0, 6.28); api.spawnP(b.x + Math.cos(a), .1, b.z + Math.sin(a), Math.cos(a) * 5, rnd(1, 4), Math.sin(a) * 5, .8, .3, pick(['#8d6a45', '#6f9a45'])); } }
      if (b.s > b.d + 1.1 / sp) go('walk', rnd(.35, .75));
    } else if (b.st === 'throw') { turn(T.a, 5, dt); b.next -= dt; if (b.next <= 0 && b.left > 0) { b.left--; b.next = .5 / sp; throwOne(); } if (b.left <= 0 && b.next < -.35) go('walk', rnd(.35, .75)); }
    else if (b.st === 'aim') { if (b.s < b.d * .7) turn(T.a, 4, dt); lane.visible = true; lane.position.set(b.x, .12, b.z); lane.rotation.y = b.a; lane.material.opacity = .1 + .4 * (b.s / b.d); if (b.s > b.d) { go('charge', 1.25); b.dodged = 0; fx('dash', .6, { rate: .7 }); } }
    else if (b.st === 'charge') {
      b.mv = true; b.walk += dt * 3; const v = 12.5 * sp; b.x += Math.sin(b.a) * v * dt; b.z += Math.cos(b.a) * v * dt; if ((lo -= dt) < 0) { lo = .12; fx('step', .5, { rate: rnd(1, 1.15) }); } if (Math.random() < dt * 40) api.spawnP(b.x, .1, b.z, rnd(-1, 1), rnd(1, 2), rnd(-1, 1), .6, .3, '#a07850'); if (T.d < 2.3) hurtPlayer(T.dx, T.dz, 14, true);
      const tree = OBST.some(o => Math.hypot(o[0] - b.x, o[1] - b.z) < o[2] + 1.2), wall = Math.abs(b.x) > HX - 1.5 || Math.abs(b.z) > HZ - 1.5; if (tree || wall || b.s > b.d) { b.x = clamp(b.x, -HX + 2, HX - 2); b.z = clamp(b.z, -HZ + 2, HZ - 2); if (tree || wall) { fx('bash', .85, {}, true); pl.shake = Math.max(pl.shake, .4); } b.n = 0; go('dizzy', tree || wall ? 3.4 : 2.2); talk('hit', .5); }
    } else if (b.st !== 'finish' && open()) { if (!b.did) { b.did = true;  } if (b.s > b.d) go('walk', .4); }
    else if (b.st === 'roar') { if (b.s > b.d) go('walk', .3); }
    // คลื่นกระทืบ
    if (wave.visible) { b.wr += 11.5 * dt; wave.position.set(b.wx, .16, b.wz); wave.scale.setScalar(b.wr); wave.material.opacity = .9 * (1 - b.wr / 11); const d = Math.hypot(pl.x - b.wx, pl.z - b.wz); if (!b.whit && Math.abs(d - b.wr) < .55) { if (pl.dash > 0) { b.whit = true; perfect(); } else if (hurtPlayer(pl.x - b.wx, pl.z - b.wz, 8)) b.whit = true; } if (b.wr > 11) wave.visible = false; }
    b.x = clamp(b.x, -HX + 1.2, HX - 1.2); b.z = clamp(b.z, -HZ + 1.2, HZ - 1.2); const q = toPl(); if (q.d < 2.5 && b.y < 1) { pl.x = b.x + q.dx / q.d * 2.5; pl.z = b.z + q.dz / q.d * 2.5; }
    // ใบมีดโดนบอส
    b.sh = Math.max(0, (b.sh || 0) - dt); b.grind = false; if (b.y < 1.2 && api.cutting() && Math.hypot(api.bladeW.x - b.x, api.bladeW.z - b.z) < 1.75) { b.grind = true; damage(TENG.dps * (api.fever() ? 1.6 : 1) * dt, b.x + Math.sin(q.a) * .8, b.z + Math.cos(q.a) * .8); if (b && b.sh <= 0) { b.sh = .22;  pl.shake = Math.max(pl.shake, .08); for (let i = 0; i < 4; i++) api.spawnP(api.bladeW.x, rnd(.3, 1.2), api.bladeW.z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), .5, .18, pick(open() ? ['#ffd23e', '#fff3b0'] : ['#8a2be2', '#c9a6ff', '#ffb13b'])); } }
    b.accT -= dt; if (b.acc > 6 && b.accT <= 0) { number(b.acc, b.accX, b.accZ, b.accBig); b.acc = 0; b.accT = .28; }
    if (b.rage && Math.random() < dt * 14) api.spawnP(b.x + rnd(-.8, .8), rnd(.3, 3), b.z + rnd(-.8, .8), rnd(-.5, .5), rnd(1, 3), rnd(-.5, .5), .8, .2, pick(['#ff3b1a', '#ffb13b']));
    b.g.position.set(b.x, b.y, b.z); b.g.rotation.order = 'YXZ'; b.g.rotation.y = b.a; pose(dt); updateShots(dt);
  }
  // ---------- HUD ----------
  const css = document.createElement('style'); css.textContent = `#tg { position: absolute; left: 50%; top: 23.4rem; width: 64rem; transform: translateX(-50%); text-align: center; display: none; } #tg.on { display: block; } #tg .n { display: flex; justify-content: space-between; align-items: baseline; font-size: 4.4rem; line-height: 1.15; } #tg .h { color: #FF5A7A; letter-spacing: .3rem; } #tg .h i { font-style: normal; color: #55424a; } #tg .b { position: relative; height: 3.2rem; border: .5rem solid #fff; border-radius: 1rem; background: rgba(22,36,13,.72); overflow: hidden; } #tg .b i { position: absolute; inset: 0; transform-origin: left; background: #fff; transition: transform .5s .15s; } #tg .b b { position: absolute; inset: 0; transform-origin: left; background: #A13BE0; } #tg.rage .b b { background: #E8503A; } #tg.open .b b { background: #FFC93C; } #tg .k { font-size: 3.4rem; line-height: 1.3; }`; document.head.append(css);
  const el = document.createElement('div'); el.id = 'tg'; el.innerHTML = '<div class="n st"><span></span><span class="h"></span></div><div class="b"><i></i><b></b></div><div class="k st"></div>'; $('hud').append(el); const E = { n: el.querySelector('.n span'), h: el.querySelector('.h'), lag: el.querySelector('.b i'), hp: el.querySelector('.b b'), k: el.querySelector('.k') }; let ht = 0; const set = (o, k, v, f) => { if (o['_' + k] !== v) { o['_' + k] = v; f(v); } };
  function hud(dt) { if ((ht -= dt) > 0) return; ht = .06; const on = b && !b.dead; set(el, 'c', on ? 'on' + (open() ? ' open' : b.rage ? ' rage' : '') : '', v => { el.className = v; }); if (!on) return; set(E.n, 't', `ปีศาจไอ้เท่ง ${Math.ceil(b.t)}`, v => { E.n.textContent = v; }); set(E.h, 'h', b.hearts, v => { E.h.textContent = '♥'.repeat(Math.max(0, v)); const i = document.createElement('i'); i.textContent = '♥'.repeat(TENG.hearts - Math.max(0, v)); E.h.append(i); }); set(E.hp, 'p', clamp(b.hp / b.max, 0, 1).toFixed(3), v => { E.hp.style.transform = E.lag.style.transform = `scaleX(${v})`; }); set(E.k, 'k', b.st === 'finish' ? `กด Space รัวๆ ปิดฉาก! ${b.mash}` : b.counter > 0 ? 'หลบสวย! สวนเลย แรง 2.5 เท่า' : open() ? 'เปิดช่องแล้ว ตัดมันเลย!' : b.st === 'throw' ? 'เอาใบมีดตีลูกพร้าวกลับ!' : ['slash', 'stomp', 'aim', 'charge'].includes(b.st) ? 'กด Space พุ่งหลบ!' : '', v => { E.k.textContent = v; }); }
  // บอทหลบเป็นบางครั้ง
  function botDash() { if (!b || b.dead || pl.dash > 0 || b.st === 'finish') return null; const t = toPl(); if (b.st === 'slash' && b.s > b.d - .16 && b.s < b.d && t.d < 5.2) return Math.random() < .7 ? [t.dx / t.d, t.dz / t.d] : null; if (wave.visible && Math.abs(Math.hypot(pl.x - b.wx, pl.z - b.wz) - b.wr) < 1.2 && Math.random() < .5) return [-t.dx / t.d, -t.dz / t.d]; if ((b.st === 'charge' || (b.st === 'aim' && b.s > b.d - .05)) && t.d < 6) return [t.dz / t.d, -t.dx / t.d]; return null; }
  return {
    update(dt) { update(dt); hud(dt); for (const p of numPool) if (p.life > 0) { p.life -= dt; p.s.position.y += dt * 1.5; p.s.material.opacity = Math.min(1, p.life * 3); if (p.life <= 0) p.s.visible = false; } },
    get timeScale() { const t = performance.now(); return t < stop ? .06 : t < slowUntil ? .35 : 1; }, get active() { return !!b && !b.dead; }, get grind() { return b && !b.dead && b.grind ? (open() || b.counter > 0 ? 1 : .8) : 0; },   /* ใบมีดกำลังกินตัวไอ้เท่ง (เสียงตัดต่อเนื่อง) */ target: () => (b && !b.dead ? b : null), get finishing() { return !!b && b.st === 'finish'; }, mash, botDash,
    keepAway: () => (b && b.st !== 'walk' && !open() && b.st !== 'throw' ? 5 : 2.6), list: () => [...(b ? [{ x: b.x, z: b.z, color: '#a13be0', r: 13 }] : [])],
    clear() { if (b) { root.remove(b.g); b = null; } for (let k = shots.length - 1; k >= 0; k--) drop(k); cone.visible = lane.visible = land.visible = wave.visible = false; auraMat.color.setHex(0x8a2be2); el.className = ''; el._c = ''; for (const p of numPool) { p.life = 0; p.s.visible = false; } },
    warm() { const g = new THREE.Group(); g.add(api.MODELS.teng.clone(true), new THREE.Sprite(auraMat), new THREE.Mesh(discGeo, warnMat(0xff0000, .2))); return g; },
    spawn, damage, hurtPlayer, force: s => { if (b) { b.n = 0; if (s === 'throw') { go('throw', 9); b.left = 3; b.next = .3; } else if (s === 'charge') go('aim', .8); else if (s === 'stomp') { go('stomp', .8); b.jx = b.tx = b.x; b.jz = b.tz = b.z; } else go(s, s === 'slash' ? .7 : 2.5); } }, get state() { return b && { st: b.st, hp: Math.round(b.hp), hearts: b.hearts, t: b.t, rage: b.rage, x: b.x, z: b.z, dead: b.dead, shots: shots.length }; },
  };
}

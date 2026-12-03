// ชุดเสียงต่อสู้: สังเคราะห์เป็นชั้นๆ (หัวกระแทก + เนื้อ + ทุ้ม + เศษ) แล้วเรนเดอร์ผ่านเสียงก้องกลางแจ้ง + ขยายซ้ายขวา + คอมเพรส
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), N = () => Math.random() * 2 - 1, X = (t, k) => (t < 0 ? 0 : Math.exp(-t / k)), SR = 48000;
function svf(Q) { let lo = 0, bd = 0; return (x, fc) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, SR / 7) / SR); lo += f * bd; const hi = x - lo - bd / Q; bd += f * hi; return { lo, bd, hi }; }; }
const env = (t, p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[p.length - 1][1]; };
const raw = (dur, gen) => { const n = Math.floor(dur * SR), d = new Float32Array(n), f = gen(); for (let i = 0; i < n; i++) d[i] = f(i / SR); return d; };
// ----- ชิ้นส่วน -----
const sub = (f0, f1, kf, k, a = 1) => { let p = 0; return t => { if (t < 0) return 0; p += TAU * (f1 + (f0 - f1) * X(t, kf)) / SR; return Math.sin(p) * X(t, k) * a; }; };
const crack = (f, k, a = 1, Q = 1.4) => { const s = svf(Q); return t => (t < 0 ? 0 : s(N() * X(t, k), f).bd * a * 2); };
const body = (f0, f1, k, a = 1) => { const s = svf(.9); return t => (t < 0 ? 0 : s(N(), f1 + (f0 - f1) * X(t, k * .6)).lo * X(t, k) * a * 1.4); };
const grains = (n, t0, t1, f0, f1, k, a, Q = 4) => { const g = Array.from({ length: n }, () => ({ t: t0 + (t1 - t0) * Math.random() ** 1.7, f: R(f0, f1), k: R(k * .5, k * 1.5), a: a * R(.4, 1), s: svf(Q) })); return t => { let x = 0; for (const q of g) if (t >= q.t && t < q.t + q.k * 9) x += q.s(N() * X(t - q.t, q.k), q.f).bd * q.a * 2; return x; }; };
const metal = (base, parts, k, a) => { const m = parts.map((r, i) => ({ f: base * r * R(.99, 1.01), p: R(0, 6), k: k / (1 + i * .42), a: a / (1 + i * .28) })); return t => { if (t < 0) return 0; let x = 0; for (const q of m) x += Math.sin(TAU * q.f * t + q.p) * X(t, q.k) * q.a; return x; }; };
const air = (dur, f0, f1, Q, a, sh = 2) => { const s = svf(Q), l = svf(.8); return t => { if (t < 0 || t > dur) return 0; const u = t / dur, e = Math.sin(Math.PI * u) ** sh, n = N(); return (s(n, f0 + (f1 - f0) * Math.sin(Math.PI * Math.min(1, u * 1.15))).bd * 1.6 + l(n, 260).lo * .5) * e * a; }; };
const mix = (drive, ...fs) => t => { let x = 0; for (const f of fs) x += f(t); return Math.tanh(x * drive); };
const at = (d, f) => t => f(t - d);
// ----- เสียง: [ความยาว, จำนวนแบบ, สัดส่วนก้อง, สร้าง] -----
const DEF = {
  shred: [.2, 8, .1, () => { const am = R(95, 140), f = R(1400, 2600), s = svf(1.8); return mix(1.5, t => s(N(), f).bd * (.5 + .5 * Math.sign(Math.sin(TAU * am * t))) * X(t, .055) * 2.2, crack(R(3500, 5200), .006, 1.1), sub(190, 62, .02, .06, 1.1), body(900, 220, .05, .9), grains(5, .01, .09, 500, 1900, .008, .6)); }],
  crit: [.75, 4, .2, () => mix(1.25, crack(4200, .01, 1.6), sub(210, 44, .03, .22, 1.7), body(1800, 160, .1, 1.3), at(.012, metal(R(1500, 1750), [1, 1.5, 2.2, 3.1, 4.6], .3, .2)), grains(12, .03, .35, 600, 3200, .012, .5), at(.02, air(.3, 3000, 900, 1, .5, 1)))],
  punch: [.6, 4, .16, () => mix(1.5, crack(2600, .007, 1.7), crack(950, .02, 1), sub(175, 46, .028, .13, 1.8), body(1300, 170, .07, 1.5), grains(6, .02, .16, 300, 1400, .012, .5))],
  mash: [.34, 5, .1, () => mix(1.5, crack(3100, .006, 1.5), sub(230, 85, .016, .07, 1.5), body(1600, 260, .04, 1.2), crack(1200, .012, .9))],
  slash: [.95, 3, .22, () => mix(1.2, air(.24, 500, 4200, 1.3, 1.2), at(.07, air(.26, 900, 5600, 1.8, 1.1)), at(.13, metal(R(1900, 2200), [1, 1.41, 2.03, 2.87], .34, .13)), at(.16, sub(150, 48, .03, .16, 1.5)), at(.16, body(1500, 150, .12, 1.2)), at(.17, grains(16, 0, .5, 400, 2600, .014, .45)))],
  windup: [.85, 1, .2, () => { const s = svf(3.2); let p = 0; return t => { const u = t / .85; p += TAU * (58 + 210 * u * u) / SR; return Math.tanh((Math.sin(p) * .6 + Math.sin(p * 1.5 + Math.sin(p * .25)) * .3 + s(N(), 260 + 2400 * u * u).bd * .9) * u * u * (.7 + .3 * Math.sin(TAU * (8 + 20 * u) * t)) * 1.6) * (u > .96 ? (1 - u) / .04 : 1); }; }],
  stomp: [2.4, 2, .34, () => mix(1.3, crack(1800, .02, 1.6), sub(120, 26, .06, .55, 2.1), sub(70, 34, .03, .3, 1.2), body(1500, 70, .34, 1.8), grains(34, .04, 1.2, 250, 2200, .022, .55, 3), at(.03, t => (t < 0 ? 0 : N() * X(t, .5) * .16 * (.6 + .4 * Math.sin(TAU * 23 * t)))))],
  fall: [.8, 1, .2, () => { let p = 0; return t => { const u = t / .8; p += TAU * (1500 - 1050 * u * u) / SR; return (Math.sin(p) * .5 + Math.sin(p * 2) * .12) * Math.min(1, t * 12) * (1 - u * .4) + 0; }; }],
  step: [.5, 4, .18, () => mix(1.4, sub(105, 38, .025, .14, 1.6), body(700, 110, .08, 1.2), grains(5, .01, .12, 300, 1100, .012, .4))],
  toss: [.42, 3, .12, () => mix(1.1, air(.3, 400, 2600, 1.2, 1.2), at(.03, sub(140, 80, .02, .06, .6)))],
  spin: [1.05, 1, .1, () => { const s = svf(1.6); return t => { const u = t / 1.05, w = .5 + .5 * Math.sin(TAU * (9 + 6 * u) * t); return s(N(), 700 + 900 * w).bd * w * w * Math.sin(Math.PI * u) ** .6 * 1.5; }; }],
  splat: [.8, 4, .22, () => mix(1.35, at(0, metal(R(330, 390), [1, 1.72, 2.6], .05, .9)), crack(1700, .012, 1.4), sub(170, 62, .02, .1, 1.3), body(1100, 200, .09, 1.1), grains(18, .02, .42, 500, 2600, .012, .6, 5))],
  clang: [1.5, 3, .3, () => mix(1.15, crack(6200, .006, 2), crack(2400, .012, 1.2), metal(R(760, 840), [1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.6], .55, .42), sub(200, 70, .02, .12, 1.3), at(.02, air(.32, 4200, 700, 1, .7, 1)))],
  tok: [.7, 3, .2, () => mix(1.3, metal(R(430, 470), [1, 1.6, 2.4, 3.7], .06, 1.3), crack(2100, .008, 1.4), sub(240, 110, .015, .08, 1.2), at(.09, metal(R(900, 980), [1, 2.01], .16, .22)))],
  dash: [.5, 3, .12, () => mix(1.1, air(.34, 3600, 500, .9, 1.4, 1.2), at(.01, sub(150, 60, .03, .08, .9)), grains(6, .04, .25, 900, 2400, .01, .25, 2))],
  perfect: [1.5, 1, .4, () => { const s = svf(2.2); let p = 0; return t => { p += TAU * (90 + 520 * X(t, .25)) / SR; const suck = t < .22 ? s(N(), 400 + 5200 * t / .22).bd * (t / .22) ** 2 * 1.3 : 0, hb = [.3, .62].reduce((a, h) => a + (t > h ? Math.sin(TAU * (52 * t)) * X(t - h, .09) * 1.1 : 0), 0); const ch = t > .2 ? [1318, 1975, 2637].reduce((a, f, i) => a + Math.sin(TAU * f * t) * X(t - .2 - i * .05, .45) * (t > .2 + i * .05 ? .16 : 0), 0) : 0; return Math.tanh((suck + Math.sin(p) * X(t - .05, .3) * (t > .05 ? .55 : 0) + hb + ch) * 1.2); }; }],
  oof: [.8, 3, .14, () => mix(1.45, crack(1900, .01, 1.5), sub(150, 40, .035, .18, 1.9), body(1000, 120, .12, 1.4), at(.05, t => (t < 0 ? 0 : Math.sin(TAU * 3100 * t) * X(t, .28) * .05)))],
  roarfx: [1.9, 1, .4, () => mix(1.2, sub(60, 32, .3, .8, 1.6), t => N() * env(t, [[0, 0], [.12, .5], [1, .25], [1.9, 0]]) * .5 * (.5 + .5 * Math.sin(TAU * 31 * t)), grains(30, .1, 1.5, 200, 1500, .03, .4, 2))],
  bash: [1.6, 2, .32, () => mix(1.35, crack(1500, .025, 1.6), sub(140, 34, .05, .34, 2), body(1700, 110, .2, 1.6), metal(R(150, 175), [1, 1.58, 2.27, 3.4], .2, .5), grains(26, .03, .9, 400, 3000, .018, .6, 3))],
  launch: [2.2, 1, .34, () => { let p = 0; const b = mix(1.35, crack(2400, .012, 1.8), sub(170, 30, .06, .4, 2.1), body(1800, 120, .16, 1.6)); return t => { p += TAU * (330 + 2600 * Math.min(1, t / 1.5) ** 1.5 + 26 * Math.sin(TAU * 9 * t)) / SR; return b(t) + (t > .08 ? (Math.sin(p) + .25 * Math.sin(2 * p)) * .34 * env(t, [[.08, 0], [.2, 1], [1.3, .7], [1.75, 0]]) : 0); }; }],
  ting: [1.8, 1, .5, () => mix(1, metal(2960, [1, 1.5, 2.01, 3.02], .7, .5), at(.09, metal(3951, [1, 2], .6, .4)))],
  reveal: [2.6, 1, .42, () => mix(1.2, sub(48, 34, .4, 1.3, 1.6), at(.02, body(900, 60, .5, 1.3)), metal(92, [1, 1.51, 2.02, 2.7, 3.3], 1.2, .35), grains(22, .2, 1.8, 120, 900, .04, .4, 2), t => N() * env(t, [[0, 0], [.6, .2], [2.6, 0]]) * .5)],
  heart: [.6, 1, .05, () => mix(1.3, sub(80, 42, .03, .09, 1.6), at(.2, sub(74, 40, .03, .08, 1.1)))],
  // ปี่หนังตะลุงฉลองชัย
  victory: [3.4, 1, .36, () => { const seq = [[0, 587, .16], [.16, 659, .16], [.32, 784, .3], [.64, 880, .16], [.8, 784, .16], [.96, 988, .5], [1.5, 880, .14], [1.64, 988, .14], [1.78, 1175, 1.3]], F = [svf(5), svf(6), svf(5)], l = svf(.7); let p = 0, f = 587; return t => { const q = seq.filter(s => s[0] <= t).pop(), u = t - q[0]; f += (q[1] - f) * .004; p = (p + f * (1 + .012 * Math.sin(TAU * 6.2 * t) * Math.min(1, u * 5)) / SR) % 1; const s = (p < .28 ? 1 : -.4) + .3 * (1 - 2 * p), e = u < q[2] ? Math.min(1, u * 50) * Math.min(1, (q[2] - u) * 25 + .25) : 0; return Math.tanh((F[0](s, 1150).bd + F[1](s, 2300).bd * .8 + F[2](s, 3400).bd * .4 + l(s, 600).lo * .2) * e * 1.1) * .9; }; }],
  // เสียงโห่เฮ
  cheer: [2.6, 1, .4, () => { const V = Array.from({ length: 9 }, () => ({ f: R(150, 340), d: R(0, .18), p: 0, F: [svf(6), svf(7)], a: R(.5, 1), v: R(4, 7) })), s = svf(.9); return t => { let x = 0; for (const v of V) { const u = t - v.d; if (u < 0) continue; v.p = (v.p + v.f * (1 + .18 * Math.min(1, u * 3) + .02 * Math.sin(TAU * v.v * t)) / SR) % 1; const w = (1 - 2 * v.p) + N() * .25; x += (v.F[0](w, 520).bd + v.F[1](w, 1750).bd * .7) * v.a; } return Math.tanh((x * .28 + s(N(), 1800).bd * .25) * env(t, [[0, 0], [.2, 1], [1.4, .8], [2.6, 0]]) * 1.4); }; }],
};
async function render(d, wet, ir, width) {
  const C = new OfflineAudioContext(2, d.length + Math.floor(SR * (wet > .2 ? .9 : .35)), SR), b = C.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); const s = C.createBufferSource(); s.buffer = b; const cmp = C.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.ratio.value = 3.5; cmp.attack.value = .004; cmp.release.value = .09; s.connect(cmp).connect(C.destination);
  const cv = C.createConvolver(); cv.buffer = ir; const w = C.createGain(); w.gain.value = wet; s.connect(cv).connect(w).connect(C.destination);
  if (width) { const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; s.connect(hp); for (const [dl, pan] of [[.007, -1], [.011, 1]]) { const D = C.createDelay(.05), p = C.createStereoPanner(), g = C.createGain(); D.delayTime.value = dl; p.pan.value = pan; g.gain.value = .32; hp.connect(D).connect(p).connect(g).connect(C.destination); } }
  s.start(); const o = await C.startRendering(); let m = 1e-6; for (let c = 0; c < 2; c++) for (const x of o.getChannelData(c)) m = Math.max(m, Math.abs(x)); for (let c = 0; c < 2; c++) { const q = o.getChannelData(c), f = Math.floor(SR * .04); for (let i = 0; i < q.length; i++) q[i] *= .97 / m * (i > q.length - f ? (q.length - i) / f : 1); } return o;
}
// ก้องกลางทุ่ง: สะท้อนสั้นๆ + เขาหินปูนสะท้อนกลับแผ่วๆ
export function outdoorIR(C, len = .85) { const sr = C.sampleRate, n = Math.floor(len * sr), b = C.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr; lp += (N() - lp) * (.55 - .4 * Math.min(1, t / len)); d[i] = lp * X(t, .16) * .5; } for (const [t, a] of [[.011, .5], [.019, -.35], [.031, .3], [.047, -.22], [.19, .26], [.33, -.16], [.52, .1]]) { const k = Math.floor((t + (c ? .0017 : 0)) * sr); for (let j = 0; j < 90 && k + j < n; j++) d[k + j] += a * X(j, 22) * (j % 2 ? .7 : 1); } } return b; }
export async function buildFx() {
  const ir = outdoorIR(new OfflineAudioContext(2, 1, SR)), out = {};
  for (const [k, [dur, n, wet, gen]] of Object.entries(DEF)) { out[k] = []; for (let i = 0; i < n; i++) out[k].push(await render(raw(dur, gen), wet, ir, true)); await new Promise(r => setTimeout(r)); }
  return out;
}

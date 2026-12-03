// เสียงที่สังเคราะห์ล่วงหน้าเป็น buffer (ไม่ใช้ไฟล์เสียงใคร): ฝีเท้า, งู, วัว, กระแทก
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), N = () => Math.random() * 2 - 1, L = (a, b, t) => a + (b - a) * t;
// ตัวกรอง state-variable แบบปรับความถี่ระหว่างเสียงได้
function svf(sr, Q) { let lo = 0, bd = 0; return (x, fc) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, sr / 7) / sr); lo += f * bd; const hi = x - lo - bd / Q; bd += f * hi; return { lo, bd, hi }; }; }
const env = (t, pts) => { for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) return L(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
function make(C, dur, peak, gen) {
  const sr = C.sampleRate, n = Math.floor(dur * sr), b = C.createBuffer(1, n, sr), d = b.getChannelData(0), fn = gen(sr); let m = 1e-6;
  for (let i = 0; i < n; i++) { d[i] = fn(i / sr); m = Math.max(m, Math.abs(d[i])); }
  const fade = Math.min(n, sr * .012); for (let i = 0; i < n; i++) d[i] *= peak / m * (i > n - fade ? (n - i) / fade : 1); return b;
}
const hoof = C => make(C, .2, .9, sr => { const s = svf(sr, .9), g = svf(sr, 2); let ph = 0; const f = R(92, 120); return t => { ph += TAU * (38 + f * Math.exp(-t / .022)) / sr; return Math.tanh((Math.sin(ph) * Math.exp(-t / .055) * 1.2 + s(N(), 620).lo * Math.exp(-t / .03) * .7 + g(N(), 1900).bd * Math.exp(-Math.abs(t - .035) / .018) * .14) * 1.4); }; });
const snort = C => make(C, .62, .9, sr => { const a = svf(sr, 1.3), b = svf(sr, 2.2), c = svf(sr, .8); return t => { const e = env(t, [[0, 0], [.03, 1], [.2, .55], [.27, .05], [.31, .85], [.5, .35], [.62, 0]]), fl = .62 + .38 * Math.sin(TAU * (34 + 10 * Math.sin(t * 9)) * t), n = N(); return Math.tanh((a(n, 620 + 500 * e).bd * 1.1 + b(n, 2300).bd * .55 + c(n, 190).lo * 1.2) * e * fl * 1.6); }; });
// เสียงร้อง: เส้นเสียง + ฟอร์แมนต์ในปาก (หุบ → อ้า → หุบ) ใส่ความแหบ/คำรามได้
function voice(C, { dur, f0, open, growl, breath, drive }) {
  return make(C, dur, .9, sr => {
    const F = [svf(sr, 5), svf(sr, 6), svf(sr, 7)], lp = svf(sr, .7), nb = svf(sr, 1.2); let p1 = 0, p2 = 0, gp = 0, jit = 0;
    return t => {
      const u = t / dur, o = env(u, open); jit = jit * .995 + N() * .005; const f = env(u, f0) * (1 + jit * .5 + .012 * Math.sin(TAU * 5.2 * t)); p1 = (p1 + f / sr) % 1; p2 = (p2 + f * .5012 / sr) % 1; gp += TAU * (27 + 6 * jit * 10) / sr;
      let s = (1 - 2 * p1) * .75 + (1 - 2 * p2) * .5 * growl + N() * breath * o; s *= 1 - growl * .5 * (.5 + .5 * Math.sin(gp));
      const y = F[0](s, L(230, 560, o)).bd * 1.1 + F[1](s, L(620, 1050, o)).bd * .62 * (.25 + .75 * o) + F[2](s, L(1900, 2500, o)).bd * .26 * o + lp(s, 190).lo * .5 + nb(N(), 1500).bd * breath * .35 * o;
      return Math.tanh(y * drive) * env(u, [[0, 0], [.1, .75], [.3, 1], [.72, .85], [1, 0]]);
    };
  });
}
const impact = C => make(C, 1.25, .98, sr => {
  const lo = svf(sr, .8), cr = svf(sr, 1.6), deb = Array.from({ length: 22 }, () => ({ t: R(.09, .6), f: R(700, 3200), k: R(.004, .014), a: R(.08, .3), s: svf(sr, 3) })), met = [1, 1.51, 2.34, 3.17, 4.4].map(k => ({ f: 438 * k * R(.98, 1.02), p: R(0, 6), k: R(.08, .26) })); let ph = 0, sp = 0;
  return t => {
    ph += TAU * (34 + 110 * Math.exp(-t / .05)) / sr; sp += TAU * (64 + 60 * Math.exp(-t / .02)) / sr;
    let x = Math.sin(ph) * Math.exp(-t / .26) * 1.5 + Math.sin(sp) * Math.exp(-t / .07) * .8 + lo(N(), 1300 * Math.exp(-t / .12) + 160).lo * Math.exp(-t / .09) * 1.5 + cr(N(), 2100).bd * Math.exp(-t / .014) * 1.5;
    if (t > .012) for (const m of met) x += Math.sin(TAU * m.f * t + m.p) * Math.exp(-(t - .012) / m.k) * .1;
    for (const d of deb) if (t >= d.t) x += d.s(N() * Math.exp(-(t - d.t) / d.k), d.f).bd * d.a; return Math.tanh(x * 1.35);
  };
});
const hiss = C => make(C, 1.1, .8, sr => { const a = svf(sr, .9), b = svf(sr, 1.6); return t => { const e = env(t, [[0, 0], [.05, 1], [.35, .6], [.8, .75], [1.1, 0]]), n = N(); return (a(n, 4600).hi * .5 + b(n, 2900).bd) * e * (.8 + .2 * Math.sin(TAU * 17 * t)); }; });
const bite = C => make(C, .4, .95, sr => { const a = svf(sr, 1.4), b = svf(sr, 1); let ph = 0; return t => { ph += TAU * (60 + 160 * Math.exp(-t / .02)) / sr; return Math.tanh((a(N(), 2600).bd * Math.exp(-t / .01) * 2 + (t > .045 ? a(N(), 1500).bd * Math.exp(-(t - .045) / .012) * 1.4 : 0) + Math.sin(ph) * Math.exp(-t / .05) + b(N(), 500).lo * Math.exp(-t / .09) * .5) * 1.4); }; });
// ---------- ชุดต่อสู้ปีศาจไอ้เท่ง ----------
const whoosh = C => make(C, .38, .8, sr => { const s = svf(sr, 1.5); return t => { const u = t / .38; return s(N(), 400 + 1600 * Math.sin(Math.PI * u)).bd * Math.sin(Math.PI * u) ** 2; }; });
const slash = C => make(C, .62, .95, sr => { const a = svf(sr, 1.8), m = [1870, 2940, 4150].map(f => ({ f: f * R(.97, 1.03), k: R(.1, .2) })), l = svf(sr, .8); return t => { const e = env(t, [[0, 0], [.05, .5], [.11, 1], [.2, .4], [.36, 0], [.62, 0]]); let x = a(N(), 700 + 3600 * Math.min(1, t * 6)).bd * e * 1.6 + l(N(), 380).lo * e * .9; if (t > .09) for (const q of m) x += Math.sin(TAU * q.f * t) * Math.exp(-(t - .09) / q.k) * .12; return Math.tanh(x * 1.3); }; });
const windup = C => make(C, .75, .7, sr => { const a = svf(sr, 3); let ph = 0; return t => { const u = t / .75; ph += TAU * (70 + 190 * u * u) / sr; return (Math.sin(ph) * .5 + Math.sin(ph * 1.5) * .25 + a(N(), 300 + 1800 * u).bd * .8) * u * u * (.75 + .25 * Math.sin(TAU * (9 + 16 * u) * t)); }; });
const clang = C => make(C, .95, .95, sr => { const base = R(820, 900), m = [1, 1.47, 2.09, 2.76, 3.48, 5.1].map((k, i) => ({ f: base * k, p: R(0, 6), k: .34 / (1 + i * .45), a: 1 / (1 + i * .35) })), c = svf(sr, 1.2); return t => { let x = c(N(), 5200).bd * Math.exp(-t / .008) * 2.2; for (const q of m) x += Math.sin(TAU * q.f * t + q.p) * Math.exp(-t / q.k) * q.a * .5; return Math.tanh(x * 1.1); }; });
const shred = C => make(C, .13, .9, sr => { const a = svf(sr, 2.2), b2 = svf(sr, 1); const f = R(1500, 2500), am = R(90, 130); let ph = 0; return t => { ph += TAU * (150 * Math.exp(-t / .03) + 60) / sr; return Math.tanh((a(N(), f).bd * (.6 + .4 * Math.sign(Math.sin(TAU * am * t))) * 1.8 + Math.sin(ph) * .6 + b2(N(), 420).lo * .8) * Math.exp(-t / .05) * 1.6); }; });
const punch = C => make(C, .42, .97, sr => { const a = svf(sr, 1), b2 = svf(sr, 1.6); let ph = 0; return t => { ph += TAU * (42 + 150 * Math.exp(-t / .025)) / sr; return Math.tanh((Math.sin(ph) * Math.exp(-t / .1) * 1.6 + a(N(), 1100 * Math.exp(-t / .05) + 150).lo * Math.exp(-t / .05) * 1.5 + b2(N(), 2400).bd * Math.exp(-t / .009) * 1.6) * 1.5); }; });
const splat = C => make(C, .36, .9, sr => { const a = svf(sr, 1.4), g = Array.from({ length: 9 }, () => ({ t: R(.01, .2), f: R(500, 1700), k: R(.006, .016), s: svf(sr, 4) })); let ph = 0; return t => { ph += TAU * (70 + 130 * Math.exp(-t / .03)) / sr; let x = Math.sin(ph) * Math.exp(-t / .07) + a(N(), 900 * Math.exp(-t / .1) + 200).bd * Math.exp(-t / .08) * 1.3; for (const q of g) if (t > q.t) x += q.s(N() * Math.exp(-(t - q.t) / q.k), q.f).bd * .9; return Math.tanh(x * 1.3); }; });
const dash = C => make(C, .34, .8, sr => { const s = svf(sr, 1.1), l = svf(sr, .8); return t => { const u = t / .34; return (s(N(), 3400 * (1 - u) + 500).bd + l(N(), 300).lo * .5) * Math.min(1, u * 14) * (1 - u) ** 1.6; }; });
const dizzy = C => make(C, 1.3, .6, () => t => { const i = Math.floor(t / .13), u = t - i * .13, f = [2093, 2637, 2349, 2793][i % 4]; return (Math.sin(TAU * f * t) + .4 * Math.sin(TAU * f * 2.01 * t)) * Math.exp(-u / .06) * (1 - t / 1.3); });
const drum = (f, k, n, len) => C => make(C, len, .95, sr => { const a = svf(sr, 1.3); let ph = 0; return t => { ph += TAU * f * (1 + .5 * Math.exp(-t / .014)) / sr; return Math.tanh((Math.sin(ph) + .35 * Math.sin(ph * 1.59)) * Math.exp(-t / k) * 1.3 + a(N(), f * 9).bd * Math.exp(-t / .012) * n); }; });
const gong = C => make(C, 2.4, .9, () => { const m = [[98, 1, 1.1], [147, .5, .8], [196.5, .55, .7], [262, .25, .5], [311, .2, .35]]; return t => { let x = 0; for (const [f, a, k] of m) x += Math.sin(TAU * f * t + Math.sin(TAU * 3.1 * t) * .3) * a * Math.exp(-t / k); return x * Math.min(1, t * 160); }; });
const ching = C => make(C, .7, .7, () => { const m = [[3480, 1, .22], [5260, .6, .16], [7120, .35, .1]]; return t => { let x = 0; for (const [f, a, k] of m) x += Math.sin(TAU * f * t) * a * Math.exp(-t / k); return x; }; });
// หัวเราะปีศาจ: พยางค์ "ฮ่า" ต่อกัน เสียงต่ำแหบ
const laugh = C => make(C, 1.75, .95, sr => { const F = [svf(sr, 6), svf(sr, 7), svf(sr, 8)], l = svf(sr, .8); let p1 = 0, p2 = 0; return t => { const T = [0, .25, .48, .7, .92, 1.15], k = T.filter(x => x <= t).length - 1, u = t - T[k], L2 = k === 5 ? .6 : .22; const e = u < L2 ? Math.sin(Math.PI * Math.min(1, u / L2)) ** .7 : 0, f = (112 - k * 7) * (1 - .25 * u / L2) * (1 + .03 * Math.sin(TAU * 31 * t)); p1 = (p1 + f / sr) % 1; p2 = (p2 + f * .5 / sr) % 1; const s = (1 - 2 * p1) * .7 + (1 - 2 * p2) * .6 + N() * (u < .06 ? 1.1 : .18); return Math.tanh((F[0](s, 640).bd * 1.1 + F[1](s, 1120).bd * .7 + F[2](s, 2500).bd * .25 + l(s, 170).lo * .5) * e * 2.2); }; });
export function buildBank(C) {
  const many = (n, f) => Array.from({ length: n }, () => f(C));
  return {
    hoof: many(5, hoof), snort: many(2, snort), impact: many(2, impact), whoosh: many(3, whoosh), slash: many(2, slash), windup: many(1, windup), clang: many(3, clang), shred: many(6, shred), punch: many(2, punch), splat: many(2, splat), dash: many(2, dash), dizzy: many(1, dizzy), laugh: many(2, laugh),
    thapLo: many(2, drum(128, .13, .5, .34)), thapHi: many(2, drum(265, .07, .9, .22)), klong: many(2, drum(72, .2, .35, .5)), gong: many(1, gong), ching: many(2, ching),
    rooster: [voice(C, { dur: 1.7, f0: [[0, 430], [.1, 620], [.16, 470], [.26, 780], [.36, 620], [.5, 980], [.78, 930], [1, 520]], open: [[0, .4], [.1, 1], [.16, .3], [.28, 1], [.36, .5], [.5, 1], [.85, .9], [1, .2]], growl: .12, breath: .1, drive: 2.2 })],
    roar: [0, 1].map(k => voice(C, { dur: 1.7, f0: [[0, 52], [.2, 96 + k * 10], [.6, 88], [1, 40]], open: [[0, .3], [.15, 1], [.75, 1], [1, .25]], growl: 1, breath: .6, drive: 4.6 })),
    grunt: [0, 1].map(k => voice(C, { dur: .38, f0: [[0, 120], [.4, 96], [1, 70]], open: [[0, .4], [.3, .8], [1, .2]], growl: .6, breath: .3, drive: 3 })),
    hurt: [0, 1, 2].map(k => voice(C, { dur: .45 + k * .06, f0: [[0, 150 + k * 15], [.2, 205 + k * 18], [1, 92]], open: [[0, .5], [.2, 1], [1, .3]], growl: .5, breath: .3, drive: 3 })),
    pant: [voice(C, { dur: 1.3, f0: [[0, 70], [.25, 84], [.5, 66], [.75, 82], [1, 60]], open: [[0, .1], [.2, .6], [.45, .1], [.7, .6], [1, .1]], growl: .3, breath: 1.1, drive: 1.6 })],
    death: [voice(C, { dur: 2.2, f0: [[0, 170], [.12, 230], [.5, 120], [1, 34]], open: [[0, .5], [.1, 1], [.6, .9], [1, .15]], growl: .95, breath: .5, drive: 4 })], hiss: many(2, hiss), bite: many(2, bite),
    moo: [.0, .1].map(k => voice(C, { dur: 1.5 + k, f0: [[0, 92], [.22, 124 + k * 60], [.55, 132], [1, 84]], open: [[0, .02], [.18, .1], [.4, .85], [.7, .7], [1, .05]], growl: .12, breath: .08, drive: 1.5 })),
    bellow: [0, 1].map(k => voice(C, { dur: 1.15 + k * .2, f0: [[0, 78], [.18, 138 + k * 14], [.5, 118], [1, 58]], open: [[0, .25], [.16, 1], [.7, .9], [1, .2]], growl: .85, breath: .34, drive: 3.4 })),
  };
}

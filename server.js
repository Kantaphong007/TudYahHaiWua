// เปิดหน้าเกมที่ http://localhost:8080 และส่งเหตุการณ์จากไลฟ์ TikTok เข้าเกมผ่าน WebSocket
// วิธีใช้: node server.js <tiktok_username>   (ไม่ต้องใส่ @)
// ทดสอบ:   node server.js --mock   (สุ่มส่งของขวัญ/คอมเมนต์ปลอมเข้าเกมเอง ไม่ต้องไลฟ์)
// ระบบต่อ TikTok + คอมโบของขวัญ ยกมาจาก football-push
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
// v2 ใช้ตัวเซ็นคำขอรุ่นใหม่ (v1 โดนปฏิเสธ 403 แล้ว) ใช้ API หลักเพราะโหมด legacy พังกับข้อมูลยอดคนดู
const { TikTokLiveConnection, WebcastEvent, ControlEvent } = require('tiktok-live-connector');

// คีย์ต่างๆ (SIGN_API_KEY) ใส่ในไฟล์ .env ข้างไฟล์นี้ได้ รูปแบบ: SIGN_API_KEY=คีย์ (ห้ามแชร์ไฟล์ .env ให้ใคร)
// ไม่มี .env ในโฟลเดอร์นี้ = ใช้คีย์จาก football-push (โฟลเดอร์ข้างๆ)
for (const f of ['.env', '../football-push/.env']) try { process.loadEnvFile(path.join(__dirname, f)); break; } catch {}

const PORT = Number(process.env.PORT) || 47890;
const MOCK = process.argv.includes('--mock');
const USERNAME = (process.argv.slice(2).find(a => !a.startsWith('--')) || '').replace(/^@/, '');
const GIFTS_FILE = path.join(__dirname, 'gifts.json');   // ไอคอนของขวัญจริงที่ดึงจาก TikTok (เก็บไว้ใช้ตอนยังไม่ได้ต่อไลฟ์)
const TYPES = { '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.ogg': 'audio/ogg' };

// ไฟล์ที่เสิร์ฟมีเฉพาะในโฟลเดอร์ public เท่านั้น (.env / log ไม่หลุดออกไป)
const PUBLIC = path.join(__dirname, 'public');
const server = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  const file = path.join(PUBLIC, url === '/' ? 'index.html' : url);
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end(); }
    const head = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let start = 0, end = st.size - 1, code = 200;
    if (m && (m[1] || m[2])) {
      if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); } else start = Math.max(0, st.size - Number(m[2]));
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      code = 206; head['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
    }
    head['Content-Length'] = end - start + 1;
    res.writeHead(code, head);
    if (req.method === 'HEAD' || st.size === 0) return res.end();
    fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
  });
});

const wss = new WebSocketServer({ server });
let lastStatus = 'waiting';
let isLive = false;

function broadcast(msg) {
  const data = JSON.stringify(msg);
  for (const c of wss.clients) if (c.readyState === 1) c.send(data);
}

function setLive(on) {
  isLive = on;
  broadcast({ type: 'live', on, waiting: !!USERNAME });
}

function status(text) {
  lastStatus = text;
  console.log('[tiktok]', text);
  broadcast({ type: 'status', text });
}

wss.on('connection', ws => {
  ws.on('error', () => {});
  ws.send(JSON.stringify({ type: 'status', text: lastStatus }));
  ws.send(JSON.stringify({ type: 'live', on: isLive, waiting: !!USERNAME }));
  try { ws.send(JSON.stringify({ type: 'gifts', icons: JSON.parse(fs.readFileSync(GIFTS_FILE, 'utf8')) })); } catch {}
});

// ดึงรายการของขวัญของห้องไลฟ์: ชื่อ → รูปไอคอน + ราคา แล้วบันทึกลง gifts.json
function loadGiftCatalog(live) {
  (live.fetchAvailableGifts ? live.fetchAvailableGifts() : live.getAvailableGifts())
    .then(res => {
      const list = Array.isArray(res) ? res : res?.gifts || res?.gift_list || res?.giftList || [];
      const icons = {};
      for (const g of list) {
        const pic = g.image || g.icon || {};
        const image = (pic.url_list || pic.urlList || [])[0];
        if (g.name && image) icons[g.name] = { image, coins: g.diamond_count ?? g.diamondCount };
      }
      if (!Object.keys(icons).length) return;
      fs.writeFileSync(GIFTS_FILE, JSON.stringify(icons, null, 1));
      broadcast({ type: 'gifts', icons });
      console.log(`[tiktok] gift icons saved (${Object.keys(icons).length})`);
    })
    .catch(err => console.log('[tiktok] could not load gift list:', err.message || err));
}

server.on('error', err => {
  if (err.code !== 'EADDRINUSE') throw err;
  console.log(`พอร์ต ${PORT} มีโปรแกรมอื่นใช้อยู่ — ปิดตัวเก่าก่อน หรือรันด้วย PORT=47891 node server.js ...`);
  process.exit(1);
});
server.listen(PORT, () => {
  console.log(`เปิดเกมที่ http://localhost:${PORT}   (ให้บอทเล่นเอง: http://localhost:${PORT}/?auto=1)`);
  if (MOCK) startMock();
  else if (USERNAME) connectTikTok();
  else status('ยังไม่ได้ใส่ชื่อ TikTok — ใช้แผงทดสอบในเกมได้ (กด T)');
});

// ส่งของขวัญ/คอมเมนต์ปลอมเข้าเกม ใช้ทดสอบเท่านั้น
function startMock() {
  status('โหมดทดสอบ (--mock)');
  const names = ['น้องแตง', 'พี่บ่าวนคร', 'สาวตรัง', 'ลุงพัทลุง', 'หมูน้อย', 'ยายนุ้ย'];
  const gifts = [['Rose', 1], ['TikTok', 1], ['Rose', 1], ['TikTok', 1], ['Finger Heart', 5], ['Spinning Soccer', 5], ['Hand Heart', 100], ['Confetti', 100], ['Galaxy', 1000], ['Fireworks', 1088]];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  setInterval(() => {
    const nickname = pick(names);
    if (Math.random() < 0.3) return broadcast({ type: 'chat', user: nickname, nickname, comment: pick(['ตัดเลย', 'หญ้าโตๆ', 'สวัสดี', 'วัว', 'งู']) });
    const [giftName, coins] = gifts[Math.min(gifts.length - 1, Math.floor(Math.random() ** 1.8 * gifts.length))];
    const count = coins === 1 ? 1 + Math.floor(Math.random() * 5) : 1;
    broadcast({ type: 'gift', user: nickname, nickname, giftName, count, diamonds: coins * count });
  }, 2500);
}

// หมายเลขห้องไลฟ์ปัจจุบันจากหน้าเว็บ tiktok.com/@ชื่อ/live
// (API ที่ไลบรารีใช้หาห้องจากชื่อบางทีคืนห้องเก่าที่จบไปแล้ว ทำให้ต่อไม่ติดทั้งที่กำลังไลฟ์อยู่)
// เช็กจากหน้าเว็บอย่างเดียว ไม่ใช้โควตาของตัวเซ็นคำขอ (Euler Stream): live = true/false/undefined (อ่านไม่ออก)
async function liveInfo() {
  try {
    const res = await fetch(`https://www.tiktok.com/@${USERNAME}/live`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36' },
    });
    const html = await res.text();
    const roomId = html.match(/"roomId":"(\d+)"/)?.[1];
    const st = html.match(/"liveRoom":\{[^]*?"status":(\d+)/)?.[1];   // 4 = ไม่ได้ไลฟ์
    return { roomId, live: st === undefined ? undefined : st !== '4' };
  } catch {
    return {};
  }
}

const OFFLINE_CHECK = 20;        // ยังไม่ไลฟ์: เช็กหน้าเว็บทุก 20 วิ (ไม่เสียโควตา)
let failStreak = 0;
const wait = s => new Promise(r => setTimeout(r, s * 1000));

// บันทึกของขวัญที่ได้รับ (ไม่เก็บชื่อคนดู) ไว้ตรวจเวลามีปัญหา: gift-log.txt
const LOG_FILE = path.join(__dirname, 'gift-log.txt');
try { if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > 1e6) fs.rmSync(LOG_FILE); } catch {}
function logEvent(text) { fs.appendFile(LOG_FILE, `${new Date().toLocaleString('sv')} ${text}\n`, () => {}); }

// คอมโบของขวัญ: TikTok ส่งยอดสะสมของคอมโบมาซ้ำๆ → คืนเฉพาะส่วนที่เพิ่ม
// แต่ละคอมโบมี groupId ของตัวเอง (ของขวัญชิ้นใหม่ = groupId ใหม่) จึงไม่กลืนของขวัญชิ้นถัดไปแม้ข้อความปิดคอมโบจะตกหล่น
// ถ้าไม่มี groupId: ห่างจากครั้งก่อนเกิน 8 วิ หรือยอดลดลง = คอมโบใหม่
function comboDelta(streaks, d, who, total, now) {
  const group = d.groupId && String(d.groupId) !== '0' ? String(d.groupId) : '';
  const key = `${who}|${group}`;
  const old = streaks.get(key);
  const sent = old && (group || now - old.at < 8000) && total >= old.n ? old.n : old && group ? Math.max(old.n, total) : 0;
  if (!group && d.repeatEnd) streaks.delete(key);
  else streaks.set(key, { n: Math.max(total, sent), at: now });
  if (streaks.size > 500) for (const [k, v] of streaks) if (now - v.at > 120000) streaks.delete(k);
  return total - sent;
}

async function connectTikTok() {
  // รอจนหน้าเว็บบอกว่ากำลังไลฟ์ ค่อยต่อจริง (การต่อแต่ละครั้งกินโควตารายชั่วโมงของ Euler Stream)
  let info = await liveInfo();
  // อ่านสถานะไม่ได้ (live = undefined เช่น ติดหน้ากันบอท) = ลองต่อเลย แล้วให้ retry ด้านล่างเว้นระยะเอง
  if (info.live === false) {
    status(`@${USERNAME} is not live yet — checking again every ${OFFLINE_CHECK}s`);
    while (info.live === false) {
      await wait(OFFLINE_CHECK);
      info = await liveInfo();
    }
  }

  const live = new TikTokLiveConnection(USERNAME, { signApiKey: process.env.SIGN_API_KEY || undefined });
  let retrying = false;
  const retry = (msg, err) => {
    if (retrying) return;
    retrying = true;
    setLive(false);
    live.removeAllListeners();
    const text = String(err?.message || err || '');
    // ติดลิมิต: รอนานหน่อยให้โควตาคืน · ข้อผิดพลาดอื่นรอนานขึ้นเรื่อยๆ (15, 30, 60 ... สูงสุด 5 นาที)
    const delay = /rate.?limit/i.test(text) ? 600 : /isn't online|offline/i.test(text) ? 60 : Math.min(300, 15 * 2 ** failStreak++);
    status(`${msg} — retrying in ${delay >= 60 ? Math.round(delay / 60) + ' min' : delay + 's'}`);
    setTimeout(connectTikTok, delay * 1000);
  };
  status(`connecting to @${USERNAME} ...`);

  live.connect(info.roomId)
    .then(state => {
      failStreak = 0;
      status(`connected to @${USERNAME} live (room ${state.roomId})`);
      logEvent(`connected room ${state.roomId}`);
      setLive(true);
      loadGiftCatalog(live);
    })
    .catch(err => {
      const text = String(err?.message || err).split('\n')[0];
      retry(`connection failed: ${/rate.?limit/i.test(text) ? 'rate limited by sign server (see README: SIGN_API_KEY)' : text}`, err);
    });

  // ชื่อ + รูปโปรไฟล์จริงของคนดู — v2 ใช้ displayId / avatarThumb.urlList
  const user = d => {
    const u = d.user || {};
    const id = u.uniqueId || u.displayId || u.nickname || 'viewer';
    const avatar = u.profilePicture?.urls?.[0] || u.avatarThumb?.urlList?.[0] || u.avatarMedium?.urlList?.[0];
    return { user: id, nickname: u.nickname || id, avatar };
  };

  // คอมโบ (ของขวัญที่กดรัวได้ type 1): TikTok ส่งยอดสะสมมาเรื่อยๆ ระหว่างกด เราส่งเฉพาะส่วนที่เพิ่มขึ้นเข้าเกมทันที ไม่ต้องรอจบคอมโบ
  const streaks = new Map();
  live.on(WebcastEvent.GIFT, d => {
    const g = d.gift || d.giftDetails || {};
    const name = g.name || g.giftName;
    const type = g.type ?? g.giftType;
    const who = user(d);
    const total = Math.max(1, d.repeatCount | 0);
    let count = total;
    logEvent(`raw-gift ${name || '#' + d.giftId} repeat=${d.repeatCount} type=${type} end=${d.repeatEnd} group=${d.groupId}`);
    if (type === 1) {
      count = comboDelta(streaks, d, `${who.user}|${d.giftId ?? name}`, total, Date.now());
      if (count <= 0) return;
    }
    console.log(`[gift] ${who.user} ${name || '#' + d.giftId} +${count}${type === 1 ? ` (combo ${total})` : ''}`);
    logEvent(`gift ${name || '#' + d.giftId} +${count} combo=${total} type=${type} end=${d.repeatEnd} group=${d.groupId}`);
    broadcast({
      type: 'gift',
      ...who,
      giftName: name,
      giftImage: g.image?.urlList?.[0] || g.icon?.urlList?.[0] || g.giftImage?.giftPictureUrl,
      count,
      diamonds: (g.diamondCount || 0) * count,
    });
  });

  // กดใจ / แชร์ (เกมจะใช้หรือไม่ใช้ตั้งที่ CONFIG.likeRewards ใน public/game.js)
  live.on(WebcastEvent.LIKE, d => {
    const count = Math.max(1, (d.count ?? d.likeCount) | 0);
    console.log(`[like] ${user(d).user} +${count}`);
    broadcast({ type: 'like', ...user(d), count });
  });
  live.on(WebcastEvent.SHARE, d => { console.log(`[share] ${user(d).user}`); broadcast({ type: 'share', ...user(d) }); });
  // คอมเมนต์: เกมดูคำว่า ตัด / โต ในคอมเมนต์ (คนละ 1 ครั้งต่อ 15 วิ)
  live.on(WebcastEvent.CHAT, d => {
    const comment = String(d.comment ?? d.content ?? '').slice(0, 200);
    if (!comment) return;
    console.log(`[chat] ${user(d).user}: ${comment}`);
    const cmd = comment.match(/ตัด|โต|วัว|งู/)?.[0]; if (cmd) logEvent(`chat-cmd ${cmd}`);   // ไม่เก็บชื่อคนดู ไว้เช็กว่าคำสั่งมาถึงจริง
    broadcast({ type: 'chat', ...user(d), comment });
  });

  live.on(WebcastEvent.STREAM_END, () => retry('live ended'));
  live.on(ControlEvent.DISCONNECTED, () => retry('disconnected'));
  live.on(ControlEvent.ERROR, err => console.log('[tiktok] error:', String(err?.info || err?.exception?.message || err?.message || JSON.stringify(err)).slice(0, 200)));
}

// ข้อผิดพลาดที่ไม่คาดคิดจากไลบรารี: บันทึกไว้แต่ไม่ให้ server ดับกลางไลฟ์
process.on('uncaughtException', err => console.log('[server] unexpected error:', String(err?.stack || err).slice(0, 300)));
process.on('unhandledRejection', err => console.log('[server] unexpected error:', String(err?.message || err).slice(0, 300)));

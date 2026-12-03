#!/bin/zsh
# ดับเบิลคลิกเพื่อเปิดเกมตัดหญ้าให้วัว
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
[ -d node_modules ] || npm install
printf "ชื่อ TikTok ที่ไลฟ์ (ไม่ต้องใส่ @, กด Enter เฉยๆ = โหมดทดสอบ): "
read NAME
# พอร์ตของเกม (เลี่ยง 8090 เพราะ TikTok LIVE Studio ใช้อยู่) ถ้าไม่ว่างขยับไปพอร์ตถัดไปเอง
PORT="${PORT:-47890}"
for i in 1 2 3 4 5 6 7 8 9 10; do
  lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1 || break
  if curl -s -m 3 "http://localhost:$PORT/" | grep -q "ตัดหญ้าให้วัว"; then
    echo "เกมเปิดอยู่แล้วในหน้าต่าง Terminal อื่น ปิดตัวเก่าก่อน (Ctrl-C) แล้วเปิดใหม่"; exit 1
  fi
  echo "พอร์ต $PORT มีโปรแกรมอื่นใช้อยู่ ลองพอร์ตถัดไป"; PORT=$((PORT + 1))
done
export PORT
URL="http://localhost:$PORT"
# โปรไฟล์ Chrome แยก: ไม่มีส่วนขยายมาถ่วง และไม่หยุดวาดตอนโดนหน้าต่างอื่นบัง
# เปิดเกมเป็นหน้าต่างเดี่ยว (ไม่มีแท็บ/แถบที่อยู่) ให้ Studio จับหน้าต่างนี้
(sleep 2; open -na "Google Chrome" --args --app="$URL" --user-data-dir="$HOME/Library/Application Support/grass-cow-chrome" --window-size=1120,872 --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --disable-features=CalculateNativeWinOcclusion,Translate 2>/dev/null || open "$URL") &
if [ -n "$NAME" ]; then node server.js "$NAME"; else node server.js; fi

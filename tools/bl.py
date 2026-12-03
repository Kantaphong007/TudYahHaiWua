# ส่งสคริปต์เข้า Blender MCP (addon พอร์ต 9876): python3 tools/bl.py <file.py>
import socket,json,sys
code=open(sys.argv[1]).read()
s=socket.create_connection(('localhost',9876),5);s.settimeout(300)
s.sendall(json.dumps({"type":"execute_code","params":{"code":code}}).encode())
buf=b''
while True:
    d=s.recv(65536)
    if not d: break
    buf+=d
    try: r=json.loads(buf); break
    except ValueError: continue
print(json.dumps(r,ensure_ascii=False)[:3000])

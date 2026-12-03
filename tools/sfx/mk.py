import wave,array,math,random,sys
W,OUT=sys.argv[1],sys.argv[2]; SR=44100; R=random.Random(11)
def load(n):
    w=wave.open(f'{W}/{n}.wav'); return [x/32768 for x in array.array('h',w.readframes(w.getnframes()))]
def hp(x,fc):   # ตัดเสียงลม/ครางต่ำ
    k=math.exp(-2*math.pi*fc/SR); y=[];p=0;q=0
    for v in x: q=k*(q+v-p); p=v; y.append(q)
    return y
def events(x,thr,maxd,mind=.07):
    h=441; e=[10*math.log10(sum(v*v for v in x[i:i+h])/h+1e-12) for i in range(0,len(x)-h,h)]; out=[];i=2
    while i<len(e)-3:
        if e[i]>thr and e[i]>max(e[i-2],e[i-1])+5:
            pk=max(e[i:i+8]); j=i
            while j<len(e)-1 and j-i<maxd*100 and (e[j]>pk-24 or j-i<mind*100): j+=1
            s=max(0,i*h-int(.006*SR)); t=min(len(x),j*h); seg=x[s:t]; f=int(.03*SR); a=int(.003*SR)
            for k in range(min(a,len(seg))): seg[k]*=k/a
            for k in range(min(f,len(seg))): seg[-1-k]*=k/f
            m=max(abs(v) for v in seg); zc=sum(1 for k in range(1,len(seg)) if seg[k-1]*seg[k]<0)/len(seg)*SR/2
            out.append(([v/m for v in seg],pk,zc,len(seg)/SR)); i=j
        else: i+=1
    return out
def rs(x,r):
    n=int(len(x)/r)-1; o=[]
    for i in range(n):
        p=i*r;k=int(p);f=p-k;o.append(x[k]*(1-f)+x[k+1]*f if k+1<len(x) else 0)
    return o
A=events(hp(load('637641'),70),-34,.5); B=events(hp(load('635046'),70),-36,.45); C=events(hp(load('697398'),60),-42,.5)
for n,l in (('มีดเฉือน',A),('ฟันเนื้อ',B),('แตงโม',C)): print(n,len(l),'ความถี่',[int(z) for _,_,z,_ in l][:30],'ยาว',[round(d,2) for *_,d in l][:30])
# เอาเฉพาะเสียงเนื้อ ไม่เอาเสียงแหลมแบบโลหะ/คลิก
B=[e for e in B if 350<e[2]<5200 and e[3]>.08]; A=[e for e in A if e[2]<6500]; C=[e for e in C if e[3]>.06]; print('ใช้',len(A),len(B),len(C))
DUR=7.5; n=int(DUR*SR); L=[0.]*n; Rr=[0.]*n
def put(seg,t,g,pan):
    s=int(t*SR); gl=g*math.sqrt((1-pan)/2); gr=g*math.sqrt((1+pan)/2)
    for i,v in enumerate(seg): k=(s+i)%n; L[k]+=v*gl; Rr[k]+=v*gr
def stream(pool,step,jit,g,r0,r1):
    last=None;t=R.random()*step
    while t<DUR:
        e=R.choice(pool)
        while len(pool)>2 and e is last: e=R.choice(pool)
        last=e; put(rs(e[0],R.uniform(r0,r1)),t,g*R.uniform(.75,1),R.uniform(-.35,.35)); t+=step+R.uniform(-jit,jit)
stream(B,.105,.022,1.0,.72,.95); stream(A,.14,.03,.8,.75,.98); stream(C,.16,.04,.75,.7,.95); stream(B,.19,.04,.6,.5,.65)
# ปรับระดับให้สม่ำเสมอ (วงกลม) แล้วบีบนุ่มๆ
w=int(.06*SR); en=[l*l+r*r for l,r in zip(L,Rr)]; acc=sum(en[-w:])+sum(en[:w]); g=[0]*n
for i in range(n):
    acc+=en[(i+w)%n]-en[(i-w)%n]; g[i]=math.sqrt(max(acc,1e-9)/(2*w))
avg=sum(g)/n; sm=0; o=[]
for p in range(2):
    for i in range(n):
        tgt=min(3.2,(avg/max(g[i],avg*.08))**.7); sm+=(tgt-sm)*.0012
        if p: o.append(sm)
l2=[math.tanh(L[i]*o[i]*1.5/ (avg*3.2)) for i in range(n)]; r2=[math.tanh(Rr[i]*o[i]*1.5/(avg*3.2)) for i in range(n)]
m=max(max(map(abs,l2)),max(map(abs,r2))); k=.93/m
b=array.array('h'); 
for i in range(n): b.append(int(l2[i]*k*32767)); b.append(int(r2[i]*k*32767))
f=wave.open(OUT,'wb'); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(b.tobytes()); f.close()
fr=[10*math.log10(sum(l2[i+j]**2 for j in range(0,2205))/2205*k*k+1e-9) for i in range(0,n-2205,2205)]
print('rms เฉลี่ย %.1f dB ต่ำสุด %.1f สูงสุด %.1f (ช่วง 50ms)'%(sum(fr)/len(fr),min(fr),max(fr)),'รอยต่อ',abs(l2[0]-l2[-1]))

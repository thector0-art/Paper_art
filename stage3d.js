'use strict';
/* =====================================================================
   접는 화면의 3D 종이: 종이가 휘면서 접히고, 겹 경계에는 윤곽선을 그립니다.
   안내선과 화살표는 위에 놓인 2D 캔버스(#cv)가 그리고, 여기서는 종이만 그립니다.
   ===================================================================== */
const Stage3D=(()=>{
const T=THREE, EL=1.2, FOV=32, SE=Math.sin(EL), CE=Math.cos(EL), TAN=Math.tan(FOV*Math.PI/360), TH=.007, LIFT=.24;
let R=null,dead=false,sc,cv3,cam3,sun,mesh=null,mat=null,key='',size='',ratio=0,slow=0,last=0,on=false;

function tex(n,fn){ const c=document.createElement('canvas'); c.width=c.height=n; fn(c.getContext('2d'),n); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=8; return t; }
function init(){
  if(R||dead) return !!R;
  try{ R=new T.WebGLRenderer({antialias:true}); }catch(e){ dead=true; return false; }
  R.shadowMap.enabled=true; R.shadowMap.type=T.PCFShadowMap; R.outputColorSpace=T.SRGBColorSpace; ratio=Math.min(2,window.devicePixelRatio||1);
  cv3=R.domElement; cv3.id='cv3'; cv3.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block'; $('#wrap').insertBefore(cv3,$('#cv'));
  cv3.addEventListener('webglcontextlost',()=>{ dead=true; on=false; cv3.style.display='none'; });
  sc=new T.Scene(); sc.background=new T.Color('#b98c60'); cam3=new T.PerspectiveCamera(FOV,1,.1,60);
  sc.add(new T.HemisphereLight('#ffffff','#d8cdc6',1.95)); sun=new T.DirectionalLight('#fff9f0',1.75); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:1,far:22}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.012; sun.shadow.radius=4; sc.add(sun,sun.target);
  const wood=tex(1024,(g,n)=>{ for(let b=0;b<6;b++){ const v=(b*37)%18-9, y0=b*n/6; g.fillStyle=`rgb(${201+v},${152+v},${104+v})`; g.fillRect(0,y0,n,n/6+1); for(let i=0;i<46;i++){ const y=y0+(i*53%100)/100*n/6; g.strokeStyle=i%2?'rgba(110,70,35,.12)':'rgba(235,195,150,.15)'; g.lineWidth=.6+i%3*.7; g.beginPath(); g.moveTo(0,y); for(let x=0;x<=n;x+=64) g.lineTo(x,y+Math.sin(x/n*Math.PI*4+i)*4); g.stroke(); } g.fillStyle='rgba(70,40,15,.4)'; g.fillRect(0,y0,n,2.5); } }); wood.repeat.set(6,6);
  const desk=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({map:wood,roughness:.75})); desk.rotation.x=-Math.PI/2; desk.position.y=-.09; desk.receiveShadow=true; sc.add(desk);
  const mt=tex(1024,(g,n)=>{ const q=g.createLinearGradient(0,0,n,n); q.addColorStop(0,'#3a9188'); q.addColorStop(1,'#2b6f6b'); g.fillStyle=q; g.fillRect(0,0,n,n); g.strokeStyle='rgba(255,255,255,.12)'; g.lineWidth=1.5; for(let i=1;i<12;i++){ const p=i*n/12; g.beginPath(); g.moveTo(p,30); g.lineTo(p,n-30); g.moveTo(30,p); g.lineTo(n-30,p); g.stroke(); } g.strokeStyle='rgba(255,255,255,.4)'; g.lineWidth=3; g.strokeRect(28,28,n-56,n-56); });
  mat=new T.Mesh(new T.BoxGeometry(4.4,.06,4.4),new T.MeshStandardMaterial({map:mt,roughness:.9})); mat.position.y=-.045; mat.receiveShadow=mat.castShadow=true; sc.add(mat);
  return true;
}

/* ---------- 화면 좌표 ↔ 종이 좌표 (2D 안내선이 3D 종이에 꼭 맞게) ---------- */
const dist=()=>CH/(2*TAN*cam.s);
function project(x,y){ const d=dist(), dx=x-cam.cx, dy=y-cam.cy, dep=Math.max(.05,d-dy*CE), k=CH/2/TAN/dep; return [CW/2+dx*k,CH/2+dy*SE*k]; }
function unproject(px,py){ const d=dist(), K=CH/2/TAN, Y=py-CH/2, dy=Y*d/(K*SE+Y*CE); return [(px-CW/2)*(d-dy*CE)/K+cam.cx,dy+cam.cy]; }

/* ---------- 면 모으기 ---------- */
let B;
const reset=()=>B={p:[[],[],[]],n:[[],[],[]],u:[[],[],[]],c:[]};
/* pts:[{q:[x,y] 처음 자리, p:[x,y,z], n:[x,y,z]}] */
function sheet(P,side,T0){
  const it=T0?invT(T0):null;
  for(const s of [1,-1]){ const k=(s>0)===(side===0)?0:1;
    for(let i=1;i<P.length-1;i++){ let a=P[0],b=P[i],c=P[i+1];
      const e=[b.p[0]-a.p[0],b.p[1]-a.p[1],b.p[2]-a.p[2]],f=[c.p[0]-a.p[0],c.p[1]-a.p[1],c.p[2]-a.p[2]];
      const d=(e[1]*f[2]-e[2]*f[1])*a.n[0]+(e[2]*f[0]-e[0]*f[2])*a.n[1]+(e[0]*f[1]-e[1]*f[0])*a.n[2];
      /* 장면은 (x, 높이, y) 순서라 도는 방향이 반대입니다 */
      if(d*s>0) [b,c]=[c,b];
      for(const v of [a,b,c]){ const h=s*TH*.28; B.p[k].push(v.p[0]+v.n[0]*h,v.p[2]+v.n[2]*h,v.p[1]+v.n[1]*h); B.n[k].push(v.n[0]*s,v.n[2]*s,v.n[1]*s); const w=it?ap(it,v.q):v.q; B.u[k].push(w[0]*.5+.5,.5-w[1]*.5); } } }
}
function ribbon(a,b,w,col,al){
  const dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1],dz=b.p[2]-a.p[2],l=Math.hypot(dx,dy,dz); if(l<1e-6) return;
  for(const s of [1,-1]){ const v=[a,b].map(o=>{ const n=o.n, sx=(n[1]*dz-n[2]*dy)/l*w, sy=(n[2]*dx-n[0]*dz)/l*w, szz=(n[0]*dy-n[1]*dx)/l*w, h=s*TH*.55; return [1,-1].map(q=>[o.p[0]+n[0]*h+sx*q,o.p[2]+n[2]*h+szz*q,o.p[1]+n[1]*h+sy*q]); });
    for(const q of [v[0][0],v[0][1],v[1][1],v[0][0],v[1][1],v[1][0]]){ B.p[2].push(...q); B.n[2].push(0,1,0); B.u[2].push(0,0); B.c.push(col[0],col[1],col[2],al); } }
}
const INK=[.2,.12,.05]; const rgb=h=>{ const c=new T.Color(h); return [c.r,c.g,c.b]; };
/* 조각 하나: f는 처음 자리 → 3D 자리. cuts는 휘는 방향으로 잘게 나누는 선들 */
function piece(p,f,cuts,seg){
  const at=q=>{ const r=f(q); return {q,p:r[0],n:r[1]}; };
  for(const P of cuts?cuts(p.pts):[p.pts]) sheet(P.map(at),p.side,p.T);
  const w=Math.min(.0062,1.15/cam.s), line=(a,b,col,al,dash)=>{ const n=seg||1, m=dash?Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.055)):n; let o=null;
    for(let i=0;i<=m;i++){ const v=at([a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m]); if(o&&(!dash||i%2)) ribbon(o,v,w,col,al); o=v; } };
  p.pts.forEach((q,i)=>line(q,p.pts[(i+1)%p.pts.length],INK,.62));
  for(const c of p.cs||[]){ const k=p.side?(c.k==='valley'?'mountain':'valley'):c.k; line(c.a,c.b,rgb(DIRSTYLE[k].col),.85,true); }
}
const flat=z=>q=>[[q[0],q[1],z],[0,0,1]];
const slices=(L,D,n)=>pts=>{ const o=[]; for(let i=0;i<n;i++){ let q=clipPoly(pts,{...L,x:L.x+L.nx*D*i/n,y:L.y+L.ny*D*i/n},true); if(q&&i<n-1) q=clipPoly(q,{x:L.x+L.nx*D*(i+1)/n,y:L.y+L.ny*D*(i+1)/n,nx:-L.nx,ny:-L.ny},true); if(q&&q.length>2) o.push(q); } return o; };

function build(st,a){
  reset();
  if(!a){ const lv=levelsOf(st); st.forEach((p,i)=>piece(p,flat(lv[i]*TH))); return; }
  if(a.flip){
    if(a.rot){ const r=rotStack(st,a.rot*a.theta/Math.PI), lv=levelsOf(st); r.forEach((p,i)=>piece(p,flat(lv[i]*TH))); return; }
    const b=bbox(st), cx=(b.minx+b.maxx)/2, half=(b.maxx-b.minx)/2, lv=levelsOf(st), top=Math.max(...lv)*TH, c=Math.cos(a.theta), s=Math.sin(a.theta), up=half*s*.8+top*(1-c)/2;
    st.forEach((p,i)=>piece(p,q=>{ const d=q[0]-cx, z=lv[i]*TH; return [[cx+d*c-z*s,q[1],up+d*s*.8+z*c],[-s,0,c]]; })); return;
  }
  const L=a.spec.L, A=Math.max(1e-4,a.theta), t=A/Math.PI, dir=a.spec.dir, parts=a.parts, lv=a.lv||(a.lv=levelsOf(st)), S=Math.sin(A), C=Math.cos(A);
  let D=.01; for(const p of parts) if(p.mv) for(const q of p.poly.pts) D=Math.max(D,sd(q,L));
  const mvOi=parts.filter(p=>p.mv).map(p=>p.oi), top=(Math.max(...mvOi.map(i=>lv[i]))+1)*TH;
  if(dir==='inside'||dir==='outside'){
    /* 역접기: 겹이 살짝 벌어지고 끝이 그 사이로(또는 바깥으로) 돌아 들어갑니다 */
    const crossing=[...new Set(parts.filter(p=>p.cross).map(p=>p.oi))].sort((x,y)=>x-y), src=crossing.length>1?crossing:[...new Set(mvOi)].sort((x,y)=>x-y), mid=src[Math.floor(src.length/2)];
    const span=pts=>{ const back={...L,x:L.x-L.nx*D,y:L.y-L.ny*D}, o=[]; const n=clipPoly(pts,back,true), f=clipPoly(pts,back,false); if(n) o.push(n); if(f) o.push(f); return o; };
    for(const p of parts){ const z=lv[p.oi]*TH, hi=p.oi>=mid;
      if(!p.mv){ const k=dir==='inside'&&hi?LIFT*S:0; piece(p.poly,q=>[[q[0],q[1],z+k*Math.min(D,Math.max(0,-sd(q,L)))],[0,0,1]],k?span:null,k?6:1); continue; }
      const k=hi?LIFT*S*(dir==='inside'?.9:1.1):0, zz=dir==='outside'&&hi?z+(t>.5?TH*2:0):z;
      piece(p.poly,q=>{ const d=Math.max(0,sd(q,L)); return [[q[0]-L.nx*d*(1-C),q[1]-L.ny*d*(1-C),zz+k*d],[0,0,C>=0?1:-1]]; }); }
    return;
  }
  const back=dir==='mountain', r=Math.max(.012,D*.95*Math.pow(Math.max(0,1-t),.8)), sq=back?.3:1;
  const bend=d=>{ const x=d<r?A*d/r:A; let u=r/A*Math.sin(x),h=r/A*(1-Math.cos(x)); if(d>r){ u+=(d-r)*C; h+=(d-r)*S; } return [u,h,x]; };
  let lift=0; if(back) for(let i=1;i<=12;i++) lift=Math.max(lift,bend(D*i/12)[1]*sq);
  const cut=slices(L,D,22);
  for(const p of parts){ const z=lv[p.oi]*TH;
    if(!p.mv){ piece(p.poly,flat(z+lift)); continue; }
    piece(p.poly,q=>{ const d=Math.max(0,sd(q,L)), [u,h,x]=bend(d), s=Math.sin(x), c=Math.cos(x);
      if(back){ const o=z*c; return [[q[0]+L.nx*(u-d),q[1]+L.ny*(u-d),lift-h*sq+o-(1-c)*TH*.5],[s*sq*L.nx,s*sq*L.ny,Math.abs(c)<.05?.05:c]]; }
      const o=z-top; return [[q[0]+L.nx*(u-d-s*o),q[1]+L.ny*(u-d-s*o),top+h+c*o],[-s*L.nx,-s*L.ny,c]]; },cut,14); }
}

let mats=null,matKey='';
function materials(){
  const k=colors.front+colors.back+(colors.skin||''); if(k===matKey) return mats; matKey=k; if(mats) mats.forEach(m=>m.dispose());
  mats=Paper3D.matsFor(colors.front,colors.back,colors.skin).slice(0,2); mats.forEach(m=>m.side=T.FrontSide);
  mats.push(new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})); return mats;
}
let seq=0; const ids=new WeakMap(), idOf=o=>{ if(!o) return 0; if(!ids.has(o)) ids.set(o,++seq); return ids.get(o); };
/* 매 프레임 불립니다. 달라진 것이 있을 때만 다시 그립니다 */
function draw(st,a){
  if(!init()||dead) return false; if(!on){ on=true; cv3.style.display='block'; key=''; }
  const now=performance.now(), gap=now-last; last=now;
  const sz=CW+'x'+CH+'@'+ratio; if(sz!==size){ size=sz; R.setPixelRatio(ratio); R.setSize(CW,CH,false); key=''; }
  const shape=[idOf(st),a?idOf(a)+':'+a.theta.toFixed(4):'',colors.front,colors.back,colors.skin||''].join('|'), k=shape+'|'+cam.cx.toFixed(3)+','+cam.cy.toFixed(3)+','+cam.s.toFixed(1);
  if(k===key) return true;
  if(a){ slow=gap>45&&gap<400?slow+1:Math.max(0,slow-1); if(slow>25&&ratio>.9){ slow=0; ratio=Math.max(.9,ratio*.75); } }
  if(shape!==draw.shape||!mesh){ draw.shape=shape; build(st,a); if(mesh){ sc.remove(mesh); mesh.geometry.dispose(); }
    const g=new T.BufferGeometry(), P=[].concat(...B.p), col=new Float32Array(P.length/3*4).fill(1); let s=0; for(let i=0;i<3;i++){ const n=B.p[i].length/3; g.addGroup(s,n,i); if(i===2) col.set(B.c,s*4); s+=n; }
    g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute([].concat(...B.n),3)); g.setAttribute('uv',new T.Float32BufferAttribute([].concat(...B.u),2)); g.setAttribute('color',new T.BufferAttribute(col,4));
    mesh=new T.Mesh(g,materials()); mesh.castShadow=mesh.receiveShadow=true; mesh.frustumCulled=false; sc.add(mesh); }
  key=k; const d=dist(); cam3.aspect=CW/CH; cam3.position.set(cam.cx,SE*d,cam.cy+CE*d); cam3.lookAt(cam.cx,0,cam.cy); cam3.updateProjectionMatrix();
  sun.position.set(cam.cx-4,9,cam.cy-3.5); sun.target.position.set(cam.cx,0,cam.cy); R.render(sc,cam3); return true;
}
function hide(){ if(on){ on=false; cv3.style.display='none'; } }
return {draw,hide,project,unproject,get on(){return on;},get ready(){return !dead;},init,_:{get R(){return R;}}};
})();

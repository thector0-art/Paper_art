'use strict';
/* =====================================================================
   접은 작품을 3D 종이 모형으로 바꾸기
   - 앞을 +x, 위를 +y로 둡니다.
   - 재질 3가지: 0=색종이 앞면(무늬 가능), 1=뒷면, 2=눈·부리·바퀴 같은 색 조각
   ===================================================================== */
const Paper3D=(()=>{
const T=THREE, V=(x,y,z)=>[x,y,z];

/* ---------- 재질 ---------- */
let grainTex=null; const texCache={};
function grain(){
  if(grainTex) return grainTex;
  const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'), im=g.createImageData(128,128);
  for(let i=0;i<im.data.length;i+=4){ const v=238+Math.random()*17; im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=255; }
  g.putImageData(im,0,0); grainTex=wrapTex(c); return grainTex;
}
function wrapTex(c){ const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t; }
function skinTex(id,front){ const k=id+front; return texCache[k]||(texCache[k]=wrapTex(skinCanvas(id,front))); }
const accentMat=()=>texCache.accent||(texCache.accent=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.75}));
function matsFor(front,back,skin){
  const std=o=>new T.MeshStandardMaterial(Object.assign({side:T.DoubleSide,roughness:.82},o));
  const f=skin?std({map:skinTex(skin,front)}):std({color:front,map:grain()});
  if(skin==='gold'){ f.metalness=.55; f.roughness=.38; }
  return [f,std({color:back,map:grain()}),accentMat()];
}

/* ---------- 조각 모으기: 여러 면을 한 덩어리(mesh)로 ---------- */
class Part{
  constructor(){ this.pos=[[],[],[]]; this.uv=[[],[],[]]; this.col=[]; }
  poly(k,pts,color,uvs){
    const a=pts[0], b=pts[1], c=pts[pts.length-1];
    const n=[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])].map(Math.abs);
    const ax=n[1]>=n[0]&&n[1]>=n[2]?[0,2]:n[2]>=n[0]?[0,1]:[2,1];
    const cc=k===2?new T.Color(color):null;
    for(let i=1;i<pts.length-1;i++) for(const j of [0,i,i+1]){
      this.pos[k].push(...pts[j]);
      if(uvs) this.uv[k].push(...uvs[j]); else this.uv[k].push(pts[j][ax[0]]*.5+.5,pts[j][ax[1]]*.5+.5);
      if(cc) this.col.push(cc.r,cc.g,cc.b);
    }
    return this;
  }
  /* 단면(고리)들을 이어 붙인 통 */
  loft(k,rings,color,cap=true){
    for(let i=0;i<rings.length-1;i++){ const A=rings[i],B=rings[i+1],n=A.length;
      for(let j=0;j<n;j++){ const q=(j+1)%n; this.poly(k,[A[j],B[j],B[q]],color); this.poly(k,[A[j],B[q],A[q]],color); } }
    if(cap){ this.poly(k,rings[0],color); this.poly(k,rings[rings.length-1],color); }
    return this;
  }
  /* 옆모습(x,y)을 z 방향으로 두껍게 */
  prism(k,prof,z0,z1,color){ return this.loft(k,[prof.map(p=>V(p[0],p[1],z0)),prof.map(p=>V(p[0],p[1],z1))],color); }
  box(k,x0,y0,z0,x1,y1,z1,color){ return this.prism(k,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1,color); }
  /* 납작한 동그라미: 가운데 c, 두 방향 u·v */
  disc(k,c,u,v,color,n=10){ const p=[]; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, s=Math.sin(a), q=Math.cos(a); p.push(V(c[0]+u[0]*q+v[0]*s,c[1]+u[1]*q+v[1]*s,c[2]+u[2]*q+v[2]*s)); } return this.poly(k,p,color); }
  /* 양옆 눈 */
  eyes(x,y,z,r){ for(const s of [1,-1]){ this.disc(2,[x,y,s*z],[r,0,0],[0,r,0],'#1f2937'); this.disc(2,[x+r*.3,y+r*.35,s*(z+.006)],[r*.34,0,0],[0,r*.34,0],'#ffffff',6); } return this; }
  mesh(M,edge=true){
    const g=new T.BufferGeometry(), pos=[], uv=[], col=[]; let st=0;
    for(let k=0;k<3;k++){ const n=this.pos[k].length/3; if(!n) continue; g.addGroup(st,n,k); st+=n;
      for(const v of this.pos[k]) pos.push(v); for(const v of this.uv[k]) uv.push(v);
      if(k===2) for(const v of this.col) col.push(v); else for(let i=0;i<n*3;i++) col.push(1); }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.computeVertexNormals();
    const m=new T.Mesh(g,M); m.castShadow=m.receiveShadow=true;
    if(edge){ const l=new T.LineSegments(new T.EdgesGeometry(g,18),edgeMat()); l.userData.edge=true; l.raycast=()=>{}; m.add(l); }
    return m;
  }
}
const edgeMat=()=>texCache.edge||(texCache.edge=new T.LineBasicMaterial({color:0x3b2a1a,transparent:true,opacity:.22}));
const ringX=(x,y,ry,rz,n=6,ph=0)=>Array.from({length:n},(_,i)=>{ const a=i/n*Math.PI*2+ph; return V(x,y+Math.cos(a)*ry,Math.sin(a)*rz); });
const ringY=(y,r,n=8,ph=0,cx=0,cz=0)=>Array.from({length:n},(_,i)=>{ const a=i/n*Math.PI*2+ph; return V(cx+Math.cos(a)*r,y,cz+Math.sin(a)*r); });

/* ---------- 실제로 접은 결과를 그대로 세운 모형 ---------- */
const finalCache={};
function finalStack(m){ if(m._stack) return m._stack; return finalCache[m.id]||(finalCache[m.id]=(()=>{ const r=runModel(m).states; return r[r.length-1]; })()); }
function folded(m,M,o={}){
  const st=finalStack(m), size=o.size||1.35, bend=o.bend===undefined?.28:o.bend, b=bbox(st);
  const k=size/Math.max(b.maxx-b.minx,b.maxy-b.miny), cx=(b.minx+b.maxx)/2, by=o.center?(b.miny+b.maxy)/2:b.maxy;
  const lv=levelsOf(st), top=Math.max(...lv,0), dz=Math.min(.03,.14/(top+1));
  const at=(q,d)=>V(d-Math.abs(q[0]-cx)*k*bend,(by-q[1])*k,-(q[0]-cx)*k);
  const part=new Part(), half=[{x:cx,y:0,nx:1,ny:0},{x:cx,y:0,nx:-1,ny:0}];
  st.forEach((p,i)=>{ const it=p.T?invT(p.T):null, uv=q=>{ const r=it?ap(it,q):q; return [r[0]*.5+.5,.5-r[1]*.5]; };
    for(const L of half){ const c=clipPoly(p.pts,L,true); if(!c||c.length<3) continue; const u=c.map(uv);
      part.poly(p.side?1:0,c.map(q=>at(q,lv[i]*dz)),null,u); part.poly(p.side?0:1,c.map(q=>at(q,lv[i]*dz-dz*.45)),null,u); } });
  const g=new T.Group(); g.add(part.mesh(M));
  if(DECO[m.id]&&!o.noDeco){
    const S=320, pad=.42, W=(b.maxx-b.minx), H=(b.maxy-b.miny), R=Math.max(W,H)*(1+pad*2)/2, my=(b.miny+b.maxy)/2;
    const c=document.createElement('canvas'); c.width=c.height=S; decoDraw(c.getContext('2d'),m,st,(x,y)=>[((x-cx)/R*.5+.5)*S,((y-my)/R*.5+.5)*S],0);
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4;
    const d=top*dz+.014, P=[], U=[];
    for(const s of [-1,1]){ const q=[[cx,my-R],[cx+s*R,my-R],[cx+s*R,my+R],[cx,my+R]]; for(const j of [0,1,2,0,2,3]){ P.push(...at(q[j],d)); U.push((q[j][0]-cx)/R*.5+.5,.5-(q[j][1]-my)/R*.5); } }
    const dg=new T.BufferGeometry(); dg.setAttribute('position',new T.Float32BufferAttribute(P,3)); dg.setAttribute('uv',new T.Float32BufferAttribute(U,2)); dg.computeVertexNormals();
    const dm=new T.Mesh(dg,new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.03,depthWrite:false,side:T.DoubleSide,roughness:.8})); dm.raycast=()=>{}; g.add(dm);
  }
  g.userData.h=(b.maxy-b.miny)*k; return g;
}

/* ---------- 네 발 동물: 지붕처럼 접은 몸 + 접은 얼굴 ---------- */
function tent(p,L,h,w,o={}){
  const leg=o.leg||.24, z=y=>w*(1-y/h), ay=h*(o.arch||.46);
  for(const s of [1,-1]){
    const P=(x,y)=>V(x,y,s*z(y)), t=L-leg-.08;
    p.poly(0,[P(-L,h),P(-L-.05,0),P(-L+leg,0),P(-t,ay),P(-t,h)]);
    p.poly(0,[P(-t,h),P(-t,ay),P(t,ay),P(t,h)]);
    p.poly(0,[P(t,h),P(t,ay),P(L-leg,0),P(L+.05,0),P(L,h)]);
  }
  const side=(s,x,y,d=.012)=>V(x,y,s*(z(y)+d));
  p.poly(0,[V(L,h,0),side(1,L+.02,ay,0),side(-1,L+.02,ay,0)]); p.poly(0,[V(-L,h,0),side(1,-L-.02,ay,0),side(-1,-L-.02,ay,0)]);
  return side;
}
function beast(m,M,o){
  const g=new T.Group(), p=new Part(), L=o.L||.5, h=o.h||.72, w=o.w||.34, side=tent(p,L,h,w,o);
  if(o.stripe) for(const s of [1,-1]) for(const x of [-.32,-.08,.16]) p.poly(2,[side(s,x-.05,h-.02),side(s,x+.05,h-.02),side(s,x,h*.52)],o.stripe);
  if(o.patch) for(const s of [1,-1]) for(const x of [L-.12,-L+.12]) p.poly(2,[side(s,x-.13,h*.42),side(s,x+.13,h*.42),side(s,x+.13,.02),side(s,x-.13,.02)],o.patch);
  if(o.belly) for(const s of [1,-1]) p.poly(1,[side(s,-L+.36,h*.5),side(s,L-.36,h*.5),side(s,0,h*.8)]);
  g.add(p.mesh(M));
  const head=folded(m,M,{size:o.head||.95,bend:.32}); head.position.set(L+.1,h-(o.drop===undefined?.32:o.drop),0); g.add(head);
  const q=new Part(), tl=o.tail||'thin';
  if(tl==='thin'){ q.poly(0,[V(0,0,.05),V(0,0,-.05),V(-.32,.34,0)]).poly(0,[V(0,.06,0),V(-.32,.34,0),V(0,-.05,0)]); if(o.tip) q.disc(2,[-.33,.36,0],[.09,0,0],[0,.09,0],o.tip); }
  else if(tl==='ball') q.loft(0,[ringX(-.02,0,.05,.05),ringX(-.1,.02,.11,.11),ringX(-.19,.03,.05,.05)]);
  else if(tl==='hair') q.poly(2,[V(0,.05,.03),V(-.18,-.02,.02),V(-.22,-.42,0),V(-.06,-.2,0)],o.tip).poly(2,[V(0,.05,-.03),V(-.18,-.02,-.02),V(-.22,-.42,0),V(-.06,-.2,0)],o.tip);
  else if(tl==='curl') q.loft(0,[ringX(0,0,.04,.04,4),ringX(-.08,.07,.035,.035,4),ringX(-.04,.15,.02,.02,4)]);
  else if(tl==='fluff'){ q.loft(0,[ringX(0,0,.04,.04),ringX(-.2,.1,.13,.11),ringX(-.42,.26,.12,.1)]).loft(2,[ringX(-.42,.26,.12,.1),ringX(-.6,.42,.02,.02)],o.tip); }
  else if(tl==='dino') q.loft(0,[ringX(.1,-.12,.22,.18),ringX(-.3,-.24,.11,.1),ringX(-.75,-.42,.02,.02)]);
  const tm=q.mesh(M); tm.position.set(-L,h-.08,0); g.add(tm);
  g.userData={tail:tm,head,h:h+.6}; return g;
}

/* ---------- 손으로 설계한 모형 ---------- */
const B={};
const beastOpt={
  dog:{tail:'thin',belly:1}, cat:{tail:'thin',L:.46,w:.28}, mouse:{tail:'thin',L:.34,h:.46,w:.26,head:.72,drop:.2}, bear:{tail:'ball',L:.55,h:.82,w:.42,belly:1}, bear2:{tail:'ball',L:.46,h:.7,w:.38,belly:1},
  pig:{tail:'curl',L:.5,h:.62,w:.4}, panda:{tail:'ball',L:.5,h:.76,w:.42,patch:'#1f2937'}, horse:{tail:'hair',tip:'#3b1d0c',L:.62,h:1.05,w:.34,drop:.18}, tiger:{tail:'thin',L:.62,h:.78,w:.36,stripe:'#1f2937',tip:'#1f2937'},
  lion:{tail:'thin',L:.58,h:.8,w:.38,head:1.15,drop:.42,tip:'#b45309'}, elephant:{tail:'thin',L:.68,h:1.1,w:.5,leg:.32,head:1.15,drop:.62},
  fox:{tail:'fluff',tip:'#fff7ed',L:.5,h:.62,w:.28,head:.85,drop:.22}, rabbit:{tail:'ball',L:.36,h:.52,w:.28,head:.95,drop:.12}, koala:{tail:'ball',L:.4,h:.62,w:.34,belly:1,head:.95}, triceratops:{tail:'dino',L:.62,h:.85,w:.44,leg:.3,head:1.2,drop:.5}
};
for(const id in beastOpt) B[id]=(m,M)=>beast(m,M,beastOpt[id]);

/* 날개를 다는 새: 날개는 따로 움직입니다 */
function wing(M,s,span,chord,k=0){ const p=new Part();
  p.poly(k,[V(chord*.5,0,0),V(-chord*.5,0,0),V(-chord*.22,.03,s*span*.55),V(chord*.3,.05,s*span*.55)]);
  p.poly(k?0:1,[V(chord*.3,.05,s*span*.55),V(-chord*.22,.03,s*span*.55),V(-chord*.3,-.02,s*span)]); return p.mesh(M); }
B.crane=(m,M)=>{ const g=new T.Group(), p=new Part();
  const top=V(0,.5,0), f=V(.3,.34,0), bk=V(-.3,.34,0), bot=V(0,.05,0);
  for(const s of [1,-1]){ const w=V(0,.34,s*.17); p.poly(0,[top,f,w]).poly(0,[top,bk,w]).poly(0,[bot,f,w]).poly(0,[bot,bk,w]);
    p.poly(0,[V(.12,.26,s*.07),V(.34,.36,s*.02),V(.82,1.02,0)]).poly(0,[V(.12,.26,s*.07),V(.22,.18,0),V(.82,1.02,0)]);
    p.poly(1,[V(.82,1.02,0),V(.74,.9,s*.03),V(1.06,.84,0)]);
    p.poly(0,[V(-.12,.26,s*.07),V(-.34,.36,s*.02),V(-.95,1.0,0)]).poly(0,[V(-.12,.26,s*.07),V(-.22,.18,0),V(-.95,1.0,0)]); }
  p.eyes(.82,.93,.035,.025); g.add(p.mesh(M));
  const wings=[1,-1].map(s=>{ const w=wing(M,s,1.25,.62); w.position.set(0,.42,s*.06); g.add(w); return w; }); g.userData={wings,h:1.1}; return g; };
function waterBird(o){ return (m,M)=>{ const g=new T.Group(), p=new Part(), S=o.s||1;
  p.loft(0,[ringX(-.72*S,.42*S,.03,.03,6),ringX(-.42*S,.24*S,.2*S,.26*S,6),ringX(.05*S,.2*S,.24*S,.34*S,6),ringX(.42*S,.24*S,.17*S,.2*S,6),ringX(.58*S,.3*S,.05,.05,6)]);
  const n=o.neck, r=[]; for(const [x,y,ry,rz] of n) r.push([V(x+ry,y,0),V(x,y+ry*.3,rz),V(x-ry,y,0),V(x,y-ry*.3,-rz)]); p.loft(0,r);
  const h=n[n.length-1]; const hx=h[0],hy=h[1],hr=o.hr;
  p.loft(0,[ringX(hx-hr,hy,.03,.03,6),ringX(hx,hy+.03,hr,hr*.8,6),ringX(hx+hr*1.05,hy,.05,.05,6)]);
  for(const s of [1,-1]) p.poly(2,[V(hx+hr*.8,hy+.05,s*.02),V(hx+hr*.8,hy-.05,s*o.bw),V(hx+hr+o.bl,hy-.05,0)],'#f97316');
  p.poly(2,[V(hx+hr*.8,hy-.05,o.bw),V(hx+hr*.8,hy-.05,-o.bw),V(hx+hr+o.bl,hy-.05,0)],'#ea580c');
  p.eyes(hx+hr*.3,hy+hr*.35,hr*.72,hr*.22); g.add(p.mesh(M));
  const wings=[1,-1].map(s=>{ const q=new Part(); q.poly(1,[V(.24*S,0,0),V(-.3*S,.06,0),V(-.62*S,.16*S,s*.1),V(-.1*S,-.16*S,s*.1)]); const w=q.mesh(M); w.position.set(0,.32*S,s*.3*S); g.add(w); return w; });
  g.userData={wings,h:hy+.3,fold:1}; return g; }; }
B.swan=waterBird({s:1.05,neck:[[.42,.3,.12,.1],[.62,.62,.075,.07],[.46,.92,.065,.06],[.6,1.1,.06,.06]],hr:.12,bl:.16,bw:.05});
B.duck=waterBird({s:.8,neck:[[.3,.26,.13,.13],[.4,.52,.1,.1]],hr:.19,bl:.15,bw:.1});
B.penguin=(m,M)=>{ const g=new T.Group(), p=new Part();
  p.loft(0,[ringY(.04,.3,8,.39),ringY(.35,.37,8,.39),ringY(.72,.29,8,.39),ringY(.95,.26,8,.39),ringY(1.16,.12,8,.39)]);
  p.poly(1,[V(.345,.1,.13),V(.345,.1,-.13),V(.375,.36,-.17),V(.31,.74,-.12),V(.31,.74,.12),V(.375,.36,.17)]);
  p.poly(2,[V(.24,.95,.06),V(.24,.95,-.06),V(.45,.89,0)],'#f97316').poly(2,[V(.24,.87,.05),V(.24,.87,-.05),V(.45,.89,0)],'#ea580c');
  for(const s of [1,-1]){ p.disc(2,[.262,1.0,s*.09],[0,0,.035],[0,.035,0],'#ffffff').disc(2,[.27,1.0,s*.09],[0,0,.02],[0,.02,0],'#111827'); p.poly(2,[V(.1,.03,s*.06),V(.1,.03,s*.24),V(.44,.03,s*.2),V(.44,.03,s*.1)],'#f97316'); }
  g.add(p.mesh(M));
  const wings=[1,-1].map(s=>{ const q=new Part(); q.poly(0,[V(.09,0,0),V(-.09,0,0),V(-.05,-.42,s*.1),V(.05,-.42,s*.1)]); const w=q.mesh(M); w.position.set(0,.78,s*.3); g.add(w); return w; });
  g.userData={wings,h:1.2,waddle:1}; return g; };
B.dino=(m,M)=>{ const g=new T.Group(), p=new Part(), side=tent(p,.55,.85,.36,{leg:.26});
  const q=(x,y,r,z)=>[V(x-r*.6,y+r,0),V(x+r,y,z),V(x-r*.2,y-r,0),V(x+r,y,-z)].map((v,i)=>i===1||i===3?V(x,y,v[2]):v);
  p.loft(0,[q(.42,.74,.17,.14),q(.8,1.1,.12,.1),q(.98,1.55,.09,.075),q(1.06,1.78,.09,.08)]);
  p.loft(0,[ringX(.98,1.84,.06,.05,6),ringX(1.12,1.84,.13,.1,6),ringX(1.38,1.77,.06,.06,6)]); p.eyes(1.14,1.89,.1,.035);
  p.loft(0,[q(-.45,.74,.15,.13),q(-.95,.55,.09,.08),q(-1.4,.32,.03,.03)]);
  for(const s of [1,-1]) for(const [x,y,r] of [[-.2,.62,.07],[.05,.7,.06],[.24,.6,.07],[-.4,.5,.05]]) p.poly(2,Array.from({length:6},(_,i)=>side(s,x+Math.cos(i*1.047)*r,y+Math.sin(i*1.047)*r)),'#166534');
  for(let i=0;i<5;i++) p.poly(1,[V(-.42+i*.18,.84,0),V(-.28+i*.18,.84,0),V(-.35+i*.18,.99,0)]);
  g.add(p.mesh(M)); g.userData={h:1.95}; return g; };
B.giraffe=(m,M)=>{ const g=new T.Group(), p=new Part(), side=tent(p,.46,1.1,.3,{leg:.2,arch:.55});
  for(const s of [1,-1]) { p.poly(0,[V(.2,1.06,s*.1),V(.5,.86,s*.06),V(.92,2.0,s*.05),V(.76,2.06,s*.05)]);
    for(const [t,r] of [[.2,.07],[.42,.065],[.62,.055],[.82,.045]]){ const x=.37+t*.5,y=.98+t*1.05,z=.09-t*.03; p.disc(2,[x,y,s*z],[r,0,0],[0,r*1.2,0],'#92400e',6); }
    for(const [x,y,r] of [[-.25,.92,.09],[0,.86,.09],[.22,.94,.08],[-.1,.68,.06],[-.38,.72,.06]]) p.poly(2,Array.from({length:6},(_,i)=>side(s,x+Math.cos(i*1.047)*r,y+Math.sin(i*1.047)*r)),'#92400e');
    p.poly(2,[V(.8,2.14,s*.05),V(.84,2.14,s*.05),V(.82,2.34,s*.07)],'#451a03'); p.poly(0,[V(.76,2.1,s*.07),V(.72,2.04,s*.08),V(.62,2.14,s*.24)]); }
  p.poly(0,[V(.2,1.06,.1),V(.2,1.06,-.1),V(.76,2.06,-.05),V(.76,2.06,.05)]).poly(0,[V(.5,.86,.06),V(.5,.86,-.06),V(.92,2,-.05),V(.92,2,.05)]);
  p.loft(0,[ringX(.72,2.06,.08,.07,6),ringX(.88,2.07,.11,.1,6),ringX(1.2,1.94,.06,.06,6)]); p.eyes(.92,2.1,.1,.03);
  p.poly(2,[V(-.46,1.08,0),V(-.6,.8,.02),V(-.56,.62,0),V(-.5,.8,0)],'#451a03');
  g.add(p.mesh(M)); g.userData={h:2.35}; return g; };
B.frog=(m,M)=>{ const g=new T.Group(), p=new Part();
  p.poly(0,[V(.5,.24,0),V(.18,.42,.2),V(.18,.42,-.2)]);
  for(const s of [1,-1]){ p.poly(0,[V(.5,.24,0),V(.18,.42,s*.2),V(.12,.12,s*.36)]); p.poly(0,[V(.18,.42,s*.2),V(-.42,.16,s*.26),V(.12,.12,s*.36)]);
    p.poly(0,[V(.12,.14,s*.34),V(.3,.02,s*.56),V(.42,.02,s*.44),V(.26,.18,s*.28)]);
    p.poly(0,[V(-.3,.2,s*.26),V(-.12,.24,s*.52),V(-.5,.04,s*.6)]).poly(0,[V(-.12,.24,s*.52),V(-.5,.04,s*.6),V(-.1,.02,s*.66)]);
    p.loft(1,[ringY(.4,.09,6,0,.2,s*.17),ringY(.54,.07,6,0,.21,s*.17)]); p.disc(2,[.29,.49,s*.17],[0,0,.045],[0,.045,0],'#111827'); }
  p.poly(0,[V(.18,.42,.2),V(.18,.42,-.2),V(-.42,.16,-.26),V(-.42,.16,.26)]);
  p.poly(1,[V(.5,.23,0),V(.12,.1,.35),V(-.42,.1,.25),V(-.42,.1,-.25),V(.12,.1,-.35)]);
  g.add(p.mesh(M)); g.userData={h:.6}; return g; };
B.boat=(m,M)=>{ const g=new T.Group(), p=new Part();
  for(const s of [1,-1]){ p.poly(0,[V(1.05,.42,0),V(.5,-.08,0),V(-.5,-.08,0),V(-1.05,.42,0),V(0,.3,s*.4)]); p.poly(1,[V(1.05,.43,0),V(0,.31,s*.39),V(-1.05,.43,0),V(0,.12,0)]);
    p.poly(1,[V(-.52,.2,s*.02),V(0,.14,s*.13),V(0,1.12,0)]).poly(1,[V(.52,.2,s*.02),V(0,.14,s*.13),V(0,1.12,0)]); }
  p.poly(2,[V(0,1.1,0),V(0,1.42,0),V(-.32,1.26,0)],'#ef4444');
  g.add(p.mesh(M)); g.userData={h:1.4}; return g; };
function planeOf(o){ return (m,M)=>{ const g=new T.Group(), p=new Part();
  for(const s of [1,-1]){ p.poly(0,[V(1,0,0),V(-.7,.0,s*.05),V(-.7,.1,s*o.w*.5),V(.2,.045,s*o.w*.22)]); p.poly(0,[V(1,0,0),V(.2,.045,s*o.w*.22),V(-.7,.1,s*o.w*.5),V(-.75,.12,s*o.w)]);
    p.poly(1,[V(1,.012,0),V(-.7,.015,s*.05),V(-.7,.06,s*o.w*.27)]); p.poly(0,[V(1,0,0),V(-.7,0,s*.05),V(-.72,-.3,0)]);
    if(o.lets) p.poly(1,[V(-.42,.09,s*o.w*.82),V(-.75,.12,s*o.w),V(-.78,.36,s*o.w)]);
    if(o.fins) p.poly(1,[V(-.3,.05,s*.18),V(-.7,.06,s*.2),V(-.82,.42,s*.28)]); }
  if(o.fins) p.poly(2,[V(.55,.03,.07),V(.55,.03,-.07),V(.1,.05,-.09),V(.1,.05,.09)],'#7dd3fc').poly(2,[V(.55,.03,.07),V(.55,.03,-.07),V(.25,.17,0)],'#bae6fd').poly(2,[V(.1,.05,.09),V(.1,.05,-.09),V(.25,.17,0)],'#7dd3fc');
  g.add(p.mesh(M)); g.userData={h:.5}; return g; }; }
B.plane=planeOf({w:.62}); B.plane2=planeOf({w:.86,lets:1}); B.jet=planeOf({w:.68,fins:1});

const wheel=(p,x,z,r)=>{ const R=zz=>Array.from({length:10},(_,i)=>V(x+Math.cos(i*.628)*r,r+Math.sin(i*.628)*r,zz)); p.loft(2,[R(z-.06),R(z+.06)],'#1f2937'); p.disc(2,[x,r,z+Math.sign(z)*.066],[r*.5,0,0],[0,r*.5,0],'#e2e8f0',8); };
B.car=(m,M)=>{ const g=new T.Group(), p=new Part(), z=.36;
  p.prism(0,[[-.85,.16],[.85,.16],[.88,.48],[.45,.54],[-.85,.56]],-z,z); p.prism(1,[[-.6,.55],[.42,.53],[.18,.9],[-.42,.92]],-z*.86,z*.86);
  for(const s of [1,-1]){ p.poly(2,[V(-.48,.59,s*.32),V(-.12,.59,s*.32),V(-.12,.84,s*.32),V(-.38,.84,s*.32)],'#7dd3fc').poly(2,[V(-.05,.59,s*.32),V(.3,.58,s*.32),V(.15,.84,s*.32),V(-.05,.84,s*.32)],'#7dd3fc'); p.disc(2,[.885,.4,s*.22],[0,0,.07],[0,.07,0],'#fde047',8); wheel(p,.5,s*.37,.18); wheel(p,-.5,s*.37,.18); }
  p.poly(2,[V(.4,.57,.27),V(.4,.57,-.27),V(.21,.87,-.27),V(.21,.87,.27)],'#bae6fd');
  g.add(p.mesh(M)); g.userData={h:1}; return g; };
B.bus=(m,M)=>{ const g=new T.Group(), p=new Part(), z=.42;
  p.prism(0,[[-1.1,.18],[1.1,.18],[1.1,.62],[-1.1,.62]],-z,z); p.prism(1,[[-1.1,.62],[1.1,.62],[1.04,1.12],[-1.1,1.12]],-z,z); p.prism(0,[[-1.1,1.12],[1.04,1.12],[.98,1.2],[-1.05,1.2]],-z,z);
  for(const s of [1,-1]){ for(let i=0;i<4;i++) p.poly(2,[V(-1+i*.5,.7,s*.43),V(-.62+i*.5,.7,s*.43),V(-.62+i*.5,1.05,s*.43),V(-1+i*.5,1.05,s*.43)],'#7dd3fc'); p.disc(2,[1.108,.36,s*.28],[0,0,.07],[0,.07,0],'#fde047',8); wheel(p,.65,s*.43,.2); wheel(p,-.65,s*.43,.2); }
  p.poly(2,[V(1.108,.68,.34),V(1.108,.68,-.34),V(1.055,1.08,-.34),V(1.055,1.08,.34)],'#bae6fd'); g.add(p.mesh(M)); g.userData={h:1.25}; return g; };
function houseOf(o){ return (m,M)=>{ const g=new T.Group(), p=new Part(), w=o.w, d=o.d, h=o.h, r=o.r, e=.18;
  p.box(1,-d,0,-w,d,h,w);
  for(const s of [1,-1]){ p.poly(0,[V(-d-e,h-.1,s*(w+e)),V(d+e,h-.1,s*(w+e)),V(d+e,h+r,0),V(-d-e,h+r,0)]); p.poly(1,[V(s*d,h,w),V(s*d,h,-w),V(s*d,h+r-.08,0)]); }
  const f=d+.012; p.poly(2,[V(f,0,.17),V(f,0,-.17),V(f,.55,-.17),V(f,.55,.17)],'#92400e').disc(2,[f+.01,.27,.11],[0,0,.025],[0,.025,0],'#fde047',6);
  for(const s of [1,-1]) p.poly(2,[V(f,h*.45,s*w*.45),V(f,h*.45,s*w*.8),V(f,h*.8,s*w*.8),V(f,h*.8,s*w*.45)],'#fde68a').poly(2,[V(-.16,h*.4,s*(w+.012)),V(.16,h*.4,s*(w+.012)),V(.16,h*.78,s*(w+.012)),V(-.16,h*.78,s*(w+.012))],'#fde68a');
  if(o.ch) p.box(0,-d*.6,h+r*.3,w*.35,-d*.6+.22,h+r+.2,w*.35+.22); g.add(p.mesh(M)); g.userData={h:h+r}; return g; }; }
B.house=houseOf({w:.8,d:.65,h:.95,r:.75,ch:1}); B.house2=houseOf({w:.6,d:.6,h:.8,r:.95});

const stdBody=(fn,h,extra)=>(m,M)=>{ const g=new T.Group(), p=new Part(); fn(p); g.add(p.mesh(M)); g.userData=Object.assign({h},extra); return g; };
B.balloon=stdBody(p=>{ const a=.42,c=.5,q=(x,y,z)=>V(x,y+.5,z); const F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  for(const n of F){ const u=n[0]?[0,1,0]:[1,0,0], v=n[2]?[0,1,0]:[0,0,1], C=q(n[0]*c,n[1]*c,n[2]*c), k=(s,t)=>q(n[0]*a+u[0]*s*a+v[0]*t*a,n[1]*a+u[1]*s*a+v[1]*t*a,n[2]*a+u[2]*s*a+v[2]*t*a);
    p.poly(0,[C,k(-1,-1),k(1,-1)]).poly(1,[C,k(1,-1),k(1,1)]).poly(0,[C,k(1,1),k(-1,1)]).poly(1,[C,k(-1,1),k(-1,-1)]); } },1);
B.ball=stdBody(p=>{ const R=[]; for(let i=0;i<=8;i++){ const a=i/8*Math.PI; R.push(ringY(.48-Math.cos(a)*.48,Math.max(.01,Math.sin(a)*.48),12)); } p.loft(1,R.slice(0,5),null,false); p.loft(0,R.slice(4),null,false);
  const b=ringY(.45,.492,12),t=ringY(.51,.492,12); p.loft(2,[b,t],'#1f2937',false); p.disc(2,[.5,.48,0],[0,0,.13],[0,.13,0],'#1f2937',12).disc(2,[.51,.48,0],[0,0,.08],[0,.08,0],'#ffffff',12); },1);
B.giftbox=stdBody(p=>{ p.box(0,-.42,0,-.42,.42,.62,.42); p.box(0,-.47,.62,-.47,.47,.78,.47); for(const [a,b] of [[.08,.475],[.475,.08]]) p.box(2,-a,.0,-b,a,.785,b,'#f43f5e');
  for(const s of [1,-1]) p.poly(2,[V(0,.78,0),V(.08,1.05,s*.34),V(-.08,1.05,s*.34)],'#fb7185').poly(2,[V(0,.78,0),V(.1,.9,s*.4),V(.08,1.05,s*.34)],'#e11d48').poly(2,[V(0,.78,0),V(-.1,.9,s*.4),V(-.08,1.05,s*.34)],'#e11d48'); },1.05);
B.xmastree=stdBody(p=>{ p.box(2,-.09,0,-.09,.09,.28,.09,'#92400e'); [[.22,.68,.72],[.62,.54,.62],[1.0,.38,.6]].forEach(([y,r,h],i)=>{ for(let k=0;k<8;k++){ const a=k*Math.PI/4, b=a+Math.PI/4, R=k%2?r:r*.72, Q=k%2?r*.72:r; p.poly(k%2,[V(Math.cos(a)*R,y,Math.sin(a)*R),V(Math.cos(b)*Q,y,Math.sin(b)*Q),V(0,y+h,0)].map(v=>v),null); p.pos[1].length&&0; } });
  const c=['#ef4444','#facc15','#3b82f6','#f472b6']; for(let k=0;k<12;k++){ const lv=k%3,a=k*1.3; const r=[.6,.47,.32][lv], y=[.32,.72,1.1][lv]; p.loft(2,[ringY(y-.05,.01,5,0,Math.cos(a)*r,Math.sin(a)*r),ringY(y,.055,5,0,Math.cos(a)*r,Math.sin(a)*r),ringY(y+.05,.01,5,0,Math.cos(a)*r,Math.sin(a)*r)],c[k%4],false); }
  const s=[]; for(let i=0;i<10;i++){ const a=Math.PI/2+i*Math.PI/5,r=i%2?.07:.17; s.push([Math.cos(a)*r,1.7+Math.sin(a)*r]); } for(let i=0;i<10;i++){ const q=s[(i+1)%10]; p.poly(2,[V(.05,1.7,0),V(0,s[i][1],s[i][0]),V(0,q[1],q[0])],'#facc15').poly(2,[V(-.05,1.7,0),V(0,s[i][1],s[i][0]),V(0,q[1],q[0])],'#eab308'); } },1.8);
B.umbrella=stdBody(p=>{ for(let k=0;k<8;k++){ const a=k*Math.PI/4,b=a+Math.PI/4, P=(t,r,y)=>V(Math.cos(t)*r,y,Math.sin(t)*r); p.poly(k%2,[V(0,1.5,0),P(a,.5,1.34),P(b,.5,1.34)]).poly(k%2,[P(a,.5,1.34),P(a,.82,1.02),P(b,.82,1.02),P(b,.5,1.34)]); } p.box(2,-.025,.1,-.025,.025,1.62,.025,'#92400e'); p.box(2,-.025,.05,-.025,.2,.1,.025,'#92400e').box(2,.15,.05,-.025,.2,.22,.025,'#92400e'); },1.6,{spin:.5});
B.lantern=stdBody(p=>{ p.loft(0,[ringY(.12,.2),ringY(.28,.42),ringY(.62,.5),ringY(.96,.42),ringY(1.12,.2)]); p.loft(2,[ringY(.04,.2),ringY(.12,.2)],'#a16207').loft(2,[ringY(1.12,.2),ringY(1.2,.2)],'#a16207'); for(let i=0;i<4;i++) p.poly(2,[V(-.1+i*.06,.04,0),V(-.06+i*.06,.04,0),V(-.08+i*.07,-.3,0)],'#dc2626'); },1.2,{glow:1});
B.pumpkin=stdBody(p=>{ const R=(y,r)=>Array.from({length:16},(_,i)=>{ const a=i/16*Math.PI*2, q=r*(i%2?1:.86); return V(Math.cos(a)*q,y,Math.sin(a)*q); }); p.loft(0,[R(0,.3),R(.18,.52),R(.45,.58),R(.7,.46),R(.8,.16)]); p.box(2,-.06,.76,-.06,.06,1,.06,'#166534');
  for(const s of [1,-1]) p.poly(2,[V(.555,.44,s*.09),V(.53,.44,s*.27),V(.51,.6,s*.18)],'#7c2d12'); p.poly(2,[V(.53,.32,-.24),V(.525,.2,-.12),V(.52,.17,0),V(.525,.2,.12),V(.53,.32,.24),V(.555,.27,0)],'#7c2d12'); },1);
B.vase=stdBody(p=>{ p.loft(0,[ringY(0,.2),ringY(.25,.38),ringY(.5,.34),ringY(.7,.16),ringY(.82,.24)]); [['#f472b6',0,1.4,0],['#facc15',.22,1.22,.18],['#fb923c',-.1,1.24,-.26]].forEach(([c,x,y,z])=>{ p.poly(2,[V(0,.7,0),V(.03,.7,0),V(x,y,z)],'#16a34a'); for(let i=0;i<6;i++){ const a=i*1.047; p.poly(2,[V(x,y,z),V(x+Math.cos(a-.4)*.17,y+.05,z+Math.sin(a-.4)*.17),V(x+Math.cos(a)*.21,y+.08,z+Math.sin(a)*.21),V(x+Math.cos(a+.4)*.17,y+.05,z+Math.sin(a+.4)*.17)],c); } p.loft(2,[ringY(y+.02,.06,6,0,x,z),ringY(y+.08,.03,6,0,x,z)],'#7c2d12'); }); },1.5);
B.gem=stdBody(p=>{ p.loft(0,[ringY(.05,.01),ringY(.62,.48),ringY(.86,.32)],null); p.poly(1,ringY(.865,.3)); },1,{spin:1.2,float:1});
B.candy=stdBody(p=>{ const R=(x,r)=>ringX(x,.42,r,r,8); p.loft(0,[R(-.32,.1),R(-.24,.26),R(0,.34),R(.24,.26),R(.32,.1)]); for(const s of [1,-1]) for(let i=0;i<8;i++){ const a=i*.785,b=a+.785; p.poly(i%2,[V(s*.3,.42,0),V(s*.62,.42+Math.cos(a)*.26,Math.sin(a)*.26),V(s*(i%2?.6:.66),.42+Math.cos(b)*.26,Math.sin(b)*.26)]); } },.8,{spin:.6});
B.icecream=stdBody(p=>{ p.loft(1,[ringY(.05,.02),ringY(.8,.32)],null); p.loft(0,[ringY(.78,.38,10),ringY(.95,.42,10),ringY(1.15,.34,10),ringY(1.32,.14,10)]); const c=['#ef4444','#3b82f6','#22c55e','#facc15']; for(let i=0;i<12;i++){ const a=i*2.4,y=.96+(i%4)*.08,r=.43-(i%4)*.035; p.box(2,Math.cos(a)*r-.025,y,Math.sin(a)*r-.025,Math.cos(a)*r+.025,y+.07,Math.sin(a)*r+.025,c[i%4]); } },1.35);
B.carrot=stdBody(p=>{ p.loft(0,[ringY(.02,.02),ringY(.45,.17),ringY(.85,.26),ringY(.94,.16)]); for(let i=0;i<5;i++){ const a=i*1.256; p.poly(2,[V(0,.9,0),V(Math.cos(a)*.1,1.1,Math.sin(a)*.1),V(Math.cos(a)*.26,1.4,Math.sin(a)*.26),V(Math.cos(a+.5)*.12,1.15,Math.sin(a+.5)*.12)],i%2?'#16a34a':'#22c55e'); } },1.4);
B.apple=stdBody(p=>{ p.loft(0,[ringY(0,.18),ringY(.2,.4),ringY(.52,.48),ringY(.76,.36),ringY(.7,.08)]); p.box(2,-.03,.68,-.03,.03,.98,.03,'#7c2d12'); p.poly(2,[V(0,.88,0),V(.1,.98,.16),V(0,1.02,.36),V(-.08,.92,.18)],'#22c55e'); },1);
const cup=(p,fr)=>{ p.loft(0,[ringY(0,.3),ringY(.7,.42)],null,false); p.poly(0,ringY(.01,.3)); p.loft(1,[ringY(.7,.42),ringY(.62,.36)],null,false); for(const [a,b] of [[V(0,.56,.4),V(0,.56,.66)],[V(0,.56,.66),V(0,.2,.62)],[V(0,.2,.62),V(0,.16,.34)]]) p.poly(0,[V(-.05,a[1],a[2]),V(.05,a[1],a[2]),V(.05,b[1],b[2]),V(-.05,b[1],b[2])]); p.poly(2,ringY(.6,.36),fr); };
B.tea=stdBody(p=>cup(p,'#92400e'),.9,{steam:1}); B.beer=stdBody(p=>{ cup(p,'#fde68a'); for(let i=0;i<9;i++){ const a=i*.7,r=i<7?.24:.06; p.loft(1,[ringY(.62,.1,6,0,Math.cos(a)*r,Math.sin(a)*r),ringY(.76+(i%3)*.03,.12,6,0,Math.cos(a)*r,Math.sin(a)*r),ringY(.85+(i%3)*.03,.05,6,0,Math.cos(a)*r,Math.sin(a)*r)]); } },1);
B.pancake=stdBody(p=>{ for(let i=0;i<4;i++) p.loft(i%2,[ringY(.05+i*.14,.5,12),ringY(.1+i*.14,.55,12),ringY(.18+i*.14,.5,12)]); p.box(2,-.13,.61,-.13,.13,.72,.13,'#fde047'); p.loft(2,[ringY(0,.7,14),ringY(.05,.76,14)],'#e0f2fe'); },.8);
B.sandwich=stdBody(p=>{ const L=(k,y0,y1,s,c)=>p.loft(k,[[V(.55*s,y0,0),V(-.35*s,y0,.55*s),V(-.35*s,y0,-.55*s)],[V(.55*s,y1,0),V(-.35*s,y1,.55*s),V(-.35*s,y1,-.55*s)]],c); L(1,0,.16,1); L(2,.16,.22,1.1,'#22c55e'); L(2,.22,.3,1,'#ef4444'); L(2,.3,.35,1.08,'#fde047'); L(0,.35,.52,1); },.6);
B.pencil=stdBody(p=>{ p.loft(0,[ringY(.16,.15,6),ringY(1.15,.15,6)],null); p.loft(1,[ringY(1.15,.15,6),ringY(1.4,.05,6)]); p.loft(2,[ringY(1.4,.05,6),ringY(1.5,.005,6)],'#1f2937'); p.loft(2,[ringY(0,.15,6),ringY(.16,.15,6)],'#fb7185'); },1.5);
B.fan=stdBody(p=>{ const n=14; for(let i=0;i<n;i++){ const a=i/n*Math.PI,b=(i+1)/n*Math.PI,x=i%2?.09:-.09,y=-x, c=(t,r,xx)=>V(xx,.12+Math.sin(t)*r,Math.cos(t)*r); p.poly(i%2,[c(a,.18,x*.3),c(a,.95,x),c(b,.95,y),c(b,.18,y*.3)]); } p.box(2,-.05,0,-.1,.05,.14,.1,'#92400e'); },1.1,{sway:1});
B.accordion=stdBody(p=>{ for(let i=0;i<8;i++){ const x=-.6+i*.15, y0=i%2?.0:.0, a=i%2?.42:.05, b=i%2?.05:.42; p.poly(i%2,[V(x,a+y0,.45),V(x+.15,b,.45),V(x+.15,b,-.45),V(x,a+y0,-.45)]); } },.5,{stretch:1});
B.book=(m,M)=>{ const g=new T.Group(), wings=[1,-1].map(s=>{ const q=new Part(); q.poly(0,[V(-.5,0,0),V(.5,0,0),V(.5,0,s*.72),V(-.5,0,s*.72)]).poly(1,[V(-.46,.015,s*.02),V(.46,.015,s*.02),V(.46,.015,s*.68),V(-.46,.015,s*.68)]); for(let i=0;i<4;i++) q.poly(2,[V(-.3+i*.18,.03,s*.12),V(-.26+i*.18,.03,s*.12),V(-.26+i*.18,.03,s*.56),V(-.3+i*.18,.03,s*.56)],'#94a3b8'); const w=q.mesh(M); w.position.y=.25; g.add(w); return w; }); g.userData={wings,h:.7,fly:'book'}; return g; };

/* ---------- 2026-12 추가 작품 ---------- */
const eye=(p,x,y,z,r)=>{ for(const s of [1,-1]) p.disc(2,[x,y,s*z],[0,0,r],[0,r,0],'#1f2937',8).disc(2,[x+.008,y+r*.35,s*z+r*.3],[0,0,r*.35],[0,r*.35,0],'#ffffff',6); };
B.tulip=stdBody(p=>{ p.loft(2,[ringY(0,.05,6),ringY(.75,.04,6)],'#22a052'); for(const s of [1,-1]) p.poly(2,[V(0,.05,0),V(.06,.35,s*.14),V(0,.72,s*.34),V(-.06,.35,s*.12)],'#3cbf69'); for(let i=0;i<6;i++){ const a=i*1.047,q=(d,r,y)=>V(Math.cos(a+d)*r,y,Math.sin(a+d)*r); p.poly(i%2,[q(0,.05,.72),q(-.55,.3,.98),q(-.3,.31,1.22),q(0,.27,1.45),q(.3,.31,1.22),q(.55,.3,.98)]); } p.disc(2,[0,1.0,0],[.14,0,0],[0,0,.14],'#fde047'); },1.45,{sway:1});
B.strawberry=stdBody(p=>{ p.loft(0,[ringY(0,.05,10),ringY(.22,.27,10),ringY(.55,.45,10),ringY(.8,.4,10),ringY(.88,.12,10)]); for(let i=0;i<6;i++){ const a=i*1.047,q=(d,r,y)=>V(Math.cos(a+d)*r,y,Math.sin(a+d)*r); p.poly(1,[V(0,.92,0),q(-.35,.24,.93),q(0,.52,.82),q(.35,.24,.93)]); } p.loft(1,[ringY(.9,.04,5),ringY(1.06,.03,5)]); for(let i=0;i<20;i++){ const a=i*2.4,u=(i%4)/4,y=.26+u*.46,r=.31+Math.min(u,.62)*.24+.012,c=Math.cos(a),s=Math.sin(a); p.disc(2,[c*r,y,s*r],[-s*.022,0,c*.022],[c*.012,.036,s*.012],'#fde68a',6); } },1.05,{spin:.7});
B.leaf=stdBody(p=>{ const q=(u,s)=>{ const w=Math.sin(Math.PI*Math.min(1,u*1.05))*.34; return V(.1-Math.sin(u*2.6)*.22,.1+u*1.25,s*w); }; for(let i=0;i<7;i++){ const a=i/7,b=(i+1)/7,m=u=>{ const v=q(u,0); return V(v[0]+.07,v[1],0); }; for(const s of [1,-1]) p.poly(i%2,[m(a),q(a,s),q(b,s),m(b)]); } p.loft(1,[ringY(0,.035,5,0,.06,0),ringY(.16,.03,5,0,.12,0)]); },1.35,{sway:1});
B.ladybug=stdBody(p=>{ const D=(y,r)=>Array.from({length:12},(_,i)=>V(Math.cos(i*.5236)*r*1.15-.04,y,Math.sin(i*.5236)*r)); p.loft(0,[D(.1,.46),D(.3,.45),D(.48,.3),D(.55,.08)]); p.loft(1,[ringX(.36,.24,.17,.24,8),ringX(.56,.23,.13,.17,8),ringX(.62,.22,.04,.06,8)]); p.poly(2,[V(-.5,.32,.012),V(.28,.45,.012),V(.28,.45,-.012),V(-.5,.32,-.012)],'#1f2937'); p.box(2,-.42,.555,-.014,.2,.565,.014,'#1f2937'); for(const s of [1,-1]){ for(const [x,y,z] of [[.14,.47,.24],[-.24,.46,.24],[-.05,.34,.43]]) p.disc(2,[x,y+.03,s*z],[.085,0,0],[0,-.04,s*.075],'#1f2937',9); p.disc(2,[.605,.3,s*.08],[0,0,.05],[-.02,.05,0],'#ffffff',8).disc(2,[.615,.3,s*.08],[0,0,.026],[-.01,.026,0],'#111827',8); for(const x of [.2,-.05,-.3]) p.poly(2,[V(x+.03,.12,s*.4),V(x-.03,.12,s*.4),V(x,.0,s*.6)],'#1f2937'); p.poly(2,[V(.5,.34,s*.05),V(.53,.34,s*.07),V(.66,.52,s*.13)],'#1f2937'); } },.62);
const flutter=(o)=>(m,M)=>{ const g=new T.Group(), p=new Part(); o.body(p); g.add(p.mesh(M)); const wings=[1,-1].map(s=>{ const q=new Part(); o.wing(q,s); const w=q.mesh(M); w.position.set(0,o.y,s*.05); g.add(w); return w; }); g.userData={wings,h:o.h}; return g; };
B.butterfly=flutter({y:.4,h:.8,body:p=>{ p.loft(2,[ringX(-.36,.36,.02,.02),ringX(-.1,.4,.065,.065),ringX(.18,.42,.07,.07),ringX(.32,.44,.09,.09),ringX(.42,.44,.03,.03)],'#4c1d95'); p.eyes(.35,.47,.085,.025); for(const s of [1,-1]) p.poly(2,[V(.36,.5,s*.03),V(.38,.5,s*.05),V(.6,.74,s*.18)],'#4c1d95'); },
  wing:(q,s)=>{ q.poly(0,[V(.06,0,0),V(.52,.02,s*.42),V(.42,.04,s*.8),V(-.06,.03,s*.6)]).poly(1,[V(.0,0,0),V(-.06,.02,s*.58),V(-.42,.02,s*.6),V(-.56,.01,s*.26)]); q.disc(2,[.28,.045,s*.54],[.1,0,0],[0,0,.1],'#fde047').disc(2,[-.3,.03,s*.4],[.08,0,0],[0,0,.08],'#f9a8d4'); }});
B.bat=flutter({y:.46,h:.9,body:p=>{ p.loft(0,[ringX(-.3,.36,.03,.03),ringX(-.1,.4,.17,.16),ringX(.14,.44,.19,.18),ringX(.28,.46,.1,.1)]); for(const s of [1,-1]){ p.poly(0,[V(.1,.58,s*.05),V(.14,.56,s*.18),V(.08,.86,s*.17)]).poly(1,[V(.13,.58,s*.07),V(.155,.57,s*.16),V(.1,.78,s*.15)]); p.poly(2,[V(.28,.4,s*.02),V(.27,.4,s*.06),V(.29,.32,s*.04)],'#ffffff'); } eye(p,.27,.5,.075,.04); },
  wing:(q,s)=>{ const a=V(.2,.0,s*.06),b=V(.3,.05,s*.5),c=V(.12,.0,s*1.05),d=V(-.12,.0,s*.8),e=V(-.02,0,s*.62),f=V(-.24,0,s*.4),h=V(-.1,0,s*.1); q.poly(0,[a,b,e,h]).poly(0,[b,c,d,e]).poly(1,[h,e,f]); }});
B.owl=(m,M)=>{ const g=new T.Group(), p=new Part(); p.loft(0,[ringY(.04,.27,8,.39),ringY(.4,.37,8,.39),ringY(.8,.33,8,.39),ringY(1.02,.2,8,.39)]);
  for(const s of [1,-1]) p.poly(0,[V(.1,.95,s*.1),V(0,.9,s*.32),V(.05,1.22,s*.29)]); p.poly(1,[V(.345,.12,.12),V(.345,.12,-.12),V(.375,.4,-.17),V(.34,.62,0),V(.375,.4,.17)]);
  for(const s of [1,-1]) p.disc(2,[.335,.8,s*.14],[0,0,.14],[-.02,.14,0],'#fffbeb',12).disc(2,[.35,.8,s*.13],[0,0,.075],[-.01,.075,0],'#1f2937',10).disc(2,[.358,.83,s*.11],[0,0,.024],[0,.024,0],'#ffffff',6); p.poly(2,[V(.34,.76,.05),V(.34,.76,-.05),V(.45,.66,0)],'#f97316').poly(2,[V(.33,.62,0),V(.34,.76,.05),V(.45,.66,0)],'#ea580c');
  g.add(p.mesh(M)); const wings=[1,-1].map(s=>{ const q=new Part(); q.poly(0,[V(.16,0,0),V(-.18,0,0),V(-.16,-.5,s*.06),V(.04,-.56,s*.08)]); const w=q.mesh(M); w.position.set(0,.76,s*.33); g.add(w); return w; }); g.userData={wings,h:1.25,waddle:1}; return g; };
B.chick=(m,M)=>{ const g=new T.Group(), p=new Part(); p.loft(0,[ringY(.1,.16,8,.39),ringY(.3,.34,8,.39),ringY(.55,.36,8,.39),ringY(.8,.27,8,.39),ringY(.92,.08,8,.39)]);
  p.poly(1,[V(.3,.6,.08),V(.3,.6,-.08),V(.52,.55,0)]).poly(1,[V(.3,.5,.07),V(.3,.5,-.07),V(.52,.55,0)]); eye(p,.315,.68,.13,.045); for(const s of [1,-1]){ p.disc(2,[.33,.53,s*.19],[-.02,0,.05],[0,.035,0],'#fb923c'); p.poly(2,[V(.02,.12,s*.12),V(-.02,.12,s*.12),V(.02,.02,s*.12)],'#ea580c').poly(2,[V(-.04,.02,s*.12),V(.2,.02,s*.04),V(.22,.02,s*.13),V(.18,.02,s*.22)],'#ea580c'); } p.poly(0,[V(0,.9,.03),V(0,.9,-.03),V(-.1,1.06,0)]).poly(0,[V(.04,.9,.03),V(.04,.9,-.03),V(.06,1.04,0)]);
  g.add(p.mesh(M)); const wings=[1,-1].map(s=>{ const q=new Part(); q.poly(0,[V(.13,0,0),V(-.13,.02,0),V(-.24,-.22,s*.08),V(.02,-.2,s*.08)]); const w=q.mesh(M); w.position.set(0,.55,s*.33); g.add(w); return w; }); g.userData={wings,h:1,waddle:1}; return g; };
B.fish=stdBody(p=>{ p.loft(0,[ringX(.55,.42,.05,.03),ringX(.35,.43,.2,.12),ringX(.02,.43,.3,.17),ringX(-.3,.42,.16,.09),ringX(-.45,.42,.06,.03)]); for(const s of [1,-1]){ p.poly(1,[V(-.4,.42,0),V(-.88,.42+s*.34,.06),V(-.7,.42,0)]); p.poly(1,[V(.12,.36,s*.16),V(-.12,.34,s*.16),V(-.2,.2,s*.36)]); p.poly(2,[V(.14,.66,s*.09),V(.04,.68,s*.1),V(.02,.2,s*.11),V(.1,.2,s*.11)],'#fff7ed'); } p.poly(1,[V(.18,.68,0),V(-.2,.62,0),V(-.16,.86,0)]); p.eyes(.36,.5,.118,.045); },.9);
B.whale=stdBody(p=>{ p.loft(0,[ringX(.78,.42,.12,.14,8),ringX(.62,.45,.33,.32,8),ringX(.2,.46,.4,.4,8),ringX(-.3,.46,.27,.25,8),ringX(-.7,.56,.11,.09,8),ringX(-.84,.66,.05,.05,8)]); for(const s of [1,-1]){ p.poly(0,[V(-.74,.62,0),V(-.92,.7,0),V(-1.16,.9,s*.44),V(-.94,.84,s*.3)]); p.poly(0,[V(.3,.28,s*.36),V(.02,.26,s*.36),V(-.08,.08,s*.7)]); p.poly(1,[V(.74,.28,0),V(.72,.26,s*.17),V(.2,.1,s*.22),V(.1,.05,0)]); } p.eyes(.56,.5,.345,.045); for(let i=0;i<5;i++){ const a=i*1.257; p.poly(2,[V(.2,.84,0),V(.24,.84,.03),V(.2+Math.cos(a)*.14,1.18,Math.sin(a)*.14),V(.2+Math.cos(a)*.28,1.04,Math.sin(a)*.28)],'#9bdcf8'); } },1.2);
B.shark=stdBody(p=>{ p.loft(0,[ringX(.86,.42,.03,.04),ringX(.55,.42,.19,.18),ringX(.1,.42,.26,.23),ringX(-.4,.42,.14,.11),ringX(-.72,.44,.05,.04)]); p.poly(0,[V(.2,.66,0),V(-.16,.62,0),V(-.2,1.02,0)]); p.poly(0,[V(-.62,.46,0),V(-.74,.42,0),V(-1.06,.86,0)]).poly(0,[V(-.62,.42,0),V(-.74,.44,0),V(-.94,.16,0)]); for(const s of [1,-1]){ p.poly(0,[V(.26,.36,s*.2),V(0,.34,s*.2),V(-.12,.2,s*.56)]); for(const x of [.26,.32,.38]) p.poly(2,[V(x,.5,s*(.262-x*.1)),V(x+.02,.5,s*(.262-x*.1)),V(x+.01,.34,s*(.262-x*.1))],'#334155'); for(let i=0;i<3;i++) p.poly(2,[V(.52+i*.07,.33,s*(.165-i*.035)),V(.58+i*.07,.33,s*(.14-i*.035)),V(.55+i*.07,.26,s*(.14-i*.035))],'#ffffff'); } p.poly(1,[V(.8,.4,0),V(.5,.225,.1),V(.1,.155,.12),V(-.3,.28,0),V(.1,.155,-.12),V(.5,.225,-.1)]); p.eyes(.58,.48,.175,.035); },1);
B.submarine=stdBody(p=>{ p.loft(0,[ringX(.85,.42,.06,.06,10),ringX(.7,.42,.26,.26,10),ringX(.3,.42,.34,.34,10),ringX(-.45,.42,.32,.32,10),ringX(-.85,.42,.12,.12,10)]); p.prism(1,[[-.22,.7],[.3,.7],[.2,1.02],[-.14,1.02]],-.16,.16); p.box(2,.02,1.0,-.03,.08,1.34,.03,'#64748b').box(2,.02,1.28,-.03,.24,1.34,.03,'#64748b'); for(const s of [1,-1]){ for(const x of [.42,.08,-.26]) p.disc(2,[x,.46,s*.345],[.12,0,0],[0,.12,0],'#92400e',12).disc(2,[x,.46,s*.352],[.085,0,0],[0,.085,0],'#7dd3fc',12); p.poly(1,[V(-.6,.42,s*.25),V(-.84,.42,s*.12),V(-.95,.42,s*.5),V(-.74,.42,s*.5)]); } p.box(2,-.95,.4,-.03,-.85,.44,.03,'#92400e'); for(let i=0;i<4;i++){ const a=i*1.571+.4; p.poly(2,[V(-.95,.42,0),V(-.93,.42+Math.sin(a-.3)*.24,Math.cos(a-.3)*.24),V(-.97,.42+Math.sin(a+.3)*.24,Math.cos(a+.3)*.24)],'#ef4444'); } },1.35);
B.rocket=stdBody(p=>{ p.loft(1,[ringY(.25,.2,8),ringY(.5,.29,8),ringY(1.05,.29,8)],null); p.loft(0,[ringY(1.05,.29,8),ringY(1.35,.18,8),ringY(1.6,.01,8)]); p.loft(2,[ringY(.12,.17,8),ringY(.25,.13,8)],'#64748b'); for(let i=0;i<4;i++){ const a=i*1.571,c=Math.cos(a),s=Math.sin(a),n=.03; const q=(r,y,k)=>V(c*r-s*k,y,s*r+c*k); p.poly(0,[q(.26,.72,n),q(.24,.32,n),q(.56,.02,0)]).poly(0,[q(.26,.72,-n),q(.24,.32,-n),q(.56,.02,0)]); } p.disc(2,[.285,.82,0],[0,0,.13],[0,.13,0],'#475569',12).disc(2,[.292,.82,0],[0,0,.095],[0,.095,0],'#7dd3fc',12); for(let i=0;i<6;i++){ const a=i*1.047; p.poly(2,[V(0,-.12,0),V(Math.cos(a)*.12,.14,Math.sin(a)*.12),V(Math.cos(a+1.047)*.12,.14,Math.sin(a+1.047)*.12)],i%2?'#fb923c':'#fde047'); } },1.65);
B.crown=stdBody(p=>{ const n=16,P=(i,r,y)=>V(Math.cos(i/n*Math.PI*2)*r,y,Math.sin(i/n*Math.PI*2)*r); for(let i=0;i<n;i++){ p.poly(i%2,[P(i,.46,.0),P(i+1,.46,0),P(i+1,.52,i%2?.45:.85),P(i,.52,i%2?.85:.45)]); if(i%2) p.loft(2,[ringY(.83,.02,6,0,...[P(i,.52,0)[0],P(i,.52,0)[2]]),ringY(.89,.06,6,0,...[P(i,.52,0)[0],P(i,.52,0)[2]]),ringY(.95,.02,6,0,...[P(i,.52,0)[0],P(i,.52,0)[2]])],['#ef4444','#3b82f6','#22c55e','#a855f7'][(i>>1)%4]); } p.loft(1,[ringY(0,.475,16),ringY(.15,.49,16)],null,false); for(let i=0;i<8;i++){ const a=i*.7854,c=Math.cos(a),s=Math.sin(a); p.disc(2,[c*.5,.25,s*.5],[-s*.05,0,c*.05],[0,.05,0],i%2?'#ef4444':'#3b82f6',8); } },1,{spin:.8});

/* 접은 모양 그대로 쓰되 동작이 있는 것 */
const foldOpt={ shuriken:{center:1,bend:0,size:1.2,ud:{spinX:7,lift:.75}}, ddakji:{bend:0,size:1.1,ud:{flip:1}}, kite:{bend:.25,size:1.6,ud:{}}, cushion:{bend:.1,size:1.1,ud:{}}, cicada:{bend:.35,size:.95,ud:{}} };
function build(m,look={}){
  const front=look.front||m.front, M=matsFor(front,m.back,look.skin); let g;
  /* 앞면이 흰색에 가까운 작품은 색이 있는 뒷면을 몸 색으로 씁니다 (얼굴 동물의 접은 얼굴은 그대로) */
  const lt=h=>{ const c=new T.Color(h), q={}; c.getHSL(q,T.SRGBColorSpace); return q.l>.86||q.s<.08&&q.l>.6; }, sw=!look.front&&!look.skin&&!beastOpt[m.id]&&(m.id==='owl'||lt(m.front)&&!lt(m.back));
  if(B[m.id]) g=B[m.id](m,sw?[M[1],M[0],M[2]]:M);
  else { const o=foldOpt[m.id]||{}; g=folded(m,M,o); Object.assign(g.userData,o.ud); if(!o.center){ const p=new Part(); p.box(1,-.2,0,-.24,.12,.05,.24); g.children.forEach(c=>c.position.y=.05); if(!o.ud) g.add(p.mesh(M)); } }
  const root=new T.Group(); root.add(g); root.userData=Object.assign({body:g},g.userData); return root;
}
/* 움직임: 날개·꼬리·돌기 (마을과 완성 화면이 함께 씁니다) */
function animate(r,t,power=1){
  const u=r.userData, b=u.body;
  if(u.fly==='book'){ const a=.35+Math.sin(t*2.4)*.3; u.wings[0].rotation.x=-a; u.wings[1].rotation.x=a; }
  else if(u.wings){ const a=u.fold||u.waddle?Math.sin(t*3)*.12-.05+(power-1)*Math.sin(t*16)*.5:Math.sin(t*5*power)*.62+.12; u.wings[0].rotation.x=u.waddle?-Math.abs(a)-.1:-a; u.wings[1].rotation.x=u.waddle?Math.abs(a)+.1:a; }
  if(u.tail) u.tail.rotation.y=Math.sin(t*5)*.45;
  if(u.head) u.head.rotation.x=Math.sin(t*1.7)*.08;
  if(u.waddle) b.rotation.x=Math.sin(t*6)*.09;
  if(u.spin) b.rotation.y=t*u.spin;
  if(u.float) b.position.y=.25+Math.sin(t*2)*.1;
  if(u.spinX){ b.position.y=u.lift+Math.sin(t*2)*.12; b.rotation.x=t*u.spinX; }
  if(u.flip){ const c=(t*.45)%1, k=Math.min(1,c/.4); b.position.y=Math.sin(k*Math.PI)*.9+.55*(1-Math.abs(Math.cos(k*Math.PI)))*.3; b.rotation.y=k*Math.PI*2; }
  if(u.sway) b.rotation.x=Math.sin(t*2.6)*.22;
  if(u.stretch) b.scale.x=1+Math.sin(t*3)*.28;
}
function dispose(r){ r.traverse(o=>{ if(o.geometry) o.geometry.dispose(); const ms=[].concat(o.material||[]); ms.forEach(x=>{ if(x===texCache.accent||x===texCache.edge) return; if(x.map&&x.transparent) x.map.dispose(); x.dispose(); }); }); }
return {build,animate,Part,ringY,ringX,matsFor,dispose,grain,isFolded:id=>!B[id]};
})();

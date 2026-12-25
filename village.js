'use strict';
/* =====================================================================
   3D 종이 마을: 완성한 작품이 모여 사는 섬 + 완성 화면의 3D 무대
   ===================================================================== */
const Village=(()=>{
const T=THREE, A=Paper3D, TAU=Math.PI*2;
const LAKE={x:11.5,z:7.6,rx:6.2,rz:5}, ROAD={x:-2,z:-1,r:7.4}, MEADOW={x:-6.5,z:12.2,r:5.6};
/* 구역별 자리. 작품마다 자리가 정해져 있어서 언제 와도 같은 곳에 있습니다 */
const ZONES={
  meadow:{ids:['dog','cat','mouse','bear','bear2','pig','panda','horse','tiger','lion','elephant','giraffe','dino','penguin','fox','triceratops'],x:MEADOW.x,z:MEADOW.z,r:5},
  food:{ids:['icecream','melon','pizza','carrot','apple','pancake','tea','beer','sandwich','dumpling'],x:8.8,z:-10,r:4.4,stand:1},
  play:{ids:['ddakji','shuriken','shield','kabuto','ball','balloon'],x:-9.5,z:-13,r:3.7},
  town:{ids:['house','house2','fan','heart','ribbon','gem','bookmark','giftbox','vase','xmastree','santahat','pumpkin','candy','umbrella','lantern','envelope','pencil'],x:ROAD.x,z:ROAD.z,r:5.5},
  grove:{ids:['rabbit','chick','owl','koala'],x:2.2,z:14.4,r:2.6},
  garden:{ids:['tulip','strawberry','leaf','ladybug'],x:10.4,z:-1.6,r:2.3},
  hill:{ids:['rocket','crown','shirt','necktie'],x:-.8,z:-12.5,r:2.3},
  basic:{ids:['practice','pocket','book','letter3','accordion','cushion'],x:-15.2,z:-1.5,r:3.2}
};
const FLY={plane:[9,5.5,.42],plane2:[12.5,7.2,.34],jet:[15.5,8.8,.62],crane:[7.5,4.4,.3],bat:[11,6.3,.44],kite:0,cicada:0}, SWIM=['boat','swan','duck','fish'], SEA={whale:[25.5,.075,0],shark:[27,.13,2.2],submarine:[24.6,.1,4.2]}, DRIVE={car:[0,.3],bus:[Math.PI,.22]};
const SND={bird:['crane','swan','duck','penguin','cicada','chick','owl'],frog:['frog'],big:['lion','tiger','elephant','bear','dino','horse','triceratops'],small:['dog','cat','mouse','bear2','pig','panda','giraffe','fox','rabbit','koala'],engine:['car','bus','submarine'],splash:['boat','whale','shark','fish'],whoosh:['rocket','bat','butterfly','plane','plane2','jet','shuriken','kite']};
const SAY={dog:'멍멍!',cat:'야옹~',mouse:'찍찍!',bear:'어흥, 안녕!',bear2:'안녕! 난 아기 곰이야',pig:'꿀꿀!',panda:'대나무 좋아!',horse:'히히힝!',tiger:'어흥!',lion:'어흥! 나는 왕이야',elephant:'뿌우~!',giraffe:'높은 데가 좋아!',dino:'크아앙!',penguin:'뒤뚱뒤뚱!',frog:'개굴개굴!',swan:'우아하게~',duck:'꽥꽥!',crane:'훨훨~',cicada:'맴맴맴!',boat:'출발!',car:'빵빵!',bus:'다음 정거장이에요!',plane:'슈웅~!',plane2:'멀리멀리!',jet:'쌔애앵!',kite:'바람이 좋아!',icecream:'시원해!',tea:'따뜻해요',house:'들어오세요!',house2:'우리 집이야!',fox:'캥캥! 나 잡아 봐라!',rabbit:'깡충깡충!',chick:'삐약삐약!',owl:'부엉부엉~',koala:'졸려… 안아 줘!',triceratops:'쿵쿵! 내 뿔 멋지지?',tulip:'햇볕이 따뜻해~',strawberry:'새콤달콤!',leaf:'살랑살랑~',ladybug:'점이 몇 개게?',butterfly:'팔랑팔랑~',fish:'뻐끔뻐끔!',whale:'푸우우~!',shark:'난 착한 상어야!',submarine:'잠수 준비!',bat:'밤이 좋아!',rocket:'셋, 둘, 하나, 발사!',crown:'오늘은 네가 임금님!',necktie:'아빠 생각이 나요',shirt:'입어 볼래?'};
/* 작품 수에 따라 마을이 커집니다 */
const GIFTS=[[1,'🌼 꽃밭'],[3,'🌳 과일나무'],[6,'⛲ 분수'],[10,'🎡 풍차'],[15,'🌉 부두와 등대'],[20,'💡 가로등'],[30,'🌈 무지개'],[40,'🎈 열기구'],[50,'🏰 종이 성'],[65,'🎆 불꽃놀이'],[75,'🧚 반딧불 숲'],[85,'🏆 황금 학 동상']];

let R=null,dead=false,scene,cam,sun,hemi,fill,sea,actors=[],decor=null,night=0,nightT=0,host=null,ui=null,raf=0,last=0,clock=0,on=false,mode='';
const C={yaw:.55,pitch:.62,dist:34,tx:0,ty:.8,tz:0,gYaw:.55,gPitch:.62,gDist:34,follow:null,idle:0};
const skies={}; let quality=1, slow=0;

function renderer(){
  if(R||dead) return R;
  try{ R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false}); }catch(e){ dead=true; return null; }
  R.shadowMap.enabled=true; R.shadowMap.type=T.PCFShadowMap; R.outputColorSpace=T.SRGBColorSpace; R.toneMapping=T.NoToneMapping;
  R.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; return R;
}
function sky(a,b,c){ const k=document.createElement('canvas'); k.width=4; k.height=256; const g=k.getContext('2d'),q=g.createLinearGradient(0,0,0,256); q.addColorStop(0,a); q.addColorStop(.55,b); q.addColorStop(1,c); g.fillStyle=q; g.fillRect(0,0,4,256); const t=new T.CanvasTexture(k); t.colorSpace=T.SRGBColorSpace; return t; }
const mat=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.9,flatShading:true},o));
const rnd=(()=>{ let s=7; return ()=>{ s=(s*16807)%2147483647; return s/2147483647; }; })();
const inLake=(x,z,k=1)=>((x-LAKE.x)/LAKE.rx)**2+((z-LAKE.z)/LAKE.rz)**2<k;
const M2=()=>decorMats||(decorMats=A.matsFor('#7cc576','#f5efe0')); let decorMats=null;
function partMesh(fn,x=0,y=0,z=0,ry=0,s=1){ const p=new A.Part(); fn(p); const m=p.mesh(M2()); m.position.set(x,y,z); m.rotation.y=ry; m.scale.setScalar(s); return m; }

/* ---------- 섬 ---------- */
function ground(){
  const g=new T.Group(), edge=[], pos=[],col=[], c=new T.Color(), seg=72;
  for(let j=0;j<seg;j++){ const a=j/seg*TAU, r=21+Math.sin(a*3+1)*.9+Math.sin(a*7)*.45; edge.push([Math.cos(a)*r,Math.sin(a)*r]); }
  /* 바닥은 색지를 오려 겹겹이 붙인 것처럼 그립니다 */
  const N=2048,k=document.createElement('canvas'); k.width=k.height=N; const q=k.getContext('2d'), sc=N/46, X=v=>(v+23)*sc;
  const blob=(cx,cz,rx,rz,amp,n,ph)=>{ q.beginPath(); for(let i=0;i<=90;i++){ const a=i/90*TAU,w=1+Math.sin(a*n+ph)*amp+Math.sin(a*(n*2+1)+ph*2)*amp*.5; q.lineTo(X(cx+Math.cos(a)*rx*w),X(cz+Math.sin(a)*rz*w)); } q.closePath(); };
  const paper=(color,path)=>{ path(); q.shadowColor='rgba(70,50,20,.4)'; q.shadowBlur=12; q.shadowOffsetY=4; q.fillStyle='#fffdf5'; q.fill(); q.lineWidth=9; q.lineJoin='round'; q.strokeStyle='#fffdf5'; q.stroke(); q.shadowColor='transparent'; q.fillStyle=color; q.fill(); };
  q.fillStyle='#f6e2ac'; q.fillRect(0,0,N,N);
  paper('#8fd07a',()=>{ q.beginPath(); edge.forEach(e=>q.lineTo(X(e[0]*.93),X(e[1]*.93))); q.closePath(); });
  paper('#a9dd86',()=>blob(MEADOW.x,MEADOW.z,5.7,5.4,.05,5,1)); paper('#f6d9b4',()=>blob(8.8,-10,5.4,5.2,.05,5,2)); paper('#d9cff2',()=>blob(-9.5,-13,4.7,4.6,.05,4,.5)); paper('#bfe4e7',()=>blob(-15.2,-1.5,3.9,4,.06,4,3)); paper('#cdeaa0',()=>blob(2.2,14.4,3.2,3.1,.05,5,2)); paper('#f9cfdc',()=>blob(10.4,-1.6,3,2.8,.05,5,1)); paper('#c9dcf6',()=>blob(-.8,-12.5,2.9,2.6,.05,4,1)); paper('#f6e0a4',()=>blob(LAKE.x,LAKE.z,LAKE.rx*1.13,LAKE.rz*1.15,.025,5,1));
  paper('#e8dbc3',()=>{ q.beginPath(); q.arc(X(ROAD.x),X(ROAD.z),8.35*sc,0,TAU); q.closePath(); }); paper('#d3ebae',()=>blob(ROAD.x,ROAD.z,6.4,6.4,.012,6,0));
  for(let i=0;i<9000;i++){ q.fillStyle=i%2?'rgba(255,255,255,.07)':'rgba(70,90,30,.06)'; q.fillRect(rnd()*N,rnd()*N,2+rnd()*9,1.5); }
  const gt=new T.CanvasTexture(k); gt.colorSpace=T.SRGBColorSpace; gt.anisotropy=8; gt.flipY=false;
  const tp=[],tu=[]; for(let j=0;j<seg;j++) for(const v of [[0,0],edge[(j+1)%seg],edge[j]]){ tp.push(v[0],0,v[1]); tu.push((v[0]+23)/46,(v[1]+23)/46); }
  const tg=new T.BufferGeometry(); tg.setAttribute('position',new T.Float32BufferAttribute(tp,3)); tg.setAttribute('uv',new T.Float32BufferAttribute(tu,2)); tg.computeVertexNormals(); const tm=new T.Mesh(tg,new T.MeshStandardMaterial({map:gt,roughness:.95})); tm.receiveShadow=true; g.add(tm);
  for(let j=0;j<seg;j++){ const a=edge[j],b=edge[(j+1)%seg], w=[[a[0],0,a[1]],[b[0],0,b[1]],[b[0]*1.05,-1.2,b[1]*1.05],[a[0]*1.05,-1.2,a[1]*1.05]]; c.set(j%2?'#e6c98c':'#dcbc7c'); for(const u of [0,1,2,0,2,3]){ pos.push(...w[u]); col.push(c.r,c.g,c.b); } }
  const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(pos,3)); geo.setAttribute('color',new T.Float32BufferAttribute(col,3)); geo.computeVertexNormals();
  g.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide})));
  const w=new T.Mesh(new T.CircleGeometry(1,40),mat('#5cc3ea',{roughness:.35,flatShading:false})); w.rotation.x=-Math.PI/2; w.scale.set(LAKE.rx,LAKE.rz,1); w.position.set(LAKE.x,.03,LAKE.z); w.receiveShadow=true; g.add(w);
  for(let i=0;i<3;i++){ const r=new T.Mesh(new T.RingGeometry(.97,1,48),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.45,depthWrite:false})); r.rotation.x=-Math.PI/2; r.position.set(LAKE.x,.045+i*.004,LAKE.z); r.userData.rip=i/3; g.add(r); ripples.push(r); }
  for(const [x,z,s] of [[8.3,10.2,.62],[9.8,11,.5],[14.6,10.4,.55],[15.3,4.9,.6]]) g.add(partMesh(p=>{ const q=[]; for(let i=0;i<=9;i++){ const a=.35+i/9*5.6; q.push([Math.cos(a)*s,.075,Math.sin(a)*s]); } p.poly(2,[[0,.075,0],...q],'#3fa34d'); },x,0,z));
  sea=new T.Mesh(new T.CircleGeometry(120,48),mat('#4fb4e3',{roughness:.5,flatShading:false})); sea.rotation.x=-Math.PI/2; sea.position.y=-.85; g.add(sea);
  const foam=new T.Mesh(new T.RingGeometry(21.6,23.6,72),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.35,depthWrite:false})); foam.rotation.x=-Math.PI/2; foam.position.y=-.8; g.add(foam); foamM=foam;
  /* 길 위 점선 */
  const dash=new A.Part(); for(let i=0;i<30;i++){ const a=i/30*TAU,b=a+.08; dash.poly(2,[[Math.cos(a)*7.34,.02,Math.sin(a)*7.34],[Math.cos(b)*7.34,.02,Math.sin(b)*7.34],[Math.cos(b)*7.46,.02,Math.sin(b)*7.46],[Math.cos(a)*7.46,.02,Math.sin(a)*7.46]],'#ffffff'); } const dm=dash.mesh(M2(),false); dm.position.set(ROAD.x,0,ROAD.z); dm.castShadow=false; g.add(dm);
  return g;
}
let ripples=[],foamM=null,clouds=[],moving={};
const tree=(p,x,z,s,c)=>{ p.loft(2,[A.ringY(0,.13*s,5,0,x,z),A.ringY(.6*s,.1*s,5,0,x,z)],'#9a6a3c'); for(let i=0;i<3;i++) p.loft(2,[A.ringY((.45+i*.5)*s,(.72-i*.17)*s,7,i,x,z),A.ringY((1.2+i*.5)*s,.02,7,i,x,z)],c[i%c.length]); };
function freeSpot(x,z){ if(inLake(x,z,1.5)) return false; const d=Math.hypot(x-ROAD.x,z-ROAD.z); if(d<8.8) return false; for(const k of ['meadow','food','play','basic','grove','garden','hill']){ const q=ZONES[k]; if(Math.hypot(x-q.x,z-q.z)<q.r+.9) return false; } return Math.hypot(x,z)<18.6; }
function baseWorld(){
  scene=new T.Scene(); ripples=[]; clouds=[];
  skies.day=sky('#58b7ee','#bfe8fb','#fff6dd'); skies.night=sky('#0d1540','#2b2f72','#7a5a92'); scene.background=skies.day; scene.fog=new T.Fog('#d9f0f7',48,110);
  hemi=new T.HemisphereLight('#ffffff','#cfe3b0',1.75); scene.add(hemi);
  sun=new T.DirectionalLight('#fff1d6',2.1); sun.position.set(14,24,12); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:70}); sun.shadow.bias=-.0012; sun.shadow.normalBias=.09; scene.add(sun);
  scene.add(ground());
  const greens=[['#4fa85a','#5cb866','#6cc875'],['#3d9470','#4aa680','#5cb892'],['#7ab648','#8cc65a','#9ed66c']];
  scene.add(partMesh(p=>{ let n=0; for(let i=0;i<400&&n<34;i++){ const a=rnd()*TAU,r=9+rnd()*9.4,x=Math.cos(a)*r,z=Math.sin(a)*r; if(freeSpot(x,z)){ tree(p,x,z,.75+rnd()*.6,greens[n%3]); n++; } }
    for(let i=0;i<26;i++){ const a=rnd()*TAU,r=19.4+rnd()*.8,x=Math.cos(a)*r,z=Math.sin(a)*r,s=.2+rnd()*.35; p.loft(2,[A.ringY(0,s,5,i,x,z),A.ringY(s*.8,s*.6,5,i+.4,x,z),A.ringY(s*1.1,s*.1,5,i,x,z)],i%2?'#c9c3b8':'#b3aca0'); } }));
  for(let i=0;i<9;i++){ const g=partMesh(p=>{ for(const [x,y,r] of [[-1,0,.75],[0,.3,1.05],[1.1,0,.8],[.3,-.2,.9]]) p.loft(2,[A.ringY(y-r*.45,r*.7,7,x,x,0),A.ringY(y,r,7,x+.4,x,0),A.ringY(y+r*.6,r*.5,7,x,x,0)],'#ffffff'); },0,8+rnd()*6,0,0,1+rnd()*.9); g.castShadow=false; g.userData={a:i/9*TAU,r:29+rnd()*13,s:.012+rnd()*.015}; scene.add(g); clouds.push(g); }
  cam=new T.PerspectiveCamera(42,1,.5,170);
}
/* ---------- 작품 수에 따라 생기는 선물 ---------- */
let lamps=[],fire=null;
function buildDecor(n){
  if(decor){ scene.remove(decor); A.dispose(decor); decorMats=null; } decor=new T.Group(); moving={}; lamps=[]; fire=null; const has=k=>n>=GIFTS[k][0], add=m=>{ decor.add(m); return m; };
  if(has(0)) add(partMesh(p=>{ const cs=['#f472b6','#facc15','#ffffff','#a78bfa','#fb7185']; for(let i=0,k=0;i<600&&k<70;i++){ const a=rnd()*TAU,r=8.8+rnd()*9.8,x=Math.cos(a)*r,z=Math.sin(a)*r; if(inLake(x,z,1.4)||Math.hypot(x-ROAD.x,z-ROAD.z)<8.6) continue; k++; p.poly(2,[[x-.02,0,z],[x+.02,0,z],[x,.26,z]],'#3f9142'); for(let q=0;q<5;q++){ const b=q*1.257; p.poly(2,[[x,.27,z],[x+Math.cos(b-.5)*.1,.31,z+Math.sin(b-.5)*.1],[x+Math.cos(b)*.15,.33,z+Math.sin(b)*.15],[x+Math.cos(b+.5)*.1,.31,z+Math.sin(b+.5)*.1]],cs[k%5]); } } }));
  if(has(1)) add(partMesh(p=>{ for(const [x,z] of [[-12.4,7.4],[-1.2,17.4],[-12.6,14.6],[14.2,-4.6],[4.2,-14.8],[-4.2,-17]]){ p.loft(2,[A.ringY(0,.17,6,0,x,z),A.ringY(1,.13,6,0,x,z)],'#8b5e34'); p.loft(2,[A.ringY(.9,.55,8,0,x,z),A.ringY(1.45,1.05,8,.3,x,z),A.ringY(2.1,.85,8,0,x,z),A.ringY(2.55,.25,8,.3,x,z)],'#5fb85f'); for(let i=0;i<9;i++){ const a=i*2.4,y=1.3+(i%3)*.35,r=[1.02,.98,.86][i%3]; p.loft(2,[A.ringY(y-.11,.02,5,0,x+Math.cos(a)*r,z+Math.sin(a)*r),A.ringY(y,.12,5,0,x+Math.cos(a)*r,z+Math.sin(a)*r),A.ringY(y+.11,.02,5,0,x+Math.cos(a)*r,z+Math.sin(a)*r)],i%2?'#ef4444':'#fb923c',false); } } }));
  if(has(2)){ add(partMesh(p=>{ p.loft(2,[A.ringY(0,1.25,10),A.ringY(.36,1.3,10)],'#d8d3ea',false).loft(2,[A.ringY(.36,1.3,10),A.ringY(.36,1.08,10)],'#efecfa',false).loft(2,[A.ringY(.36,1.08,10),A.ringY(.1,1.05,10)],'#c5bfdd',false); p.poly(2,A.ringY(.26,1.08,10),'#67cdf0'); p.loft(2,[A.ringY(.2,.2,8),A.ringY(.95,.14,8),A.ringY(1.02,.52,8),A.ringY(1.12,.56,8)],'#d8d3ea'); p.poly(2,A.ringY(1.13,.5,8),'#67cdf0'); },ROAD.x,0,ROAD.z));
    const n2=40,g=new T.InstancedMesh(new T.OctahedronGeometry(.055),new T.MeshBasicMaterial({color:'#d8f5ff'}),n2); g.position.set(ROAD.x,1.1,ROAD.z); g.frustumCulled=false; add(g); moving.water=g; }
  if(has(3)){ add(partMesh(p=>{ p.loft(2,[A.ringY(0,.95,8),A.ringY(2.6,.6,8)],'#fbf3e3'); p.loft(2,[A.ringY(2.6,.75,8),A.ringY(3.5,.02,8)],'#e8674f'); p.poly(2,[[.96,0,.22],[.96,0,-.22],[.86,.8,-.2],[.86,.8,.2]],'#92400e'); },15.6,0,-2.4,-2.6)); const b=partMesh(p=>{ for(let i=0;i<4;i++){ const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a),q=(u,v,x=0)=>[x,u*s+v*c,u*c-v*s]; p.poly(i%2?1:2,[q(.1,0),q(1.75,.05,.02),q(1.75,.6,.12),q(.3,.45,.1)],'#fbbf77'); } p.disc(2,[.08,0,0],[0,0,.14],[0,.14,0],'#7c2d12',8); }); const h=new T.Group(); h.position.set(15.6,2.45,-2.4); h.rotation.y=-2.6; b.position.x=.9; h.add(b); add(h); moving.mill=b; }
  if(has(4)) add(partMesh(p=>{ for(let i=0;i<7;i++) p.box(2,5+i*.5,.12,7.2,5.42+i*.5,.2,8.3,i%2?'#c99a63':'#b98850'); for(const x of [5.1,6.6,8.2]) for(const z of [7.2,8.2]) p.box(2,x,0,z,x+.12,.5,z+.12,'#8b5e34'); const L=[17.6,9.8]; for(let i=0;i<4;i++) p.loft(2,[A.ringY(i*.75,.72-i*.09,9,0,...L),A.ringY(i*.75+.75,.63-i*.09,9,0,...L)],i%2?'#ffffff':'#ef5350'); p.loft(2,[A.ringY(3,.52,9,0,...L),A.ringY(3.1,.52,9,0,...L)],'#475569').loft(2,[A.ringY(3.1,.28,8,0,...L),A.ringY(3.6,.28,8,0,...L)],'#fff3a3').loft(2,[A.ringY(3.6,.42,8,0,...L),A.ringY(4,.02,8,0,...L)],'#ef5350'); }));
  if(has(5)){ const bulb=new T.MeshStandardMaterial({color:'#ffe9a8',emissive:'#ffc95c',emissiveIntensity:.1}); add(partMesh(p=>{ for(let i=0;i<10;i++){ const a=i/10*TAU+.2,x=ROAD.x+Math.cos(a)*8.6,z=ROAD.z+Math.sin(a)*8.6; p.box(2,x-.05,0,z-.05,x+.05,1.9,z+.05,'#51607a'); p.loft(2,[A.ringY(2.2,.26,6,0,x,z),A.ringY(2.4,.03,6,0,x,z)],'#51607a'); } })); for(let i=0;i<10;i++){ const a=i/10*TAU+.2,b=new T.Mesh(new T.OctahedronGeometry(.2),bulb); b.position.set(ROAD.x+Math.cos(a)*8.6,2.03,ROAD.z+Math.sin(a)*8.6); add(b); } lamps.push(bulb); for(let i=0;i<3;i++){ const a=i/3*TAU+.6,l=new T.PointLight('#ffc36b',0,15,1.4); l.position.set(ROAD.x+Math.cos(a)*6.5,2.6,ROAD.z+Math.sin(a)*6.5); add(l); lamps.push(l); } }
  if(has(6)){ const m=partMesh(p=>{ ['#ff7a7a','#ffb45c','#ffe56b','#7ad98a','#5fb7f5','#9b86f5'].forEach((c,i)=>{ const r0=13.4-i*.62,r1=r0-.62; for(let k=0;k<26;k++){ const a=k/26*Math.PI,b=(k+1)/26*Math.PI; p.poly(2,[[Math.cos(a)*r0,Math.sin(a)*r0,0],[Math.cos(b)*r0,Math.sin(b)*r0,0],[Math.cos(b)*r1,Math.sin(b)*r1,0],[Math.cos(a)*r1,Math.sin(a)*r1,0]],c); } }); },-7,-1.2,-20.5,.35); m.castShadow=false; add(m); }
  if(has(7)){ moving.air=[0,1].map(i=>add(partMesh(p=>{ const cs=i?['#60a5fa','#fef3c7']:['#f87171','#fff7ed'], Q=[[.35,-1.1],[1.05,-.2],[1.25,.6],[.9,1.35],[.1,1.7]]; for(let k=0;k<12;k++){ const a=k/12*TAU,b=(k+1)/12*TAU; for(let j=0;j<4;j++) p.poly(2,[[Math.cos(a)*Q[j][0],Q[j][1],Math.sin(a)*Q[j][0]],[Math.cos(b)*Q[j][0],Q[j][1],Math.sin(b)*Q[j][0]],[Math.cos(b)*Q[j+1][0],Q[j+1][1],Math.sin(b)*Q[j+1][0]],[Math.cos(a)*Q[j+1][0],Q[j+1][1],Math.sin(a)*Q[j+1][0]]],cs[k%2]); } p.box(2,-.3,-2.1,-.3,.3,-1.65,.3,'#b98850'); for(const [x,z] of [[.28,.28],[-.28,.28],[.28,-.28],[-.28,-.28]]) p.box(2,x-.015,-1.7,z-.015,x+.015,-1.05,z+.015,'#8b5e34'); }))); }
  if(has(8)) add(partMesh(p=>{ const w='#fdf0f5',r='#8b7fe0'; p.box(2,-2,0,-1.2,2,1.9,1.2,w); for(let i=0;i<7;i++) for(const z of [-1.2,.95]) p.box(2,-2+i*.62,1.9,z,-1.72+i*.62,2.2,z+.25,w); for(const [x,z,h,k] of [[-2,-1.2,3,.62],[2,-1.2,3,.62],[-2,1.2,2.7,.55],[2,1.2,2.7,.55],[0,-.3,4.1,.8]]) p.loft(2,[A.ringY(0,k,8,0,x,z),A.ringY(h,k,8,0,x,z)],w).loft(2,[A.ringY(h,k*1.3,8,0,x,z),A.ringY(h+k*2.2,.02,8,0,x,z)],r); p.poly(2,[[-.5,0,1.215],[.5,0,1.215],[.5,.85,1.215],[0,1.2,1.215],[-.5,.85,1.215]],'#92400e'); for(const x of [-1.2,1.2]) p.poly(2,[[x-.2,.9,1.215],[x+.2,.9,1.215],[x+.2,1.35,1.215],[x-.2,1.35,1.215]],'#fde68a'); },1.8,0,-16.8,0,1));
  if(has(9)){ const N=150,g=new T.InstancedMesh(new T.OctahedronGeometry(.13),new T.MeshBasicMaterial(),N); g.frustumCulled=false; for(let i=0;i<N;i++) g.setColorAt(i,new T.Color(['#ff6b6b','#ffe066','#74c0fc','#b197fc','#8ce99a'][Math.floor(i/30)])); add(g); fire=g; }
  if(has(10)){ const N=70,g=new T.InstancedMesh(new T.OctahedronGeometry(.075),new T.MeshBasicMaterial({color:'#f4ff8a'}),N); g.frustumCulled=false; add(g); moving.glow=g; }
  if(has(11)){ add(partMesh(p=>{ p.loft(2,[A.ringY(0,.8,8),A.ringY(.3,.8,8)],'#efe6d2').loft(2,[A.ringY(.3,.55,8),A.ringY(1.1,.45,8)],'#ffffff'); },5.6,0,4.9)); const c=A.build(MODELS.find(m=>m.id==='crane'),{front:'#ffc928'}); c.position.set(5.6,1.1,4.9); c.rotation.y=-.9; c.scale.setScalar(1.1); add(c); }
  scene.add(decor);
}

/* ---------- 작품을 마을에 놓기 ---------- */
function place(id,i,m,look){
  const root=A.build(m,look), a={id,m,root,t0:i*1.37,joy:0,kind:'still',look,label:m.name}; root.traverse(o=>o.userData.actor=a);
  if(look.gold){ const s=new T.InstancedMesh(new T.OctahedronGeometry(.06),new T.MeshBasicMaterial({color:'#ffd43b'}),7); s.frustumCulled=false; s.raycast=()=>{}; root.add(s); a.spark=s; }
  const zone=Object.values(ZONES).find(z=>z.ids.includes(id));
  if(FLY[id]!==undefined&&FLY[id]){ a.kind='fly'; a.f=FLY[id]; root.scale.setScalar(id==='crane'?1:1.15); }
  else if(id==='kite'){ a.kind='kite'; const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(36),3)); a.line=new T.Line(g,new T.LineBasicMaterial({color:'#ffffff'})); a.line.frustumCulled=false; scene.add(a.line); }
  else if(id==='cicada'){ a.kind='flit'; }
  else if(id==='butterfly'){ a.kind='flit'; a.at=[10.4,-1.6]; }
  else if(SEA[id]){ a.kind='sea'; a.f=SEA[id]; root.scale.setScalar(id==='whale'?1.9:1.4); }
  else if(SWIM.includes(id)){ a.kind='swim'; a.k=SWIM.indexOf(id); }
  else if(id==='frog'){ a.kind='pads'; a.i=0; a.u=0; }
  else if(DRIVE[id]){ a.kind='drive'; a.f=DRIVE[id]; root.scale.setScalar(.95); }
  else if(id.startsWith('w')&&m.custom){ const k=a.slot=i; root.position.set(-17+Math.floor(k/3)*1.5,0,5+(k%3)*1.5); root.rotation.y=-Math.PI/2+1.2; }
  else if(zone){ const n=zone.ids.length, k=zone.ids.indexOf(id); let r=zone.r*Math.sqrt((k+.6)/n), th=k*2.4;
    if(zone===ZONES.town){ r=k<2?4.6:k<8?3:5.1; th=k<2?[3.6,5.4][k]:k<8?(k-2)/6*TAU+.4:(k-8)/9*TAU+.1; if(k>=8){ const bad=[3.6,5.4]; for(const b of bad) if(Math.abs(((th-b+Math.PI*3)%TAU)-Math.PI)<.38) th=b+(((th-b+Math.PI*3)%TAU)-Math.PI<0?-.42:.42); } }
    root.position.set(zone.x+Math.cos(th)*r,0,zone.z+Math.sin(th)*r); root.rotation.y=Math.atan2(-(8-root.position.z*.2),9);
    if(zone===ZONES.meadow||zone===ZONES.grove){ a.kind='walk'; a.home=zone; a.speed=['mouse','horse','dog','cat','fox','rabbit'].includes(id)?1.1:.65; a.wait=rnd()*3; a.goal=null; }
    if(zone.stand){ const s=partMesh(p=>{ p.loft(2,[A.ringY(0,.5,8),A.ringY(.42,.5,8)],k%2?'#f59e8b':'#8bc5f5').loft(2,[A.ringY(.42,.66,8),A.ringY(.52,.66,8)],'#fffaf0'); }); s.userData.actor=a; s.position.copy(root.position); scene.add(s); a.stand=s; root.position.y=.52; } }
  a.face=a.kind==='still'&&(A.isFolded(id)||m.custom)&&id!=='shuriken'; /* 납작한 작품은 보는 쪽으로 돌아섭니다 */
  a.y0=root.position.y; scene.add(root); return a;
}
function clearActors(){ for(const a of actors){ scene.remove(a.root); A.dispose(a.root); if(a.stand){ scene.remove(a.stand); } if(a.line) scene.remove(a.line); } actors=[]; }
const faceTo=(o,dx,dz,k)=>{ const g=Math.atan2(-dz,dx); let d=((g-o.rotation.y+Math.PI)%TAU+TAU)%TAU-Math.PI; o.rotation.y+=d*k; };
const dummy=typeof THREE!=='undefined'?new T.Object3D():null;
function stepActor(a,dt,t){
  const r=a.root, k=t+a.t0; a.joy=Math.max(0,a.joy-dt*.7); let hop=a.joy>0?Math.abs(Math.sin(a.joy*Math.PI*3))*.7*a.joy:0;
  A.animate(r,k,1+a.joy);
  if(a.kind==='fly'){ const [R0,h,s]=a.f; a.u=(a.u||a.t0)+dt*s*(1+a.joy*1.6); const w=1+.14*Math.sin(a.u*2.3), x=Math.cos(a.u)*R0*w, z=Math.sin(a.u)*R0*.85*w; faceTo(r,x-r.position.x,z-r.position.z,.3); r.position.set(x,h+Math.sin(a.u*3)*.6,z); r.userData.body.rotation.x=a.id==='crane'||a.id==='bat'?.08:.38+a.joy*Math.PI*4*0; if(a.joy>0&&a.id!=='crane'&&a.id!=='bat') r.userData.body.rotation.x+=(1-a.joy)*TAU; }
  else if(a.kind==='kite'){ r.position.set(-9.5+Math.sin(k*.5)*1.6,5+Math.sin(k*.9)*.5+hop,-16.2+Math.cos(k*.4)); r.rotation.set(0,-.9+Math.sin(k*.7)*.2,Math.sin(k*1.1)*.18); const p=a.line.geometry.attributes.position; for(let i=0;i<12;i++){ const u=i/11; p.setXYZ(i,r.position.x*u-10.4*(1-u),(r.position.y+.8)*u-Math.sin(u*Math.PI)*.6+.05,r.position.z*u-14*(1-u)); } p.needsUpdate=true; }
  else if(a.kind==='flit'){ const s=k*.8; const [hx,hz]=a.at||[-11.6,8.6],lo=a.at?.9:0; r.position.set(hx+Math.cos(s)*(1.4+lo),2.6-lo+Math.sin(s*2.1)*.5+hop,hz+Math.sin(s*1.3)*1.4); r.rotation.y=-s; r.userData.body.rotation.z=a.at?.25:.35+Math.sin(k*38)*.05; }
  else if(a.kind==='sea'){ const [q,v,p0]=a.f; a.u=(a.u===undefined?p0:a.u)+dt*v*(1+a.joy*2); const x=Math.cos(a.u)*q,z=Math.sin(a.u)*q; faceTo(r,x-r.position.x,z-r.position.z,.3); const j=a.id==='submarine'?Math.sin(k*.35)*.45-.25:a.id==='whale'?Math.max(0,Math.sin(k*.5)-.55)*2.6:0; r.position.set(x,-1.15+j+Math.sin(k*1.7)*.06+hop,z); r.rotation.z=a.id==='whale'?Math.cos(k*.5)*(j>0?.35:.05):Math.sin(k*1.4)*.03; }
  else if(a.kind==='swim'){ a.u=(a.u||a.k*TAU/3)+dt*[.2,.16,.22,.3][a.k]*(1+a.joy*2.5); const q=[.66,.62,.3,.46][a.k], x=LAKE.x+Math.cos(a.u)*LAKE.rx*q, z=LAKE.z+Math.sin(a.u)*LAKE.rz*q; faceTo(r,x-r.position.x,z-r.position.z,.25); r.position.set(x,(a.id==='boat'?.1:-.02)+Math.sin(k*2)*.035+hop*.5+(a.id==='fish'?Math.max(0,Math.sin(k*.9)-.6)*3-.12:0),z); r.rotation.z=Math.sin(k*1.6)*(a.id==='boat'?.07:.03); }
  else if(a.kind==='pads'){ const P=[[8.3,10.2],[9.8,11],[8.6,12.9],[6.4,11.4]], n=P[a.i],m=P[(a.i+1)%4]; a.u+=dt*(a.joy>0?1.6:.55); if(a.u>1){ a.u=0; a.i=(a.i+1)%4; } const e=Math.max(0,(a.u-.55)/.45); r.position.set(n[0]+(m[0]-n[0])*e,.08+Math.sin(e*Math.PI)*1.1,n[1]+(m[1]-n[1])*e); faceTo(r,m[0]-n[0],m[1]-n[1],.12); const q=a.u<.55&&a.u>.42?.72:1; r.scale.set(1,q,1); r.rotation.z=e>0&&e<1?(.5-e)*.7:0; }
  else if(a.kind==='drive'){ a.u=(a.u===undefined?a.f[0]:a.u)+dt*a.f[1]*(1+a.joy*1.4); /* 앞차와 부딪히지 않게 */ for(const b of actors) if(b!==a&&b.kind==='drive'&&b.u!==undefined){ const d=(((b.u-a.u)%TAU)+TAU)%TAU; if(d<.42) a.u-=dt*a.f[1]*(1+a.joy*1.4); } r.position.set(ROAD.x+Math.cos(a.u)*ROAD.r,Math.abs(Math.sin(k*9))*.02+hop*.6,ROAD.z+Math.sin(a.u)*ROAD.r); r.rotation.y=-a.u-Math.PI/2; }
  else if(a.kind==='walk'){ if(a.wait>0){ a.wait-=dt; r.position.y=hop; } else { if(!a.goal){ const th=Math.random()*TAU,q=Math.sqrt(Math.random())*a.home.r; a.goal=[a.home.x+Math.cos(th)*q,a.home.z+Math.sin(th)*q]; a.life=9; } let dx=a.goal[0]-r.position.x,dz=a.goal[1]-r.position.z,d=Math.hypot(dx,dz); a.life-=dt; if(d<.15||a.life<0){ a.goal=null; a.wait=1+Math.random()*4; } else { for(const b of actors) if(b!==a&&b.kind==='walk'){ const ex=r.position.x-b.root.position.x,ez=r.position.z-b.root.position.z,e=Math.hypot(ex,ez); if(e<1.7&&e>.01){ dx+=ex/e*(1.7-e)*2.5; dz+=ez/e*(1.7-e)*2.5; } } d=Math.hypot(dx,dz)||1; r.position.x+=dx/d*a.speed*dt; r.position.z+=dz/d*a.speed*dt; faceTo(r,dx,dz,Math.min(1,dt*5)); r.position.y=Math.abs(Math.sin(k*7))*.09+hop; r.rotation.z=Math.sin(k*7)*.05; } } }
  else { if(a.face&&a.joy<=0) faceTo(r,Math.sin(C.yaw),Math.cos(C.yaw),Math.min(1,dt*3)); r.position.y=a.y0+hop; if(a.joy>0&&a.id!=='rocket') r.rotation.y+=dt*a.joy*6; if(!r.userData.spin&&!r.userData.sway&&a.id!=='house'&&a.id!=='house2') r.rotation.z=Math.sin(k*1.8)*.035; }
  if(a.id==='rocket'&&a.joy>0) r.position.y=a.y0+Math.sin(Math.min(1,(1-a.joy)*1.05)*Math.PI)*9;
  if(a.spark){ for(let i=0;i<7;i++){ const u=(k*.4+i/7)%1,q=i*2.1+k*.5; dummy.position.set(Math.cos(q)*.8,u*1.7,Math.sin(q)*.8); dummy.scale.setScalar(Math.sin(u*Math.PI)*1.2); dummy.updateMatrix(); a.spark.setMatrixAt(i,dummy.matrix); } a.spark.instanceMatrix.needsUpdate=true; }
}
/* 카메라 바로 앞을 가리는 구름·열기구는 잠깐 숨깁니다 */
const clearView=(p,d)=>!cam||cam.position.distanceTo(p)>d;
function stepWorld(dt){
  clock+=dt; const t=clock;
  for(const r of ripples){ const u=(t*.12+r.userData.rip)%1; r.scale.set(LAKE.rx*(.25+u*.73),LAKE.rz*(.25+u*.73),1); r.material.opacity=.4*(1-u); }
  if(foamM){ foamM.scale.setScalar(1+Math.sin(t*.8)*.012); }
  for(const c of clouds){ c.userData.a+=dt*c.userData.s; c.position.x=Math.cos(c.userData.a)*c.userData.r; c.position.z=Math.sin(c.userData.a)*c.userData.r; c.visible=clearView(c.position,20); }
  if(moving.mill) moving.mill.rotation.x=t*.9;
  if(moving.air) moving.air.forEach((g,i)=>{ const a=t*.05+i*2.6; g.position.set(Math.cos(a)*17,8.5+i*2+Math.sin(t*.5+i)*.5,Math.sin(a)*15); g.visible=clearView(g.position,11); });
  if(moving.water){ const w=moving.water; for(let i=0;i<w.count;i++){ const u=(t*.9+i/w.count*3)%1,a=i*2.4; dummy.position.set(Math.cos(a)*u*.85,.2+u*2.2-u*u*3.1,Math.sin(a)*u*.85); dummy.scale.setScalar(1); dummy.updateMatrix(); w.setMatrixAt(i,dummy.matrix); } w.instanceMatrix.needsUpdate=true; }
  if(moving.glow){ const w=moving.glow; for(let i=0;i<w.count;i++){ const a=i*2.4+Math.sin(t*.3+i)*.2,q=9+(i%10)*.95; dummy.position.set(Math.cos(a)*q,.8+(i%5)*.45+Math.sin(t*1.1+i)*.35,Math.sin(a)*q); dummy.scale.setScalar(Math.max(0,Math.sin(t*2+i*1.7))*(.55+night*.9)); dummy.updateMatrix(); w.setMatrixAt(i,dummy.matrix); } w.instanceMatrix.needsUpdate=true; }
  if(fire){ for(let i=0;i<fire.count;i++){ const b=Math.floor(i/30),u=(t*.38+b*.37)%1,cy=Math.floor(t*.38+b*.37),e=Math.max(0,(u-.25)/.75),j=i%30,y=1-2*(j+.5)/30,q=Math.sqrt(1-y*y),a=j*2.4,s=(1-(1-e)**3)*4.2; dummy.position.set(Math.sin(cy*2.3+b*1.9)*14+Math.cos(a)*q*s,(u<.25?u*4*13:13)+y*s-e*e*2,Math.cos(cy*1.7+b*2.3)*9-6+Math.sin(a)*q*s); dummy.scale.setScalar(u<.25?(j<2?1:0):1.6*(1-e)); dummy.updateMatrix(); fire.setMatrixAt(i,dummy.matrix); } fire.instanceMatrix.needsUpdate=true; }
  for(const a of actors) stepActor(a,dt,t);
  if(Math.abs(nightT-night)>.001){ night+=(nightT-night)*Math.min(1,dt*2.5); applyNight(); }
}
function applyNight(){ const n=night; scene.background=n>.5?skies.night:skies.day; hemi.intensity=1.75-n*1.05; hemi.color.set('#ffffff').lerp(new T.Color('#8fa2ff'),n); sun.intensity=2.1-n*1.45; sun.color.set('#fff1d6').lerp(new T.Color('#9db4ff'),n); scene.fog.color.set('#d9f0f7').lerp(new T.Color('#3a3a78'),n); for(const l of lamps) if(l.isLight) l.intensity=n*16; else l.emissiveIntensity=.1+n*1.6; for(const a of actors) if(a.root.userData.glow) a.root.traverse(o=>{ if(o.isMesh&&Array.isArray(o.material)){ o.material[0].emissive.set('#ff7a2e'); o.material[0].emissiveIntensity=n*.9; } }); }

/* ---------- 카메라 ---------- */
function stepCam(dt){
  const f=C.follow; let x=0,y=.8,z=.5; if(f){ x=f.root.position.x; y=f.root.position.y+(f.root.userData.h||1)*.5; z=f.root.position.z; } else if((C.idle+=dt)>6) C.gYaw+=dt*.05;
  scene.fog.near=C.dist+16; scene.fog.far=C.dist+85;
  const k=1-Math.exp(-dt*5); C.tx+=(x-C.tx)*k; C.ty+=(y-C.ty)*k; C.tz+=(z-C.tz)*k; C.yaw+=(C.gYaw-C.yaw)*k*1.6; C.pitch+=(C.gPitch-C.pitch)*k*1.6; C.dist+=(C.gDist-C.dist)*k;
  const c=Math.cos(C.pitch); cam.position.set(C.tx+Math.sin(C.yaw)*c*C.dist,Math.max(.5,C.ty+Math.sin(C.pitch)*C.dist),C.tz+Math.cos(C.yaw)*c*C.dist); cam.lookAt(C.tx,C.ty,C.tz);
}
const wide=()=>{ const r=host.getBoundingClientRect(), a=r.width/Math.max(1,r.height); return a>1.2?35:a>.8?44:62; };
function focus(a){ C.follow=a; C.idle=0; if(a){ if(a.kind==='walk'||a.kind==='still'){ let y=a.root.rotation.y+Math.PI/2+.5; if(a.face) y=C.gYaw; C.gYaw=C.yaw+((((y-C.yaw+Math.PI)%TAU)+TAU)%TAU-Math.PI); if(a.kind==='walk'){ a.goal=null; a.wait=4; } } C.gDist=a.kind==='fly'?10:7.5; C.gPitch=.42; } else { C.gDist=wide(); C.gPitch=.62; } bubble(a); }
let bubT=0;
function bubble(a){ const b=ui.bubble; if(!a){ b.classList.add('hidden'); return; } b.classList.remove('hidden'); b.innerHTML=''; const n=document.createElement('b'); n.textContent=a.label; const s=document.createElement('span'); s.textContent=SAY[a.id]||'안녕! 반가워'; b.append(n,s); if(!a.m.custom){ const k=document.createElement('button'); k.textContent='다시 접기'; k.className='pri'; k.onclick=()=>{ close(); startModel(a.m); }; b.append(k); } }
function greet(a){ a.joy=1; focus(a); const s=Object.keys(SND).find(k=>SND[k].includes(a.id)); Sfx.play(s||'boing'); say(a.label.replace(/\(.*?\)/g,'')+'. '+(SAY[a.id]||'')); }
function placeBubble(){ const a=C.follow; if(!a||ui.bubble.classList.contains('hidden')) return; const v=new T.Vector3(a.root.position.x,a.root.position.y+(a.root.userData.h||1)*a.root.scale.y+.35,a.root.position.z).project(cam), r=host.getBoundingClientRect(); ui.bubble.style.left=Math.max(80,Math.min(r.width-80,(v.x*.5+.5)*r.width))+'px'; ui.bubble.style.top=Math.max(150,(-v.y*.5+.5)*r.height)+'px'; }

/* ---------- 손가락 조작: 한 손가락 돌리기, 두 손가락 크게·작게 ---------- */
const ptr=new Map(); let moved=0,pinch=0;
function bind(el){
  el.addEventListener('pointerdown',e=>{ if(mode!=='village') return; try{ el.setPointerCapture(e.pointerId); }catch(_){} if(!ptr.size) moved=0; ptr.set(e.pointerId,[e.clientX,e.clientY]); C.idle=0; if(ptr.size===2){ const p=[...ptr.values()]; pinch=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]); moved=99; } });
  el.addEventListener('pointermove',e=>{ const p=ptr.get(e.pointerId); if(!p||mode!=='village') return; const dx=e.clientX-p[0],dy=e.clientY-p[1]; ptr.set(e.pointerId,[e.clientX,e.clientY]); C.idle=0;
    if(ptr.size===1){ moved+=Math.abs(dx)+Math.abs(dy); C.gYaw-=dx*.0065; C.gPitch=Math.max(.14,Math.min(1.35,C.gPitch+dy*.005)); }
    else { const q=[...ptr.values()],d=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]); if(pinch>0) C.gDist=Math.max(4,Math.min(70,C.gDist*pinch/Math.max(20,d))); pinch=d; } });
  const up=e=>{ if(!ptr.delete(e.pointerId)||mode!=='village') return; if(e.type==='pointerup'&&moved<10&&!ptr.size) tap(e); pinch=0; };
  el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{ if(mode!=='village') return; e.preventDefault(); C.idle=0; C.gDist=Math.max(4,Math.min(70,C.gDist*Math.exp(e.deltaY*.001))); },{passive:false});
}
function pickAt(cx,cy){ const r=host.getBoundingClientRect(), W=r.width,H=r.height; let best=null,bd=1e9; const v=new T.Vector3();
  /* 작은 손가락도 쉽게 누르게: 화면에서 가까운 작품을 고릅니다 */
  for(const a of actors){ const p=a.root.position; v.set(p.x,p.y+(a.root.userData.h||1)*.5,p.z).project(cam); if(v.z>1) continue; const x=(v.x*.5+.5)*W,y=(-v.y*.5+.5)*H, sz=Math.max(26,(a.root.userData.h||1)*.6*H/(2*Math.tan(.366)*cam.position.distanceTo(p))), d=Math.hypot(x-cx,y-cy)/sz; if(d<1.1&&d<bd){ bd=d; best=a; } } return best; }
function tap(e){ const r=host.getBoundingClientRect(), a=pickAt(e.clientX-r.left,e.clientY-r.top); if(a) greet(a); else if(C.follow) focus(null); }

/* ---------- 화면 크기·반복 ---------- */
function fit(h,c){ const r=h.getBoundingClientRect(), w=Math.max(50,r.width), q=Math.max(50,r.height), pr=Math.min(quality>.9?1.75:quality>.6?1.25:.9,window.devicePixelRatio||1); if(R._w!==w||R._h!==q||R._p!==pr){ R._w=w; R._h=q; R._p=pr; R.setPixelRatio(pr); R.setSize(w,q,false); } c.aspect=w/q; c.updateProjectionMatrix(); }
function adapt(ms){ if(ms>45) slow++; else slow=Math.max(0,slow-.5); if(slow>40&&quality>.5){ quality-=.3; slow=0; if(sun&&quality<.8){ sun.shadow.mapSize.set(1024,1024); if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } scene.traverse(o=>{ if(o.userData.edge) o.visible=false; }); } } }
function frame(now){ if(!on) return; raf=requestAnimationFrame(frame); const ms=now-last; last=now; if(document.hidden) return; adapt(ms); tick(Math.min(.05,ms/1000)); }
function tick(dt){ if(mode==='village'){ fit(host,cam); stepWorld(dt); stepCam(dt); placeBubble(); R.render(scene,cam); } else if(mode==='show') showTick(dt); }
function run(m){ mode=m; on=true; last=performance.now(); cancelAnimationFrame(raf); raf=requestAnimationFrame(frame); }
function stop(){ on=false; mode=''; cancelAnimationFrame(raf); ptr.clear(); }

/* ---------- 마을 열기 ---------- */
let bound=false,seen=0;
function open(h,u,list,opt={}){
  if(!renderer()) return false; host=h; ui=u; endShow(); if(!scene) baseWorld(); if(!bound){ bind(R.domElement); bound=true; } h.prepend(R.domElement);
  clearActors(); const n=list.filter(x=>!x.m.custom).length; let w=0; buildDecor(n); actors=list.map((x,i)=>place(x.id,x.m.custom?w++:i,x.m,x.look)); applyNight();
  C.follow=null; C.gDist=wide(); C.dist=C.gDist*1.5; C.gPitch=.62; C.idle=0; bubble(null); stepWorld(.016); run('village');
  if(opt.focus){ const a=actors.find(q=>q.id===opt.focus); if(a) setTimeout(()=>{ if(mode==='village') greet(a); },900); }
  return true;
}
function close(){ if(mode==='village') stop(); Voice.stop(); $('#village').classList.add('hidden'); }
function setNight(v){ nightT=v?1:0; }
function photo(){ if(!R||!scene) return; R.render(scene,cam); return R.domElement.toDataURL('image/png'); }

/* ---------- 완성 무대: 접은 종이가 부풀며 살아납니다 ---------- */
let S=null;
function show(h,m,look){
  if(!renderer()) return false; endShow(); h.append(R.domElement); const sc=new T.Scene(); sc.background=sky('#8fd3f7','#d9f2fc','#fff3d6');
  sc.add(new T.HemisphereLight('#ffffff','#e8d8b8',1.9)); const l=new T.DirectionalLight('#fff1d6',2.1); l.position.set(3,6,4); l.castShadow=true; l.shadow.mapSize.set(1024,1024); Object.assign(l.shadow.camera,{left:-3,right:3,top:3,bottom:-3}); l.shadow.bias=-.0008; l.shadow.normalBias=.02; sc.add(l);
  const disc=new T.Mesh(new T.CylinderGeometry(1.75,1.85,.16,10),mat('#fff8e6')); disc.position.y=-.08; disc.receiveShadow=true; sc.add(disc); const top=new T.Mesh(new T.CircleGeometry(1.55,10),mat('#a9dc84')); top.rotation.x=-Math.PI/2; top.position.y=.006; top.receiveShadow=true; sc.add(top);
  const r=A.build(m,look), hgt=r.userData.h||1.2, k=Math.min(1.35,1.9/Math.max(hgt,1)), pv=new T.Group(); r.scale.setScalar(k); pv.add(r); sc.add(pv);
  const N=60, cf=new T.InstancedMesh(new T.PlaneGeometry(.1,.14),new T.MeshBasicMaterial({side:T.DoubleSide}),N); cf.frustumCulled=false; for(let i=0;i<N;i++) cf.setColorAt(i,new T.Color(['#ff6b6b','#ffd43b','#69db7c','#4dabf7','#b197fc'][i%5])); sc.add(cf);
  const c=new T.PerspectiveCamera(36,1,.1,40); S={h,sc,r,pv,cf,c,t:0,k,hgt:hgt*k,flat:A.isFolded(m.id),fly:/^(plane|plane2|jet|crane|kite|cicada|bat|butterfly|rocket)$/.test(m.id)}; Sfx.play('alive'); run('show'); return true;
}
function showTick(dt){ const s=S; if(!s) return; s.t+=dt; fit(s.h,s.c); const t=s.t, u=Math.min(1,t/.9), e=u<1?1-Math.pow(2,-9*u)*Math.cos(u*9):1; s.r.scale.set(s.k*Math.max(.03,e),s.k,s.k*(1.15-.15*e)); A.animate(s.r,t,1); s.pv.rotation.y=-Math.PI/2+(s.flat?Math.sin(t*.9)*.6:.45+(t<1?0:(t-1)*.55)); s.pv.position.y=(s.fly?.55+Math.sin(t*2)*.12:0)+(t>1&&!s.fly?Math.abs(Math.sin(t*3.2))*.12*Math.max(0,1-(t%4)/1.2):0);
  for(let i=0;i<s.cf.count;i++){ const a=i*2.4,q=.4+(i%9)*.22,w=Math.max(0,t-.5); dummy.position.set(Math.cos(a)*q*Math.min(1.6,w*2.2),1+w*2.6*(1+(i%5)*.14)-w*w*1.25,Math.sin(a)*q*Math.min(1.6,w*2.2)); dummy.rotation.set(w*5+i,w*3+i,0); dummy.scale.setScalar(w>0&&dummy.position.y>-.4?1:0); dummy.updateMatrix(); s.cf.setMatrixAt(i,dummy.matrix); } s.cf.instanceMatrix.needsUpdate=true;
  const y=s.hgt*.5+(s.fly?.4:0); s.c.position.set(0,y+1.5,6.1); s.c.lookAt(0,y,0); R.render(s.sc,s.c); }
function endShow(){ if(mode==='show') stop(); if(S){ A.dispose(S.sc); S=null; } }
return {gl:renderer,fit,sky,halt:()=>{ endShow(); stop(); },open,close,show,endShow,setNight,photo,focus:()=>focus(null),greet:id=>{ const a=actors.find(q=>q.id===id); if(a) greet(a); },GIFTS,get mode(){return mode;},_:{tick,stop,C,get actors(){return actors;},get R(){return R;},pickAt,get S(){return S;},get cam(){return cam;}}};
})();

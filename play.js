'use strict';
/* =====================================================================
   접은 작품으로 하는 놀이: 비행기 멀리 날리기 · 개구리 뜀뛰기 · 딱지치기
   마을과 같은 3D 화면(렌더러)을 함께 씁니다.
   ===================================================================== */
const Play=(()=>{
const T=THREE, A=Paper3D, TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), ease=u=>u*u*(3-2*u);
const GAMES={
  plane:{name:'비행기 멀리 날리기',ids:['plane','plane2','jet','crane'],need:'종이비행기',unit:'m',line:'당겼다 놓으면 슈웅!'},
  frog:{name:'개구리 뜀뛰기',ids:['frog','rabbit','chick','fox'],need:'점프 개구리',unit:'칸',line:'꾹 눌렀다 떼면 폴짝!'},
  ddakji:{name:'딱지치기',ids:['ddakji'],need:'딱지',unit:'장',line:'초록 칸에 맞춰 탁!'}
};
let host,ui,cfg,sc,cam,g=null,raf=0,last=0,on=false,cur='',R=null,M=null,run=0;
const mats=()=>M||(M=A.matsFor('#7cc576','#f5efe0'));
const mesh=(fn,x=0,y=0,z=0,edge=true)=>{ const p=new A.Part(); fn(p); const m=p.mesh(mats(),edge); m.position.set(x,y,z); return m; };
const model=(id,k=1)=>{ const m=MODELS.find(q=>q.id===id), r=A.build(m,cfg.look(id)); r.scale.setScalar(k); return r; };
const rand=(a,b)=>a+Math.random()*(b-a);
const lam=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.9},o));
const hud=(t,s)=>{ ui.score.textContent=t; if(s!==undefined) ui.sub.textContent=s; };
function flash(t){ const e=ui.flash; e.textContent=t; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }

function stage(sky,fog){
  sc=new T.Scene(); sc.background=Village.sky(...sky); sc.fog=new T.Fog(fog,40,95); sc.add(new T.HemisphereLight('#ffffff','#dfe8c4',1.85));
  const l=new T.DirectionalLight('#fff1d6',2.1); l.position.set(-6,14,8); l.castShadow=true; l.shadow.mapSize.set(1024,1024); Object.assign(l.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:45}); l.shadow.bias=-.001; l.shadow.normalBias=.04; sc.add(l,l.target);
  sc.userData.sun=l; cam=new T.PerspectiveCamera(46,1,.1,160);
}
const sunAt=x=>{ const l=sc.userData.sun; l.position.x=x-6; l.target.position.x=x; };
/* 글자가 적힌 종이 팻말 */
function sign(text,color){ const c=document.createElement('canvas'); c.width=256; c.height=128; const q=c.getContext('2d'); q.fillStyle=color; q.fillRect(0,0,256,128); q.fillStyle='#fff'; q.font='900 72px Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif'; q.textAlign='center'; q.textBaseline='middle'; q.fillText(text,128,68); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
  const s=new T.Group(), b=new T.Mesh(new T.PlaneGeometry(1.5,.75),new T.MeshStandardMaterial({map:t,side:T.FrontSide,roughness:.9})); b.position.set(-.04,1.25,0); b.rotation.y=-Math.PI/2; s.add(b); s.add(mesh(p=>{ p.box(2,-.03,0,-.04,.03,1.65,.04,'#8b5e34'); p.box(1,0,.87,-.77,.03,1.64,.77); })); return s; }

/* ---------- 1. 비행기 ---------- */
function planeGame(id){
  stage(['#58b7ee','#bfe8fb','#fff6dd'],'#cfeefb');
  const L=320, me=model(id,id==='crane'?.8:1.05), pv=new T.Group(); pv.add(me); sc.add(pv);
  const gr=new T.Mesh(new T.PlaneGeometry(L+500,500),lam('#93d47c')); gr.rotation.x=-Math.PI/2; gr.position.set(L/2,0,0); gr.receiveShadow=true; sc.add(gr);
  sc.add(mesh(p=>{ for(let i=0;i<L/10;i++) p.poly(2,[[i*10,.02,-3.4],[i*10+10,.02,-3.4],[i*10+10,.02,3.4],[i*10,.02,3.4]],i%2?'#a9e08f':'#b9e8a0'); for(let i=1;i<=L/10;i++) p.poly(2,[[i*10-.08,.03,-3.4],[i*10+.08,.03,-3.4],[i*10+.08,.03,3.4],[i*10-.08,.03,3.4]],'#ffffff'); p.box(2,-1.2,0,-1,.6,.3,1,'#ffb86b'); },0,0,0,false)); sc.children[sc.children.length-1].castShadow=false;
  sc.add(mesh(p=>{ const G=['#4fa85a','#5cb866','#7ab648','#3d9470']; for(let i=0;i<150;i++){ const x=rand(-8,L),s=i%2?1:-1,z=s*rand(5.5,26),k=rand(.8,1.7),c=G[i%4]; p.loft(2,[A.ringY(0,.13*k,5,0,x,z),A.ringY(.6*k,.1*k,5,0,x,z)],'#9a6a3c'); for(let j=0;j<3;j++) p.loft(2,[A.ringY((.45+j*.5)*k,(.72-j*.17)*k,6,j,x,z),A.ringY((1.2+j*.5)*k,.02,6,j,x,z)],c); } },0,0,0,false));
  for(let i=1;i<=L/10;i++){ const s=sign(i*10+'m',['#ef5b5b','#f59e0b','#22a35a','#3b82f6','#8b5cf6'][i%5]); s.position.set(i*10,0,-3.9); sc.add(s); }
  const pals=cfg.done.filter(q=>['dog','cat','bear','bear2','pig','panda','horse','tiger','lion','elephant','giraffe','dino','penguin','fox','rabbit','koala','triceratops','chick','owl'].includes(q)).slice(0,9).map((q,i)=>{ const r=model(q); r.position.set(14+i*15,0,i%2?4.6:-5.4); r.rotation.y=(i%2?1:-1)*Math.PI/2; sc.add(r); return r; });
  const clouds=[]; for(let i=0;i<26;i++){ const c=mesh(p=>{ for(const [x,y,r] of [[-1,0,.75],[0,.3,1.05],[1.1,0,.8]]) p.loft(2,[A.ringY(y-r*.45,r*.7,7,x,x,0),A.ringY(y,r,7,x+.4,x,0),A.ringY(y+r*.6,r*.5,7,x,x,0)],'#ffffff'); },i*13,rand(9,15),(i%2?1:-1)*rand(7,20)); c.castShadow=false; sc.add(c); clouds.push(c); }
  if(cfg.best()>1){ const f=mesh(p=>{ p.box(2,-.05,0,-.05,.05,3,.05,'#8b5e34'); p.poly(2,[[0,3,0],[0,2.1,0],[0,2.55,1.3]],'#fbbf24'); },Math.min(L,cfg.best()),0,3.4); sc.add(f); }
  const sg=new T.OctahedronGeometry(.34), sm=new T.MeshStandardMaterial({color:'#ffd43b',emissive:'#ffb000',emissiveIntensity:.45,flatShading:true}), stars=[]; for(let i=0;i<34;i++){ const s=new T.Mesh(sg,sm); s.position.set(13+i*8.5+rand(-1.5,1.5),1.8+Math.abs(Math.sin(i*.55+.4))*7,0); sc.add(s); stars.push(s); }
  const band=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:'#b45309'})); band.frustumCulled=false; sc.add(band);
  const wind=new T.InstancedMesh(new T.SphereGeometry(.07,5,4),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.8}),24); wind.frustumCulled=false; sc.add(wind); const o=new T.Object3D(); let trail=[];
  const glide={plane:2.7,plane2:2.2,jet:3.1,crane:2.5}[id]||2.7, boost={plane:1,plane2:.95,jet:1.12,crane:.95}[id]||1;
  const s={mode:'ready',x:0,y:1.5,vx:0,vy:0,pull:0,ang:.36,puff:3,got:0,t:0,tilt:0}; let d0=null;
  hud('0m','당겼다가 놓으세요'); say('비행기를 뒤로 쭉 당겼다가 놓아 보세요!');
  const go=()=>{ s.mode='fly'; const v=(9+s.pull*12.5)*boost; s.vx=Math.cos(s.ang)*v; s.vy=Math.sin(s.ang)*v*.85; Sfx.play('whoosh'); ui.act.textContent='💨 바람 3번'; ui.act.classList.remove('hidden'); hud('0m','화면을 누르면 바람이 불어요'); };
  const puff=()=>{ if(s.mode!=='fly'||s.puff<=0) return; s.puff--; s.vy=Math.max(s.vy,0)+3.1; s.vx+=2.4; s.tilt=1; Sfx.play('whoosh'); ui.act.textContent=s.puff?`💨 바람 ${s.puff}번`:'바람 끝'; for(let i=0;i<10;i++) trail.push([s.x-1-Math.random(),s.y+rand(-.6,.4),rand(-.8,.8),1]); };
  return {
    down(e){ if(s.mode==='ready') d0=[e.x,e.y]; else puff(); },
    move(e){ if(!d0||s.mode!=='ready') return; const dx=d0[0]-e.x, dy=e.y-d0[1]; s.pull=clamp(Math.hypot(Math.max(0,dx),dy)/170,0,1); if(s.pull>.12) s.ang=clamp(.2+Math.max(0,dy)/170*.45,.16,.7); },
    up(){ if(!d0) return; d0=null; if(s.pull>.15) go(); else { s.pull=0; ui.sub.textContent='조금 더 길게 당겨 보세요'; } },
    act:puff,
    tick(dt){ s.t+=dt; A.animate(me,s.t,s.mode==='fly'?1.4:1); pals.forEach((r,i)=>{ A.animate(r,s.t+i,1); r.position.y=Math.abs(r.position.x-s.x)<9&&s.mode==='fly'?Math.abs(Math.sin(s.t*8+i))*.6:0; });
      if(s.mode==='fly'){ s.vy-=glide*dt; s.vx*=Math.exp(-.1*dt); s.x+=s.vx*dt; s.y+=s.vy*dt; s.tilt=Math.max(0,s.tilt-dt*1.6);
        for(const q of stars) if(q.visible&&Math.hypot(q.position.x-s.x,q.position.y-s.y)<1.75){ q.visible=false; s.got++; s.vx+=1.3; s.vy+=.9; Sfx.play('step'); flash('⭐'); }
        if(s.y<.32||s.x>L-2){ s.y=.32; s.mode='slide'; s.t2=0; Sfx.play('fold'); }
        hud(Math.round(s.x)+'m'); }
      else if(s.mode==='slide'){ s.t2+=dt; s.vx*=Math.exp(-4*dt); s.x+=s.vx*dt; hud(Math.round(s.x)+'m'); if(s.t2>1.1){ s.mode='end'; finish(Math.round(s.x),`별 ${s.got}개도 모았어요`); } }
      for(const q of stars) q.rotation.y=s.t*2+q.position.x;
      const px=s.x-(s.mode==='ready'?s.pull*1.5:0), py=s.y-(s.mode==='ready'?s.pull*.45:0); pv.position.set(px,py,0); pv.rotation.z=s.mode==='ready'?s.ang*s.pull:s.mode==='fly'?clamp(Math.atan2(s.vy,s.vx)*.9,-.5,.6):0; me.rotation.x=Math.sin(s.tilt*TAU)*.25;
      const b=band.geometry.attributes.position; band.visible=s.mode==='ready'; b.setXYZ(0,.6,1.4,.7); b.setXYZ(1,px-.7,py,0); b.setXYZ(2,.6,1.4,-.7); b.needsUpdate=true;
      if(s.mode==='fly'&&Math.random()<.5) trail.push([s.x-.9,s.y,rand(-.5,.5),.6]); trail=trail.filter(q=>(q[3]-=dt*1.1)>0).slice(-24); for(let i=0;i<24;i++){ const q=trail[i]; o.position.set(q?q[0]:0,q?q[1]:-9,q?q[2]:0); o.scale.setScalar(q?q[3]*1.5:0); o.updateMatrix(); wind.setMatrixAt(i,o.matrix); } wind.instanceMatrix.needsUpdate=true;
      const nar=cam.aspect<.8, k=1-Math.exp(-dt*6), tx=px-(nar?7:5.2), ty=Math.max(2.3,py+1.9), tz=nar?3.4:4.6; if(!s.c) s.c=[tx,ty,tz]; s.c[0]=tx; s.c[1]+=(ty-s.c[1])*k; s.c[2]=tz; cam.position.set(...s.c); cam.lookAt(px+3.6,py*.97+.1,-.4); sunAt(px); }
  ,s};
}

/* ---------- 2. 뜀뛰기 ---------- */
function frogGame(id){
  stage(['#7fd0ef','#d3f1fa','#fff3d6'],'#d6f0f5');
  const easy=cfg.easy, r=id==='frog'?.95:.8, me=model(id,r), pv=new T.Group(); pv.add(me); sc.add(pv);
  const water=new T.Mesh(new T.PlaneGeometry(400,160),lam('#58bfe6',{roughness:.35})); water.rotation.x=-Math.PI/2; water.receiveShadow=true; sc.add(water);
  const padG=(k)=>mesh(p=>{ const q=[]; for(let i=0;i<=12;i++){ const a=.32+i/12*5.65; q.push([Math.cos(a)*k,.1,Math.sin(a)*k]); } p.poly(2,[[0,.1,0],...q],'#3fae58'); p.loft(2,[q.map(v=>[v[0]*.94,.02,v[2]*.94]),q],'#2f8a45',false); for(let i=1;i<6;i++){ const a=.32+i/6*5.65; p.poly(2,[[0,.106,0],[Math.cos(a-.03)*k*.82,.106,Math.sin(a-.03)*k*.82],[Math.cos(a+.03)*k*.82,.106,Math.sin(a+.03)*k*.82]],'#64cf7c'); } });
  const kinds=[1.05,.9,.75].map(padG), flower=mesh(p=>{ for(let j=0;j<2;j++) for(let i=0;i<7;i++){ const a=i*.898+j*.45,c=Math.cos(a),s=Math.sin(a),q=.36-j*.1; p.poly(2,[[0,.06,0],[Math.cos(a-.4)*q*.6,.14+j*.06,Math.sin(a-.4)*q*.6],[c*q,.26+j*.12,s*q],[Math.cos(a+.4)*q*.6,.14+j*.06,Math.sin(a+.4)*q*.6]],j?'#fff0f6':'#ff9ec4'); } p.loft(2,[A.ringY(.1,.09,6),A.ringY(.2,.07,6)],'#ffd43b'); });
  const pads=[]; let px=0,pz=0;
  const add=()=>{ const n=pads.length, kind=n===0?0:easy?(n>25?1:0):n<6?0:n<20?1:2, rad=[1.05,.9,.75][kind]; if(n){ const a=clamp(rand(-.55,.55)-pz*.12,-.7,.7), d=n<4?2.6:rand(2.3,easy?3.7:clamp(3.2+n*.08,3.2,4.9)); px+=Math.cos(a)*d; pz+=Math.sin(a)*d; } const q=kinds[kind].clone(); q.position.set(px,0,pz); q.rotation.y=n*1.3; sc.add(q); const P={x:px,z:pz,r:rad,m:[q],bob:0}; pads.push(P);
    if(n&&n%5===0){ const f=flower.clone(); f.position.set(px+rand(-.4,.4),0,pz+(n%2?1:-1)*(rad+.7)); sc.add(f); P.m.push(f); }
    if(n&&n%10===0){ const s=sign(n+'칸',['#ef5b5b','#3b82f6','#8b5cf6'][(n/10)%3]); s.position.set(px,0,pz-rad-.7); sc.add(s); P.m.push(s); } };
  for(let i=0;i<9;i++) add();
  const ring=new T.Mesh(new T.RingGeometry(.2,.32,24),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.95,depthTest:false})); ring.rotation.x=-Math.PI/2; ring.renderOrder=5; ring.visible=false; sc.add(ring);
  const dots=Array.from({length:7},()=>{ const m=new T.Mesh(new T.SphereGeometry(.06,6,5),new T.MeshBasicMaterial({color:'#ffffff'})); m.visible=false; sc.add(m); return m; });
  const rip=new T.Mesh(new T.RingGeometry(.9,1,28),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,depthWrite:false})); rip.rotation.x=-Math.PI/2; rip.position.y=.03; rip.visible=false; sc.add(rip); let ru=1;
  const life0=easy?5:3, s={mode:'sit',i:0,ch:0,t:0,u:0,life:life0,perfect:0,x:0,z:0,yaw:0}, MINJ=1.2, SPAN=4.7;
  const hearts=()=>'❤️'.repeat(s.life)+'🤍'.repeat(life0-s.life); hud('0칸',hearts()); say('꾹 누르면 동그라미가 앞으로 가요. 연잎 위에 오면 손을 떼요!');
  ui.act.textContent='꾹 눌러 점프'; ui.act.classList.remove('hidden');
  const len=()=>MINJ+(1-Math.abs(1-(s.ch%2)))*SPAN;
  const jump=()=>{ const a=pads[s.i], b=pads[s.i+1], d=Math.hypot(b.x-a.x,b.z-a.z), l=len(), ok=Math.abs(l-d)<b.r*(easy?1.15:1), e=ok&&Math.abs(l-d)>b.r*.75?d+Math.sign(l-d)*b.r*.75:l; s.from=[s.x,s.z]; const sx=b.x-a.x, sz=b.z-a.z; s.to=[a.x+sx/d*e,a.z+sz/d*e]; s.ok=ok; s.best=Math.abs(l-d)<b.r*.3; s.h=.9+e*.32; s.mode='jump'; s.u=0; s.dur=.42+e*.06; ring.visible=false; dots.forEach(m=>m.visible=false); Sfx.play('boing'); };
  return {
    down(){ if(s.mode==='sit'){ s.mode='charge'; s.ch=0; Sfx.play('tap'); } }, move(){}, up(){ if(s.mode==='charge') jump(); }, act(){}, hold:true,
    tick(dt){ s.t+=dt; A.animate(me,s.t,1); const a=pads[s.i], b=pads[s.i+1]; let y=.1, sq=1; const face=Math.atan2(-(b.z-a.z),b.x-a.x); s.yaw+=(face-s.yaw)*Math.min(1,dt*8);
      if(s.mode==='charge'){ s.ch+=dt*(easy?.62:.95); const l=len(), d=Math.hypot(b.x-a.x,b.z-a.z), ux=(b.x-a.x)/d, uz=(b.z-a.z)/d, on=Math.abs(l-d)<b.r*(easy?1.1:.95); sq=.78; ring.visible=true; ring.position.set(a.x+ux*l,.16,a.z+uz*l); ring.material.color.set(on?'#ffe14d':'#ffffff'); ring.scale.setScalar(on?1.45:1); dots.forEach((m,i)=>{ const u=(i+1)/8; m.visible=true; m.position.set(s.x+(a.x+ux*l-s.x)*u,.2+Math.sin(u*Math.PI)*(.9+l*.32),s.z+(a.z+uz*l-s.z)*u); }); }
      else if(s.mode==='jump'){ s.u=Math.min(1,s.u+dt/s.dur); s.x=s.from[0]+(s.to[0]-s.from[0])*s.u; s.z=s.from[1]+(s.to[1]-s.from[1])*s.u; y=.1+Math.sin(s.u*Math.PI)*s.h; sq=1.12; pv.rotation.z=(.5-s.u)*.7;
        if(s.u>=1){ pv.rotation.z=0; ru=0; rip.position.set(s.x,.03,s.z); if(s.ok){ s.i++; s.mode='sit'; b.bob=1; add(); if(s.best){ s.perfect++; flash('딱 좋아요!'); Sfx.play('step'); } else Sfx.play(id==='frog'?'frog':'tap'); if(s.i%10===0){ flash(s.i+'칸!'); Sfx.play('win'); } hud(s.i+'칸',hearts()); if(s.i>3){ const o=pads[s.i-4]; o.m.forEach(m=>sc.remove(m)); } } else { s.mode='splash'; s.u=0; s.life--; hud(s.i+'칸',hearts()); Sfx.play('splash'); flash('풍덩!'); } } }
      else if(s.mode==='splash'){ s.u+=dt; y=s.u<.5?.1-s.u*2.2:-1; if(s.u>.95){ if(s.life<=0){ s.mode='end'; finish(s.i,s.perfect?`한가운데에 ${s.perfect}번 내려앉았어요`:'또 뛰어 볼까요?'); } else { s.x=a.x; s.z=a.z; s.mode='back'; s.u=0; } } }
      else if(s.mode==='back'){ s.u+=dt*2.6; y=.1-1.1*(1-Math.min(1,s.u))+Math.sin(Math.min(1,s.u)*Math.PI)*.5; if(s.u>=1){ s.mode='sit'; } }
      else if(s.mode==='end') y=.1, s.x=a.x, s.z=a.z;
      for(const p of pads.slice(Math.max(0,s.i-3))){ p.bob=Math.max(0,p.bob-dt*1.8); p.m[0].position.y=Math.sin(s.t*1.4+p.x)*.02-Math.sin(p.bob*Math.PI*2)*.1*p.bob; }
      if(ru<1){ ru+=dt*1.3; rip.visible=true; rip.scale.setScalar(.6+ru*2.2); rip.material.opacity=1-Math.min(1,ru); } else rip.visible=false;
      pv.position.set(s.x,y,s.z); pv.rotation.y=s.yaw; const k=Math.min(1,dt*9), q=me.scale.y/r; me.scale.y=r*(q+(sq-q)*k);
      const nar=cam.aspect<.8, tx=s.x-(nar?6.2:5), tz=s.z+(nar?3.4:4.6), ty=nar?6.4:4.8, w=1-Math.exp(-dt*4); if(!s.c) s.c=[tx,ty,tz,s.x+2,s.z]; s.c[0]+=(tx-s.c[0])*w; s.c[1]+=(ty-s.c[1])*w; s.c[2]+=(tz-s.c[2])*w; s.c[3]+=(s.x+2.2-s.c[3])*w; s.c[4]+=(s.z-s.c[4])*w; cam.position.set(s.c[0],s.c[1],s.c[2]); cam.lookAt(s.c[3],0,s.c[4]); sunAt(s.x); water.position.x=s.x; }
  ,s,pads};
}

/* ---------- 3. 딱지치기 ---------- */
function ddakjiGame(id){
  stage(['#ffd9a8','#fff0d2','#fff8ea'],'#fff0d2'); const easy=cfg.easy;
  const fl=new T.Mesh(new T.CircleGeometry(40,48),lam('#e2b77f')); fl.rotation.x=-Math.PI/2; fl.receiveShadow=true; sc.add(fl);
  sc.add(mesh(p=>{ p.poly(2,A.ringY(.012,3.3,40),'#fff6e2'); p.poly(2,A.ringY(.018,3.05,40),'#f2cf9c'); for(let i=0;i<70;i++){ const a=i*2.4,q=3.8+(i%11)*1.1,x=Math.cos(a)*q,z=Math.sin(a)*q,k=.05+(i%4)*.03; p.loft(2,[A.ringY(0,k,5,i,x,z),A.ringY(k,.01,5,i,x,z)],i%2?'#c99a63':'#d8d0c0'); } })); sc.children[sc.children.length-1].castShadow=false;
  const flat=(look)=>{ const m=MODELS.find(q=>q.id==='ddakji'), r=A.build(m,look), v=new T.Group(), w=new T.Group(); r.rotation.z=Math.PI/2; r.position.x=r.userData.h/2; w.add(r); const u=w.clone(); u.rotation.x=Math.PI; u.position.y=-.02; const box=new T.Mesh(new T.BoxGeometry(1.06,.1,1.06),lam(look.front||m.front)); box.castShadow=true; v.add(box); w.position.y=.05; u.position.y=-.05; v.add(w,u); v.scale.setScalar(1.35); return v; };
  const mine=flat(cfg.look('ddakji')), COL=['#3b82f6','#22c55e','#8b5cf6','#f59e0b','#ec4899','#06b6d4']; sc.add(mine); let foe=null;
  const palIds=[...cfg.done.filter(q=>['dog','cat','panda','fox','tiger','lion','rabbit','bear','koala','pig'].includes(q)),'dog','panda','fox','tiger','lion'].slice(0,5), pals=palIds.map((q,i)=>{ const r=model(q,.9); const a=-Math.PI/2+(i-2)*.52; r.position.set(Math.cos(a)*4.6,0,Math.sin(a)*4.2-.2); r.rotation.y=Math.atan2(r.position.z,-r.position.x); sc.add(r); return r; });
  const zone=new T.Mesh(new T.PlaneGeometry(1,1.9),new T.MeshBasicMaterial({color:'#34d36b',transparent:true,opacity:.65,depthTest:false})); zone.rotation.x=-Math.PI/2; zone.renderOrder=4; sc.add(zone);
  const aim=mesh(p=>{ p.poly(2,A.ringY(0,.34,20),'#ff4d4d'); p.poly(2,A.ringY(.004,.24,20),'#ffffff'); p.poly(2,A.ringY(.008,.13,20),'#ff4d4d'); },0,.4,0,false); aim.castShadow=false; sc.add(aim);
  const dust=new T.InstancedMesh(new T.SphereGeometry(.09,6,5),new T.MeshBasicMaterial({color:'#fff3da',transparent:true,opacity:.85}),16); dust.frustumCulled=false; sc.add(dust); const o=new T.Object3D(); let du=1,dx=0;
  const ALL=10, s={mode:'aim',n:ALL,win:0,t:0,p:0,u:0,z:.85,w:.5,row:0}; const stackX=[];
  const next=()=>{ if(foe) sc.remove(foe); foe=flat({front:COL[s.win%COL.length]}); foe.position.set(0,.09,0); foe.rotation.y=rand(-.15,.15); sc.add(foe); s.z=(Math.random()<.5?-1:1)*.78; s.w=easy?.78:clamp(.62-s.win*.035,.34,.62); zone.scale.x=s.w; zone.position.set(s.z,.2,0); s.drop=0; };
  next(); const left=()=>`남은 딱지치기 ${s.n}번`; hud('0장',left()); say('동그라미가 초록 칸에 오면 탁 눌러요!'); ui.act.textContent='탁!'; ui.act.classList.remove('hidden');
  return {
    down(){ if(s.mode!=='aim') return; s.mode='slam'; s.u=0; s.hit=s.ax; s.good=Math.abs(s.ax-s.z)<s.w/2+.12; aim.visible=false; Sfx.play('whoosh'); }, move(){}, up(){}, act(){}, hold:true,
    tick(dt){ s.t+=dt; pals.forEach((r,i)=>{ A.animate(r,s.t+i,1); r.position.y=s.mode==='flip'?Math.abs(Math.sin(s.t*8+i))*.5:0; });
      const v=easy?1.15:1.6+s.win*.12; if(s.mode==='aim'){ s.p+=dt*v; s.ax=Math.sin(s.p)*1.75; aim.visible=true; aim.position.set(s.ax,.32,0); zone.visible=true; zone.material.opacity=.45+Math.sin(s.t*6)*.2; mine.position.set(s.ax,2.4+Math.sin(s.t*3)*.05,.9); mine.rotation.set(.5,0,Math.sin(s.p)*.15); }
      else if(s.mode==='slam'){ s.u=Math.min(1,s.u+dt/.17); const k=s.u*s.u; mine.position.set(s.hit,2.4-(2.4-.27)*k,.9*(1-k)); mine.rotation.set(.5*(1-k),0,0); zone.visible=false; if(s.u>=1){ s.u=0; du=0; dx=s.hit; s.n--; Sfx.play('fold'); if(s.good){ s.mode='flip'; s.win++; s.row++; Sfx.play('boing'); flash(s.row>2?`${s.row}번 연속!`:'홀라당!'); setTimeout(()=>on&&Sfx.play('win'),350); } else { s.mode='miss'; s.row=0; flash('아까워요!'); Sfx.play('no'); } hud(s.win+'장',left()); } }
      else if(s.mode==='flip'){ s.u+=dt/1.15; const u=Math.min(1,s.u), q=Math.min(1,u/.62), side=-Math.sign(s.hit||1); foe.position.set(side*q*1.15,.09+Math.sin(q*Math.PI)*1.9,0); foe.rotation.z=-side*ease(q)*Math.PI; mine.position.set(s.hit*(1-ease(q)),.27-.18*q,0); cam.userData.sh=Math.max(0,.12-s.u*.4); if(s.u>1.15) after(); }
      else if(s.mode==='miss'){ s.u+=dt/.8; foe.rotation.x=Math.sin(s.u*22)*.12*Math.max(0,1-s.u*1.6); foe.position.y=.09+Math.abs(Math.sin(s.u*10))*.12*Math.max(0,1-s.u*1.8); mine.position.set(s.hit*(1+s.u*.3),.27,s.u*.5); if(s.u>1) after(); }
      if(du<1){ du+=dt*1.8; } for(let i=0;i<16;i++){ const a=i/16*TAU; o.position.set(dx+Math.cos(a)*(.7+du*1.5),.08+Math.sin(Math.min(1,du)*Math.PI)*.35,Math.sin(a)*(.7+du*1.5)); o.scale.setScalar(du<1?(1-du)*1.6:0); o.updateMatrix(); dust.setMatrixAt(i,o.matrix); } dust.instanceMatrix.needsUpdate=true;
      const nar=cam.aspect<.8, sh=(cam.userData.sh||0); cam.position.set(Math.sin(s.t*60)*sh,nar?6.6:4.7,nar?8.6:6.1); cam.lookAt(0,nar?.6:.55,-.5); }
  ,s};
  function after(){ if(s.n<=0){ s.mode='end'; finish(s.win,s.win>=8?'딱지 대장이에요!':s.win>=4?'솜씨가 좋아요!':'초록 칸을 잘 보고 눌러 보세요'); return; }
    if(s.good){ const w=foe; foe=null; w.scale.setScalar(.6); w.rotation.set(0,.2*s.win,0); w.position.set(-2.9+(s.win>5?.0:0)+(s.win%2)*.12,.05+(s.win-1)*.13,1.2); } next(); s.mode='aim'; }
}

/* ---------- 공통 ---------- */
const MAKE={plane:planeGame,frog:frogGame,ddakji:ddakjiGame};
function finish(score,line){ ui.act.classList.add('hidden'); const b=cfg.best(), rec=score>b; if(rec) cfg.save(score); const my=run;
  setTimeout(()=>{ if(!on||my!==run) return; Sfx.play(rec?'win':'gift'); const G=GAMES[cur]; ui.res.classList.remove('hidden'); ui.res.querySelector('b').textContent=`${score}${G.unit}!`; ui.res.querySelector('p').textContent=line; ui.res.querySelector('small').textContent=rec?'🏆 새 기록이에요!':`최고 기록 ${b}${G.unit}`; say(`${score}${G.unit==='m'?'미터':G.unit}! `+(rec?'새 기록이에요! ':'')+line+(/[.!?]$/.test(line)?'':'.')); },500); }
function clean(){ if(!sc) return; A.dispose(sc); if(sc.background&&sc.background.dispose) sc.background.dispose(); sc=null; M=null; }
function start(id){ clean(); run++; ui.res.classList.add('hidden'); ui.act.classList.add('hidden'); g=MAKE[cur](id); g.id=id; tick(.001); }
function tick(dt){ if(!g||!sc) return; Village.fit(host,cam); g.tick(dt); R.render(sc,cam); }
function frame(now){ if(!on) return; raf=requestAnimationFrame(frame); const d=Math.min(.05,(now-last)/1000); last=now; if(document.hidden) return; tick(Math.max(.001,d)); }
let bound=false;
function open(game,h,u,c){ Village.halt(); R=Village.gl(); if(!R) return false; host=h; ui=u; cfg=c; cur=game; h.prepend(R.domElement);
  if(!bound){ bound=true; let pid=null; const xy=e=>({x:e.clientX,y:e.clientY});
    const dn=e=>{ if(!on||pid!==null||!g||!ui.res.classList.contains('hidden')) return; pid=e.pointerId; try{ e.currentTarget.setPointerCapture(pid); }catch(_){} g.down(xy(e)); e.preventDefault(); }, mv=e=>{ if(on&&g&&e.pointerId===pid) g.move(xy(e)); }, up=e=>{ if(e.pointerId!==pid) return; pid=null; if(on&&g) g.up(xy(e)); };
    for(const el of [h,ui.act]){ el.addEventListener('pointerdown',e=>{ if(el===h&&e.target!==R.domElement&&e.target!==h) return; dn(e); }); el.addEventListener('pointermove',mv); el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up); } }
  on=true; start(c.id); last=performance.now(); cancelAnimationFrame(raf); raf=requestAnimationFrame(frame); return true; }
function close(){ on=false; run++; cancelAnimationFrame(raf); clean(); g=null; }
return {GAMES,open,close,again:()=>start(g.id),pick:id=>start(id),_:{tick,get g(){return g;},get on(){return on;},stop:()=>{ cancelAnimationFrame(raf); }}};
})();

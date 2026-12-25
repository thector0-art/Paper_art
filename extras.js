'use strict';
/* =====================================================================
   아이 정보 · 무늬 색종이 · 효과음 · 목소리
   ===================================================================== */
const KIDS={
  siwoo:{name:'시우',em:'🚀',color:'#2563eb',soft:'#dbeafe',kid:false,line:'도전 작품이 먼저 나와요',lv:[5,4,3],hi:'시우야, 오늘은 어떤 작품에 도전할까?'},
  yeonwoo:{name:'연우',em:'🦖',color:'#16a34a',soft:'#dcfce7',kid:true,line:'재미있는 작품이 먼저 나와요',lv:[2,1,3],hi:'연우야, 오늘은 무엇을 접어 볼까?'},
  rinwoo:{name:'린우',em:'🌷',color:'#db2777',soft:'#fce7f3',kid:true,line:'쉬운 작품이 먼저 나와요',lv:[1,2],hi:'린우야, 오늘은 무엇을 접어 볼까?'}
};

/* ---------- 무늬 색종이: 작품을 처음 완성할 때마다 한 장씩 받습니다 ---------- */
const mix=(c,d,k)=>{ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), a=p(c),b=p(d); return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')+')'; };
const star=(g,x,y,r,n=5)=>{ g.beginPath(); for(let i=0;i<n*2;i++){ const a=-Math.PI/2+i*Math.PI/n,q=i%2?r*.45:r; g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q); } g.closePath(); g.fill(); };
const heart=(g,x,y,r)=>{ g.beginPath(); g.moveTo(x,y+r); g.bezierCurveTo(x-r*1.6,y-r*.1,x-r*.8,y-r*1.2,x,y-r*.35); g.bezierCurveTo(x+r*.8,y-r*1.2,x+r*1.6,y-r*.1,x,y+r); g.fill(); };
const tile=(n,fn)=>{ const s=256/n; for(let i=0;i<n;i++) for(let j=0;j<n;j++) fn((i+.5)*s,(j+.5)*s,i,j,s); };
const SKINS=[
 {id:'dots',name:'물방울',d(g,c){ g.fillStyle='rgba(255,255,255,.85)'; tile(8,(x,y,i,j)=>{ g.beginPath(); g.arc(x+(j%2?8:-8),y,7,0,7); g.fill(); }); }},
 {id:'stripe',name:'줄무늬',d(g,c){ g.fillStyle='rgba(255,255,255,.55)'; for(let i=0;i<8;i++) g.fillRect(i*32,0,14,256); }},
 {id:'check',name:'체크',d(g,c){ g.fillStyle='rgba(255,255,255,.42)'; for(let i=0;i<8;i++){ g.fillRect(i*32,0,16,256); g.fillRect(0,i*32,256,16); } }},
 {id:'stars',name:'별',d(g,c){ tile(5,(x,y,i,j)=>{ g.fillStyle=(i+j)%2?'#fff7c2':'rgba(255,255,255,.9)'; star(g,x+(j%2?9:-9),y,(i+j)%2?14:9); }); }},
 {id:'hearts',name:'하트',d(g,c){ tile(6,(x,y,i,j)=>{ g.fillStyle=(i+j)%2?'rgba(255,255,255,.9)':'rgba(255,190,210,.95)'; heart(g,x+(j%2?7:-7),y,9); }); }},
 {id:'wave',name:'물결',d(g,c){ g.strokeStyle='rgba(255,255,255,.75)'; g.lineWidth=2.5; for(let j=0;j<=16;j++) for(let i=-1;i<9;i++) for(const r of [16,11,6]){ g.beginPath(); g.arc(i*32+(j%2?16:0),j*16+16,r,Math.PI,0); g.stroke(); } }},
 {id:'cherry',name:'벚꽃',d(g,c){ g.fillStyle=mix(c,'#ffffff',.55); g.fillRect(0,0,256,256); tile(4,(x,y,i,j)=>{ x+=j%2?14:-14; g.fillStyle='#fb7fa8'; for(let k=0;k<5;k++){ const a=k*1.257-1.57; g.beginPath(); g.ellipse(x+Math.cos(a)*11,y+Math.sin(a)*11,10,7,a,0,7); g.fill(); } g.fillStyle='#fff1a8'; g.beginPath(); g.arc(x,y,5,0,7); g.fill(); }); }},
 {id:'camo',name:'숲',d(g,c){ g.fillStyle='#5f8f3a'; g.fillRect(0,0,256,256); const cs=['#3f6b2a','#8fb35a','#c2a86b']; for(let i=0;i<34;i++){ g.fillStyle=cs[i%3]; g.beginPath(); g.ellipse((i*83)%256,(i*47)%256,18+(i*7)%18,10+(i*5)%10,i,0,7); g.fill(); } }},
 {id:'cloud',name:'구름',d(g,c){ g.fillStyle='#8fd0f5'; g.fillRect(0,0,256,256); g.fillStyle='#fff'; tile(3,(x,y,i,j)=>{ x+=j%2?18:-18; for(const [a,b,r] of [[-16,3,10],[0,-4,15],[17,3,11],[0,5,12]]){ g.beginPath(); g.arc(x+a,y+b,r,0,7); g.fill(); } }); }},
 {id:'rainbow',name:'무지개',d(g,c){ const q=g.createLinearGradient(0,0,256,256); ['#ff6b6b','#ffb04d','#ffe45c','#63d471','#4dabf7','#9775fa','#ff6b6b'].forEach((k,i)=>q.addColorStop(i/6,k)); g.fillStyle=q; g.fillRect(0,0,256,256); }},
 {id:'galaxy',name:'우주',d(g,c){ const q=g.createRadialGradient(150,100,10,128,128,190); q.addColorStop(0,'#8b5cf6'); q.addColorStop(.45,'#3730a3'); q.addColorStop(1,'#0f1136'); g.fillStyle=q; g.fillRect(0,0,256,256); for(let i=0;i<70;i++){ g.fillStyle=i%6?'#fff':'#ffe58a'; if(i%9) g.fillRect((i*97)%256,(i*61)%256,2+i%2,2+i%2); else star(g,(i*97)%256,(i*61)%256,7,4); } }},
 {id:'gold',name:'황금',d(g,c){ g.fillStyle='#e8b53a'; g.fillRect(0,0,256,256); for(let i=0;i<150;i++){ g.fillStyle=i%2?'rgba(255,240,170,.35)':'rgba(170,110,10,.18)'; g.save(); g.translate((i*71)%256,(i*113)%256); g.rotate(i); g.fillRect(-14,-6,28,12); g.restore(); } }}
];
const SKIN_BY={}; SKINS.forEach(s=>SKIN_BY[s.id]=s);
const skinCache={};
function skinCanvas(id,front){ const k=id+front; if(skinCache[k]) return skinCache[k];
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle=front; g.fillRect(0,0,256,256); if(SKIN_BY[id]) SKIN_BY[id].d(g,front); return skinCache[k]=c; }

/* ---------- 효과음 (파일 없이 바로 만드는 소리) ---------- */
const Sfx=(()=>{
  let ac=null,out=null,last=0; const S={on:true};
  function ctx(){ if(!ac){ const A=window.AudioContext||window.webkitAudioContext; if(!A) return null; ac=new A(); out=ac.createGain(); out.gain.value=.5; out.connect(ac.destination); } if(ac.state==='suspended') ac.resume(); return ac; }
  function tone(f,at,d,o={}){ const c=ctx(); if(!c) return; const t=c.currentTime+at,u=c.createOscillator(),v=c.createGain(); u.type=o.type||'sine'; u.frequency.setValueAtTime(f,t); if(o.to) u.frequency.exponentialRampToValueAtTime(o.to,t+d);
    v.gain.setValueAtTime(.0001,t); v.gain.exponentialRampToValueAtTime(o.v||.25,t+.015); v.gain.exponentialRampToValueAtTime(.0001,t+d); u.connect(v); v.connect(out); u.start(t); u.stop(t+d+.05); }
  function rustle(at,d,v,f){ const c=ctx(); if(!c) return; const n=Math.floor(c.sampleRate*d),b=c.createBuffer(1,n,c.sampleRate),q=b.getChannelData(0); let k=0;
    for(let i=0;i<n;i++){ if(Math.random()<.02) k=.3+Math.random()*.7; k*=.997; q[i]=(Math.random()*2-1)*k*Math.sin(i/n*Math.PI); }
    const s=c.createBufferSource(),h=c.createBiquadFilter(),g=c.createGain(); s.buffer=b; h.type='bandpass'; h.frequency.value=f||3400; h.Q.value=.6; g.gain.value=v||.5; s.connect(h); h.connect(g); g.connect(out); s.start(c.currentTime+at); }
  const P={
    grab:()=>rustle(0,.12,.3,4200), fold:()=>{ rustle(0,.28,.7); tone(180,.2,.09,{type:'triangle',v:.12,to:110}); }, flip:()=>rustle(0,.4,.6,2400), step:()=>{ tone(784,0,.14,{v:.13}); tone(1175,.08,.2,{v:.12}); },
    no:()=>tone(220,0,.18,{type:'triangle',v:.16,to:160}), tap:()=>tone(620,0,.07,{v:.12,to:820}),
    win:()=>{ [523,659,784,1047].forEach((f,i)=>{ tone(f,i*.11,.32,{type:'triangle',v:.2}); tone(f*2,i*.11,.2,{v:.06}); }); tone(1319,.5,.6,{v:.14}); }, alive:()=>{ tone(300,0,.45,{to:1300,v:.16}); [1568,1976,2349].forEach((f,i)=>tone(f,.35+i*.08,.3,{v:.08})); },
    gift:()=>[1047,1319,1568,2093].forEach((f,i)=>tone(f,i*.07,.25,{v:.12})),
    bird:()=>{ tone(1800,0,.09,{to:2600,v:.12}); tone(2000,.13,.12,{to:2900,v:.12}); }, frog:()=>{ for(const t of [0,.17]) tone(170,t,.13,{type:'sawtooth',v:.12,to:240}); }, big:()=>tone(150,0,.5,{type:'sawtooth',v:.1,to:95}),
    small:()=>{ tone(880,0,.1,{type:'triangle',v:.15,to:1250}); tone(980,.13,.12,{type:'triangle',v:.13,to:760}); }, engine:()=>{ tone(440,0,.16,{type:'square',v:.06}); tone(440,.22,.22,{type:'square',v:.06}); }, splash:()=>rustle(0,.45,.6,1100), whoosh:()=>rustle(0,.6,.5,900), boing:()=>tone(240,0,.3,{v:.2,to:680})
  };
  S.play=n=>{ if(!S.on||!P[n]) return; const now=performance.now(); if(now-last<35) return; last=now; try{ P[n](); }catch(e){} };
  return S;
})();

/* ---------- 목소리: 한 문장씩 차례로, 구글 한국어 목소리 먼저 (다른 게임과 같은 방식) ---------- */
const Voice=(()=>{
  const ok='speechSynthesis' in window, keep=[]; let gen=0,timer=0,list=[],unlocked=false;
  const load=()=>{ try{ list=speechSynthesis.getVoices()||[]; }catch(e){} };
  if(ok){ load(); speechSynthesis.onvoiceschanged=load; const un=()=>{ if(unlocked) return; unlocked=true; if(speechSynthesis.speaking||speechSynthesis.pending) return; try{ const u=new SpeechSynthesisUtterance(' '); u.volume=0; speechSynthesis.speak(u); }catch(e){} }; window.addEventListener('pointerdown',un,{once:true}); }
  const pick=()=>{ const c=list.filter(v=>/^ko/i.test(v.lang)); const sc=v=>(/^ko[-_]kr$/i.test(v.lang)?8:0)+(/google/i.test(v.name)?4:0)+(/한국|korean|yuna|heami|sunhi/i.test(v.name)?2:0)+(v.localService?1:0); return c.sort((a,b)=>sc(b)-sc(a))[0]||null; };
  const stop=()=>{ if(!ok) return; gen++; clearTimeout(timer); speechSynthesis.cancel(); };
  function say(text,rate=.9){ if(!ok||!text) return; stop(); load(); const my=gen;
    const items=String(text).replace(/[“”"()]/g,' ').split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(Boolean); let i=0;
    const next=()=>{ if(my!==gen||i>=items.length) return; const t=items[i++], u=new SpeechSynthesisUtterance(t), v=pick(); u.lang='ko-KR'; if(v) u.voice=v; u.rate=rate; u.pitch=1; let done=false;
      const fin=()=>{ if(done) return; done=true; clearTimeout(timer); if(my===gen) timer=setTimeout(next,120); }; u.onend=u.onerror=fin; keep.push(u); if(keep.length>12) keep.shift(); if(speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u); timer=setTimeout(fin,1500+t.length*260/rate); };
    timer=setTimeout(next,180); }
  return {ok,say,stop};
})();

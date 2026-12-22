/* 우리 반을 찾아라 — 그림과 한 판 만들기 (학생 화면과 선생님 화면이 함께 씀) */
let G=null;
const VER=4; // 고칠 때마다 1씩 올리고, index.html·teacher.html의 ?v= 숫자도 같이 바꿈
/* ───────── 난이도: 숫자만 바꾸면 조절됩니다 ─────────
   people 사람 수 · twin 한 곳만 다른 가짜 수(수배자 1명당) · near 두 곳 다른 가짜 수 · hint 범위를 좁혀 주는 시각(초) · pic 3판에서 그림이 나오는 시각(초) */
const LEVELS=[
 {name:'보통',people:400,twin:2,near:3,pic:30,hint:[35,60,85]},
 {name:'어려움',people:530,twin:5,near:5,pic:40,hint:[45,75,105]},
 {name:'최고 난도',people:660,twin:9,near:7,pic:50,hint:[60,95,130]}];
const TIME=240,FREEZE=3,HINT_R=[520,310,165];
const CRIMES=['붕어빵 꼬리만 먹고 도망간 사람','눈사람 당근 코를 빌려 간 사람','썰매 줄에서 새치기한 사람','얼음성 종을 몰래 울린 사람','어묵 국물을 열 번 떠먹은 사람'];
const W=2400,H=1500,INK='#2a1f3d',TAU=Math.PI*2;
const C={빨강:'#e5372c',주황:'#ff8a2b',노랑:'#ffc828',초록:'#2f9e5b',하늘:'#58b9ee',남색:'#2f4fa8',보라:'#9a5bd0',분홍:'#ff8fb5',하양:'#fbf7ef',갈색:'#8b5a3c'};
const CN=Object.keys(C),NEARC={빨강:'주황갈색',주황:'빨강노랑갈색',노랑:'주황하양',남색:'보라',보라:'남색',갈색:'빨강주황',하양:'노랑',초록:'',하늘:'',분홍:''};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const newSeed=()=>Math.random()*2**31|0;

/* ───────── 그리기 도구 ───────── */
const P=(g,f,fill,w=1.5)=>{g.beginPath();f(g);if(fill){g.fillStyle=fill;g.fill()}if(w){g.strokeStyle=INK;g.lineWidth=w;g.stroke()}};
const poly=(...a)=>g=>{g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath()};
const ell=(x,y,a,b=a,r=0)=>g=>g.ellipse(x,y,a,b,r,0,TAU);
const rr=(x,y,w,h,r)=>g=>g.roundRect(x,y,w,h,r);
const tube=(g,pts,col,w)=>{for(const[c,l]of[[INK,w+3],[col,w]]){g.beginPath();g.moveTo(pts[0],pts[1]);pts.length>4?g.quadraticCurveTo(...pts.slice(2)):g.lineTo(pts[2],pts[3]);g.strokeStyle=c;g.lineWidth=l;g.lineCap='round';g.stroke()}};
const inside=(g,shape,fn)=>{g.save();g.beginPath();shape(g);g.clip();fn();g.restore()};
const text=(g,s,x,y,size,col)=>{g.font=size+'px Jua,"Noto Sans KR","Noto Sans CJK KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y)};
const contrast=c=>c===C.하양||c===C.노랑||c===C.분홍||c===C.하늘?'#e5372c':'#fffdf6';
const pattern=(g,shape,kind,col,x0,y0,x1,y1)=>{if(kind==='plain')return;inside(g,shape,()=>{g.fillStyle=contrast(col);
 if(kind==='stripe')for(let y=y0+3;y<y1;y+=7.4)g.fillRect(x0,y,x1-x0,3.4);
 if(kind==='dot')for(let y=y0+3,k=0;y<y1;y+=5.6,k++)for(let x=x0+(k%2?1:4);x<x1;x+=6.4){g.beginPath();g.arc(x,y,1.55,0,TAU);g.fill()}})};

/* ───────── 사람 ─────────
   발끝이 (0,0), 키 약 60 */
const coatShape=g=>{g.moveTo(-8,-34);g.quadraticCurveTo(0,-37,8,-34);g.quadraticCurveTo(13,-24,12.5,-12);g.quadraticCurveTo(0,-8.5,-12.5,-12);g.quadraticCurveTo(-13,-24,-8,-34);g.closePath()};
const dome=g=>{g.moveTo(-12.6,-47);g.bezierCurveTo(-13,-65,13,-65,12.6,-47);g.closePath()};
const ARMS={ // 왼팔 끝, 오른팔 끝
 stand:[-13,-17,13,-17],wave:[-13,-17,18,-46],cheer:[-18,-47,18,-47],hold:[-6,-20,6,-20],skate:[-19,-25,19,-27],run:[-15,-21,16,-31],sit:[-9,-16,9,-16],point:[-13,-17,21,-32],pull:[12,-22,16,-23],sit2:[-9,-20,10,-22]};
function person(g,p,plain){
 const id=p.id,pose=plain?'stand':p.pose,back=!plain&&p.back,coat=C[id.coat],pants=C[id.pants],mit=C[id.mit]||id.skin,hat=C[id.hatCol],hair=id.hair;
 /* 왼쪽을 볼 때 몸(팔다리)만 뒤집고, 옷·목도리·머리·모자는 전단과 같은 방향으로 그림 */
 const un=()=>{if(!plain&&p.flip)g.scale(-1,1)};
 g.save();g.lineJoin='round';
 if(!plain){g.translate(p.x,p.y);g.fillStyle='rgba(52,60,130,.2)';g.beginPath();g.ellipse(4,0,15,4.6,0,0,TAU);g.fill();if(p.flip)g.scale(-1,1);if(p.tilt)g.rotate(p.tilt);
  if(p.sled){P(g,rr(-19,-7,40,7,3.5),p.sled);P(g,g=>{g.moveTo(-17,2);g.lineTo(19,2);g.quadraticCurveTo(26,1,24,-8)},null,2.4);g.translate(-2,-2)}
  else if(p.stool){P(g,rr(-9,-9,18,9,2),'#b9774a')}}
 // 긴 머리(뒤)
 if(id.hairS==='long')P(g,rr(-13,-46,26,19,8),hair);
 if(id.hairS==='tails'){P(g,ell(-14.5,-38,4,6.5,.3),hair);P(g,ell(14.5,-38,4,6.5,-.3),hair)}
 // 다리
 if(pose==='sit'){tube(g,[-4,-12,6,-13,12,-6],pants,6);tube(g,[4,-12,12,-13,17,-5],pants,6);P(g,ell(14,-4,5,3.4),'#5b3b2e');P(g,ell(19,-3,5,3.4),'#5b3b2e')}
 else{const L=pose==='skate'?[-3,-13,-15,-7,4,-13,5,-4]:pose==='run'?[-4,-13,-12,-6,4,-13,9,-5]:[-5,-13,-5.5,-4,5,-13,5.5,-4];
  tube(g,L.slice(0,4),pants,6);tube(g,L.slice(4),pants,6);
  for(const i of[2,6]){P(g,ell(L[i]+(back?0:1.4),L[i+1]+1.6,5.2,3.5),'#5b3b2e');if(pose==='skate')P(g,g=>{g.moveTo(L[i]-5,L[i+1]+6);g.lineTo(L[i]+8,L[i+1]+6)},null,2)}}
 const a=ARMS[pose],arm=(s,x,y)=>{tube(g,[s*9,-30,s*13+(x-s*9)*.2,-25+(y+30)*.3,x,y],coat,6);P(g,ell(x,y,3.9),mit)};
 const front=['hold','sit','pull','sit2'].includes(pose);
 if(!front){arm(-1,a[0],a[1]);arm(1,a[2],a[3])}
 // 외투
 un();
 P(g,coatShape,coat);pattern(g,coatShape,id.coatPat==='button'?'plain':id.coatPat,coat,-14,-34,14,-8);
 inside(g,coatShape,()=>{g.fillStyle='rgba(42,20,90,.15)';g.beginPath();g.moveTo(5,-38);g.quadraticCurveTo(9,-20,4,-6);g.lineTo(20,-6);g.lineTo(20,-38);g.fill()});
 P(g,coatShape,null);
 if(id.coatPat==='button'&&!back){const k=contrast(coat);for(const y of[-26,-19.5,-13.5]){P(g,ell(0,y,2.1),k,1)}}
 if(back&&id.bag)P(g,rr(-8,-31,16,16,4),id.bag);
 un();if(front){arm(-1,a[0],a[1]);arm(1,a[2],a[3])}
 // 머리
 un();
 P(g,ell(0,-44.5,11.8,11.2),back?hair:id.skin);
 if(!back){
  inside(g,ell(0,-44.5,11.8,11.2),()=>{g.fillStyle='rgba(160,60,60,.13)';g.beginPath();g.ellipse(14,-41,9,13,0,0,TAU);g.fill();
   g.fillStyle=hair;g.beginPath();g.moveTo(-14,-58);g.lineTo(14,-58);g.lineTo(13,-45);g.quadraticCurveTo(9,-49,id.hairS==='short'?6:3,-50.5);g.quadraticCurveTo(-5,-49,-11,-44);g.lineTo(-14,-42);g.fill()});
  P(g,ell(0,-44.5,11.8,11.2),null);
  g.fillStyle=INK;for(const x of[-4.2,4.6]){g.beginPath();g.ellipse(x,-43,1.45,1.9,0,0,TAU);g.fill()}
  g.fillStyle='rgba(240,80,90,.42)';for(const x of[-7.4,7.8]){g.beginPath();g.ellipse(x,-39.4,2.3,1.5,0,0,TAU);g.fill()}
  p.mood===1&&!plain?P(g,ell(.3,-38.4,1.9,2.2),'#8e2436',1):P(g,g=>g.arc(.3,-40.2,2.6,.25,Math.PI-.25),null,1.3);
  if(id.glass===1){for(const x of[-4.6,5])P(g,ell(x,-43,4.1),'rgba(255,255,255,.35)',1.7);P(g,g=>{g.moveTo(-.6,-43.4);g.lineTo(1,-43.4)},null,1.7)}
  if(id.glass===2){P(g,rr(-10.4,-47.4,20.8,8,4),'#ff8a2b',1.6);P(g,rr(-8.4,-45.8,16.8,5,2.5),'#43245f',.8);g.fillStyle='#ffffffaa';g.fillRect(-6,-45,4,1.4)}
 }
 if(id.hairS==='bob')for(const s of[-1,1])P(g,rr(s<0?-14:9.4,-47,4.6,12.5,2.3),hair);
 // 목도리
 if(id.scarf&&id.neck){const s=C[id.scarf];P(g,rr(-9,-35.6,18,4.6,2.3),s);if(!back)P(g,poly(-7.5,-32.4,7.5,-32.4,0,-21.5),s)}
 else if(id.scarf){const s=C[id.scarf];P(g,rr(-9.6,-36.4,19.2,6.4,3.2),s);if(!back)P(g,poly(3,-32,9,-32,10.5,-20,4.5,-20),s)}
 // 모자
 const brim=c=>P(g,rr(-13.4,-51.6,26.8,6.8,3.2),c),st=id.hatPat;
 const crown=()=>{P(g,g=>{g.moveTo(-12,-46);g.bezierCurveTo(-14,-62,14,-62,12,-46);g.quadraticCurveTo(7,-52,0,-51.4);g.quadraticCurveTo(-7,-51,-12,-46);g.closePath()},hair);if(id.hairS==='tails')for(const s of[-1,1])P(g,ell(s*12.4,-45.6,2.4),'#e5372c',1)};
 switch(id.hat){
 case'beanie':P(g,dome,hat);pattern(g,dome,st,hat,-14,-63,14,-46);P(g,dome,null);brim(hat);P(g,ell(0,-62.4,4.6),contrast(hat));break;
 case'cat':P(g,poly(-12,-53,-11,-67,-2,-59),hat);P(g,poly(12,-53,11,-67,2,-59),hat);P(g,dome,hat);pattern(g,dome,st,hat,-14,-63,14,-46);P(g,dome,null);brim(hat);break;
 case'cone':{const s=g=>{g.moveTo(-12.6,-49);g.quadraticCurveTo(-9,-68,7,-70);g.quadraticCurveTo(17,-69,18,-58);g.quadraticCurveTo(11,-62,12.6,-49);g.closePath()};P(g,s,hat);pattern(g,s,st,hat,-14,-70,19,-48);P(g,s,null);brim(C.하양);P(g,ell(18,-56.5,4),C.하양);break}
 case'ear':P(g,g=>g.arc(0,-46,12.8,Math.PI*1.04,-.04*Math.PI),null,4.4);g.strokeStyle=hat;g.lineWidth=2;g.stroke();for(const s of[-1,1])P(g,ell(s*12.6,-43.4,4.6,5.8),hat);break;
 case'flap':P(g,dome,hat);pattern(g,dome,st,hat,-14,-63,14,-46);P(g,dome,null);for(const s of[-1,1])P(g,rr(s<0?-15.4:8.8,-50,6.6,15,3.3),hat);P(g,rr(-11.5,-54,23,7.6,3.4),'#f2e2c8');break;
 case'cap':{const s=g=>{g.moveTo(-12.6,-49);g.bezierCurveTo(-13,-66,13,-66,12.6,-49);g.closePath()};P(g,s,hat);pattern(g,s,st,hat,-14,-64,14,-48);P(g,s,null);if(!back)P(g,g=>{g.moveTo(-6,-50.5);g.quadraticCurveTo(8,-55,21,-48.6);g.quadraticCurveTo(12,-45.4,-6,-47.4);g.closePath()},contrast(hat)==='#fffdf6'?'#fffdf6':'#e5372c');P(g,ell(0,-62,2),hat);break}
 case'bucket':{const s=g=>{g.moveTo(-9.5,-62);g.quadraticCurveTo(0,-65,9.5,-62);g.lineTo(12.4,-51);g.lineTo(-12.4,-51);g.closePath()};P(g,s,hat);pattern(g,s,st,hat,-14,-64,14,-50);P(g,s,null);P(g,g=>{g.moveTo(-12,-53);g.quadraticCurveTo(0,-56,12,-53);g.lineTo(18,-46.4);g.quadraticCurveTo(0,-51,-18,-46.4);g.closePath()},hat);break}
 case'party':{crown();const s=poly(-8.5,-55,0,-75,8.5,-55);P(g,s,hat);pattern(g,s,st,hat,-10,-75,10,-55);P(g,s,null);P(g,ell(0,-75,3.6),contrast(hat));break}
 case'ribbon':crown();for(const s of[-1,1])P(g,g=>{g.moveTo(0,-59);g.quadraticCurveTo(s*8,-70,s*13,-65);g.quadraticCurveTo(s*14,-56,s*11,-53);g.quadraticCurveTo(s*6,-54,0,-59)},hat);P(g,ell(0,-59.5,3.2),hat);break;
 case'band':crown();P(g,g=>{g.moveTo(-12.8,-48);g.bezierCurveTo(-13,-64,13,-64,12.8,-48);g.lineTo(8.8,-50);g.bezierCurveTo(8,-59,-8,-59,-8.8,-50);g.closePath()},hat);break;
 case'sweat':crown();P(g,g=>{g.moveTo(-12.4,-51);g.quadraticCurveTo(0,-56,12.4,-51);g.lineTo(12.2,-46.6);g.quadraticCurveTo(0,-51.4,-12.2,-46.6);g.closePath()},hat);P(g,poly(-12,-49,-21,-53,-20,-47),hat);P(g,poly(-12,-48,-20,-43,-15,-41),hat);break;
 case'bunny':crown();for(const s of[-1,1]){P(g,ell(s*6,-69,4,10,s*.2),hat);P(g,ell(s*6,-68.5,1.7,6.4,s*.2),'#fffdf6',0)}P(g,g=>g.arc(0,-46,13,Math.PI*1.08,-.08*Math.PI),null,4.6);g.strokeStyle=hat;g.lineWidth=2.2;g.stroke();break;
 case'chef':P(g,g=>{g.moveTo(-10,-51);g.lineTo(-10,-58);g.bezierCurveTo(-20,-62,-14,-74,-6,-71);g.bezierCurveTo(-3,-79,7,-77,7,-71);g.bezierCurveTo(16,-73,18,-62,10,-58);g.lineTo(10,-51);g.closePath()},'#fff');P(g,rr(-11,-54,22,6,2),'#fff');break;
 case'none':crown();}
 // 손에 든 것
 un();
 if(!plain&&p.item&&!back)ITEM[p.item](g,a);
 g.restore();
}
const ITEM={
 balloon:(g,a)=>{P(g,g=>{g.moveTo(a[2],a[3]);g.quadraticCurveTo(a[2]+6,-62,a[2]+4,-76)},null,1.2);P(g,ell(a[2]+4,-88,9.5,12),'#ff5a7a');g.fillStyle='#ffffff99';g.beginPath();g.ellipse(a[2]+1,-92,2,4,.4,0,TAU);g.fill()},
 cup:g=>{P(g,poly(-4,-26,5,-26,4,-16,-3,-16),'#fffdf6');g.fillStyle='#e5372c';g.fillRect(-3,-22.5,7,2.6)},
 bread:g=>{P(g,g=>{g.moveTo(-7,-22);g.quadraticCurveTo(0,-29,7,-22);g.lineTo(11,-26);g.lineTo(11,-17);g.lineTo(7,-20);g.quadraticCurveTo(0,-14,-7,-22)},'#d98a3a')},
 camera:g=>{P(g,rr(-6,-27,13,9,2),'#4a4560');P(g,ell(.5,-22.4,3),'#bfe0ff')},
 lantern:(g,a)=>{P(g,g=>{g.moveTo(a[2],a[3]);g.lineTo(a[2],a[3]+5)},null,1.3);P(g,rr(a[2]-5,a[3]+5,10,11,4),'#ffd84d')},
 tray:g=>{P(g,poly(-14,-27,14,-27,17,-19,-17,-19),'#d7e0ea');g.fillStyle='#e0952f';g.beginPath();g.ellipse(-6,-23.4,5,2.4,0,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(6,-23,4.6,2.2,0,0,TAU);g.fill()},
 ball2:(g,a)=>P(g,ell(a[2],a[3]-5,4.6),a[2]>17?'#e5372c':'#2447c9'),
 pillow:(g,a)=>{P(g,g=>{const x=a[2]+3,y=a[3]-4;g.moveTo(x-12,y-9);g.quadraticCurveTo(x,y-5,x+12,y-9);g.quadraticCurveTo(x+9,y,x+12,y+9);g.quadraticCurveTo(x,y+5,x-12,y+9);g.quadraticCurveTo(x-9,y,x-12,y-9)},'#ffb3cc');g.fillStyle='#fffdf6';for(const[u,v]of[[-4,-3],[5,-4],[0,3],[8,4],[-7,5]]){g.beginPath();g.arc(a[2]+3+u,a[3]-4+v,1.6,0,TAU);g.fill()}},
 ball:(g,a)=>P(g,ell(a[2],a[3]-4,5),'#fff'),
 rod:(g,a)=>{P(g,g=>{g.moveTo(a[2],a[3]);g.lineTo(34,-30);g.lineTo(34,-1)},null,1.4)},
 flag:(g,a)=>{P(g,g=>{g.moveTo(a[2],a[3]+4);g.lineTo(a[2],a[3]-24)},null,2);P(g,poly(a[2],a[3]-24,a[2]+17,a[3]-18,a[2],a[3]-12),'#ffc828')}
};

/* ───────── 물건 ───────── y는 바닥선. occ=가리는 모양, foot=사람이 못 서는 자리 */
const box=(x0,y0,x1,y1)=>(x,y)=>x>x0&&x<x1&&y>y0&&y<y1;
const tri=(x,top,bot,w)=>(px,y)=>y>top&&y<bot&&Math.abs(px-x)<w*(y-top)/(bot-top);
const SN=()=>G.sc===0;
const snowcap=(g,x,y,w,h=12)=>SN()&&P(g,g=>{g.moveTo(x,y);g.quadraticCurveTo(x+4,y-h,x+w*.3,y-h);g.quadraticCurveTo(x+w*.7,y-h-4,x+w,y);const n=Math.max(3,Math.round(w/26));for(let i=0;i<n;i++){const a=x+w-w*i/n,b=a-w/n;g.quadraticCurveTo((a+b)/2,y+(i%2?6:11),b,y)}},'#fff');
function stall(x,y,name,col,goods){const w=190,h=150;return{y,occ:box(x-w/2,y-h-30,x+w/2,y),foot:[x-w/2-10,y-62,x+w/2+10,y+6],draw(g){g.save();g.translate(x,y);
 g.fillStyle='rgba(52,60,130,.18)';g.fillRect(-w/2+8,-8,w+14,16);
 P(g,rr(-w/2,-h,w,h,4),'#7a4a34');P(g,rr(-w/2+8,-h+34,w-16,64,3),'#ffdf9e');
 g.fillStyle='#f3bd63';g.fillRect(-w/2+9,-h+35,w-18,16);
 P(g,rr(-w/2-6,-54,w+12,12,3),'#c98a58');P(g,rr(-w/2,-42,w,42,2),'#a8653f');
 inside(g,rr(-w/2,-42,w,42,2),()=>{g.strokeStyle='#7a4a3488';g.lineWidth=2;for(let i=-w/2+19;i<w/2;i+=19){g.beginPath();g.moveTo(i,-42);g.lineTo(i,0);g.stroke()}});
 for(let i=0;i<6;i++)goods(g,-70+i*28,-55);
 const n=8,s=w/n+3;for(let i=0;i<n;i++)P(g,g=>{const a=-w/2-12+i*s;g.moveTo(a,-h+8);g.lineTo(a+s,-h+8);g.lineTo(a+s,-h+30);g.arc(a+s/2,-h+30,s/2,0,Math.PI);g.closePath()},i%2?'#fffdf6':col);
 snowcap(g,-w/2-14,-h+10,w+28,16);
 P(g,rr(-52,-h-36,104,34,6),'#fffdf6',2);text(g,name,0,-h-18,25,INK);g.restore()}}}
const GOODS={
 dog:(g,x,y)=>P(g,ell(x,y-4,11,5),'#d98a3a'),
 fish:(g,x,y)=>P(g,g=>{g.moveTo(x-11,y-5);g.quadraticCurveTo(x-1,y-15,x+6,y-6);g.lineTo(x+12,y-11);g.lineTo(x+12,y+1);g.lineTo(x+6,y-4);g.quadraticCurveTo(x-1,y+4,x-11,y-5)},'#e0953f'),
 oden:(g,x,y)=>{P(g,g=>{g.moveTo(x,y);g.lineTo(x+3,y-26)},null,2);P(g,rr(x-5,y-17,12,14,4),'#f0c987')},
 potato:(g,x,y)=>P(g,ell(x,y-5,11,6,-.3),'#8e3f5c'),
 cup:(g,x,y)=>{P(g,poly(x-7,y-16,x+7,y-16,x+5,y,x-5,y),'#fffdf6');g.fillStyle='#6b3b2a';g.fillRect(x-5,y-14,10,3)}};
function tree(x,y,s=1,gift){const t=y-112*s;return{y,occ:tri(x,t,y-10*s,40*s),foot:[x-14*s,y-14*s,x+14*s,y+4],draw(g){g.save();g.translate(x,y);g.scale(s,s);
 g.fillStyle='rgba(52,60,130,.2)';g.beginPath();g.ellipse(8,0,36,8,0,0,TAU);g.fill();
 P(g,rr(-6,-18,12,18,2),'#7a4a34');
 [[-14,40,46],[-42,33,42],[-70,24,40]].forEach(([b,w,h],i)=>{const sh=g=>{g.moveTo(0,b-h);g.quadraticCurveTo(w*.35,b-h*.35,w,b);g.quadraticCurveTo(w*.5,b+7,0,b+4);g.quadraticCurveTo(-w*.5,b+7,-w,b);g.quadraticCurveTo(-w*.35,b-h*.35,0,b-h)};
  P(g,sh,'#1f7a5c');inside(g,sh,()=>{g.fillStyle='#14594a';g.beginPath();g.moveTo(4,b-h);g.lineTo(w+4,b+8);g.lineTo(w*.15,b+8);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(0,b-h-3);g.lineTo(-w*.62,b-h*.28);g.quadraticCurveTo(-w*.3,b-h*.42,-w*.14,b-h*.2);g.quadraticCurveTo(w*.08,b-h*.5,w*.36,b-h*.38);g.fill()});P(g,sh,null)});
 g.restore()}}}
function bigTree(x,y){const T=tree(x,y,3.3);return{y,occ:T.occ,foot:[x-70,y-46,x+70,y+10],draw(g){T.draw(g);const cs=['#e5372c','#ffc828','#58b9ee','#ff8fb5','#fffdf6'];
 [[-52,120,14],[-140,98,11],[-232,66,8]].forEach(([b,w,n],r)=>{for(let i=0;i<n;i++){const k=i/(n-1)*2-1;P(g,ell(x+k*w,y+b+(1-k*k)*20,7.5),cs[(i+r)%5])}});
 P(g,g=>{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?11:27;g.lineTo(x+Math.cos(a)*q,y-366+Math.sin(a)*q)}g.closePath()},'#ffc828',2.4);
 [[-58,'#e5372c'],[-20,'#58b9ee'],[26,'#ffc828'],[62,'#9a5bd0']].forEach(([d,c],i)=>{const s=i%2?30:36;P(g,rr(x+d-s/2,y+4-s,s,s,3),c);g.fillStyle='#fffdf6';g.fillRect(x+d-3,y+5-s,6,s-2)})}}}
function castle(x,y){return{y,occ:(px,py)=>box(x-165,y-150,x+165,y)(px,py)||box(x-60,y-235,x+60,y)(px,py),foot:[x-172,y-60,x+172,y+6],draw(g){g.save();g.translate(x,y);
 g.fillStyle='rgba(52,60,130,.18)';g.fillRect(-160,-6,340,16);
 const gr=g.createLinearGradient(-160,-230,160,0);gr.addColorStop(0,'#e4f7ff');gr.addColorStop(.55,'#a5dcf7');gr.addColorStop(1,'#6fb6ea');
 const tower=(a,w,h)=>{const s=g=>{g.moveTo(a-w/2,0);g.lineTo(a-w/2,-h);const n=5,u=w/n;for(let i=0;i<n;i++){const q=a-w/2+i*u,up=i%2?0:13;g.lineTo(q,-h-up);g.lineTo(q+u,-h-up)}g.lineTo(a+w/2,0);g.closePath()};P(g,s,gr,2);
  inside(g,s,()=>{g.strokeStyle='#ffffffb0';g.lineWidth=2;for(let r=0,yy=0;yy<h;yy+=24,r++){g.beginPath();g.moveTo(a-w/2,-yy);g.lineTo(a+w/2,-yy);for(let i=r%2?0:18;i<w;i+=36){g.moveTo(a-w/2+i,-yy);g.lineTo(a-w/2+i,-yy-24)}g.stroke()}g.fillStyle='rgba(36,71,201,.13)';g.fillRect(a+w*.2,-h-14,w,h+14)});P(g,s,null,2)};
 tower(0,230,100);tower(-130,72,140);tower(130,72,140);tower(0,104,196);
 P(g,g=>{g.moveTo(-28,0);g.lineTo(-28,-46);g.arc(0,-46,28,Math.PI,0);g.lineTo(28,0);g.closePath()},'#2f6fc4',2);
 for(const a of[-130,130])P(g,rr(a-9,-104,18,28,9),'#2f6fc4');P(g,ell(0,-138,22),'#2f6fc4',2);P(g,g=>{g.moveTo(-9,-130);g.quadraticCurveTo(-8,-150,0,-152);g.quadraticCurveTo(8,-150,9,-130);g.closePath()},'#ffc828');P(g,ell(0,-128,3),'#ffc828');
 for(const[a,h,c]of[[-130,153,'#e5372c'],[130,153,'#e5372c'],[0,209,'#ffc828']]){P(g,g=>{g.moveTo(a,-h);g.lineTo(a,-h-38)},null,2.6);P(g,poly(a,-h-38,a+28,-h-29,a,-h-20),c)}
 g.restore()}}}
function stage(x,y){return{y,occ:box(x-150,y-215,x+150,y),foot:[x-156,y-110,x+156,y+4],draw(g){g.save();g.translate(x,y);
 P(g,rr(-150,-215,300,190,10),'#9a2f63',2);P(g,rr(-134,-196,268,150,6),'#c4437f',1.5);
 for(let i=0;i<9;i++){g.fillStyle=i%2?'#ffd84d':'#fff';g.beginPath();g.arc(-120+i*30,-205,4,0,TAU);g.fill()}
 text(g,'눈꽃 노래자랑',0,-170,30,'#fffdf6');
 P(g,poly(-150,-30,-128,-74,128,-74,150,-30),'#d79a62',2);P(g,rr(-150,-30,300,30,3),'#8b5a3c',2);
 for(const s of[-1,1]){P(g,rr(s*128-16,-100,32,46,3),'#3b3357');P(g,ell(s*128,-78,9),'#6d6590');}
 g.restore()}}}
function snowman(x,y,r,s=1){const a=['#e5372c','#2f9e5b','#2f4fa8','#ffc828','#9a5bd0','#ff8fb5'],c=a[r()*6|0],d=a[r()*6|0],bucket=r()<.5;return{y,occ:(px,py)=>Math.hypot((px-x)/(17*s),(py-y+16*s)/(17*s))<1||Math.hypot((px-x)/(12*s),(py-y+40*s)/(13*s))<1,foot:[x-20*s,y-12,x+20*s,y+3],draw(g){g.save();g.translate(x,y);g.scale(s,s);
 g.fillStyle='rgba(52,60,130,.2)';g.beginPath();g.ellipse(5,0,20,5,0,0,TAU);g.fill();
 P(g,ell(0,-15,17,16),'#fff');P(g,ell(0,-40,12.5,12),'#fff');g.fillStyle='rgba(80,110,210,.16)';g.beginPath();g.ellipse(7,-13,9,13,0,0,TAU);g.ellipse(5,-39,6,9,0,0,TAU);g.fill();
 P(g,rr(-11,-32,22,6,3),c);P(g,poly(4,-28,10,-28,11,-16,5,-16),c);
 g.fillStyle=INK;for(const[u,v]of[[-4,-42],[4,-42],[0,-20],[0,-12]]){g.beginPath();g.arc(u,v,1.7,0,TAU);g.fill()}P(g,poly(0,-40,11,-37.5,0,-35.6),'#ff8a2b',1.2);
 P(g,g=>{g.moveTo(-15,-20);g.lineTo(-27,-32);g.moveTo(15,-20);g.lineTo(27,-31)},null,2.4);
 bucket?P(g,poly(-9,-50,9,-50,6.5,-64,-6.5,-64),d):(P(g,g=>{g.moveTo(-12,-45);g.bezierCurveTo(-12,-62,12,-62,12,-45);g.closePath()},d),P(g,ell(0,-59,4),'#fff'));g.restore()}}}
function igloo(x,y,s=1){return{y,occ:(px,py)=>py<y&&Math.hypot((px-x)/(72*s),(py-y)/(74*s))<1,foot:[x-76*s,y-34,x+76*s,y+4],draw(g){g.save();g.translate(x,y);g.scale(s,s);const d=g=>{g.moveTo(-72,0);g.bezierCurveTo(-72,-98,72,-98,72,0);g.closePath()};g.fillStyle='rgba(52,60,130,.2)';g.beginPath();g.ellipse(10,0,78,9,0,0,TAU);g.fill();P(g,d,'#f4f9ff',2);inside(g,d,()=>{g.fillStyle='#cfdefa';g.beginPath();g.ellipse(52,-10,38,80,0,0,TAU);g.fill();g.strokeStyle='#8fa6dc';g.lineWidth=1.6;for(let r=0;r<4;r++){g.beginPath();g.moveTo(-80,-18*r-18);g.lineTo(80,-18*r-18);for(let i=-80+(r%2)*15;i<80;i+=30){g.moveTo(i,-18*r);g.lineTo(i,-18*r-18)}g.stroke()}});P(g,d,null,2);P(g,g=>{g.moveTo(-28,0);g.lineTo(-28,-20);g.arc(-4,-20,24,Math.PI,0);g.lineTo(20,0);g.closePath()},'#f4f9ff',2);P(g,g=>{g.moveTo(-20,0);g.lineTo(-20,-18);g.arc(-4,-18,16,Math.PI,0);g.lineTo(12,0);g.closePath()},'#46539c',2);g.restore()}}}
const lamp=(x,y)=>({y,occ:box(x-9,y-122,x+9,y-92),foot:[x-6,y-6,x+6,y+3],draw(g){P(g,rr(x-3,y-100,6,100,2),'#3b4a8f');P(g,rr(x-7,y-6,14,7,2),'#3b4a8f');P(g,ell(x,y-107,11),'#ffe58a');P(g,g=>{g.moveTo(x-12,y-113);g.quadraticCurveTo(x,y-130,x+12,y-113);g.closePath()},SN()?'#fff':'#3b4a8f')}});
const wall=(x,y,w)=>({y,occ:box(x-w/2,y-30,x+w/2,y),foot:[x-w/2-4,y-10,x+w/2+4,y+4],draw(g){for(let r=0;r<2;r++)for(let i=0;i<w/30-(r?1:0);i++)P(g,rr(x-w/2+i*30+(r?15:0),y-17-r*15,30,17,6),r?'#fff':'#e6eeff')}});
const ducks=(x,y,n)=>({y,occ:()=>false,foot:[x-4,y-8,x+n*17,y+2],draw(g){for(let i=0;i<n;i++){const a=x+i*17;P(g,g=>{g.moveTo(a-8,y-6);g.quadraticCurveTo(a-7,y,a,y);g.quadraticCurveTo(a+8,y,a+8,y-7);g.lineTo(a+3,y-6);g.lineTo(a-8,y-6)},'#fff',1.3);P(g,ell(a-3,y-10,4.6),'#fff',1.3);P(g,poly(a-7,y-11,a-12,y-9,a-7,y-8),'#ffb02e',1)}}});
const dog=(x,y,c,f)=>({y,occ:()=>false,foot:[x-14,y-5,x+14,y+2],draw(g){g.save();g.translate(x,y);if(f)g.scale(-1,1);tube(g,[-8,-8,-9,-1],c,3);tube(g,[7,-8,8,-1],c,3);tube(g,[-10,-13,-18,-15,-17,-22],c,3);P(g,ell(0,-11,12,7),c);P(g,ell(12,-19,7.5,7),c);P(g,ell(8,-19,3,6,.3),'#5b3b2e');g.fillStyle=INK;g.beginPath();g.arc(14,-20,1.4,0,TAU);g.arc(19,-17.5,1.9,0,TAU);g.fill();P(g,rr(4,-15,8,4,2),'#e5372c',1.2);g.restore()}});
const bench=(x,y)=>({y,occ:box(x-36,y-20,x+36,y-8),foot:[x-40,y-12,x+40,y+3],draw(g){for(const d of[-26,26])P(g,rr(x+d-3,y-10,6,10,1),'#5b3b2e');P(g,rr(x-36,y-16,72,8,3),'#c98a58');if(SN())P(g,rr(x-34,y-20,68,6,3),'#fff')}});
const fire=(x,y)=>({y,occ:()=>false,foot:[x-34,y-14,x+34,y+8],draw(g){const r=g.createRadialGradient(x,y-10,4,x,y-10,110);r.addColorStop(0,'#ffb84dcc');r.addColorStop(1,'#ffb84d00');g.fillStyle=r;g.beginPath();g.ellipse(x,y,110,52,0,0,TAU);g.fill();P(g,rr(x-28,y-10,56,9,4),'#7a4a34');P(g,rr(x-20,y-3,44,9,4),'#8b5a3c');P(g,g=>{g.moveTo(x-20,y-9);g.quadraticCurveTo(x-24,y-34,x-7,y-42);g.quadraticCurveTo(x-6,y-32,x+2,y-58);g.quadraticCurveTo(x+22,y-36,x+19,y-9);g.closePath()},'#f0432a');P(g,g=>{g.moveTo(x-10,y-9);g.quadraticCurveTo(x-8,y-26,x+2,y-34);g.quadraticCurveTo(x+14,y-22,x+10,y-9);g.closePath()},'#ffc828',1)}});
const sign=(x,y,s,c='#c98a58',w=96)=>({y,occ:box(x-w/2,y-74,x+w/2,y-40),foot:[x-8,y-5,x+8,y+3],draw(g){P(g,rr(x-4,y-50,8,50,1),'#7a4a34');P(g,rr(x-w/2,y-74,w,34,5),c,2);text(g,s,x,y-56,21,c==='#c98a58'?INK:'#fffdf6');snowcap(g,x-w/2-2,y-73,w+4,8)}});

/* ───────── 바닥 ───────── */
const RINK=[640,900,400,205],POND=[1900,1215,340,170];
const inE=(e,x,y,k=1)=>((x-e[0])/(e[2]*k))**2+((y-e[1])/(e[3]*k))**2<1;
function ground(g,r){
 let a=g.createLinearGradient(0,0,0,220);a.addColorStop(0,'#5fb4f2');a.addColorStop(1,'#cdeeff');g.fillStyle=a;g.fillRect(0,0,W,240);
 g.fillStyle='#fff';for(const[x,y,s]of[[300,52,1],[980,38,.8],[1500,64,1.1],[2140,36,.9]]){g.beginPath();g.ellipse(x,y,60*s,16*s,0,0,TAU);g.ellipse(x-26*s,y-12*s,26*s,18*s,0,0,TAU);g.ellipse(x+16*s,y-16*s,32*s,22*s,0,0,TAU);g.fill()}
 const mt=(pts,c,cap)=>{for(const[x,h,w]of pts){g.fillStyle=c;g.beginPath();g.moveTo(x-w,235);g.quadraticCurveTo(x-w*.3,235-h*.75,x,235-h);g.quadraticCurveTo(x+w*.35,235-h*.7,x+w,235);g.fill();if(cap){g.fillStyle='#fff';g.beginPath();g.moveTo(x,235-h);g.quadraticCurveTo(x-w*.16,235-h*.9,x-w*.26,235-h*.68);g.lineTo(x-w*.1,235-h*.76);g.lineTo(x+w*.04,235-h*.62);g.lineTo(x+w*.13,235-h*.74);g.lineTo(x+w*.27,235-h*.68);g.quadraticCurveTo(x+w*.15,235-h*.9,x,235-h);g.fill()}}};
 mt([[180,150,300],[620,185,340],[1120,160,320],[1600,190,380],[2150,165,330]],'#8fb2ea',1);mt([[0,60,260],[420,75,330],[900,62,300],[1350,80,320]],'#b9d0f6');
 for(let i=0;i<120;i++){const x=i*21+r()*12,h=26+r()*26,b=222+r()*10;g.fillStyle=r()<.5?'#3f8f86':'#2f7a78';g.beginPath();g.moveTo(x,b-h);g.lineTo(x+11,b);g.lineTo(x-11,b);g.fill()}
 a=g.createLinearGradient(0,210,0,H);a.addColorStop(0,'#f3f7ff');a.addColorStop(1,'#ffffff');g.fillStyle=a;g.beginPath();g.moveTo(0,226);g.bezierCurveTo(500,200,1000,244,1500,222);g.bezierCurveTo(1800,205,2100,220,2400,214);g.lineTo(W,H);g.lineTo(0,H);g.fill();
 // 밟힌 길
 g.strokeStyle='#dbe4f8';g.lineCap='round';g.lineJoin='round';g.lineWidth=120;g.beginPath();g.moveTo(-60,450);g.lineTo(1130,470);g.quadraticCurveTo(1340,540,1500,520);g.lineTo(1660,760);g.stroke();
 g.lineWidth=100;g.beginPath();g.moveTo(1130,470);g.quadraticCurveTo(1110,800,1120,1150);g.quadraticCurveTo(1200,1330,1040,1560);g.moveTo(1120,1100);g.quadraticCurveTo(1500,1080,1640,1000);g.quadraticCurveTo(1900,880,2460,900);g.stroke();
 for(let i=0;i<520;i++){const x=r()*W,y=260+r()*(H-260);g.fillStyle=r()<.5?'#d3def6':'#e4ebfb';g.beginPath();g.ellipse(x,y,3+r()*9,1.6+r()*2.6,0,0,TAU);g.fill()}
 // 썰매 언덕
 const hill=g=>{g.moveTo(1690,720);g.quadraticCurveTo(1660,420,1780,250);g.quadraticCurveTo(2020,205,2260,246);g.quadraticCurveTo(2330,470,2330,720);g.quadraticCurveTo(2010,770,1690,720)};
 a=g.createLinearGradient(1690,240,2330,740);a.addColorStop(0,'#ffffff');a.addColorStop(1,'#cbdcfb');P(g,hill,a,2.4);
 inside(g,hill,()=>{g.lineWidth=3;for(let i=1;i<4;i++){const t=1780+i*120,b=1690+i*160;g.strokeStyle='#e5372c';g.setLineDash([16,10]);g.beginPath();g.moveTo(t,240);g.lineTo(b,745);g.stroke();g.setLineDash([])}g.strokeStyle='#b7caf2';g.lineWidth=5;for(let i=0;i<4;i++)for(const d of[-22,22]){g.beginPath();g.moveTo(1840+i*120+d*.7,262);g.lineTo(1770+i*160+d,738);g.stroke()}});
 // 얼음판
 for(const[e,c1,c2]of[[RINK,'#c9efff','#7cc6f0'],[POND,'#bfe8fb','#6db7e6']]){P(g,ell(e[0],e[1]+5,e[2]+24,e[3]+20),'#fff',2);a=g.createLinearGradient(0,e[1]-e[3],0,e[1]+e[3]);a.addColorStop(0,c1);a.addColorStop(1,c2);P(g,ell(e[0],e[1],e[2],e[3]),a,2);
  inside(g,ell(e[0],e[1],e[2],e[3]),()=>{g.strokeStyle='#ffffffa8';g.lineWidth=2;for(let i=0;i<34;i++){const x=e[0]+(r()*2-1)*e[2],y=e[1]+(r()*2-1)*e[3];g.beginPath();g.ellipse(x,y,20+r()*60,8+r()*20,0,r()*6,r()*6+2);g.stroke()}g.fillStyle='#ffffff55';g.beginPath();g.moveTo(e[0]-e[2]*.6,e[1]-e[3]);g.lineTo(e[0]-e[2]*.3,e[1]-e[3]);g.lineTo(e[0]-e[2]*.62,e[1]+e[3]);g.lineTo(e[0]-e[2]*.92,e[1]+e[3]);g.fill()})}
}

/* ───────── 한 판 만들기 ─────────
   who = 누구를 찾는지(반 전체가 같음), where = 어디 있는지(태블릿마다 다르게 섞음) */
const NOPAT=new Set(['ear','ribbon','band','sweat','bunny','chef']);
function randomId(r,rich,sc){const c=()=>CN[r()*CN.length|0],w=(...a)=>a[r()*a.length|0];
 const id={hat:rich?w(...sc.hats):w(...sc.hats,...sc.hats,'none','none',sc.hats[0]),hatCol:c(),hatPat:r()<.35?'stripe':'plain',glass:r()<(rich?.55:.3)?(r()<.65?1:2):0,scarf:rich||r()<.62?c():null,coat:c(),coatPat:w('plain','plain','stripe','dot','button'),pants:w('남색','갈색','보라','초록','빨강','하늘'),mit:sc.neck?null:c(),neck:sc.neck,hair:w('#3a2a2a','#3a2a2a','#6b4226','#1f1a2e','#b8743a'),hairS:w('short','short','bob','long','tails'),skin:w('#ffd9b8','#ffe3cc','#f2bd92','#c98a5e'),bag:r()<.5?C[c()]:null};
 if(NOPAT.has(id.hat))id.hatPat='plain';
 while(id.scarf===id.coat)id.scarf=c();while(rich&&id.hatCol===id.coat)id.hatCol=c();return id}
const KEYS={hat:'모자 모양이 달라요',hatCol:'모자 색이 달라요',hatPat:'모자 무늬가 달라요',glass:'안경이 달라요',scarf:'목도리가 달라요',coat:'옷 색이 달라요',coatPat:'옷 무늬가 달라요'};
const why=k=>G.sc&&/^hat|scarf/.test(k)?{hat:'머리에 쓴 것이 달라요',hatCol:'머리에 쓴 것의 색이 달라요',hatPat:'모자 무늬가 달라요',scarf:'목수건이 달라요'}[k]:KEYS[k];
const diffs=(a,b)=>Object.keys(KEYS).filter(k=>a[k]!==b[k]);
function twist(r,sc,id,keys){const o={...id};for(const k of keys){
 if(k==='hat'){const l=sc.hats.filter(h=>h!==id.hat&&(!NOPAT.has(h)||id.hatPat==='plain'));o.hat=l[r()*l.length|0]}
 else if(k==='hatPat')o.hatPat=id.hatPat==='plain'?'stripe':'plain';
 else if(k==='glass')o.glass=id.glass?0:1;
 else if(k==='coatPat'){const l=['plain','stripe','dot'].filter(h=>h!==id.coatPat&&!(id.coatPat==='button'&&h==='plain'));o.coatPat=l[r()*l.length|0]}
 else{const no=NEARC[id[k]]+id[k]+(k==='scarf'?id.coat:'');const l=CN.filter(c=>!no.includes(c));o[k]=l[r()*l.length|0]}}return o}
const HATS_ALL=['beanie','cat','cone','ear','flap','cap','ribbon','band','bucket','party','sweat','bunny'];
/* 앞에 있는 것들에 얼마나 가려졌는지 (hid 몸 전체, head 얼굴) */
function cover(all,p,y0=p.y){let hid=0,head=0;const front=all.filter(f=>f.y>y0&&f.y<=p.y+420&&f.p!==p&&(f.k?Math.abs(f.p.x-p.x)<40:true));for(let u=0;u<5;u++)for(let v=0;v<9;v++){const x=p.x-10+u*5,y=p.y-60+v*5.2;if(front.some(f=>f.k?bodyHit(f.p,x,y):f.t.occ(x,y))){hid++;if(v<5)head++}}p.hid=hid/45;p.head=head/25;return p}
const bodyHit=(p,x,y,m=0)=>{const dx=x-p.x,dy=y-p.y;return Math.hypot(dx/(13.5+m),(dy+47)/(16+m))<1||(Math.abs(dx)<13+m&&dy>-36-m&&dy<m)};

function build(L,who,where,si=0,cast=null){
 const sc=cast?{...SC[si],hats:HATS_ALL}:SC[si],n1=Math.round(L.twin*sc.tw),r=rng(where),things=[],add=(...a)=>things.push(...a);
 const ppl=[],w=(...a)=>a[r()*a.length|0],rnd=(a,b)=>a+r()*(b-a); const Z=sc.make({r,add,ppl,w,rnd});
 const feet=things.map(t=>t.foot);
 const free=(x,y,gx,gy)=>{if(x<16||x>W-16||y<sc.minY||y>H-6)return false;for(const f of feet)if(x>f[0]-8&&x<f[2]+8&&y>f[1]&&y<f[3]+4)return false;for(const p of ppl)if(((p.x-x)/gx)**2+((p.y-y)/gy)**2<1)return false;return true};
 for(const[f,at,how,gx,gy,ok]of Z){let n=Math.round(L.people*sc.mul*f),t=n*60;while(n>0&&t-->0){const[x,y]=at(),k=t<n*20?.7:1;if((ok&&!ok(x,y))||!free(x,y,gx*k,gy*k))continue;const o={x,y,flip:r()<.5,mood:r()<.35?1:0,id:0,...how()};if(o.item&&(o.pose==='run'||o.pose==='sit'&&o.item!=='rod'))o.item=0;if((o.item==='tray')&&o.pose!=='hold')o.item=0;if((o.item==='pillow'||o.item==='ball2')&&!['wave','cheer','point'].includes(o.pose))o.item=0;if((o.item==='cup'||o.item==='bread'||o.item==='camera')&&o.pose!=='hold')o.item=0;if((o.item==='lantern'||o.item==='balloon'||o.item==='flag')&&o.pose==='hold')o.item=0;ppl.push(o);n--}}
 for(const p of ppl)if(p.item==='rod')things.push({y:p.y-1,occ:()=>false,draw(g){const s=p.flip?-1:1;P(g,ell(p.x+34*s,p.y+1,10,4.6),'#2b5fae',1.6)}});
 const all=[...things.map(t=>({k:0,y:t.y,t})),...ppl.map(p=>({k:1,y:p.sy??p.y,p}))].sort((a,b)=>a.y-b.y);
 // 얼마나 가려졌는지 재기
 for(const e of all)if(e.k)cover(all,e.p,e.y);
 // 수배자 5명: 가려져도 얼굴·모자·목도리는 보이는 자리
 const rw=rng(who),wanted=cast?cast.map(c=>c.id):[];while(!cast&&wanted.length<5){const id=randomId(rw,1,sc);if(wanted.every(o=>diffs(o,id).length>4))wanted.push(id)}
 const pool=ppl.filter(p=>!p.back&&!p.keep&&p.x>40&&p.x<W-40).sort((a,b)=>(a.hid+a.head*2)-(b.hid+b.head*2)),need=cast?cast.length*3:5+5*(n1+L.near);
 const okPool=pool.filter(p=>p.hid<=.24&&p.head<=.06),spots=(okPool.length>=need+10?okPool:pool.slice(0,need+20));
 for(let i=spots.length-1;i>0;i--){const j=r()*(i+1)|0;[spots[i],spots[j]]=[spots[j],spots[i]]}
 const targets=[];
 for(const id of cast?[]:wanted){let i=spots.findIndex(p=>targets.every(t=>Math.hypot(t.x-p.x,t.y-p.y)>420));if(i<0)i=0;const p=spots.splice(i,1)[0];p.id=id;p.target=targets.length;p.item=0;p.mood=0;targets.push(p)}
 const KS=['hatCol','scarf','coat','glass','hat','coatPat','hatPat'];
 wanted.forEach(id=>{const ks=id.hat==='none'?KS.filter(k=>!/^hat/.test(k)):NOPAT.has(id.hat)?KS.filter(k=>k!=='hatPat'):KS,A=cast?2:n1,B=cast?1:L.near;let a=r()*ks.length|0;for(let n=0;n<A+B;n++){const k1=ks[(a+n)%ks.length];let q=spots.length-1;/* 옷·목도리가 다른 가짜는 그 부분이 잘 보이는 자리에만 */if(n<A&&/coat|scarf/.test(k1))for(let j=q;j>=0;j--)if(spots[j].hid<=.07&&(k1==='coat'||!['hold','sit','sit2','pull'].includes(spots[j].pose))){q=j;break}const p=spots.splice(q,1)[0];if(!p)return;const k2=ks[(a+n+2+(r()*3|0))%ks.length];p.id=twist(r,sc,id,n<A?[k1]:[k1,k2]);p.item=0;p.mood=0}});
 for(const p of ppl)if(!p.id){do p.id=randomId(r,0,sc);while(wanted.some(t=>diffs(t,p.id).length<3));}
 return{feet,all,ppl,targets,wanted,seed:where,sc:si}
}

function snowScene({r,add,ppl,w,rnd}){
 add(stall(150,392,'호떡','#e5372c',GOODS.dog),stall(385,400,'붕어빵','#2447c9',GOODS.fish),stall(620,392,'어묵','#2f9e5b',GOODS.oden),stall(855,400,'군고구마','#9a5bd0',GOODS.potato),stall(1075,390,'핫초코','#e5372c',GOODS.cup),
  castle(1390,455),bigTree(1215,850),stage(1520,800),igloo(1060,1330,1),igloo(2215,905,.9),igloo(1430,1050,.72),fire(1700,1000),bench(1610,1040),bench(1800,1030),bench(1240,1130),bench(100,740),
  sign(1660,300,'썰매장','#e5372c'),sign(190,770,'얼음판','#2447c9'),sign(1590,1290,'얼음낚시','#2447c9',112),sign(1330,1210,'눈사람 대회','#c98a58',140),sign(300,1200,'눈싸움','#e5372c'),
  wall(330,1330,150),wall(560,1275,120),wall(760,1390,150),wall(470,1445,120),wall(860,1260,110),
  ducks(1120,600,7),ducks(1960,1010,6),ducks(120,1160,5),ducks(1380,1440,8),dog(1000,560,'#e9b872'),dog(1770,905,'#fffdf6',1),dog(1150,1180,'#a8734a'),dog(2290,1440,'#e9b872',1),dog(90,600,'#8d8aa5'));
 for(const[x,y,s]of[[40,300,1],[95,560,.9],[60,900,1.2],[130,1030,1],[50,1240,1.25],[160,1470,1.2],[1005,1465,1],[1180,1480,.9],[1590,330,.95],[1620,560,1.05],[2360,330,1.1],[2370,640,1.3],[2340,1060,1.2],[2300,1330,1],[1560,1440,1.1],[2130,1470,1.1],[1690,1420,.9],[1100,1000,.85],[950,640,.9],[250,630,.85],[1420,640,.75],[1900,820,.95],[2060,960,.8]])add(tree(x,y,s));
 for(const[x,y]of[[270,520],[740,545],[1190,520],[1100,720],[1650,850],[2060,850],[900,1170],[1290,1380],[2380,900],[180,1090]])add(lamp(x,y));
 for(let i=0;i<9;i++)add(snowman(1240+i%5*82+r()*26,1265+(i/5|0)*82+r()*36,r,.95+r()*.3));
 for(const[x,y]of[[1010,930],[2090,1430],[60,1400],[1560,620]])add(snowman(x,y,r,1.05));
 const onIce=(x,y)=>inE(RINK,x,y,1.09)||inE(POND,x,y,1.1),onHill=(x,y)=>x>1680&&x<2340&&y<745;
 const Z=[ // 비율, 자리, 자세
  [.12,()=>{const a=r()*TAU,q=Math.sqrt(r())*.93;return[RINK[0]+Math.cos(a)*q*RINK[2],RINK[1]+Math.sin(a)*q*RINK[3]]},()=>({pose:w('skate','skate','skate','cheer','wave'),tilt:rnd(-.14,.14)}),30,20],
  [.13,()=>[rnd(40,1180),rnd(402,540)],()=>({pose:w('stand','hold','hold','point','wave'),back:r()<.24,item:w(0,'cup','bread','bread',0)}),23,13,(x,y)=>!onIce(x,y)],
  [.07,()=>[rnd(1735,2300),rnd(285,735)],()=>r()<.72?{pose:'sit',sled:w('#e5372c','#ffc828','#58b9ee','#2f9e5b','#ff8fb5'),tilt:.12}:{pose:w('cheer','run','wave')},44,26],
  [.09,()=>[rnd(1190,1640),rnd(462,640)],()=>({pose:w('stand','point','hold','cheer','wave'),back:r()<.2,item:w(0,0,'camera','balloon')}),24,14,(x,y)=>!onHill(x,y)],
  [.08,()=>[rnd(1330,1700),rnd(808,930)],()=>({pose:w('stand','cheer','cheer','wave'),back:r()<.42,item:w(0,0,'flag','lantern')}),23,13],
  [.1,()=>[rnd(200,960),rnd(1190,1485)],()=>{const pose=w('cheer','run','wave','point');return{pose,item:pose==='wave'||pose==='cheer'?w('ball',0):0}},27,17,(x,y)=>!onIce(x,y)],
  [.07,()=>[rnd(1180,1660),rnd(1190,1480)],()=>({pose:w('point','stand','hold','cheer'),back:r()<.15}),24,14,(x,y)=>!onIce(x,y)],
  [.06,()=>{const a=r()*TAU,q=Math.sqrt(r())*.88;return[POND[0]+Math.cos(a)*q*POND[2],POND[1]+Math.sin(a)*q*POND[3]]},()=>r()<.7?{pose:'sit',stool:1,item:'rod'}:{pose:w('stand','cheer','point')},46,30],
  [.03,()=>{const a=r()*TAU;return[1700+Math.cos(a)*rnd(60,120),1000+Math.sin(a)*rnd(26,60)]},()=>({pose:w('hold','stand','wave'),item:w('cup',0)}),22,13],
  [.25,()=>[rnd(20,W-20),rnd(270,H-8)],()=>({pose:w('stand','stand','run','wave','hold','point'),back:r()<.14,item:w(0,0,0,'balloon','camera','lantern','cup')}),30,18,(x,y)=>!onIce(x,y)&&!onHill(x,y)]];
 for(const[x,pose]of[[1430,'cheer'],[1490,'hold'],[1550,'wave'],[1608,'cheer']])ppl.push({x,y:762,sy:800.5,pose,mood:1,flip:0,id:0,keep:1});
 return Z}
/* ───────── 2판 급식실 ───────── */
const box2=(g,x,y,w,h,c,r=3,l=1.6)=>P(g,rr(x,y,w,h,r),c,l);
const thing=(y,occ,foot,draw)=>({y,occ:occ||(()=>false),foot,draw});
const FOOD=(g,x,y,k)=>{box2(g,x-13,y-8,26,13,'#d7e0ea',3,1.2);g.fillStyle=['#e0952f','#c9772c','#e0952f'][k%3];g.beginPath();g.ellipse(x-5,y+.5,5.4,3.2,0,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(x+5.5,y+1,4.6,2.8,0,0,TAU);g.fill();g.fillStyle=k%2?'#e5372c':'#4fae5a';g.fillRect(x-9,y-6.4,7,3.4);g.fillStyle='#ff8a2b';g.beginPath();g.arc(x+6,y-4.6,2.5,0,TAU);g.fill()};
const table=(x,y,w,r)=>{const seats=[];for(let i=0;i<w/36-1;i++)seats.push([x-w/2+30+i*36,r()<.85,r()*6|0]);return thing(y,box(x-w/2,y-48,x+w/2,y),[x-w/2-4,y-30,x+w/2+4,y+2],g=>{
 g.fillStyle='rgba(90,60,40,.16)';g.fillRect(x-w/2+8,y-6,w,12);for(const d of[-w/2+16,0,w/2-16])box2(g,x+d-4,y-20,8,20,'#8a93a8',1);
 box2(g,x-w/2,y-46,w,32,'#ffd98a',6,2);g.fillStyle='#f0b95a';g.fillRect(x-w/2+2,y-20,w-4,5);
 for(const[a,on,k]of seats)if(on){FOOD(g,a,y-36,k);if(k===2){box2(g,a+14,y-47,8,11,'#fff',1.5,1.2);g.fillStyle='#58b9ee';g.fillRect(a+15,y-42,6,3)}}})};
const counter=(x,y,w,c)=>thing(y,box(x-w/2,y-60,x+w/2,y),[x-w/2-6,y-72,x+w/2+6,y+6],g=>{g.fillStyle='rgba(90,60,40,.16)';g.fillRect(x-w/2+6,y-6,w,14);box2(g,x-w/2,y-42,w,42,'#c7d3df',3,2);box2(g,x-w/2-4,y-60,w+8,22,'#eaf1f7',4,2);
 for(let i=0;i<4;i++){const a=x-w/2+16+i*(w-32)/4;box2(g,a,y-57,(w-32)/4-8,15,'#9aa8b8',3,1.3);g.fillStyle=c[i%c.length];g.fillRect(a+3,y-54,(w-32)/4-14,9);g.fillStyle='#ffffff55';g.fillRect(a+3,y-54,(w-32)/4-14,3)}
 g.fillStyle='#e5372c';g.fillRect(x-w/2+2,y-14,w-4,6)});
const plant=(x,y,s=1)=>thing(y,(px,py)=>Math.hypot((px-x)/(24*s),(py-y+46*s)/(26*s))<1,[x-14,y-10,x+14,y+3],g=>{g.save();g.translate(x,y);g.scale(s,s);for(const[a,b]of[[-20,-50],[-9,-66],[8,-68],[20,-52],[0,-54]])P(g,g=>{g.moveTo(0,-20);g.quadraticCurveTo(a*1.4,b*.7,a,b);g.quadraticCurveTo(a*.2,b*.7,0,-20)},'#2f9e5b');P(g,poly(-12,-24,12,-24,9,0,-9,0),'#e5703a');g.restore()});
const sink=(x,y)=>thing(y,box(x-90,y-46,x+90,y),[x-94,y-60,x+94,y+4],g=>{box2(g,x-90,y-46,180,46,'#eaf1f7',5,2);for(let i=0;i<4;i++){const a=x-68+i*45;P(g,ell(a,y-36,17,6),'#9fd4ee');P(g,g=>{g.moveTo(a,y-46);g.lineTo(a,y-60);g.quadraticCurveTo(a,y-66,a+7,y-60)},null,3)}});
const water=(x,y)=>thing(y,box(x-17,y-88,x+17,y),[x-20,y-12,x+20,y+4],g=>{box2(g,x-17,y-60,34,60,'#eef4fb',4,2);P(g,g=>{g.moveTo(x-10,y-60);g.lineTo(x-13,y-74);g.quadraticCurveTo(x-13,y-92,x,y-92);g.quadraticCurveTo(x+13,y-92,x+13,y-74);g.lineTo(x+10,y-60);g.closePath()},'#7cc6f0',2);box2(g,x-10,y-48,8,8,'#2447c9',1);box2(g,x+2,y-48,8,8,'#e5372c',1)});
const trayStack=(x,y)=>thing(y,box(x-110,y-76,x+110,y),[x-114,y-70,x+114,y+4],g=>{box2(g,x-110,y-44,220,44,'#b7c4d2',4,2);for(let s=0;s<3;s++)for(let i=0;i<7;i++)box2(g,x-96+s*68,y-50-i*4,52,5,'#d7e0ea',2,1.1)});
const bin=(x,y,s,c)=>thing(y,box(x-22,y-52,x+22,y),[x-24,y-14,x+24,y+3],g=>{P(g,poly(x-22,y-46,x+22,y-46,x+17,y,x-17,y),c,2);box2(g,x-25,y-54,50,10,c,4,2);text(g,s,x,y-24,15,'#fffdf6')});
function cafeGround(g,r){
 g.fillStyle='#f9f0df';g.fillRect(0,0,W,H);for(let y=290,j=0;y<H;y+=70,j++)for(let x=0,i=0;x<W;x+=80,i++)if((i+j)%2){g.fillStyle='#f0e0c4';g.fillRect(x,y,80,70)}
 g.fillStyle='#ffd873';g.fillRect(0,0,W,300);g.fillStyle='#8fd3c4';g.fillRect(0,215,W,85);g.strokeStyle='#ffffffb0';g.lineWidth=2;for(let y=215;y<300;y+=28){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}for(let x=0;x<W;x+=34){g.beginPath();g.moveTo(x,215);g.lineTo(x,300);g.stroke()}
 P(g,g=>{g.moveTo(0,300);g.lineTo(W,300)},null,3);
 // 주방 창
 box2(g,250,96,1700,176,'#5c6b85',8,3);box2(g,262,108,1676,164,'#dfe9f2',4,2);g.fillStyle='#c3d2e0';g.fillRect(264,110,1672,40);
 for(let i=0;i<8;i++){const x=330+i*220;P(g,g=>{g.moveTo(x-46,150);g.lineTo(x-26,110);g.lineTo(x+26,110);g.lineTo(x+46,150);g.closePath()},'#aab9c9',2);P(g,poly(x-30,190,x+30,190,x+25,232,x-25,232),['#e5372c','#8a93a8','#2f9e5b','#8a93a8'][i%4],2);P(g,ell(x,190,30,8),'#e0952f',2);g.strokeStyle='#ffffffcc';g.lineWidth=4;for(const d of[-10,8]){g.beginPath();g.moveTo(x+d,180);g.bezierCurveTo(x+d-10,168,x+d+10,162,x+d,148);g.stroke()}}
 box2(g,880,14,440,72,'#1f6b52',6,4);text(g,'오늘은 카레 · 돈가스 · 깍두기 · 귤',1100,50,26,'#fffdf6');
 for(const x of[60,2010]){box2(g,x,40,170,140,'#fffdf6',4,3);const a=g.createLinearGradient(0,48,0,172);a.addColorStop(0,'#7cc6f0');a.addColorStop(1,'#d9f2ff');box2(g,x+8,48,154,124,a,2,2);g.fillStyle='#fff';g.beginPath();g.ellipse(x+60,84,26,9,0,0,TAU);g.ellipse(x+76,77,18,11,0,0,TAU);g.fill();P(g,g=>{g.moveTo(x+85,48);g.lineTo(x+85,172)},null,3)}
 P(g,ell(2300,110,44),'#fffdf6',4);P(g,g=>{g.moveTo(2300,110);g.lineTo(2300,80);g.moveTo(2300,110);g.lineTo(2322,120)},null,4);
 for(const[x,s,c]of[[430,'골고루 먹어요','#e5372c'],[690,'차례를 지켜요','#2447c9'],[1510,'남기지 않아요','#2f9e5b'],[1780,'꼭꼭 씹어요','#9a5bd0']]){box2(g,x-92,24,184,46,c,6,2);text(g,s,x,47,24,'#fffdf6')}
 for(let i=0;i<34;i++){const x=r()*W,y=440+r()*1040;P(g,ell(x,y,5.5,5),'#ff8a2b',1.2);g.fillStyle='#2f9e5b';g.fillRect(x-1,y-7,3,3)}
}
/* ───────── 3판 운동회 ───────── */
const leafTree=(x,y,s=1,c='#ff9a3c')=>thing(y,(px,py)=>Math.hypot((px-x)/(46*s),(py-y+84*s)/(42*s))<1,[x-12,y-10,x+12,y+3],g=>{g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='rgba(90,60,40,.2)';g.beginPath();g.ellipse(8,0,36,8,0,0,TAU);g.fill();P(g,poly(-7,0,-5,-52,5,-52,8,0),'#8b5a3c',2);const b=g=>{g.moveTo(-34,-52);g.bezierCurveTo(-60,-60,-52,-96,-30,-96);g.bezierCurveTo(-26,-130,22,-134,30,-102);g.bezierCurveTo(56,-104,58,-62,34,-54);g.bezierCurveTo(16,-42,-16,-42,-34,-52);g.closePath()};P(g,b,c,2);inside(g,b,()=>{g.fillStyle='rgba(120,30,30,.2)';g.beginPath();g.ellipse(26,-64,40,46,.3,0,TAU);g.fill();g.fillStyle='#ffffff55';g.beginPath();g.ellipse(-20,-100,16,9,-.5,0,TAU);g.fill()});P(g,b,null,2);g.restore()});
const tent=(x,y,s,c)=>thing(y,box(x-130,y-170,x+130,y-96),[x-134,y-40,x+134,y+2],g=>{for(const d of[-118,118])box2(g,x+d-4,y-110,8,110,'#eef1f6',1);box2(g,x-104,y-44,208,40,'#c98a58',3,2);box2(g,x-108,y-52,216,12,'#fffdf6',3,2);for(let i=0;i<4;i++)box2(g,x-84+i*48,y-64,11,13,i%2?'#58b9ee':'#ffc828',2,1.2);P(g,g=>{g.moveTo(x-134,y-112);g.lineTo(x-70,y-172);g.lineTo(x+70,y-172);g.lineTo(x+134,y-112);g.closePath()},c,2.4);g.fillStyle='rgba(42,20,90,.14)';g.beginPath();g.moveTo(x+30,y-171);g.lineTo(x+70,y-171);g.lineTo(x+132,y-113);g.lineTo(x+60,y-113);g.fill();const n=8;for(let i=0;i<n;i++)P(g,g=>{const a=x-134+i*33.5;g.moveTo(a,y-112);g.lineTo(a+33.5,y-112);g.arc(a+16.75,y-108,16.75,0,Math.PI);g.closePath()},i%2?'#fffdf6':c);text(g,s,x,y-140,30,'#fffdf6')});
const gourd=(x,y,c)=>thing(y,(px,py)=>Math.hypot(px-x,py-y+240)<52,[x-8,y-8,x+8,y+4],g=>{box2(g,x-5,y-196,10,196,'#8b5a3c',2,2);P(g,ell(x,y-240,50,47),c,3);P(g,g=>{g.moveTo(x-50,y-240);g.quadraticCurveTo(x,y-222,x+50,y-240)},null,3);g.fillStyle='#ffffff66';g.beginPath();g.ellipse(x-18,y-260,13,8,-.5,0,TAU);g.fill();for(const[a,b,k]of[[-70,-190,'#e5372c'],[64,-206,'#2447c9'],[-40,-170,'#2447c9'],[36,-176,'#e5372c'],[78,-262,'#e5372c'],[-82,-252,'#2447c9']])P(g,ell(x+a,y+b,8),k)});
const bigBall=(x,y,r,a)=>thing(y,(px,py)=>Math.hypot(px-x,py-y+r)<r,[x-r*.7,y-24,x+r*.7,y+4],g=>{g.fillStyle='rgba(90,60,40,.22)';g.beginPath();g.ellipse(x+10,y,r,12,0,0,TAU);g.fill();const s=ell(x,y-r,r);P(g,s,'#fffdf6',3);inside(g,s,()=>{for(let i=0;i<6;i+=2){g.fillStyle=a[i/2];g.beginPath();g.moveTo(x-r*.2,y-r*1.3);g.arc(x-r*.2,y-r*1.3,r*2,i*TAU/6,(i+1)*TAU/6);g.fill()}g.fillStyle='rgba(42,20,90,.16)';g.beginPath();g.ellipse(x+r*.7,y-r*.7,r*.8,r*1.1,0,0,TAU);g.fill()});P(g,s,null,3)});
const podium=(x,y)=>thing(y,box(x-105,y-60,x+105,y),[x-110,y-60,x+110,y+4],g=>{for(const[d,h,n,c]of[[-70,42,'2','#c7d3df'],[70,30,'3','#e0a070'],[0,62,'1','#ffc828']]){box2(g,x+d-35,y-h,70,h,c,2,2.4);text(g,n,x+d,y-h/2+2,28,INK)}});
const arch=(x,y,s)=>thing(y,box(x-150,y-178,x+150,y-132),[x-156,y-8,x-140,y+4],g=>{for(const d of[-150,150])box2(g,x+d-6,y-150,12,150,'#e5372c',2,2);box2(g,x-158,y-178,316,46,'#2447c9',8,2.6);text(g,s,x,y-153,31,'#fffdf6')});
const mat=(x,y,c,r)=>thing(y-60,null,[0,0,-9,-9],g=>{const s=poly(x-80,y-52,x+66,y-52,x+82,y+10,x-66,y+10);P(g,s,c,2);inside(g,s,()=>{g.strokeStyle='#ffffff88';g.lineWidth=5;for(let i=-90;i<100;i+=26){g.beginPath();g.moveTo(x+i,y-52);g.lineTo(x+i+16,y+10);g.stroke()}});box2(g,x-18,y-32,36,18,'#fffdf6',3);for(let i=0;i<4;i++){P(g,ell(x-11+i*7.6,y-23,3.7),'#2a4a35',.8);g.fillStyle='#ffc828';g.fillRect(x-12.5+i*7.6,y-24.4,3,3)}});
const rope=(x0,x1,y)=>thing(y+1,null,[0,0,-9,-9],g=>{tube(g,[x0,y-22,(x0+x1)/2,y-19,x1,y-22],'#e8c07a',4);P(g,poly((x0+x1)/2-5,y-21,(x0+x1)/2+5,y-21,(x0+x1)/2,y-3),'#e5372c')});
const snack=(x0,x1,y)=>thing(y,null,[0,0,-9,-9],g=>{for(const x of[x0,x1])box2(g,x-4,y-104,8,104,'#8b5a3c',1,2);P(g,g=>{g.moveTo(x0,y-100);g.quadraticCurveTo((x0+x1)/2,y-88,x1,y-100)},null,2);for(let x=x0+28;x<x1-10;x+=34){P(g,g=>{g.moveTo(x,y-95);g.lineTo(x,y-80)},null,1.2);P(g,ell(x,y-74,7),x%2?'#e0953f':'#ffc828')}});
const vault=(x,y)=>thing(y,box(x-42,y-66,x+42,y),[x-46,y-16,x+46,y+4],g=>{for(let i=0;i<4;i++)P(g,poly(x-42+i*4,y-i*15,x+42-i*4,y-i*15,x+38-i*4,y-15-i*15,x-38+i*4,y-15-i*15),'#e8c07a',2);box2(g,x-32,y-74,64,15,'#2f9e5b',6,2)});
const TRACK=[1040,905,800,315];
function sportGround(g,r){
 let a=g.createLinearGradient(0,0,0,240);a.addColorStop(0,'#3f9be8');a.addColorStop(1,'#c9ecff');g.fillStyle=a;g.fillRect(0,0,W,300);
 g.fillStyle='#fff';for(const[x,y,s]of[[160,60,1.1],[2180,48,1.2]]){g.beginPath();g.ellipse(x,y,64*s,17*s,0,0,TAU);g.ellipse(x-26*s,y-13*s,27*s,19*s,0,0,TAU);g.ellipse(x+18*s,y-17*s,34*s,24*s,0,0,TAU);g.fill()}
 for(let i=0;i<70;i++){g.fillStyle=['#e8823a','#d9602f','#f0b040','#5aa05a'][i%4];g.beginPath();g.ellipse(i*36,236+r()*12,34,30+r()*24,0,0,TAU);g.fill()}
 // 학교
 box2(g,560,66,1160,204,'#fff0d2',3,3);box2(g,1050,30,190,240,'#ffd9a0',3,3);box2(g,546,54,512,16,'#c8533a',3,2);box2(g,1232,54,502,16,'#c8533a',3,2);P(g,poly(1036,32,1145,-14,1254,32),'#c8533a',3);
 for(let f=0;f<3;f++)for(let i=0;i<11;i++){const x=584+i*42+(i>5?0:0);for(const o of[0,660])box2(g,x+o,84+f*60,32,36,'#8fd0f2',1,1.6)}
 P(g,ell(1145,72,25),'#fffdf6',3);P(g,g=>{g.moveTo(1145,72);g.lineTo(1145,55);g.moveTo(1145,72);g.lineTo(1157,78)},null,3);box2(g,1112,196,66,74,'#7a4a34',3,2.4);text(g,'가을 운동회',1145,140,33,'#c8323a');
 a=g.createLinearGradient(0,250,0,H);a.addColorStop(0,'#f7d9a2');a.addColorStop(1,'#eebf7d');g.fillStyle=a;g.fillRect(0,262,W,H);
 g.fillStyle='#8fc46a';g.beginPath();g.moveTo(0,1270);g.quadraticCurveTo(1200,1215,2400,1270);g.lineTo(W,H);g.lineTo(0,H);g.fill();
 for(let i=0;i<700;i++){const x=r()*W,y=270+r()*(H-270),gr=y>1262;g.fillStyle=gr?'#7ab458':r()<.5?'#e3b06c':'#fbe3b8';g.beginPath();g.ellipse(x,y,3+r()*8,1.4+r()*2,0,0,TAU);g.fill()}
 // 만국기
 const fl=['#e5372c','#ffc828','#2447c9','#2f9e5b','#fffdf6','#ff8fb5'];for(const[x0,y0,x1,y1,sg]of[[0,150,1145,24,120],[1145,24,2400,150,120],[0,268,1145,60,110],[1145,60,2400,268,110]]){P(g,g=>{g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2,(y0+y1)/2+sg,x1,y1)},null,1.6);for(let i=1;i<26;i++){const t=i/26,x=(1-t)**2*x0+2*t*(1-t)*(x0+x1)/2+t*t*x1,y=(1-t)**2*y0+2*t*(1-t)*((y0+y1)/2+sg)+t*t*y1;P(g,poly(x-10,y,x+10,y,x+9,y+17,x-9,y+17),fl[i%6],1.2)}}
 // 달리기 길
 P(g,ell(TRACK[0],TRACK[1],TRACK[2],TRACK[3]),'#dd7650',3);g.strokeStyle='#fffdf6';g.lineWidth=4;for(const k of[.94,.875,.81]){g.beginPath();g.ellipse(TRACK[0],TRACK[1],TRACK[2]*k,TRACK[3]*k,0,0,TAU);g.stroke()}P(g,ell(TRACK[0],TRACK[1],TRACK[2]*.75,TRACK[3]*.75),'#a6d07a',3);
 g.fillStyle='#fffdf6';for(let i=0;i<7;i++)for(let j=0;j<2;j++)if((i+j)%2)g.fillRect(1030+j*11,1142+i*11,11,11);
 for(const[x,c]of[[1850,'#e5372c'],[1910,'#2447c9'],[1970,'#ffc828'],[2030,'#2f9e5b']])for(const y of[770,812]){g.strokeStyle=c;g.lineWidth=5;g.beginPath();g.ellipse(x+(y>800?26:0),y,24,11,0,0,TAU);g.stroke()}
}
/* ───────── 4판 밤의 학교 ───────── */
const FL=[500,800,1100],RX=90,RW=555;
const F={ // 벽에 붙은 물건 (x 가운데, y 바닥)
 shelf:(g,x,y)=>{box2(g,x-46,y-150,92,150,'#8b5a3c',3,2);const c=['#e5372c','#ffc828','#58b9ee','#2f9e5b','#9a5bd0','#ff8fb5','#fffdf6'];for(let j=0;j<4;j++){g.fillStyle='#5b3b2e';g.fillRect(x-41,y-144+j*36,82,31);for(let i=0;i<9;i++)box2(g,x-40+i*8.8,y-140+j*36+(i*j%3)*3,7.6,27-(i*j%3)*3,c[(i*3+j)%7],1,.9)}},
 board:(g,x,y,s)=>{box2(g,x-95,y-165,190,88,'#c98a58',4,2);box2(g,x-88,y-158,176,74,'#1f6b52',2,1.4);text(g,s,x,y-121,25,'#fffdf6')},
 bones:(g,x,y)=>{box2(g,x-22,y-6,44,6,'#5c6b85',2);P(g,g=>{g.moveTo(x+18,y-6);g.lineTo(x+18,y-126);g.lineTo(x,y-126)},null,3);P(g,ell(x,y-106,15,16),'#fffdf6',2);g.fillStyle=INK;g.beginPath();g.ellipse(x-5,y-107,4,5,0,0,TAU);g.ellipse(x+6,y-107,4,5,0,0,TAU);g.fill();for(let i=0;i<4;i++)box2(g,x-13+i,y-86+i*9,26-i*2,5.5,'#fffdf6',2.5,1.4);for(const s of[-1,1]){tube(g,[x+s*13,y-82,x+s*22,y-64,x+s*17,y-46],'#fffdf6',3);tube(g,[x+s*6,y-48,x+s*8,y-28,x+s*7,y-9],'#fffdf6',3.4)}},
 lab:(g,x,y)=>{box2(g,x-80,y-48,160,48,'#6d7f9c',3,2);box2(g,x-86,y-56,172,10,'#2c3a55',3,2);[['#58b9ee',-60],['#e5372c',-28],['#ffc828',6],['#2f9e5b',40]].forEach(([c,d],i)=>i%2?box2(g,x+d-5,y-84,10,28,c,4,1.6):P(g,poly(x+d-4,y-84,x+d+4,y-84,x+d+4,y-72,x+d+14,y-56,x+d-14,y-56,x+d-4,y-72),c,1.6))},
 piano:(g,x,y)=>{box2(g,x-75,y-100,150,100,'#2c2440',4,2);box2(g,x-82,y-58,164,16,'#fffdf6',2,2);g.fillStyle=INK;for(let i=0;i<19;i++)if(i%7!==2&&i%7!==6)g.fillRect(x-78+i*8.3,y-58,4.6,9);box2(g,x-30,y-90,60,24,'#fffdf6',2,1.4);text(g,'♪ ♬',x,y-77,17,INK)},
 drum:(g,x,y)=>{P(g,ell(x,y-28,30,28),'#e5372c',2.4);P(g,ell(x,y-28,21,20),'#fffdf6',2);for(const s of[-1,1]){box2(g,x+s*32-15,y-66,30,18,'#58b9ee',3,2);P(g,ell(x+s*46,y-92,20,4),'#ffc828',1.6);P(g,g=>{g.moveTo(x+s*46,y-90);g.lineTo(x+s*46,y)},null,1.8)}},
 easel:(g,x,y)=>{P(g,g=>{g.moveTo(x-22,y);g.lineTo(x,y-116);g.lineTo(x+22,y)},null,4);box2(g,x-32,y-104,64,54,'#fffdf6',2,2);g.fillStyle='#58b9ee';g.fillRect(x-28,y-100,56,28);g.fillStyle='#2f9e5b';g.fillRect(x-28,y-72,56,18);g.fillStyle='#ffc828';g.beginPath();g.arc(x+13,y-88,8,0,TAU);g.fill()},
 pc:(g,x,y)=>{box2(g,x-52,y-42,104,8,'#c98a58',2,2);for(const d of[-46,42])box2(g,x+d-2,y-36,6,36,'#8a93a8',1);for(const d of[-26,26]){box2(g,x+d-21,y-82,42,30,'#2c2440',3,2);box2(g,x+d-17,y-78,34,22,'#7ce0c0',1,1);box2(g,x+d-4,y-52,8,10,'#2c2440',1)}},
 bed:(g,x,y)=>{box2(g,x-66,y-34,132,18,'#fffdf6',5,2);box2(g,x-20,y-40,86,24,'#58b9ee',6,2);box2(g,x-62,y-46,34,16,'#fff',7,1.6);for(const d of[-62,56])box2(g,x+d,y-54,6,54,'#8a93a8',1);P(g,g=>{g.moveTo(x-70,y-150);g.lineTo(x+70,y-150)},null,3);box2(g,x+40,y-150,32,110,'#bfe6dc',3,1.8)},
 cross:(g,x,y)=>{box2(g,x-32,y-130,64,58,'#fffdf6',5,2);g.fillStyle='#e5372c';g.fillRect(x-7,y-122,14,42);g.fillRect(x-21,y-108,42,14)},
 locker:(g,x,y)=>{for(let i=0;i<4;i++){box2(g,x-60+i*30,y-124,30,124,['#58b9ee','#ffc828'][i%2],1,2);for(let k=0;k<3;k++){g.fillStyle=INK;g.fillRect(x-52+i*30,y-114+k*6,14,2.4)}P(g,ell(x-38+i*30,y-58,2.4),'#fffdf6',1)}},
 mats:(g,x,y)=>{for(let i=0;i<5;i++)box2(g,x-62+(i%2)*5,y-15-i*15,118,15,['#2447c9','#2f9e5b'][i%2],4,2)},
 balls:(g,x,y)=>{for(const[a,b,c]of[[-24,-62,'#ff8a2b'],[2,-66,'#fffdf6'],[27,-61,'#ffc828'],[-10,-82,'#e5372c'],[15,-84,'#ff8a2b']])P(g,ell(x+a,y+b,14),c,2);box2(g,x-42,y-54,84,54,'#ffffff44',3,2.4);for(let i=0;i<5;i++)P(g,g=>{g.moveTo(x-28+i*14,y-54);g.lineTo(x-28+i*14,y)},null,1.6)},
 mike:(g,x,y)=>{box2(g,x-80,y-46,160,46,'#6b4a8f',4,2);box2(g,x-86,y-54,172,10,'#c4437f',3,2);for(const d of[-40,30]){P(g,g=>{g.moveTo(x+d,y-54);g.lineTo(x+d+8,y-76)},null,3);P(g,ell(x+d+10,y-83,7,9),'#3b3357',2)}box2(g,x-34,y-150,68,30,'#e5372c',6,2.4);text(g,'방송 중',x,y-134,20,'#fffdf6')},
 trophy:(g,x,y)=>{box2(g,x-52,y-110,104,110,'#8b5a3c',3,2);for(let j=0;j<2;j++){box2(g,x-46,y-104+j*50,92,44,'#ffe9b8',2,1.4);for(let i=0;i<3;i++){const a=x-28+i*28,b=y-64+j*50;P(g,g=>{g.moveTo(a-9,b-30);g.lineTo(a+9,b-30);g.quadraticCurveTo(a+8,b-14,a,b-13);g.quadraticCurveTo(a-8,b-14,a-9,b-30)},'#ffc828',1.4);box2(g,a-6,b-9,12,6,'#b98a00',1,1)}}},
 desk:(g,x,y)=>{box2(g,x-60,y-44,120,44,'#a8653f',3,2);box2(g,x-66,y-52,132,10,'#c98a58',3,2);box2(g,x-40,y-78,36,26,'#2c2440',2,1.8);for(let i=0;i<4;i++)box2(g,x+14,y-57-i*5,34,5,['#fffdf6','#ff8fb5','#fffdf6','#58b9ee'][i],1,1)},
 fridge:(g,x,y)=>{box2(g,x-34,y-140,68,140,'#dfe9f2',5,2.4);P(g,g=>{g.moveTo(x-34,y-88);g.lineTo(x+34,y-88)},null,2);box2(g,x+20,y-124,5,24,'#8a93a8',2);box2(g,x+20,y-78,5,30,'#8a93a8',2)},
 pots:(g,x,y)=>{box2(g,x-78,y-50,156,50,'#c7d3df',3,2);for(const d of[-44,34]){box2(g,x+d-28,y-84,56,34,'#8a93a8',4,2);box2(g,x+d-31,y-90,62,8,'#aab9c9',4,2)}},
 door:(g,x,y)=>{box2(g,x-70,y-160,140,160,'#5c8fc9',4,3);box2(g,x-62,y-152,60,146,'#bfe6ff',2,2);box2(g,x+2,y-152,60,146,'#bfe6ff',2,2);box2(g,x-74,y-190,148,28,'#ffc828',5,2.4);text(g,'강북초등학교',x,y-175,19,INK)},
 easy:(g,x,y)=>{box2(g,x-58,y-58,116,36,'#c4437f',10,2);box2(g,x-66,y-42,132,30,'#e06aa0',10,2)}};
const furn=(k,x,y,s)=>thing(y,box(x-60,y-90,x+60,y),[x-10,y-40,x+10,y-10],g=>F[k](g,x,y,s));
const ghost=(x,y)=>thing(y,(px,py)=>Math.hypot((px-x)/15,(py-y+26)/22)<1,[x-10,y-6,x+10,y+3],g=>{P(g,g=>{g.moveTo(x-16,y-4);g.lineTo(x-16,y-28);g.arc(x,y-30,16,Math.PI,0);g.lineTo(x+16,y-4);g.quadraticCurveTo(x+11,y-11,x+6,y-4);g.quadraticCurveTo(x,y-11,x-6,y-4);g.quadraticCurveTo(x-11,y-11,x-16,y-4)},'#f1f4ff',1.8);g.fillStyle=INK;for(const d of[-5,6]){g.beginPath();g.ellipse(x+d,y-31,2.2,3.2,0,0,TAU);g.fill()}P(g,ell(x+.5,y-22,2.6,3.2),'#8e2436',1);g.fillStyle='rgba(240,80,90,.4)';g.beginPath();g.arc(x-9,y-25,2.6,0,TAU);g.arc(x+10,y-25,2.6,0,TAU);g.fill()});
const camp=(x,y,c)=>thing(y,tri(x,y-98,y,86),[x-88,y-26,x+88,y+4],g=>{P(g,poly(x-86,y,x,y-98,x+86,y),c,2.4);P(g,poly(x+20,y-76,x+86,y,x+34,y),'rgba(42,20,90,.2)',0);P(g,poly(x-26,y,x,y-78,x+26,y),'#ffe58a',2);P(g,poly(x,y-78,x-26,y,x-34,y),'#fffdf6',1.6)});
const slide=(x,y)=>thing(y,(px,py)=>box(x-30,y-130,x+30,y-60)(px,py)||(px>x+20&&px<x+150&&Math.abs(py-(y-84+(px-x-20)*.62))<11),[x-34,y-10,x+150,y+4],g=>{for(const d of[-28,28])box2(g,x+d-4,y-130,8,130,'#2447c9',2,2);for(let i=0;i<5;i++)box2(g,x-26,y-18-i*17,52,6,'#ffc828',2,1.4);box2(g,x-34,y-94,68,10,'#e5372c',3,2);P(g,poly(x-40,y-126,x,y-160,x+40,y-126),'#e5372c',2.4);tube(g,[x+30,y-88,x+90,y-40,x+148,y-8],'#58b9ee',15)});
const swing=(x,y)=>thing(y,null,[x-84,y-8,x-70,y+4],g=>{for(const s of[-1,1])P(g,g=>{g.moveTo(x+s*90,y);g.lineTo(x+s*72,y-130);g.lineTo(x+s*58,y-6)},null,5);P(g,g=>{g.moveTo(x-76,y-128);g.lineTo(x+76,y-128)},null,6);for(const d of[-30,30]){P(g,g=>{g.moveTo(x+d-11,y-126);g.lineTo(x+d-11,y-30);g.moveTo(x+d+11,y-126);g.lineTo(x+d+11,y-30)},null,1.8);box2(g,x+d-14,y-32,28,7,'#e5372c',2)}});
const ROOMS=[[['과학실','#a9d8ef'],['음악실','#f5c6d8'],['도서관','#f3dba6'],['방송실','#cdbdf0']],[['교실','#fbe0a0'],['미술실','#bfe3c0'],['컴퓨터실','#b9cdf5'],['보건실','#d3f0ea']],[['급식실','#ffd2a6'],['체육 창고','#cfd6e4'],['중앙 현관','#ffe9b8'],['교무실','#e6d2c0']]];
const FURN=[[['bones',90],['lab',240],['shelf',400],['bones',490]],[['piano',120],['drum',300],['board',450,'도레미파솔']],[['shelf',70],['shelf',180],['shelf',290],['easy',410],['shelf',505]],[['mike',150],['locker',330],['easy',470]],[['board',160,'내일 만나요'],['desk',340],['locker',475]],[['easel',80],['easel',190],['shelf',320],['easel',430],['easel',510]],[['pc',90],['pc',215],['pc',340],['pc',465]],[['bed',110],['cross',250],['bed',370],['shelf',500]],[['fridge',60],['pots',200],['fridge',330],['pots',460]],[['mats',110],['balls',250],['mats',390],['balls',500]],[['trophy',90],['door',278],['trophy',470]],[['desk',110],['shelf',240],['desk',370],['board',455,'회의 중']]];
function nightGround(g,r){
 let a=g.createLinearGradient(0,0,0,1200);a.addColorStop(0,'#1c2a6b');a.addColorStop(1,'#5a63b8');g.fillStyle=a;g.fillRect(0,0,W,H);
 g.fillStyle='#fff6c8';for(let i=0;i<130;i++){g.beginPath();g.arc(r()*W,r()*190,1+r()*2,0,TAU);g.fill()}
 P(g,ell(2150,86,54),'#ffe58a',0);g.fillStyle='#f5cf5a';for(const[x,y,q]of[[2130,70,10],[2168,100,14],[2172,62,6]]){g.beginPath();g.arc(x,y,q,0,TAU);g.fill()}
 g.fillStyle='#4a8a5c';g.beginPath();g.moveTo(0,1120);g.quadraticCurveTo(1200,1090,2400,1120);g.lineTo(W,H);g.lineTo(0,H);g.fill();for(let i=0;i<420;i++){g.fillStyle=r()<.5?'#3d7850':'#5a9c6a';g.beginPath();g.ellipse(r()*W,1135+r()*360,3+r()*9,1.4+r()*2,0,0,TAU);g.fill()}
 g.strokeStyle='#d9bf8c';g.lineWidth=110;g.lineCap='butt';g.beginPath();g.moveTo(1478,1100);g.quadraticCurveTo(1470,1300,1300,1520);g.stroke();
 P(g,poly(60,204,120,150,2280,150,2340,204),'#c8533a',3);for(const x of[420,1720])box2(g,x,104,70,70,'#e8a070',2,3);
 box2(g,RX-14,196,RW*4+28,916,'#e8c7a0',2,3);
 FL.forEach((b,f)=>ROOMS[f].forEach(([n,c],i)=>{const x=RX+i*RW;g.fillStyle=c;g.fillRect(x,b-292,RW,200);g.fillStyle='rgba(42,20,90,.07)';g.fillRect(x,b-132,RW,40);g.fillStyle=f===2&&i===2?'#d8c4a8':['#c99a68','#b98a5c'][(i+f)%2];g.fillRect(x,b-92,RW,92);g.strokeStyle='rgba(60,30,20,.2)';g.lineWidth=2;for(let k=1;k<4;k++){g.beginPath();g.moveTo(x,b-92+k*23);g.lineTo(x+RW,b-92+k*23);g.stroke()}
  for(const d of[60,RW-150]){box2(g,x+d,b-270,90,62,'#fffdf6',3,2);box2(g,x+d+6,b-264,78,50,'#2b3c8f',1,1.6);g.fillStyle='#ffe58a';g.fillRect(x+d+20+i*8,b-250+f*6,4,4)}
  box2(g,x+RW/2-66,b-284,132,38,'#2447c9',7,2.4);text(g,n,x+RW/2,b-264,25,'#fffdf6');
  P(g,g=>{g.moveTo(x,b-92);g.lineTo(x+RW,b-92)},null,2);if(i)box2(g,x-7,b-292,14,292-70,'#e8c7a0',0,2)}));
 for(const b of[200,...FL])box2(g,RX-20,b-2,RW*4+40,14,'#c98a58',2,2.4);
}
/* ───────── 네 판 묶음 ───────── */
const SHADE='#f0432a';
const SC=[
 {name:'눈 축제',rule:'전단 그림을 보고 똑같은 사람을 찾아요.',ground,minY:262,mul:1,tw:1,hats:['beanie','cat','cone','ear','flap'],crimes:CRIMES,make:snowScene},
 {name:'급식실',rule:'꼭 닮은 가짜가 훨씬 많아요. 끝까지 비교해요.',ground:cafeGround,minY:372,mul:1,tw:1.7,neck:1,hats:['cap','ribbon','band','bucket','beanie'],crimes:['돈가스를 두 번 받아 간 사람','깍두기를 옆 식판에 몰래 옮긴 사람','귤껍질을 식탁 밑에 숨긴 사람','카레를 옷에 묻히고 모른 척한 사람','우유로 콧수염을 그린 사람'],
  make({r,add,ppl,w,rnd,free}){
   add(sink(130,430),trayStack(2215,430),water(345,418),water(395,418),bin(2075,424,'잔반','#2f9e5b'),bin(2365,436,'휴지','#5c6b85'),sign(2215,520,'식판 놓는 곳','#2447c9',142),sign(130,515,'손 씻는 곳','#2447c9',124));
   const f=[['#e0952f','#fff','#c9772c'],['#c9772c','#e0952f','#fff'],['#e5372c','#4fae5a','#ffd84d'],['#ff8a2b','#fff','#e0952f'],['#8b5a3c','#ffd84d','#4fae5a']];
   [560,860,1160,1460,1760].forEach((x,i)=>{add(counter(x,372,270,f[i]));for(const d of[-78,0,78])ppl.push({x:x+d,y:334,pose:'hold',mood:1,keep:1,id:{hat:'chef',hatCol:'하양',hatPat:'plain',glass:r()<.3?1:0,scarf:'하늘',neck:1,coat:'하양',coatPat:'plain',pants:'남색',mit:'하늘',hair:'#3a2a2a',hairS:'short',skin:w('#ffd9b8','#ffe3cc','#f2bd92')}})});
   const T=[];for(let j=0;j<6;j++)for(let i=0;i<4;i++)T.push([325+i*583,650+j*158]);
   const far=[],near=[];for(const[x,y]of T){if(x>400&&x<1000&&y>1400)continue;add(table(x,y,450,r));for(let k=0;k<12;k++){far.push([x-198+k*36,y-34]);near.push([x-198+k*36,y+15])}}
   for(const[x,y]of[[40,600],[2365,600],[2370,1470],[34,1470],[616,1475],[1200,560],[1790,1470],[1205,1060]])add(plant(x,y,1.15));add(table(908,1455,280,r));
   return[[.32,()=>w(...far),()=>({pose:w('sit2','cheer','wave','hold','stand','hold')}),20,9],[.14,()=>w(...near),()=>({pose:'stand',back:r()<.8,seat:1}),20,9],[.2,()=>[rnd(260,2050),rnd(392,560)],()=>({pose:w('hold','hold','stand','point','wave'),back:r()<.22,item:w('tray','tray',0)}),24,14],[.34,()=>[rnd(20,W-20),rnd(560,H-8)],()=>({pose:w('hold','hold','stand','run','wave','point'),back:r()<.12,item:w('tray','tray','cup',0)}),26,15]]}},
 {name:'운동회',rule:'처음에는 글 단서만 보고 찾아요. 시간이 지나면 그림도 나와요.',ground:sportGround,minY:300,mul:1,tw:.6,neck:1,text:1,hats:['cap','sweat','party','bucket','ribbon'],crimes:['줄다리기 줄을 몰래 묶어 둔 사람','과자 따먹기에서 손을 쓴 사람','큰 공을 타고 도망간 사람','점수판을 살짝 바꿔 놓은 사람','김밥을 하나씩 다 먹어 본 사람'],
  make({r,add,ppl,w,rnd}){
   add(tent(170,440,'청군','#2447c9'),tent(470,432,'백군','#e87ba4'),tent(1790,432,'본부석','#2f9e5b'),tent(2110,440,'보건실','#e5372c'),gourd(2000,760,'#e5372c'),gourd(2240,742,'#2447c9'),bigBall(720,1000,64,['#e5372c','#ffc828','#2447c9']),bigBall(1330,1010,64,['#2f9e5b','#ff8fb5','#ff8a2b']),podium(2060,1120),arch(1040,1165,'결승선'),
    rope(560,1520,850),snack(1840,2300,1300),vault(2300,960),vault(1960,935),sign(1700,1195,'과자 따먹기','#e5372c',140),sign(90,1180,'도시락 먹는 곳','#2f9e5b',168),dog(330,700,'#e9b872'),dog(1650,620,'#fffdf6',1),dog(1160,1400,'#a8734a'),dog(2330,1390,'#8d8aa5',1));
   const M=[[200,1300,'#e5372c'],[430,1390,'#58b9ee'],[660,1300,'#ffc828'],[880,1410,'#9a5bd0'],[1130,1320,'#2f9e5b'],[1370,1410,'#ff8fb5'],[1600,1320,'#2447c9'],[220,1470,'#2f9e5b'],[1830,1430,'#e5372c'],[2080,1470,'#ffc828']];for(const m of M)add(mat(...m,r));
   for(const[x,y,s,c]of[[40,330,1.1],[700,322,.95,'#f0b040'],[1560,325,1,'#e8703a'],[2360,340,1.1,'#f0b040'],[40,900,1.2,'#e8703a'],[60,1420,1.2,'#f0b040'],[2360,1200,1.2],[2340,1480,1.2,'#e8703a'],[1010,1490,1.05,'#5aa05a'],[1960,1370,1,'#f0b040']])add(leafTree(x,y,s,c));
   add(stall(1440,430,'솜사탕','#e87ba4',GOODS.cup),stall(1180,424,'시원한 물','#2447c9',GOODS.cup),stall(890,430,'떡볶이','#e5372c',GOODS.dog));
   const cols=['빨강','하늘','노랑'];[[-70,42,'cheer'],[0,62,'cheer'],[70,30,'wave']].forEach(([d,h,p])=>ppl.push({x:2060+d,y:1120-h,sy:1120.5,pose:p,mood:1,keep:1,id:0}));
   const tug=[];for(let k=0;k<12;k++){tug.push([590+k*34,850,0],[1115+k*34,850,1])}let tk=0;
   const inT=(x,y,k)=>((x-TRACK[0])/(TRACK[2]*k))**2+((y-TRACK[1])/(TRACK[3]*k))**2<1;let last=0;
   return[[.05,()=>{last=tug[tk++%24];return last},()=>({pose:'pull',tilt:-.2,flip:!!last[2],mood:r()<.5}),16,6],
    [.13,()=>{const a=r()*TAU,q=rnd(.8,.96);return[TRACK[0]+Math.cos(a)*q*TRACK[2],TRACK[1]+Math.sin(a)*q*TRACK[3]]},()=>({pose:w('run','run','run','cheer')}),30,18],
    [.15,()=>[rnd(30,2360),rnd(446,585)],()=>({pose:w('cheer','wave','stand','point','hold'),back:r()<.2,item:w(0,'flag','cup',0)}),23,13],
    [.1,()=>{const[x,y]=w(...M);return[x+rnd(-78,78),y+rnd(-44,14)]},()=>({pose:'sit'}),34,14],
    [.13,()=>[rnd(1860,2380),rnd(640,860)],()=>({pose:w('cheer','cheer','wave','point'),back:r()<.2,item:w('ball2',0)}),24,14],
    [.09,()=>[rnd(1840,2310),rnd(1210,1296)],()=>({pose:w('cheer','stand','stand','wave')}),23,13],
    [.12,()=>{const a=r()*TAU,q=Math.sqrt(r())*.7;return[TRACK[0]+Math.cos(a)*q*TRACK[2],TRACK[1]+Math.sin(a)*q*TRACK[3]]},()=>({pose:w('run','cheer','point','wave','stand')}),27,16,(x,y)=>Math.abs(y-852)>26],
    [.23,()=>[rnd(20,W-20),rnd(450,H-8)],()=>({pose:w('stand','run','wave','hold','point'),back:r()<.14,item:w(0,0,'balloon','camera','cup')}),28,17,(x,y)=>!inT(x,y,1.02)]]}},
 {name:'밤의 학교',rule:'불이 꺼졌어요! 손전등으로 비춘 곳만 보여요. 가끔 달빛이 비쳐요.',ground:nightGround,minY:300,mul:.75,tw:1,dark:1,hats:['cone','bunny','cap','ribbon','beanie'],crimes:['과학실 해골과 춤춘 사람','음악실 피아노를 몰래 친 사람','방송실에서 방귀 소리를 튼 사람','베개 싸움을 시작한 사람','급식실 간식을 찾아 나선 사람'],
  make({r,add,ppl,w,rnd}){
   FL.forEach((b,f)=>{for(let i=0;i<4;i++)for(const[k,x,s]of FURN[f*4+i])add(furn(k,RX+i*RW+x,b-88,s))});
   for(const[x,y]of[[410,470],[1330,488],[1900,455],[700,770],[1560,780],[2250,768],[330,1068],[960,1086],[2010,1060],[620,1300],[1720,1440],[2310,1290]])add(ghost(x,y));
   add(camp(240,1290,'#e5372c'),camp(520,1420,'#2447c9'),camp(860,1300,'#ff8a2b'),camp(1010,1460,'#9a5bd0'),fire(690,1400),slide(1690,1330),swing(2080,1400),bench(1500,1430),bench(420,1300));
   for(const[x,y,s]of[[40,1230,1.2],[1240,1250,1],[2360,1250,1.2],[70,1480,1.2],[1420,1310,.9],[2330,1480,1.2],[1880,1230,.95]])add(leafTree(x,y,s,'#3f8f6b'));for(const[x,y]of[[1200,1390],[1560,1200],[1900,1470],[640,1210]])add(lamp(x,y));
   const wall=x=>[1,2,3].every(i=>Math.abs(x-RX-i*RW)>20);
   return[...FL.map(b=>[.21,()=>[rnd(RX+16,RX+RW*4-16),rnd(b-84,b-5)],()=>({pose:w('stand','wave','cheer','run','hold','point'),back:r()<.13,item:w(0,0,'pillow','lantern')}),23,13,x=>wall(x)]),
    [.37,()=>[rnd(20,W-20),rnd(1165,H-8)],()=>({pose:w('stand','wave','cheer','run','hold','sit','point'),back:r()<.14,item:w(0,'lantern','pillow','cup')}),26,15]]}}];


/* ───────── 결승 숨바꼭질 도구 ───────── */
const POSES=['stand','wave','cheer','hold','point','run','sit'];
const castId=(id,si)=>({...id,neck:SC[si].neck||0,mit:SC[si].neck?null:id.mit||'빨강'});
const castOf=game=>Object.keys(game.cast||{}).sort().map(pid=>({pid,n:game.cast[pid].n,id:castId(game.cast[pid].id,game.si)}));
/* 숨을 수 있는 자리면 '', 아니면 이유 */
function spotNo(G,x,y){if(x<20||x>W-20||y>H-6)return'그림 안쪽에 숨어 주세요';if(y<SC[G.sc].minY||(SC[G.sc].dark&&y<1140&&!FL.some(b=>y>b-86&&y<b-3)))return'바닥이 있는 곳에 숨어 주세요';
 if(G.feet.some(f=>x>f[0]-4&&x<f[2]+4&&y>f[1]&&y<f[3]+2))return'물건과 겹쳐요. 조금 옆이나 앞에 숨어요';const c=cover(G.all,{x,y});return c.head>.24||c.hid>.5?'너무 가려졌어요. 얼굴은 보여야 해요':''}
/* 안 숨은 친구는 자동으로, 같은 자리에 겹친 친구는 조금 옆으로 */
function settleSpots(G,cast,spots,seed){const out={},r=rng(seed+99),hit=(x,y)=>Object.values(out).some(o=>Math.abs(o.x-x)<20&&Math.abs(o.y-y)<14);
 for(const c of cast){let s=spots&&spots[c.pid];if(s){let k=0;const x0=s.x;while(hit(s.x,s.y)&&k<14){k++;s={...s,x:x0+(k%2?1:-1)*Math.ceil(k/2)*21}}if(hit(s.x,s.y)||s.x<20||s.x>W-20)s=null}
  for(let t=0;!s&&t<4000;t++){const x=30+r()*(W-60),y=SC[G.sc].minY+r()*(H-SC[G.sc].minY-10);if(!spotNo(G,x,y)&&!hit(x,y))s={x:Math.round(x),y:Math.round(y),pose:POSES[r()*6|0],flip:r()<.5,auto:true}}
  out[c.pid]={x:s.x,y:s.y,pose:s.pose||'stand',flip:!!s.flip,auto:!!s.auto}}return out}
function addCast(G,cast,spots){G.cast=[];for(const c of cast){const s=spots[c.pid];if(!s)continue;const p={...s,id:c.id,cast:c.pid,n:c.n,mood:0};G.cast.push(p);G.ppl.push(p);G.all.push({k:1,y:p.y,p})}G.all.sort((a,b)=>a.y-b.y);return G}
/* 그림 전체를 캔버스에 (TV용) */
function drawWhole(g,k,ox=0,oy=0){g.save();g.setTransform(k,0,0,k,ox,oy);SC[G.sc].ground(g,rng(77));for(const e of G.all)e.k?person(g,e.p):e.t.draw(g);g.restore()}
/* 내 캐릭터 */
const cleanId=id=>({hat:'beanie',hatCol:'빨강',hatPat:'plain',glass:0,scarf:'노랑',coat:'하늘',coatPat:'plain',pants:'남색',mit:'빨강',hair:'#3a2a2a',hairS:'short',skin:'#ffd9b8',...JSON.parse(JSON.stringify(id||{})),neck:0});
const newId=()=>{const r=Math.random,id=randomId(r,1,{hats:HATS_ALL});delete id.bag;delete id.neck;return cleanId(id)};
const JUA='25px Jua',JUATXT='호떡붕어빵어묵군고구마핫초코썰매장얼음판낚시눈사람대회싸움꽃노래자랑오늘은카레돈가스깍두기귤골고루먹요차례를지켜남않꼭씹식판놓는곳손씻잔반휴가을운동결승선청백본부보건실솜사탕원한물떡볶이과자따도시락학음악서방송교미술컴퓨터급체육창중앙현관무내일만나도레미파솔의중강북초등?♪♬123';
const fontReady=()=>Promise.race([Promise.resolve(document.fonts&&document.fonts.load(JUA,JUATXT)).catch(()=>0),new Promise(r=>setTimeout(r,2500))]);

/* ───────── 전단 그림·글 단서 ───────── */
function portrait(cv,id){const g=cv.getContext('2d'),s=cv.width/50;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.fillStyle='#cfe3ff';g.beginPath();g.roundRect(0,0,cv.width,cv.height,cv.width*.06);g.fill();g.save();g.beginPath();g.roundRect(0,0,cv.width,cv.height,cv.width*.06);g.clip();g.translate(cv.width/2,cv.height*.95);g.scale(s*.66,s*.66);g.translate(-1,0);person(g,{id},1);g.restore()}

const CW={빨강:'빨간색',주황:'주황색',노랑:'노란색',초록:'초록색',하늘:'하늘색',남색:'남색',보라:'보라색',분홍:'분홍색',하양:'하얀색',갈색:'갈색'},HW={beanie:'방울모자',cap:'야구모자',sweat:'이마띠',party:'뾰족한 고깔모자',bucket:'챙이 둥근 모자',ribbon:'머리 리본',band:'머리띠',bunny:'토끼 귀 머리띠',cone:'긴 고깔모자'};
function clues(id,seed){const r=rng(seed),l=[HW[id.hat]+({sweat:'를 했어요',ribbon:'을 했어요'}[id.hat]||'를 썼어요'),'머리에 쓴 것은 '+(id.hatPat==='stripe'||NOPAT.has(id.hat)?'':'무늬 없는 ')+CW[id.hatCol]+(id.hatPat==='stripe'?' 줄무늬':''),'옷은 '+(id.coatPat==='plain'?'무늬 없는 ':'')+CW[id.coat]+{plain:'',stripe:' 줄무늬',dot:' 점무늬',button:'이고 단추가 있어요'}[id.coatPat],['안경을 안 썼어요','동그란 안경을 썼어요','고글을 썼어요'][id.glass],'목수건은 '+CW[id.scarf],'바지는 '+CW[id.pants]];for(let i=l.length-1;i>0;i--){const j=r()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}return l}
function mystery(cv,id){portrait(cv,id);const g=cv.getContext('2d'),t=document.createElement('canvas');t.width=cv.width;t.height=cv.height;const h=t.getContext('2d'),s=cv.width/50*.66;h.translate(cv.width/2-s,cv.height*.95);h.scale(s,s);person(h,{id:{...id,hat:'none',hairS:'short'}},1);h.setTransform(1,0,0,1,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#2447c9';h.fillRect(0,0,t.width,t.height);g.fillStyle='#cfe3ff';g.beginPath();g.roundRect(0,0,cv.width,cv.height,cv.width*.06);g.fill();g.drawImage(t,0,0);text(g,'?',cv.width/2,cv.height*.6,cv.width*.62,'#ffcf33')}

/* ───────── 소리 ───────── */
let ac=null,mute=false;
const beep=(f,at=0,d=.13,type='triangle',v=.16)=>{if(mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)};
const SFX={ok:()=>[523,659,784,1047].forEach((f,i)=>beep(f,i*.08,.22)),no:()=>{beep(180,0,.3,'sawtooth',.1);beep(130,.12,.4,'sawtooth',.1)},hint:()=>{beep(700);beep(900,.12)},tick:()=>beep(880,0,.06),end:()=>[784,659,784,1047].forEach((f,i)=>beep(f,i*.15,.3))};


/* 배경음악 — 저작권이 끝난 옛 곡을 이 게임용으로 새로 편곡해 브라우저가 직접 연주함 (음원 파일 없음)
   snow 징글벨(1857) · cafe 비행기 가락+작은 별 · sport 오펜바흐 캉캉(1858)+양키 두들 · night 그리그 산왕의 궁전에서(1875) · joy 베토벤 환희의 송가(1824) */
const BGM=(()=>{
 const PC={c:0,d:2,e:4,f:5,g:7,a:9,b:11},midi=s=>12*(+s.slice(-1)+1)+PC[s[0]]+(s[1]==='#'?1:s[1]==='b'?-1:0);
 // 'e5/.5' = 미, 반 박. 박 표시가 없으면 한 박, r 은 쉼표
 const line=(s,up=0)=>{let b=0;const o=[];for(const t of s.trim().split(/[\s|]+/)){const[n,d]=t.split('/'),k=d?+d:1;if(n!=='r')o.push({b,d:k,m:midi(n)+up});b+=k}return{o,len:b}};
 const CH={C:[48,64,67],F:[41,65,69],G:[43,62,65],D:[50,62,66],Am:[45,60,64],Em:[40,59,64],E:[40,59,62]};
 const V='g4 e5 d5 c5 | ',jingle=`${V} g4/3 g4/.5 g4/.5 | ${V} a4/3 r | a4 f5 e5 d5 | b4/3 r | g5 g5 f5 d5 | e5/3 r | ${V} g4/3 r | ${V} a4/3 a4 | a4 f5 e5 d5 | g5 g5 g5 g5 | a5 g5 f5 d5 | c5/2 g5/2`,
  J='e5 e5 e5/2 | e5 e5 e5/2 | e5 g5 c5/1.5 d5/.5 | e5/4 | f5 f5 f5/1.5 f5/.5 | f5 e5 e5 e5/.5 e5/.5 | ',
  chorus=J+'e5 d5 d5 e5 | d5/2 g5/2 | '+J+'g5 g5 f5 d5 | c5/4';
 const plane='e5/1.5 d5/.5 c5 d5 | e5 e5 e5/2 | d5 d5 d5/2 | e5 g5 g5/2 | e5/1.5 d5/.5 c5 d5 | e5 e5 e5/2 | d5 d5 e5/1.5 d5/.5 | c5/4',
  T1='c5 c5 g5 g5 | a5 a5 g5/2 | f5 f5 e5 e5 | d5 d5 c5/2 | ',T2='g5 g5 f5 f5 | e5 e5 d5/2 | ',star=T1+T2+T2+T1.replace(/ \| $/,'');
 const K='c5/2 | d5/.5 f5/.5 e5/.5 d5/.5 | g5 g5 | g5/.5 a5/.5 e5/.5 f5/.5 | d5 d5 | d5/.5 f5/.5 e5/.5 d5/.5 | ',
  cancan=K+'c5/.5 c6/.5 b5/.5 a5/.5 | g5/.5 f5/.5 e5/.5 d5/.5 | '+K+'c5/.5 g5/.5 d5/.5 e5/.5 | c5/2',
  h=s=>s.split(' ').map(n=>n+'/.5').join(' '),
  yankee=[h('c5 c5 d5 e5 c5 e5 d5 g4'),h('c5 c5 d5 e5'),'c5 b4',h('c5 c5 d5 e5 f5 e5 d5 c5'),h('b4 g4 a4 b4'),'c5 c5','a4/.75 b4/.25 a4/.5 g4/.5 a4/.5 b4/.5 c5','g4/.75 a4/.25 g4/.5 f4/.5 e4 g4','a4/.75 b4/.25 a4/.5 g4/.5 a4/.5 b4/.5 c5/.5 a4/.5','g4/.5 c5/.5 b4/.5 d5/.5 c5 c5'].join(' ');
 const N=h('a3 b3 c4 d4 e4 c4')+' e4 | d#4/.5 b3/.5 d#4 d4/.5 bb3/.5 d4 | '+h('a3 b3 c4 d4 e4 c4 e4 a4')+' | '+h('g4 e4 c4 e4')+' g4/2';
 const O='e5 e5 f5 g5 | g5 f5 e5 d5 | c5 c5 d5 e5 | ',joy=O+'e5/1.5 d5/.5 d5/2 | '+O+'d5/1.5 c5/.5 c5/2 | d5 d5 e5 c5 | d5 e5/.5 f5/.5 e5 c5 | d5 e5/.5 f5/.5 e5 d5 | c5 d5 g4/2 | '+O+'d5/1.5 c5/.5 c5/2';
 const rep=(s,n)=>Array(n).fill(s).join(' ');
 /* 화음은 두 박에 하나씩 */
 const bar=s=>s.split(' ').flatMap(c=>[c,c]),two=s=>s.split(' ');
 const SONG={
  snow:{bpm:196,tone:'bell',bells:1,parts:[[jingle,bar('C C C F F G G C C C C F F G G C')],[chorus,bar('C C C C F C D G C C C C F C G C')]]},
  cafe:{bpm:138,tone:'pluck',hat:1,parts:[[plane,bar('C C G C C C G C')],[star,two('C C F C F C G C C F C G C F C G C C F C F C G C')]]},
  sport:{bpm:152,tone:'pluck',hat:1,parts:[[cancan,two('C G C C G G C G C G C C G G C C')],[cancan,two('C G C C G G C G C G C C G G C C'),5],[yankee,two('C G C G C F G C F F C C F F G C')]]},
  night:{bpm:112,tone:'pizz',parts:[[rep(N,2),two(rep('Am Am E E Am Am C C',2))],[rep(N,2),two(rep('Am Am E E Am Am C C',2)),7],[rep(N,2),two(rep('Am Am E E Am Am C C',2)),12]]},
  joy:{bpm:126,tone:'bell',hat:1,parts:[[joy,two('C C G G C C G G C C G G C C G C G C G C G C G G C C G G C C G C')]]}};
 const cook=s=>{if(s.ev)return s;const ev=[];let at=0;for(const[mel,ch,up=0]of s.parts){const l=line(mel,up);for(const n of l.o)ev.push({b:at+n.b,d:n.d,m:n.m,k:s.tone});
   ch.forEach((c,i)=>{const[bs,x,y]=CH[c],u=up>6?up-12:up,b=at+i*2;ev.push({b,d:.8,m:bs+u,k:'bass'});ev.push({b:b+1,d:.4,m:x+u-(s.tone==='pizz'?12:0),k:'chord'},{b:b+1,d:.4,m:y+u-(s.tone==='pizz'?12:0),k:'chord'})});
   if(s.bells||s.hat)for(let b=0;b<l.len;b++)ev.push({b:at+b+(s.hat?.5:0),d:.1,k:s.bells?'sleigh':'hat'});
   if(ch.length*2!==l.len)console.error('박자가 안 맞음',l.len,ch.length*2);at+=l.len}
  s.ev=ev.sort((a,b)=>a.b-b.b);s.len=at;return s};
 let noise=null;
 function note(ctx,out,e,t,spb){const g=ctx.createGain(),f=440*2**((e.m-69)/12);g.connect(out);
  const osc=(type,fr,v,dur)=>{const o=ctx.createOscillator(),q=ctx.createGain();o.type=type;o.frequency.value=fr;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(v,t+.006);q.gain.exponentialRampToValueAtTime(.0006,t+dur);o.connect(q).connect(g);o.start(t);o.stop(t+dur+.02)};
  if(e.k==='bell'){const d=Math.max(.5,e.d*spb*1.5);osc('sine',f,.2,d);osc('sine',f*2,.07,d*.6);osc('sine',f*4,.03,.16)}
  else if(e.k==='pluck'){const d=Math.max(.18,Math.min(.6,e.d*spb*1.05));osc('triangle',f,.21,d);osc('sine',f*2,.05,d*.5)}
  else if(e.k==='pizz'){osc('triangle',f,.27,Math.min(.4,e.d*spb*.8));osc('sine',f*2,.08,.12)}
  else if(e.k==='bass')osc('triangle',f,.2,Math.min(.45,spb*1.1));
  else if(e.k==='chord')osc('triangle',f,.055,.17);
  else{if(!noise||noise.sampleRate!==ctx.sampleRate){noise=ctx.createBuffer(1,ctx.sampleRate*.12,ctx.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
   const s=ctx.createBufferSource(),h=ctx.createBiquadFilter();s.buffer=noise;h.type='highpass';h.frequency.value=e.k==='sleigh'?6500:8000;g.gain.setValueAtTime(e.k==='sleigh'?.05:.028,t);g.gain.exponentialRampToValueAtTime(.0005,t+(e.k==='sleigh'?.1:.05));s.connect(h).connect(g);s.start(t)}}
 let now=null,out=null,timer=0,i=0,when=0,beat=0,rate=1,vol=1;
 const step=()=>{if(!now||!ac||ac.state!=='running')return;const s=SONG[now];if(when<ac.currentTime-.3)when=ac.currentTime+.05;
  while(true){const e=s.ev[i],spb=60/s.bpm/rate,t=when+(e.b-beat)*spb;if(t>ac.currentTime+.3)break;note(ac,out,e,t,spb);when=t;beat=e.b;i++;if(i>=s.ev.length){when+=(s.len-beat)*spb;beat=0;i=0}}};
 return{SONG,cook,note,
  play(name,r=1){rate=r;if(name===now)return;this.stop();if(!name||!ac||!vol)return;cook(SONG[name]);now=name;out=ac.createGain();out.gain.value=vol;out.connect(ac.destination);i=0;beat=0;when=ac.currentTime+.08;timer=setInterval(step,60);step()},
  stop(){clearInterval(timer);if(out){const o=out,t=ac.currentTime;o.gain.setValueAtTime(o.gain.value,t);o.gain.linearRampToValueAtTime(0,t+.25);setTimeout(()=>o.disconnect(),500)}now=out=null},
  volume(v){vol=v;if(!v)this.stop();else if(out)out.gain.value=v},
  /* 학교 종소리: 웨스트민스터 차임(1793) */
  chime(){if(!ac||!vol)return;const g=ac.createGain();g.gain.value=vol*1.3;g.connect(ac.destination);['e5','c5','d5','g4','g4','d5','e5','c5'].forEach((n,k)=>note(ac,g,{k:'bell',m:midi(n),d:2},ac.currentTime+.05+k*.42+(k>3?.35:0),.7));setTimeout(()=>g.disconnect(),7000)},
  get now(){return now}}
})();
addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

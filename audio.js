'use strict';
/* Âm thanh Web Audio: không cần file, mở khóa sau lần chạm đầu */
(()=>{
const G=GAME,P=G.P;let ac,bus={},noise,zone='',timer=0,beat=0;
let V={m:.8,b:.5,s:.8,mute:false,type:true};try{Object.assign(V,JSON.parse(localStorage.getItem('echo_audio')));}catch(e){}
function apply(){if(!ac)return;bus.m.gain.value=V.mute?0:V.m;bus.b.gain.value=V.b;bus.s.gain.value=V.s;try{localStorage.setItem('echo_audio',JSON.stringify(V));}catch(e){}}
function init(){
  if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();for(const k of'mbs')bus[k]=ac.createGain();bus.m.connect(ac.destination);bus.b.connect(bus.m);bus.s.connect(bus.m);
    bus.echo=ac.createDelay();bus.echo.delayTime.value=.23;const fb=ac.createGain();fb.gain.value=.38;bus.echo.connect(fb);fb.connect(bus.echo);bus.echo.connect(bus.s);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;apply();}
  if(ac.state!=='running')ac.resume();
}
addEventListener('pointerdown',init,true);
function env(node,vol,dur,out,at){const g=ac.createGain(),t=ac.currentTime+at;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,dur/4));g.gain.exponentialRampToValueAtTime(.001,t+dur);node.connect(g);g.connect(out);if(zone==='an'&&out===bus.s)g.connect(bus.echo);node.start(t);node.stop(t+dur+.05);}
function tone(f,dur,type='sine',vol=.2,to=f,at=0,out=bus.s){const o=ac.createOscillator(),t=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);env(o,vol,dur,out,at);}
function hiss(f,dur,vol=.2,to=f,at=0,out=bus.s){const s=ac.createBufferSource(),q=ac.createBiquadFilter(),t=ac.currentTime+at;s.buffer=noise;s.loop=true;q.type='bandpass';q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(to,t+dur);s.connect(q);const g=ac.createGain();q.connect(g);g.connect(out);
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+dur*.3);g.gain.exponentialRampToValueAtTime(.001,t+dur);if(zone==='an'&&out===bus.s)g.connect(bus.echo);s.start(t);s.stop(t+dur+.05);}
const arp=(l,v=.14)=>l.forEach((f,i)=>tone(f,.35,'triangle',v,f,i*.08));
const SFX={
 a0:p=>hiss(1800*p,.11,.25,700),a1:p=>hiss(1100*p,.15,.3,400),a2:p=>{hiss(2600*p,.25,.4,200);tone(120,.2,'sine',.25,50);},
 hit:p=>{tone(150*p,.12,'square',.2,50);hiss(900,.08,.3);},crit:p=>{SFX.hit(p);tone(1400*p,.12,'sawtooth',.15,300);hiss(4000,.1,.3);},
 parry:p=>[1250,1870,2930].forEach(f=>tone(f*p,.5,'triangle',.18)),
 hurt:p=>tone(320*p,.22,'sawtooth',.22,90),poison:p=>hiss(3500*p,.4,.18,1500),spike:p=>{hiss(5000*p,.08,.4);tone(260,.18,'square',.18,100);},
 step:p=>hiss((zone==='an'?1500:450)*p,.06,zone==='an'?.14:.1),jump:p=>tone(220*p,.14,'sine',.12,440),land:p=>hiss(300*p,.1,.22),dash:p=>hiss(600*p,.2,.25,2400),
 warn:p=>tone(90*p,.35,'sawtooth',.2,140),die:p=>tone(200*p,.45,'sawtooth',.18,40),root:p=>{hiss(350*p,.35,.35,1200);tone(70,.3,'square',.15,160);},
 crumble:()=>{for(let i=0;i<7;i++)hiss(500-i*50,.4,.4,80,i*.11);tone(70,1,'sine',.3,30);},
 item:()=>arp([523,659,784]),rare:()=>arp([587,740,880,1175,1480,1760]),
 soul:()=>{hiss(150,1.3,.4,3000);tone(80,1.3,'sine',.25,600);arp([440,554,659],.1);},
 bell:()=>[392,588,988,1176].forEach(f=>tone(f,2,'sine',.1)),
 click:p=>tone(900*p,.04,'square',.08),type:p=>tone(1600*p,.02,'square',.03),page:p=>hiss(2500*p,.25,.2,900),forge:p=>{[520,1340,2210].forEach(f=>tone(f*p,.3,'square',.07));}};
const AU=window.AU={play(n){if(ac&&SFX[n])SFX[n](.92+Math.random()*.16);}};
/* nhạc nền theo khu: mỗi nhịp phát nốt dài chồng nhau nên đổi khu là chuyển mượt */
function ambient(){
  const id=G.data.room,boss=G.enemies.find(e=>e.boss),fight=boss&&(id==='huyet'||Math.abs(boss.x-P.x)<280),b=bus.b,n=beat++;zone=id;
  if(fight){const p2=boss.hp<boss.max/2;tone(n%4?70:95,.3,'sine',.6,38,0,b);if(n%2)hiss(200,.12,.2,100,0,b);if(n%4===0)tone(p2?65:55,p2?1.2:2,'sawtooth',.12,p2?62:52,0,b);return p2?.3:.45;}
  if(id==='an'){tone([523,622,784,932,698][n%5],2.6,'sine',.07,undefined,0,b);tone(98,3,'triangle',.08,98,0,b);tone(1800,.12,'sine',.06,600,Math.random(),bus.echo);}
  else if(id==='dam'||id==='ham'){tone([55,58,52,49][n%4],3,'sawtooth',.07,undefined,0,b);tone(180,2,'sawtooth',.015,195,.5,b);tone(1500,.09,'sine',.07,500,Math.random()*1.4,b);}
  else{hiss(350+Math.random()*250,3,.07,700,0,b);if(n%2)hiss(3500,1.2,.025,5000,.6,b);if(id==='den')[131,196,262].forEach(f=>tone(f,3,'sine',.07,f,0,b));else tone(110,3,'sine',.04,110,0,b);}
  return 1.7;
}
/* bắt sự kiện */
let was={},orb=false,shown=false;const frame=G.onFrame;
G.onFrame=()=>{
  frame&&frame();if(!ac||!G.room)return;
  const now=ac.currentTime;if(now>timer)timer=now+ambient();
  if(P.atk>0&&!(was.atk>0))AU.play('a'+P.combo);
  if(P.hit.size>(was.hit||0))AU.play(P.combo===2?'crit':'hit');
  if(P.vy<-200&&was.vy>-200)AU.play('jump');if(P.ground&&was.air)AU.play('land');if(P.dash>0&&!(was.dash>0))AU.play('dash');
  if(P.ground&&Math.abs(P.vx)>30&&now-(was.stepT||0)>.28){AU.play('step');was.stepT=now;}
  if(orb&&!G.data.orb)AU.play('soul');orb=!!G.data.orb;
  Object.assign(was,{atk:P.atk,hit:P.hit.size,vy:P.vy,air:!P.ground,dash:P.dash});
};
const hh=G.h.hurt;G.h.hurt=(d,x,o)=>{const par=P.guard,inv=P.inv,r=hh?hh(d,x,o):d;if(r==null){if(par&&inv<=0&&P.inv>0)AU.play('parry');}else if(inv<=0)AU.play('hurt');return r;};
let typed=0;new MutationObserver(()=>{const t=document.getElementById('dialog').textContent.length;if(V.type&&t>typed&&t%3===0)AU.play('type');typed=t;}).observe(document.getElementById('dialog'),{subtree:true,childList:true,characterData:true});
addEventListener('click',e=>{const id=e.target.id;if(e.target.tagName!=='BUTTON')return;AU.play(id==='bN'?'page':e.target.textContent.includes('Rèn')?'forge':'click');},true);
document.getElementById('bI').addEventListener('pointerdown',()=>{const n=G.near();if(n&&n.icon==='forge')AU.play('forge');});
/* thanh chỉnh âm trong menu Dừng */
const box=document.createElement('div');box.style.cssText='grid-column:1/-1;font-size:12px';
[['m','Tổng'],['b','Nhạc nền'],['s','Hiệu ứng']].forEach(([k,t])=>{const l=document.createElement('label');l.style.display='block';l.textContent=t+' ';const r=document.createElement('input');r.type='range';r.max=1;r.step=.05;r.value=V[k];r.style.touchAction='pan-x';r.oninput=()=>{V[k]=+r.value;apply();};l.appendChild(r);box.appendChild(l);});
[['mute','Tắt tiếng'],['type','Tiếng chữ chạy']].forEach(([k,t])=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=V[k];c.onchange=()=>{V[k]=c.checked;apply();};l.append(c,' '+t+' ');box.appendChild(l);});
document.getElementById('menu').appendChild(box);
})();

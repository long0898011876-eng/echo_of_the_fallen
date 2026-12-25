'use strict';
/* HỒI II: THIẾT HUYẾT PHẾ THÀNH. Tọa độ cắt tính theo ảnh gốc (2048, VFX 2240) */
(()=>{
const G=GAME,P=G.P,C=G.ctx,SK=G.skillReg,snd=n=>window.AU&&AU.play(n);
const load=(n,e='png')=>{const i=new Image();i.onerror=()=>window.showErr&&showErr('Thiếu ảnh: '+n);i.src='assets/'+n+'.'+e;return i;};
const IM={};'act2_miniboss_npc act2_mob_melee act2_mob_ranged act2_mob_mage act2_props_env act2_props_interact boss_2 boss_2_intro boss_2_skills boss_2_vfx'.split(' ').forEach(n=>IM[n]=load(n));
const BG={};'city foundry citadel secret boss'.split(' ').forEach(n=>BG[n]=load('bg_act2_'+n,'jpg'));
/* (x,y)=giữa chân; s=tỉ lệ */
function put(n,r,x,y,s,flip){const i=IM[n];if(!i.naturalWidth)return;const k=i.naturalWidth/(n==='boss_2_vfx'?2240:2048),[sx,sy,w,h]=r;
  C.save();C.imageSmoothingEnabled=true;C.translate(Math.round(x),Math.round(y));if(flip)C.scale(-1,1);C.drawImage(i,sx*k,sy*k,w*k,h*k,-w*s/2,-h*s,w*s,h*s);C.restore();}
const text=(t,x,y,c='#e8dfca',f='9px serif')=>{C.fillStyle=c;C.font=f;C.textAlign='center';C.fillText(t,x,y);};
const D=()=>G.data,S=()=>D().skills||(D().skills={own:[],a:[null,null,null,null],p:[null,null,null]});
const has=k=>S().p.includes(k);
const power=()=>G.weapons[D().weapon].mult*(1+.08*(D().up[D().weapon]||0));
const hit=(x,w,dmg,then)=>[...G.enemies].forEach(e=>{if(e.hp>0&&Math.abs(e.x-x)<(w+e.w)/2&&Math.abs(e.y-P.y)<90){G.damage(e,dmg*power(),false,{heavy:true,pierce:true,stag:2,c:'#ff9a2e'});then&&then(e);}});
function learn(k){const s=S();if(s.own.includes(k))return;s.own.push(k);G.save();STORY.say([['Lĩnh ngộ',SK.nameOf(k)+': '+SK.INFO[k]+'. Mở Rune để gắn.']]);}

/* ---------- VFX (5x5) + việc hẹn giờ ---------- */
let fx=[],jobs=[];
const V=(row,x,y,w,o={})=>fx.length<24&&fx.push(Object.assign({row,x,y,w,t:0,dur:.5,ay:.8},o));
const after=(t,fn)=>jobs.push({t,fn});
/* boss_2_vfx.png 2240x1790: 5 cột đều 448px, 5 hàng KHÔNG đều nên ghi mép trên/dưới đo từ ảnh */
const VR=[[52,422],[474,862],[885,1122],[1120,1414],[1419,1754]];
function drawFx(){const i=IM.boss_2_vfx;if(!i.naturalWidth)return;const u=i.naturalWidth/2240;
  for(const f of fx){const col=Math.min(4,f.t/f.dur*5|0),[y0,y1]=VR[f.row],k=f.w/448,h=(y1-y0)*k,g=G.room.floor??220;
  // đáy khung sát sàn; vòng phép (hàng 4) lấy tâm tại chân
  let y=g-h+4*(f.row<4);if(f.row===1||f.row===3)y=g-h+f.w*.12;if(f.row===4)y=f.y-h*.6;
  C.save();C.translate(f.x,0);if(f.flip)C.scale(-1,1);C.drawImage(i,col*448*u,y0*u,448*u,(y1-y0)*u,-f.w/2,y,f.w,h);C.restore();}}

/* ---------- KỸ NĂNG ---------- */
const ico=(k,c,r,passive)=>SK.IC2[k]=passive?['ui_act2_passives',[96,752,1404][c],[96,752,1408][r],550]:['ui_act2_icons',[88,732,1376][c],[368,1100][r],590];
const act=(k,name,info,c,r,go)=>{SK.A[k]={name,rune:[],go};SK.INFO[k]=info;ico(k,c,r);};
act('xich','Xích Hỏa Câu','Móc kẻ địch phía trước và kéo lại, 24 sát thương',0,0,(x,y,m,f)=>{V(2,P.x+f*80,P.y-8,150,{flip:f<0,ay:.6});
  [...G.enemies].forEach(e=>{const d=(e.x-P.x)*f;if(d>-10&&d<180&&Math.abs(e.y-P.y)<90){G.damage(e,24*m*power(),false,{pierce:true});if(!e.boss)e.x=P.x+f*30;}});});
act('chuy','Thiết Chùy Chấn','Giáng chùy gọi giáo sắt, 34 sát thương',1,0,(x,y,m)=>{V(1,x,y+4,140);G.quake(6);hit(x,110,34*m);});
act('thuan','Hỏa Diễm Hộ Thuẫn','Khiên lửa 5 giây, giảm 60% sát thương',2,0,()=>{P.shield=5;V(4,P.x,P.y+6,90,{ay:.6});});
act('phan','Hỏa Thiết Phán Quyết','Ultimate: ba thiên thạch giáng xuống, 45 sát thương mỗi quả (gắn ô Tuyệt kỹ)',0,1,(x,y,m,f)=>[0,1,2].forEach(i=>after(i*.22,()=>{const px=P.x+f*(50+i*65);V(3,px,y+6,150);hit(px,90,45);G.quake(7);})));
[['duchan','Dư Chấn Thiết Lò','Làm vỡ thế địch thì nổ lửa 20 sát thương'],['hoadoc','Hỏa Độc Thực Cốt','Đòn mạnh gây cháy 3 giây'],['conghuong','Tàn Hồn Cộng Hưởng','Hạ địch hồi 10 năng lượng'],
 ['luagian','Lửa Giận Bất Diệt','Máu dưới 35%: tăng 30% sát thương'],['phagiap','Huyết Thiết Phá Giáp','Phá thế nhanh hơn 50%'],['nuothon','Tàn Hồn Nuốt Hồn','Hạ địch hồi 4 máu'],
 ['linhgiap','Linh Giáp Lò Rèn','Giảm 15% sát thương phải nhận'],['baohoa','Bạo Hỏa Nộ Khí','Bị đánh nhận thêm 12 năng lượng'],['trotan','Tro Tàn Lưỡi Kiếm','Tăng 10% mọi sát thương']]
 .forEach(([k,n,d],i)=>{SK.B[k]=n;SK.INFO[k]=d;ico(k,i%3,i/3|0,true);});
const dmg0=G.damage;
G.damage=(e,d,fin,o={})=>{
  if(e.parry){e.parry=false;e.counter=true;V(0,e.x+e.face*40,e.y,120,{flip:e.face<0});G.burst(e.x,e.y-40,'#fff',24);P.vx=(P.x<e.x?-1:1)*260;G.quake(6);return;}
  if(has('trotan'))d*=1.1;if(has('luagian')&&P.hp<35)d*=1.3;
  if(has('phagiap'))o=Object.assign({},o,{stag:(o.stag||1)*1.5});
  if(has('hoadoc')&&(o.heavy||fin))e.burn=3;
  dmg0(e,d,fin,o);};
const H=G.h,hurt0=H.hurt,death0=H.death,brk0=H.brk,draw0=H.draw;
H.hurt=(d,x,o)=>{let r=hurt0(d,x,o);if(r==null||P.inv>0)return r;if(P.shield>0)r*=.4;if(has('linhgiap'))r*=.85;if(has('baohoa'))P.en=Math.min(100,P.en+12);return Math.ceil(r);};
H.death=e=>{death0(e);if(has('conghuong'))P.en=Math.min(100,P.en+10);if(has('nuothon'))P.hp=Math.min(100,P.hp+4);};
H.brk=e=>{brk0(e);if(has('duchan')&&e){V(3,e.x,e.y+4,110);after(.05,()=>hit(e.x,90,20));}};
H.draw=c=>{draw0(c);if(P.shield>0){c.strokeStyle='#ff9a2e';c.beginPath();c.arc(P.x,P.y-22,26,0,7);c.stroke();}};

/* ô 5, 6: tốn năng lượng và hồi chiêu riêng, gắn ô nào cũng vậy */
let ghost=null,gRoom='',tint={};const cds={};
const foes=()=>G.enemies.filter(e=>e.hp>0&&!e.invul);
act('trieu','Triệu Hồi Thiết Hồn Vương','70 năng lượng, hồi 20s. Hồn lửa chém liên hoàn 4s rồi nổ',1,1,(x,y,m,f)=>{ghost={x:P.x+f*30,y:G.room.floor??220,t:4,cd:.2,n:0,face:f};V(4,ghost.x,ghost.y+8,120,{ay:.6});G.quake(5);});
act('thuong','Thiết Thương Trồi Đất','40 năng lượng, hồi 11s. Giáo sắt trồi phía trước, hất tung địch',2,1,(x,y,m,f)=>{const fl=P.ground?P.y:(G.room.floor??220),x0=P.x,done=new Set();
  [0,1,2].forEach(i=>after(.15+i*.12,()=>{const cx=x0+f*(45+i*60);V(1,cx,fl+6,110,{dur:.6});G.quake(5);
    foes().forEach(e=>{if(!done.has(e)&&Math.abs(e.x-cx)<35+e.w/2&&Math.abs(e.y-fl)<80){done.add(e);G.damage(e,32*power(),false,{pierce:true,heavy:true,stag:1.5});if(!e.boss&&e.gravity)e.vy=-320;}});}));});
Object.assign(SK.A.trieu,{en:70,cd:20});Object.assign(SK.A.thuong,{en:40,cd:11});
function spirit(dt){
  if(gRoom!==D().room||P.dead>0){gRoom=D().room;ghost=null;}
  const g=ghost;if(!g)return;g.t-=dt;g.cd-=dt;
  const e=foes().filter(e=>Math.abs(e.x-g.x)<320).sort((a,b)=>Math.abs(a.x-g.x)-Math.abs(b.x-g.x))[0];
  if(e){const d=e.x-g.x;g.face=d<0?-1:1;g.y=e.y;
    if(Math.abs(d)>45)g.x+=g.face*Math.min(Math.abs(d)-40,420*dt);
    else if(g.cd<=0){g.cd=.42;g.n++;V(0,g.x+g.face*30,g.y+4,90,{flip:g.face<0,dur:.3});G.damage(e,14*power(),false,{pierce:true,stop:.02,c:'#7fe8d8'});}}
  if(g.t<=0){V(3,g.x,g.y+8,190,{dur:.7});G.quake(8);foes().forEach(e=>{if(Math.abs(e.x-g.x)<80+e.w/2&&Math.abs(e.y-g.y)<90)G.damage(e,40*power(),false,{pierce:true,heavy:true});});ghost=null;}
}
function drawSpirit(){
  const g=ghost,i=IM.boss_2;if(!g||!i.naturalWidth)return;
  const r=[[28,440,456,356],[504,852,520,392],[1020,868,496,376],[1508,896,516,348]][g.cd>0&&g.n?1+g.n%3:0],k=i.naturalWidth/2048;
  let c=tint[r[0]];
  if(!c){c=tint[r[0]]=document.createElement('canvas');c.width=r[2]*k;c.height=r[3]*k;const x=c.getContext('2d');x.drawImage(i,r[0]*k,r[1]*k,c.width,c.height,0,0,c.width,c.height);
    x.globalCompositeOperation='source-atop';const gr=x.createLinearGradient(0,0,0,c.height);gr.addColorStop(0,'rgba(60,255,220,.7)');gr.addColorStop(1,'rgba(255,130,30,.7)');x.fillStyle=gr;x.fillRect(0,0,c.width,c.height);}
  C.save();C.globalAlpha=.65;C.translate(Math.round(g.x),Math.round(g.y+4));if(g.face<0)C.scale(-1,1);C.drawImage(c,-r[2]*.11,-r[3]*.22,r[2]*.22,r[3]*.22);C.restore();
}
const BTN=[['bT',0],['bS',1],['b3',2],['b4',3]];
const act0=H.act;H.act=(dt,held,pressed)=>{
  BTN.forEach(([id,i])=>{const k=S().a[i],a=SK.A[k];if(!pressed[id]||!a||!a.en)return;delete pressed[id];
    if(P.atk>0||P.guard||cds[k]>0||P.en<a.en)return;
    P.en-=a.en;cds[k]=a.cd;P.kind=1;P.combo=2;P.hit.clear();P.atk=P.dur=.5;P.rel=.25;snd('warn');a.go(P.x,P.y,1,P.face);});
  act0(dt,held,pressed);};
const rest0=H.rest;H.rest=()=>{rest0();for(const k in cds)cds[k]=0;ghost=null;};
const frame0=G.onFrame;G.onFrame=()=>{frame0();BTN.forEach(([id,i])=>{const k=S().a[i],a=SK.A[k];if(!a||!a.en)return;
  const b=document.getElementById(id),wait=cds[k]>0;b.classList.toggle('cd',wait||P.en<a.en);
  if(wait)b.dataset.n=Math.ceil(cds[k]);else if(P.en<a.en)b.dataset.n=a.en;else delete b.dataset.n;
  if(id==='bS')b.style.boxShadow='';});};

/* ---------- QUÁI: walk, atk, die (ô cắt) ---------- */
const M={
 golem:{n:'Khôi Lỗi Sắt Rỉ',im:'melee',hp:95,s:.22,spd:26,range:48,d:16,h:50,walk:[[524,296,284,232],[924,296,272,232],[1280,296,308,232]],atk:[[488,536,240,256],[916,576,292,228],[1308,568,256,224]],die:[860,892,344,152]},
 kysi:{n:'Kỵ Sĩ Tàn Hỏa',im:'melee',hp:70,s:.22,spd:48,range:55,d:14,h:50,walk:[[524,1300,248,240],[904,1300,256,236],[1280,1300,256,236]],atk:[[468,1540,264,248],[816,1556,404,232],[1252,1552,384,240]],die:[856,1892,356,136]},
 cung:{n:'Cung Thủ Xích',im:'ranged',hp:40,s:.22,spd:25,range:170,d:11,h:46,shot:'#ffb347',walk:[[508,296,188,224],[864,296,188,224],[1240,300,188,220]],atk:[[508,548,200,228],[836,548,320,228],[1224,548,212,228]],die:[1160,924,280,92]},
 qua:{n:'Quạ Tro Sắt',im:'ranged',hp:28,s:.14,spd:55,range:130,d:9,h:28,fly:1,shot:'#ff7a2e',walk:[[464,1044,260,248],[808,1116,268,196],[1172,1112,284,208]],atk:[[460,1304,264,244],[812,1304,272,260],[1160,1332,292,224]],die:[1176,1912,284,104]},
 tete:{n:'Tế Tự Tro Tàn',im:'mage',hp:55,s:.21,spd:20,range:180,d:13,h:48,shot:'#ff5a1f',walk:[[604,296,240,244],[860,304,268,236]],atk:[[600,564,248,220],[868,532,252,252],[1132,564,396,220]],die:[852,848,296,180]},
 lo:{n:'Bếp Lò Sống',im:'mage',hp:80,s:.2,spd:22,range:65,d:15,h:46,walk:[[592,1044,228,252],[592,1292,228,248]],atk:[[560,1548,280,236],[852,1548,296,240],[1148,1548,330,240]],die:[868,1832,288,188]},
 daophu:{n:'Đao Phủ Huyết Thiết',im:'melee',hp:750,s:.34,spd:40,range:80,d:20,h:75,boss:1}};
Object.assign(M.daophu,{sheet:'act2_miniboss_npc',s:.32,walk:[[628,348,316,248],[964,348,248,252],[1240,352,304,240]],
  atk:[[684,616,260,292],[1012,644,316,272],[1012,644,316,272]],chain:[1336,672,408,240],roar:[636,924,332,284],die:[1020,1004,260,212]});
let dead=[];
function mob(type,x,key){
  if(D().killed[key])return;const t=M[type],fl=G.room.floor-(t.fly?40:0),im=t.sheet||'act2_mob_'+t.im;
  G.spawn({act2:1,name:t.n,x,y:fl,w:t.h*.6,h:t.h,hp:t.hp,dmg:0,gravity:!t.fly,elite:!!t.boss,boss:!!t.boss,poiseMax:t.boss?100:0,cd:1,wind:0,rec:0,
    update(e,dt){const d=P.x-e.x;e.vx=0;e.cd-=dt;e.rec-=dt;
      if(t.boss){ // gầm giai đoạn 2, quăng xích kéo người chơi
        if(!e.rage&&e.hp<e.max/2){e.rage=true;e.roar=1;e.wind=e.rec=0;G.quake(6);snd('warn');}
        if(e.roar>0){e.roar-=dt;return;}
        if(e.pull>0){e.pull-=dt;if(e.pull<=0){e.rec=.5;e.cd=1.2;G.shoot({x:e.x+e.face*95,y:e.y,w:150,h:40,dmg:10,life:.12,hide:true,own:e,onHit(){P.x=e.x+e.face*45;P.stun=.35;}});}return;}
        if(e.cd<=0&&e.wind<=0&&Math.abs(d)>t.range&&Math.abs(d)<170){e.face=d<0?-1:1;e.pull=.7;return;}
        if(e.rage)e.cd-=dt*.5;}
      if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.rec=.4;e.cd=1.8;
        if(t.shot){const dy=P.y-20-(e.y-20),a=Math.atan2(dy,d);G.shoot({x:e.x+e.face*16,y:e.y-20,vx:Math.cos(a)*150,vy:Math.sin(a)*150,dmg:t.d,c:t.shot,own:e});}
        else G.shoot({x:e.x+e.face*t.range/2,y:e.y,w:t.range,h:e.h,dmg:t.d,life:.12,hide:true,own:e});}return;}
      if(e.rec>0||Math.abs(d)>240)return;e.face=d<0?-1:1;
      if(e.cd<=0&&Math.abs(d)<t.range)e.wind=t.boss?.8:.6;else if(Math.abs(d)>t.range*.7)e.vx=e.face*t.spd;},
    draw(e){const chain=e.pull>0,f=e.roar>0?t.roar:chain?t.chain:e.wind>0?t.atk[0]:e.rec>0?t.atk[e.rec>.2?1:2]:t.walk[(G.time*5|0)%t.walk.length];
      C.globalAlpha=e.flash>0?.6:1;put(im,f,e.x+(chain?e.face*18:0),e.y+2,t.s,e.face<0);C.globalAlpha=1;if(e.wind>0||chain)text('!',e.x,e.y-e.h-12,'#ff5a4f','bold 14px serif');},
    onDeath(e){D().killed[key]=true;dead.push({im,f:t.die,x:e.x,y:G.room.floor,s:t.s,flip:e.face<0,l:2});
      if(t.boss){D().flags.a2_mini=true;G.save();learn('chuy');}else if(Math.random()<.12){const l=['conghuong','linhgiap','baohoa','nuothon'].filter(k=>!S().own.includes(k));if(l[0])learn(l[0]);}G.save();}});}

/* ---------- BOSS ---------- */
const BY=[64,465,885,1270,1650],BH=[396,425,360,370,398];
const INTRO=[[60,200,624,488],[708,164,636,524],[1380,136,604,552],[68,800,604,556],[716,796,620,560],[1384,764,612,580],[56,1472,580,552],[660,1420,640,608],[1340,1472,524,548]];
let intro=-1,boss=null;
const row={dash:0,leap:1,parry:2,hook:3,smash:4},WIND={dash:.6,leap:.45,parry:.15,hook:.6,smash:.75},RUN={dash:.55,leap:.7,parry:1,hook:.4,smash:.5};
function spawnBoss(){
  boss=G.spawn({act2:1,boss:true,name:'THIẾT HỒN VƯƠNG',x:370,y:G.room.floor,w:44,h:86,hp:2000,poiseMax:160,dmg:0,gravity:false,move:null,cd:1,
    update(e,dt){const fl=G.room.floor,rage=e.hp<e.max/2?.75:1;e.dmg=0;e.vx=0;
      if(!e.move){e.y=fl;e.parry=e.counter=e.land=false;e.cd-=dt;const d=P.x-e.x;e.face=d<0?-1:1;
        if(e.cd>0){if(Math.abs(d)>80)e.x+=e.face*45*dt;return;}
        const l=Math.abs(d)>150?['dash','hook','leap']:['smash','parry','leap','dash'];e.move=l[Math.random()*l.length|0];e.tm=0;e.done=false;
        if(e.move==='parry'&&rage<1)V(4,e.x,fl+8,150,{ay:.6,dur:1});snd('warn');return;}
      e.tm+=dt;const w=WIND[e.move]*rage,a=e.tm-w;
      if(a<0)return;
      if(!e.done){e.done=true;e.tx=Math.max(40,Math.min(e.tx0=this.tx0||G.room.w-40,P.x));e.sx=e.x;e.tx=P.x;e.px=P.x;
        if(e.move==='parry')e.parry=true;
        if(e.move==='hook'){V(2,e.x+e.face*100,e.y-20,200,{flip:e.face<0,ay:.6});G.shoot({x:e.x+e.face*30,y:e.y-30,w:30,h:16,vx:e.face*360,life:.7,dmg:12,hide:true,own:e,onHit(){P.x=e.x+e.face*55;P.stun=.3;}});}
        if(e.move==='smash'){V(1,e.px,fl+6,120,{dur:.8});after(.3,()=>G.shoot({x:e.px,y:fl,w:70,h:50,dmg:22,life:.15,hide:true}));G.quake(5);}}
      if(e.move==='dash'){e.x+=e.face*380*dt;e.dmg=18;if((e.tm*20|0)%3===0)G.burst(e.x-e.face*30,fl-4,'#ff9a2e',2);}
      if(e.move==='leap'){const k=Math.min(1,a/RUN.leap);e.x=e.sx+(e.tx-e.sx)*k;e.y=fl-Math.sin(k*Math.PI)*90;
        if(k===1&&!e.land){e.land=true;V(3,e.x,fl+8,170);G.quake(8);G.shoot({x:e.x,y:fl,w:110,h:36,dmg:24,life:.15,hide:true});}}
      if(e.counter){e.counter=false;e.move=null;e.cd=1;V(0,e.x+e.face*55,e.y,150,{flip:e.face<0});G.shoot({x:e.x+e.face*55,y:e.y,w:100,h:70,dmg:20,life:.2,delay:.25,hide:true});return;}
      e.x=Math.max(30,Math.min(G.room.w-30,e.x));
      if(a>=RUN[e.move]){e.move=null;e.parry=e.land=false;e.cd=1.1*rage;}},
    draw(e){C.globalAlpha=e.flash>0?.65:1;
      if(!e.move){const still=e.stag>0;put('boss_2',still?[64,1680,332,356]:[28,440,456,356],e.x,e.y+4,.27,e.face<0);}
      else{const a=e.tm-WIND[e.move]*(e.hp<e.max/2?.75:1),col=a<0?0:a<RUN[e.move]*.7?1:2,r=row[e.move];
        put('boss_2_skills',[col*683,BY[r],682,BH[r]],e.x,e.y+6,.27,e.face<0);}
      C.globalAlpha=1;},
    onDeath(e){const d=D();d.flags.boss2=true;d.bossSouls.thiet_hon=true;G.bounds=null;G.room.fight=false;d.souls+=30;d.mats+=15;G.save();
      dead.push({im:'boss_2',f:[484,1732,404,304],x:e.x,y:G.room.floor,s:.27,flip:e.face<0,l:4});
      after(1.2,()=>STORY.banner('HỒI II HOÀN TẤT — THIẾT HỒN VƯƠNG ĐÃ AN NGHỈ',()=>learn('phan')));}});
}

/* ---------- PHÒNG ---------- */
let traps=[],cool=0,wall=3,wallLock=false;
const go=(x,to,at,label,o={})=>Object.assign({x,label,use(){G.go(to,at);}},o);
const chest=(x,y,key,skill,gold)=>({x,y,key,gold,show:()=>!D().flags[key]&&Math.abs(P.y-y)<12,use(){D().flags[key]=true;D().mats+=gold?10:5;G.save();learn(skill);}});
function room(id,def){
  const r=Object.assign({w:960,floor:225,start:40,checkpoint:40,platforms:[],mobs:[],traps:[],interact:[],
    onEnter(){fx=[];jobs=[];dead=[];intro=-1;boss=null;traps=this.traps;wall=3;this.fight=false;
      this.mobs.forEach(([t,x],i)=>{if(t!=='daophu'||!D().flags.a2_mini)mob(t,x,id+'_'+i);});this.enter&&this.enter();},
    update(dt){cool-=dt;
      for(const[t,x]of traps){const on=t==='fire'?G.time%3<1.4:true,tx=t==='chain'?x+Math.sin(Math.sin(G.time*2)*.75)*66:x;
        if(on&&cool<=0&&Math.abs(P.x-tx)<18&&P.y>this.floor-(t==='chain'?50:14)){G.hurt(12,tx);cool=.6;}}
      this.tick&&this.tick(dt);},
    draw(c,cam){const i=BG[this.art];
      if(i.naturalWidth){c.imageSmoothingEnabled=true;for(let k=cam/480|0;k*480<cam+480;k++){c.save();c.translate(k*480,0);if(k%2){c.translate(480,0);c.scale(-1,1);}c.drawImage(i,0,0,i.naturalWidth,i.naturalHeight,0,0,481,270);c.restore();}}
      for(const p of this.platforms){c.fillStyle='#4b3a30';c.fillRect(p.x,p.y,p.w,6);c.fillStyle='#b9772f';c.fillRect(p.x,p.y,p.w,1);}
      for(const[t,x]of this.traps){const F=this.floor,T=G.time,glow=(gx,r,al)=>{c.save();c.globalCompositeOperation='lighter';c.translate(gx,F);c.scale(1,.28);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba(255,120,30,'+al+')');g.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();};
        const shade=(gx,r)=>{c.fillStyle='#0008';c.beginPath();c.ellipse(gx,F+2,r,5,0,0,7);c.fill();};
        if(t==='chain'){const th=Math.sin(T*2)*.75;shade(x+Math.sin(th)*66,26);c.save();c.translate(x,F-82);c.rotate(-th);put('act2_props_interact',[1388,1384,556,588],0,76,.13);c.restore();}
        else{const on=T%3<1.4;shade(x,36);glow(x,on?80:35,on?.55+.1*Math.sin(T*23):.2);if(on)put('act2_props_interact',[88,1380,576,584],x,F+4,.11);else{c.fillStyle='#632';c.fillRect(x-18,F-3,36,4);}
          c.fillStyle='#ffb347';for(let n=0;n<9;n++){const p=(T*.6+n*.37)%1;c.globalAlpha=1-p;c.fillRect(x+Math.sin(n*9+T*2)*(8+p*14),F-8-p*70,1.5,1.5);}c.globalAlpha=1;}}
      for(const o of this.interact){if(o.key)put('act2_props_interact',o.gold?[724,856,604,480]:[116,900,496,420],o.x,o.y+2,.07);if(o.label)text(o.label,o.x,155);}
      this.paint&&this.paint();
      for(const d of dead){d.l-=1/60;put(d.im,d.f,d.x,d.y+2,d.s,d.flip);}dead=dead.filter(d=>d.l>0);
    }},def);
  r.platforms=r.platforms.map(([x,y,w])=>({x,y,w,hide:true}));G.addRoom(id,r);
}
room('a2_city',{name:'Phế Thành · Cổng Vào',art:'city',w:720,
  paint(){put('act2_props_interact',[100,124,432,636],250,226,.14);const near=Math.abs(P.x-310)<50,k=G.time*2|0,
      f=near?[[756,1516,176,244],[1024,1516,176,244]]:k%12<6?[[760,1784,192,232],[1024,1784,200,228]]:[[756,1256,160,244],[1012,1256,136,244]];
      put('act2_miniboss_npc',f[near||k%12>=6?k%2:G.time*4&1],320,227,.21,near&&P.x<310);text('Thiết Tượng Cụt Tay',310,135,'#ffd27a');},
  interact:[go(40,'hub',660,'← Đàn'),{x:200,label:'Đèn',use(){G.rooms.a2_city.checkpoint=200;D().killed={};G.rest();G.popup(P.x,P.y-50,'Đã lưu','#ffd27a');}},
    {x:310,use(){const d=D(),q=d.quests.smith||0,w=d.weapon,lv=d.up[w]||0,max=q===2?5:3,cost=6+lv*4;
      const forge=()=>STORY.choose('Rèn '+G.weapons[w].name+' cấp '+lv+'/'+max,lv<max?[['Rèn ('+cost+' nguyên liệu)',()=>{if(d.mats>=cost){d.mats-=cost;d.up[w]=lv+1;G.save();G.popup(P.x,P.y-50,'Rèn thành công','#ffd27a');}else G.popup(P.x,P.y-50,'Thiếu nguyên liệu','#ff5a4f');}]]:[]);
      if(!q){d.quests.smith=1;G.save();STORY.say([['Thiết Tượng Cụt Tay','Tìm Búa Đúc Thái Cổ cho ta. Nó nằm sau vách sắt nứt trong xưởng đúc.']],()=>learn('xich'));}
      else if(q===1&&d.flags.a2_hammer){d.quests.smith=2;d.mats+=15;G.save();STORY.say([['Thiết Tượng Cụt Tay','Chiếc búa ấy... Giờ ta rèn được tới cấp 5.']],()=>learn('phagiap'));}
      else forge();}},go(690,'a2_bridge',40,'Cầu Xích →')]});
room('a2_bridge',{name:'Cầu Xích',art:'foundry',platforms:[[250,175,70],[350,135,70],[450,100,90]],traps:[['chain',300],['fire',600]],
  mobs:[['golem',420],['cung',560],['qua',650],['kysi',800]],interact:[go(40,'a2_city',660,'← Cổng'),chest(500,100,'a2_c1','hoadoc'),go(930,'a2_foundry',40,'Xưởng →')]});
room('a2_foundry',{name:'Xưởng Đúc Nham Thạch',art:'foundry',platforms:[[560,175,70],[660,130,90]],traps:[['fire',260],['fire',480],['chain',780]],
  mobs:[['lo',340],['tete',520],['qua',620],['golem',720],['cung',850]],
  paint(){if(!D().flags.a2_wall)put('act2_props_env',[1068,1188,464,396],150,227,.2);if(!D().flags.a2_wall)text('Vách nứt ('+wall+' đòn nặng)',150,135);},
  tick(){if(P.atk<=0)wallLock=false;else if(!wallLock&&P.kind>=1&&!D().flags.a2_wall&&Math.abs(P.x-150)<60&&(150-P.x)*P.face>0){wallLock=true;G.quake(5);G.burst(150,190,'#999',16);if(--wall<=0){D().flags.a2_wall=true;G.save();snd('crumble');}}},
  interact:[go(40,'a2_bridge',900,'← Cầu'),go(150,'a2_secret',40,'',{show:()=>!!D().flags.a2_wall}),chest(700,130,'a2_c2','duchan'),go(930,'a2_citadel',40,'Nội Thành →')]});
room('a2_secret',{name:'Mật Thất Lò Cổ',art:'secret',w:480,
  paint(){put('act2_props_env',[104,668,368,416],170,227,.17);if(!D().flags.a2_hammer)put('act2_props_interact',[1396,836,560,476],300,227,.11);},
  interact:[go(40,'a2_foundry',190,'← Xưởng'),{x:170,label:'Bia đá',use(){STORY.say([['Bia Lò Cổ','Vua sắt đem hồn mình nung vào giáp để giữ thành.'],['','Lửa giữ được giáp, nhưng không giữ được người.']],()=>learn('thuan'));}},
    {x:300,label:'',show:()=>!D().flags.a2_hammer,use(){D().flags.a2_hammer=true;G.save();STORY.say([['','Nhận Búa Đúc Thái Cổ.']]);}},chest(420,225,'a2_c3','trotan',true)]});
room('a2_citadel',{name:'Nội Thành Thiên Lò',art:'citadel',platforms:[[300,185,60],[370,150,90]],traps:[['fire',260]],
  mobs:[['kysi',320],['tete',480],['lo',580],['daophu',800]],
  interact:[go(40,'a2_foundry',900,'← Xưởng'),chest(420,150,'a2_c4','luagian'),go(930,'a2_boss',60,'Thiên Lò →',{show:()=>!!D().flags.a2_mini})]});
room('a2_boss',{name:'Lò Thiết Hồn',art:'boss',w:480,
  enter(){if(!D().flags.boss2){intro=G.time;G.release();G.locked=true;}},
  paint(){if(intro<0)return;const t=G.time-intro;
    if(t>=2.5){intro=-1;G.locked=false;this.fight=true;spawnBoss();return;}
    const sh=t>1.6?Math.random()*6-3:0;put('boss_2_intro',INTRO[Math.min(8,t/2.5*9|0)],370+sh,this.floor+6,.2,true);
    for(let i=0;i<24;i++){C.fillStyle='#ff9a2e';C.fillRect((i*53+t*30)%480,230-(t*60+i*29)%200,2,2);}
    if(t>1.7&&t<1.9){C.fillStyle='rgba(255,240,210,.7)';C.fillRect(0,0,480,270);}
    C.fillStyle='#000';C.fillRect(0,0,480,30);C.fillRect(0,240,480,30);
    if(t>1.7)text('THIẾT HỒN VƯƠNG',240,258,'#e8d9a8','bold 16px serif');},
  interact:[go(30,'a2_city',200,'← Rời lò',{show:()=>!!D().flags.boss2})]});

/* ---------- NỐI HỒI I + cập nhật ---------- */
const link=(r,x)=>{const o=G.rooms[r].interact.find(o=>o.x===x);if(!o)return;const old=o.use;o.use=()=>D().flags.boss1?G.go('a2_city',60):old();};
link('hub',690);link('huyet',870);
const up0=H.update;
H.update=dt=>{up0(dt);spirit(dt);for(const k in cds)cds[k]=G.noCd?0:Math.max(0,cds[k]-dt);
  for(const[f,k]of[['a2_mini','thuong'],['boss2','trieu']])if(D().flags[f]&&!S().own.includes(k)){S().own.push(k);G.save();G.popup(P.x,P.y-64,'Lĩnh ngộ: '+SK.nameOf(k),'#ffd83d');}P.shield=Math.max(0,(P.shield||0)-dt);
  for(const f of fx)f.t+=dt;fx=fx.filter(f=>f.t<f.dur);
  const due=jobs.filter(j=>(j.t-=dt)<=0);jobs=jobs.filter(j=>j.t>0);due.forEach(j=>j.fn());
  for(const e of G.enemies)if(e.burn>0){e.burn-=dt;if((e.bt=(e.bt||0)-dt)<=0){e.bt=1;dmg0(e,5,false,{quiet:true,stop:0,c:'#ff7a2e'});}}
  if(P.dead>0){G.bounds=null;jobs=[];}};
const hd=H.draw;H.draw=c=>{hd(c);drawSpirit();drawFx();};
})();

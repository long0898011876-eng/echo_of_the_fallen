'use strict';
/* PHẦN 2: chiêu thức, quái, Tàn Hồn Boss */
(()=>{
const G=GAME,P=G.P,H=G.h,$=id=>document.getElementById(id);
const R=Math.random,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const S=()=>{const s=G.data.skills||(G.data.skills={own:[],a:[],p:[null,null,null]});while(s.a.length<4)s.a.push(null);return s;};
const has=k=>S().p.includes(k);
const pw=()=>G.weapons[G.data.weapon].mult*(1+.08*(G.data.up[G.data.weapon]||0));
const area=(x,y,r,d,o)=>[...G.enemies].forEach(e=>{if(Math.abs(e.x-x)<r+e.w/2&&Math.abs(e.y-y)<90)G.damage(e,d*pw(),false,o);});
const push=r=>G.enemies.forEach(e=>{if(!e.boss&&dist(e,P)<r){e.vx=e.x<P.x?-220:220;e.flash=.25;}});
const HV={c:'#ff9a2e',heavy:true,pierce:true,stag:2.5,stop:.07};
const EXTRA=[['b3',2],['b4',3]];
let xcd=[0,0],here='',n=0,idle=0,decay=0,ash=0,cd=0,gT=9,used=false,fight=false,lag=0,stWait=0,bombs=[],wait=[];
P.st=100;

/* ---------- KỸ NĂNG ---------- */
/* 6 chiêu của Mộc Mẫu, làm lại đủ động tác: tụ lực, vòng báo hiệu, ra đòn, hiệu ứng */
const WIND=.5;
const floorY=()=>P.ground?P.y:(G.room.floor??220);
const zone=(x,y,w,dmg,then)=>[...G.enemies].forEach(e=>{if(e.hp>0&&!e.invul&&Math.abs(e.x-x)<(w+e.w)/2&&Math.abs(e.y-y)<90){G.damage(e,dmg*pw(),false,HV);then&&then(e);}});
const slow=(e,t)=>e.slowT=Math.max(e.slowT||0,t);
const bind=(e,t)=>{e.stag=Math.max(e.stag||0,t);e.move=null;e.wind=e.lunge=e.dmg=0;};
const root=(x,y,w,dmg)=>wait_(.12,()=>zone(x,y,w,dmg),()=>{G.fx(0,x,y+1,66,{ay:.78,dur:.55});sfx('root');});
const sfx=n=>window.AU&&AU.play(n);
let later=[],casts=[];
const wait_=(t,fn,now)=>{now&&now();later.push({t,fn});};
const A={ // chủ động: name, rune=[[lệch x, rộng]], go(x,y,hệ số,hướng)
 re:{name:'Rễ Đâm',rune:[[0,48]],go:(x,y,m)=>root(x,y,32,34*m)},
 ru:{name:'Lời Ru',rune:[],go:(x,y,m,f)=>G.shoot({x:P.x+f*30,y,w:26,h:46,vx:f*140,life:3,friendly:true,fx:1,noEn:true,dmg:16*m*pw(),o:HV,
   onFoe:e=>slow(e,2.5),end:s=>G.fx(1,s.x,s.y-s.h/2,80,{seq:[2,3,4],dur:.5})})},
 da:{name:'Hóa Đá',rune:[[0,76]],go:(x,y,m)=>{let struck=false;
   zone(x,y,60,20*m,e=>{struck=true;bind(e,e.boss?.9:1.8);G.fx(4,e.x,e.y+4,90,{follow:e,ay:.88,seq:[0,1,2,2,2,2,3,4],dur:1.2});});
   if(!struck)G.fx(4,x,y+4,90,{ay:.88,dur:.7});}},
 gai:{name:'Rừng Gai',rune:[[-70,44],[0,44],[70,44]],go:(x,y,m)=>[-70,0,70].forEach(k=>root(x+k,y,28,24*m))},
 chan:{name:'Chấn Địa',rune:[[0,180]],go:(x,y,m)=>{wait_(.1,()=>zone(x,y,170,26*m));G.fx(5,x,y,200,{ay:.68,dur:.6});G.quake(5);}},
 bay:{name:'Bẫy Mầm Độc',rune:[],bud:true,go:(x,y,m)=>wait_(.12,()=>zone(x,y,60,28*m,e=>slow(e,1.5)),()=>G.fx(6,x,y+2,96,{ay:.8,seq:[2,3,4],dur:.55}))}};
const BOSS_SKILLS=['re','ru','da','gai','chan','bay']; // trọn bộ của Mộc Mẫu
const grant=()=>{const s=S(),fresh=BOSS_SKILLS.filter(k=>!s.own.includes(k));s.own.push(...fresh);return fresh.length;};
/* tụ lực tại vị trí quái gần nhất trước mặt, không có quái thì cách 80 */
function cast(k,m){
  const t=G.enemies.filter(e=>!e.invul&&(e.x-P.x)*P.face>-10&&Math.abs(e.x-P.x)<230&&Math.abs(e.y-P.y)<90).sort((a,b)=>Math.abs(a.x-P.x)-Math.abs(b.x-P.x))[0];
  casts.push({k,m,x:t?t.x:P.x+P.face*80,y:t?t.y:floorY(),face:P.face,t:WIND});
  P.kind=1;P.combo=2;P.hit.clear();P.atk=P.dur=WIND+.25;P.rel=.25;sfx('warn');
}
const B={cuong:'Huyết Mạch Cuồng Chiến',tro:'Tàn Tro Tích Tụ',batdiet:'Bất Diệt Tàn Hồn',giap:'Thiết Giáp Phản Chấn',anh:'Ảo Ảnh Tàn Dư',doc:'Độc Huyết Lan Truyền',pha:'Phá Giáp Cộng Hưởng'};
const nameOf=k=>A[k]?A[k].name:B[k];
const INFO={
 re:'Gọi rễ đâm lên dưới chân mục tiêu, 34 sát thương',
 ru:'Phóng luồng bào tử bay xuyên quái, 16 sát thương, làm chậm 2,5 giây',
 da:'Rễ trói hóa đá mục tiêu, 20 sát thương, khóa 1,8 giây (Boss 0,9 giây)',
 gai:'Ba cụm gai trồi lên quanh mục tiêu, 24 sát thương mỗi cụm',
 chan:'Sóng chấn lan rộng quanh mục tiêu, 26 sát thương',
 bay:'Mầm độc nhú lên rồi bung nổ, 28 sát thương, làm chậm 1,5 giây',
 cuong:'Đánh trúng cộng tầng (tối đa 10), tăng tốc đánh và tốc chạy',tro:'Đòn nặng / nhát 3 tích tro; đủ 5 thì nhát sau nổ 30 sát thương',
 batdiet:'Đòn chí tử để lại 1 máu, hồi lại khi nghỉ hoặc vào trận boss',giap:'Đỡ đúng lúc phát sóng 20 sát thương, đẩy lùi quái',
 anh:'Né đúng lúc để tàn ảnh nổ 22 sát thương, hồi 25 thể lực',doc:'Đánh thường gây độc 4 giây, quái chết thì độc lan',pha:'Làm vỡ thế địch thì đầy năng lượng'};
G.runeInfo=k=>nameOf(k)+': '+INFO[k];
const DROP={thuong:.03,tinhanh:.2}; // tỉ lệ rớt rune (0.03 = 3%)
function dropRune(e){
  const s=S(),left=Object.keys(B).filter(k=>!s.own.includes(k)&&!IC2[k]);
  if(!left.length||R()>=(e.elite?DROP.tinhanh:DROP.thuong))return;
  const k=left[R()*left.length|0];s.own.push(k);G.save();G.popup(P.x,P.y-64,'Rớt Rune: '+B[k],'#ffd83d');
}

/* ---------- ĐÒN ĐÁNH ---------- */
const slash=c=>{
  if(P.air2)G.fx(2,P.x,P.y-20,80,{spin:P.face*22,dur:.25});
  else G.fx(2,P.x+P.face*28,P.y-22-(c===1?10:0),c===2?76:52,{flip:P.face<0,spin:[0,-3,4][c],dur:.18});
};
function strike(c){
  const speed=has('cuong')?1+n*.01:1,w=G.weapons[G.data.weapon].slow||1;
  P.combo=c;P.dur=P.atk=[.38,.4,.56][c]*w/speed;P.swung=false;P.hit.clear();P.queue=0;P.air2=!P.ground;
  P.st-=c===2?16:10;stWait=.7;
  if(P.air2){P.airUsed=true;P.vy=Math.min(P.vy,-60);}
  if(has('tro')&&ash>=5){ash=0;G.fx(5,P.x+P.face*30,P.y,150,{ay:.68,dur:.5});G.burst(P.x+P.face*30,P.y-20,'#111',20);area(P.x+P.face*30,P.y,70,30,{c:'#b58cff'});}
}
H.act=(dt,held,pressed)=>{
  const s=S();
  if(pressed.bG)gT=0;
  P.guard=!!(held.bG||pressed.bG)&&P.atk<=0&&P.ground;
  if(P.guard){P.vx*=.25;return;}
  if(pressed.bA)P.queue=.2;
  if(P.ground)P.airUsed=false;
  if(P.queue>0&&P.atk<=0&&lag<=0&&P.st>=10&&!(P.airUsed&&!P.ground)){P.kind=0;strike(P.chain>0&&P.ground?(P.combo+1)%3:0);}
  if(pressed.bT&&P.atk<=0&&cd<=0&&P.st>=35){
    P.st-=35;cd=3.5;stWait=.7;
    if(s.a[0])cast(s.a[0],1);
    else{P.kind=2;P.combo=2;P.hit.clear();P.dur=P.atk=.6;P.swung=false;G.fx(2,P.x+P.face*34,P.y-22,100,{flip:P.face<0,dur:.3});}
  }
  if(pressed.bS&&P.en>=100&&s.a[1]&&P.atk<=0){
    P.en=0;P.inv=Math.max(P.inv,WIND+.25);G.quake(6);G.hitstop(.07);
    cast(s.a[1],2.2);
  }
  EXTRA.forEach(([id,i],j)=>{
    if(pressed[id]&&s.a[i]&&P.atk<=0&&xcd[j]<=0&&P.st>=20){P.st-=20;xcd[j]=6;stWait=.7;cast(s.a[i],1);}
  });
};
H.swing=()=>{
  if(P.kind===1)return;
  const t=1-P.atk/P.dur;
  if(t<.4||t>.72)return; // chỉ gây damage lúc lưỡi kiếm vung tới
  if(!P.swung){P.swung=true;if(P.kind===0){slash(P.combo);if(P.combo===2)lag=P.atk+.3;}}
  const hv=P.kind===2,air=P.air2,c=P.combo;
  const box={x:P.x+(air?0:P.face*(hv?32:26)),y:P.y+(air?14:0),w:air?76:hv?58:42,h:air?60:44};
  for(const e of G.enemies)if(!P.hit.has(e)&&Math.abs(box.x-e.x)*2<box.w+e.w&&box.y-box.h<e.y&&e.y-e.h<box.y){
    P.hit.add(e);P.en=Math.min(100,P.en+8);
    G.damage(e,(hv?26:[10,11,16][c])*pw(),c===2,hv?HV:{stop:c===2?.06:.04});
    if(c===1&&!hv&&!e.boss&&!e.elite)e.vy=-170;
    idle=0;if(has('cuong'))n=Math.min(10,n+1);
    if(has('tro')&&(hv||c===2))ash=Math.min(5,ash+1);
    if(has('doc')&&!e.boss)e.poison=4;
  }
};
H.speed=()=>has('cuong')?1+n*.003:1;

/* ---------- ĐỠ / NÉ / CHÍ TỬ ---------- */
H.hurt=(d,fromX,o)=>{
  if(P.dead>0)return null;
  if(P.dash>0&&has('anh')&&!P.dodged){P.dodged=true;P.st=Math.min(100,P.st+25);bombs.push({x:P.x,y:P.y,t:.5,flip:P.face<0});G.popup(P.x,P.y-52,'TÀN ẢNH','#8fe8ff');return null;}
  if(P.inv>0)return null;
  if(P.guard&&(fromX-P.x)*P.face>=0){
    if(gT<=.2){
      const e=o.src||o.own||G.enemies.find(e=>Math.abs(e.x-fromX)<90);
      if(e){e.stag=1.5;e.move=null;e.wind=e.lunge=e.dmg=0;}
      P.inv=.5;P.st=Math.min(100,P.st+40);G.hitstop(.07);G.quake(4);
      G.fx(3,P.x+P.face*16,P.y-24,70);G.popup(P.x,P.y-56,'PHẢN ĐÒN!','#ffd83d');
      if(has('giap')){G.fx(5,P.x,P.y,170,{ay:.68,dur:.5});area(P.x,P.y,80,20);push(90);}
      return null;
    }
    if(P.st>=15){P.st-=15;d=Math.ceil(d*.3);G.fx(3,P.x+P.face*16,P.y-24,36);}
  }
  if(d>=P.hp&&has('batdiet')&&!used){used=true;P.hp=1;P.inv=1.5;push(130);G.quake(6);G.popup(P.x,P.y-56,'BẤT DIỆT!','#ff7ab0');return null;}
  return d;
};
H.rest=()=>{casts=[];later=[];xcd=[0,0];used=false;P.st=100;n=ash=0;};
H.brk=()=>{if(has('pha'))P.en=100;};
H.death=e=>{
  if(!e.boss)dropRune(e);
  if(e.boss&&!e.elite&&!e.act2){G.data.orb=true;G.save();}
  if(e.poison>0){e.poison=0;G.fx(1,e.x,e.y-e.h/2,80,{dur:.5});
    G.enemies.forEach(o=>{if(o!==e&&o.hp>0&&!o.boss&&dist(o,e)<70){o.poison=4;G.damage(o,8,false,{c:'#7dff8a'});}});}
};
H.update=dt=>{
  if(G.noCd){cd=lag=stWait=0;xcd=[0,0];P.st=P.en=100;P.dashCd=0;P.air=true;}
  gT+=dt;cd=Math.max(0,cd-dt);lag=Math.max(0,lag-dt);stWait=Math.max(0,stWait-dt);if(!P.guard&&stWait<=0)P.st=Math.min(100,P.st+28*dt);if(P.dash<=0)P.dodged=false;
  if((idle+=dt)>3&&n&&(decay-=dt)<=0){n--;decay=.3;}
  xcd=xcd.map(v=>Math.max(0,v-dt));
  if(here!==G.data.room){here=G.data.room;casts=[];later=[];}
  if(P.dead>0){casts=[];later=[];}
  if(G.data.flags.boss1&&!G.data.orb&&grant())G.save(); // save cũ đã hút tàn hồn: bù đủ bộ
  for(const c of casts)if((c.t-=dt)<=0)A[c.k].go(c.x,c.y,c.m,c.face);
  casts=casts.filter(c=>c.t>0);
  const due=later.filter(l=>(l.t-=dt)<=0);later=later.filter(l=>l.t>0);due.forEach(l=>l.fn());
  const f=!!G.room.fight;if(f&&!fight)used=false;fight=f;
  for(const e of G.enemies)if(e.poison>0){e.poison-=dt;if((e.pt=(e.pt||0)-dt)<=0){e.pt=1;G.damage(e,3,false,{c:'#7dff8a',stop:0,quiet:true});}}
  for(const b of bombs)if((b.t-=dt)<=0){G.fx(3,b.x,b.y-20,110,{dur:.4});area(b.x,b.y,60,22);}
  bombs=bombs.filter(b=>b.t>0);
  wait=wait.filter(w=>{if(P.x<w.at)return true;const e=add(w.make,w.x,w.key,w.role);if(e){e.cd=.8;G.fx(1,w.x,e.y-20,70);G.popup(w.x,e.y-60,'Phục kích!','#ff5a4f');}return false;});
};

/* ---------- QUÁI ---------- */
function add(make,x,key,role){
  if(G.data.killed[key])return;
  const o=G.mk[make](x);
  if(role==='khien')Object.assign(o,{name:'Thủ Vệ Khiên',shield:true,hp:55,spd:24});
  if(role==='elite')Object.assign(o,{name:'Tinh Anh '+o.name,elite:true,tough:true,hp:o.hp*2.5,poiseMax:45,big:1.25,scale:o.scale*1.25,w:o.w*1.25,h:o.h*1.25});
  const die=o.onDeath;
  return G.spawn(Object.assign(o,{id:key,onDeath(e){G.data.killed[key]=true;die&&die(e);G.save();}}));
}
// [loại, x, vai, x kích hoạt phục kích]
const PLAN={
 lam1:[['shroom',520],['beast',480,'',330],['knight',800,'khien',560],['beast',880,'',560]],
 lam2:[['knight',520,'khien'],['beast',620,'',760],['knight',1000,'elite',760],['shroom',1260,'',1000]],
 lam3:[['knight',620,'khien'],['beast',300,'',520],['knight',760,'elite',520]]};
for(const id in PLAN){
  const r=G.rooms[id],old=r.onEnter;
  r.onEnter=function(){old.call(this);wait=[];PLAN[id].forEach(([make,x,role,at],i)=>{const key=id+'_p'+i;if(at)wait.push({make,x,role,at,key});else add(make,x,key,role);});};
}

/* ---------- CỤM TÀN HỒN ---------- */
const huyet=G.rooms.huyet,oldDraw=huyet.draw;
huyet.draw=function(c,cam){oldDraw.call(this,c,cam);if(G.data.orb){const y=185+Math.sin(G.time*3)*5;G.vfx(7,2,650,y+14,56,false,.65);G.fx(3,650+R()*24-12,y+R()*20-10,14,{dur:.2});c.fillStyle='#bfffc8';c.font='9px serif';c.textAlign='center';c.fillText('Tàn Hồn Mộc Mẫu (lại gần, bấm Xem)',650,y-26);}};
huyet.interact.push({x:650,show:()=>!!G.data.orb,use(){
  G.data.orb=false;
  const got=grant();if(!got)G.data.mats+=10;
  G.save();STORY.say([['Tàn Hồn Mộc Mẫu',got?'Lĩnh ngộ trọn bộ: '+BOSS_SKILLS.map(nameOf).join(', ')+'. Mở Rune để trang bị.':'Đã lĩnh ngộ đủ bộ → nhận 10 Mộc Tinh.']]);
}});

/* ---------- BÀN RUNE ---------- */
const SLOTS=[['a',0,'Trọng kích','nút Trọng · 35 thể lực · hồi 3,5s'],['a',1,'Tuyệt kỹ','nút Kỹ năng · đầy năng lượng · sát thương x2,2'],
  ['a',2,'Chiêu 3','20 thể lực · hồi 6s'],['a',3,'Chiêu 4','20 thể lực · hồi 6s'],
  ['p',0,'Bị động 1'],['p',1,'Bị động 2'],['p',2,'Bị động 3']];
const poolOf=sl=>sl[0]==='a'?A:B;
function equip(sl,k){ // chiêu đang ở ô khác thì đổi chỗ
  const arr=S()[sl[0]],j=k?arr.indexOf(k):-1;
  if(j>=0)arr[j]=arr[sl[1]];
  arr[sl[1]]=k;G.save();
}
/* cắt icon (sx,sy,sw,sh) trên ảnh 2688x1512, chỉ lấy khung vuông, bỏ chữ */
const IC={},IC2={};
G.skillReg={A,B,INFO,IC2,nameOf};
['re','ru','da','gai','chan','bay'].forEach((k,i)=>IC[k]=[[75,506,935,1367,1797,2228][i],226,385,387]);
['cuong','tro','batdiet','giap','anh','doc','pha'].forEach((k,i)=>IC[k]=[[75,443,811,1180,1548,1917,2285][i],904,328,329]);
function paint(el,k){
  const s=el.style;
  if(IC2[k]){const[n,x,y,w]=IC2[k];s.backgroundImage="url('assets/"+n+".png')";s.backgroundSize=204800/w+'% '+204800/w+'%';s.backgroundPosition=x*100/(2048-w)+'% '+y*100/(2048-w)+'%';return;}
  const [x,y,w,h]=IC[k];
  s.backgroundImage="url('assets/ui_rune_icons.png')";
  s.backgroundSize=268800/w+'% '+151200/h+'%';
  s.backgroundPosition=x*100/(2688-w)+'% '+y*100/(1512-h)+'%';
}
/* sel = {sl: ô đang chọn, k: kỹ năng đang xem} */
let sel={},rbEl;
function el(parent,cls,text,fn){
  const e=document.createElement(fn?'button':'div');e.className=cls;e.textContent=text||'';
  if(fn)e.onclick=fn;parent.appendChild(e);return e;
}
const equipped=sl=>S()[sl[0]][sl[1]];
const slotOf=k=>SLOTS.find(sl=>poolOf(sl)[k]&&equipped(sl)===k);
function closeRune(){rbEl.style.display='none';G.locked=false;}
function rune(){
  if(G.data.flags.boss1&&!G.data.orb&&grant())G.save();
  if(!rbEl){rbEl=el(document.body,'');rbEl.id='rb';}
  G.release();G.locked=true;rbEl.style.display='flex';sel={};draw();
}
function draw(){
  const s=S(),old=rbEl.querySelector('.rbList'),top=old?old.scrollTop:0;
  rbEl.textContent='';
  const box=el(rbEl,'rbBox');
  el(box,'rbTitle','Bàn Rune');
  el(box,'rbX','X',closeRune);
  el(box,'rbHead','Đang trang bị');
  const pick=sl=>{sel={sl,k:equipped(sl)};draw();};
  SLOTS.slice(0,4).forEach((sl,i)=>{
    const k=equipped(sl),b=el(box,'rbSlot s'+i+(sel.sl===sl?' sel':''),'',()=>pick(sl));
    if(k)paint(b,k);el(b,'rbTag',sl[2]);
  });
  const pas=el(box,'rbPas');
  SLOTS.slice(4).forEach(sl=>{
    const k=equipped(sl),b=el(pas,'rbRow'+(sel.sl===sl?' sel':''),'',()=>pick(sl)),i=el(b,'rbMini');
    if(k)paint(i,k);el(b,'rbName',k?nameOf(k):sl[2]+': trống');
  });
  const list=el(box,'rbList');
  [['Chủ động / Tuyệt kỹ',A],['Bị động',B]].forEach(([title,pool])=>{
    el(list,'rbGroup',title);
    const grid=el(list,'rbGrid'); // Hồi I đã có, nối tiếp đủ bộ Hồi II (chưa lĩnh ngộ thì làm mờ)
    s.own.filter(k=>pool[k]&&!IC2[k]).concat(Object.keys(pool).filter(k=>IC2[k])).forEach(k=>{
      const lock=!s.own.includes(k);
      const b=el(grid,'rbCard'+(sel.k===k?' sel':'')+(slotOf(k)?' used':'')+(lock?' lock':''),'',()=>{
        sel={sl:sel.sl&&poolOf(sel.sl)===pool?sel.sl:null,k};draw();});
      paint(el(b,'rbPic'),k);el(b,'rbName',nameOf(k));
    });
  });
  list.scrollTop=top;
  const info=el(box,'rbInfo'),text=el(info,'rbText'),act=el(info,'rbAct'),{sl,k}=sel;
  el(text,'rbBold',k?nameOf(k)+' · '+(k==='phan'?'Ultimate':A[k]?'Chủ động':'Bị động'):sl?sl[2]:'Chọn một ô hoặc kỹ năng');
  el(text,'rbDesc',k?(s.own.includes(k)?'':'CHƯA LĨNH NGỘ. ')+INFO[k]:sl?(sl[3]?sl[3]+'. ':'')+'Chọn kỹ năng ở bảng trên.':'');
  const put=(to,v)=>{equip(to,v);sel={sl:to,k:v};draw();};
  if(!k||!s.own.includes(k))return;
  if(sl){
    if(equipped(sl)===k)el(act,'rbBtn','Gỡ',()=>put(sl,null));
    else el(act,'rbBtn','Gắn vào '+sl[2],()=>put(sl,k));
  }else{
    SLOTS.filter(x=>poolOf(x)[k]).forEach(x=>{
      const on=equipped(x)===k;
      el(act,'rbBtn'+(on?' sel':''),(on?'Gỡ ':'Gắn ')+x[2],()=>put(x,on?null:k));
    });
  }
}
$('bK').onclick=()=>{if(!G.locked&&G.room)rune();};

/* ---------- VẼ & HUD ---------- */
H.draw=c=>{
  for(const e of G.enemies){
    if(e.elite&&!e.boss){const bar=(y,r,col)=>{c.fillStyle='#000a';c.fillRect(e.x-18,y,36,3);c.fillStyle=col;c.fillRect(e.x-18,y,36*Math.max(0,Math.min(1,r)),3);};
      bar(e.y-e.h-13,e.stag>0?e.stag/2.5:(e.poise||0)/e.poiseMax,'#ffd83d');}
    if(e.shield){c.fillStyle='#8fb0c0';c.fillRect(e.x+e.face*13-2,e.y-32,4,24);}
    if(e.poison>0){c.fillStyle='#7dff8a';c.fillRect(e.x-2,e.y-e.h-18,4,4);}
  }
  for(const s of casts){
    const sk=A[s.k],k=Math.max(0,Math.min(1,1-s.t/WIND)),f=k<.4?0:k<.8?1:2;
    c.globalAlpha=.2+.8*k;sk.rune.forEach(([dx,w])=>G.vfx(7,f,s.x+dx,s.y-1,w,false,.65));
    c.globalAlpha=1;if(sk.bud)G.vfx(6,k<.5?0:1,s.x,s.y+2,96,false,.8);
    c.fillStyle='#fff';c.font='9px serif';c.textAlign='center';c.fillText(sk.name,P.x,P.y-52);
  }
  for(const e of G.enemies)if(e.slowT>0){c.fillStyle='#8fe8ff';c.fillRect(e.x+4,e.y-e.h-18,4,4);}
  for(const b of bombs){c.globalAlpha=.5;G.sprite('hero',[158,1618,594,393,414],b.x,b.y,.1,b.flip);c.globalAlpha=1;}
  if(P.en>=100&&S().a[1]){c.fillStyle='rgba(255,216,61,'+(.2+.15*Math.sin(G.time*8))+')';c.beginPath();c.ellipse(P.x,P.y-20,18,26,0,0,7);c.fill();}
  if(P.guard){c.strokeStyle='#cfe8ff';c.lineWidth=2;c.beginPath();c.arc(P.x,P.y-22,22,P.face>0?-1:2.14,P.face>0?1:4.14);c.stroke();}
};
const frame=G.onFrame,ICON={bT:[1,0],bG:[0,1],bK:[3,2]};
/* gắn icon chiêu lên nút ngoài màn chơi; ô trống thì trả icon cũ */
const BTN=[['bT',0,[1,0]],['bS',1,[1,1]],['b3',2],['b4',3]];
function skillIcons(){
  BTN.forEach(([id,i,def])=>{
    const b=$(id),k=S().a[i],mine=b.classList.contains('rk');
    if(k){
      if(!mine||b.dataset.k!==k){b.dataset.k=k;paint(b,k);b.classList.add('icon','rk');}
    }else if(mine){
      b.classList.remove('icon','rk');b.style.backgroundImage=b.style.backgroundSize=b.style.backgroundPosition='';
      if(def)UI.icon(b,...def);
    }
  });
}
G.onFrame=()=>{
  frame&&frame();
  for(const id in ICON)if(!$(id).classList.contains('icon'))UI.icon($(id),...ICON[id]);
  const set=(id,off,t)=>{const b=$(id);b.classList.toggle('cd',off);if(t)b.dataset.n=t;else delete b.dataset.n;};
  const lock=!S().a[1];set('bS',lock||P.en<100,lock?'Khóa':P.en<100&&Math.floor(P.en)+'%');set('bT',cd>0||P.st<35,cd>0&&cd.toFixed(1));
  EXTRA.forEach(([id,i],j)=>{const k=S().a[i],b=$(id);b.classList.toggle('off',!k);if(!k)return;
    if(b.textContent!==nameOf(k))b.textContent=nameOf(k);set(id,xcd[j]>0||P.st<20,xcd[j]>0&&xcd[j].toFixed(1));});
  skillIcons();
  $('st').style.width=P.st+'%';$('bS').style.boxShadow=P.en>=100&&!lock?'0 0 18px 5px #ffd83d':'';
};
})();

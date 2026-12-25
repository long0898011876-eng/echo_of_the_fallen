'use strict';
/* HỒI I: 8 khu, 56 khung hình, nhiệm vụ Vô Mục */
(()=>{
const G=GAME,P=G.P,C=G.ctx,A=()=>window.AU||{play(){}};
const img=n=>{const i=new Image();i.src='assets/'+n+'.png';i.onerror=()=>window.showErr&&showErr('Thiếu ảnh: '+n);return i;};
const EN=img('act1_entities'),PR=img('act1_props'),CAVE=img('bg_act1_cave'),SECRET=img('bg_act1_secret_cave');
/* Cắt + khử nền trắng 1 lần, cache. Tọa độ theo ảnh rộng 2212, tự co theo cỡ thật */
const cache={};
function cut(i,r){
  if(!i.complete||!i.naturalWidth)return null;
  const id=i.src+r;if(cache[id])return cache[id];
  const k=i.naturalWidth/2212,c=document.createElement('canvas');c.width=Math.round(r[2]*k);c.height=Math.round(r[3]*k);
  const x=c.getContext('2d');x.drawImage(i,r[0]*k,r[1]*k,r[2]*k,r[3]*k,0,0,c.width,c.height);
  try{const d=x.getImageData(0,0,c.width,c.height),a=d.data,w=c.width,h=c.height,q=[];
    for(let p=0;p<w;p++)q.push(p,p+w*(h-1));for(let p=0;p<h;p++)q.push(p*w,p*w+w-1);
    const seen=new Uint8Array(w*h); // chỉ loang từ viền nên giữ được râu, răng trắng
    while(q.length){const p=q.pop();if(p<0||p>=w*h||seen[p])continue;seen[p]=1;const o=p*4;
      if(a[o+3]>20&&Math.min(a[o],a[o+1],a[o+2])<232)continue;a[o+3]=0;
      q.push(p-w,p+w);if(p%w)q.push(p-1);if(p%w<w-1)q.push(p+1);}
    x.putImageData(d,0,0);}catch(e){} // mở bằng file:// bị chặn thì giữ ảnh gốc
  return cache[id]=c;
}
function put(i,r,x,y,s,flip){const c=cut(i,r);if(!c)return;C.save();C.translate(Math.round(x),Math.round(y));if(flip)C.scale(-1,1);C.drawImage(c,-r[2]*s/2,-r[3]*s,r[2]*s,r[3]*s);C.restore();}

/* 7 hàng x 8 khung */
const F={
scav:[[24,66,255,174],[310,114,207,129],[589,60,214,173],[844,76,252,163],[1146,32,198,209],[1430,70,175,172],[1714,86,167,154],[1960,80,224,163]],
spit:[[51,330,176,144],[328,304,175,170],[601,316,200,158],[876,316,235,158],[1147,340,188,57],[1431,309,178,165],[1708,345,175,130],[1985,326,176,148]],
brute:[[24,540,209,192],[326,542,163,189],[596,512,186,219],[844,550,250,186],[1148,543,196,188],[1420,543,199,187],[1702,544,188,190],[1957,571,233,165]],
wisp:[[40,808,199,152],[332,805,164,138],[601,804,158,137],[841,800,245,151],[1161,792,169,164],[1455,796,173,154],[1707,791,186,170],[2008,818,130,117]],
root:[[34,1090,211,63],[308,1039,213,114],[571,1035,224,118],[840,1035,249,122],[1126,1047,240,107],[1401,1043,238,110],[1686,1045,224,110],[1962,1056,221,99]],
knight:[[24,1218,250,192],[272,1218,282,191],[555,1218,268,190],[841,1180,218,230],[1118,1228,272,180],[1413,1220,222,190],[1729,1227,134,183],[1966,1271,229,140]],
old:[[61,1507,174,140],[365,1476,113,173],[642,1472,113,177],[913,1472,122,175],[1192,1477,145,172],[1479,1482,84,167],[1743,1504,101,145],[1952,1472,242,179]]};
/* idle, walk, wind, atk(chỉ số khung theo đòn), die */
const T={
 scav:{name:'Thú Rừng Đói',hp:36,w:26,h:36,s:.23,spd:55,range:60,idle:[0],walk:[1,2],moves:[[4,3]],rec:6,die:[7]},
 spit:{name:'Gai Phun',hp:32,w:26,h:36,s:.25,spd:0,range:170,idle:[0,1],walk:[0,1],moves:[[2,3]],rec:6,die:[7]},
 brute:{name:'Gã Bụi Gai',hp:110,w:34,h:52,s:.27,spd:28,range:52,elite:1,idle:[0],walk:[0,1],moves:[[2,3],[4,3]],rec:6,die:[7]},
 wisp:{name:'Đốm Bào Tử',hp:28,w:28,h:28,s:.21,spd:35,range:130,idle:[0,1],walk:[0,1],moves:[[2,3],[2,4]],rec:0,die:[6,7]},
 root:{name:'Rễ Phục Kích',hp:40,w:36,h:28,s:.22,spd:0,range:80,idle:[4],walk:[4],moves:[[2,3]],rec:4,die:[6,7]},
 knight:{name:'Kỵ Sĩ Rễ Gai',hp:420,w:36,h:70,s:.32,spd:42,range:85,elite:1,boss:1,idle:[0],walk:[0,1],moves:[[3,2],[3,2],[5,4]],rec:6,die:[7]}};
let corpses=[];
function mob(k,x,o={}){
  const t=T[k],fl=G.room.floor??220;
  return G.spawn(Object.assign({},t,{elite:!!t.elite,boss:!!t.boss,tough:!!t.elite,poiseMax:t.elite?(t.boss?90:55):0,shield:false,
    x,y:k==='wisp'?fl-34:fl,gravity:k!=='wisp',dmg:0,cd:1,wind:0,lunge:0,rec:0,n:0,m:null,up:k!=='root',invul:k==='root',
    update(e,dt){
      const d=P.x-e.x,ad=Math.abs(d);e.vx=0;e.cd-=dt;e.rec=Math.max(0,e.rec-dt);
      if(!e.up){if(ad<90){e.up=.6;e.invul=false;A().play('root');}return;}
      if(e.up>0&&e.up!==true){e.up-=dt;if(e.up<=0)e.up=true;return;}
      if(e.lunge>0){e.lunge-=dt;e.vx=e.face*200;e.dmg=e.lunge>0?14:0;return;}
      if(e.wind>0){e.wind-=dt;if(e.wind<=0)strike(e);return;}
      if(e.rec>0||ad>200)return;
      e.face=d<0?-1:1;
      if(e.cd<=0&&ad<e.range){e.m=e.n++%t.moves.length;e.wind=t.elite?.75:.55;A().play('warn');}
      else if(ad>30)e.vx=e.face*e.spd;
    },
    draw(e){
      const mv=t.moves[e.m||0];let f=t[Math.abs(e.vx)>1?'walk':'idle'];f=f[(G.time*5|0)%f.length];
      if(!e.up)f=0;else if(e.up!==true&&e.up>0)f=e.up>.3?1:2;
      else if(e.stag>0)f=k==='knight'||k==='brute'?6:5;else if(e.wind>0)f=mv[0];
      else if(e.rec>.2||e.lunge>0)f=mv[1];else if(e.flash>0)f=5;else if(e.rec>0)f=t.rec;
      const atk=e.lunge>0||e.rec>.35, ox=e.wind>0?-e.face*3+Math.sin(G.time*60):atk?e.face*7:0;
      C.globalAlpha=e.flash>0?.6:1;put(EN,F[k][f],e.x+ox,e.y+2,t.s*(e.big||1),e.face<0);C.globalAlpha=1;
      if(e.wind>0){C.fillStyle='#ff5a4f';C.font='bold 14px sans-serif';C.textAlign='center';C.fillText('!',e.x,e.y-e.h-12);}
    },
    onDeath(e){corpses.push({k,x:e.x,y:e.y,face:e.face,t:0});A().play('die');o.dead&&o.dead(e);}},o.p));
}
function strike(e){
  e.rec=.55;e.cd=1.5;const x=e.x+e.face*e.range*.5,hit=(p)=>G.shoot(Object.assign({x,y:e.y,w:e.range,h:e.h,dmg:e.boss?18:e.elite?15:9,life:.12,hide:true,own:e},p));
  const id=e.name;
  if(id===T.spit.name)G.shoot({x:e.x+e.face*20,y:e.y-14,w:22,h:10,vx:e.face*150,dmg:10,life:2,hide:false,c:'#8fbf4a',own:e,spine:true});
  else if(id===T.wisp.name){if(e.m===0)G.shoot({x:e.x,y:e.y,w:16,h:16,vx:e.face*90,vy:25,dmg:9,life:2,fx:1,small:true});else{hit({x:e.x,w:60,y:e.y+20,h:60});G.fx(1,e.x,e.y-10,70,{seq:[2,3,4],dur:.4});}}
  else if(id===T.scav.name||id===T.root.name){e.lunge=.3;G.fx(2,e.x+e.face*24,e.y-e.h/2,48,{flip:e.face<0,dur:.3});}
  else if(e.boss&&e.m===2){e.lunge=.45;G.fx(2,e.x+e.face*50,e.y-30,110,{flip:e.face<0,dur:.4});}
  else if(e.boss&&e.m===1){[-50,0,50].forEach(k=>{G.fx(0,P.x+k,e.y+1,60,{ay:.78,dur:.6});hit({x:P.x+k,w:26,h:40,delay:.35,life:.15});});A().play('root');}
  else{hit();G.fx(2,x,e.y-e.h/2,e.boss?100:60,{flip:e.face<0,dur:.25});}
}
/* quái thường ở khu cũ cũng dùng sprite mới */
G.mk.knight=x=>stub('brute',x);G.mk.beast=x=>stub('scav',x);G.mk.shroom=x=>stub('spit',x);
function stub(k,x){const e=mob(k,x,{p:{elite:false,tough:false,poiseMax:0,hp:T[k].hp*(k==='brute'?.5:1)}});G.enemies.splice(G.enemies.indexOf(e),1);return e;}
const foe=(id,k,x,o={})=>{const key=id+'_'+k+x;if(!G.data.killed[key])mob(k,x,{dead(e){G.data.killed[key]=true;o.dead&&o.dead(e);G.save();}});};

/* ---------- ĐỒ VẬT ---------- */
const PROP={chest:[596,968,128,112],open:[740,943,132,137],gold:[886,968,122,113],axe:[436,950,118,122],spike:[722,1252,211,133],spore:[172,1255,132,130],
 wall:[[1194,901,179,176],[1405,901,178,176],[1587,901,208,176]],lamp:[180,548,120,232],gate:[993,458,388,322],stele:[505,578,137,202]};
const prop=(n,x,y,s=.25)=>put(PR,PROP[n],x,y,s);
const sign=(x,y,t)=>{C.fillStyle='#e8dfca';C.font='9px serif';C.textAlign='center';C.fillText(t,x,y);};
let tick=0;
function hazards(list,dt){tick-=dt;for(const[n,x]of list){const y=G.room.floor??220;
  if(Math.abs(P.x-x)<(n==='spore'?32:20)&&P.y>y-14&&tick<=0){if(G.hurt(n==='spore'?5:12,x)){A().play(n==='spore'?'poison':'spike');}tick=n==='spore'?1:.5;}}}
/* rương: thưởng Rune (mở ô ở Bàn Rune) */
function rune(rare){const d=G.data,s=d.skills||(d.skills={own:[],a:[null,null],p:[null,null,null]});
  const left=['cuong','tro','batdiet','giap','anh','doc','pha'].filter(k=>!s.own.includes(k)),k=left[Math.random()*left.length|0];
  if(k){s.own.push(k);STORY.say([[rare?'Rune Hiếm':'Rune',G.runeInfo(k)+'. Mở Bàn Rune để gắn.']]);}else{d.mats+=rare?10:5;G.popup(P.x,P.y-50,'+Mộc Tinh','#7dff8a');}}
const chest=(key,x,y,rare)=>({x,show:()=>!G.data.flags[key]&&Math.abs(P.y-y)<8,use(){G.data.flags[key]=true;A().play(rare?'rare':'item');rune(rare);G.save();}});
const drawChest=(key,x,y,rare)=>prop(G.data.flags[key]?'open':rare?'gold':'chest',x,y,.22);

/* ---------- PHÒNG ---------- */
function area(id,def){G.addRoom(id,Object.assign({w:480,floor:220,start:40,checkpoint:40,bg:'bg_act1_forest',hz:[],
  onEnter(){corpses=[];this.spawn&&this.spawn(id);},
  update(dt){
    const fl=this.floor;hazards(this.hz,dt);
    if(this.stairs&&P.ground)for(const p of this.platforms)if(p.y<P.y&&P.y-p.y<=14&&P.x>p.x&&P.x<p.x+p.w)P.y=p.y; // bước bậc thang
    this.tick2&&this.tick2(dt);
  },
  draw(c){
    if(this.art&&this.art.naturalWidth){c.imageSmoothingEnabled=true;c.drawImage(this.art,0,0,480,270);c.imageSmoothingEnabled=false;}
    if(this.tint){c.fillStyle=this.tint;c.fillRect(0,0,this.w,270);}
    for(const[n,x]of this.hz)prop(n,x,this.floor+3,.2);
    this.paint&&this.paint();
  }},def));}
const door=(x,to,at,o)=>Object.assign({x,use(){G.go(to,at);}},o);
const ledge=(x,y,w)=>({x,y,w,hide:true});

area('dam',{name:'Đầm Bào Tử',w:960,tint:'rgba(70,110,30,.28)',hz:[['spike',300],['spore',450],['spore',640],['spike',760]],
  spawn(id){foe(id,'wisp',380);foe(id,'spit',560);foe(id,'root',710);foe(id,'wisp',850);},
  paint(){sign(30,150,'← Ngã rẽ');sign(930,150,'Hầm Rễ Mục →');},
  interact:[door(30,'lam2',1360),door(930,'ham',60)]});

const broken=()=>G.data.flags.wall;let wallHp=3,hitLock=false;
area('ham',{name:'Hầm Rễ Mục',art:CAVE,tint:'rgba(5,12,22,.3)',floor:228,stairs:true,
  platforms:[ledge(0,184,142),ledge(130,198,24),ledge(150,212,22),ledge(359,162,121)],
  spawn(id){wallHp=3;foe(id,'brute',260);foe(id,'root',340);},
  paint(){const s=broken()?2:wallHp<2?1:0;put(PR,PROP.wall[s],30,184,.3);sign(445,120,'Điện Thờ →');},
  tick2(){if(P.atk<=0)hitLock=false;else if(!hitLock&&!broken()&&P.x<80&&P.y<=190&&P.face<0){hitLock=true;A().play('hit');G.quake(3);
    if(--wallHp<=0){G.data.flags.wall=true;G.save();A().play('crumble');G.quake(6);G.burst(30,160,'#8a8f80',24);}}},
  interact:[door(30,'an',80,{show:()=>!!broken()&&P.y<=190}),door(120,'dam',930,{show:()=>P.y<=190}),door(445,'den',60,{show:()=>P.y<=165})]});

area('an',{name:'Hang Ẩn',art:SECRET,floor:222,stairs:true,start:80,checkpoint:80,
  platforms:[ledge(37,182,129),ledge(104,194,57),ledge(119,208,50),ledge(317,208,56),ledge(322,196,52),ledge(342,184,88),ledge(255,164,88)],
  hz:[['spike',205],['spore',280]],
  spawn(id){foe(id,'brute',225);foe(id,'wisp',270);},
  paint(){prop('stele',130,182,.2);drawChest('rare',325,164,true);if(G.data.quests.vomuc===1)prop('axe',285,162,.22);sign(55,120,'← Cổng vòm');},
  interact:[door(55,'ham',60,{show:()=>P.y<=186}),
    {x:130,show:()=>P.y<=186,use(){G.data.flags.diary=true;G.save();A().play('page');STORY.say([['Bia Đá Cổ','“Cha mù rồi, nhưng vẫn nghe được tiếng rìu con đẽo gỗ.”'],['Mảnh Nhật Ký','Rễ đã nuốt cả đường về. Con giấu chiếc rìu trên mỏm đá cao.']]);}},
    {x:285,show:()=>G.data.quests.vomuc===1&&P.y<=170,use(){G.data.quests.vomuc=2;G.save();A().play('rare');STORY.say([['Rìu Gỗ Khắc Tên',ITEMS.riu[1]]]);}},
    chest('rare',325,164,true)]});

area('den',{name:'Điện Thờ',tint:'rgba(120,160,220,.14)',w:640,
  paint(){prop('lamp',320,223,.3);sign(30,150,'← Hầm Rễ');sign(610,150,'Cổng Kỵ Sĩ →');},
  interact:[door(30,'ham',445),door(610,'lam3',60),{x:320,use(){G.rooms.den.checkpoint=320;G.data.killed={};G.rest();A().play('bell');G.popup(P.x,P.y-50,'Đã hồi máu, đã lưu','#ffd27a');}}]});

/* ---------- NỐI VỚI KHU CŨ ---------- */
const R=G.rooms,swap=(r,x,to,at)=>{const o=R[r].interact.find(o=>o.x===x);o.use=()=>G.go(to,at);};
R.lam1.name='Rìa Rừng';R.lam2.name='Ngã Rẽ Rễ Cây';R.lam3.name='Cổng Mini-Boss';
swap('lam2',1360,'dam',60);swap('lam3',40,'den',600);
// rìu chuyển sang Hang Ẩn
R.lam2.interact=R.lam2.interact.filter(o=>o.x!==930);R.lam2.interact.push(chest('chest2',930,88));
const d2=R.lam2.draw;R.lam2.draw=function(c){const q=G.data.quests.vomuc;if(q===1)G.data.quests.vomuc=0;d2.call(this,c);if(q===1)G.data.quests.vomuc=1;drawChest('chest2',930,88);};
for(const id of['lam1','lam2']){const r=R[id],e=r.onEnter;r.onEnter=function(){corpses=[];e.call(this);};}
/* Vô Mục: khung đổi theo tiến trình nhiệm vụ */
const spr=G.sprite;G.sprite=(n,f,x,y,s,fl,l)=>{if(n!=='npc_vomuc')return spr(n,f,x,y,s,fl,l);
  const q=G.data.quests.vomuc||0,set=G.locked?[4,5]:q===3?[7]:q===2?[6]:q===1?[0]:[1,2,3];put(EN,F.old[set[(G.time*1.5|0)%set.length]],x,y,.27);};
/* Kỵ Sĩ thay tinh anh cũ */
const l3=R.lam3,e3=l3.onEnter;
l3.onEnter=function(){corpses=[];e3.call(this);G.enemies.length=0;
  if(!G.data.flags.elite1)mob('knight',800,{dead(){const d=G.data;d.flags.elite1=d.flags.go_hoa_thach=true;d.souls+=8;d.mats+=5;G.save();A().play('rare');if(Math.random()<.5)rune(true);}});};
const d3=l3.draw;l3.draw=function(c){d3.call(this,c);c.fillStyle='rgba(0,0,10,.25)';c.fillRect(0,0,this.w,220);if(!G.data.flags.elite1)prop('gate',1040,224,.3);};
/* Đấu trường Boss: sương tối góc màn hình */
const b=R.huyet,bd=b.draw;b.draw=function(c,cam){bd.call(this,c,cam);const x=Math.max(0,Math.min(this.w-480,P.x-240)),g=c.createRadialGradient(x+240,150,120,x+240,150,300);g.addColorStop(0,'rgba(10,6,18,0)');g.addColorStop(1,'rgba(10,6,18,.75)');c.fillStyle=g;c.fillRect(x,0,480,270);};
/* xác quái + gai bay */
const hd=G.h.draw;G.h.draw=c=>{for(const o of corpses){o.t+=1/60;const t=T[o.k],f=t.die[Math.min(t.die.length-1,o.t/.35|0)];C.globalAlpha=Math.max(0,Math.min(1,2.5-o.t));put(EN,F[o.k][f],o.x,o.k==='wisp'?o.y+20:o.y+2,t.s,o.face<0);}C.globalAlpha=1;
  corpses=corpses.filter(o=>o.t<2.5);hd&&hd(c);};
const sh=G.shoot;G.shoot=s=>{if(s.spine)s.paint=s=>put(EN,F.spit[4],s.x,s.y,.2,s.vx<0);sh(s);};
addEventListener('blur',G.release);
})();

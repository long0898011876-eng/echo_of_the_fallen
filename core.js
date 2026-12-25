'use strict';
const GAME = (() => {
const W=480,H=270,SC=3,STEP=1/60,KEY='echo_save_v1';
const $=id=>document.getElementById(id);
const cv=$('game'),ctx=cv.getContext('2d');
cv.width=W*SC; cv.height=H*SC;

/* ---------- LƯU ---------- */
const fresh=()=>({v:1,weapon:'co_kiem',weapons:['co_kiem'],souls:0,potions:0,bossSouls:{},seals:{},quests:{},flags:{},killed:{},mounts:{},potionMax:1,crystals:0,mats:0,up:{},log:[],room:'hub',noShake:false});
let data=fresh();
const hasSave=()=>{try{return !!localStorage.getItem(KEY);}catch(e){return false;}};
function wipe(){try{localStorage.setItem(KEY+'_backup',localStorage.getItem(KEY)||'');localStorage.removeItem(KEY);}catch(e){}data=fresh();}
function ask(text,yes){
  const box=$('confirm');box.querySelector('p').textContent=text;box.style.display='flex';
  $('cNo').onclick=()=>box.style.display='none';
  $('cYes').onclick=()=>{box.style.display='none';yes();};
}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v)data=Object.assign(fresh(),s);}catch(e){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){}}

/* ---------- ẢNH ---------- */
const imgs={};
function sheet(name,src){const i=new Image(),path=src||'assets/'+name+'.png';
  i.onerror=()=>{ // thử đuôi .jpg, vẫn hỏng thì báo tên file lên màn hình
    if(i.src.endsWith('.png'))i.src=path.replace(/png$/,'jpg');
    else if(window.showErr)showErr('Thiếu ảnh: '+path);
  };
  i.src=path;imgs[name]=i;}
['hero','boss_1','npc_oldman','enemies_act1','npc_vomuc','items_act1','tiles_act1','vfx_act1','vfx_act1_extra','bg_act1_hub','bg_act1_forest','bg_act1_boss'].forEach(n=>sheet(n));
// f=[sx,sy,sw,sh,ax]; (x,y) là điểm giữa chân trên màn hình
function sprite(name,f,x,y,s,flip,label){
  const i=imgs[name],[sx,sy,sw,sh,ax=sw/2]=f;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));if(flip)ctx.scale(-1,1);
  if(i&&i.complete&&i.naturalWidth)ctx.drawImage(i,sx,sy,sw,sh,-ax*s,-sh*s,sw*s,sh*s);
  else{ctx.fillStyle='#665c4a';ctx.fillRect(-12,-40,24,40);if(flip)ctx.scale(-1,1);ctx.fillStyle='#fff';ctx.font='8px sans-serif';ctx.textAlign='center';ctx.fillText(label||name,0,-44);}
  ctx.restore();
}
const HERO={idle:[[71,41,346,474,204]],
  run:[[56,576,394,438,259],[542,571,406,442,253],[1064,573,378,441,201],[1570,582,389,430,175]],
  atk:[[52,1048,619,476,353],[756,1062,621,462,244]],
  dash:[[158,1618,594,393,414]],hurt:[[862,1587,332,433,128]],kneel:[[1267,1706,446,312,143]]};

/* ---------- TRẠNG THÁI ---------- */
const P={x:60,y:200,w:14,h:40,vx:0,vy:0,face:1,hp:100,en:0,ground:false,jumps:0,air:true,
  dash:0,dashCd:0,inv:0,atk:0,combo:0,chain:0,hit:new Set(),stun:0,slow:0,dead:0};
const rooms={},weapons={co_kiem:{name:'Cổ Kiếm Gãy',mult:1}};
let room,enemies=[],shots=[],parts=[],pops=[],drops=[],cam=0,stop=0,shake=0,amp=0,paused=false,time=0;
const h={};
const api={h,W,H,ctx,P,rooms,weapons,sprite,sheet,save,locked:false,bounds:null,onConfirm:null,
  get data(){return data},get room(){return room},get enemies(){return enemies},get time(){return time}};

/* ---------- HIỆU ỨNG ---------- */
const cap=(a,n,o)=>{if(a.length>=n)a.shift();a.push(o);};
const popup=(x,y,t,c='#fff')=>cap(pops,20,{x,y,t,c,l:.7});
const burst=(x,y,c,n=8)=>{for(let i=0;i<n;i++)cap(parts,120,{x,y,c,vx:Math.random()*160-80,vy:-Math.random()*120,l:.4});};
const quake=a=>{if(!data.noShake){amp=a;shake=.15;}};
const hitstop=s=>{stop=Math.max(stop,s);};
const over=(a,b)=>Math.abs(a.x-b.x)*2<a.w+b.w&&a.y-a.h<b.y&&b.y-b.h<a.y; // y = chân

/* ---------- VFX: 5 cột x 4 hàng (0 rễ, 1 bào tử, 2 kiếm khí, 3 tia lửa) ---------- */
let fxs=[],ghosts=[],ghostT=0,uiOn=false;
function vfx(row,f,x,y,w,flip,ay=.5,rot=0){
  const i=imgs[row<4?'vfx_act1':'vfx_act1_extra'];
  if(!i.naturalWidth)return;
  const sw=i.naturalWidth/5,sh=i.naturalHeight/4,h=w*sh/sw;
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.translate(Math.round(x),Math.round(y));if(flip)ctx.scale(-1,1);if(rot)ctx.rotate(rot);
  if(row===0||row===5||row===6){const b=foot(i,row%4,f,sw,sh);if(b)ay=b;}if(row===2||row===3)ctx.globalCompositeOperation='lighter';ctx.drawImage(i,f*sw,(row%4)*sh,sw,sh,-w/2,-h*ay,w,h);ctx.restore();
}
const FT=new Map();function foot(i,r,f,sw,sh){const k=i.src+r+'_'+f;if(FT.has(k))return FT.get(k);let v=0;try{const t=document.createElement('canvas');t.width=sw|0;t.height=sh|0;const x=t.getContext('2d');x.drawImage(i,f*sw,r*sh,sw,sh,0,0,t.width,t.height);const d=x.getImageData(0,0,t.width,t.height).data;for(let p=d.length-1;p>0;p-=4)if(d[p]>60){v=(p/4/t.width|0)/t.height;break;}}catch(e){}FT.set(k,v);return v;}
api.ghost=(x,y,flip,tint)=>cap(ghosts,14,{x,y,flip,tint,l:1});
const fx=(row,x,y,w,o)=>cap(fxs,30,Object.assign({row,x,y,w,t:0,dur:.3},o));

/* ---------- PHÒNG, QUÁI, ĐẠN ---------- */
function addRoom(id,def){rooms[id]=def;}
function spawn(d){const e=Object.assign({w:20,h:36,hp:30,dmg:10,vx:0,vy:0,face:-1,gravity:true,flash:0,t:0},d);e.max=e.hp;enemies.push(e);return e;}
function go(id,x){
  room=rooms[id];if(!room)return;
  data.room=id;enemies=[];shots=[];drops=[];parts=[];pops=[];fxs=[];ghosts=[];api.bounds=null;
  P.x=x??room.start??60;P.y=room.floor??220;P.vx=P.vy=0;
  (room.enemies||[]).forEach(e=>spawn(e));room.onEnter&&room.onEnter();save();
}
function shoot(s){cap(shots,30,Object.assign({w:8,h:8,vx:0,vy:0,dmg:10,life:2,friendly:false,c:'#7fe8d8',hit:new Set()},s));}
function drop(x,y,take){drops.push({x,y,take,t:0});}

/* ---------- SÁT THƯƠNG ---------- */
const power=()=>weapons[data.weapon].mult*(1+.08*(data.up[data.weapon]||0));
function damage(e,d,fin,o={}){
  if(e.hp<=0||e.invul)return;
  if(api.oneHit)d=99999;
  if(e.awe>0)d*=e.boss||e.elite?1.15:1.3;
  if(e.shield&&!o.pierce&&!(e.stag>0)&&(P.x-e.x)*e.face>0)d*=.2;
  if(e.stag>0)d*=1.5;
  else if(e.poiseMax){e.poise=(e.poise||0)+d*(o.stag||1);
    if(e.poise>=e.poiseMax){e.poise=0;e.stag=2.5;e.move=null;e.wind=e.lunge=e.dmg=0;popup(e.x,e.y-e.h-14,'VỠ THẾ!','#ffd83d');h.brk&&h.brk(e);}}
  if(e.boss&&!o.quiet&&!api.oneHit)d=Math.min(d,e.max*.15);d=Math.round(d);e.hp-=d;fx(3,e.x-P.face*e.w/4,e.y-e.h/2,fin?56:36);e.flash=.12;
  if(!e.boss&&!o.quiet)e.vx=P.face*(fin?160:80)*(weapons[data.weapon].knock||1);
  popup(e.x+Math.random()*12-6,e.y-e.h,d,o.c);hitstop(o.stop??(fin?.06:.04));if(!o.quiet)quake(fin||o.heavy?5:2);
  const w=weapons[data.weapon];
  if(w.lifesteal){const h=Math.min(w.cap,Math.max(1,Math.round(d*w.lifesteal)),100-P.hp);if(h>0){P.hp+=h;popup(P.x,P.y-50,'+'+h,'#7dff8a');}}
  if(e.hp<=0){fx(3,e.x,e.y-e.h/2,e.boss?120:52,{dur:.5});if(e.boss)hitstop(.2);else data.souls++;data.mats+=e.elite?5:e.boss?0:1;e.onDeath&&e.onDeath(e);h.death&&h.death(e);}
}
function hurt(d,fromX,o={}){
  if(h.hurt){d=h.hurt(d,fromX,o);if(d==null)return false;}
  if(P.inv>0||P.dead>0)return false;
  d=Math.ceil(d*1.2);P.hp=Math.max(0,P.hp-d);P.inv=.8;P.vx=(P.x<fromX?-1:1)*150;P.vy=-120;P.atk=0;
  P.stun=Math.max(.15,o.stun||0);P.slow=Math.max(P.slow,o.slow||0);
  popup(P.x,P.y-50,d,'#ff5a4f');quake(5);hitstop(.05);
  if(!P.hp){P.dead=1.5;}
  return true;
}
function rest(){P.hp=100;P.en=0;P.slow=P.stun=0;h.rest&&h.rest();save();}

/* ---------- ĐIỀU KHIỂN ---------- */
const held={},pressed={};
function release(){for(const k in held){held[k]=false;$(k).classList.remove('on');}api.onRelease&&api.onRelease();}
['bL','bR','bA','bJ','bD','bS','bH','bI','bT','bG','b3','b4'].forEach(id=>{const b=$(id);
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held[id]=pressed[id]=true;b.classList.add('on');};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{held[id]=false;b.classList.remove('on');};
});
function pause(v){paused=v;release();$('menu').style.display=v?'grid':'none';}
$('bP').onclick=()=>pause(true);
$('menu').onclick=e=>{const m=e.target.dataset.m;
  if(m==='resume')pause(false);
  if(m==='shake'){data.noShake=!data.noShake;save();e.target.textContent=data.noShake?'Rung: tắt':'Rung: bật';}
  if(m==='export')prompt('Chép mã này để giữ save:',btoa(unescape(encodeURIComponent(JSON.stringify(data)))));
  if(m==='import'){const c=prompt('Dán mã save:');if(c)try{const s=JSON.parse(decodeURIComponent(escape(atob(c.trim()))));if(!s.v)throw 0;data=Object.assign(fresh(),s);save();location.reload();}catch(x){alert('Mã không hợp lệ');}}
  if(m==='reset')ask('Xóa toàn bộ save và chơi lại từ đầu?',()=>{wipe();location.reload();});
  if(m==='boss')resetBoss();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&room)pause(true);});
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- CẬP NHẬT ---------- */
const near=()=>(room.interact||[]).find(o=>Math.abs(o.x-P.x)<28&&(!o.show||o.show()));
function physics(o,dt){
  const py=o.y;o.vy=Math.min(500,o.vy+900*dt);o.x+=o.vx*dt;o.y+=o.vy*dt;o.ground=false;
  const fl=room.floor??220;
  for(const p of room.platforms||[])if(o.vy>=0&&py<=p.y&&o.y>=p.y&&o.x>p.x&&o.x<p.x+p.w){o.y=p.y;o.vy=0;o.ground=true;}
  if(o.y>=fl){o.y=fl;o.vy=0;o.ground=true;}
  const[a,b]=api.bounds||[0,room.w];o.x=Math.max(a+o.w/2,Math.min(b-o.w/2,o.x));
}
function player(dt){
  for(const k of['dashCd','inv','stun','slow'])P[k]=Math.max(0,P[k]-dt);
  if(P.dead>0){P.dead-=dt;P.vx=0;physics(P,dt);
    if(P.dead<=0){data.killed={};rest();P.inv=1;go(data.room,room.checkpoint);}return;}
  const n=near();
  if(P.ground){P.jumps=0;P.air=true;}
  if(P.stun<=0){
    const dir=api.axis||((held.bR?1:0)-(held.bL?1:0));
    if(dir&&P.atk<=0)P.face=Math.sign(dir);
    P.vx=dir*120*(h.speed?h.speed():1)*(P.slow>0?.5:1)*(P.atk>0&&P.ground?.3:1);
    if(pressed.bJ&&P.jumps<2){P.vy=P.ground&&!P.jumps?-330:-300;P.jumps=P.ground?1:2;}
    if(pressed.bD&&P.dashCd<=0&&(P.ground||P.air)){if(!P.ground)P.air=false;P.dash=.18;P.dashCd=.6;P.inv=Math.max(P.inv,.15);P.atk=0;}
    if(pressed.bI&&n){release();n.use();return;}
    h.act&&h.act(dt,held,pressed);
  }
  if(pressed.bH&&data.potions>0&&P.hp<100){data.potions--;const h=Math.min(35,100-P.hp);P.hp+=h;popup(P.x,P.y-50,'+'+h,'#7dff8a');save();}
  P.queue=Math.max(0,(P.queue||0)-dt);
  if(P.atk>0){P.atk-=dt;P.chain=.4;h.swing&&h.swing();}else P.chain-=dt;
  if(P.dash>0){P.dash-=dt;P.vx=P.face*360;P.vy=0;if((ghostT-=dt)<=0){ghostT=.04;cap(ghosts,8,{x:P.x,y:P.y,flip:P.face<0,l:.25});}}
  physics(P,dt);
}
function update(dt){
  time+=dt;
  for(const f of fxs)f.t+=dt;fxs=fxs.filter(f=>f.t<f.dur);
  for(const g of ghosts)g.l-=dt;ghosts=ghosts.filter(g=>g.l>0);
  if(api.locked){if(pressed.bA&&api.onConfirm)api.onConfirm();return;}
  player(dt);h.update&&h.update(dt);
  let active=0;
  for(const e of enemies){
    if(!e.boss&&(Math.abs(e.x-P.x)>360||active>=9))continue;
    active++;const aw=e.awe>0,sk=e.boss||e.elite?.75:.5;if(aw)e.awe-=dt;e.t+=aw?dt*sk:dt;e.flash=Math.max(0,e.flash-dt);
    if(e.stag>0){e.stag-=dt;e.vx=0;}
    else if(e.update){const sl=e.slowT>0;e.update(e,aw?dt*sk:sl?dt*.6:dt);if(aw)e.vx*=sk;else if(sl)e.vx*=.45;}
    if(e.slowT>0)e.slowT-=dt;
    if(e.gravity)physics(e,dt);
    if(e.hp>0&&!(e.stag>0)&&e.dmg&&over(P,e))hurt(e.dmg,e.x,{src:e});
  }
  enemies=enemies.filter(e=>e.hp>0);
  const[wa,wb]=api.bounds||[0,room.w];
  for(const s of shots){if(s.delay>0){s.delay-=dt;continue;}
    s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(!s.friendly&&((s.vx&&(s.x<wa||s.x>wb))||(s.vy>0&&s.y>=(room.floor??220))))s.life=0;
    if(s.friendly){for(const e of enemies)if(!s.hit.has(e)&&over(s,e)){s.hit.add(e);if(!s.noEn)P.en=Math.min(100,P.en+8);damage(e,s.dmg,false,s.o);s.onFoe&&s.onFoe(e);}}
    else if(over(s,P)&&hurt(s.dmg,s.x-s.vx,s)){s.life=0;s.onHit&&s.onHit();}
  }
  for(const s of shots)if(s.life<=0&&s.end)s.end(s);
  shots=shots.filter(s=>s.life>0);
  for(const d of drops){d.t+=dt;if(d.t>.5){const k=Math.min(1,dt*6);d.x+=(P.x-d.x)*k;d.y+=(P.y-20-d.y)*k;
    if(Math.hypot(P.x-d.x,P.y-20-d.y)<8){d.done=true;d.take();save();}}}
  drops=drops.filter(d=>!d.done);
  for(const p of parts){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;}
  parts=parts.filter(p=>p.l>0);
  for(const p of pops){p.l-=dt;p.y-=30*dt;}
  pops=pops.filter(p=>p.l>0);
  room.update&&room.update(dt);
}

/* ---------- VẼ ---------- */
function backdrop(){
  const c=room.fog||'120,180,160',img=imgs[room.bg];
  ctx.fillStyle='#0b1412';ctx.fillRect(0,0,W,H);
  if(img&&img.complete&&img.naturalWidth){
    // nền cuộn cùng mặt đất, ô lẻ lật gương để không lộ mối nối
    ctx.imageSmoothingEnabled=true;
    for(let k=Math.floor(cam/W);k*W<cam+W;k++){
      ctx.save();ctx.translate(Math.round(k*W-cam),0);if(k%2){ctx.translate(W,0);ctx.scale(-1,1);}
      ctx.drawImage(img,0,0,img.naturalWidth*.935,img.naturalHeight,0,0,W+1,H);ctx.restore();
    }
    ctx.imageSmoothingEnabled=false;
  }
  for(let i=0;i<28;i++){ // đom đóm / bào tử
    const x=((i*97+time*(3+i%5)-cam*.4)%(W+20)+W+20)%(W+20)-10,y=45+i*53%165+Math.sin(time+i)*6;
    const a=.25+.5*Math.abs(Math.sin(time*1.3+i));
    ctx.fillStyle='rgba('+c+','+a*.25+')';ctx.fillRect(x-2,y-2,5,5);
    ctx.fillStyle='rgba(230,255,220,'+a+')';ctx.fillRect(x,y,1,1);
  }
}
function ledge(p){
  if(p.hide)return;
  const s=p.w/356;
  if(imgs.tiles_act1.naturalWidth)sprite('tiles_act1',[990,529,356,210],p.x+p.w/2,p.y+196*s,s);
  else{ctx.fillStyle='#4a4f45';ctx.fillRect(p.x,p.y,p.w,8);}
}
function draw(){
  ctx.setTransform(SC,0,0,SC,0,0);ctx.imageSmoothingEnabled=false;
  cam=Math.max(0,Math.min(room.w-W,P.x-W/2));
  backdrop();
  const sx=shake>0?(Math.random()*2-1)*amp:0;
  ctx.translate(Math.round(sx-cam),0);
  room.draw&&room.draw(ctx,cam);if(api.dim){ctx.fillStyle='rgba(5,0,20,'+api.dim+')';ctx.fillRect(cam,0,W,H);}
  (room.platforms||[]).forEach(ledge);
  for(const e of enemies){
    if(e.draw)e.draw(e,ctx);else{ctx.fillStyle=e.flash>0?'#fff':'#6b4a35';ctx.fillRect(e.x-e.w/2,e.y-e.h,e.w,e.h);}
    if(!e.boss){ctx.fillStyle='#a8322d';ctx.fillRect(e.x-12,e.y-e.h-6,24*Math.max(0,e.hp/e.max),2);}
  }
  h.draw&&h.draw(ctx);
  let set=HERO.idle,i=0,lean=0;
  if(P.dead>0)set=HERO.kneel;else if(P.stun>0)set=HERO.hurt;else if(P.dash>0)set=HERO.dash;
  else if(P.atk>0){set=HERO.atk;i=P.combo%2;
    if(P.kind===1?P.atk>(P.rel||0):1-P.atk/P.dur<.4){set=HERO.idle;i=0;lean=-P.face*3;} // lấy đà
    else lean=P.face*4;}else if(Math.abs(P.vx)>5||!P.ground){set=HERO.run;i=P.ground?(time*10|0)%4:1;}
  for(const g of ghosts){ctx.globalAlpha=Math.min(1,g.l*2);ctx.filter=g.tint?'sepia(1) saturate(6) hue-rotate('+(g.tint>1?0:220)+'deg)':'none';sprite('hero',HERO.dash[0],g.x,g.y,.1,g.flip);}
  ctx.globalAlpha=1;ctx.filter='none';
  const bob=api.riding?api.bob:0;if(api.riding&&P.atk<=0){set=HERO.idle;i=0;lean=0;}
  if(P.inv<=0||P.dead>0||(time*16|0)%2)sprite('hero',set[i],P.x+lean,P.y+bob,.1,P.face<0,'Táng Thần Nhân');
  for(const s of shots){
    if(s.paint)s.paint(s);
    else if(s.fx===1)vfx(1,s.small?0:(time*8|0)%2,s.x,s.y-s.h/2,s.small?28:48,!s.small&&s.vx<0,.5,s.small?time*9:0);
    else if(s.fx!=null)vfx(s.fx,1+(time*12|0)%2,s.x,s.y-s.h/2,52,s.vx<0);
    else if(!s.hide){ctx.fillStyle=s.c;ctx.fillRect(s.x-s.w/2,s.y-s.h,s.w,s.h);}
  }
  for(const f of fxs){const q=f.seq||[0,1,2,3,4],o=f.follow;
    vfx(f.row,q[Math.min(q.length-1,f.t/f.dur*q.length|0)],o?o.x:f.x,o?o.y+4:f.y,f.w,f.flip,f.ay,(f.spin||0)*f.t);}
  for(const d of drops)vfx(1,0,d.x,d.y,32,false,.5,time*6);
  for(const p of parts){ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,2,2);}
  ctx.font='bold 10px sans-serif';ctx.textAlign='center';
  for(const p of pops){ctx.fillStyle=p.c;ctx.fillText(p.t,p.x,p.y);}
  const b=enemies.find(e=>e.boss&&Math.abs(e.x-P.x)<(e.elite?260:999));
  if(b){ctx.setTransform(SC,0,0,SC,0,0);ctx.font='bold 10px serif';ctx.fillStyle='#e8dfca';ctx.fillText(b.name,W/2,14);
    const bar=(y,h,r,c)=>{ctx.fillStyle='#000b';ctx.fillRect(W/2-92,y,184,h+2);ctx.fillStyle=c;ctx.fillRect(W/2-91,y+1,182*Math.max(0,Math.min(1,r)),h);};
    bar(18,5,b.hp/b.max,'#a8322d');bar(26,2,b.stag>0?b.stag/2.5:(b.poise||0)/b.poiseMax,'#ffd83d');}
  $('hp').style.width=P.hp+'%';$('en').style.width=P.en+'%';
  $('info').textContent=(room.name||'')+' | Tàn Hồn '+data.souls;
  $('bH').textContent='Bình '+data.potions;
}

/* ---------- VÒNG LẶP ---------- */
let last=0,acc=0;
function loop(t){
  acc+=Math.min(.1,(t-last)/1000||0);last=t;
  while(acc>=STEP){
    acc-=STEP;
    if(paused)continue;
    if(stop>0){stop-=STEP;continue;}
    shake-=STEP;update(STEP);
    for(const k in pressed)delete pressed[k];
  }
  const u=paused||api.locked;
  if(u!==uiOn){uiOn=u;document.body.classList.toggle('ui',u);release();}
  api.onFrame&&api.onFrame();
  draw();requestAnimationFrame(loop);
}
// Dev: đánh lại Tinh Anh và Boss, giữ đồ, Tàn Hồn, vũ khí
function resetBoss(){
  data.bossSouls.moc_mau=false;delete data.seals.act1;
  Object.assign(data.flags,{boss1:false,act1_cleared:false,elite1:false});
  P.dead=0;rest();pause(false);
  rooms.huyet.checkpoint=370;go('huyet',370);
}
function begin(){
  $('title').style.display='none';document.body.classList.remove('ui');
  if(!rooms.hub)addRoom('hub',{name:'Phòng thử (chưa có act1.js)',w:640,enemies:[{x:300,y:220,hp:999,dmg:0}]});
  go(rooms[data.room]?data.room:'hub');
  requestAnimationFrame(loop);
}
function start(){
  const has=hasSave();$('tCont').disabled=!has;
  $('tCont').onclick=()=>{load();begin();};
  const fresh_=()=>{wipe();begin();};
  $('tNew').onclick=()=>has?ask('Chơi mới sẽ xóa save hiện tại. Tiếp tục?',fresh_):fresh_();
}
return Object.assign(api,{near:()=>room&&near(),release,fx,vfx,addRoom,go,spawn,shoot,drop,damage,hurt,rest,popup,burst,quake,hitstop,start});
})();

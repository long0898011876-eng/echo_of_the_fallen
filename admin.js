'use strict';
/* ADMIN DEV + JOYSTICK */
(()=>{
const G=GAME,P=G.P,SK=G.skillReg,$=id=>document.getElementById(id),KEY='echo_save_v1',BAK=KEY+'_dev_backup';
const css=document.createElement('style');
css.textContent=`#bL,#bR{display:none}
#joy{position:fixed;left:calc(8px + env(safe-area-inset-left));bottom:8px;width:160px;height:160px;touch-action:none;z-index:2}
#joy i,#joy b{position:absolute;border-radius:50%;border:2px solid #8a7d64}
#joy i{left:20px;top:20px;width:120px;height:120px;background:#1c191666}
#joy b{left:54px;top:54px;width:52px;height:52px;background:#b9772fb0}
body.ui #joy{display:none}
body>#bDev{left:calc(10px + env(safe-area-inset-left));top:100px;width:84px;height:26px;border-radius:5px;font:bold 11px serif}
#dev{position:fixed;inset:6px 8%;z-index:8;display:none;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;background:#121010f5;border:1px solid #b9772f;border-radius:10px;padding:8px 12px}
#dev *{touch-action:pan-y}
#dev h4{margin:8px 0 4px;color:#e8d9a8}
#dev div{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
#dev button{position:static;width:100%;height:auto;min-height:34px;border-radius:6px;font-size:12px}
#dev button.on{background:#b9772f}`;
document.head.appendChild(css);
const make=(tag,id,parent=document.body)=>{const e=document.createElement(tag);e.id=id;parent.appendChild(e);return e;};

/* ---------- JOYSTICK ---------- */
const joy=make('div','joy');joy.innerHTML='<i></i><b></b>';
const knob=joy.querySelector('b'),R=50,DEAD=.12;
let tid=null;
const reset=()=>{tid=null;G.axis=0;G.axisY=0;G.axisX=0;knob.style.transform='';};
function move(t){
  const r=joy.getBoundingClientRect();let x=t.clientX-r.left-r.width/2,y=t.clientY-r.top-r.height/2;
  const k=Math.min(1,R/(Math.hypot(x,y)||1));x*=k;y*=k;knob.style.transform='translate('+x+'px,'+y+'px)';
  const m=Math.abs(x)/R;G.axisY=y/R;G.axisX=x/R;G.axis=m<DEAD?0:Math.sign(x)*Math.min(1,.45+(m-DEAD)*1.4);
}
const mine=(e,fn)=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===tid)fn(t);};
joy.addEventListener('touchstart',e=>{e.preventDefault();if(tid!==null)return;const t=e.changedTouches[0];tid=t.identifier;move(t);},{passive:false});
joy.addEventListener('touchmove',e=>mine(e,move),{passive:false});
joy.addEventListener('touchend',e=>mine(e,reset),{passive:false});
joy.addEventListener('touchcancel',e=>mine(e,reset),{passive:false});
G.onRelease=reset;

/* ---------- ADMIN ---------- */
const hurt0=G.h.hurt;G.h.hurt=(d,x,o)=>G.god?null:hurt0(d,x,o);
const btn=make('button','bDev');btn.textContent='ADMIN DEV';
const box=make('div','dev');
let ok=false,code='';
const el=(p,tag,text,fn)=>{const e=document.createElement(tag);e.textContent=text||'';if(fn)e.onclick=fn;p.appendChild(e);return e;};
const close=()=>{box.style.display='none';G.locked=false;code='';};
const done=msg=>{G.save();close();G.popup(P.x,P.y-60,msg,'#ffd83d');};
function warp(id,x,y,face){
  close();P.dead=0;P.hp=100;G.go(id,x);if(y)P.y=y;if(face)P.face=face;G.save();
}
const W1=[['Tịch Hỏa Đàn','hub',120],['Rìa Rừng','lam1',40],['Ngã Rẽ','lam2',60],['Đầm Bào Tử','dam',60],['Hầm Rễ Mục','ham',60],['Vách nứt Hầm Rễ','ham',80,184,-1],['Hang Ẩn (bí mật)','an',80],['Điện Thờ','den',60],['Mini-Boss Kỵ Sĩ','lam3',620],['Boss Mộc Mẫu','huyet',370]];
const W2=[['K1 · Hub','a2_city',60],['K2 · Cầu Xích','a2_bridge',40],['K3 · Xưởng Đúc','a2_foundry',40],['Vách sắt nứt','a2_foundry',190,0,-1],['K4 · Đao Phủ','a2_citadel',650],['K5 · Mật Thất','a2_secret',60],['Secret: Búa','a2_secret',270],['K6 · Thiết Hồn Vương','a2_boss',60]];
function draw(){
  box.textContent='';
  el(box,'button','✕ Đóng',close);
  if(!ok){
    el(box,'h4','Nhập mật khẩu: '+'●'.repeat(code.length));
    const g=el(box,'div');
    [1,2,3,4,5,6,7,8,9,0].forEach(n=>el(g,'button',n,()=>{
      code+=n;if(code.length===4){if(code==='9999'){ok=true;window.ADMIN2&&ADMIN2.unlock();try{if(!localStorage.getItem(BAK))localStorage.setItem(BAK,JSON.stringify(G.data));}catch(e){}}code='';}draw();}));
    return;
  }
  const d=G.data;
  el(box,'h4','Công tắc');let g=el(box,'div');
  [['noCd','Hồi chiêu 0s'],['god','Bất tử'],['oneHit','1 Hit Kill']].forEach(([k,n])=>{el(g,'button',n+(G[k]?': BẬT':': tắt'),()=>{G[k]=!G[k];draw();}).className=G[k]?'on':'';});
  el(g,'button','Thần Long: bật/tắt',()=>{close();ADMIN2.ride();});el(box,'h4','Tiện ích');g=el(box,'div');
  el(g,'button','Reset quái map này',()=>{d.killed={};warp(d.room,P.x);});
  el(g,'button','Mở khóa mọi kỹ năng',()=>{const s=d.skills||(d.skills={own:[],a:[null,null,null,null],p:[null,null,null]});s.own=[...new Set(s.own.concat(Object.keys(SK.A),Object.keys(SK.B)))];done('Đã mở mọi kỹ năng');});
  el(g,'button','Đầy HP / Năng lượng',()=>{P.hp=P.en=P.st=100;done('Đã hồi đầy');});
  el(g,'button','+100 nguyên liệu',()=>{d.mats+=100;d.souls+=100;done('+100');});
  el(g,'button','Nhận Búa Đúc Thái Cổ',()=>{d.flags.a2_hammer=true;done('Đã nhận Búa');});
  el(g,'button','Hồi sinh các Boss',()=>{Object.assign(d.flags,{boss1:false,act1_cleared:false,elite1:false,boss2:false,a2_mini:false});d.bossSouls.moc_mau=false;delete d.seals.act1;d.orb=false;d.killed={};done('Boss đã sống lại, hãy warp');});
  el(g,'button','Khôi phục save trước Dev',()=>{try{const s=localStorage.getItem(BAK);if(!s)return;localStorage.setItem(KEY,s);localStorage.removeItem(BAK);location.reload();}catch(e){}});
  [['Warp Hồi I',W1],['Warp Hồi II',W2]].forEach(([t,list])=>{el(box,'h4',t);const g=el(box,'div');list.forEach(([n,...a])=>el(g,'button',n,()=>warp(...a)));});
}
btn.onclick=()=>{if(G.locked||!G.room)return;G.release();G.locked=true;box.style.display='block';draw();};
})();

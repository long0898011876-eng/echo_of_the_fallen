'use strict';
const UI=(()=>{
const $=id=>document.getElementById(id),panelEl=$('panel');

/* ---------- ICON 4x4 ---------- */
let hasIcons=false;
function icon(el,col,row){
  if(!hasIcons)return;
  el.classList.add('icon');el.style.backgroundImage="url('assets/ui_icons.png')";
  el.style.backgroundPosition=col*100/3+'% '+row*100/3+'%';
}
const ICONS={bA:[0,0],bJ:[2,0],bD:[3,0],bS:[1,1],bH:[2,1],bI:[3,1],bN:[0,3],bP:[3,3]};
const img=new Image();
img.onload=()=>{hasIcons=true;for(const id in ICONS)icon($(id),...ICONS[id]);};
img.src='assets/ui_icons.png';

/* ---------- NÚT: tương tác, hồi chiêu ---------- */
let forgeIcon=null;
function state(id,off,n){const b=$(id);b.classList.toggle('cd',off);if(n)b.dataset.n=n;else delete b.dataset.n;}
GAME.onFrame=()=>{
  const n=GAME.near(),P=GAME.P;
  $('bI').classList.toggle('off',!n);
  if(n&&forgeIcon!==(n.icon==='forge')){forgeIcon=n.icon==='forge';icon($('bI'),forgeIcon?2:3,forgeIcon?2:1);$('bI').textContent=forgeIcon?'Rèn':'Xem';}
  state('bD',P.dashCd>0,P.dashCd>0&&P.dashCd.toFixed(1));
  state('bS',P.en<40,P.en<40&&'-'+Math.ceil(40-P.en));
  state('bH',!GAME.data.potions,String(GAME.data.potions));
};

/* ---------- BẢNG CHUNG ---------- */
function add(tag,text,fn){
  const e=document.createElement(tag);e.textContent=text;
  if(fn)e.onclick=fn;panelEl.appendChild(e);return e;
}
function show(title){GAME.release();GAME.locked=true;panelEl.style.display='block';panelEl.textContent='';add('b',title);}
function close(){panelEl.style.display='none';GAME.locked=false;}

/* ---------- BIÊN NIÊN KÝ ---------- */
$('bN').onclick=()=>{
  if(GAME.locked||!GAME.room)return;
  show('Biên Niên Ký');add('button','Đóng',close);
  const l=GAME.data.log;
  if(!l.length)add('p','Chưa có gì được ghi lại.');
  l.slice().reverse().forEach(([who,text])=>add('p',(who?who+': ':'')+text));
};

/* ---------- LÒ RÈN ---------- */
const MAX=5,lvl=id=>GAME.data.up[id]||0,cost=id=>({mats:3*(lvl(id)+1),souls:2*(lvl(id)+1)});
const canUp=id=>lvl(id)<MAX&&GAME.data.mats>=cost(id).mats&&GAME.data.souls>=cost(id).souls;
const canCraft=()=>{const d=GAME.data;return !!(d.bossSouls.moc_mau&&d.flags.go_hoa_thach&&!d.weapons.includes('moc_kiem'));};
const ready=()=>canCraft()||canUp(GAME.data.weapon);

let audio;
function clang(){
  try{
    audio=audio||new AudioContext();audio.resume();
    const t=audio.currentTime;
    [820,1370,2210,3100].forEach(f=>{
      const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=f;
      g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);
      o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.5);
    });
  }catch(e){}
}
function done(){GAME.save();clang();GAME.fx(3,400,195,90,{dur:.7});close();}

function forge(){
  const d=GAME.data;
  show('Lò Rèn');
  add('p','Mộc Tinh '+d.mats+' · Tàn Hồn '+d.souls);
  if(!d.weapons.includes('moc_kiem')){
    add('button','Rèn '+ITEMS.moc_kiem[0]+' (Tàn Hồn Mộc Mẫu + Mảnh Gỗ Hóa Thạch)',()=>{
      if(forgeMocKiem()){done();STORY.say([[ITEMS.moc_kiem[0],ITEMS.moc_kiem[1]]]);}
    }).disabled=!canCraft();
  }
  d.weapons.forEach(id=>{
    const c=cost(id),name=ITEMS[id][0]+' +'+lvl(id);
    add('button',lvl(id)>=MAX?name+' (tối đa)':'Cường hóa '+name+' → +'+(lvl(id)+1)+' ('+c.mats+' Mộc Tinh, '+c.souls+' Tàn Hồn)',()=>{
      d.mats-=c.mats;d.souls-=c.souls;d.up[id]=lvl(id)+1;done();forge();
    }).disabled=!canUp(id);
    if(id!==d.weapon)add('button','Cầm '+name,()=>{d.weapon=id;GAME.save();forge();});
  });
  add('button','Đóng',close);
}
return{icon,forge,ready};
})();

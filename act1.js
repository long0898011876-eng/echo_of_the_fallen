'use strict';
(()=>{
const G=GAME,P=G.P,Y=220;
const tile=(f,x,s,label,y=Y)=>G.sprite('tiles_act1',f,x,y,s,false,label);
const F={hearth:[69,50,766,409],forge:[905,81,535,343],gate:[2174,80,449,357],tree:[40,1061,332,419],tree2:[405,1079,310,400],statue:[1070,1047,473,224],lamp:[1592,1131,227,354]};
const gate=(x,text)=>{tile(F.gate,x,.2,'Cổng đá');const c=G.ctx;c.fillStyle='#d9d0bd';c.font='9px serif';c.textAlign='center';c.fillText(text,x,Y-76);};

/* ---------- QUÁI ---------- */
function foe(x,o){
  return Object.assign({x,y:Y,cd:1,wind:0,
    update(e,dt){
      if(e.flash>0&&!e.tough){e.wind=0;return;}
      const d=P.x-e.x;e.vx=0;e.cd-=dt;
      if(e.lunge>0){e.lunge-=dt;e.vx=e.face*190;e.dmg=e.lunge>0?(e.ldmg||12):0;return;}
      if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.act(e);e.cd=1.6;}return;}
      if(Math.abs(d)>170)return;
      e.face=d<0?-1:1;
      if(e.cd<=0&&Math.abs(d)<e.range)e.wind=.6;else if(Math.abs(d)>28)e.vx=e.face*e.spd;
    },
    draw(e,c){
      const i=e.wind>0||e.lunge>0?e.frames.length-1:(G.time*4|0)%Math.max(1,e.frames.length-1);
      c.globalAlpha=e.flash>0?.5:1;G.sprite('enemies_act1',e.frames[i],e.x,e.y,e.scale,e.face<0,e.name);c.globalAlpha=1;
      if(e.wind>0){c.fillStyle='#ff5a4f';c.font='bold 14px sans-serif';c.fillText('!',e.x,e.y-e.h-10);}
    }},o,{dmg:0});
}
const knight=x=>foe(x,{name:'Tượng Gỗ Sống',hp:45,h:44,spd:35,range:42,scale:.085,
  frames:[[71,225,326,604],[431,251,335,565],[829,269,522,555]],
  act:e=>{G.shoot({x:e.x+e.face*24,y:e.y,w:34,h:36,dmg:12,life:.12,hide:true});G.fx(2,e.x+e.face*26,e.y-22,44,{flip:e.face<0,dur:.2});}});
const beast=x=>foe(x,{name:'Mộc Thú Biến Dị',hp:36,w:34,h:28,spd:55,range:100,scale:.1,
  frames:[[47,1084,450,325],[498,1082,522,315],[1041,1078,463,319]],act:e=>{e.lunge=.4;}});
const shroom=x=>foe(x,{name:'Nấm Độc',hp:30,w:26,h:30,spd:0,range:160,scale:.11,
  frames:[[89,1701,406,275],[558,1673,407,303]],
  act:e=>G.shoot({x:e.x,y:e.y-6,w:18,h:18,vx:e.face*75,dmg:8,slow:1,life:2,fx:1,small:true,end:s=>G.fx(3,s.x,s.y-s.h/2,18,{seq:[4],dur:.18})})});

G.mk={knight,beast,shroom};

/* ---------- TINH ANH ---------- */
function elite(x){
  const e=foe(x,{name:'Cổ Thụ Hộ Vệ',poiseMax:65,elite:true,boss:true,tough:true,hp:240,w:34,h:72,spd:38,range:75,scale:.14,ldmg:18,n:0,
    frames:[[71,225,326,604],[431,251,335,565],[829,269,522,555]],
    act:e=>{const m=e.n++%3;
      if(m===2){e.lunge=.4;return;}
      if(m===0){G.shoot({x:e.x+e.face*40,y:e.y,w:60,h:50,dmg:20,life:.15,hide:true});G.fx(2,e.x+e.face*45,e.y-30,124,{flip:e.face<0,dur:.35});}
      else{G.shoot({x:e.x,y:e.y,w:130,h:16,dmg:18,life:.2,delay:.1,hide:true});G.fx(5,e.x,Y,160,{ay:.68,dur:.55});G.quake(4);}
    },
    onDeath(e){
      const d=G.data;d.flags.elite1=true;d.flags.go_hoa_thach=true;d.souls+=8;G.save();
      G.drop(e.x,e.y-40,()=>STORY.say([['Mảnh Gỗ Hóa Thạch',ITEMS.go_hoa_thach[1]],['','Đường vào Táng Sinh Huyệt đã mở.']]));
    }});
  return e;
}

/* ---------- BOSS ---------- */
function mocMau(){
  const zone=(x,w,o)=>G.shoot(Object.assign({x,y:Y,w,h:46,life:.2},o));
  return{boss:true,name:'Mộc Mẫu Bất Sinh',poiseMax:110,gravity:false,x:760,y:Y,w:80,h:110,hp:600,dmg:0,wait:1.5,move:null,n:0,
    update(e,dt){
      const p2=e.hp<e.max/2;
      if(e.move){e.wind-=dt;if(e.wind>0)return;
        const hit=(x,w,o)=>zone(x,w,Object.assign({hide:true},o));
        const root=(x,w,dmg)=>{hit(x,w,{dmg,delay:.12});G.fx(0,x,Y+1,66,{ay:.78,dur:.55});};
        if(e.move==='re')root(e.tx,32,16);
        if(e.move==='ru')zone(e.x-50,26,{h:24,vx:-140,life:3,dmg:6,slow:2.5,fx:1,end:s=>G.fx(1,s.x,s.y-s.h/2,80,{seq:[2,3,4],dur:.5})});
        if(e.move==='da')hit(e.tx,60,{dmg:10,stun:.9,
          onHit(){this.struck=true;P.vx=0;G.fx(4,P.x,P.y+4,90,{follow:P,ay:.88,seq:[0,1,2,2,2,2,3,4],dur:1.2});},
          end(s){if(!s.struck)G.fx(4,s.x,Y+4,90,{ay:.88,dur:.7});}});
        if(e.move==='gai')[-70,0,70].forEach(k=>root(e.tx+k,28,14));
        if(e.move==='song'){hit(e.tx,170,{h:16,dmg:14,delay:.1});G.fx(5,e.tx,Y,200,{ay:.68,dur:.6});G.quake(5);}
        if(e.move==='bay'){hit(e.tx,60,{dmg:14,slow:1.5,delay:.12});G.fx(6,e.tx,Y+2,96,{ay:.8,seq:[2,3,4],dur:.55});}
        e.move=null;e.wait=p2?.8:1.3;return;}
      e.wait-=dt;if(e.wait>0)return;
      const list=p2?['re','ru','da','gai','song','bay']:['re','ru','da','song'];
      e.move=list[e.n++%list.length];e.tx=P.x;e.wind=p2?.55:.8;
    },
    draw(e,c){
      c.globalAlpha=e.flash>0?.6:1;G.sprite('boss_1',[47,123,1949,1870],e.x,Y+4,.085,false,'Mộc Mẫu Bất Sinh');c.globalAlpha=1;
      if(e.move){
        const k=Math.max(0,Math.min(1,1-e.wind/.5)),f=k<.4?0:k<.8?1:2;
        const rune=(x,w)=>G.vfx(7,f,x,Y-1,w,false,.65);
        c.globalAlpha=.2+.8*k;
        if(e.wind<=.5){
          if(e.move==='re')rune(e.tx,48);if(e.move==='da')rune(e.tx,76);
          if(e.move==='gai')[-70,0,70].forEach(d=>rune(e.tx+d,44));
          if(e.move==='song')rune(e.tx,180);
        }
        c.globalAlpha=1;
        if(e.move==='bay')G.vfx(6,k<.5?0:1,e.tx,Y+2,96,false,.8);
        c.fillStyle='#fff';c.font='9px serif';c.textAlign='center';
        c.fillText({re:'Rễ đâm',ru:'Lời ru',da:'Hóa đá',gai:'Rừng gai',song:'Chấn địa',bay:'Bẫy mầm độc'}[e.move],e.x,Y-168);
      }
    },
    onDeath(e){
      const d=G.data;d.flags.boss1=true;d.seals.act1=true;d.bossSouls.moc_mau=true;G.bounds=null;G.save();
      G.drop(e.x,Y-60,()=>STORY.banner('HỒI I HOÀN TẤT — HÓA MỘC LÂM ĐÃ TỊNH HÓA',()=>STORY.say([['Tàn Hồn Mộc Mẫu',ITEMS.hon_moc[1]],['','Thánh Ấn hút lấy tàn hồn. Về Tịch Hỏa Đàn để rèn.']])));
    }};
}

/* ---------- BẢN ĐỒ ---------- */
G.addRoom('hub',{name:'Tịch Hỏa Đàn',bg:'bg_act1_hub',fog:'220,150,80',w:720,start:120,onEnter:()=>STORY.intro(),
  draw(){tile(F.hearth,180,.17,'Lửa',Y+6);tile(F.forge,400,.17,'Lò rèn');
      if(UI.ready()){const c=G.ctx;c.fillStyle='#ff9a2e';c.globalAlpha=.6+.4*Math.sin(G.time*6);c.beginPath();c.arc(400,152,4,0,7);c.fill();c.globalAlpha=1;}
    G.sprite('npc_oldman',GAME.locked?[80,1028,328,402]:[83,66,376,428],280,Y,.12,false,'Lão Thủ Đăng');
    gate(610,'Hóa Mộc Lâm');gate(690,G.data.weapons.includes('moc_kiem')?'Hồi II':'Phong kín');},
  interact:[
    {x:180,use(){const d=G.data,up=d.crystals;d.killed={};d.potionMax+=up;d.crystals=0;d.potions=Math.max(d.potions,d.potionMax);G.rest();
      G.popup(P.x,P.y-50,up?'Bình tối đa '+d.potionMax:'Đã nghỉ, đã lưu','#ffd27a');}},
    {x:280,use:()=>STORY.oldMan()},
    {x:400,icon:'forge',use:()=>UI.forge()},
    {x:610,use:()=>{G.data.killed={};G.go('lam1');}},
    {x:690,use:()=>STORY.say([['',G.data.weapons.includes('moc_kiem')?'Cổng đã mở. Hồi II chưa được dựng.':'Cổng còn phong kín.']])}
  ]});
// Quái thường: id cố định = phòng_số thứ tự; đã chết thì không spawn
function forest(id,def,list){
  G.addRoom(id,Object.assign({start:70,checkpoint:70,bg:'bg_act1_forest',
    onEnter(){
      list.forEach(([make,x],i)=>{const k=id+'_'+i;
        if(!G.data.killed[k]){const m=make(x),die=m.onDeath;G.spawn(Object.assign(m,{id:k,onDeath(e){G.data.killed[k]=true;die&&die(e);G.save();}}));}});
      def.extra&&def.extra();
    }},def));
}
const gateOpen=()=>G.data.flags.elite1||G.data.flags.boss1;

forest('lam1',{name:'Cửa Rừng',w:960,platforms:[{x:420,y:178,w:80}],
  draw(){gate(40,'Về Hub');G.sprite('npc_vomuc',G.locked?[56,1268,244,359]:[66,42,222,356],600,Y,.14,false,'Vô Mục');gate(920,'Sâu trong rừng');},
  interact:[{x:40,use:()=>G.go('hub',610)},{x:600,use:()=>STORY.voMuc()},{x:920,use:()=>G.go('lam2')}]},
  [[knight,360],[beast,720]]);

forest('lam2',{name:'Sâu Trong Rừng',w:1400,
  platforms:[{x:700,y:172,w:80},{x:800,y:128,w:70},{x:890,y:88,w:120}],
  draw(){tile(F.statue,978,.12,'Tượng gỗ',88);
    if(G.data.quests.vomuc===1)G.sprite('items_act1',[1062,333,415,463],930,88,.05,false,'Rìu gỗ');
    gate(40,'Cửa rừng');gate(1360,'Bãi cổ thụ');},
  interact:[
    {x:40,use:()=>G.go('lam1',920)},
    {x:930,show:()=>G.data.quests.vomuc===1&&P.y<=90,use(){G.data.quests.vomuc=2;G.save();STORY.say([['Rìu Gỗ Khắc Tên',ITEMS.riu[1]],['','Bên cạnh là một bức tượng gỗ nhỏ, hình một bé gái.']]);}},
    {x:1360,use:()=>G.go('lam3')}]},
  [[knight,360],[shroom,620],[beast,880],[knight,1120]]);

forest('lam3',{name:'Bãi Cổ Thụ',w:1100,platforms:[{x:420,y:176,w:80}],
  extra(){if(!G.data.flags.elite1)G.spawn(elite(820));},
  draw(){gate(40,'Rừng sâu');if(!G.data.flags.got_crystal)
    if(!G.data.flags.got_crystal){const c=G.ctx;c.fillStyle='#ff7ab0';c.beginPath();c.moveTo(460,158);c.lineTo(467,167);c.lineTo(460,176);c.lineTo(453,167);c.fill();}gate(1040,gateOpen()?'Táng Sinh Huyệt':'Phong kín');},
  interact:[{x:40,use:()=>G.go('lam2',1360)},
    {x:460,show:()=>!G.data.flags.got_crystal&&P.y<=178,use(){G.data.flags.got_crystal=true;G.data.crystals++;G.save();STORY.say([['Tinh Thạch Sinh Mệnh',ITEMS.tinh_thach[1]]]);}},{x:1040,show:gateOpen,use:()=>G.go('huyet')}]},
  [[shroom,340],[beast,540]]);
const room={name:'Táng Sinh Huyệt',bg:'bg_act1_boss',fog:'150,110,190',w:920,start:60,checkpoint:60,sky:'#17131a',
  onEnter(){this.fight=false;},
  update(){
    if(!this.fight&&!G.data.flags.boss1&&P.x>470&&P.dead<=0){this.fight=true;G.bounds=[440,920];G.spawn(mocMau());}
  },
  draw(c){
    tile(F.statue,200,.15,'Tượng gỗ');
    tile(F.lamp,370,.18,'Đèn');if(G.data.flags.boss1)gate(870,'Cổng Đá Cổ');gate(40,'Bãi cổ thụ');
    if(this.fight&&!G.data.flags.boss1){for(let k=0;k<6;k++)tile([1524,894,113,111],430,.22,'Gai',Y-k*19);}
  },
  interact:[
    {x:40,use:()=>G.go('lam3',1040)},
    {x:870,show:()=>G.data.flags.boss1,use(){G.data.flags.act1_cleared=true;G.save();STORY.say([['','Hướng về Thiết Huyết Phế Thành — Hồi II sẽ sớm mở ra.']]);}},
    {x:370,use(){room.checkpoint=370;G.rest();STORY.choose('Đèn đã thắp. Đã lưu.',[['Về Tịch Hỏa Đàn',()=>G.go('hub',180)]]);}}
  ]};
G.addRoom('huyet',room);
})();

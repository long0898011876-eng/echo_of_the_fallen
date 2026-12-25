'use strict';
(()=>{
const G=GAME,P=G.P,C=G.ctx,$=id=>document.getElementById(id);
let on=false,ride=false,flyY=150,dive=0,breath=0,dom=0,fx=[],prev=new Map(),tick=0;
const IM={},S={};
const floor=()=>G.room.floor??220,foes=()=>G.enemies.filter(e=>e.hp>0&&!e.invul);
const hit=(e,d)=>G.damage(e,d,false,{pierce:true,quiet:true});
const hold=(e,t)=>{e.stag=Math.max(e.stag||0,t);e.move=null;e.wind=e.lunge=e.dmg=0;e.vx=0;};
const boss=e=>e.boss||e.elite;
/* khung cắt theo ảnh chuẩn rộng 2576; key=true: xóa nền đen thân rồng */
function cut(n,r,key,soft){const id=n+r;if(S[id])return S[id];const i=IM[n];if(!i||!i.naturalWidth)return;
 const k=i.naturalWidth/2576,c=document.createElement('canvas');c.width=r[2]*k|0;c.height=r[3]*k|0;const x=c.getContext('2d'),w=c.width,h=c.height;x.drawImage(i,r[0]*k,r[1]*k,w,h,0,0,w,h);
 if(key)try{const m=x.getImageData(0,0,w,h),d=m.data,q=[],seen=new Uint8Array(w*h);for(let a=0;a<w;a++)q.push(a,a+w*(h-1));for(let a=0;a<h;a++)q.push(a*w,a*w+w-1);
  while(q.length){const p=q.pop();if(p<0||p>=w*h||seen[p])continue;seen[p]=1;const o=p*4;if(d[o]+d[o+1]+d[o+2]>45)continue;d[o+3]=0;q.push(p-w,p+w);if(p%w)q.push(p-1);if(p%w<w-1)q.push(p+1);}x.putImageData(m,0,0);}catch(e){}
 if(!key)try{const m=x.getImageData(0,0,w,h),d=m.data;for(let p=0;p<d.length;p+=4){const M=Math.max(d[p],d[p+1],d[p+2]),al=Math.min(255,Math.max(0,M-24)*1.7);if(al)for(let j=0;j<3;j++)d[p+j]=d[p+j]*255/M;d[p+3]=al;}x.putImageData(m,0,0);}catch(e){}
 if(soft){x.globalCompositeOperation='destination-in';x.translate(w/2,h/2);x.scale(w/2,h/2);const g=x.createRadialGradient(0,0,.6,0,0,1);g.addColorStop(0,'#000');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(-1,-1,2,2);}
 return S[id]=c;}
function img(c,x,y,w,o={}){if(!c)return;const h=o.h||w*c.height/c.width;C.save();C.translate(x,y);if(o.rot)C.rotate(o.rot);if(o.flip)C.scale(-1,1);const al=Math.max(0,Math.min(1,o.a??1)),dx=-w*(o.ax??.5),dy=-h*(o.ay??.5);C.globalAlpha=al;C.drawImage(c,dx,dy,w,h);if(!o.solid){C.globalCompositeOperation='screen';C.globalAlpha=al*.3;C.drawImage(c,dx,dy,w,h);}C.restore();}
const X=[[37,405],[456,403],[875,405],[1296,403],[1715,403],[2134,404]];
const row=(y,h)=>X.map(([x,w])=>[x,y,w,h]);
const VF={hole:row(113,208),step:row(373,222),dom:row(648,223),press:row(923,222),gate:row(1198,223)};
const DR={breath:row(141,202),dive:row(411,220),aura:row(699,217),fly:[[37,440],[465,860],[885,1250],[1310,1670],[1745,2110],[2170,2540]].map(([a,b])=>[a,985,b-a,215]),fast:[[80,430],[520,850],[885,1265],[1305,1690],[1730,2100],[2160,2530]].map(([a,b])=>[a,1265,b-a,145])};
const v=(n,i,soft)=>cut('admin_vfx_animation',VF[n][i],false,soft??true),dr=(n,i)=>cut('mount_dragon_skills',DR[n][i],n==='fly'||n==='fast',n!=='fly'&&n!=='fast');
/* kỹ năng: tên, ô icon, hồi chiêu, thời lượng */
const A=[['Lỗ Đen Hư Vô',0,8,3],['Bước Nhảy Thời Không',1,6,2],['Kết Giới Thần Vực',2,15,8],['Thiên Uy Trấn Áp',3,8,1.5],['Thiên Phạt Giáng Lâm',4,20,4.5],['Vương Giả Uy Áp',5],['Tinh Hà Long Tức',6,8],['Thiên Long Giáng Thế',7,6]];
const cd=Array(8).fill(0),eq=[1,1,1,1,1,1];
function icon(b,n){const s=330,x=[408,966,1524][n%3],y=[437,1009,1580][n/3|0];Object.assign(b.style,{backgroundImage:"url('assets/ui_admin_icons.png')",backgroundSize:193200/s+'%',backgroundPosition:(x-s/2)*100/(1932-s)+'% '+(y-s/2)*100/(1932-s)+'%'});}
const btn=[];
function make(n,css,fn){const b=document.createElement('button');b.style.cssText='position:fixed;z-index:3;width:46px;height:46px;border:1px solid #caa45a;border-radius:8px;display:none;color:#fff;font:bold 14px serif;text-shadow:0 0 3px #000;'+css;icon(b,n);b.addEventListener('pointerdown',e=>{e.preventDefault();if(!G.locked)fn();});document.body.appendChild(b);return b;}
let y0=0,vx=0,lx=0,room=null,ang=.44,tgt=null,face=1;
function cast(i){if(cd[i]>0||P.dead>0||(i>5&&(!ride||dive||breath>0)))return;cd[i]=A[i][2];const f={i,t:0,d:A[i][3],x:P.x+P.face*110,n:0};
 if(i===1){f.list=foes().sort((a,b)=>Math.abs(a.x-P.x)-Math.abs(b.x-P.x)).slice(0,6);if(!f.list.length)f.list=[{x:P.x+P.face*90,y:floor(),h:36,hp:0,no:1}];f.d=1.95+f.list.length*.6;f.list.forEach(e=>hold(e,f.d));}
 if(i===2)dom=8;
 if(i===4)f.sw=[];
 if(i===6){breath=4.6;ang=P.face>0?.44:Math.PI-.44;tgt=null;return;}
 if(i===7){dive=1.1;y0=flyY;return;}
 fx.push(f);}
function toggle(){if(!on)return;ride=!ride;G.riding=ride;flyY=Math.min(P.y,floor()-60);lx=P.x;vx=dive=breath=0;}
function unlock(){if(on)return;on=true;
 for(const n of['mount_dragon_skills','admin_vfx_animation','ui_admin_icons']){const i=new Image();i.onerror=()=>window.showErr&&showErr('Thiếu ảnh: '+n);i.src='assets/'+n+'.png';IM[n]=i;}
 for(let i=0;i<5;i++)btn[i]=make(i,'top:62px;right:'+(8+(4-i)*50)+'px',()=>cast(i));
 btn[8]=make(8,'left:176px;bottom:14px;border-radius:50%',toggle);
 btn[6]=make(6,'left:176px;bottom:66px',()=>cast(6));btn[7]=make(7,'left:228px;bottom:14px',()=>cast(7));}
window.ADMIN2={unlock,ride:toggle};
/* mục trong Bàn Rune: chạm để bật/tắt chiêu */
new MutationObserver(()=>{const l=document.querySelector('.rbList');if(!on||!l||l.querySelector('.adm'))return;
 const g=document.createElement('div');g.className='adm';g.innerHTML='<div class="rbGroup">Quyền Năng Admin</div><div class="rbGrid"></div>';l.appendChild(g);
 A.slice(0,6).forEach((a,i)=>{const b=document.createElement('button');b.className='rbCard';b.style.opacity=eq[i]?1:.4;b.innerHTML='<div class="rbPic"></div><div class="rbName">'+a[0]+'</div>';icon(b.firstChild,i);b.onclick=()=>{eq[i]^=1;b.style.opacity=eq[i]?1:.4;};g.lastChild.appendChild(b);});
}).observe(document.body,{childList:true,subtree:true});
const h0=G.h.hurt;G.h.hurt=(d,x,o)=>{if(on&&(ride||dom>0))return null;const r=h0(d,x,o);return r!=null&&on&&(eq[5]||ride)?r*(G.enemies.some(e=>(e.boss||e.elite)&&e.hp>0)?.75:.5):r;};
const awe=e=>{e.awe=Math.max(e.awe||0,.2);};
const u0=G.h.update;G.h.update=dt=>{u0&&u0(dt);if(!on)return;
 G.dim=dom>0||fx.some(q=>q.i===0||q.i===3||q.i===4)?.4:0;cd.forEach((q,i)=>cd[i]=G.noCd?0:Math.max(0,q-dt));dom-=dt;breath-=dt;tick-=dt;const pulse=tick<=0;if(pulse)tick=.35;const F=floor(),T=G.time;
 if(room!==G.room){room=G.room;fx=[];lx=P.x;vx=dive=0;flyY=F-60;}
 if(ride){if(P.dead>0){toggle();return;}
  const ax=G.axisX||G.axis||0,m=Math.abs(ax)<.12?0:Math.max(-1,Math.min(1,ax));
  vx+=(m*204-vx)*Math.min(1,dt*5);if(dive)vx=0;lx=Math.max(20,Math.min(G.room.w-20,lx+vx*dt));P.x=lx;if(Math.abs(vx)>8)face=vx>0?1:-1,P.face=face;
  if(dive){dive-=dt;const p=Math.max(0,Math.min(1,(.6-dive)/.6));flyY=y0+(F-y0)*p*p;if(dive<=0){flyY=F;dive=0;G.quake(16);fx.push({i:8,t:0,d:1.4,x:P.x});foes().forEach(e=>{if(Math.abs(e.x-P.x)<190){hit(e,150);hold(e,1);e.vy=-300;}});}}
  else flyY=Math.max(70,Math.min(F-12,flyY+(G.axisY||0)*150*dt));
  P.y=flyY;P.vy=0;P.ground=false;G.bob=Math.sin(T*(Math.abs(ax)>.8?9:5)*Math.PI/3)*3;}
 if(dom>0){P.st=P.en=100;P.stun=0;P.atk=Math.max(0,P.atk-dt);}
 for(const e of foes()){const d=Math.abs(e.x-P.x);
  if((eq[5]||ride)&&d<110){awe(e);if(!boss(e)&&d<90&&!(e.dazeAt>T)){e.dazeAt=T+3;hold(e,.4);}}
  if(dom>0&&pulse&&d<100)hit(e,25);
  if(ride&&!boss(e)&&d<70&&!(e.zap>T)){e.zap=T+3;e.awe=3;fx.push({i:9,t:0,d:.6,x:e.x,y:e.y,});}}
 if(breath>0){const mx=P.x+P.face*49,my=P.y-9,dist=e=>Math.hypot(e.x-mx,e.y-e.h/2-my),ok=e=>e&&e.hp>0&&G.enemies.includes(e)&&!e.invul&&(e.x-mx)*P.face>0&&dist(e)<330;
  if(!ok(tgt))tgt=foes().filter(ok).sort((a,b)=>dist(a)-dist(b))[0]||null;
  const want=tgt?Math.atan2(tgt.y-tgt.h/2-my,tgt.x-mx):P.face>0?.44:Math.PI-.44;
  ang+=Math.atan2(Math.sin(want-ang),Math.cos(want-ang))*Math.min(1,dt*9);
  if(pulse&&breath<3.7&&breath>.3)foes().forEach(e=>{const dx=e.x-mx,dy=e.y-e.h/2-my,l=dx*Math.cos(ang)+dy*Math.sin(ang);if(l>0&&l<330&&Math.abs(dy*Math.cos(ang)-dx*Math.sin(ang))<24+e.w/2)hit(e,boss(e)?90:60);});}
 for(const f of fx){f.t+=dt;const k=f.t/f.d;
  if(f.i===0){if(k<.8)foes().forEach(e=>{e.x+=(f.x-e.x)*Math.min(1,dt*(boss(e)?.6:4));if(!boss(e))e.y+=(F-70-e.y)*Math.min(1,dt*3);hold(e,.2);});if(k>.6)G.quake(5);if(k>.8&&!f.n){f.n=1;G.quake(18);foes().forEach(e=>{if(Math.abs(e.x-f.x)<180)hit(e,250);});}}
  if(f.i===1){while(f.n<f.list.length&&f.t>.45+f.n*.6){const e=f.list[f.n++];if(e.no)continue;const s=e.x>P.x?1:-1,to=Math.max(20,Math.min(G.room.w-20,e.x+s*34));for(let j=0;j<5;j++)G.ghost(P.x+(to-P.x)*j/5,P.y,s<0,1+j%2);P.x=lx=to;P.face=-s;P.inv=Math.max(P.inv,.9);G.quake(3);}
   if(f.t>.45+f.list.length*.6&&!f.hit){f.hit=1;f.list.forEach(e=>e.hp>0&&hit(e,150));G.quake(12);}}
  if(f.i===3&&k>.35){foes().forEach(e=>{e.y=F;e.vy=0;});if(!f.n){f.n=1;G.quake(16);foes().forEach(e=>{hit(e,80);hold(e,4);});}}
  if(f.i===4){if(f.n<18&&f.t>1.4+f.n*.09){const c=Math.max(0,Math.min(G.room.w-G.W,P.x-G.W/2));f.sw.push({x:c+20+(f.n*137)%(G.W-40),y:20,t:0});f.n++;}
   for(const s of f.sw){if(s.y<F){s.y=Math.min(F,s.y+520*dt);if(s.y===F){G.quake(6);foes().forEach(e=>{if(Math.abs(e.x-s.x)<50)hit(e,60);});}}else s.t+=dt;}
   if(k>=1)foes().forEach(e=>hit(e,99999));}}
 fx=fx.filter(f=>f.t<f.d);};
const d0=G.h.draw;G.h.draw=c=>{d0&&d0(c);if(!on)return;const T=G.time,F=floor(),W=G.W,cx=Math.max(0,Math.min(G.room.w-W,P.x-W/2)),mid=cx+W/2;
 const flash=a=>{c.fillStyle='rgba(255,255,255,'+Math.max(0,Math.min(.9,a))+')';c.fillRect(cx,0,W,G.H);};
 if(dom>0){c.save();c.translate(P.x,F);c.scale(1,.3);c.rotate(T*.8);const g=v('dom',0);if(g)c.drawImage(g,g.width*.09,g.height*.45,g.width*.82,g.height*.55,-65,-65,130,130);c.restore();
  const el=8-dom,w=el>1&&v('dom',2+((T*3|0)%2),false),flap=Math.sin(T*5)*.22;if(w){const k=w.width/405;for(const[sx,sw,s]of[[35,172,-1],[207,163,1]]){c.save();c.translate(P.x+s*4,P.y-30);c.rotate(s*flap);c.drawImage(w,sx*k,12*k,sw*k,118*k,s<0?-62:0,-40,62,44);c.restore();}}
  if(el>.3&&el<1)img(v('dom',1),P.x,F+8,140,{ay:.95});if(el>1&&el<2)img(v('dom',4),P.x,F+8,130,{ay:.95});if(dom<.7)img(v('dom',5),P.x,F+8,220,{ay:.8,a:dom*2});c.fillStyle='#ffe9a0';for(let n=0;n<10;n++){const p=(T*.7+n/10)%1;c.fillRect(P.x+Math.sin(n*7)*45,F-p*80,2,2);}}
 for(const f of fx){const k=f.t/f.d;
  if(f.i===0){const y=F-85;if(k<.16)img(v('hole',0),f.x,y,100+k*900,{rot:T*6});else if(k<.62)img(v('hole',k<.34?1:2),f.x,y,240+k*220,{rot:T*2.5});
   else if(k<.8)img(v('hole',3),f.x+Math.sin(T*70)*7,y+Math.cos(T*83)*5,370+Math.sin(T*40)*40);else{img(v('hole',k<.9?4:5),f.x,y,420+(k-.8)*1500,{a:(1-k)*7});flash((.92-k)*8);}}
  if(f.i===1){const end=.45+f.list.length*.6;if(f.t<.45)img(v('step',0),P.x,P.y-25,130);
   else if(f.t<end)f.list.slice(0,f.n).forEach((e,j)=>{const q=f.t-.45-j*.6;if(q<.6)img(v('step',1+Math.min(2,q*5|0)),e.x,e.y-e.h/2,120,{flip:j%2>0});});
   else if(f.t<end+.7)f.list.forEach(e=>img(v('step',4),e.x,e.y-e.h/2,130));else img(v('step',5),mid,135,W*(.85+(f.t-end-.7)*.3),{a:(f.d-f.t)*4});}
  if(f.i===3){if(k<.2)img(v('press',0),mid,45,260,{rot:0,a:k*8});else if(k<.35){img(v('press',0),mid,45,260);img(v('press',1),mid,F,220,{ay:1});}
   else if(k<.7){img(v('press',k<.5?2:3),mid,F+8,300,{ay:1,h:F+8});const r=(k-.35)/.35;img(v('press',4),mid,F,80+r*W*1.8,{a:1-r*.6});}else img(v('press',5),mid,F,W*1.4,{a:(1-k)*3});}
  if(f.i===4){const o=Math.min(1,f.t/.8);img(v('gate',f.t<.4?0:1),mid,0,W*(.25+.85*o),{ay:.12,h:150*(.35+.65*o),a:(1-k)*5});
   if(f.t>.8&&f.t<1.4)img(v('gate',2),mid,0,W,{ay:.1,h:170});if(f.t>3&&f.t<4.1)img(v('gate',f.t<3.5?3:4),mid,F+12,W*.9,{ay:1,h:F});if(f.t>=4.1)img(v('gate',5),mid,135,W,{a:(f.d-f.t)*3});
   const s=cut('admin_vfx_animation',[950,1252,72,166],false,true);for(const q of f.sw){img(s,q.x,q.y+4,34,{ay:1});if(q.y>=F&&q.t<.35)img(v('press',2),q.x,F+6,90,{ay:1,a:1-q.t*2.8});}
   if(k>.82)flash((1-k)*6);}
  if(f.i===8){img(dr('dive',2+Math.min(3,k*4|0)),f.x,F+10,260,{ay:.92,a:(1-k)*8});if(k<.4)for(const s of[-1,1])img(dr('aura',2),f.x+s*60,F+5,100,{ay:.95});}
  if(f.i===9)img(dr('aura',k<.5?2:3),f.x,f.y+6,90,{ay:.95,a:(1-k)*2});}
 if(ride){const fast=Math.abs(G.axisX||0)>.8,by=P.y+G.bob,flip=P.face<0;
  img(dr('aura',[0,1,4,5][(T*2|0)%4]),P.x,P.y+14,200,{a:.75,ay:.6});
  if(dive>.6)img(dr('aura',1),P.x,P.y+10,190,{ay:.6});
  if(dive&&dive<=.6)img(dr('dive',dive>.3?0:1),P.x,by,190,{flip,ay:.6});
  else{const set=fast?'fast':'fly';img(dr(set,(T*(fast?9:5)|0)%6),P.x,by-8,130,{solid:1,flip,ax:.57,ay:.56});}
  c.fillStyle='#ffd86a';for(let j=0;j<8;j++){const p=(T+j/8)%1;c.fillRect(P.x-P.face*(40+p*40),by+Math.sin(j*5+T*3)*10,2,2);}
  if(breath>0){const mx=P.x+P.face*49,my=by-9,l=tgt?Math.hypot(tgt.x-mx,tgt.y-tgt.h/2-my)+20:Math.min(330,(F-my)/Math.max(.2,Math.sin(ang)));
   const el=4.6-breath;if(el<.9){const n=el/.3|0;img(cut('mount_dragon_skills',[X[n][0]+190,141,X[n][1]-190,202],false,true),mx,my,120,{ax:.15,rot:ang});}
   else img(dr('breath',breath<.35?5:3+((T*6|0)%2)),mx,my,l,{ax:0,rot:ang,h:70,a:breath*4});}}};
const o0=G.onFrame;G.onFrame=()=>{o0&&o0();if(!on)return;btn.forEach((b,i)=>{if(!b)return;const show=!document.body.classList.contains('ui')&&(i<5?eq[i]:i===8||ride);b.style.display=show?'block':'none';b.style.filter=cd[i]>0?'brightness(.4)':'';b.textContent=cd[i]>0?Math.ceil(cd[i]):'';});};
})();

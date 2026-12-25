'use strict';
const STORY=(()=>{
const box=document.getElementById('dialog');
let queue=[],done=null,opened=0,timer=0;
const locked=()=>Date.now()-opened<400;
function log(who,text){
  const l=GAME.data.log;
  if(!l.some(e=>e[0]===who&&e[1]===text)){l.push([who,text]);if(l.length>200)l.shift();GAME.save();}
}
function open(){clearInterval(timer);GAME.locked=true;box.style.display='block';box.textContent='';}
function close(){GAME.locked=false;box.style.display='none';GAME.onConfirm=box.onclick=null;}
function add(tag,text){const e=document.createElement(tag);e.textContent=text;box.appendChild(e);return e;}
function next(){
  const l=queue.shift();
  if(!l){const f=done;close();f&&f();return;}
  open();if(l[0])add('b',l[0]);
  const p=add('p','');add('small','Chạm để tiếp');log(l[0],l[1]);
  let n=0;timer=setInterval(()=>{p.textContent=l[1].slice(0,++n);if(n>=l[1].length){clearInterval(timer);timer=0;}},25);
  GAME.onConfirm=box.onclick=()=>{
    if(locked())return;
    if(timer){clearInterval(timer);timer=0;p.textContent=l[1];}else next();
  };
}
function say(lines,fn){queue=lines.slice();done=fn;opened=Date.now();next();}
function choose(title,opts){
  open();opened=Date.now();GAME.onConfirm=box.onclick=null;add('p',title);
  const grid=add('div','');grid.className='opts';
  opts.concat([['Đóng']]).forEach(([t,f])=>{
    const b=add('button',t);grid.appendChild(b);
    b.onclick=e=>{e.stopPropagation();if(locked())return;close();f&&f();};
  });
}
function banner(title,fn){
  const el=document.getElementById('banner'),t0=Date.now();
  GAME.locked=true;el.textContent=title;log('',title);const s=document.createElement('small');s.textContent='Chạm để tiếp';el.appendChild(s);el.style.display='flex';
  const end=()=>{if(Date.now()-t0<1000)return;el.style.display='none';el.onclick=GAME.onConfirm=null;GAME.locked=false;fn&&fn();};
  el.onclick=GAME.onConfirm=end;
}
const LAO='Lão Thủ Đăng',VM='Vô Mục',TA='Táng Thần Nhân';
function intro(){
  if(GAME.data.flags.intro)return;
  say([['','Đêm Nhật Thực Vô Tận. Chư Thần sợ bị lãng quên, đã bẻ gãy dòng thời gian.'],
       ['','Bạn tỉnh dậy giữa tro tàn. Trong tay là thanh cổ kiếm gãy. Trên ngực, một Thánh Ấn vỡ vụn. Ký ức: không còn.'],
       [LAO,'Tỉnh rồi à, con. Ngồi xuống đã, lửa này vẫn còn ấm.']],
      ()=>{GAME.data.flags.intro=true;GAME.save();});
}
function oldMan(){
  const d=GAME.data;
  const lines=d.weapons.includes('moc_kiem')?[[LAO,'Thanh kiếm hợp tay con đấy. Cứ như con từng cầm những thứ còn lớn hơn thế.']]
    :d.flags.boss1?[[LAO,'Con mang hơi ấm của bà ấy về. Đem tới lò kia mà rèn.'],[LAO,'Ấn trên ngực con đang no dần. Đừng sợ. Lão vẫn giữ đèn cho con.']]
    :[[LAO,'Hóa Mộc Lâm ở phía cổng đá. Mộc Mẫu Bất Sinh ru cả rừng ngủ, vì sợ rừng bị tàn phá.'],[LAO,'Cứ đi đi, lão đợi. Lão đã đợi con... lâu hơn con tưởng.']];
  say(lines,()=>{
    const hint=!d.flags.elite1&&!d.flags.boss1?'Thứ canh cổng Huyệt ở cuối rừng. Hạ nó trước đã.'
      :!d.flags.boss1?'Huyệt đã mở. Nhớ thắp đèn trước khi vào.'
      :!d.weapons.includes('moc_kiem')?'Lò đang đỏ. Đem hồn và gỗ tới đó.':'Cổng Đá Cổ ở cuối Huyệt đang chờ con.';
    const o=[['Hỏi đường',()=>say([[LAO,hint]])],['Hành trang',()=>say(inventory())]];
    choose(LAO,o);
  });
}
function voMuc(){
  const d=GAME.data,q=d.quests.vomuc||0;
  if(q===0)say([[VM,'Ai đó? Ta tự móc mắt để khỏi thấy ảo mộng của bà ta. Đổi lại, chẳng còn thấy đường.'],[VM,'Con gái ta, Tiểu Nha... Ta có chiếc rìu gỗ khắc tên nó, lạc đâu đó trong rừng sâu. Tìm giúp ta.']],
    ()=>{d.quests.vomuc=1;GAME.save();});
  else if(q===1)say([[VM,'Rìu gỗ khắc tên Tiểu Nha. Ở sâu trong rừng.']]);
  else if(q===2)say([[TA,'Chiếc rìu nằm dưới chân một bức tượng gỗ. Bức tượng mang hình một bé gái.'],[VM,'...Đưa ta. Đúng nó rồi.'],[VM,'Vậy là con bé đã ngủ. Ta móc mắt để khỏi mơ, mà nó thì không bao giờ tỉnh.']],
    ()=>{d.quests.vomuc=3;d.potions++;d.souls+=10;GAME.save();say([['','Nhận 1 Bình Linh Dịch và 10 Tàn Hồn.']]);});
  else say([[VM,'Tiểu Nha... cha ngồi đây với con.']]);
}
return{banner,say,choose,intro,oldMan,voMuc};
})();

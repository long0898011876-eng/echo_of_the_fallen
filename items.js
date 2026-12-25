'use strict';
const ITEMS={
 co_kiem:['Cổ Kiếm Gãy','Lưỡi gãy, chủ quên tên. Vết khắc còn đó, chờ người đọc lại.'],
 moc_kiem:['Thực Cốt Mộc Kiếm','Gỗ uống máu như rừng uống mưa. Phúc lành nào cũng đòi trả.'],
 riu:['Rìu Gỗ Khắc Tên','Trên cán là hai chữ Tiểu Nha, sờ mãi đến mòn.'],
 thanh_an:['Thánh Ấn Vỡ Vụn','Nó nuốt tàn hồn, và mỗi lần no lại bớt đi một phần người.'],
 hon_moc:['Tàn Hồn Mộc Mẫu','Ấm như lời ru. Đừng nghe quá lâu.'],
 binh:['Bình Linh Dịch','Vài giọt ấm giữa tro tàn. Hồi 35 máu.'],
 go_hoa_thach:['Mảnh Gỗ Hóa Thạch','Từng là vật sống, nay ngủ không mộng. Nguyên liệu rèn Thực Cốt Mộc Kiếm.'],
 tinh_thach:['Tinh Thạch Sinh Mệnh','Một nhịp đập bị giữ lại trong đá. Dâng ở Tịch Hỏa Đàn: thêm 1 Bình Máu tối đa.']
};
GAME.weapons.co_kiem={name:ITEMS.co_kiem[0],mult:1};
GAME.weapons.moc_kiem={name:ITEMS.moc_kiem[0],mult:1,lifesteal:.08,cap:3};
function forgeMocKiem(){
  const d=GAME.data;
  if(!d.bossSouls.moc_mau||d.weapons.includes('moc_kiem')||!d.flags.go_hoa_thach)return false;
  d.flags.go_hoa_thach=false;
  d.bossSouls.moc_mau=false;d.weapons.push('moc_kiem');d.weapon='moc_kiem';GAME.save();return true;
}
function inventory(){
  const d=GAME.data,ids=['thanh_an',...d.weapons];
  if(d.bossSouls.moc_mau)ids.push('hon_moc');
  if(d.quests.vomuc===2)ids.push('riu');
  if(d.flags.go_hoa_thach)ids.push('go_hoa_thach');
  if(d.crystals)ids.push('tinh_thach');
  if(d.potions)ids.push('binh');
  return ids.map(i=>[ITEMS[i][0]+(i===d.weapon?' (đang cầm)':''),ITEMS[i][1]]);
}

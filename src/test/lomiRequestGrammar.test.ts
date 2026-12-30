import {it,expect} from "vitest";
import {appRequestId} from "@/lib/lomiAppRequest";
import {kitchenTurn} from "@/lib/lomiKitchen";
import {recipeNames,recipeByName} from "@/lib/lomiCook";

const intents=[
 ["password","đổi","mật khẩu"],["forgot","lấy lại","mật khẩu"],
 ["avatar","chỉnh","tên hiển thị"],["username","thay","tên đăng nhập"],
 ["editmsg","sửa","tin đã gửi"],["deleteconvo2","gỡ","tin đã gửi"],
 ["chatsearch","tìm lại","tin nhắn cũ"],["msgmanage","ghim","đoạn chat"],
 ["group","tạo","nhóm trò chuyện"],["register","lập","tài khoản"],
 ["logout","đăng xuất khỏi","tài khoản"],["deleteacc","xóa","tài khoản"],
 ["theme","bật","chế độ tối"],["wall","đăng","bài lên trang cá nhân"],
];
it.each(intents)("action and object %s", (id,verb,obj)=>{
  for(const who of ["anh","chị","mình","tớ","em"]){
    for(const q of [
      `${who} muốn ${verb} ${obj} thì vào mục nào vậy?`,
      `Chỉ giúp ${who} cách ${verb} ${obj} nha`,
      `${obj} thì ${who} ${verb} kiểu gì ạ?`,
      `Lomi ơi, cho ${who} hỏi ${verb} ${obj} ở đâu nhỉ?`,
    ]) expect(appRequestId(q),q).toBe(id);
    for(const q of [`${who} không muốn ${verb} ${obj}`,`đừng ${verb} ${obj}`,`${verb} ${obj} trên zalo`,`${verb} ${obj} rồi thấy khó thở`])
      expect(appRequestId(q),q).toBeUndefined();
  }
});
it.each(recipeNames)("same detail in both orders: %s",name=>{
  const d=recipeByName(name)!;
  for(const q of [`Nấu ${name} mất khoảng mấy phút?`,`${name} thì làm tầm bao lâu nhỉ?`]){
    const a=kitchenTurn(q);
    expect(a?.content,q).toContain("**"+d.min+" phút**");
    expect(a?.quick,q).toContain("Xem cách làm");
  }
  for(const q of [`Em muốn làm ${name} cho ba người thì cần mua gì?`,`Cần mua gì để nấu ${name} cho 3 người?`]){
    const a=kitchenTurn(q);
    expect(a?.content,q).toContain("3 người");
    expect(a?.content,q).toContain(name);
  }
  for(const q of [`Không muốn nấu ${name}`,`Nấu ${name} cho bé dị ứng trứng`,`Nấu ${name} bán ở đâu?`,`Ăn ${name} xong tức ngực`])
    expect(kitchenTurn(q),q).toBeUndefined();
});

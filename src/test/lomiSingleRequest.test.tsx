import {it,expect} from "vitest";
import {chat} from "./lomiChatHarness";
import {recipeByName} from "@/lib/lomiCook";

const app: [string,string][]=[
 ["group","Lomi ơi, chỉ tui cách lập phòng chat nhóm với nha"],
 ["group","Nhóm chat thì tạo kiểu gì vậy bạn?"],
 ["group","Muốn lập nhóm trò chuyện thì vô đâu ta?"],
 ["password","Chỉ giùm mình chỗ thay pass đăng nhập với"],
 ["password","Mật khẩu đăng nhập muốn đổi thì làm sao nhỉ?"],
 ["forgot","Tự nhiên tui quên béng cái pass rồi, giờ sao ta?"],
 ["forgot","Mật khẩu thì em chẳng nhớ nữa, làm thế nào đây?"],
 ["username","Tên đăng nhập mình chỉnh lại được hông?"],
 ["avatar","Làm sao để thay hình đại diện vậy bạn?"],
 ["avatar","Cái ảnh hồ sơ đổi ở chỗ nào ta?"],
 ["editmsg","Tin nhắn gửi rồi mình sửa lại được hông?"],
 ["editmsg","Chỉ em cách chỉnh lại tin đã gửi với ạ"],
 ["chatsearch","Mình muốn lục lại tin nhắn cũ thì vào đâu?"],
 ["chatsearch","Tin nhắn hồi trước kiếm lại kiểu gì vậy?"],
 ["deleteconvo2","Muốn rút lại tin nhắn đã gửi thì làm sao?"],
 ["theme","Chỉ tui cách chuyển sang nền tối với"],
 ["theme","Ngôn ngữ của app thay ở đâu nhỉ?"],
 ["logout","Muốn thoát nick thì bấm vô đâu vậy?"],
 ["register","Nick mới lập sao vậy bạn?"],
 ["deleteacc","Chỉ mình cách xoá hẳn tài khoản với"],
];
it.each(app)("standalone %s — %s",async(id,q)=>{
  const [a]=await chat([q],{seed:7});
  expect(a.faqId).toBe(id);
},120000);
const food:[string,string,RegExp][]=[
 ["Bò kho","Cho tui hỏi món bò kho nấu cỡ bao lâu vậy?",/90 phút/],
 ["Phở bò","Nấu phở bò tầm mấy tiếng vậy bạn?",/150 phút/],
 ["Canh chua cá","Làm canh chua cá mất chừng bao nhiêu phút nhỉ?",/25 phút/],
 ["Bò kho","Bò kho cho 4 người cần mua những gì vậy?",/600 g thịt bò/],
 ["Bò kho","Đi chợ mua gì để nấu bò kho cho ba người?",/450 g thịt bò/],
 ["Cơm chiên trứng","Muốn làm cơm chiên trứng thì cần những nguyên liệu nào?",/cơm nguội/i],
 ["Bò kho","Nấu cho 5 người món bò kho thì cần chuẩn bị gì?",/750 g thịt bò/],
 ["Phở bò","Cho mình xin danh sách nguyên liệu để nấu phở bò nha",/xương bò/i],
 ["Bò kho","Bò kho làm kiểu gì vậy bạn?",/🍳/],
 ["Trứng xào cà chua","Hướng dẫn em làm trứng xào cà chua với ạ",/🍳/],
];
it.each(food)("standalone %s — %s",async(name,q,expected)=>{
  const [a]=await chat([q],{seed:7});
  expect(a.content).toContain(name);
  expect(a.content).toMatch(expected);
  if(expected.source==="🍳") expect(a.content).toContain(recipeByName(name)!.steps[0]);
},120000);

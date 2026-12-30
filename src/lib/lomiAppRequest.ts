import {requestCore,withoutObject} from "./viRequest";

// Each verb family is valid only for its own set of objects.
const edit=["đổi","thay","chỉnh","sửa","cập nhật","chỉnh sửa","thay đổi"];
const create=["lập","tạo","mở","đăng ký","tạo mới"];
const account=["tài khoản","nick","tài khoản ilomi"];
const password=["mật khẩu","pass","mật khẩu đăng nhập","pass đăng nhập","mật khẩu tài khoản"];
const message=["tin nhắn","tin đã gửi","tin nhắn đã gửi","tin nhắn gửi rồi","tin nhắn vừa gửi"];
const actions:[string,string[],string[]][]=[
  ["group",create,["nhóm chat","nhóm trò chuyện","phòng chat nhóm","nhóm nhắn tin","nhóm trên app"]],
  ["register",create,account.flatMap(n=>[n,n+" mới"])],
  ["password",edit,password],
  ["forgot",["quên","quên béng","không nhớ","chẳng nhớ","quên mất","lấy lại","khôi phục"],password],
  ["username",edit,["tên đăng nhập","username"]],
  ["avatar",edit,["hình đại diện","ảnh đại diện","avatar","hình hồ sơ","ảnh hồ sơ","tên hiển thị","tiểu sử"]],
  ["theme",["đổi","chuyển","thay","chuyển sang","bật","đổi sang"],["nền tối","chế độ tối","giao diện tối","giao diện sáng","ngôn ngữ","ngôn ngữ của app"]],
  ["logout",["thoát","thoát khỏi","đăng xuất","đăng xuất khỏi"],account],
  ["deleteacc",["xoá","xóa","xoá hẳn","xóa hẳn"],account],
  ["editmsg",["chỉnh","chỉnh sửa","sửa"],message],
  ["deleteconvo2",["rút lại","gỡ","thu hồi","xoá","xóa"],message],
  ["chatsearch",["tìm","tìm lại","lục lại","kiếm lại","tra lại","xem lại"],["tin nhắn cũ","tin nhắn hồi trước","tin nhắn trước đây","tin nhắn trong chat"]],
  ["msgmanage",["ghim","bỏ ghim","tắt thông báo"],["cuộc trò chuyện","đoạn chat","cuộc hội thoại"]],
  ["wall",["đăng","viết","đăng tải"],["bài lên trang cá nhân","bài trên trang cá nhân","bài lên tường"]],
];
const how=/ (?:thì )?(?:giờ )?(?:(?:vào|vô|ở|bấm vào|bấm vô|bấm|tìm ở) (?:đâu|(?:chỗ|mục|phần|nút|trang) nào)|thế nào|như thế nào|kiểu gì|làm sao|làm thế nào|sao|được (?:không|hông|chứ))$/u;
export function appRequestId(input:string){
  const text=requestCore(input).replace(how,"").replace(/ (?:rồi|nữa)$/u,"");
  if(!text) return;
  const ids=new Set<string>();
  for(const [id,verbs,objects] of actions){
    for(const object of objects){
      if(!text.includes(object)) continue;
      const rest=withoutObject(text,object);
      if(!rest) continue;
      const verb=requestCore(rest.replace(/^thì /u,"")).replace(/ cái$/u,"");
      if(verbs.includes(verb) || (verb.endsWith(" lại") && edit.includes(verb.slice(0,-4)) && verbs.includes(verb.slice(0,-4)))) ids.add(id);
    }
  }
  return ids.size===1 ? [...ids][0] : undefined;
}

import {requestCore,withoutObject} from "./viRequest";

// Each verb family is valid only for its own set of objects.
const edit=["đổi","thay","chỉnh","sửa","cập nhật","chỉnh sửa","thay đổi"];
const create=["lập","tạo","mở","đăng ký","tạo mới"];
const account=["tài khoản","nick","tài khoản ilomi"];
const password=["mật khẩu","pass","mật khẩu đăng nhập","pass đăng nhập","mật khẩu tài khoản"];
const message=["tin nhắn","tin đã gửi","tin nhắn đã gửi","tin nhắn gửi rồi","tin nhắn vừa gửi"];
const offers=["ưu đãi","mã ưu đãi","voucher","deal","mã giảm giá","mã khuyến mãi","khuyến mãi"];
const shops=["tiệm","quán","doanh nghiệp","cửa hàng","shop"];
const owned=(names:string[],links:string[])=>names.flatMap(name=>
  shops.flatMap(shop=>links.map(link=>[name,link,shop].filter(Boolean).join(" "))));
const notices=["thông báo","thông báo đẩy","thông báo của app","thông báo từ app","thông báo trên điện thoại"];
const fares=["giá xe","tiền xe","tiền chuyến xe","tiền cuốc xe","cước xe","cước phí","cước chuyến đi","giá cuốc xe","giá chuyến xe"];
const rides=["chuyến xe","cuốc xe","chuyến","cuốc"];
const view=["coi","xem","tìm","kiểm tra"];
const receive=["nhận","bấm nhận","lấy","nhận mã"];
const actions:[string|null,string[],string[],string?][]=[
  ["claim",receive,offers,"offerlocked"],
  ["offerlist",view,offers.flatMap(n=>[n,"danh sách "+n,"các "+n])],
  ["claimexp",["xem lại","coi lại","tìm lại","dùng được bao lâu","xài được bao lâu","còn dùng được bao lâu","còn xài được bao lâu","có hiệu lực bao lâu"],
    [...offers,...offers.flatMap(n=>[n+" đã nhận",n+" đã lấy"]),"mã đã nhận","mã đã lấy"]],
  ["bizoffer",["tạo","đăng","thêm","đăng lên"],[...offers,...owned(offers,["cho","của"])]],
  ["bizpin",["đặt",...edit],owned(["pin","mã pin"],["","cho","của"])],
  ["bizphotos",edit,owned(["ảnh bìa","hình bìa"],["","của"])],
  ["bizphotos",["thêm ảnh","thêm hình","đăng ảnh","đăng hình","tải ảnh","tải hình"],owned(["lên hồ sơ","vào hồ sơ","cho"],[""])],
  ["bizlocation",["ghim","đánh dấu","ghim lên bản đồ","đánh dấu trên bản đồ"],owned(["vị trí","địa điểm"],["","của"])],
  ["ridebook",["đặt","kêu","gọi"],["xe","xe máy","xe ô tô","cuốc xe","chuyến xe","xe giao hàng"]],
  ["ridecancel",["huỷ","hủy","huỷ bỏ","hủy bỏ"],rides.flatMap(r=>[r,r+" đã đặt",r+" vừa đặt"])],
  ["ridprice",["tính","ước tính"],fares],
  ["ridepay",["trả","thanh toán","trả bằng gì","thanh toán bằng gì","trả cho tài xế","thanh toán cho tài xế"],[...fares,"tiền chuyến đi"]],
  ["ridetrack",[...view,"theo dõi"],["tài xế","bác tài"].flatMap(n=>["vị trí "+n,"vị trí của "+n,n+" tới đâu rồi",n+" đến đâu rồi"])],
  ["ridedriver",["đăng ký","đăng kí","nộp hồ sơ","nộp hồ sơ để","gửi hồ sơ"],["làm tài xế","chạy xe","tài xế"]],
  ["notif",["bật","mở","tắt","kích hoạt","bật lại"],notices],
  [null,["thấy","nhận","hiện","hiện lên","hiển thị","hiện ra"],notices,"notifmissing"],
  ["call",view,["lịch sử cuộc gọi","nhật ký cuộc gọi","cuộc gọi nhỡ"]],
  ["call",["bật","tắt","đổi","chuyển"],["camera","mic","micro"].flatMap(n=>[n+" khi gọi",n+" khi gọi video",n+" trong cuộc gọi"])],
  ["msgfeatures",["gửi","ghi âm"],["tin nhắn thoại","tin thoại","tin nhắn giọng nói","tin nhắn âm thanh"]],
  ["msgfeatures",["gửi"],["hình trong chat","ảnh trong chat","hình qua chat","ảnh qua chat","ảnh trong tin nhắn"]],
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
// A navigation question can wrap either order of the action and object.
// Strip only the edges. Unconsumed content (another app, person, symptom,
// negation of intent, etc.) must not be treated as a command.
const location="(?:(?:vào|vô|ở|bấm vào|bấm vô|bấm|tìm ở) (?:đâu|(?:chỗ|mục|phần|nút|trang) nào)|chỗ nào)";
const front=new RegExp("^(?:"+location+"|để|tại sao|vì sao|sao|sao mà|app|ilomi)(?: để)? ","u");
const how=new RegExp(" (?:thì )?(?:mình |tôi |tui |em |anh |chị )?(?:giờ )?(?:"+location+"|thế nào|như thế nào|kiểu gì|kiểu nào|ra sao|làm sao|làm thế nào|là sao|sao|được (?:không|hông|chứ))$","u");
const failure=/^(?:(?:sao|vì sao|tại sao|lại|cứ|vẫn) )*(?:(?:không|chẳng|chả|hông) (?:thể )?(.+)|(.+?) (?:hoài |mãi )?(?:mà )?(?:không|chẳng|chả|hông) được)$/u;
function actionOf(rest:string){
  const core=requestCore(rest.replace(/^(?:thì |giờ |để |bên mình |trên app )+/u,""))
    .replace(/ (?:mấy cái|mấy|cái|nào hết|nào)$/u,"");
  const failed=/^(?:không|chẳng) nhớ$/u.test(core) ? null : failure.exec(core);
  if(!failed) return {verb:core,failed:false};
  const verb=(failed[1] ?? failed[2]).replace(/ được$/u,"");
  return {verb,failed:true};
}

// Index by the first token of each object. Candidate matching still requires
// the whole object and a complete action, regardless of their order.
type Rule={id:string|null; verbs:string[]; object:string; onFailure?:string};
const rulesByHead=new Map<string,Rule[]>();
for(const [id,verbs,objects,onFailure] of actions){
  for(const object of objects){
    const head=object.split(" ")[0];
    const rules=rulesByHead.get(head) ?? [];
    rules.push({id,verbs,object,onFailure});
    rulesByHead.set(head,rules);
  }
}

function moveContext(text:string){
  // Keep the context attached to the object so "gửi hình" outside chat
  // or "đổi camera" outside a call does not imply a particular feature.
  const context=/^(trong chat|qua chat|đang gọi video|khi gọi video|khi gọi|trong cuộc gọi) (.+)$/u.exec(text);
  if(!context) return text;
  return requestCore(context[2])+" "+context[1].replace(/^đang /u,"khi ");
}

export function appRequestId(input:string){
  const core=requestCore(input);
  if(!core) return;
  const text=moveContext(requestCore(core.replace(front,"").replace(how,"").replace(/ (?:rồi|nữa)$/u,"")));
  const ids=new Set<string>();
  for(const word of new Set(text.split(" "))){
    for(const {id,verbs,object,onFailure} of rulesByHead.get(word) ?? []){
      const rest=withoutObject(text,object);
      if(!rest) continue;
      const {verb,failed}=actionOf(rest);
      const repeated=verb.endsWith(" lại") && edit.includes(verb.slice(0,-4)) && verbs.includes(verb.slice(0,-4));
      if(!verbs.includes(verb) && !repeated) continue;
      const target=failed ? onFailure : id;
      if(target) ids.add(target);
    }
  }
  return ids.size===1 ? [...ids][0] : undefined;
}

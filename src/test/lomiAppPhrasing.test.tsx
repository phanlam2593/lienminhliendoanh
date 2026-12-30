import {speak,detectAddr} from "@/lib/lomiAddress";
import {it,expect} from "vitest";
import {chat} from "./lomiChatHarness";
import {faqById} from "@/lib/lomiFaq";

// Separate sessions: the preceding question must never supply missing context.
const examples:[string,string[]][]=[
  ["claim",["Chỉ tui cách lấy voucher với","Mã giảm giá thì mình nhận kiểu gì nhỉ?"]],
  ["offerlist",["Vô đâu coi mấy cái deal vậy bạn?","Danh sách ưu đãi xem ở chỗ nào?"]],
  ["offerlocked",["Sao em lấy mã giảm giá hoài không được vậy?","Ưu đãi mình bấm nhận mãi mà chẳng được"]],
  ["claimexp",["Voucher đã nhận thì coi lại ở đâu ta?","Mã đã lấy còn xài được bao lâu vậy?"]],
  ["bizoffer",["Muốn đăng deal cho quán thì vô đâu?","Khuyến mãi cho cửa hàng tạo kiểu gì?"]],
  ["bizpin",["Mã pin của quán mình thay ở mục nào?","Chỉ em cách đặt pin cho cửa hàng nha"]],
  ["bizphotos",["Làm sao để tải hình lên hồ sơ quán?","Ảnh bìa của tiệm đổi chỗ nào vậy?"]],
  ["bizlocation",["Chỉ giùm mình cách đánh dấu vị trí cửa hàng với","Vị trí quán ghim lên bản đồ kiểu gì?"]],
  ["ridebook",["Để đặt cuốc xe thì mình vô mục nào?","Muốn kêu xe trên app thì làm sao ta?"]],
  ["ridecancel",["Cuốc xe vừa đặt giờ muốn huỷ thì bấm đâu?","Chỉ giúp em cách hủy chuyến vừa đặt với"]],
  ["ridprice",["Tiền xe bên mình tính kiểu gì?","App tính cước chuyến đi ra sao vậy bạn?"]],
  ["ridepay",["Tiền cuốc xe trả bằng gì vậy?","Thanh toán tiền xe cho tài xế kiểu nào?"]],
  ["ridetrack",["Muốn coi vị trí bác tài thì vào đâu?","Tài xế tới đâu rồi xem ở mục nào ta?"]],
  ["ridedriver",["Chỉ em cách đăng kí chạy xe với","Để làm tài xế thì nộp hồ sơ ở đâu?"]],
  ["notif",["Thông báo đẩy mình mở ở chỗ nào?","Vào đâu để tắt thông báo của app?"]],
  ["notifmissing",["Sao tui chẳng thấy thông báo nào hết vậy?","Thông báo đẩy không hiện lên là sao?"]],
  ["call",["Lịch sử cuộc gọi mình coi chỗ nào?","Đang gọi video muốn đổi camera thì làm sao?"]],
  ["msgfeatures",["Chỉ anh cách gửi tin nhắn thoại với","Trong chat muốn gửi hình thì bấm đâu vậy?"]],
];
for(const [id,variants] of examples){
  it.each(variants)(id+" — %s",async q=>{
    const [m]=await chat([q],{seed:13});
    expect(m.faqId).toBe(id);
    const addr=detectAddr(q);
    expect(speak(m.content,addr)).toContain(speak(faqById(id)!.a.vi.slice(0,32),addr));
  },120000);
}

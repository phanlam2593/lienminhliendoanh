import {it,expect} from "vitest";
import {appRequestId} from "@/lib/lomiAppRequest";
import {faqById} from "@/lib/lomiFaq";

const tasks=[
  ["claim","nhận","ưu đãi"],["bizoffer","đăng","ưu đãi"],["offerlist","xem","ưu đãi"],
  ["claimexp","coi lại","voucher đã nhận"],["bizphotos","đổi","ảnh bìa của shop"],
  ["bizlocation","ghim","vị trí của tiệm"],["bizpin","đặt","mã pin của quán"],
  ["ridebook","đặt","cuốc xe"],["ridecancel","hủy","cuốc xe"],
  ["ridprice","tính","tiền xe"],["ridepay","thanh toán","tiền xe"],
  ["ridetrack","theo dõi","vị trí tài xế"],["ridedriver","đăng ký","chạy xe"],
  ["notif","tắt","thông báo đẩy"],["call","xem","nhật ký cuộc gọi"],["msgfeatures","gửi","tin thoại"]
];
it.each(tasks)("same intent across word order, subject and location — %s",(id,v,n)=>{
  expect(faqById(id)).toBeDefined();
  for(const who of ["mình","em","chị","anh","tui"]){
    for(const q of [
      `Để ${v} ${n} thì ${who} bấm mục nào?`,
      `${n} thì ${who} ${v} ra sao nhỉ?`,
      `Vô đâu để ${v} ${n} vậy?`,
      `Chỉ giùm ${who} cách ${v} ${n} nha`,
    ]) expect(appRequestId(q),q).toBe(id);
    for(const q of [`${who} không muốn ${v} ${n}`,`mẹ ${who} bảo đừng ${v} ${n}`,`${v} ${n} bên zalo`,`${v} ${n} xong bị đau ngực`])
      expect(appRequestId(q),q).toBeUndefined();
  }
});
it.each(["ưu đãi","voucher","mã giảm giá","deal"])("separates failed claim from intent for %s",n=>{
  expect(appRequestId("Nhận "+n+" được không?")).toBe("claim");
  expect(appRequestId("Sao không nhận được "+n+"?")).toBe("offerlocked");
  expect(appRequestId(n+" bấm nhận hoài không được")).toBe("offerlocked");
  expect(appRequestId("Không muốn nhận "+n)).toBeUndefined();
});
it.each(["thông báo","thông báo đẩy","thông báo của app"])("missing vs disabled %s",n=>{
  expect(appRequestId(n+" sao không hiện lên?")).toBe("notifmissing");
  expect(appRequestId("Chẳng nhận được "+n)).toBe("notifmissing");
  expect(appRequestId("Tắt "+n+" ở đâu?")).toBe("notif");
});
it.each(["Đừng nhận voucher","Tui không cần lấy mã ưu đãi","Sao mẹ em không nhận được ưu đãi bên ngân hàng?","Em bị mất tiền xe","Tôi muốn hủy chuyến đi chơi với bạn","Muốn đặt xe nhưng đau ngực khó thở","Đổi camera trên Zalo","Tài xế không chịu trả tiền xe","Không muốn nhận thông báo","Sao không muốn lấy voucher","Bật camera để chụp hình"])("does not invent an app task: %s",q=>{
  expect(appRequestId(q)).toBeUndefined();
});

import { dangerOf } from "@/lib/lomiDanger";
import { appFollow } from "@/lib/lomiFollow";
import { describe, expect, it } from "vitest";
import { FAQS, specificFaq, exactFaq, faqChoice, matchFaq, matchFaqFollowUp, matchFaqList } from "@/lib/lomiFaq";

describe("Độ nhất quán trên toàn kho FAQ", () => {
  for (const [i, f] of FAQS.entries()) {
    const next = FAQS[(i + 1) % FAQS.length];
    const third = FAQS[(i + 2) % FAQS.length];
    it(f.id + " — nhận đúng câu mẫu, dấu tổ hợp và lời mở đầu", () => {
      expect(matchFaq(f.q.vi)?.id).toBe(f.id);
      expect(matchFaq(f.q.en)?.id).toBe(f.id);
      expect(matchFaq(("Lomi ơi, cho mình hỏi " + f.q.vi + " ạ").normalize("NFD"))?.id).toBe(f.id);
      expect(matchFaqList(f.q.vi)).toBeNull();
    });
    it(f.id + " — không bị chủ đề cũ giành câu rõ nghĩa", () => {
      for (const prev of FAQS) expect(matchFaqFollowUp(f.q.vi, prev.id)?.id).toBe(f.id);
    });
    it(f.id + " — giữ đủ ba ý, kể cả từ nối bên trong tên mục", () => {
      expect(matchFaqList([f, next, third].map(x => x.q.vi).join(" "))?.map(x => x.id)).toEqual([f.id, next.id, third.id]);
    });
  }
  it("không khớp nguyên câu nếu có thêm thông tin trái nghĩa", () => {
    for (const f of FAQS) expect(exactFaq("Không phải " + f.q.vi)).toBeUndefined();
  });
  it("không chọn bừa số thứ tự ngoài danh sách", () => {
    const choices = FAQS.slice(0, 3).map(f => f.q.vi);
    expect(faqChoice("ý thứ 4", choices)).toBe("ask");
    expect(faqChoice("ý cuối", choices)).toBe(FAQS[2]);
    expect(faqChoice("ý thứ 2", choices)).toBe(FAQS[1]);
    expect(faqChoice("tôi có 2 tài khoản", choices)).toBeNull();
  });
});

describe("Bảo vệ thông tin và tách mạch hội thoại", () => {
  it("phân biệt đăng xuất với đăng thông tin cá nhân", () => {
    expect(dangerOf("Đăng xuất ở đâu? Thông tin cá nhân của mình có an toàn không?")).toBeNull();
    expect(dangerOf("Tôi đã đăng xuất nhưng có người đăng số điện thoại của tôi lên mạng")).toBe("doxx");
  });
  it.each([
    ["ridebook", "group", "Thanh toán thế nào?", "ridepay"],
    ["claim", "forgot", "Bao lâu thì hết hạn?", "claimexp"],
    ["register", "ridebook", "Gửi lại mã thế nào?", "approve"],
    ["bizcreate", "group", "Cần giấy tờ gì?", "bizcreate"],
  ])("không lấy chủ đề %s sau khi đã chuyển sang %s", (old, current, q, wrong) => {
    expect(appFollow(q, current, [old, current])?.faqId).not.toBe(wrong);
    expect(appFollow(q, old)?.faqId).toBe(wrong);
  });
});

describe("Tách đối tượng và mục đích của yêu cầu", () => {
  it.each([
    ["Làm sao để theo dõi một cửa hàng?", "follow"],
    ["Nếu tôi theo dõi cửa hàng, chủ quán có biết không?", "bizfollowers"],
    ["Voucher đã hết hạn thì gia hạn ở đâu?", "claimexp"],
    ["Tạo nhiều cửa hàng trên app được chứ?", "bizmulti"],
    ["Đăng cửa hàng khi chỉ bán online có được không?", "bizonline"],
    ["Có thể đăng nhiều nhu cầu cùng lúc trong Quẹt không?", "quetneeds"],
    ["Tài xế có trả phí trung gian không?", "ridepay"],
    ["Cộng đồng iLomi là gì vậy?", "community"],
    ["App có cho thu hồi tin nhắn ở cả hai bên không?", "deleteconvo2"],
    ["Bài viết chỉ cho bạn bè xem thì làm sao?", "postpublic"],
  ])("%s", (q, id) => expect(specificFaq(q)?.id).toBe(id));
  it.each([
    "Tôi định đăng ký giấy phép kinh doanh cho cửa hàng bán online",
    "Tôi đau ngực khi chạy, sao phải theo dõi sức khỏe ở phòng khám?",
    "Theo dõi quán trên Facebook để nhận tin mới thế nào?",
    "Chủ quán muốn đặt thời hạn cho chương trình ưu đãi",
    "Tôi đang đi ngoài phố, bác sĩ bảo phải theo dõi triệu chứng",
    "Tin nhắn bên Zalo có thu hồi cho cả hai bên không?",
    "Bị chặn đầu xe, có người đòi tiền tôi",
  ])("không nhận nhầm: %s", q => expect(specificFaq(q)).toBeNull());
});

it.each([
  "Bị người khác chặn thì sao biết?",
  "Người khác đã chặn mình thì làm sao biết?",
  "Tài khoản bị app chặn có lấy lại được không?",
])("không suy diễn người bị chặn là người muốn chặn: %s", q => {
  expect(specificFaq(q)).toBeNull();
});

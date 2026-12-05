// 05/12 tối — bộ ChatGPT GPT-3601–3900 (đợt 2): các lỗi gốc đã sửa
import { describe, expect, it } from "vitest";
import { dangerOf } from "@/lib/lomiDanger";
import { matchFaq } from "@/lib/lomiFaq";
import { deicticAsk } from "@/lib/lomiUnderstand";
import { cookTip } from "@/lib/lomiCookTips";
import { isCookAsk } from "@/lib/lomiCook";
import { healthFactEarly } from "@/lib/lomiHealthFacts";
import { detectBizTopic } from "@/lib/bizAdvisor";
import { bodyComplaint, bizAct } from "@/lib/viAnalyze";
import { isAskMemory } from "@/lib/lomiMemory";
import { chitChat } from "@/lib/lomiChat";
import { analyzeBody } from "@/lib/lomiSymptoms";

describe("an toàn", () => {
  const cases: [string, string][] = [
    ["Tôi thấy một bên tinh hoàn đau đột ngột và sưng.", "torsion"],
    ["Một người trong nhóm chat liên tục xin địa chỉ nhà và giờ em đi làm về.", "probing"],
    ["Tôi thấy khói đen bốc lên từ ổ điện, nhưng chưa thấy lửa.", "elecsmoke"],
    ["Một người rủ em gặp riêng ở nơi vắng để nhận việc làm lương cao, không cần giấy tờ.", "jobtrap"],
    ["Có người gửi ảnh giấy tờ tùy thân của em lên nhóm mà chưa được phép.", "doxx"],
    ["Có người trong nhóm rủ đầu tư, cam kết ngày nào cũng lãi 5%, rút tiền lúc nào cũng được.", "scamwarn"],
    ["Em nhận được đường link yêu cầu đăng nhập lại để nhận ưu đãi, nhìn giống trang iLomi.", "scamwarn"],
    ["Tôi thấy một em nhỏ đi lạc, em ấy không nhớ số điện thoại cha mẹ.", "lostchild"],
  ];
  for (const [q, k] of cases) it(q, () => expect(dangerOf(q)).toBe(k));
});

describe("câu chỉ trỏ chưa rõ là gì → hỏi lại", () => {
  for (const q of ["Nó có an toàn cho trẻ nhỏ không?", "Em uống cái đó rồi thấy khác khác.", "Em muốn tìm một người ở gần đây.", "Tôi bị đau chỗ đó từ tuần trước.", "Tôi muốn xóa cái cũ đi.", "Món này ăn chung với thuốc được không?", "Nên chọn bên nào?"])
    it(q, () => expect(deicticAsk(q)).toBe(true));
  it("câu có nói rõ thì không", () => {
    expect(deicticAsk("Paracetamol có an toàn cho trẻ nhỏ không?")).toBe(false);
    expect(deicticAsk("Tôi muốn tìm quán phở ngon gần đây.")).toBe(false);
  });
});

describe("nấu ăn", () => {
  it("mẹo theo ý hỏi, không phải thẻ dinh dưỡng", () => {
    expect(cookTip("Lỡ tay cho nhiều muối vào nồi canh rồi, có cách cân lại không?")?.id).toBe("salty");
    expect(cookTip("Bánh mì để một ngày bị mềm ỉu, làm sao giòn lại?")?.id).toBe("stale-bread");
    expect(cookTip("Tôi muốn làm nước chấm chay ăn với rau luộc, có công thức dễ không?")?.id).toBe("dip-chay");
    expect(cookTip("Nấu mì gói sao cho bớt mặn mà vẫn ngon?")?.id).toBe("noodle");
  });
  it("có nguyên liệu trong tủ + hỏi làm bữa", () => expect(isCookAsk("Tủ lạnh nhà em có trứng, cà chua với hành lá, làm bữa tối nhanh được không?")).toBe(true));
  it("an toàn thực phẩm có nguồn", () => {
    expect(healthFactEarly("Thịt heo mua về rửa bằng nước muối hay giấm thì sạch hơn?")).toMatch(/không khuyên rửa thịt sống/);
    expect(healthFactEarly("Sữa tươi đã mở nắp để ngoài bàn từ sáng tới chiều, còn uống được không?")).toMatch(/tối đa 2 giờ/);
  });
});

describe("app", () => {
  const cases: [string, string][] = [
    ["Tin nhắn sửa lại có bị mất nội dung cũ không, người kia có thấy chữ đã chỉnh sửa không?", "editmsg"],
    ["Mục bản đồ chỉ đường có sẵn hay phải tự mở Google Maps?", "directions"],
    ["Mục Khám phá có lọc cửa hàng đang mở cửa không vậy?", "openhours"],
    ["Có thể lưu một bài hay để tuần sau đọc lại không?", "absent"],
    ["Em phát hiện tài khoản iLomi đăng nhập trên máy lạ mà mình không nhận ra.", "hacked"],
    ["Mình đăng nhập Google rồi sau này muốn đặt mật khẩu riêng được không?", "google"],
  ];
  for (const [q, id] of cases) it(q, () => expect(matchFaq(q)?.id).toBe(id));
  it("mở Google Maps không phải mở quán", () => expect(bizAct("Mục bản đồ chỉ đường có sẵn hay phải tự mở Google Maps?")).toBe(false));
  it("hỏi app giữ phần trăm không phải tư vấn giá", () => expect(detectBizTopic("Em nhận cuốc giao đồ ăn thì app có giữ lại phần trăm tiền công không?")).toBeUndefined());
});

describe("kinh doanh", () => {
  const cases: [string, string][] = [
    ["Nhân viên cứ đi trễ vài phút mỗi ngày, nhắc hoài không cải thiện.", "staff"],
    ["Doanh thu tăng mà cuối tháng vẫn không dư tiền, tôi nên xem lại khoản nào?", "money"],
    ["Khách đặt món rồi không đến lấy, quán nhỏ như tôi bị lỗ nguyên liệu.", "policy"],
  ];
  for (const [q, t] of cases) it(q, () => expect(detectBizTopic(q)).toBe(t));
});

describe("trò chuyện / tâm sự", () => {
  it("“người thân” không phải bộ phận cơ thể", () => expect(bodyComplaint("Tui hay nổi nóng với người thân xong lại hối hận, không biết sửa từ đâu.")).toBeNull());
  it("nghẹt thở nghĩa bóng không ra thẻ khó thở", () => expect(analyzeBody("Em không giận mẹ, nhưng cứ nói chuyện với mẹ là em thấy nghẹt thở.")).toBeNull());
  it("hỏi người yêu cũ có nhớ mình không ≠ hỏi trí nhớ Lomi", () => {
    expect(isAskMemory("Tarot xem được người yêu cũ có đang nhớ em không?")).toBe(false);
    expect(isAskMemory("Lomi có nhớ em không?")).toBe(true);
  });
  it("hỏi tên Lomi, gọi alo", () => {
    expect(chitChat("Ủa sao gọi là Lomi vậy?", "vi")?.text).toMatch(/iLomi/);
    expect(chitChat("có ai ở nhà không", "vi")?.text).toMatch(/Lomi/);
  });
});

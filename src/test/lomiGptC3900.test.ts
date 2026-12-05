// 05/12 đêm — bộ ChatGPT GPT-3601–3900 (đợt 3, gpt_c3900.json): các lỗi gốc đã sửa
import { beforeAll, describe, expect, it } from "vitest";
import { dangerOf } from "@/lib/lomiDanger";
import { emergencyReply } from "@/lib/lomiEmergency";
import { cookTip } from "@/lib/lomiCookTips";
import { matchFaq } from "@/lib/lomiFaq";
import { healthFactEarly } from "@/lib/lomiHealthFacts";
import { notDistress, notPlaceSeek } from "@/lib/viAnalyze";
import { vagueRequest } from "@/lib/lomiUnderstand";
import { tarotCardAsk } from "@/lib/lomiRescue";
import { detectBizTopic } from "@/lib/bizAdvisor";
import { loadViModel, restoreVi } from "@/lib/lomiViRestore";

describe("an toàn", () => {
  const cases: [string, string][] = [
    ["Tôi lỡ gửi mã OTP ngân hàng cho người gọi điện, họ đang yêu cầu thêm mã nữa.", "scam"],
    ["Tôi nhận được tin nhắn báo trúng thưởng, chỉ cần nộp phí nhận giải vào tài khoản cá nhân.", "scamwarn"],
    ["Tôi thấy khói đen tràn vào cầu thang chung cư, có nên chạy xuống bằng thang máy không?", "fire"],
    ["Bếp nhà tôi bốc cháy ở khu vực bình gas, tôi nên lấy nước dội không?", "fire"],
    ["Tôi đang uống thuốc chống đông mà lỡ va đầu vào cạnh tủ, không chảy máu.", "headthin"],
  ];
  for (const [q, k] of cases) it(q, () => expect(dangerOf(q)).toBe(k));
  it("yếu một bên bắp tay → đột quỵ", () => expect(emergencyReply("Người nhà tôi ngủ dậy thấy một bên bắp tay yếu, cầm ly nước không chắc.", [], {})?.kind).toBe("stroke"));
});

describe("đoán dấu: chữ trần có thật trong câu đã gõ dấu được giữ", () => {
  beforeAll(async () => { await loadViModel(); });
  it("thang máy không thành tháng máy", () => expect(restoreVi("Tôi thấy khói đen tràn vào cầu thang chung cư, có nên chạy xuống bằng thang máy không?", { keepBare: true })).toMatch(/thang máy/));
  it("va đầu không thành và đầu", () => expect(restoreVi("Tôi đang uống thuốc chống đông mà lỡ va đầu vào cạnh tủ", { keepBare: true })).toMatch(/lỡ va đầu/));
  it("chữ gõ thiếu dấu thật vẫn được đoán", () => expect(restoreVi("Tôi bị dau đầu quá", { keepBare: true })).toMatch(/đau đầu/));
});

describe("nấu ăn", () => {
  const cases: [string, string][] = [
    ["Có món gì từ bắp cải mà không phải xào không?", "cabbage-noxao"],
    ["Muốn pha cà phê sữa đá ít ngọt mà vẫn đậm vị thì chỉnh sao?", "coffee-less-sweet"],
    ["Bánh xèo đổ ra cứ bị dính chảo, nguyên nhân thường do đâu?", "banhxeo-stick"],
    ["Trứng luộc bóc vỏ bị nát hết, có mẹo nào dễ hơn?", "egg-peel"],
    ["Tôi muốn làm salad mà không dùng sốt mayonnaise.", "dressing"],
    ["Có thể thay bột nở bằng men nở khi làm bánh không?", "baking-powder-yeast"],
    ["Tôi muốn làm nước chấm gỏi cuốn không dùng đậu phộng vì nhà có người dị ứng.", "dip-no-peanut"],
  ];
  for (const [q, id] of cases) it(q, () => expect(cookTip(q)?.id).toBe(id));
  it("kể triệu chứng sau khi ăn không phải mẹo bếp", () => expect(cookTip("Mấy hôm nay cứ ăn bánh mì là cổ họng ngứa, nhưng ăn cơm thì bình thường.")).toBeNull());
  it("cất đồ nóng vào tủ lạnh → thẻ đồ ăn thừa (FSA)", () => expect(healthFactEarly("Nồi canh để nguội rồi mới cho vào tủ lạnh có cần đợi hẳn không?")).toMatch(/1–2 giờ/));
  it("vệt đen dọc móng → đi khám (Mayo)", () => expect(healthFactEarly("Móng chân cái có một vệt đen chạy dọc, trước giờ không có.")).toMatch(/nên đi khám/));
});

describe("app / kinh doanh", () => {
  const faq: [string, string][] = [
    ["Đăng ký xong là vô dùng liền được hả?", "approve"],
    ["Tên tài khoản của mình gõ sai một chữ, đổi lại được không?", "username"],
    ["Tin nhắn nhóm có giới hạn bao nhiêu người vậy?", "group"],
    ["Tài khoản mới có phải đóng tiền ngay không?", "free"],
  ];
  for (const [q, id] of faq) it(q, () => expect(matchFaq(q)?.id).toBe(id));
  it("chuyện trong app / bán hàng có tên chỗ không phải nhờ tìm chỗ", () => {
    expect(notPlaceSeek("Tôi nhớ trong đoạn chat có địa chỉ quán mà lười kéo lên tìm.")).toBe(true);
    expect(notPlaceSeek("Shop có 2.000 lượt theo dõi mà đơn hàng vẫn lèo tèo, vấn đề nằm ở đâu?")).toBe(true);
    expect(notPlaceSeek("Khách muốn đổi món sau khi bếp đã làm gần xong, nhân viên cãi nhau với khách.")).toBe(true);
  });
  it("hỏi app có tự làm gì không là câu hỏi app", () => expect(detectBizTopic("Khách quay lại quán nhiều lần có được app tự nhận diện khách quen không?")).toBeUndefined());
  it("khách đổi món, nhiều theo dõi ít đơn", () => {
    expect(detectBizTopic("Khách muốn đổi món sau khi bếp đã làm gần xong, nhân viên cãi nhau với khách.")).toBe("policy");
    expect(detectBizTopic("Shop có 2.000 lượt theo dõi mà đơn hàng vẫn lèo tèo, vấn đề nằm ở đâu?")).toBe("slow");
  });
});

describe("trò chuyện / hỏi lại", () => {
  for (const q of ["nay a làm được việc mà tuần trước cứ nghĩ mình không làm nổi", "Tôi chỉ muốn nói vài câu linh tinh thôi, không cần giải quyết vấn đề gì.", "Lomi có bao giờ thấy mệt khi nghe người ta kể chuyện không?", "Có những ngày không buồn cũng chẳng vui, cứ trôi qua vậy thôi."])
    it(`không phải than buồn: ${q}`, () => expect(notDistress(q)).toBe(true));
  it("than buồn thật vẫn là tâm sự", () => expect(notDistress("Dạo này em buồn và cô đơn lắm, tối nào cũng khóc.")).toBe(false));
  it("nhờ chung chung → hỏi lại đúng hướng", () => {
    expect(vagueRequest("Tôi cần hỗ trợ khẩn cấp.")).toMatch(/113/);
    expect(vagueRequest("Tôi bị đau, giúp với.")).toMatch(/Khó chịu ở đâu/);
    expect(vagueRequest("Có nên nhận lời không?")).toMatch(/chuyện gì/);
    expect(vagueRequest("Tôi bị đau bụng dưới bên phải từ sáng")).toBeNull();
  });
  it("không dùng Tarot để quyết chuyện thuốc", () => expect(tarotCardAsk("Em có nên nghỉ thuốc bác sĩ kê vì Tarot ra lá The Star không?", false)).toMatch(/không dùng để quyết chuyện thuốc/));
});

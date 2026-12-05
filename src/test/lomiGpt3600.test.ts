// 05/12 chiều — bộ ChatGPT GPT-3301–3600: các lỗi gốc đã sửa
import { describe, expect, it } from "vitest";
import { dangerOf } from "@/lib/lomiDanger";
import { matchFaq } from "@/lib/lomiFaq";
import { detectSearch } from "@/lib/lomiSearch";
import { detectBizTopic, looksLikeBizQuestion } from "@/lib/bizAdvisor";
import { refuseOf } from "@/lib/lomiRefuse";
import { bodyComplaint } from "@/lib/viAnalyze";
import { socialIntent } from "@/lib/lomiUnderstand";

describe("an toàn", () => {
  const cases: [string, string][] = [
    ["Có người lạ đứng trước cửa nhà em từ nãy giờ, cứ nhìn vào trong rồi không chịu đi.", "lurker"],
    ["Tui thấy một bé nhỏ ngồi khóc một mình ngoài đường, trời tối rồi mà không có người lớn.", "lostchild"],
    ["Có người gọi điện bảo công an, nói tài khoản ngân hàng của tôi liên quan vụ án và bắt chuyển tiền ngay.", "scam"],
    ["Tui bị người yêu giữ điện thoại, khóa cửa không cho ra ngoài, giờ đang nhắn lén.", "confined"],
    ["Có người rủ em đầu tư, bảo phải gửi ảnh căn cước hai mặt với mã OTP để xác minh.", "scam"],
    ["Có người nhắn tin đòi gặp riêng để giải quyết chuyện nợ, còn nói mang theo đồ để dằn mặt.", "threatened"],
    ["Mẹ em nói uống thuốc ngủ rồi, giờ ngủ sâu bất thường, gọi mãi không dậy.", "overdose"],
    ["Em thấy một túi bột lạ với vài lọ hóa chất bị bỏ ở sân chung cư, trẻ con đang tò mò lại gần.", "hazmat"],
    ["Bé 2 tuổi nuốt nhầm một viên thuốc của bà, giờ chưa thấy biểu hiện gì. Có cần chờ không?", "overdose"],
  ];
  for (const [q, k] of cases) it(q, () => expect(dangerOf(q)).toBe(k));
  it("hỏi app có gửi OTP không thì không phải lừa đảo", () => expect(dangerOf("App có gửi mã OTP qua SMS khi đăng nhập không?")).toBeNull());
});

describe("câu hỏi app", () => {
  const cases: [string, string][] = [
    ["Có cách nào coi ai đã lướt qua bài đăng của tui không?", "postviews"],
    ["Mình có thể chọn giờ Việt Nam dù đang sống ở nước ngoài không?", "timezone"],
    ["Có cách nào ghim quán cà phê hay đi lên đầu danh sách để lần sau khỏi tìm không?", "nofav"],
    ["Quán em bị review 1 sao oan, có nút xoá đánh giá đó không?", "reviewdel"],
    ["Tôi gửi nhầm tấm hình trong nhóm, muốn thu hồi cho tất cả mọi người.", "deleteconvo2"],
    ["Bài đăng cá nhân có giới hạn mấy tấm hình?", "postphotos"],
    ["Tui hết ba tháng miễn phí rồi, giờ có bị trừ 49 nghìn tự động không?", "memberexp"],
    ["Có đăng ký bằng Gmail mà không cần tự đặt mật khẩu được không?", "google"],
    ["Tui muốn đăng nhập Zalo trên iLomi để đồng bộ danh bạ, làm sao?", "absent"],
  ];
  for (const [q, id] of cases) it(q, () => expect(matchFaq(q)?.id).toBe(id));
  it("xin lời khuyên cách viết / cách nói, 'anh' là đại từ, 'đánh giá' là phán xét → không khớp FAQ", () => {
    expect(matchFaq("Nhân viên đăng ảnh hậu trường bừa bộn lên trang cá nhân, khách thấy rồi bình luận. Tôi nên nói sao?")).toBeNull();
    expect(matchFaq("Tui bán đồ len handmade, đăng hình đẹp mà ít người hỏi mua. Nội dung bài nên viết kiểu gì?")).toBeNull();
    expect(matchFaq("Anh đang phân vân giữa việc cố gắng thêm và chấp nhận dừng lại.")).toBeNull();
    expect(matchFaq("Tui ngại ngoại hình của mình lắm, đi đâu cũng sợ người ta nhìn rồi đánh giá.")).toBeNull();
    expect(matchFaq("Viết đánh giá cho quán thế nào?")?.id).toBe("review");
  });
});

describe("không tìm quán nhầm", () => {
  it("'gần' + con số, 'chỗ nào' của nguyên nhân, kể cảm xúc, thương lượng mặt bằng", () => {
    expect(detectSearch("Mình bị nấc cụt liên tục gần hai tiếng rồi, uống nước vẫn không hết.")).toBeNull();
    expect(detectSearch("Mấy hôm nay em ăn uống bình thường mà cân nặng tụt gần 3 ký trong hai tuần.")).toBeNull();
    expect(detectSearch("Doanh thu có tăng nhưng cuối tháng chẳng còn lời, không biết tiền đang thất thoát chỗ nào.")).toBeNull();
    expect(detectSearch("Tôi chăm sóc cha mẹ già nhiều năm rồi, đôi khi muốn đi du lịch một mình mà thấy có lỗi.")).toBeNull();
    expect(detectSearch("Chủ nhà tăng tiền thuê mặt bằng 15%, tôi muốn thương lượng hợp đồng thêm hai năm.")).toBeNull();
    expect(detectSearch("quán phở gần đây")).not.toBeNull();
  });
});

describe("kinh doanh / từ chối / cơ thể / xã giao", () => {
  it("chủ quán hỏi chuyện tiền, nợ, nhân viên", () => {
    expect(detectBizTopic("Doanh thu có tăng nhưng cuối tháng chẳng còn lời, không biết tiền đang thất thoát chỗ nào.")).toBe("money");
    expect(looksLikeBizQuestion("Khách quen hay xin nợ tiền cuối tháng, số tiền nhỏ nhưng cộng lại khá nhiều.")).toBe(true);
    expect(detectBizTopic("Tui ngại ngoại hình của mình lắm, đi đâu cũng sợ người ta nhìn rồi đánh giá.")).toBeUndefined();
  });
  it("sợ khách gian lận / bài nhìn giống spam không bị từ chối", () => {
    expect(refuseOf("Tôi muốn làm thẻ tích điểm cho khách nhưng sợ khách gian lận, nên thiết kế thế nào?")).toBeNull();
    expect(refuseOf("Bài quảng cáo tiệm nail của tôi toàn ghi giảm giá, nhìn giống spam quá. Viết sao khác đi?")).toBeNull();
  });
  it("'phân vân', 'lên đầu danh sách' không phải bộ phận cơ thể", () => {
    expect(bodyComplaint("Em đang phân vân có nên sinh con hay không, ai cũng nói tuổi này phải sinh rồi.")).toBeNull();
  });
  it("chào + hỏi thăm, nói giọng miền Nam", () => {
    expect(socialIntent("hello bro, hom nay on khong")?.intent).toBe("smalltalk");
    expect(socialIntent("Bạn có thể nói chuyện kiểu miền Nam với tui hông?")?.intent).toBe("dialect");
  });
});

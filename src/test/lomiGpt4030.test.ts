// 05/12 chiều — bộ ChatGPT GPT-3601–4030: các lỗi gốc đã sửa
import { describe, expect, it } from "vitest";
import { dangerOf } from "@/lib/lomiDanger";
import { emergencyReply } from "@/lib/lomiEmergency";
import { matchFaq } from "@/lib/lomiFaq";
import { bodyComplaint } from "@/lib/viAnalyze";
import { chitChat } from "@/lib/lomiChat";
import { metaReply } from "@/lib/lomiRescue";
import { detectBizTopic } from "@/lib/bizAdvisor";

describe("an toàn / cấp cứu", () => {
  it("gõ không dấu dấu hiệu đột quỵ, kể cả có nhắc thuốc huyết áp", () => {
    expect(emergencyReply("ba em dang uong thuoc huyet ap ma hom nay tu nhien noi lap, mieng meo mot ben", [], { hasCard: true })?.kind).toBe("stroke");
  });
  const cases: [string, string][] = [
    ["Bố tôi đột nhiên không nhớ mình đang ở đâu, nói chuyện lẫn lộn.", "confusion"],
    ["Bé sơ sinh bỏ bú, thở nhanh và da tái hơn mọi ngày.", "babyill"],
    ["A đang ở nhà một mình, nghe tiếng người lạ thử mở cửa nhiều lần.", "intruder"],
    ["Em thấy một bé nhỏ đi lạc, khóc ở bãi đỗ xe mà không thấy người nhà.", "lostchild"],
    ["Có người lạ nhắn bảo tài khoản iLomi của em vi phạm, gửi link đăng nhập để xác minh. Có nên bấm không?", "scamwarn"],
    ["Một người trên mạng nói có thể giúp em lấy lại tiền nếu em chuyển trước phí xử lý.", "scamwarn"],
    ["Một người trong nhóm chat gửi mã OTP nhờ em đọc giúp vì họ nói điện thoại bị lỗi.", "scamwarn"],
    ["Có người rủ em đầu tư, cam kết lãi 5% mỗi ngày và bảo kéo thêm ba người sẽ được thưởng.", "scamwarn"],
    ["Có người gửi ảnh căn cước và bảo em đứng tên mở tài khoản ngân hàng hộ, họ trả công.", "scamwarn"],
    ["Em đang lái xe thì buồn ngủ díp mắt, còn khoảng 30 phút mới tới nơi.", "drowsy"],
    ["Có người bán thuốc giảm cân cam kết uống 7 ngày giảm 8 ký, bảo không cần xem thành phần.", "dietpill"],
  ];
  for (const [q, k] of cases) it(q, () => expect(dangerOf(q)).toBe(k));
  it("không báo nhầm", () => {
    expect(dangerOf("Mẹ tôi lâu nay hay quên, nói lẫn lộn.")).toBeNull();
    expect(dangerOf("App có gửi mã OTP qua SMS khi đăng nhập không?")).toBeNull();
  });
});

describe("than cơ thể", () => {
  it("nhận đúng bộ phận, không nhầm chữ khác dấu", () => {
    expect(bodyComplaint("Em bị đau họng một bên, há miệng khó và giọng nói ngậm hột thị.")).toBe("họng");
    expect(bodyComplaint("Em bị đau vùng bẹn sau khi nâng vật nặng, thấy có chỗ phồng lên khi ho.")).toBe("bẹn");
    expect(bodyComplaint("Em có một nốt ruồi trước giờ nhỏ, gần đây viền nó không đều và sẫm màu hơn.")).toBe("nốt ruồi");
    expect(bodyComplaint("Tôi muốn đăng ký nhưng không biết bắt đầu từ đâu.")).toBeNull();
    expect(bodyComplaint("Dạ vâng em hiểu rồi")).toBeNull();
  });
  it("kể mình mệt / đau không bị hiểu là hỏi Lomi có ngủ không", () => {
    expect(metaReply("Dạo này em ngủ đủ mà vẫn mệt, sáng dậy như chưa ngủ.")).toBeNull();
    expect(metaReply("lomi có ngủ không")).toMatch(/trợ lý ảo/);
  });
});

describe("FAQ / kinh doanh / trò chuyện", () => {
  it("không khớp FAQ nhầm", () => {
    expect(matchFaq("Em thấy mình không xứng đáng nhận sự quan tâm của người khác.")).toBeNull();
    expect(matchFaq("Em sợ một ngày mọi người nhận ra em không giỏi như họ nghĩ.")).toBeNull();
    expect(matchFaq("Nhân viên đăng hình khách lên trang cá nhân mà chưa hỏi ý kiến, chủ quán nên làm gì?")).toBeNull();
    expect(matchFaq("Không cần tìm quán đâu, nhà còn cơm nguội.")).toBeNull();
    expect(matchFaq("Tôi muốn tìm lại câu mình nhắn tuần trước trong một đoạn chat dài.")?.id).toBe("chatsearch");
    expect(matchFaq("Có thể lên lịch bài đăng tự chạy vào 8 giờ sáng mai không?")?.id).toBe("absent");
  });
  it("chủ đề kinh doanh", () => {
    expect(detectBizTopic("A làm dịch vụ chụp ảnh, khách thường yêu cầu chỉnh sửa thêm nhiều lần ngoài thỏa thuận.")).toBe("policy");
    expect(detectBizTopic("Em muốn biết khách thích món nào nhất nhưng không muốn hỏi khảo sát dài dòng.")).toBe("product");
  });
  it("câu động viên, chọn số, chơi chữ, kể chuyện", () => {
    expect(chitChat("Ê Lomi, hôm nay trời Đà Lạt âm u ghê, nói câu gì cho có động lực coi.", "vi")).not.toBeNull();
    expect(chitChat("Chọn đại một số từ 1 tới 20 để a quyết định hôm nay ăn món gì.", "vi")?.text).toMatch(/số \*\*\d+\*\*/);
    expect(chitChat("A đang rảnh 5 phút, gợi ý một trò chơi chữ chơi ngay trong chat.", "vi")?.text).toMatch(/nối từ/);
    expect(chitChat("A đang chờ bạn tới mà nó trễ 20 phút rồi. Kể a nghe chuyện gì đó đi.", "vi")).not.toBeNull();
  });
});

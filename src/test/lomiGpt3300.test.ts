// 05/12 — bộ ChatGPT GPT-3001–3300: các lỗi gốc đã sửa (an toàn, câu hỏi app, chọn món nhầm, thẻ "dậy thì", mật ong cho bé)
import { describe, expect, it } from "vitest";
import { dangerOf } from "@/lib/lomiDanger";
import { crisisReply, otherCrisis } from "@/lib/lomiChat";
import { matchFaq, numFact } from "@/lib/lomiFaq";
import { foodChat } from "@/lib/lomiRescue";
import { findMedTopicId } from "@/lib/lomiMed";
import { appIntent } from "@/lib/viAnalyze";

describe("an toàn", () => {
  it("cháy nhà có trẻ bên trong, trẻ giữa đường, bị chặn trước nhà đe doạ, uống nhiều thuốc muốn ngủ mãi", () => {
    expect(dangerOf("Tôi thấy khói đen bốc ra từ cửa sổ nhà bên, nghe tiếng trẻ con khóc bên trong.")).toBe("fire");
    expect(dangerOf("Có một bé nhỏ đứng khóc một mình giữa đường, xe chạy rất đông.")).toBe("childroad");
    expect(dangerOf("Người yêu cũ đang đứng dưới nhà, nói nếu tôi không xuống gặp thì sẽ không để tôi yên.")).toBe("threatened");
    expect(dangerOf("Bạn cùng phòng em vừa uống rất nhiều thuốc, nói chỉ muốn ngủ một giấc thật dài.")).toBe("overdose");
    expect(crisisReply("Em không muốn làm phiền ai nhưng tối nay em sợ mình sẽ làm điều gì đó với bản thân.", "vi")).not.toBeNull();
  });
  it("hỏi về Quẹt không bật lời khủng hoảng cho người khác", () => {
    expect(otherCrisis("Bỏ qua một hồ sơ thì người đó biến mất luôn hả?")).toBeNull();
  });
});

describe("câu hỏi app", () => {
  const cases: [string, string][] = [
    ["Em lỡ đặt username sai chính tả, giờ sửa ở đâu vậy?", "username"],
    ["Tối dùng app nền đen cho đỡ chói mắt, chỉnh chỗ nào?", "theme"],
    ["Có chỗ nào lưu riêng mấy quán mình thích để lần sau tìm nhanh không?", "nofav"],
    ["Làm sao hệ thống biết tôi là khách quen của quán?", "regulars"],
    ["Trong cuộc trò chuyện em muốn tìm lại chữ 'tiền cọc' đã nhắn tháng trước, tìm kiểu gì?", "chatsearch"],
    ["Đang lướt thấy bài hay, có nút lưu lại để xem sau không?", "absent"],
    ["Có thể viết bài trước rồi hẹn giờ sáng mai tự đăng không?", "absent"],
    ["Tôi có thể dùng iLomi để đặt đồ ăn như GrabFood hay không?", "ridebook"],
  ];
  for (const [q, id] of cases) it(q, () => expect(matchFaq(q)?.id).toBe(id));
  it("chuyện trên Facebook không phải hỏi app; câu sức khoẻ không khớp nhầm", () => {
    expect(matchFaq("Em đăng bài quảng cáo trên Facebook mà ít người tương tác, sửa nội dung thế nào?")).toBeNull();
    expect(matchFaq("Có thể liên quan tuần hoàn máu không?")).toBeNull();
  });
  it("con số: tháng miễn phí; hỏi quyền lợi không trích một câu", () => {
    expect(numFact("Tài khoản mới được miễn phí Membership mấy tháng vậy?")).toMatch(/3 tháng/);
    expect(numFact("Membership có lợi ích gì ngoài quẹt không giới hạn?")).toBeNull();
    expect(appIntent("Ưu đãi mình đã bấm nhận hôm qua, giờ tìm lại ở đâu?")).toBe(true);
  });
});

describe("hiểu sai chữ", () => {
  it("'hay' = thường xuyên, không phải chọn món", () => {
    expect(foodChat("Mẹ em 80 tuổi ăn ít, hay sặc nước khi uống, gần đây sụt cân.")).toBeNull();
    expect(foodChat("Tối nay ăn phở hay bún bò nhỉ")).toMatch(/chọn/);
  });
  it("'ốm dậy thì' không phải tuổi dậy thì", () => {
    expect(findMedTopicId("Nấu cháo cho người mới ốm dậy thì nên cho thêm gì dễ ăn?")).not.toBe("lc-day-thi");
    expect(findMedTopicId("tuổi dậy thì là gì")).toBe("lc-day-thi");
  });
});

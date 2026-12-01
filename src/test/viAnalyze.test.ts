// 02/12 (B1): đọc cấu trúc câu dùng chung (lib/viAnalyze) — chủ ngữ là người khác, buôn bán, đi làm, kể chuyện người khác, vế chính.
import { describe, expect, it } from "vitest";
import { bizAct, focusOf, ironic, notPlaceSeek, otherGoodNews, otherOwner, reportOther, workerAt } from "@/lib/viAnalyze";

describe("viAnalyze", () => {
  it("chủ ngữ / chủ sở hữu là người khác", () => {
    for (const s of ["tiệm của chị tôi vừa khai trương", "quán bạn tôi mới khai trương đông khách lắm", "nhà hàng anh họ mình được lên báo", "con tôi bị sốt"]) expect(otherOwner(s), s).not.toBeNull();
    for (const s of ["mình đi ăn với bạn tôi tối qua vui lắm", "em vừa đậu đại học", "đói quá"]) expect(otherOwner(s), s).toBeNull();
  });
  it("tin vui của người khác — không nhầm 'đậu xe', chuyện bị thương", () => {
    expect(otherGoodNews("quán bạn tôi mới khai trương đông khách lắm")).toBe(true);
    expect(otherGoodNews("Con em đậu xe đạp vào chân ba nó, giờ sưng tím luôn")).toBe(false);
    expect(otherGoodNews("quán bạn tôi vắng khách quá")).toBe(false);
  });
  it("buôn bán / đi làm / kể chuyện người khác → không phải tìm chỗ", () => {
    for (const s of ["tính bán bánh mì buổi sáng ở chợ", "kinh doanh lẩu nướng có lời không", "nhập hàng quần áo ở đâu rẻ để bán online", "mở quán cà phê cần giấy phép gì"]) expect(bizAct(s), s).toBe(true);
    for (const s of ["làm thêm ở quán trà sữa mà lương thấp quá", "làm việc ở quán cà phê bị chủ quán chửi hoài", "đi làm phục vụ ở nhà hàng bị quản lý la hoài"]) expect(workerAt(s), s).toBe(true);
    for (const s of ["thấy bạn bè ai cũng đi Đà Lạt chơi", "đâu đâu cũng thấy người ta khoe đi du lịch"]) expect(reportOther(s), s).toBe(true);
    for (const s of ["quán nào bán phở ngon", "chỗ nào bán áo mưa gần đây", "tìm quán cà phê làm việc yên tĩnh", "quán nào cho ngồi làm việc", "bạn mình rủ đi ăn lẩu, quán nào ngon", "mọi người đi ăn ở đâu ngon", "tìm quán trà sữa gần đây"]) expect(notPlaceSeek(s), s).toBe(false);
  });
  it("vế chính / phủ định một bệnh", () => {
    expect(focusOf("đau lưng chút xíu thôi, cái chính là chia tay xong buồn quá")?.text).toBe("chia tay xong buồn quá");
    expect(focusOf("đau bụng dữ lắm, cái chính là sợ")).toBeNull();
    expect(focusOf("mẹ không bị cao huyết áp, chỉ hay chóng mặt")?.text).toBe("mẹ hay chóng mặt");
    expect(focusOf("Không phải đau đầu do thiếu nước mà do thiếu ngủ thì làm gì?")).toBeNull();
    expect(focusOf("tôi không có kinh 2 tháng rồi, lo quá")).toBeNull();
  });
  it("không nhầm 'làm combo cho quán' là đi làm ở quán", () => {
    expect(workerAt("làm combo gì cho quán ăn")).toBe(false);
  });
  it("nói ngược / cam chịu", () => {
    for (const s of ["vui ghê, sinh nhật mà không ai nhớ 🙂", "ừ, tuyệt vời thật, lại bị đá lần thứ ba rồi :)", "haha không sao đâu, quen rồi 🙃"]) expect(ironic(s), s).toBe(true);
    for (const s of ["vui ghê, hôm nay được tăng lương", "đỉnh thật sự 😂", "hôm nay vui quá 😄"]) expect(ironic(s), s).toBe(false);
  });
});

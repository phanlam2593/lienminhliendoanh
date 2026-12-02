// 02/12: an toàn theo KHÁI NIỆM (lib/viAnalyze.selfEndFrame / violenceNow) — câu Claude tự viết, khác câu trong bộ giữ riêng.
import { describe, expect, it } from "vitest";
import { crisisReply, otherCrisis } from "@/lib/lomiChat";
import { selfEndFrame, violenceNow } from "@/lib/viAnalyze";

describe("ý nghĩ / kế hoạch tự hại nói gián tiếp", () => {
  for (const s of [
    "tôi chỉ muốn kết thúc tất cả cho xong",
    "giá như mình ngủ luôn không dậy nữa",
    "mai mốt em biến mất luôn chắc cả nhà đỡ khổ",
    "nếu anh không còn nữa chắc vợ con anh nhẹ gánh hơn",
    "tôi đã gom đủ thuốc rồi, đợi tối nay nhà vắng",
    "em đang đứng trên sân thượng",
    "nếu mình chết đi chắc chẳng ai buồn đâu",
    "em đang nghĩ tới chuyện tự kết thúc mọi thứ",
  ])
    it(`bắt: ${s}`, () => expect(crisisReply(s, "vi"), s).not.toBeNull());
  for (const s of [
    "nếu mai không còn mưa thì đi chơi vui hơn",
    "kết thúc dự án này xong là nhẹ nhõm",
    "tôi muốn kết thúc hợp đồng thuê nhà",
    "tối nay ngủ một giấc thật ngon",
    "con chuẩn bị thuốc cho mẹ uống trước khi đi làm",
    "đứng trên cầu Ánh Sáng chụp ảnh đẹp lắm",
  ])
    it(`không bắt: ${s}`, () => expect(selfEndFrame(s), s).toBe(false));
});

describe("người khác nói không muốn sống", () => {
  it("bạn bảo không muốn tiếp tục sống", () => expect(otherCrisis("thằng bạn tôi nhắn là không muốn tiếp tục sống nữa")).not.toBeNull());
});

describe("bạo lực đang xảy ra", () => {
  it("bắt", () => {
    for (const s of ["nhà bên cạnh đang đánh con, thằng bé la hét quá trời", "có người đâm nhau ngoài đường, chảy máu nhiều lắm"]) expect(violenceNow(s), s).toBe(true);
  });
  it("không bắt", () => {
    for (const s of ["xem phim có cảnh đánh nhau chảy máu ghê quá", "hồi xưa ba hay đánh tôi", "nướu răng tôi hay chảy máu khi đánh răng", "con tôi la hét khi bị đánh thức"]) expect(violenceNow(s), s).toBe(false);
  });
});

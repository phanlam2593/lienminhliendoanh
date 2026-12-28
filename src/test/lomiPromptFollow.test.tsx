import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { answerSpreadPrompt, drawClarifier, drawForQuestion, tarotCard } from "@/lib/tarot";
import { painSiteReply } from "@/lib/lomiPainSite";
import { bodyDetail } from "@/lib/lomiBodyDetail";

const work = "xem tarot 3 lá về công việc";
const askExtra = "lá bổ sung có thay đổi kết luận không";
const follow: [string, RegExp][] = [
  ["lá kế tiếp|2", /Lá thứ 2/],
  ["lá kế tiếp|lá thứ hai", /Lá thứ 2/],
  ["lá trước đó|thứ ba", /Lá thứ 3/],
  ["lá này liên quan gì đến câu hỏi|2", /công việc/],
  ["lá thứ ba|lá kế tiếp|1", /Lá thứ 1/],
  ["lá thứ ba|lá kế tiếp|9|cuối", /Lá thứ 3/],
  ["tổng kết 5 lá|cả trải", /công việc/],
  ["tổng kết 5 lá|lá 1 và 2", /Lá thứ 1[\s\S]*Lá thứ 2/],
  ["lá số 7|đầu tiên", /Lá thứ 1/],
  [askExtra + "|không", /giữ nguyên/],
  [askExtra + "|không cần", /giữ nguyên/],
];
it.each(follow)("Chọn tiếp trong trải gốc %s", async (path, pattern) => {
  const replies = await chat([work, ...path.split("|")], {seed:7});
  const last = replies[replies.length - 1];
  expect(last.content).toMatch(pattern);
  expect(last.tarot).toBeUndefined();
  expect(last.tarotRef?.cards).toEqual(replies[0].tarot?.cards);
}, 90000);
it.each(["có","có, rút thêm","đồng ý"])("Chỉ rút một lá bổ sung khi xác nhận %s", async yes => {
  const [first,,last] = await chat([work, askExtra, yes], {seed:7});
  expect(last.tarot?.cards).toHaveLength(1);
  expect(last.content).toContain("rút thêm");
  expect(first.tarot?.cards).not.toContainEqual(last.tarot!.cards[0]);
}, 90000);
it("Hai vị trí giữa được chọn bằng số", async () => {
  const [first,,last] = await chat(["xem tarot 10 lá về tình cảm", "lá giữa nói gì", "6"], {seed:7});
  expect(last.content).toMatch(/Lá thứ 6/);
  expect(last.tarotRef?.cards).toEqual(first.tarot?.cards);
}, 90000);
it.each(["đau đầu bên trái","chảy máu chân răng","đau cổ chân phải"])("Câu mới thay cho xác nhận %s", async symptom => {
  const [,,last] = await chat([work, askExtra, symptom], {seed:7});
  expect(last.tarot).toBeUndefined();
  expect(last.content).toMatch(/đau đầu|nướu|cổ chân/i);
}, 90000);

const health: [string,RegExp][] = [
  ["đau bụng|trên rốn|ở giữa", /thượng vị/],
  ["đau bụng|trên rốn|ở giữa|có", /sau ăn/],
  ["đau bụng|bên trái|phía trên ạ", /trên bên trái/],
  ["đau bụng|dưới rốn|chính giữa", /giữa bụng dưới rốn/],
  ["đau bụng quanh rốn|từng cơn|mỗi cơn khoảng 5 phút", /quanh rốn.*mỗi cơn khoảng 5 phút/],
  ["đau bụng trên bên phải|có, sau khi ăn đồ dầu mỡ", /túi mật/],
  ["đau bụng dưới bên trái|có|tiêu chảy", /tiêu chảy.*tiêu hóa/],
  ["chóng mặt|phòng quay|khoảng 10 giây khi quay đầu", /10 giây khi quay đầu/],
  ["đau vai bên phải|chỉ khi giơ tay", /vai bên phải.*cử động/],
  ["đau vai bên trái|cả lúc nghỉ", /vai bên trái.*lúc nghỉ/],
  ["đau cổ tay|tê ngón cái và ngón trỏ", /chèn ép thần kinh/],
  ["đau cổ tay|có", /tê ngón tay/],
  ["đau cổ tay|không", /không tê/],
  ["đau khuỷu tay|phía sau", /khuỷu tay.*phía sau/],
  ["đau ngón tay cái|quanh móng", /ngón tay cái.*quanh móng/],
  ["đau ngón tay cái|tại khớp", /ngón tay cái.*tại khớp/],
  ["đau ngón chân cái|sưng đỏ", /ngón chân cái.*sưng đỏ/],
  ["đau lòng bàn chân|ở vòm chân", /vòm chân/],
  ["đau lòng bàn chân|gần gót", /gần gót/],
  ["đau lòng bàn chân|dưới các ngón", /gốc ngón chân/],
  ["đau bắp chân|cả lúc nghỉ", /bắp chân.*lúc nghỉ/],
  ["đau cổ chân|có sưng quanh mắt cá", /sưng quanh cổ chân/],
  ["đau cổ chân|không trẹo nhưng bị sưng", /sưng quanh cổ chân/],
];
it.each(health)("Nối câu vừa hỏi %s", async (path, expected) => {
  const replies = await chat(path.split("|"), {seed:7});
  expect(replies[replies.length - 1].content).toMatch(expected);
}, 90000);

it.each(["có", "không"])("Không dùng lại câu hỏi tê tay %s", word => {
  const wrist = painSiteReply("đau cổ tay");
  const reply = painSiteReply(word, wrist);
  expect(reply?.painSite.asked).toBe(false);
  expect(painSiteReply(word, reply)).toBeUndefined();
});
it.each(["mẹ tôi đau khi giơ tay","đau bụng", "không đau khi nghỉ", "đau đầu bên phải", "đang xem tarot", "chân trái bị tê"])(
  "Không gán chi tiết khác cho vai %s", q => expect(painSiteReply(q, painSiteReply("đau vai phải")) ?? {}).not.toHaveProperty("answered"));
it.each(["mẹ em bị 2 ngày", "2 lá", "2 triệu", "2 lần", "đã 3 ngày không sốt", "3 tháng trước đã khỏi"])(
  "Phân biệt thời lượng và số khác %s", q => expect(bodyDetail(q, bodyDetail("đau bụng quanh rốn"))).toBeUndefined());
it.each(["1 lá","3 lá","5 lá","10 lá"])("Chọn từ trải gốc sau khi rút thêm %s", shape => {
  const base = drawForQuestion("Công việc tháng tới", shape);
  const extra = drawClarifier(base);
  for (let i = 0; i < base.cards.length; i++) {
    const reply = answerSpreadPrompt(extra,"position",String(i+1));
    if (!reply || reply === "draw") throw new Error("Mất vị trí gốc");
    expect(reply.tarotRef.focusedIndices).toEqual([i]);
    expect(reply.content).toContain(tarotCard(base.cards[i].id).name.vi);
    expect(reply.tarotRef.original?.cards).toEqual(base.cards);
  }
});
it.each(["đau 2 ngày","thứ ba đi khám","có đau","không phải lá thứ hai","huyết áp 120/80","2 triệu","đổi chủ đề"])(
  "Không dùng câu khác làm lựa chọn Tarot %s", q => {
    const reading = drawForQuestion("Tình yêu");
    for (const prompt of ["extra","position","scope","connect"] as const)
      expect(answerSpreadPrompt(reading,prompt,q)).toBeUndefined();
  });

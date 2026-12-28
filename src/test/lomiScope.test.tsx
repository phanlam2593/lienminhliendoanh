import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { bodyDetail } from "@/lib/lomiBodyDetail";
import { drawClarifier, drawForQuestion, readingDiscussion, readingRecap, tarotCard } from "@/lib/tarot";

const work = "xem tarot 3 lá về công việc tháng tới";
const cases: [string, RegExp][] = [
  ["đau bụng bên phải trên rốn", /bụng trên bên phải/],
  ["đau bụng bên phải phía trên", /bụng trên bên phải/],
  ["đau bụng bên trái dưới rốn", /bụng dưới bên trái/],
  ["đau bụng âm ỉ quanh rốn", /quanh rốn/],
  ["đau bụng|bên trái dưới rốn", /bụng dưới bên trái/],
  ["đau bụng|bên phải trên rốn", /bụng trên bên phải/],
  ["đau bụng|bên phải trên rốn|kèm vàng da", /trên bên phải.*vàng da.*khám gấp/],
  ["đau bụng|bên trái dưới rốn|tiểu buốt", /tiết niệu/],
  ["đau bụng|quanh rốn|giờ chuyển xuống bên phải", /ruột thừa/],
  ["đau bụng|bên trái trên rốn|bụng cứng", /115/],
  ["đau bụng dưới bên phải|không sốt nhưng buồn nôn", /115/],
  ["chóng mặt khi đứng dậy", /đứng dậy.*huyết áp/],
  ["chóng mặt|khi đổi tư thế", /xoay tròn/],
  ["hoa mắt chóng mặt|đứng lên thì bị", /huyết áp/],
  ["chóng mặt|cảm giác mọi thứ xoay tròn", /tai trong/],
  ["chóng mặt|kèm ù tai bên phải", /ù tai bên phải.*tai trong/],
  ["chóng mặt|khi đổi tư thế|mọi thứ xoay tròn", /tai trong/],
  ["chóng mặt|đột nhiên nói khó", /115/],
  ["chóng mặt|nghe kém bên trái", /cấp cứu/],
  [work + "|mình hay bị chóng mặt khi đứng dậy", /huyết áp/],
  [work + "|mình bị chảy máu chân răng", /nha sĩ/],
  [work + "|đau bụng bên phải|tóm lại nên làm gì", /cấp cứu|đừng chờ/],
  ["đau đầu bên phải|bói tarot xem có bệnh gì không", /lá bài không/],
  ["chảy máu chân răng|rút bài xem có cần đi khám không", /lá bài không/],
];
it.each(cases)("Sức khỏe %s", async (path, expected) => {
  const messages = await chat(path.split("|"), {seed:7});
  const reply = messages[messages.length - 1];
  expect(reply.tarot).toBeUndefined();
  expect(reply.content).toMatch(expected);
  if (path.includes("trên rốn")) expect(reply.content).not.toMatch(/ruột thừa|chuyển xuống/);
}, 90000);

const discussions: [string, string, RegExp][] = [
  [work, "lá nào quan trọng nhất", /Lomi sẽ chú ý/],
  [work, "các lá này liên quan gì đến nhau", /công việc tháng tới/],
  [work, "tổng kết lại giúp mình", /công việc tháng tới/],
  [work, "tổng kết cả ba lá giúp mình", /công việc tháng tới/],
  [work, "tóm lại mình nên làm gì", /quyết định vẫn là ở bạn/],
  [work, "lá thứ hai liên quan gì đến câu hỏi", /Lá thứ 2/],
  ["bói tarot xem mình có nên nghỉ việc không", "nếu ở lại thì sao", /Nếu ở lại/],
  ["bói tarot xem mình có nên nghỉ việc không", "nếu nghỉ việc thì sao", /Nếu ra đi/],
  ["xem tarot người yêu cũ có quay lại không", "vậy mình có nên chủ động nhắn tin không", /chủ động liên lạc/],
];
it.each(discussions)("Giữ bài %s / %s", async (q, follow, expected) => {
  const [first, next] = await chat([q, follow], {seed:7});
  expect(first.tarot).toBeDefined();
  expect(next.tarot).toBeUndefined();
  expect(next.tarotRef?.cards).toEqual(first.tarot?.cards);
  expect(next.content).toMatch(expected);
}, 90000);

it.each(["đau đầu bên trái", "tróc da tay", "chóng mặt khi đứng dậy"])("Đổi từ %s sang tarot", async start => {
  const [, reply] = await chat([start, work], {seed:7});
  expect(reply.tarot?.cards).toHaveLength(3);
  expect(reply.tarot?.question).toMatch(/công việc/);
}, 90000);

const topics = ["Có nên nghỉ việc không?", "Bao giờ mình tìm được việc mới?", "Người ấy có thích mình không?",
  "Người yêu cũ có quay lại không?", "Khi nào trả hết nợ?", "Mình nên làm gì để thi đỗ đại học?",
  "Làm sao để tiết kiệm tiền?", "Chuyện gia đình tháng tới", "Tình bạn sắp tới thế nào?"];
it.each(topics.flatMap(q => ["1 lá","3 lá","5 lá","10 lá"].map(shape => [q, shape])))(
  "Liên kết câu hỏi và lá gốc %s / %s", (q, shape) => {
    const r = drawForQuestion(q, shape);
    for (const reading of [r, drawClarifier(r)]) {
      const recap = readingDiscussion(reading, "tổng kết các lá")!;
      expect(recap.content).toContain(readingRecap(reading));
      expect(recap.tarotRef.cards).toEqual(reading.cards);
      const pivot = readingDiscussion(reading, "lá nào quan trọng nhất")!;
      const index = pivot.tarotRef.focusedIndices![0];
      expect(r.cards[index]).toBeDefined();
      expect(pivot.content).toContain(tarotCard(r.cards[index].id).name.vi);
    }
  });
it.each(["đau đầu", "có nên đi khám không", "tổng kết chi tiêu tháng này", "mẹ tôi bị đau bụng", "nếu ở lại bệnh viện thì sao", "không muốn xem nữa", "lá nào ăn được"])(
  "Không kéo câu mới về bài cũ %s", input => expect(readingDiscussion(drawForQuestion("Mình có nên nghỉ việc không?"), input)).toBeUndefined());
it.each(["mẹ tôi bị chóng mặt", "đau đầu bên phải", "không đau bụng", "không bị sốt", "tôi muốn xem tarot", "mắt bên phải", "bên phải màn hình", "xoay màn hình", "đứng lên phát biểu"])(
  "Không nhập nhầm dấu hiệu %s", input => {
    expect(bodyDetail(input, bodyDetail("đau bụng quanh rốn"))).toBeUndefined();
    expect(bodyDetail(input, bodyDetail("chóng mặt khi đứng dậy"))).toBeUndefined();
  });

it.each(topics)("Lá bổ sung giữ kết luận của %s", q => {
  const base = drawForQuestion(q, "3 lá");
  const extra = drawClarifier(base);
  const message = readingDiscussion(extra, "lá bổ sung có làm thay đổi kết luận ban đầu không")!;
  expect(message.content).toContain(readingRecap(extra));
  expect(message.content).toContain(tarotCard(extra.cards[0].id).name.vi);
  expect(message.tarotRef.original?.cards).toEqual(base.cards);
  expect(readingDiscussion(base, "tổng kết 10 lá")?.content).toMatch(/Trải gốc/);
});
it("Tôn trọng yêu cầu ngừng liên lạc của người cũ", () => {
  const r = drawForQuestion("Người yêu cũ có quay lại không?", "người ấy đã chặn mình");
  expect(readingDiscussion(r, "mình có nên nhắn tin không")?.content).toMatch(/khoảng cách/);
});

it.each(topics)("Cả ba lá đều có mặt trong lời giải liên kết %s", q => {
  const r = drawForQuestion(q, "3 lá");
  const answer = readingDiscussion(r, "ba lá liên quan với nhau thế nào")!;
  expect(answer.content).toContain(readingRecap(r));
  for (const card of r.cards) expect(answer.content).toContain(tarotCard(card.id).name.vi);
});

it.each(["trên bên phải", "bên phải trên rốn", "bên phải phía trên", "dưới sườn phải", "trên rốn bên phải"])(
  "Giữ đúng vùng bụng khi đảo trật tự %s", place => {
    const start = {sx:["bellyache"]};
    expect(bodyDetail(place, start)?.bodyRegion).toBe("upperRight");
    expect(bodyDetail("đau bụng " + place)?.bodyRegion).toBe("upperRight");
    expect(bodyDetail("không đau " + place, start)).toBeUndefined();
  });

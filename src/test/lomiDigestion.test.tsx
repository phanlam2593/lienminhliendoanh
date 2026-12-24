import { expect, it } from "vitest";
import { digestiveReply as read } from "@/lib/lomiDigestive";
import { chat } from "./lomiChatHarness";

const cases: [string[], RegExp][] = [
  [["ăn xong hay bị chướng bụng", "ợ chua nữa"], /Đầy bụng kèm ợ chua/],
  [["hay bị ợ hơi sau ăn"], /nuốt nhiều không khí/],
  [["hay bị ợ hơi sau ăn", "nuốt thấy nghẹn"], /khám sớm/],
  [["đi ngoài toàn nước", "giờ khát khô miệng và tiểu ít"], /mất nước.*khám gấp/],
  [["đi phân lỏng 5 lần rồi", "ăn gì được"], /Ăn uống với.*tiêu chảy/i],
  [["bị tiêu chảy", "không uống được nước cứ uống là nôn"], /không giữ được nước.*khám gấp/],
  [["ba ngày chưa đi cầu", "bụng chướng không xì hơi được"], /cấp cứu ngay/],
  [["đi cầu phân cứng", "dính máu"], /máu.*khám/],
  [["táo bón", "không đánh hơi được"], /tắc ruột/],
  [["đi ngoài 4 lần trong ngày"], /thành khuôn/],
  [["nóng rát sau xương ức", "nuốt khó"], /Khó nuốt/],
  [["đi ngoài ra nước", "phân có máu"], /đi ngoài ra máu|máu dính/],
];
it.each(cases)("đúng chủ đề %j", async (qs, expected) => {
  const replies = await chat(qs, { seed: 7 });
  expect(replies[qs.length - 1].content).toMatch(expected);
}, 60000);

it.each(["đi cầu", "đi tiêu", "đi ngoài", "đại tiện", "đi nặng"])("%s", verb => {
  expect(read(verb + " ra nước")?.sx).toEqual(["diarrhea"]);
  expect(read(verb + " nhiều lần")?.sx).toEqual([]);
  expect(read("3 hôm chưa " + verb)?.sx).toEqual(["constip"]);
  expect(read("không " + verb + " được, không xì hơi được")?.content).toContain("cấp cứu");
});
it.each(["không có máu", "không bị tiểu ít", "không khó nuốt", "mẹ tôi bị khô miệng", "chảy máu chân răng", "tiểu ra máu", "ăn gì", "uống nước được không", "đau đầu bên trái", "không bị ợ hơi"])("không nối nhầm %s", q => {
  expect(read(q, { sx: ["diarrhea"] })).toBeUndefined();
});
it.each(["không nuốt được nước bọt", "bụng chướng không xì hơi được", "tiêu chảy khô miệng lú lẫn", "phân cứng dính máu giờ choáng"])("cấp cứu %s", q => {
  expect(read(q)?.content).toMatch(/^🚨/);
});

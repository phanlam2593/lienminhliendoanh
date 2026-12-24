import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { urinaryReply } from "@/lib/lomiUrinary";
import { digestiveReply } from "@/lib/lomiDigestive";
import { localSymptomReply } from "@/lib/lomiLocalSymptoms";

const cases: [string,string,RegExp][] = [
  ["tiểu buốt","rát cổ họng",/đau họng/i],
  ["tiểu buốt","mắt bị đỏ",/đỏ mắt/i],
  ["tiểu buốt","đau buốt răng hàm",/buốt răng/i],
  ["tiểu buốt","đau rát dạ dày",/thượng vị|dạ dày/i],
  ["tiểu buốt","chảy máu mũi",/máu cam/i],
  ["tiểu buốt","ngứa và nổi mẩn đỏ",/mẩn đỏ/i],
  ["tiểu buốt","ho có đờm và sốt",/ho có đờm/i],
  ["tiêu chảy","ho ra máu",/115/],
  ["tiêu chảy","chảy máu lợi",/chân răng/],
  ["tiêu chảy","đánh răng thấy máu",/nha sĩ/],
  ["tiểu buốt","giờ hết buốt rồi nhưng lại đau đầu",/đau đầu/],
];
it.each(cases)("%s → %s", async (first,next,match) => {
  const [,reply] = await chat([first,next],{seed:7});
  expect(reply.content).toMatch(match);
  expect(reply.content).not.toMatch(/tiểu buốt|khi tiểu|đường tiểu|lẫn trong phân/i);
},90000);
it.each(["đánh răng thấy máu","chải răng có chút máu","xỉa răng dính máu","đánh răng xong thấy ít máu"])("máu khi %s", q => {
  expect(localSymptomReply(q)?.content).toContain("nha sĩ");
  expect(urinaryReply(q,{urinary:true})).toBeUndefined();
  expect(digestiveReply(q,{sx:["diarrhea"]})).toBeUndefined();
});
it.each(["không thấy có máu","không có máu","chưa thấy máu","em không thấy máu ạ"])("phủ định %s", q => {
  expect(digestiveReply(q,{sx:["diarrhea"]})?.content).toContain("chưa thấy máu");
  expect(digestiveReply(q)).toBeUndefined();
  expect(localSymptomReply("đánh răng " + q)?.content ?? "").not.toContain("nha sĩ");
});
it.each(["chị gái tôi","ông em","bà mình","vợ anh","em gái em"])("đổi người %s", who => {
  expect(urinaryReply(who+" bị sốt",{urinary:true})).toBeUndefined();
  expect(digestiveReply(who+" bị khô miệng",{sx:["diarrhea"]})).toBeUndefined();
});

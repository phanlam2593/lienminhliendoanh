import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { newPatientTurn, patientRole, switchesPatient } from "@/lib/lomiSymptomContext";
import { urinaryReply } from "@/lib/lomiUrinary";
import { digestiveReply } from "@/lib/lomiDigestive";
import { localSymptomReply } from "@/lib/lomiLocalSymptoms";

const changed: [string, string, RegExp, RegExp][] = [
  ["tiểu buốt|mẹ tôi sốt", "painpee", /sốt/i, /tiểu buốt|đường tiểu/],
  ["tiểu buốt|chị gái tôi bị sốt", "painpee", /sốt/i, /đường tiểu/],
  ["tiểu buốt|bạn mình bị đau lưng", "painpee", /đau lưng/i, /đường tiểu/],
  ["mẹ tôi tiểu buốt|còn tôi thì đau lưng", "painpee", /đau lưng/i, /đường tiểu/],
  ["tôi bị sốt|chị gái em chảy máu cam", "fever", /máu cam/i, /sốt xuất huyết/],
  ["tôi bị sốt|ông mình chảy máu chân răng", "fever", /nướu/i, /sốt xuất huyết/],
  ["chảy máu cam|bố tôi bị sốt", "bleed", /sốt/i, /chảy máu mũi/],
  ["chảy máu chân răng|chị gái tôi bị sốt", "bleed", /sốt/i, /sốt kèm chảy máu/],
  ["đau đầu bên trái|bạn tôi buồn nôn", "headache", /buồn nôn/i, /migraine/],
  ["tiêu chảy|em trai tôi khô miệng", "diarrhea", /khát nước|khô miệng/i, /tiêu chảy/i],
  ["ho có đờm|bạn em thở khò khè", "phlegm", /khò khè/i, /ho kèm/i],
  ["tôi bị sốt|con tôi chảy máu cam", "fever", /máu cam/i, /sốt xuất huyết/],
  ["tôi bị đau lưng|mẹ tôi bị tiểu buốt", "backpain", /khi tiểu/, /kèm đau hông/],
  ["tiểu buốt|mẹ tôi sốt|bố tôi chảy máu cam", "fever", /máu cam/i, /sốt xuất huyết/],
];
it.each(changed)("tách người trong %s", async (q, stale, current, wrong) => {
  const replies = await chat(q.split("|"),{seed:7});
  const response = replies[replies.length-1];
  expect(response.sx ?? []).not.toContain(stale);
  expect(response.content).toMatch(current);
  expect(response.content).not.toMatch(wrong);
},90000);
it.each([
  ["mẹ mình bị tiểu buốt|mẹ mình còn sốt", /khám ngay trong ngày/],
  ["mẹ tôi bị tiêu chảy|mẹ tôi còn tiểu ít", /mất nước/],
  ["mẹ tôi bị tiêu chảy|giờ tiểu ít", /mất nước/],
  ["tiểu buốt|đau lưng|giờ sốt", /đau hông lưng và sốt/],
  ["mẹ tôi bị tiểu buốt|đau lưng|mẹ tôi còn sốt", /đau hông lưng và sốt/],
  ["tôi bị sốt|tôi còn chảy máu cam", /sốt xuất huyết/],
] as [string,RegExp][])("giữ đúng người trong %s", async (q,expected) => {
  const replies = await chat(q.split("|"),{seed:7});
  expect(replies[replies.length-1].content).toMatch(expected);
},90000);
it.each(["chị gái","em trai","em gái","anh trai","bố","mẹ","ông nội","bà ngoại","vợ","chồng","con","bạn thân","người yêu"])("so sánh vai của %s",who=>{
  const input = who+" tôi bị sốt";
  const patient = patientRole(input);
  expect(patient).toBe(who);
  expect(newPatientTurn(input,"self")).toBe(true);
  expect(switchesPatient(who+" mình còn sốt",patient)).toBe(false);
  expect(newPatientTurn("còn tôi thì đau lưng",patient)).toBe(true);
  expect(urinaryReply(input,{sx:["painpee"]})).toBeUndefined();
  expect(urinaryReply(input,{patient,sx:["painpee"]})?.urgent).toBe(true);
  expect(digestiveReply(who+" em bị khô miệng",{sx:["diarrhea"]})).toBeUndefined();
  expect(localSymptomReply(input,{localSymptom:{site:"gum"}})).toBeUndefined();
});
it.each(["ba ngày rồi","mẹ tôi bảo đi khám","em bị đau đầu","anh đang sốt","đau lưng nữa","mình cũng thấy đau","có máu","cả hai","giờ hơi sốt"])("không tự đổi người %s",q=>{
  expect(newPatientTurn(q,"self")).toBe(false);
});
it.each([["mẹ","má"],["bố","ba"],["bố","cha"]])("cách gọi %s và %s", (a,b)=>{
  expect(newPatientTurn(b+" tôi sốt",a)).toBe(false);
});

import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { multiPatientReply, patientParts, selectPatient } from "@/lib/lomiMultiPatient";

const paths: [string,RegExp,RegExp][] = [
  ["tôi bị sốt, mẹ tôi chảy máu cam|mẹ tôi|chóng mặt", /115/, /sốt xuất huyết/],
  ["mẹ tôi tiểu buốt, bố tôi đau đầu, má tôi còn sốt", /^\*\*Mẹ bạn.*khám ngay trong ngày/, /đau hông lưng và sốt/],
  ["tôi bị sốt, mẹ tôi chảy máu cam", /Mẹ bạn.*chảy máu cam/i, /sốt xuất huyết/],
  ["tôi tiểu buốt còn mẹ tôi đau lưng", /Mẹ bạn.*đau lưng/, /đường tiểu kèm/],
  ["mẹ tôi đau đầu bên trái, bố tôi buồn nôn", /Bố bạn.*buồn nôn/, /migraine/],
  ["mẹ tôi bị sốt và bố tôi bị ho", /Bố bạn.*ho/, /mẹ bạn.*ho/i],
  ["tôi bị tiêu chảy, em gái tôi khô miệng", /Em gái bạn.*khô miệng/, /kèm dấu hiệu mất nước/],
  ["tôi đau đầu còn mẹ tôi đau ngực", /^\*\*Mẹ bạn.*115/, /bạn đang bị đau đầu/i],
  ["tôi đau lưng, mẹ tôi bị tiểu buốt và sốt", /^\*\*Mẹ bạn.*khám ngay trong ngày/, /kèm đau hông/],
  ["mẹ tôi bị ho, còn tôi khó thở", /^\*\*Bạn.*115/, /ho kèm khó thở/i],
  ["tôi bị đau đầu, mẹ tôi bị sốt, ba tôi ho khan", /Mẹ bạn.*sốt[\s\S]*Bố bạn.*ho khan/, /ho kèm sốt/i],
  ["tôi tiểu buốt còn mẹ tôi đau lưng|mẹ tôi", /Mẹ bạn.*đau lưng/, /tiểu buốt/],
  ["tôi tiểu buốt còn mẹ tôi đau lưng|tôi", /Bạn.*tiểu buốt/, /đau lưng/],
  ["tôi tiểu buốt còn mẹ tôi đau lưng|tôi còn sốt", /khám ngay trong ngày/, /kèm đau hông/],
  ["tôi tiểu buốt còn mẹ tôi đau lưng|mẹ tôi còn sốt", /sốt/, /đường tiểu/],
  ["tôi tiểu buốt còn mẹ tôi đau lưng|2 ngày rồi|tôi|sốt nữa", /khám ngay trong ngày/, /kèm đau hông/],
];
it.each(paths)("%s", async (q,expected,wrong) => {
  const replies = await chat(q.split("|"),{seed:7});
  const reply = replies[replies.length-1];
  expect(reply.content).toMatch(expected);
  expect(reply.content).not.toMatch(wrong);
  expect(replies[0].sx).toBeUndefined();
},90000);

it.each([", "," còn "," và "," nhưng "," trong khi ",". ","; ","\n",", còn "])("ngăn cách %j", sep => {
  const result = multiPatientReply("tôi bị sốt"+sep+"mẹ tôi chảy máu cam");
  expect(result?.patients.map(p=>p.sx)).toEqual([["fever"],["bleed"]]);
  expect(result?.content).not.toContain("sốt xuất huyết");
});
it.each(["tôi đau đầu và buồn nôn","mẹ tôi bị sốt, mẹ tôi còn ho","tôi tiểu buốt và sốt","tôi không sốt, mẹ tôi đau đầu","mẹ tôi bảo tôi bị sốt, bố tôi ho","tôi đi chợ, mẹ tôi bị sốt","mẹ tôi sốt, tôi hỏi giúp","tôi đau đầu, còn bên phải thì sao","xem tarot, mẹ tôi bị sốt"])("không tách %s",q=>{
  expect(multiPatientReply(q)).toBeUndefined();
});
it("giữ đúng người khi nhắc lại vai và bổ sung triệu chứng",()=>{
  expect(patientParts("mẹ tôi tiểu buốt, bố tôi đau đầu, má tôi còn sốt")).toEqual([
    {role:"mẹ",description:"tiểu buốt, sốt"},{role:"bố",description:"đau đầu"},
  ]);
});
it.each(["mẹ tôi","mẹ","về mẹ tôi","mẹ tôi trước ạ"])("chọn %s",q=>{
  const rows = multiPatientReply("tôi đau lưng còn mẹ tôi tiểu buốt")!.patients;
  expect(selectPatient(q,rows)?.sx).toEqual(["painpee"]);
});

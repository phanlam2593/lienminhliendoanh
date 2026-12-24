import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { coughDetail } from "@/lib/lomiCoughContext";
import { redFlagsIn } from "@/lib/lomiSymptoms";

const cases: [string, RegExp][] = [
  ["ho có đờm|màu xanh", /đờm xanh/],
  ["ho có đờm|màu xanh|có cần kháng sinh không", /bác sĩ kê đơn/],
  ["ho khan|đêm nằm xuống là ho", /Ho khi nằm/],
  ["ho khan|hơn 3 tuần rồi", /đi khám/],
  ["ho có đờm|lẫn tí máu", /115/],
  ["ho có đờm|không có máu chỉ hơi vàng", /đờm vàng/],
  ["ho có đờm|giờ bị khó thở", /Ho kèm khó thở/i],
  ["ho khan|giờ ho ra đờm vàng", /đờm vàng/],
  ["ho có đờm|có máu nữa", /115/],
  ["đau họng|nuốt nước bọt đau", /Đau khi nuốt/],
  ["ho khan|sốt với đau ngực", /115/],
  ["ho khan|thở khò khè", /Ho kèm thở khò khè/],
  ["ho có đờm|vàng đặc", /đờm vàng/],
  ["khạc ra đờm lẫn máu", /115/],
  ["đờm có vệt máu", /115/],
  ["ho về đêm|khám khoa gì", /hô hấp/],
  ["ho khan|không sốt không khó thở", /hiện không khó thở/],
];
it.each(cases)("%s", async (q, expected) => {
  const replies = await chat(q.split("|"),{seed:7});
  const answer = replies[replies.length-1].content;
  expect(answer).toMatch(expected);
  expect(answer).not.toMatch(/phản vệ|mề đay|món phải tránh|chưa đủ dữ liệu|Nướu chảy máu/);
},90000);
const prev = {sx:["cough","phlegm"]};
it.each(["máu mũi","chảy máu chân răng","đi tiểu ra máu","phân có máu","mẹ em có máu","nước mũi màu xanh","không lẫn máu","không ho ra máu","đờm không có máu","đàm phán","mắt màu xanh"])("không gán nhầm %s", q=>{
  expect(coughDetail(q,prev)).toBeUndefined();
});
it.each(["đờm lẫn máu","đàm có máu","đờm dính ít máu","đờm có vệt máu","khạc đờm lẫn vài tia máu"])("cảnh báo %s", q=>{
  expect(redFlagsIn(q)).toContain("ho ra máu");
  expect(coughDetail(q)?.content).toContain("115");
});
it.each(["màu xanh","vàng đặc","trắng loãng"])("chỉ nối màu khi biết có đờm %s", q=>{
  expect(coughDetail(q,{sx:["cough"]})).toBeUndefined();
  expect(coughDetail(q,prev)?.sx).toContain("phlegm");
});

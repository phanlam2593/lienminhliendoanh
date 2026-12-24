import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { childRole, newPatientTurn } from "@/lib/lomiSymptomContext";
import { correctedPatient, multiPatientReply, childFollowUp } from "@/lib/lomiMultiPatient";
import { dietReply } from "@/lib/lomiDiet";

const paths: [string, RegExp, RegExp][] = [
  ["bé lớn bị sốt, bé nhỏ chảy máu cam", /Bé lớn.*sốt[\s\S]*Bé nhỏ.*chảy máu cam/, /sốt xuất huyết/],
  ["con lớn nhà mình bị ho còn con út khó thở", /^\*\*Bé út.*115/, /ho kèm/],
  ["bé 5 tuổi sốt, bé 2 tuổi bị ho", /Bé 5 tuổi.*sốt[\s\S]*Bé 2 tuổi.*ho/, /sốt và ho/],
  ["bé 4 tuổi bị ho, bé 2 tháng tuổi sốt 38 độ", /^\*\*Bé 2 tháng.*dưới 3 tháng/, /ho và sốt/],
  ["bé lớn bị sốt|bé nhỏ chảy máu cam", /10–15 phút/, /sốt xuất huyết/],
  ["bé 5 tuổi bị sốt|bé 2 tuổi chảy máu cam", /10–15 phút/, /sốt xuất huyết/],
  ["bé 2 tháng bị ho|giờ sốt 38,5 độ", /dưới 3 tháng/, /chưa đủ dữ liệu/],
  ["bé 4 tuổi bị ho, bé 2 tháng tuổi sốt 38,5 độ", /^\*\*Bé 2 tháng.*38,5 độ.*dưới 3 tháng/, /ho và sốt/],
  ["bé lớn bị sốt|bé lớn chảy máu cam", /cấp cứu/, /món phải tránh/],
  ["bé 1 tuổi chảy máu cam", /dưới 2 tuổi/, /sốt xuất huyết/],
  ["bé lớn bị sốt, bé nhỏ chảy máu cam|bé nhỏ|còn bé lớn thì sao", /Bé lớn.*sốt/, /chảy máu/],
  ["bé 5 tuổi sốt, bé 2 tuổi bị ho|bé 2 tuổi", /Bé 2 tuổi.*ho/, /sốt/],
  ["bé 2 tháng bị ho, bé 5 tuổi đau đầu|bé 2 tháng|giờ sốt 38 độ", /dưới 3 tháng/, /đau đầu/],
  ["mẹ tôi bị tiểu buốt|không phải mẹ tôi mà là bố tôi|bố tôi sốt nữa", /khám ngay trong ngày/, /mẹ tôi/],
  ["tôi bị sốt, mẹ tôi chảy máu cam|không phải mẹ tôi, là bố tôi", /Bố bạn.*chảy máu cam/, /sốt xuất huyết/],
  ["tôi bị sốt, mẹ tôi chảy máu cam|mẹ tôi|còn tôi thì sao", /Bạn.*sốt/, /chảy máu/],
];
it.each(paths)("%s",async(q,re,wrong)=>{
  const replies=await chat(q.split("|"),{seed:7});
  const answer=replies[replies.length-1].content;
  expect(answer).toMatch(re);
  expect(answer).not.toMatch(wrong);
  expect(answer).not.toMatch(/món phải tránh|chưa đủ dữ liệu/);
},90000);
it.each(["lớn","nhỏ","út","đầu","thứ hai","thứ 3","2 tháng","3 tuổi","6 tuần","sơ sinh"])("nhận diện bé %s",name=>{
  expect(childRole("con "+name+" nhà mình bị sốt")).toBe("bé "+name);
  expect(newPatientTurn("bé "+name+" sốt","bé "+name)).toBe(false);
  expect(newPatientTurn("bé "+name+" sốt","bé 7 tuổi")).toBe(true);
});
it.each(["bé 2 tháng nay bị ho","bé 3 tuần qua","bé lớn lên","bé đang sốt","bé ho 3 tháng","con bị ho 2 tuần"])("không suy đoán tuổi %s",q=>{
  expect(childRole(q)).toBeUndefined();
});
it.each(["không phải mẹ tôi mà là tôi","không phải mẹ tôi mà là bố tôi đau ngực","không phải mẹ tôi là bố tôi sao","không phải chị tôi mà là bố tôi"])("không chuyển nhầm %s",q=>{
  expect(correctedPatient(q,{patient:"mẹ",patients:multiPatientReply("tôi sốt, mẹ tôi tiểu buốt")?.patients})?.sx).toBeUndefined();
});
it.each(["không sốt","không chảy máu cam","mẹ tôi bị sốt","tôi sốt 39 độ","sốt là gì","bé bị ho 2 tháng nay"])("không mượn tuổi khi %s",q=>{
  expect(childFollowUp(q,{patient:"bé 2 tháng"})).toBeUndefined();
});
it("phân biệt cam và máu cam",()=>{
  expect(dietReply("bé nhỏ chảy máu cam","cold")).toBeNull();
  expect(dietReply("ăn cam được không","cold")?.food).toBeTruthy();
});

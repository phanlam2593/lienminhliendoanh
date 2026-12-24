import {expect,it} from "vitest";
import {chat} from "./lomiChatHarness";
import {nasalDetail} from "@/lib/lomiNasal";
import {coughDetail} from "@/lib/lomiCoughContext";
import {dietReply} from "@/lib/lomiDiet";

const cases: [string, RegExp][] = [
  ["chảy máu cam|bóp mũi 20 phút vẫn chảy", /cấp cứu ngay/],
  ["chảy máu cam|giờ chóng mặt", /115/],
  ["chảy máu cam|có nên ngửa đầu không", /Không ngửa đầu/],
  ["chảy máu cam|hết chảy rồi", /24 giờ/],
  ["chảy máu cam|hay bị lại", /tai mũi họng/],
  ["chảy máu cam|sốt nữa", /cấp cứu/],
  ["chảy máu cam|khám khoa nào", /tai mũi họng/],
  ["chảy máu cam|chỉ bên trái", /mũi bên trái/],
  ["mũi tự nhiên chảy máu", /máu cam/],
  ["xì mũi ra máu", /máu cam/],
  ["nghẹt mũi|nước mũi màu xanh", /dịch mũi xanh/],
  ["nghẹt mũi|chỉ bên phải", /nghẹt mũi bên phải/],
  ["nghẹt mũi|đau vùng má", /viêm xoang/],
  ["hắt hơi liên tục|ngứa mũi chảy nước mũi trong", /dị ứng/],
  ["chảy máu chân răng|không cầm được", /115/],
  ["nghẹt mũi|dịch mũi vàng|đau vùng trán", /viêm xoang/],
];
it.each(cases)("%s",async(q,re)=>{
  const turns = await chat(q.split("|"),{seed:7});
  const answer = turns[turns.length - 1].content;
  expect(answer).toMatch(re);
  expect(answer).not.toMatch(/món phải tránh|chưa đủ dữ liệu/);
},90000);

it.each(["nước mũi","nước tiểu","nước bọt","nước mắt","nước miếng","nước ối"])("%s không phải nước uống",q=>{
  expect(dietReply(q,"cold")).toBeNull();
  expect(dietReply(q+" bất thường, uống nước được không","cold")?.food).toBeTruthy();
});
it.each(["không đau vùng má","mẹ em bị đau má","đau đầu bên trái","đờm xanh","nước tiểu màu vàng","chảy máu mũi","đau răng","ngứa mắt","thuốc gì"])("không ghép %s",q=>{
  expect(nasalDetail(q,{sx:["stuffy"]})).toBeUndefined();
});
it.each(["xanh","vàng","trắng","trong"])("màu %s cần ngữ cảnh",color=>{
  expect(coughDetail(color,{sx:["phlegm","runny"]})?.content).toContain("hay dịch mũi");
  expect(nasalDetail(color)).toBeUndefined();
  expect(nasalDetail(color,{sx:["runny"]})?.content).toContain("dịch mũi "+color);
  expect(nasalDetail(color,{sx:["phlegm","runny"]})).toBeUndefined();
});

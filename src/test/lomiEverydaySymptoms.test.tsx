import {it,expect} from "vitest";
import {chat} from "./lomiChatHarness";
import {localSymptomReply} from "@/lib/lomiLocalSymptoms";

const head=[
 "Nửa đầu bên SIDE của em cứ giật giật",
 "Tự nhiên bên SIDE đầu mình nhói từng cơn",
 "Thái dương SIDE của tui cứ nhức nhức",
 "Em bị đau âm ỉ ở phía SIDE đầu",
 "Vùng thái dương bên SIDE lâu lâu lại nhói",
 "Nhức nhối bên SIDE đầu là sao vậy?",
 "Đầu mình cứ đau ở bên SIDE",
 "Cứ nhói nhói ở nửa đầu SIDE là bị gì?",
];
for(const side of ["trái","phải"]){
  it.each(head)("head "+side+" %s",async pattern=>{
    const [a]=await chat([pattern.replace("SIDE",side)],{seed:7});
    expect(a.content).toMatch(new RegExp("đau đầu (?:\\*\\*)?bên "+side,"iu"));
  },120000);
}
it.each([
 "Nướu răng của mình thỉnh thoảng lại rịn máu",
 "Lợi em cứ bị tươm máu hoài",
 "Sao cứ chải răng là nướu lại ra máu?",
 "Chân răng lâu lâu lại rỉ chút máu",
 "Đánh răng xong thấy máu dính trên bàn chải",
 "Cứ mỗi lần đánh răng là mình bị chảy máu",
 "Tui thấy có máu ở chân răng",
 "Nướu răng bị rướm máu có sao không?",
])("gum %s",async q=>{
  const [a]=await chat([q],{seed:7});
  expect(a.content).toMatch(/nướu|chân răng/iu);
  expect(a.content).toMatch(/nha sĩ|nha khoa/iu);
},120000);
it.each([
 "Đầu gối phải của tôi nhức","Đau đầu ngón tay trái","Mình đau đầu phải làm gì?",
 "Tôi bị giật điện ở tay trái","Nửa đầu trận bên phải đá tốt hơn",
 "Tôi không bị nhức nửa đầu trái","Nướu tôi không hề bị chảy máu","Chải răng xong không thấy máu",
 "Lợi nhuận cửa hàng giảm","Răng cửa bị mẻ nhưng không chảy máu",
])("do not infer a positive symptom: %s",q=>{
  expect(localSymptomReply(q)).toBeUndefined();
});

it.each(["Nửa đầu bên trái của mình nhói đột ngột dữ dội và nói khó","Thái dương bên phải của em cứ nhức kèm yếu tay trái","Nướu răng em rướm máu kèm sốt cao"])("urgent phrasing %s",async q=>{
  const [a]=await chat([q],{seed:7});
  expect(a.content).toMatch(/115|cấp cứu/iu);
  expect(a.content).not.toMatch(/migraine|mỏi mắt/iu);
},120000);

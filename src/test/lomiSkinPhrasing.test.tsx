import {expect,it} from "vitest";
import {chat} from "./lomiChatHarness";
import {localSymptomReply} from "@/lib/lomiLocalSymptoms";

const examples=[
  ["tay","Da bàn tay em cứ bong từng mảng nhỏ"],
  ["tay","Đầu mấy ngón tay của tui dạo này cứ bị lột từng lớp da"],
  ["tay","Sao tay mình cứ bị lột da hoài vậy?"],
  ["tay","Da ở lòng bàn tay mình tróc vảy li ti"],
  ["tay","Ngón tay em bị đóng vảy khô là sao?"],
  ["tay","Da tay hay bị bong vẩy trắng"],
  ["tay","Hai bàn tay em khô ráp rồi nứt nẻ"],
  ["tay","Tay tui cứ bị nẻ da mỗi khi trời lạnh"],
  ["chân","Da ở lòng bàn chân bong từng lớp"],
  ["chân","Gót chân của em cứ khô rồi nứt nẻ"],
  ["chân","Kẽ mấy ngón chân mình bị tróc vảy"],
  ["chân","Chân em cứ bị lột da hoài"],
  ["chân","Da bàn chân cứ đóng vảy"],
  ["chân","Bị nẻ ở gót chân là do đâu?"],
  ["chân","Tróc da ở kẽ ngón chân có sao không?"],
  ["chân","Da ngón chân của mình dạo gần đây cứ bị bong ra từng mảng"],
];
it.each(examples)("standalone %s — %s",async(site,q)=>{
  const [m]=await chat([q],{seed:7});
  expect(m.content).toMatch(new RegExp("(?:da|gót|ngón|bàn|kẽ) "+site,"iu"));
  expect(m.content).not.toMatch(/đau đầu|migraine|bong gân/iu);
},120000);

it.each([
 "Em bị bong gân ngón tay","Tôi đã bị bong gân cổ chân","Ngón chân bị bong móng",
 "Sơn trên móng tay đã bong ra","Da đầu bị bong, mình gãi bằng tay","Da ghế bị tróc ở chỗ gác tay",
 "Mình lột vỏ tôm bằng tay đã rửa sạch","Da em không hề bị tróc ở tay",
 "Túi da cầm tay bị bong","Giày da đi ở chân bị tróc","Đá bóng bằng chân trái",
 "Găng tay da bị bong tróc","Mình bị nứt xương ngón tay","Lòng bàn tay không bị bong da",
])("unrelated %s",q=>expect(localSymptomReply(q)?.localSymptom?.site ?? "").not.toMatch(/hand|foot/));

it.each(["Da tay và da chân đều bị bong","Mình bị tróc da cả tay lẫn chân","Bong da chân và tay","Da bàn chân và bàn tay đều đóng vảy"])("both sites %s",q=>{
  const a=localSymptomReply(q);
  expect(a?.content).toMatch(/tay.*chân|chân.*tay/iu);
  expect(a?.localSymptom).toBeUndefined();
});
it.each(["tay","chân"])("distinguishes warning, denial and question on %s",limb=>{
  for(const warning of ["chảy mủ","rỉ dịch","đỏ lan","đau tăng","sưng nóng","có mủ"]){
    const q="Da "+limb+" tui dạo này cứ bị bong tróc ";
    expect(localSymptomReply(q+"kèm "+warning)?.content,warning).toMatch(/khám trong ngày/iu);
    expect(localSymptomReply(q+"nhưng không "+warning)?.content,warning).not.toContain("kiểm tra nhiễm trùng");
  }
});
it.each(["tay","chân"])("word order and ownership %s",limb=>{
  for(const who of ["mình","anh","chị","tui","tôi","em"]){
    for(const site of ["bàn","đầu ngón","kẽ ngón","lòng bàn"]){
      for(const phrase of ["lột da","bong da","tróc da","nứt nẻ","đóng vảy"]){
        for(const q of [site+" "+limb+" của "+who+" cứ bị "+phrase,who+" bị "+phrase+" ở "+site+" "+limb]){
          expect(localSymptomReply(q)?.localSymptom?.site,q).toBe(limb==="tay"?"hand":"foot");
        }
      }
    }
  }
});
it.each(["Tôi đã bị bong gân cổ chân","Ngón tay em bị bong gân","Sơn móng tay đã bong ra"])("chat avoids wrong skin advice %s",async q=>{
  const [m]=await chat([q],{seed:7});
  expect(m.content).not.toMatch(/nấm chân|bong tróc da tay|viêm da tiếp xúc/iu);
},120000);
it.each(["Sau khi sơn móng tay da tay em bị bong tróc và ngứa","Da quanh móng tay tróc da sau khi sơn móng"])("skin irritation with cosmetic context %s",q=>{
  expect(localSymptomReply(q)?.localSymptom?.site).toBe("hand");
});

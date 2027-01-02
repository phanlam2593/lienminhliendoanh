import {it,expect} from "vitest";
import {chat} from "./lomiChatHarness";
import {localSymptomReply as read} from "@/lib/lomiLocalSymptoms";

const variants=[
 ["Mắt SIDE của tui dạo này cứ cộm cộm",/cộm|khô mắt/iu],
 ["Cứ thấy xốn ở mắt bên SIDE",/cộm|khô mắt|xốn/iu],
 ["Con mắt SIDE của em lâu lâu lại ngứa",/ngứa mắt/iu],
 ["Tai bên SIDE của mình cứ ù ù hoài",/ù tai/iu],
 ["Tui nghe tiếng ve kêu trong tai SIDE",/ù tai|tiếng ve/iu],
 ["Trong tai SIDE thỉnh thoảng có tiếng vo ve",/ù tai|vo ve/iu],
 ["Răng hàm bên SIDE của em cứ ê buốt",/ê buốt|nhạy cảm/iu],
 ["Tui thấy buốt ở răng cửa bên SIDE",/ê buốt|nhạy cảm/iu],
] as const;
for(const side of ["trái","phải"]) for(const [phrase,re] of variants){
  const q=phrase.replace("SIDE",side);
  it(q,async()=>{
    const [a]=await chat([q],{seed:7});
    expect(a.content).toMatch(re);
    expect(a.content).toContain("bên "+side);
  },120000);
}
it.each(["Lỗ mũi bên trái của mình cứ rịn máu","Sao thỉnh thoảng em bị chảy máu cam?","Tui thấy máu chảy ra từ lỗ mũi","Mũi em cứ lâu lâu lại ra máu"])("nose %s",async q=>{
  const [a]=await chat([q],{seed:7});
  expect(a.content).toMatch(/10–15 phút/);
  expect(a.content).toMatch(/về trước/iu);
},120000);
it.each(["Tai nghe Bluetooth bên trái cứ bị ù","Tại sao mặt em bị đỏ","Tìm đỏ mắt không thấy chìa khóa","Đỏ mắt tìm việc mà vẫn chưa có","Sơn mắt cửa màu đỏ","Tôi không bị ù tai","Mắt em không hề bị cộm","Sáng nay nghe ve kêu ngoài sân","Mũi giày đỏ","Cưa bị gãy răng","Đau mắt cá chân bên phải","Răng cưa bên trái bị mòn"])("boundary %s",q=>{
  expect(read(q)).toBeUndefined();
});

it.each([
  "Ù tai nghe kém đột ngột",
  "Xốn ở mắt trái và nhìn mờ",
  "Mũi em ra máu rất nhiều",
])("chat giữ cảnh báo – %s", async q => {
  const [a] = await chat([q], { seed: 7 });
  expect(a.content).toMatch(/cấp cứu|115/iu);
}, 120000);

it("thành ngữ không dẫn tới lời khuyên khám mắt", async () => {
  const [a] = await chat(["Tìm đỏ mắt không thấy chìa khóa"], { seed: 7 });
  expect(a.content).not.toMatch(/khô mắt|viêm kết mạc|dụi mắt/iu);
}, 120000);

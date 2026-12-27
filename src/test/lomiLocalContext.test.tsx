import { it, expect } from "vitest";
import { chat } from "./lomiChatHarness";
import { localSymptomReply } from "@/lib/lomiLocalSymptoms";

it.each([
  ["da tay em bị bong tróc sau khi rửa bát", /da tay.*kích ứng|da tay.*tiếp xúc/i],
  ["tay em cứ bị tróc da ở đầu ngón tay", /da tay/i],
  ["da ở đầu ngón tay mình bị bong ra", /da tay/i],
  ["ngón tay bị lột da có sao không", /da tay/i],
  ["da tay bị tróc|ở các đầu ngón tay|có cần đi khám không", /da liễu/],
  ["tróc da tay|không ngứa nhưng có mụn nước", /mụn nước/i],
  ["da tay bị bong tróc|bây giờ còn rỉ mủ", /nhiễm trùng/],
  ["bong da chân|giữa các ngón chân và rất ngứa", /kẽ ngón chân.*nấm chân/],
  ["tróc da tay|ở đầu ngón tay và rất ngứa", /đầu ngón tay.*ngứa/],
  ["mỗi lần đánh răng em đều bị chảy máu chân răng", /khi chải răng/],
  ["lợi em cứ chảy máu mỗi khi đánh răng", /khi chải răng/],
  ["chân răng em bị chảy máu dù không đánh răng", /tự chảy máu/],
  ["chảy máu chân răng|không đánh răng cũng bị", /tự chảy máu/],
  ["chảy máu chân răng|bị hơn một tuần rồi", /nha sĩ/],
  ["chảy máu chân răng|chảy nhiều không cầm được", /115/],
  ["đầu em đau bên trái|còn bên phải thì sao", /bên phải/],
  ["đau đầu bên trái|em nói nhầm là bên phải", /bên phải/],
  ["đau đầu bên trái|buồn nôn và sợ ánh sáng|có nên đi khám không", /khám/],
  ["đau đầu bên trái|không buồn nôn chỉ hơi sợ ánh sáng", /trái kèm nhạy với ánh sáng/],
  ["đau đầu bên trái|đau theo nhịp tim đã 2 ngày", /trái.*2 ngày.*nhịp tim/],
  ["đau đầu bên phải|giờ em bị tê tay trái", /115/],
  ["đau đầu bên trái|không phải bên trái mà là bên phải", /bên phải/],
  ["đau đầu bên phải|đau lan xuống cổ gáy", /phải.*cổ hoặc gáy/],
] as const)("hội thoại %s", async (path, pattern) => {
  const replies = await chat(path.split("|"), {seed:7});
  expect(replies[replies.length-1].content).toMatch(pattern);
}, 90000);

for (const side of ["trái","phải"]) {
  it.each(["đau theo nhịp tim đã 2 ngày","2 ngày nay kèm buồn nôn","sợ tiếng động và buồn nôn hơn 2 ngày"])(
    "giữ bên " + side + " và thời gian khi %s", tail => {
      const first = "đau đầu bên " + side;
      const result = localSymptomReply(first + " " + tail);
      expect(result?.content).toContain("2 ngày");
      expect(result?.content).toContain(side);
      expect(localSymptomReply(tail, {localSymptom:{site:"head", side}})?.content).toEqual(result?.content);
    });
}

it.each(["không đánh răng cũng bị","ngay cả lúc không chải răng vẫn chảy máu","kể cả khi không đánh răng cũng chảy"])(
  "nhận diện chảy máu tự phát %s", tail => {
    expect(localSymptomReply(tail, {localSymptom:{site:"gum"}})?.content).toMatch(/tự chảy máu/);
  });

it.each(["cũng có buồn nôn", "cũng có sợ ánh sáng", "không cứng cổ nhưng buồn nôn"])(
  "không báo động nhầm %s", tail => {
    const x = localSymptomReply(tail, {localSymptom:{site:"head",side:"trái"}});
    expect(x?.urgent).toBe(false);
  });

it.each(["cứng cổ", "cổ cứng", "cứng gáy", "cứng vùng gáy", "gáy bị cứng"])(
  "không bỏ sót %s", sign => {
    expect(localSymptomReply("đau đầu bên phải " + sign)?.urgent).toBe(true);
    expect(localSymptomReply(sign, {localSymptom:{site:"head"}})?.urgent).toBe(true);
  });

it.each([
  ["da chân mình bị bong tróc ở giữa các ngón chân và ngứa", /kẽ ngón chân/],
  ["đầu em nhức bên phải lan xuống cổ gáy", /phải.*cổ hoặc gáy/],
  ["da tay em bị tróc ở đầu ngón tay và rát", /đầu ngón tay.*rát/],
  ["nhức nửa đầu trái 2 ngày nay kèm buồn nôn", /trái.*2 ngày.*buồn nôn/],
])("trật tự từ %s", (q, expected) => expect(localSymptomReply(q)?.content).toMatch(expected));

it.each([
  "đầu ngón tay bị bong da và chảy mủ",
  "kẽ ngón chân bị tróc da sưng đỏ và đau",
  "tróc da tay ở đầu ngón tay vừa ngứa vừa rỉ dịch",
  "bong da chân ở gót chân rát và đỏ lan",
  "da tay bị bong tróc ở kẽ tay ngứa và có mủ",
])("nhận diện dấu hiệu cần khám da %s", q => {
  const result = localSymptomReply(q);
  expect(result?.content).toMatch(/nhiễm trùng/);
  expect(result?.urgent).toBe(true);
});

it.each([
  ["đau đầu bên trái", "cũng có buồn nôn", /buồn nôn/, /cấp cứu ngay.*đừng tự lái/],
  ["đau đầu bên phải", "cổ cứng", /115/, /migraine/],
  ["tróc da tay", "ở kẽ tay có mủ và sưng đỏ", /nhiễm trùng/, /tự bôi/],
  ["chảy máu chân răng", "dù không chải răng vẫn bị", /tự chảy máu/, /chỉ chảy khi/],
  ["chảy máu chân răng", "giờ mình sốt và dễ bầm tím", /cấp cứu/, /chải nhẹ/],
  ["đau đầu bên phải", "đột ngột đau dữ dội và buồn nôn", /115/, /migraine/],
] as const)("theo dõi %s rồi %s", async (first, second, yes, no) => {
  const [, result] = await chat([first, second], { seed:7 });
  expect(result.content).toMatch(yes);
  expect(result.content).not.toMatch(no);
},90000);

it.each(["không có mủ", "không sưng đỏ", "không rỉ dịch", "mẹ mình bị chảy mủ"])(
  "không suy diễn nhiễm trùng da khi nghe %s", text => {
    const result = localSymptomReply(text, {localSymptom:{site:"hand"}});
    expect(result?.urgent).not.toBe(true);
  });

it.each(["không chảy máu khi đánh răng", "không còn bị chảy máu", "em không đánh răng"])(
  "không xác nhận chảy máu tự phát từ %s", text => {
    const result = localSymptomReply(text, {localSymptom:{site:"gum"}});
    expect(result?.content ?? "").not.toMatch(/^Nướu tự chảy máu/);
  });

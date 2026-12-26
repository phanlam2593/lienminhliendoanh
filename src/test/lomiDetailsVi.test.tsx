import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { localSymptomReply as read } from "@/lib/lomiLocalSymptoms";

const dialogs: [string, RegExp, RegExp?][] = [
  ["da đầu ngón tay bị bong ra từng mảng", /da tay/, /đau đầu/],
  ["em bị tróc da ở kẽ ngón chân", /nấm chân/],
  ["bàn tay em bị tróc da và ngứa", /viêm da/, /Bạn có ngứa/],
  ["tróc da tay|có mụn nước li ti", /viêm da/],
  ["tróc da tay|chỉ lúc rửa chén", /rửa chén/],
  ["tróc da tay|bôi gì được", /dưỡng ẩm/, /bỏng da/i],
  ["tróc da tay|bị cả hai tay", /cả hai tay/],
  ["tróc da tay|không ngứa nhưng rát", /cảm giác rát/, /kèm ngứa/],
  ["tróc da tay|ở đầu ngón tay", /đầu ngón tay/],
  ["tróc da tay|ở đầu ngón tay|có mủ", /khám trong ngày/],
  ["bong da chân|ở kẽ ngón chân", /nấm chân/],
  ["chân răng tự nhiên chảy máu", /tự chảy máu/],
  ["cứ đánh răng là em bị chảy máu", /nha sĩ/, /Máu chỉ chảy/],
  ["chảy máu chân răng|chỉ khi đánh răng", /bàn chải mềm/],
  ["chảy máu chân răng|không đánh răng cũng chảy", /tự chảy máu/, /chỉ chảy máu/],
  ["chảy máu chân răng|có mùi hôi", /hơi thở có mùi/],
  ["chảy máu chân răng|đã một tuần rồi", /nha sĩ/],
  ["chảy máu chân răng|không sốt nhưng hay bị bầm tím", /bầm tím.*trong ngày/],
  ["đau đầu bên trái|đau theo nhịp mạch", /bên trái.*nhịp mạch/],
  ["đầu em nhức bên phải", /bên phải/],
  ["nhói ở thái dương trái", /bên trái/],
  ["đau nhói sau gáy bên phải", /vai gáy bên phải/],
  ["đau đầu bên trái|mỗi lần khoảng 2 tiếng", /bên trái.*2 tiếng/],
  ["đau đầu bên phải|cứ thức khuya là bị", /giấc ngủ/],
  ["đau đầu bên phải|không buồn nôn nhưng sợ ánh sáng", /ánh sáng/, /buồn nôn/],
  ["đau đầu bên trái|mới bị từ sáng nay", /bên trái từ sáng nay/],
  ["đau đầu bên phải|đau lan xuống cổ", /lan xuống cổ/],
  ["đau đầu bên trái|mắt trái nhìn mờ", /khám khẩn/],
  ["đau đầu bên phải|đột nhiên đau dữ dội", /115/],
  ["đau đầu bên trái|đột nhiên nhìn mờ", /115 ngay/],
];
it.each(dialogs)("Hội thoại có dấu %s", async (q, yes, no) => {
  const replies = await chat(q.split("|"), { seed: 7 });
  const text = replies[replies.length - 1].content;
  expect(text).toMatch(yes);
  expect(text).not.toMatch(/chưa đủ dữ liệu|ghi nhận thêm chi tiết/);
  if (no) expect(text).not.toMatch(no);
}, 90000);

const details: [string, string, RegExp][] = [
  ["đau đầu bên phải", "kèm nhìn mờ", /khám khẩn/],
  ["đau đầu bên trái", "mỗi cơn khoảng nửa tiếng", /nửa tiếng/],
  ["đau đầu bên trái", "sau khi thiếu ngủ", /giấc ngủ/],
  ["đau đầu bên trái", "lan xuống gáy", /lan xuống cổ/],
  ["chảy máu chân răng", "kèm bầm tím", /bầm tím/],
  ["chảy máu nướu", "kèm hôi miệng", /hơi thở/],
  ["chảy máu nướu", "không chải răng vẫn chảy", /tự chảy/],
  ["tróc da tay", "ở đầu ngón tay", /đầu ngón/],
  ["tróc da tay", "bôi kem gì", /dưỡng ẩm/],
  ["tróc da tay", "kèm đỏ lan", /khám trong ngày/],
  ["bong da chân", "ở kẽ ngón chân", /nấm chân/],
];
it.each(details)("Cùng câu và tách lượt %s / %s", (start, tail, expected) => {
  expect(read(start + " " + tail)?.content).toMatch(expected);
  expect(read(tail, read(start))?.content).toMatch(expected);
});
it.each(["mẹ tôi bị nhìn mờ", "hôm qua em bị tróc da tay", "không nhìn mờ", "đổi chủ đề", "chân phải sưng", "mình hỏi cho bạn", "bố em bị bầm tím"])(
  "Không gán sai chi tiết %s", q => {
    for (const start of ["đau đầu bên trái", "tróc da tay", "chảy máu chân răng"]) {
      expect(read(q, read(start)) ?? {}).not.toHaveProperty("focused");
    }
  });

it.each([
  ["tróc da tay", "không ngứa", /dù không ngứa/],
  ["tróc da tay", "không nổi mụn nước", /dưỡng ẩm/],
  ["đau đầu bên phải", "không buồn nôn", /chưa đủ/],
  ["đau đầu bên trái", "không sợ ánh sáng", /chưa đủ/],
  ["bong da chân", "rất ngứa", /nấm chân/],
  ["chảy máu nướu", "khi dùng chỉ nha khoa", /kẽ răng/],
  ["chảy máu nướu", "chỉ lúc dùng tăm nước", /kẽ răng/],
] as const)("Chi tiết %s / %s", (start, tail, expected) => {
  expect(read(tail, read(start))?.content).toMatch(expected);
});

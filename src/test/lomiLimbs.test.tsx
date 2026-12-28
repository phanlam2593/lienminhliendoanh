import { chat } from "./lomiChatHarness";
import { expect, it } from "vitest";
import { painSiteReply as read } from "@/lib/lomiPainSite";

const cases: [string, RegExp][] = [
  ["đau cổ chân trái", /cổ chân bên trái/],
  ["mắt cá chân bên phải bị đau", /mắt cá chân bên phải/],
  ["đau khuỷu tay trái", /khuỷu tay bên trái/],
  ["đau cùi chỏ bên phải", /khuỷu tay bên phải/],
  ["đau lòng bàn chân", /lòng bàn chân/],
  ["đau mu bàn chân trái", /mu bàn chân bên trái/],
  ["đau bắp chân trái|sưng nóng đỏ", /bắp chân bên trái.*cục máu đông/],
  ["đau bắp chân phải|khó thở", /Gọi 115 ngay/],
  ["đau gót chân trái|đau nhất lúc mới ngủ dậy", /viêm cân gan chân/],
  ["đau cổ chân|không đi được", /khám gấp/],
  ["đau ngón tay cái bên trái", /ngón tay cái bên trái/],
  ["đau ngón chân cái bên phải", /ngón chân cái bên phải/],
  ["đau đầu ngón tay út", /đầu ngón tay út/],
  ["đau cổ chân không phải cổ tay", /Đau cổ chân/],
  ["đau cổ tay trái|không phải tay mà là cổ chân phải", /cổ chân bên phải/],
  ["đau gan bàn chân", /lòng bàn chân/],
  ["đau cẳng tay trái", /cẳng tay bên trái/],
  ["đau cánh tay phải", /cánh tay bên phải/],
  ["đau sau đầu gối trái", /sau đầu gối bên trái/],
  ["đau cổ chân trái|vừa trẹo chân", /trẹo .*cổ chân bên trái/],
  ["đau khuỷu tay|mặt ngoài", /mặt ngoài/],
  ["đau bắp chân|sau khi chạy bộ", /căng cơ/],
  ["đau cẳng tay trái|bên phải", /cẳng tay bên phải/],
];
it.each(cases)("Định vị đau qua chat %s", async (q, expected) => {
  const replies = await chat(q.split("|"), {seed:7});
  expect(replies[replies.length - 1].content).toMatch(expected);
}, 90000);

it.each(["không sưng", "không đau ngực", "mẹ tôi khó thở", "sưng mắt", "sưng môi", "đau răng sưng má", "sưng cổ tay", "sưng nướu", "mắt cá chân sưng"])(
  "Không gán nhầm cho bắp chân %s", q => {
    expect(read(q, read("đau bắp chân bên trái"))?.urgent).not.toBe(true);
  });

it.each(["bé đau cổ chân", "viết thơ về đau lòng bàn chân", "đau cổ chân tiếng anh", "không đau cổ chân", "đã hết đau cổ chân", "đau bắp chân do chuột rút"])(
  "Nhường luồng khác %s", q => expect(read(q)).toBeUndefined());

it.each(["cổ chân", "gót chân", "lòng bàn chân", "mu bàn chân", "bắp chân"])(
  "Không chịu lực được sau khi đau %s", site => {
    const prev = read("đau " + site);
    expect(read("không đi được", prev)?.urgent).toBe(true);
    expect(read("không đi được", prev)?.content).toContain(site);
  });

it.each(["đi bộ 50 mét bắp chân đau phải ngồi xuống", "đau bắp chân khi vận động nghỉ thì hết", "đi chợ bắp chân đau phải dừng lại"])(
  "Giữ thẻ chuyên biệt về đau cách hồi %s", q => expect(read(q)).toBeUndefined());

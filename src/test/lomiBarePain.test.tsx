import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { painAlarmFromShorthand as alarm, painSiteReply } from "@/lib/lomiPainSite";
import { urgentOf } from "@/lib/lomiUrgent";

const cases: [string, RegExp][] = [
  ["đau bắp chân trái|chan lanh tai", /cấp cứu/],
  ["đau cổ chân|k di dc", /khám gấp/],
  ["đau cổ chân|ko đi đc", /khám gấp/],
  ["đau bắp chân|ko kho tho nhung chan sung to", /loại trừ cục máu đông/],
  ["đau bắp chân|ko sung nhung kho tho", /Gọi 115 ngay/],
  ["dau bap chan trai|ko sung nhung kho tho", /Gọi 115 ngay/],
  ["dau co chan trai|k di dc", /Nếu ý bạn.*cổ chân trái/],
  ["dau bap chan va sung mat", /có dấu/],
  ["dau co chan trai", /có dấu/],
  ["dau long ban chan", /có dấu/],
  ["đau lưng|te ca hai chan", /cấp cứu/],
  ["đau lưng|bi tieu", /cấp cứu/],
  ["dau lung te vung kin", /cấp cứu/],
  ["dau bap chan trai kho tho", /Gọi 115 ngay/],
  ["dau co chan phai k di dc", /khám gấp/],
];
it.each(cases)("Phân luồng qua chat %s", async (q, expected) => {
  const replies = await chat(q.split("|"), { seed: 7 });
  expect(replies[replies.length - 1].content).toMatch(expected);
}, 90000);

const calf = painSiteReply("đau bắp chân");
it.each(["ko sung", "k kho tho", "ko dau nguc", "chua sung", "sung mat", "sung tay", "sung dau goi", "súng", "khô thở", "me toi kho tho", "gia su kho tho", "di lam ko dc", "doi chu de", "ko sung va ko kho tho"])(
  "Không ghép nhầm %s", q => expect(alarm(q, calf)).toBeUndefined());
it.each(["k", "ko", "kh", "khg", "hk", "khong", "không"])("Phủ định và mất chức năng với %s", neg => {
  expect(alarm(neg + " di dc", calf)?.urgent).toBe(true);
  expect(alarm(neg + " sung nhung kho tho", calf)?.content).toMatch(/115/);
  expect(alarm(neg + " sung", calf)).toBeUndefined();
});
it.each(["dau bap chan va sung mat", "dau bap chan va sung moi", "dau bap chan ko sung", "dau rang va sung chan trai"])(
  "Không báo huyết khối sai %s", q => expect(urgentOf(q)?.id).not.toBe("dvt"));
it.each(["k di dc", "chan lanh tai", "sung to"])("Không mang vị trí chưa chắc chắn sang chủ đề khác %s", q => {
  expect(alarm(q, undefined, "dau co chan hay dau goi")).toBeUndefined();
  expect(alarm(q, undefined, "me toi dau bap chan")).toBeUndefined();
});

it.each(["ko sung, kho tho", "khong sung. tuc nguc", "k sung; hut hoi"])(
  "Giữ dấu ngắt sau phủ định %s", q => expect(alarm(q, calf)?.content).toMatch(/115/));
it.each(["ko sung, ko kho tho", "k sung. k dau nguc", "ko sung, me toi kho tho"])(
  "Không tự bổ sung dấu hiệu %s", q => expect(alarm(q, calf)).toBeUndefined());

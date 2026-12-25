import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { childFeverTurn, childTemperature } from "@/lib/lomiChildFever";

const paths: [string, RegExp][] = [
  ["bé 2 tháng bị ho|38,5 độ", /38,5°C.*khám ngay/],
  ["bé 2 tháng bị ho|đo được 38 độ", /38°C.*khám ngay/],
  ["bé nhà mình sốt 38,5 độ|2 tháng tuổi", /38,5°C.*khám ngay/],
  ["bé bị sốt|bé mới 6 tuần", /dưới 3 tháng.*khám ngay/],
  ["bé bị sốt|2 tháng nay", /5 ngày.*khám ngay/],
  ["bé bị sốt|2 tháng", /tuổi của bé hay thời gian/],
  ["bé 4 tháng sốt 39 độ", /3 đến 6 tháng.*39°C.*khám ngay/],
  ["bé 5 tháng sốt|39,2", /39,2°C.*khám ngay/],
  ["bé 2 tháng bị ho|37,5 độ", /37,5°C.*chưa tới/],
  ["bé 2 tháng bị ho|sốt 38 độ 5", /38,5°C/],
  ["bé 2 tuổi sốt|5 ngày rồi", /5 ngày.*khám ngay/],
  ["bé 2 tháng bị ho, bé 4 tuổi sốt|38,5 độ", /38,5°C là của ai/],
  ["bé 2 tháng bị ho, bé 4 tuổi sốt|38,5 độ|bé 2 tháng", /38,5°C.*khám ngay/],
  ["bé 2 tháng bị ho, bé 4 tuổi sốt|38,5 độ|bé 4 tuổi", /4 tuổi sốt 38,5°C/],
  ["bé 2 tháng bị ho, bé 4 tuổi sốt|bé 2 tháng đo được 38 độ", /dưới 3 tháng.*38°C/],
  ["bé 2 tháng bị ho|38 độ|giờ bỏ bú", /bỏ bú.*cấp cứu/],
];
it.each(paths)("%s",async(q,re)=>{
  const replies = await chat(q.split("|"),{seed:7});
  const response = replies[replies.length-1].content;
  expect(response).toMatch(re);
  expect(response).not.toMatch(/Sốt ở người lớn|Ra là vậy|chưa đủ dữ liệu/);
},90000);
it.each(["38 độ 5","38,5 độ","38 độ rưỡi","38.5°C","38,5","đo được 38,5 độ","38,50 °C","38 rưỡi","38.5 C"])("đọc %s",s=>{
  expect(childTemperature(s)).toBe(38.5);
});
it.each(["38 tuổi","38 ngày","38 kg","38 tuần","uống 38 ml","nước 38 độ","phòng 38 độ","38 độ F","sốt 38 độ kèm co giật","mẹ tôi sốt 38 độ","con 2 tháng nay ho"])("không suy diễn %s",q=>{
  expect(childFeverTurn(q,{patient:"bé 2 tháng",sx:["cough"]})).toBeUndefined();
});
it.each(["bé 2 tháng","bé 6 tuần","bé 12 tuần","bé sơ sinh"])("ngưỡng 38°C cho %s",patient=>{
  expect(childFeverTurn("38 độ",{patient})?.content).toMatch(/^⚠️/);
  expect(childFeverTurn("37,9 độ",{patient})?.content).not.toMatch(/^⚠️/);
});
it.each(["bé 3 tháng","bé 4 tháng","bé 6 tháng","bé 13 tuần"])("ngưỡng 39°C cho %s",patient=>{
  expect(childFeverTurn("39 độ",{patient})?.content).toMatch(/^⚠️/);
  expect(childFeverTurn("38,9 độ",{patient})?.content).not.toMatch(/^⚠️/);
});

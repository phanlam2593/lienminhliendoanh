import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { readingFollow, vitalAsk } from "@/lib/lomiVitals";

const cases: [string, RegExp][] = [
  ["đường huyết sau ăn 2 giờ là 8,2 mmol/L", /sau ăn .*8,2 mmol\/L/],
  ["đường huyết nhịn ăn 8 tiếng là 6,3", /lúc đói.*6,3 mmol\/L.*tiền tiểu đường/],
  ["đường huyết của mẹ 65 tuổi là 110 mg/dL", /110 mg\/dL/],
  ["đường huyết 7,2|lúc đói", /lúc đói.*7,2 mmol\/L.*tiểu đường/],
  ["đường huyết 7,2|sau ăn 2 tiếng", /sau ăn .*7,2 mmol\/L/],
  ["đường huyết 7,2|đo lại còn 6,1", /6,1 mmol\/L/],
  ["đường huyết 25|đơn vị mmol/l", /25 mmol\/L/],
  ["huyết áp 138/87|đo ở nhà", /138\/87 mmHg.*135\/85/],
  ["huyết áp 150/95|đo lại còn 125/80", /125\/80 mmHg/],
  ["huyết áp 150/95|125/80", /125\/80 mmHg/],
  ["huyết áp 180/120|đau ngực", /cấp cứu.*115/],
  ["huyết áp 150/95 đo lại 120/80", /từng lần đo/],
  ["huyết áp 80/120", /kiểm tra lại/],
  ["đường huyết 45 mmol/l", /45 mmol\/L.*810 mg\/dL/],
  ["đường huyết 3,9 mg/dL", /3,9 mg\/dL.*hạ đường huyết/],
  ["đường huyết 5,65 mmol/L", /5,65 mmol\/L/],
];
it.each(cases)("Đọc chỉ số trong hội thoại %s", async (q, expected) => {
  const replies = await chat(q.split("|"), { seed: 7 });
  expect(replies[replies.length - 1].content).toMatch(expected);
}, 90000);

it.each([
  ["duong huyet sau an 120 phut 8,1", /8,1 mmol\/L/],
  ["đường huyết sau ăn 2 tiếng", /gửi riêng/],
  ["đường huyết lúc 07:30 là 110mg/dL", /110 mg\/dL/],
  ["đường huyết 7 không phải lúc đói", /đo lúc nào/],
  ["đường huyết nhịn ăn 3 tiếng 7", /đo lúc nào/],
  ["đường huyết 1 g/L", /kiểm tra lại/],
  ["đường huyết 120 mg/L", /kiểm tra lại/],
  ["đường huyết 4,2 và 5,2", /gửi riêng/],
  ["HbA1c 48 mmol/mol", /kiểm tra lại/],
  ["đường huyết 6,1 sau ăn", /sau ăn .*6,1/],
] as const)("Tách kết quả %s", (q, expected) => {
  expect(vitalAsk(q)?.text).toMatch(expected);
});

it.each(["đau khi đói", "đo lại sau 2 giờ", "mẹ tôi đo lại còn 6", "sau ăn đau bụng", "125/80"])(
  "Không gán tiếp số đo đường huyết cho %s", q => {
    expect(readingFollow(q, {kind: "glucose", value: 7, timing: ""})).toBeNull();
  });

it("Giữ yêu cầu xác nhận đơn vị khi người dùng chỉ bổ sung thời điểm", () => {
  const reading = vitalAsk("đường huyết 1 g/L")!.reading!;
  expect(readingFollow("lúc đói", reading)?.text).toMatch(/xác nhận lại đơn vị/);
});

import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { correctedSide, healthAnswer, type HealthQuestion } from "@/lib/lomiHealthAnswers";

const cases: [string,RegExp][] = [
  ["đi ngoài 4 lần|vẫn thành khuôn", /chưa đủ để kết luận tiêu chảy/],
  ["đi ngoài 4 lần|toàn nước", /oresol/],
  ["đi ngoài 4 lần|lỏng", /mất nước/],
  ["đi ngoài 4 lần|lỏng|không", /khám gấp/],
  ["đi ngoài 4 lần|lỏng|vẫn uống được|có", /Tiểu ít.*khám gấp/],
  ["đi ngoài 4 lần|có|vẫn thành khuôn", /chưa đủ để kết luận/],
  ["nghẹt mũi|chỉ bên trái|luân phiên", /luân phiên hai bên/],
  ["nghẹt mũi|chỉ bên trái|cố định", /cố định một bên/],
  ["nghẹt mũi|chỉ bên trái|nhầm bên phải", /nghẹt mũi bên phải/],
  ["nghẹt mũi|nước mũi màu xanh|không", /chưa thấy đau/],
  ["nghẹt mũi|nước mũi màu xanh|có", /viêm xoang/],
  ["chảy máu chân răng|chỉ khi đánh răng", /nha sĩ/],
  ["chảy máu chân răng|tự chảy", /khám sớm/],
  ["tiểu buốt|không", /chưa ghi nhận sốt/],
  ["tiểu buốt|có", /khám ngay trong ngày/],
  ["tiểu buốt|có|cả hai", /cả sốt và đau hông lưng/],
  ["tiểu buốt|có|đau lưng", /khám ngay trong ngày/],
  ["tiểu nhiều|có", /khát nhiều, buốt khi tiểu hay cả hai/],
  ["tiểu nhiều|có|cả hai", /vừa khát nhiều vừa tiểu buốt/],
  ["tiểu nhiều|có|khát nước liên tục", /đường huyết/],
  ["nước tiểu có bọt|thỉnh thoảng", /chỉ xuất hiện thỉnh thoảng/],
  ["nước tiểu có bọt|lần nào cũng có", /xét nghiệm protein/],
  ["ho có đờm|màu vàng|2 ngày", /2 ngày/],
  ["tiêu chảy|không có máu|vẫn uống được", /tiểu ít hơn/],
  ["đau đầu bên trái|nhầm bên phải", /bên phải/],
  ["đau đầu bên phải|à mình nói nhầm, bên trái mới đúng", /bên trái/],
  ["đau gối trái|nhầm bên phải", /bên phải/],
  ["đau đầu bên trái|đột ngột|có", /115/],
  ["đau đầu bên trái|từ từ|có", /migraine/],
  ["đau đầu bên trái|từ từ|không", /ghi lại/],
  ["đau đầu bên trái|nhầm bên phải|có", /migraine/],
  ["tróc da tay|có|có ngứa", /viêm da/],
  ["tróc da tay|không", /dưỡng/],
  ["chảy máu chân răng|cả hai", /lúc nghỉ/],
  ["chảy máu chân răng|có|tự chảy", /khám sớm/],
  ["tróc da tay|có ngứa", /viêm da/],
  ["tiểu buốt|không, giờ đau đầu bên trái", /đau đầu|migraine/i],
  ["đi ngoài 4 lần|đi ngoài ra máu", /cấp cứu|khám/],
  ["tiểu buốt|có máu", /gấp trong ngày/],
];
it.each(cases)("%s", async (q,re) => {
  const turns = await chat(q.split("|"), {seed:7});
  const answer = turns[turns.length-1].content;
  expect(answer).toMatch(re);
  expect(answer).not.toMatch(/chưa đủ dữ liệu|chưa được học|chưa biết cái này/);
},90000);

const questions: HealthQuestion[] = ["headPeak","headFeatures","gumTrigger","handFeatures","stool","hydration","urineOutput","nasalSide","facePressure","urinaryWarning","thirstOrPain","foam","whichWarning","whichUrinary"];
it.each(questions)("không giữ câu cũ khi đổi ý hoặc có cảnh báo (%s)", key => {
  for (const q of ["không, đau ngực", "có máu", "có khó thở", "không tiểu được", "mẹ em bị sốt", "chóng mặt", "lỏng khớp gối", "có nên uống thuốc", "xem tarot", "không phải, đau đầu bên trái"])
    expect(healthAnswer(q,key), q).toBeUndefined();
});
it.each(["phải làm sao", "nhầm bên phải, đau ngực", "không phải bên trái", "mình đau chân phải", "bên phải làm gì"])("giữ nguyên %s", q=>{
  expect(correctedSide(q)).toBe(q);
});
it.each(["phân lỏng","toàn nước","lỏng như nước","dạ lỏng ạ"])("dạng phân %s",q=>{
  expect(healthAnswer(q,"stool")?.healthQuestion).toBe("hydration");
  expect(healthAnswer(q,"foam")).toBeUndefined();
});

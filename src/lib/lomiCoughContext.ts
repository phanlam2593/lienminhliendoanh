import { dropNegated } from "./viMatch";
import { switchesPatient } from "./lomiSymptomContext";

type Previous = { patient?: string; sx?: string[]; med?: { id: string } };

// Chỉ lấy dấu hiệu từ lời người dùng. Các ví dụ trong thẻ tư vấn
// (dị ứng, thuốc, khó thở...) không phải triệu chứng họ đã xác nhận.
export function activeSigns(raw: string) {
  return dropNegated(raw.normalize("NFC").toLowerCase())
    .replace(/(?:^|[ ,])(?:không|chưa|ko|k) (?:hề |bị |có |còn |thấy |kèm )*(?:khó thở|thở khò khè|khò khè|sốt|ho ra máu|(?:ra |lẫn |dính |vệt )*(?:tí |ít |chút )?máu|dị ứng|nổi mẩn|ngứa|sưng môi)(?= |[,.!?]|$)/g," ")
    .replace(/[^\p{L}\p{N}]+/gu," ").trim();
}

export function coughDetail(raw: string, prev?: Previous) {
  const t = activeSigns(raw);
  const prior = !switchesPatient(raw.toLowerCase(), prev?.patient) && (prev?.med?.id === "ho" || prev?.sx?.some(id => ["cough","phlegm"].includes(id)));
  const sputum = /(?:^| )(?:đờm|đàm(?! phán| thoại| đạo))(?= |$)/.test(t);
  const cough = prior || sputum || /(?:^| )ho (?:khan|về đêm|nhiều)/.test(t);
  const reply = (content: string, sx: string[]) => ({
    content, sx, label: sx.includes("sorethroat") ? "đau họng" : "ho",
    med: sx.includes("cough") ? { id: "ho", aspect: "care" as const } : undefined,
  });
  if (/dịch sang|viết bài|con mèo|con chó|năm ngoái|hồi nhỏ/.test(t)) return;
  if (cough && !/răng|nướu|lợi|mũi|kinh nguyệt|tiểu|đại tiện|đi ngoài|phân |nôn|ói|vết thương/.test(t)
      && (sputum || prior && /^(?:giờ |còn |thấy |cũng |mới |có |bị |hơi |ho |khạc )*(?:lẫn|dính|có|ra|thấy|vệt|máu)/.test(t))
      && /(?:^| )(?:lẫn|dính|có|ra|thấy|vệt) (?:một |vài |tí |ít |chút |vệt |sợi |tia )*máu(?= |$)/.test(t))
    return reply("🚨 Nếu bạn ho hoặc khạc ra **đờm lẫn máu**, cần đi khám khẩn ngay cả khi chỉ có vài vệt. Nếu máu nhiều hơn vài vệt, kèm khó thở, đau ngực, tim đập nhanh hoặc choáng, **gọi 115 ngay**. Không tự lái xe.", ["bloodcough"]);
  if (prior && !t && /(?:không|chưa|ko|k) (?:bị )?khó thở/.test(raw.toLowerCase()))
    return reply("Bạn cho biết hiện không khó thở. Bạn ho bao lâu rồi? Nên đi khám nếu ho kéo dài hơn 3 tuần, nặng lên nhanh hoặc kèm sụt cân. Nếu xuất hiện khó thở, đau ngực hoặc ho ra máu, cần khám khẩn.", ["cough"]);
  if (/đau ngực|khó thở|tím tái|ngất|sưng môi|sưng lưỡi|không nuốt|máu|lơ mơ/.test(t)) return;
  if (/nuốt (?:nước bọt|nước miếng) (?:cũng |là |thấy |bị |rất )*đau|đau (?:họng )?khi nuốt (?:nước bọt|nước miếng)/.test(t))
    return reply("**Đau khi nuốt nước bọt** có thể do họng bị kích ứng hoặc viêm. Nếu vẫn nuốt được, thử uống từng ngụm nước và ăn mềm. Khám sớm nếu đau tăng hoặc sốt cao. Nếu không nuốt được nước bọt, chảy dãi hay khó thở, gọi 115 ngay.", ["sorethroat"]);
  if (!cough) return;
  if (prior && /^(?:giờ |còn |bị |thở |hơi |nghe )*khò khè(?: nữa)?$/.test(t))
    return reply("⚠️ **Ho kèm thở khò khè** có thể do đường thở bị hẹp. Bạn nên đi khám trong ngày. Nếu thở gắng sức, không nói được trọn câu hoặc môi tím, gọi 115 ngay.", ["cough","wheeze"]);
  if (/thuốc|màu da|nước mũi|nước tiểu|phân |mắt|mũi|ăn gì|uống gì|kiêng|em bé|sơ sinh|trẻ|sốt|đau|sụt cân/.test(t)) return;
  const color = t.match(/(?:^| )(vàng xanh|xanh vàng|vàng|xanh|trắng|trong)(?: đặc| loãng)?(?: rồi| nữa)?$/)?.[1];
  const colorFollow = prior && prev?.sx?.includes("phlegm") && /^(?:màu |hơi |có màu |nó |chỉ |thì )*(?:xanh|vàng|trắng|trong)(?: đặc| loãng)?(?: rồi| nữa)?$/.test(t);
  if (color && colorFollow && prev?.sx?.some(id => id === "runny" || id === "stuffy"))
    return reply("Bạn đang nói đến màu của đờm khi ho hay dịch mũi?", prev.sx);
  if (color && (sputum || colorFollow))
    return reply("Bạn mô tả **đờm " + color + "**. Màu đờm riêng lẻ chưa đủ để xác định nguyên nhân hay quyết định dùng kháng sinh. Hãy uống đủ nước và tránh khói thuốc. Khám nếu ho kéo dài hơn 3 tuần. Nếu có máu, đau ngực hoặc khó thở, cần khám khẩn. Bạn ho bao lâu rồi?", ["cough","phlegm"]);
  if (prior && /^(?:nên |đi |mình |em |cần )*khám (?:ở |khoa )*(?:đâu|nào|gì)(?: ạ)?$/.test(t))
    return reply("Bạn có thể khám **nội tổng quát hoặc hô hấp** để tìm nguyên nhân ho. Nếu ho ra máu, khó thở hoặc đau ngực, hãy đi khám khẩn.", ["cough"]);
  if (prior && /(?:nằm xuống|khi nằm) (?:là |lại |hay |thì )*ho/.test(t))
    return reply("**Ho khi nằm** có thể liên quan đến dịch mũi chảy xuống họng hoặc trào ngược. Bạn có nghẹt mũi, ợ chua hay khò khè không? Nếu ho kéo dài hơn 3 tuần, nên đi khám. Nếu khó thở khi nằm, cần khám khẩn.", ["cough"]);
}

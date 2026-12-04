// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiTriage — 04/12: khung trả lời cho câu SỨC KHOẺ mà Lomi chưa có thẻ kiểm chứng riêng.
// Trước đây những câu này (móng có sọc dọc, lưỡi có mảng trắng, thức giấc lúc 3 giờ sáng…) nhận "Lomi chưa biết cái này nữa 🙈".
// Giờ: KHÔNG đoán bệnh, không nêu thuốc — chỉ những điều chung, đúng cho mọi triệu chứng: ghi lại diễn tiến, khi nào nên khám,
// khám chuyên khoa nào (theo vùng cơ thể người hỏi nhắc tới), dấu hiệu phải đi ngay. Đây là kiến thức điều hướng phổ thông,
// không phải nội dung bệnh — nội dung bệnh vẫn chỉ lấy từ thẻ có nguồn (CLAUDE.md quy tắc 22).
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { VN } from "@/lib/viMatch";
import { normalizeVi } from "@/lib/lomiFaq";

const AREAS: [RegExp, string, string][] = [
  [VN(/\b(trẻ|bé|con tôi|con mình|con em|con tui|em bé|cháu bé|\d+ tuổi)\b/), "Nhi", "bác sĩ nhi"],
  [VN(/\b(kinh nguyệt|kỳ kinh|kì kinh|mang thai|có bầu|bầu bí|sau sinh|mới sinh|âm đạo|khí hư)\b/), "Sản phụ khoa", "bác sĩ sản phụ khoa"],
  [VN(/\b(tai|ù tai|mũi|họng|cổ họng|khàn tiếng|xoang|amidan|nghẹt mũi|chảy máu cam|đờm)\b/), "Tai Mũi Họng", "bác sĩ tai mũi họng"],
  [VN(/\b(mắt|mí mắt|thị lực|nhìn mờ|chảy nước mắt|cộm)\b/), "Mắt", "bác sĩ mắt"],
  [VN(/\b(răng|lợi|nướu|hàm|lưỡi|nhiệt miệng|hôi miệng|miệng)\b/), "Răng Hàm Mặt", "nha sĩ / bác sĩ răng hàm mặt"],
  [VN(/\b(da|da đầu|tóc|móng|mụn|ngứa|mẩn|nổi mề đay|vảy|nốt ruồi|bong tróc|nứt da)\b/), "Da liễu", "bác sĩ da liễu"],
  [VN(/\b(tim|ngực|hồi hộp|đánh trống ngực|huyết áp|tim đập)\b/), "Tim mạch", "bác sĩ tim mạch"],
  [VN(/\b(bụng|dạ dày|bao tử|ợ|ợ hơi|ợ chua|đi ngoài|phân|táo bón|tiêu chảy|đầy hơi|buồn nôn|nấc|ruột)\b/), "Tiêu hoá", "bác sĩ tiêu hoá"],
  [VN(/\b(tiểu|nước tiểu|bàng quang|thận)\b/), "Thận – Tiết niệu", "bác sĩ thận – tiết niệu"],
  [VN(/\b(khớp|lưng|cổ|vai|gót|gót chân|đầu gối|cổ tay|chuột rút|bắp chân|cột sống|xương)\b/), "Cơ xương khớp", "bác sĩ cơ xương khớp"],
  [VN(/\b(đầu|đau đầu|tê|chóng mặt|hoa mắt|run tay|giật|ngủ|mất ngủ|thức dậy|trí nhớ|hay quên)\b/), "Thần kinh", "bác sĩ thần kinh (hoặc nội tổng quát)"],
];

/** Có vẻ là câu hỏi / kể triệu chứng sức khoẻ của người hoặc người thân (dùng kèm bộ phân loại, không dùng một mình). */
export function healthishAsk(raw: string): boolean {
  const n = ` ${normalizeVi(raw)} `;
  return AREAS.some(([re]) => re.test(n)) || VN(/\b(bị|đau|nhức|sưng|sốt|ho|mệt|triệu chứng|có sao không|có nguy hiểm|có bình thường|khám)\b/).test(n);
}

export function healthTriage(raw: string): string {
  const n = ` ${normalizeVi(raw)} `;
  const area = AREAS.find(([re]) => re.test(n));
  const where = area ? `khoa **${area[1]}**` : "bác sĩ **nội tổng quát** (rồi bác sĩ sẽ chuyển chuyên khoa nếu cần)";
  return [
    "🩺 Chuyện này Lomi **chưa có thẻ kiểm chứng riêng** nên không đoán bệnh giúp được — nhưng đây là những điều nên làm:",
    "",
    "• **Ghi lại** vài ngày: bắt đầu khi nào, lúc nào nặng hơn / đỡ hơn, có kèm gì khác (sốt, đau, sụt cân, mệt…), đang dùng thuốc gì",
    "• **Đỡ dần, không kèm gì lạ** thì có thể theo dõi thêm, nghỉ ngơi, ăn ngủ điều độ, uống đủ nước",
    `• **Kéo dài quá 1–2 tuần, lặp lại nhiều lần hoặc nặng dần** → đi khám ${where}`,
    "• **Đi khám ngay / gọi 115** nếu có: khó thở, đau ngực, đau dữ dội, sốt cao không hạ, chảy máu nhiều, lơ mơ, yếu liệt hay nói khó đột ngột",
    "",
    "Bạn kể thêm (bao lâu rồi, kèm dấu hiệu gì) thì Lomi xem có thẻ nào gần giống không nha.",
  ].join("\n");
}

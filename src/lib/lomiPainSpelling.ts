// Chỉ khôi phục những cụm nằm trong ngữ pháp cảnh báo. Không dùng để
// đoán chủ đề hay trả lời câu không dấu thông thường.
const phrases = [
  "đau bắp chân", "đau cổ chân", "đau gót chân", "đau đầu gối", "đau gối",
  "đau cánh tay", "đau lưng", "đau thắt lưng", "đau lòng bàn chân",
  "bắp chân", "bàn chân", "bàn tay", "chân", "tay", "trái", "phải", "bên",
  "mất cảm giác", "lạnh tái", "tái lạnh", "lạnh ngắt", "biến dạng",
  "tê", "yếu", "cả", "hai", "2", "vùng kín", "bí tiểu", "đi tiểu",
  "khó thở", "hụt hơi", "đau ngực", "tức ngực", "thở không nổi",
  "đi lại", "đi", "đứng", "đứng lên", "chịu lực", "chống chân", "bước",
  "đặt chân xuống đất", "được", "nổi", "thể", "sưng", "sưng mắt",
  "sưng mặt", "sưng môi", "sưng nướu", "đau răng", "sưng tay", "sưng đầu gối",
  "nóng đỏ", "sưng nóng", "đỏ", "to", "nhiều", "sốt", "không", "chưa",
  "bị", "có", "nhưng", "và", "kèm", "thêm", "giờ", "bây giờ", "tự nhiên",
  "đột nhiên", "thấy", "em", "mình", "tôi", "ở", "rồi", "quá", "ạ",
];
const bare = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
const forms = new Map(phrases.map(p => [bare(p), p]));
for (const alias of ["k", "ko", "kh", "khg", "hk", "khong"]) forms.set(alias, "không");
for (const alias of ["dc", "duoc"]) forms.set(alias, "được");
const maxWords = Math.max(...phrases.map(p => p.split(" ").length));

export function painSpelling(input: string): string | undefined {
  const text = input.toLowerCase().normalize("NFC").trim();
  const words = text.match(/[\p{L}\p{N}]+/gu);
  if (!words || words.length > 24) return;
  // Giữ ranh giới phủ định trong “ko sung, kho tho”.
  const parts = text.split(/[,;.!?…]+/).map(p => p.trim()).filter(Boolean);
  if (parts.length > 1) {
    const parsed = parts.map(painSpelling);
    return parsed.every(Boolean) ? parsed.join(", nhưng ") : undefined;
  }
  const out: string[] = [];
  for (let i = 0; i < words.length;) {
    let size = Math.min(maxWords, words.length - i);
    for (; size > 0; size--) {
      const chunk = words.slice(i, i + size);
      const phrase = forms.get(bare(chunk.join(" ")));
      if (!phrase) continue;
      // Không ghi đè dấu đã gõ, ví dụ “đi” khác “dì”, “súng” khác “sưng”.
      const target = phrase.split(" ");
      if (chunk.some((w, j) => w !== bare(w) && w !== target[j] && w !== "đc")) continue;
      out.push(phrase);
      break;
    }
    if (!size) return;
    i += size;
  }
  return out.join(" ");
}

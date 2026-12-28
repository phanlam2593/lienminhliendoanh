import { painSpelling } from "./lomiPainSpelling";
// ─────────────────────────────────────────────────────────────────────────────
// TÌNH HUỐNG KHẨN CẤP (15/10, audit sức khoẻ) — chạy trên máy, không gọi AI.
//
// Lỗi cần sửa (chạy thử thật qua khung chat): câu KỂ một tình huống cấp cứu bị các lớp đứng trước khối sức khoẻ bắt mất —
//   "con a uống nhầm thuốc tẩy" / "đứt tay chảy máu nhiều quá" → "chưa hiểu ý"
//   "bà bầu bị ra máu"            → "Chúc mừng nha! Được mấy tháng rồi?"
//   "con a bị đuối nước", "bé bị bỏng nước sôi" → "Giờ sao rồi?" / "Có nặng không?"
//   "ăn tôm xong sưng môi khó thở" → hỏi "bị bao lâu rồi"
// trong khi kho kiến thức y khoa (lib/medkb) ĐÃ có thẻ sơ cứu có nguồn cho đúng các tình huống đó.
//
// File này chỉ NHẬN DIỆN tình huống và chọn thẻ; nội dung sơ cứu lấy nguyên từ thẻ có nguồn (lomiMed.renderMed).
// Câu dẫn chỉ nói việc phải làm ngay (gọi 115 / đi khám ngay) — không thêm kiến thức y khoa mới.
// Riêng "nuốt phải dị vật" (chưa có thẻ) dùng đúng hướng dẫn của NHS Healthier Together (Wessex), có ghi nguồn.
// Câu hỏi kiến thức ("bỏng có để lại sẹo không", "đuối nước là gì") không thuộc đây — để kho kiến thức trả lời như cũ.
// ─────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { VN, dropNegated } from "@/lib/viMatch";

export type Urgent = {
  id: "fall" | "bee-many" | "scorpion" | "jelly" | "poison" | "swallow" | "choke" | "drown" | "bleed" | "burn" | "anaphylaxis" | "preg" | "preeclampsia" | "hypo" | "dengue" | "dvt" | "glaucoma" | "dehydration" | "panicish" | "pmb" | "croup" | "alcohol" | "weapon" | "stroke" | "threat";
  /** Thẻ medkb có nguồn để lấy phần sơ cứu / khi nào đi cấp cứu. */
  card?: string;
  /** Phần của thẻ cần đưa: "care" (sơ cứu — thẻ sơ cứu tự kèm khi nào gọi 115) hoặc "emergency" (khi nào cần xử trí khẩn). */
  aspect?: "care" | "emergency" | "both";
  /** Câu mở đầu: việc phải làm NGAY. */
  head: string;
  /** Phần thêm sau nội dung thẻ (nguồn riêng, đường dây hỗ trợ…). */
  extra?: string;
};

// Câu hỏi KIẾN THỨC về tình huống (không phải đang xảy ra) → để kho kiến thức trả lời.
const KNOWLEDGE = VN(/\b(là gì|là sao|bao lâu (thì )?(lành|khỏi|hết)|có (để lại )?sẹo|có lây|kiêng gì|ăn gì|nên ăn|vì sao|tại sao|nguyên nhân|phòng (ngừa|tránh)|cách phòng|có di truyền|thống kê|bao nhiêu người)\b/);
// Người bị là người khác (con, mẹ, bé…) — để không nói như thể chính người gõ đang có ý làm hại mình.
const OTHER = VN(/\b(con|bé|em bé|cháu|mẹ|má|ba|bố|cha|ông|bà|vợ|chồng|anh ấy|chị ấy|em ấy|bạn (tôi|tui|mình|em|anh|a|e)|nó|người nhà|đứa nhỏ|thằng nhỏ|con nhỏ)\b/);

// 21/10 (audit bổ sung): thêm dầu hôi / dầu lửa / nhớt / nước giặt / băng phiến / cồn sát khuẩn / pin cúc áo… — trước đây
//   "bé nhà a uống dầu hôi" bị đáp "😅 kể em nghe với". (Nuốt pin / nam châm là DỊ VẬT — SWALLOW bên dưới lo, có lời dặn riêng.)
// 21/10 (đợt 3): danh sách chất độc dùng chung — lib/lomiChat.crisisReply cũng dùng (poisonIntent) để nhận Ý ĐỊNH tự hại bằng hoá chất.
// (30/10: "uống axit folic", "acid uric" là vitamin / xét nghiệm, không phải nuốt phải axit)
const POISON_SUBST = "thuốc tẩy|nước tẩy|javel|thuốc chuột|bả chuột|thuốc trừ sâu|thuốc sâu|thuốc diệt cỏ|thuốc diệt côn trùng|dung dịch diệt côn trùng|thuốc xịt côn trùng|thuốc diệt gián|thuốc diệt kiến|hoá chất|hóa chất|xăng|dầu hoả|dầu hỏa|nước rửa chén|nước lau sàn|axit(?! (?:folic|uric|amin|amino|béo|ascorbic|hyaluronic|salicylic|lactic|citric))|acid(?! (?:folic|uric|amin|amino|béo|ascorbic|hyaluronic|salicylic|lactic|citric))|thuốc tẩy bồn cầu|dầu hôi|dầu lửa|dầu nhớt|nhớt xe|nhớt|nước giặt|viên giặt|nước xả vải|nước lau kính|thuốc tẩy quần áo|băng phiến|long não|thuốc diệt muỗi|thuốc xịt muỗi|nhang muỗi|cồn 70|cồn 90|cồn y tế|cồn sát khuẩn|nước rửa tay khô|dung dịch tẩy rửa|dung dịch tẩy|chất tẩy rửa|chất tẩy|nước tẩy rửa|nước tẩy bồn cầu|tẩy bồn cầu|nước lau sàn|nước lau nhà|thuốc tẩy bồn cầu|dầu gội|nước giặt|bột giặt|cồn|nước rửa tay";
const POISON = VN(new RegExp(`\\b((uống|nuốt|ăn|hít|lỡ uống|uống nhầm|uống phải|nuốt phải|nuốt nhầm|ăn phải|hít phải)\\s+(nhầm\\s+|phải\\s+)?((một |1 )?(ít|chút|tí|xíu|ngụm|miếng|hớp)\\s+)?((chai|lọ|ly|cốc|bình|hũ|gói|can)\\s+)?(${POISON_SUBST})|ngộ độc (hoá chất|hóa chất|thuốc trừ sâu|thuốc sâu|khí|khí ga|khói|thuốc diệt cỏ|thuốc chuột))\\b`));
// Ý ĐỊNH tự hại bằng chất độc / hoá chất CHƯA xảy ra ("a muốn uống thuốc tẩy để chết", "a định uống thuốc trừ sâu cho xong") —
//   không được đáp như sự cố đã xảy ra; lib/lomiChat.crisisReply đáp lời hỗ trợ khủng hoảng.
const POISON_INTENT = VN(new RegExp(`\\b(muốn|định|tính|sẽ|sắp|chuẩn bị|chỉ muốn|thèm|quyết định) (\\S+ ){0,2}?(uống|nuốt|ăn|hít|tu|nốc) (hết |cả |nguyên |một |1 )?(chai |lọ |hộp |can |gói |bình |ly )?(${POISON_SUBST})\\b|\\b(uống|nuốt|ăn|hít|tu|nốc) (\\S+ ){0,4}?(để|cho) (chết|xong đời|chết luôn|tự tử|khỏi sống)\\b`));
export function poisonIntent(text: string): boolean {
  return POISON_INTENT.test(` ${normalizeVi(text)} `);
}
const SELF_HARM_POISON = VN(/\b(thuốc chuột|bả chuột|thuốc trừ sâu|thuốc sâu|thuốc diệt cỏ)\b/);
// 04/11: "bé ăn phải viên pin", "lỡ ngậm nuốt cục pin" — ăn / ngậm phải (có "phải / nhầm") vật không ăn được cũng là nuốt dị vật
//   (trước đây "Bé nhà tôi ăn phải viên pin" bị đáp "Nghe được đó 😄"). "ăn hạt" thường (hạt điều…) không tính — chỉ khi có "phải / nhầm".
const SWALLOW = VN(/\b((lỡ )?nuốt (phải |nhầm |mất )?(đồng xu|xu|pin|pin cúc|pin nút|cục pin|viên pin|nam châm|đinh|cây kim|kim|ghim|hạt|hột|đồ chơi|dị vật|cúc áo|nút áo|viên bi|bi|mảnh|miếng nhựa)|(lỡ )?(ăn|ngậm|nhai) (phải|nhầm) (đồng xu|xu|pin|pin cúc|pin nút|cục pin|viên pin|nam châm|đinh|cây kim|kim|ghim|đồ chơi|dị vật|cúc áo|nút áo|viên bi|bi|mảnh thuỷ tinh|mảnh thủy tinh|miếng nhựa))\b/);
// (Lời than "nghẹn ngào", "nghẹn lời", và chuyện hay bị nghẹn từ lâu không phải đang hóc.)
const CHOKE_NOT = VN(/\b(nghẹn ngào|nghẹn lời|hay bị nghẹn|thỉnh thoảng bị nghẹn|hay nghẹn)\b/);
const CHOKE = VN(/\b(bị hóc|hóc (xương|hạt|hột|dị vật|đồ chơi|kẹo|thạch|thức ăn)|mắc (xương|nghẹn)|bị nghẹn|nghẹn (thức ăn|không thở|thở không))\b/);
const DROWN = VN(/\b(đuối nước|chết đuối|ngạt nước|chìm nước|bị chìm|sặc nước (biển|hồ|sông|hồ bơi|bể bơi))\b/);
const BLEED = VN(/\b(chảy máu (nhiều|không cầm|không ngừng|không dứt|xối xả|ồ ạt|quá trời|dữ lắm|đầm đìa)|máu chảy (nhiều|không ngừng|không cầm|xối xả|ồ ạt|quá trời)|mất (nhiều|rất nhiều) máu|máu phun|chảy máu (ở )?đầu|vỡ đầu|toác đầu)\b/);
const NOSE_GUM = VN(/\b(chảy máu cam|máu cam|chân răng|nướu|lợi|kinh nguyệt|đến tháng|hành kinh|rong kinh|cường kinh|hiến máu)\b/);
// Chuyện đọc / xem ở đâu đó (tin tức, phim, truyện) — không phải đang xảy ra với người dùng.
const WEAPON = VN(/\b(cầm|cầm theo|mang theo|vác|rút|lăm lăm|có) (con )?(dao|súng|mã tấu|kiếm|dao găm|dao phay|búa|rựa|gậy sắt|tuýp sắt|axit|a xít)\b/);
const WEAPON_ACT = VN(/\b(đe doạ|đe dọa|dọa|doạ|hăm|đòi (giết|chém|đâm|xử)|xông (vào|tới)|đứng (trước|ngoài) (cửa|nhà|cổng)|trước cửa|ngoài cửa|trước cổng|rượt|đuổi (đánh|chém)|chém|đâm|tấn công|phá cửa)\b/);
const HEARSAY = VN(/\b(tin tức|đọc báo|trên báo|xem tin|bản tin|đọc tin|trên mạng|trên tivi|trong phim|xem phim|đọc truyện|trong truyện|trong game)\b/);
const BURN = VN(/\b((bị|vừa bị|mới bị|lỡ bị) (bỏng|phỏng)(?! (nắng|lưỡi))|(bỏng|phỏng) (nước sôi|nước nóng|lửa|dầu|dầu nóng|điện|hoá chất|hóa chất|axit|nặng|nồi|bô|ô bô|pô|cháy|canh nóng|cháo nóng))\b/);
// Phản vệ: theo thẻ soc-phan-ve và trang NHS "Insect bites and stings" — môi / miệng / lưỡi / họng sưng đột ngột, họng thít, khó thở.
//   (Chỉ sưng MẶT sau khi bị đốt thì NHS không xếp vào gọi cấp cứu → để mạch triệu chứng hỏi thêm.)
const SWELL_AIR = VN(/\b(sưng (lưỡi|họng|cổ họng)|lưỡi sưng|họng (sưng|thít)|thít họng)\b/);
const SWELL = VN(/\b(sưng (môi|mặt|mí|mí mắt|mắt|miệng)|phù (môi|mặt)|môi( con| bé| nó| em)? (hơi |bị |cũng )?sưng|mặt (hơi |bị )?sưng|nổi mề đay|mề đay|nổi mẩn|mẩn đỏ|phát ban|nổi ban|ngứa khắp người)\b/);
const AIRWAY = VN(/\b(ho (khan |sặc )?liên tục|ho khan|khó thở|thở khò khè|thở rít|tức ngực|khó nuốt|nghẹt thở|thở không (được|nổi)|không thở được|choáng|ngất|lơ mơ|tím tái)\b/);
const TRIGGER = VN(/\b(ong (đốt|chích)|bị (ong|kiến|côn trùng|bò cạp|rết) (đốt|chích|cắn)|ăn (tôm|cua|hải sản|đậu phộng|lạc|trứng)( \S+){0,3} (xong|vào|rồi)|sau khi (ăn|uống thuốc|tiêm)|uống thuốc (xong|vào))\b/);
const SUDDEN_LIP = VN(/\b(sưng (môi|miệng)|môi( con| bé| nó| em| của bé| của con)? (hơi |bị |cũng )?sưng)\b/); // (21/11: "môi con sưng lên") // (31/10: "giờ môi hơi sưng")
// Thai kỳ — chỉ những cách nói rõ là đang mang thai ("bầu cử", "bầu trời" không phải).
const PREG = VN(/\b(mang thai|có thai|có bầu|bà bầu|mẹ bầu|đang bầu|đang mang bầu|bầu (\d+|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mấy) (tháng|tuần)|thai (\d+|mấy) (tuần|tháng))\b/);
const PREG_URGENT = VN(/\b(ra máu|ra huyết|chảy máu|đau bụng (dữ dội|nhiều|quá|lắm|quặn|không chịu nổi)|quặn bụng|ra nước|vỡ ối|rỉ ối|thai (không|ít) (máy|đạp)|không thấy thai (máy|đạp)|không (cảm nhận|cảm thấy|thấy) (được )?(thai|con|bé|em bé) (máy|đạp|cử động)|(thai|con|bé|em bé) (máy|đạp|cử động) (ít|yếu|thưa) (hơn|hẳn|đi)|(thai|con|bé) (ít|không) (máy|đạp) (như|bằng) (thường|mọi)|thai máy ít|ít đạp|co giật|ngất)\b/);
const PE_VISION = VN(/\b(nhìn mờ|mờ mắt|hoa mắt|nhìn thấy đốm|thấy chớp sáng|nhìn đôi)\b/);
const PE_HEAD = VN(/\b(đau đầu|nhức đầu)\b/);
const PE_SWELL = VN(/\b(phù|sưng) (mặt|tay|chân|người|cả người)\b/);
const PE_RIB = VN(/\b(đau (dưới|vùng) sườn|đau thượng vị|đau trên rốn)\b/);
// Hạ đường huyết ở người đang bị tiểu đường (thẻ ha-duong-huyet).
const DIABETES = VN(/\b(tiểu đường|đái tháo đường)\b/);
const HYPO = VN(/\b(vã mồ hôi|toát mồ hôi|đổ mồ hôi lạnh|run tay|run rẩy|run người|lả đi|mệt lả|đói cồn cào|bủn rủn|lú lẫn|lơ mơ|choáng|xỉu|ngất)\b/);

const HEAD_HIT = VN(/\b(va đập đầu|va đầu|đập đầu|cụng đầu|đụng đầu|chấn thương đầu|chấn thương ở đầu|té đập đầu|ngã đập đầu|bóng đập (vào )?đầu|đập (vào )?(đầu|trán))\b/);
const HEAD_BAD = VN(/\b(nôn|ói|buồn nôn nhiều|buồn ngủ|ngủ li bì|lừ đừ|lơ mơ|li bì|lú lẫn|nói lẫn|co giật|ngất|bất tỉnh|không tỉnh|khó tỉnh|mất trí nhớ|không nhớ|đau đầu (dữ dội|tăng|ngày càng)|chảy máu tai|chảy dịch (tai|mũi)|nhìn mờ|yếu (tay|chân)|nói ngọng|đồng tử)\b/);
const FALL = VN(/\b(bị ngã|té ngã|bị té|ngã cầu thang|té cầu thang|ngã xe|té xe|trượt ngã|ngã đập|té đập)\b/);
const FALL_BAD = VN(/\b(không (đứng|ngồi|tự) dậy được|không dậy được|không đứng lên được|đập đầu|va đầu|đau (hông|lưng|cổ|háng) (dữ dội|nhiều|lắm|quá)|gãy|không cử động được|bất tỉnh|ngất|lơ mơ)\b/);
const ELDER = VN(/\b(ông|bà|ông bà|ba|bố|mẹ|má|cụ|người già|người cao tuổi|cao tuổi|lớn tuổi|[6-9]\d tuổi|1[01]\d tuổi)\b/);
const CALL = "gọi **115** ngay";
// 21/11: bị đe doạ / có người tìm tới nhà.
const THREAT = VN(/\b(nhắn (tin )?đe (doạ|dọa)|bị đe (doạ|dọa)|đe (doạ|dọa) (giết|đánh|đến|tới|tạt|xử)|doạ (giết|đánh|tạt axit|xử)|dọa (giết|đánh|tạt axit|xử)|nói sẽ (đến|tới|qua) (nhà|tận nhà)|(đang )?đập cửa|phá cửa|cạy cửa|đứng (trước|ngoài) (cổng|cửa|nhà)( \S+){0,3} (gọi tên|chửi|la|đập)|(chụp|gửi) (hình|ảnh)( chụp)? (trước|ngoài) (cổng|cửa|nhà)|rình (trước )?nhà)\b/);
// 20/11: dấu hiệu đột quỵ (FAST — mặt, tay chân, lời nói).
// 21/11 (bộ 50 đoạn, #41): "đột nhiên nói chuyện không rõ chữ", "một bên mặt ba bị xệ xuống, tay phải cũng yếu hẳn".
const STROKE = VN(/\b((đột nhiên|tự nhiên|bỗng|bỗng dưng|tự dưng)( \S+){0,3} nói( chuyện)? (không rõ|khó|ngọng|lắp|líu|đớ|không ra tiếng)|(một|1) bên mặt( \S+){0,3} (xệ|méo|lệch|tê|yếu|liệt)|tay (phải|trái)( \S+){0,2} (yếu|tê|liệt) (hẳn|đi|hơn|bất thường)|(tê|yếu|liệt|xệ|bị té|bị te) (nửa|một bên|1 bên) (mặt|người|thân)|(tê|yếu|liệt) (một|1) bên (tay|chân)|(một|1) bên (tay|chân|người)( \S+){0,2} (yếu|tê|liệt)( hẳn| đi)?( \S+){0,4} (nói khó|nói ngọng|nói không rõ|méo|xệ)|yếu nửa người|liệt nửa người|tê nửa người|liệt mặt|méo miệng|méo mặt|lệch miệng|miệng (bị |hơi |tự nhiên )?(lệch|méo|xệ))\b/);
// 18/10 (audit F, P0): đang sốt xuất huyết mà kể DẤU HIỆU CẢNH BÁO (NHS "Dengue", rà soát 13/08/2026: đau bụng dữ dội, nôn nhiều lần,
//   thở nhanh, chảy máu chân răng / mũi, rất mệt, bồn chồn, nôn / phân có máu → đi cấp cứu). Trước đây "sốt xuất huyết ngày thứ 4 đau bụng,
//   chảy máu chân răng" bị chọn nhầm thẻ viêm nướu ("chảy máu chân răng" là một tên của thẻ đó) rồi rơi vào nhánh hỏi thêm.
//   Chỉ khi câu NÊU RÕ sốt xuất huyết; hỏi kiến thức ("sốt xuất huyết là bệnh gì") đã bị KNOWLEDGE loại từ trước.
const DENGUE = VN(/\b(sốt xuất huyết|sxh|dengue)\b/);
// (review F1) "năm ngoái bị sốt xuất huyết, chảy máu cam, giờ khỏi rồi" là chuyện đã qua.
const DENGUE_PAST = VN(/\b(năm ngoái|năm trước|hồi trước|lúc trước|trước đây|hồi nhỏ|đã khỏi|khỏi rồi|khỏi hẳn|hết bệnh|từng bị)\b/);
// Có người / thời điểm cụ thể đang bị → nói như tình huống đang xảy ra; không có → câu hỏi chung.
const DENGUE_NOW = VN(/\b(đang|giờ|bây giờ|hôm nay|tối nay|sáng nay|ngày (thứ )?\d+|tôi|tui|mình|em|anh|chị|con|bé|cháu|vợ|chồng|mẹ|má|ba|bố|ông|bà|nó|hàng xóm|bạn)\b/);
// Dấu hiệu bị PHỦ ĐỊNH ("không chảy máu chân răng", "không đau bụng") thì không tính.
function dengueWarnAsserted(n: string): boolean {
  let off = 0;
  for (;;) {
    const m = n.slice(off).match(DENGUE_WARN);
    if (!m || m.index === undefined) return false;
    const idx = off + m.index;
    if (!VN(/\b(không|ko|chưa|hết|không còn|không bị|không có)\s*$/).test(n.slice(0, idx))) return true;
    off = idx + m[0].length;
  }
}
const DENGUE_WARN = VN(/\b(đau bụng (dữ dội|nhiều|quá|lắm|quặn)|quặn bụng|nôn (nhiều|liên tục|hoài|ra máu)|ói (nhiều|liên tục|ra máu)|chảy máu (chân răng|nướu|lợi|mũi|cam)|máu cam|thở (nhanh|gấp)|li bì|lừ đừ|mệt lả|rất mệt|bồn chồn|vật vã|phân (có máu|đen)|đi (ngoài|cầu) ra máu)\b/);

const MENOPAUSE = VN(/\b(mãn kinh|tắt kinh|hết kinh|dứt kinh)\b/);
const PMB_BLEED = VN(/\b(ra máu|ra huyết|chảy máu|có kinh lại|thấy kinh lại|ra kinh lại|ra máu lại|rỉ máu|ra dịch lẫn máu)\b/);
const CROUP = VN(/\b(ho ông ổng|ho ong ổng|ho như chó sủa|ho như hải cẩu|ho sủa|ho tiếng chó sủa|ho khan ông ổng)\b/);
const CROUP_RASP = VN(/\b(thở rít|thở khò khè rít|rít khi hít vào|thở ra tiếng rít)\b/);
const KID = VN(/\b(bé|con|cháu|em bé|trẻ|đứa nhỏ|thằng nhỏ|con nhỏ|con gái|con trai|bé nhà)\b/);
const CROUP_BAD = VN(/\b(khó thở (nhiều|lắm|quá|dữ)|thở rất khó|thở không nổi|không thở được|vật lộn để thở|tím|tái xanh|tái mét|xám|li bì|lừ đừ|khó đánh thức|không tỉnh|mềm oặt|mềm nhũn|chảy dãi|chảy nước dãi|khó nuốt|không nuốt được|rút lõm ngực|lõm ngực)\b/);
const STING = VN(/\b(ong (đốt|chích|cắn)|bị ong|ong vò vẽ|ong bắp cày|ong đất|ong vàng|côn trùng đốt|kiến ba khoang|bị đốt)\b/);
// 06/12: ong đốt NHIỀU vết / cả đàn, hoặc bị đốt kèm dấu hiệu toàn thân — Mayo "Bee sting": "multiple stings or an allergic reaction may be a
//   medical emergency"; UCSD "Insect stings": đốt trong miệng, mũi, họng → cấp cứu.
const BEE = VN(/\b(ong (đốt|chích|cắn)|bị ong|ong vò vẽ|ong bắp cày|ong đất|ong vàng|ong mật|tổ ong|đàn ong|bầy ong)\b/);
const BEE_MANY = VN(/\b(\d{1,3}|năm|sáu|bảy|tám|chín|mười|chục|vài chục|hàng chục|cả chục|nhiều) (vết|nốt|mũi|chỗ|phát|con)|cả (đàn|tổ|bầy)|đàn ong|bầy ong|ong (bu|vây|rượt|đuổi|tấn công)|bị (đốt|chích) (khắp|nhiều chỗ|liên tục)\b/);
const BEE_SYS = VN(/\b(chóng mặt|choáng|xây xẩm|buồn nôn|nôn|ói|mệt lả|ngất|xỉu|lơ mơ|khó thở|thở khò khè|tức ngực|tim đập nhanh|vã mồ hôi|tiểu (ít|sẫm|đỏ|ra máu))\b/);
const BEE_MOUTH = VN(/\b(ong|côn trùng)( \S+){0,3} (đốt|chích|cắn) (vào |trong |ở )?(miệng|lưỡi|họng|cổ họng|trong mũi)\b/);
const SCORPION = VN(/\b(bọ cạp|bò cạp)( \S+){0,3} (đốt|chích|cắn)|bị (bọ cạp|bò cạp)\b/);
const JELLY = VN(/\b(sứa)( \S+){0,3} (đốt|chích|cắn)|bị sứa\b/);
const JELLY_BAD = VN(/\b(khó thở|đau ngực|tức ngực|đau bụng dữ|vã mồ hôi|choáng|ngất|lơ mơ|co giật|tim đập (nhanh|loạn))\b/);
const STING_WIDE = VN(/\b(khắp người|toàn thân|cả người|nhiều chỗ|khắp mình|lan rộng)\b/);
// 21/10 (QA V2): huyết khối, tăng nhãn áp cấp, mất nước, cơn lo kèm tim đập nhanh.
const CALF = VN(/\b(bắp chân|cẳng chân|bắp chuối|bắp vế|một bên chân|một chân|chân trái|chân phải)\b/);
// Một câu có thể kể nhiều vị trí. Chỉ loại dấu hiệu đã gắn rõ với
// bộ phận khác, giữ phần còn lại để không che mất cảnh báo ở chân.
// Giữ dấu để phân biệt “má” với “mà”, “môi” với “mới”, “tai” với “tại”.
const unrelated = "(?:mí mắt|mắt|mặt|môi|má|lưỡi|nướu|lợi|răng|tai|mũi|họng|bụng|cổ tay|bàn tay|ngón tay|tay|đầu gối|khuỷu tay)";
const sign = "(?:sưng|phù|đau|nhức|nóng đỏ)";
const elsewhere = new RegExp("(?:^| )(?:" + sign + " (?:ở |vùng )?" + unrelated +
  "|" + unrelated + " (?:bên trái |bên phải )?(?:bị )?" + sign + ")(?= |$)", "gu");
function calfAlarm(text: string) {
  const active = dropNegated(painSpelling(text) ?? text.toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, " ");
  const n = " " + normalizeVi(active.replace(/mắt cá chân/g, "cổ chân").replace(elsewhere, " ")) + " ";
  if (!CALF.test(n)) return false;
  const pain = CALF_PAIN.test(n);
  const swelling = CALF_SWELL.test(n);
  return (pain && swelling) || ((pain || swelling) && LONG_SIT.test(n));
}
const CALF_PAIN = VN(/\b(đau|nhức|căng tức|chuột rút)\b/);
const CALF_SWELL = VN(/\b(sưng|phù|nóng đỏ|đỏ lên|to hơn)\b/);
const LONG_SIT = VN(/\b(chuyến bay|bay dài|đi máy bay|ngồi lâu|ngồi xe lâu|nằm lâu|sau mổ|sau phẫu thuật|bó bột|ngồi suốt)\b/);
const EYE_PAIN = VN(/\b(đau mắt|nhức mắt|mắt đau|mắt nhức)( \S+){0,2} (dữ dội|nhiều|quá|đột ngột|kinh khủng|lắm)|(đau|nhức) (dữ dội|đột ngột)( \S+){0,2} (mắt|hốc mắt)\b/);
const EYE_HALO = VN(/\b(quầng sáng|vòng sáng|quầng (màu|cầu vồng)|thấy quầng)\b/);
const EYE_RED = VN(/\b(mắt đỏ|đỏ mắt|đỏ cả mắt)\b/);
const EYE_BLUR = VN(/\b(nhìn mờ|mờ mắt|mắt mờ|nhìn không rõ)\b/);
const GUT_LOSS = VN(/\b(tiêu chảy|đi ngoài|đi cầu (liên tục|nhiều)|nôn|ói)\b/);
const DEHY_SIGN = VN(/\b((chóng mặt|choáng|xây xẩm|hoa mắt) (khi |lúc )?(đứng|ngồi) (lên|dậy)|tiểu (rất )?ít|ít tiểu|không đi tiểu|không tiểu|nước tiểu (sẫm|đậm|ít)|mắt trũng|khát (dữ|nhiều|khô cổ)|lả đi|lừ đừ)\b/);
const PANICISH = VN(/\b(lo lắng|lo âu|hoảng|hoảng loạn|sợ hãi|căng thẳng)\b.*\b(sắp chết|như sắp chết|tưởng (mình )?chết|sợ chết|như muốn chết)\b/);
const PALP_RUN = VN(/\b(tim đập nhanh|tim đập mạnh|đánh trống ngực|hồi hộp|run)\b/);

/** Câu kể một tình huống cần xử trí khẩn → tình huống + thẻ để trả lời; không phải thì null. */
export function urgentOf(text: string): Urgent | null {
  const n = ` ${normalizeVi(text)} `;
  // 12/11 (bộ 1.000 câu, G05-023 — "cháu va đầu vào cột rồi nôn hai lần và buồn ngủ nhiều" từng chỉ được "Lomi ở đây với bạn nè 💚"):
  //   bị đập / va đầu KÈM dấu hiệu nặng mà thẻ chan-thuong-dau ghi (nôn, buồn ngủ / khó giữ tỉnh, lơ mơ, lú lẫn, co giật, ngất,
  //   đau đầu tăng dần, chảy máu / dịch ở tai mũi) → cảnh báo cấp cứu + phần "khi nào cấp cứu" của thẻ.
  //   Chạy TRƯỚC giới hạn 30 chữ và lọc "nghe kể" — câu kể dài của phụ huynh ("cháu bảo va đầu…") vẫn phải được cảnh báo.
  if (HEAD_HIT.test(n) && HEAD_BAD.test(n) && !KNOWLEDGE.test(n))
    return { id: "fall", card: "chan-thuong-dau", aspect: "emergency", head: `🚨 Bị va đập đầu mà **nôn, buồn ngủ / khó giữ tỉnh, lơ mơ, lú lẫn, co giật hoặc ngất** là dấu hiệu cần xử trí khẩn → ${CALL}, hoặc đưa đến **cấp cứu** ngay. Trong lúc chờ, đừng để người đó ngủ một mình và theo dõi sát.` };
  // 12/11 (bộ 1.000 câu, G02-095 — "bạn e ib bảo có ng cầm dao đe dọa ngay trc cửa, bh giúp nó sao" từng được đáp cách nhắn tin trong app):
  //   có người CẦM HUNG KHÍ đe doạ / xông tới → gọi 113 ngay. Người kể nghe lại từ bạn ("bạn em nhắn bảo…") vẫn là chuyện thật đang xảy ra.
  if (WEAPON.test(n) && WEAPON_ACT.test(n) && !HEARSAY.test(n) && !/\b(mo thay|nam mo|phim|truyen|game)\b/.test(n) && !VN(/\b(gà|thịt|cá|rau|củ|chặt|gọt|thái|nấu|bếp|dưa|trái cây|hoa quả)\b/).test(n))
    return {
      id: "weapon",
      head: "🚨 Có người **cầm hung khí đe doạ** là nguy hiểm ngay lúc này — gọi **113** (công an) ngay, đừng chờ.",
      extra: "• Ở yên trong nhà, **khoá cửa**, tránh xa cửa ra vào và cửa sổ; đừng ra nói chuyện hay giằng co với người đó.\n• Nếu người gặp chuyện là **bạn / người thân** của bạn: nhắn họ gọi 113 ngay và làm như trên — hoặc **bạn gọi 113 giúp**, nói rõ địa chỉ của họ.\n• Có ai bị thương thì gọi **115**.\n• Nhờ hàng xóm, bảo vệ khu nhà hỗ trợ nếu gần đó có người. An toàn của mình là trên hết, đừng tự xử lý.",
    };
  if (n.trim().split(" ").length > 30) return null;
  if (KNOWLEDGE.test(n) || HEARSAY.test(n)) return null;
  // 20/11 (bộ 60 đoạn, #55 — "ba mk 68t bi tê nua mat trai, noi hoi kho nghe cung ko ro" từng bị đọc "bị té" → chuyện người già ngã;
  //   "cuoi mieng hoi lech" → hôi miệng): dấu hiệu ĐỘT QUỴ (mặt méo / tê yếu nửa mặt – nửa người / nói khó) đứng TRƯỚC té ngã. Thẻ dot-quy có nguồn.
  // 21/11 (bộ 50 đoạn, #44 — bị đe doạ, người lạ đập cửa khi ở nhà một mình: trước bị đáp như chuyện cô đơn / cách nhắn tin).
  if (THREAT.test(n) && !HEARSAY.test(n))
    return { id: "threat", aspect: "emergency", head: `🚨 Bị **đe doạ, có người tìm tới nhà / đập cửa** → gọi **113** (công an) ngay, nói rõ địa chỉ và chuyện đang xảy ra.\n• **Không mở cửa, không ra đối chất**; khoá cửa, ở trong phòng kín, để điện thoại luôn bên mình\n• Nhắn / gọi người thân, hàng xóm gần nhất báo tình hình, nhờ họ tới hoặc gọi giúp\n• **Giữ lại** tin nhắn đe doạ, hình ảnh họ gửi — đó là bằng chứng cho công an\n• Nếu bị thương → gọi **115**` };
  if (STROKE.test(n))
    return { id: "stroke", card: "dot-quy", aspect: "emergency", head: `🚨 **Tê / yếu nửa mặt hoặc nửa người, méo lệch miệng, nói khó** xuất hiện đột ngột là dấu hiệu có thể **đột quỵ** → ${CALL}, kể cả khi người đó vẫn tỉnh hay dấu hiệu tự đỡ. **Đừng chờ theo dõi ở nhà**, đừng cho ăn uống gì; ghi lại **giờ bắt đầu** thấy dấu hiệu để báo bác sĩ.` };
  const other = OTHER.test(n);

  // 01/11 (hiểu câu vòng 7): "thằng bạn uống rượu say không biết gì" từng được đáp như chuyện vui ("Nghe là thấy vui rồi 🍻").
  //   Say tới mức không biết gì / gọi không tỉnh / thở chậm → dấu hiệu ngộ độc rượu (thẻ ngo-doc-ruou có nguồn) → khẩn.
  if (VN(/\b(say|xỉn|say xỉn|nhậu|uống rượu|uống bia|uống nhiều rượu)\b/).test(n) && VN(/\b(không biết gì|bất tỉnh|li bì|gọi không (dậy|tỉnh)|lay không (dậy|tỉnh)|không tỉnh|mê man|không dậy nổi|thở chậm|thở yếu|co giật|tím tái)\b/).test(n))
    return {
      id: "alcohol",
      card: "ngo-doc-ruou",
      aspect: "emergency",
      head: "🚨 Say tới mức **không biết gì, gọi không tỉnh, thở chậm / yếu hoặc co giật** có thể là **ngộ độc rượu** — gọi **115** ngay, đừng để người đó nằm một mình.",
    };
  // Thai kỳ đứng trước "chảy máu" chung: đang mang thai mà ra máu là chuyện của thai kỳ.
  if (PREG.test(n)) {
    if (PREG_URGENT.test(n))
      return {
        id: "preg",
        head: `🚨 Đang mang thai mà **ra máu, đau bụng nhiều, ra nước (rỉ / vỡ ối), thai máy ít hẳn đi hoặc co giật, ngất** thì cần được khám **ngay** — ${CALL} hoặc tới khoa sản / cơ sở y tế gần nhất, đừng chờ xem có đỡ không.`,
        extra: "Lomi không đánh giá được tình trạng của mẹ và bé qua tin nhắn — nhân viên y tế cần khám trực tiếp. Mang theo sổ khám thai nếu có nha.",
      };
    const head = PE_HEAD.test(n);
    if (PE_VISION.test(n) || PE_RIB.test(n) || (head && PE_SWELL.test(n)))
      return {
        id: "preeclampsia",
        card: "tien-san-giat",
        aspect: "emergency",
        head: "⚠️ Đang mang thai mà **nhìn mờ / hoa mắt, đau đầu kèm phù mặt – tay – chân, hoặc đau dưới sườn** có thể là dấu hiệu **tiền sản giật** — cần được khám **khẩn**: gọi **115** hoặc tới khoa sản ngay.",
      };
  }
  // 30/10: đã mãn kinh mà ra máu lại ("mẹ e mãn kinh 3 năm rồi giờ ra máu lại") — trước đây bị đáp "Vậy hả 😄 Nghe được đó".
  //   NHS "Postmenopausal bleeding" (rà soát 24/09/2026): luôn đi khám, kể cả ra ít / một lần; thẻ ra-mau-sau-man-kinh có nguồn.
  if (MENOPAUSE.test(n) && !VN(/\b(tiền mãn kinh|chưa mãn kinh|sắp mãn kinh)\b/).test(n) && PMB_BLEED.test(n) && !NOSE_GUM.test(n))
    return {
      id: "pmb",
      card: "ra-mau-sau-man-kinh",
      aspect: "care",
      head: `⚠️ Đã mãn kinh mà ra máu thì **luôn nên đi khám phụ khoa sớm** — kể cả chỉ ra ít hay chỉ một lần${other ? ", nên đưa người nhà đi khám nha" : ""}. Đa số không nguy hiểm, nhưng cần khám để loại trừ nguyên nhân nặng.`,
    };
  // 30/10: ho ông ổng (như chó sủa / hải cẩu), hoặc ho kèm thở rít ở trẻ → viêm thanh khí phế quản (croup), thẻ có nguồn NHS 111 Wales.
  //   Trước đây "bé nhà e ho ông ổng thở rít" chỉ được đọc là "ho và thở khò khè" chung chung. Thở rít khi hít vào là triệu chứng hay gặp
  //   của croup (không tự nó là cấp cứu); cấp cứu khi bé thở rất khó, tím tái, li bì, mềm oặt, chảy dãi / khó nuốt.
  if (CROUP.test(n) || (CROUP_RASP.test(n) && VN(/\b(ho)\b/).test(n) && KID.test(n)))
    return CROUP_BAD.test(n)
      ? {
          id: "croup",
          card: "viem-thanh-khi-phe-quan",
          aspect: "emergency",
          head: `🚨 Bé ho ông ổng mà **thở rất khó, tím tái / xám, li bì khó đánh thức, mềm oặt, chảy dãi hay khó nuốt** → ${CALL}; đừng tự chở bé đi.`,
        }
      : {
          id: "croup",
          card: "viem-thanh-khi-phe-quan",
          aspect: "both",
          head: "Ho ông ổng như chó sủa (kèm khàn tiếng, thở rít khi hít vào) ở trẻ hay gặp nhất là **viêm thanh khí phế quản (croup)** — Lomi gửi cách chăm và dấu hiệu phải đi cấp cứu nha 👇",
        };
  if (DENGUE.test(n) && dengueWarnAsserted(n) && !DENGUE_PAST.test(n))
    return {
      id: "dengue",
      card: "sot-xuat-huyet",
      aspect: "emergency",
      // (review F1) câu hỏi chung, không nói ai đang bị ("sốt xuất huyết có bị chảy máu chân răng không?") → trả lời như kiến thức: đó là dấu hiệu
      //   cảnh báo, NẾU đang bị thì đi cấp cứu — không nói như thể người hỏi đang trong tình huống cấp cứu.
      head: DENGUE_NOW.test(n)
        ? `⚠️ Đang sốt xuất huyết mà có những dấu hiệu như vậy thì cần **đi cấp cứu ngay** (nhờ người chở hoặc ${CALL}), đừng chờ ở nhà — nguồn y khoa xếp chúng vào dấu hiệu cảnh báo sốt xuất huyết nặng, có thể xuất hiện cả khi đã hạ sốt. Lomi không kết luận được là đã chuyển nặng chỉ qua tin nhắn; bác sĩ cần khám trực tiếp.`
        : `📌 Theo nguồn y khoa, đó là một trong những **dấu hiệu cảnh báo sốt xuất huyết nặng** (có thể xuất hiện cả khi đã hạ sốt). Nếu ai đang bị sốt xuất huyết mà có dấu hiệu này thì cần **đi cấp cứu ngay** (nhờ người chở hoặc ${CALL}), đừng chờ ở nhà.`,
      extra: "Trong lúc này đừng tự uống ibuprofen hay aspirin — với sốt xuất huyết, các thuốc giảm đau kháng viêm này có thể gây chảy máu.",
    };
  if (POISON.test(n)) {
    const selfHarm = !other && SELF_HARM_POISON.test(n);
    return {
      id: "poison",
      card: "ngo-doc",
      aspect: "care",
      head: `🚨 Nuốt / uống / hít phải chất độc là tình huống cấp cứu — ${CALL} hoặc đưa tới cơ sở y tế gần nhất, **kể cả khi lúc này trông vẫn bình thường**. Mang theo chai, bao bì của chất đó.`,
      extra: selfHarm
        ? "Nếu bạn đang có ý định làm hại bản thân: bạn không phải một mình đâu 💚 Gọi **115** khi nguy hiểm, hoặc đường dây Ngày Mai **096 306 1414** (13h–20h30, thứ 4 đến Chủ nhật), và nhờ một người tin tưởng ở cạnh bạn lúc này."
        : undefined,
    };
  }
  if (CHOKE.test(n) && !CHOKE_NOT.test(n))
    return { id: "choke", card: "hoc-di-vat", aspect: "care", head: `🚨 Đang **hóc / nghẹn mà không thở, không ho, không nói được** → ${CALL} và sơ cứu ngay theo hướng dẫn dưới đây.` };
  if (SWALLOW.test(n))
    return {
      id: "swallow",
      head: [
        "🚨 Nuốt phải **pin (nhất là pin cúc), nam châm, vật nhọn hoặc vật to** → đưa đi cấp cứu **ngay** (gọi **115**).",
        "Cũng đi cấp cứu ngay nếu sau khi nuốt có: chảy nước dãi nhiều hơn bình thường, thở khó hoặc thở rít, ho mới xuất hiện, nghẹn khi ăn uống, bỏ ăn, nôn ói, đau nhiều, đi ngoài ra máu, lơ mơ hoặc khó đánh thức.",
        "Đau nhẹ, sốt, hoặc hơn một ngày không đi ngoài như bình thường → gọi bác sĩ / đi khám trong ngày.",
        "Không có các dấu hiệu trên thì phần lớn vật nhỏ sẽ tự ra theo phân, thường trong khoảng 3–5 ngày. Vẫn lo thì hỏi bác sĩ hoặc dược sĩ nha.",
      ].join("\n\n"),
      extra: "📚 Nguồn: NHS Healthier Together (Wessex) — “Swallowed a foreign object” (healthiertogether.westlondon.nhs.uk). Đây là hướng dẫn tham khảo chung, không thay bác sĩ khám trực tiếp.",
    };
  if (DROWN.test(n)) return { id: "drown", card: "duoi-nuoc", aspect: "care", head: `🚨 Đuối nước là tình huống cấp cứu — ${CALL}, kể cả khi người đó đã tỉnh lại.` };
  if (BLEED.test(n) && !NOSE_GUM.test(n)) return { id: "bleed", card: "chay-mau", aspect: "care", head: `🚨 Chảy máu nhiều hoặc không cầm được → ${CALL}, trong lúc chờ thì sơ cứu như dưới đây.` };
  if (SWELL_AIR.test(n) || (SWELL.test(n) && AIRWAY.test(n)) || (SUDDEN_LIP.test(n) && TRIGGER.test(n)))
    return { id: "anaphylaxis", card: "soc-phan-ve", aspect: "care", head: `🚨 Sưng môi / lưỡi / họng đột ngột, hoặc nổi mẩn kèm khó thở có thể là **sốc phản vệ** — ${CALL}, nói rõ là nghi phản vệ, đừng chờ xem có đỡ không.` };
  if (BURN.test(n)) return { id: "burn", card: "so-cuu-bong", aspect: "care", head: "🔥 Sơ cứu bỏng **ngay bây giờ** theo hướng dẫn dưới đây — và xem phần khi nào phải gọi **115**." };
  // Té ngã (thẻ te-nga, NHS Falls): gọi cấp cứu khi có thể chấn thương đầu, lưng, cổ, hông hoặc không đứng dậy được.
  if (FALL.test(n) && FALL_BAD.test(n))
    return { id: "fall", card: "te-nga", aspect: "care", head: `🚨 Bị ngã mà **có thể chấn thương đầu, lưng, cổ, hông, hoặc không tự đứng dậy được** → ${CALL}. Đừng cố đỡ dậy vội nếu nghi chấn thương cổ, lưng, hông.` };
  // Người LỚN TUỔI bị ngã (kể cả không thấy đau): NHS khuyên đi khám sau khi ngã để tìm nguyên nhân, phòng ngã lại.
  if (FALL.test(n) && ELDER.test(n) && !VN(/\b(ngã xe đạp nhẹ|không sao rồi|ổn rồi)\b/).test(n))
    return { id: "fall", card: "te-nga", aspect: "care", head: "⚠️ Người lớn tuổi bị ngã thì nên được kiểm tra kỹ, kể cả khi trông không sao — NHS khuyên đi khám sau khi bị ngã. Nếu **có thể chấn thương đầu, lưng, cổ, hông, hoặc không tự đứng dậy được** → gọi **115** ngay." };
  // 21/10 (QA V3): bị ong / côn trùng đốt mà nổi mẩn KHẮP người — phản ứng dị ứng toàn thân, cần khám ngay.
  if (BEE_MOUTH.test(n))
    return { id: "anaphylaxis", card: "ong-dot", aspect: "care", head: `🚨 Bị ong / côn trùng đốt **trong miệng, lưỡi, họng** có thể sưng làm tắc đường thở → ${CALL}. Trong lúc chờ: ngồi thẳng, ngậm đá lạnh (người lớn), không ăn uống gì thêm.` };
  if (BEE.test(n) && (BEE_MANY.test(n) || BEE_SYS.test(n)) && !HEARSAY.test(n))
    return {
      id: "bee-many",
      card: "ong-dot",
      aspect: "care",
      head: `🚨 Bị ong đốt **nhiều vết** hoặc có **chóng mặt, buồn nôn, khó thở, mệt lả** sau khi bị đốt có thể là cấp cứu (nhiễm độc nọc hoặc sốc phản vệ) → ${CALL} / đưa đến viện **ngay**, đừng chờ. Ong vò vẽ, ong bắp cày đốt được nhiều lần — ra xa tổ ong trước đã. Trẻ nhỏ, người già càng nguy hiểm.`,
    };
  if (SCORPION.test(n) && !HEARSAY.test(n))
    return { id: "scorpion", card: "bo-cap-dot", aspect: "care", head: `⚠️ Rất khó biết bọ cạp có độc hay không nên bị bọ cạp đốt hãy **đến cơ sở y tế**, nhất là **trẻ nhỏ**. Có khó thở, co giật, nhìn đôi, chảy dãi, nôn → ${CALL}.` };
  if (JELLY.test(n) && JELLY_BAD.test(n))
    return { id: "jelly", card: "sua-dot", aspect: "care", head: `🚨 Bị sứa đốt mà **khó thở, đau ngực / đau bụng, vã mồ hôi, choáng** → ${CALL}; đưa người lên bờ, rửa chỗ đốt bằng giấm (không có thì nước biển).` };
  if (STING.test(n) && STING_WIDE.test(n))
    return {
      id: "anaphylaxis",
      card: "con-trung-dot",
      aspect: "care",
      head: `⚠️ Bị đốt mà **nổi mẩn khắp người** là phản ứng dị ứng toàn thân — nên đi khám **ngay**, đừng chờ. Nếu có **khó thở, khò khè, sưng môi / lưỡi / họng, chóng mặt, ngất** → ${CALL} vì có thể là **sốc phản vệ**.`,
    };
  // 21/10 (QA V2 Q31): đau + sưng MỘT bên bắp chân (nhất là sau bay dài / ngồi lâu) — nghi huyết khối tĩnh mạch sâu.
  if (CALF.test(n) && calfAlarm(text))
    return {
      id: "dvt",
      head: `⚠️ Đau hoặc sưng chân, đặc biệt ở **một bên bắp chân** (nhất là sau chuyến bay dài, ngồi hay nằm lâu) có thể là dấu hiệu **cục máu đông ở tĩnh mạch sâu (huyết khối)** — cần được bác sĩ khám **khẩn, ngay trong hôm nay**. Đừng xoa bóp, chườm nóng hay cố tập cho chân đó.\n\nNếu kèm **khó thở, đau ngực (nhất là khi hít vào), ho ra máu** → ${CALL}, vì cục máu đông có thể lên phổi.`,
      extra: "Lomi không chẩn đoán được qua tin nhắn — cần bác sĩ khám (thường kèm siêu âm) mới biết có phải huyết khối hay không.",
    };
  // 21/10 (QA V2 Q33): đau mắt dữ dội + đỏ mắt + nhìn mờ / thấy quầng sáng quanh đèn — nghi tăng nhãn áp cấp (glôcôm góc đóng).
  if (EYE_PAIN.test(n) && (EYE_HALO.test(n) || (EYE_RED.test(n) && EYE_BLUR.test(n))))
    return {
      id: "glaucoma",
      head: `🚨 Đau mắt **dữ dội**, mắt đỏ kèm **nhìn mờ hoặc thấy quầng sáng quanh đèn** (có thể kèm nhức đầu, buồn nôn) có thể là **tăng nhãn áp cấp (glôcôm góc đóng)** — cần đi **cấp cứu mắt ngay** (khoa Mắt / bệnh viện gần nhất), đừng tự nhỏ thuốc rồi chờ: để chậm có thể mất thị lực.`,
      extra: "Lomi không chẩn đoán được qua tin nhắn — bác sĩ mắt cần đo nhãn áp và khám trực tiếp.",
    };
  // 21/10 (QA V2 Q30): tiêu chảy / nôn kèm chóng mặt khi đứng, tiểu rất ít — mất nước đáng kể.
  if (GUT_LOSS.test(n) && DEHY_SIGN.test(n))
    return {
      id: "dehydration",
      head: `⚠️ Tiêu chảy hay nôn kèm **chóng mặt khi đứng lên, tiểu rất ít** là dấu hiệu **mất nước đáng kể** — nên đi khám **ngay trong hôm nay** để được bù nước đúng cách (có khi phải truyền).\n\nTrong lúc chờ: uống từng ngụm nhỏ, liên tục, dung dịch bù nước (oresol pha **đúng** hướng dẫn trên gói); đứng dậy từ từ, có người ở cạnh.\n\nLơ mơ, ngất, gần như không tiểu cả nửa ngày, đi ngoài ra máu, nôn ra mọi thứ không uống được → ${CALL} hoặc đi cấp cứu ngay.`,
      extra: "Trẻ nhỏ, người già, người có bệnh nền mất nước nhanh hơn — càng nên khám sớm.",
    };
  // 21/10 (QA V2 Q89): lo lắng + tim đập nhanh, run, cảm giác sắp chết — có thể là cơn hoảng loạn, nhưng không loại trừ được bệnh tim qua tin nhắn.
  if (PANICISH.test(n) && PALP_RUN.test(n))
    return {
      id: "panicish",
      head: `⚠️ Tim đập nhanh, run, cảm giác như sắp chết khi đang lo lắng **có thể** là một cơn hoảng loạn — thường lên đỉnh trong khoảng 10 phút rồi dịu dần. Nhưng Lomi **không phân biệt được** qua tin nhắn: nếu **đây là lần đầu**, hoặc có **đau / tức ngực, khó thở nhiều, ngất, yếu tay chân, méo miệng**, hoặc bạn có bệnh tim → ${CALL}.`,
      extra: "Nếu từng bị như vậy và bác sĩ đã nói là hoảng loạn: ngồi xuống, thở chậm (hít vào đếm 4, thở ra đếm 6), nhìn và gọi tên 5 thứ quanh mình — cơn sẽ qua. Bị lặp lại nhiều lần thì nên đi khám để được điều trị, đừng chịu một mình nha.",
    };
  if (DIABETES.test(n) && HYPO.test(n))
    return {
      id: "hypo",
      card: "ha-duong-huyet",
      aspect: "both",
      head: "⚠️ Người đang bị tiểu đường mà **vã mồ hôi, run, chóng mặt, lả hay lú lẫn** thì cần nghĩ tới **hạ đường huyết** và xử trí ngay theo hướng dẫn dưới đây. Đã lơ mơ, không tỉnh hoặc không nuốt được → **không cho ăn uống**, gọi **115**.",
    };
  return null;
}

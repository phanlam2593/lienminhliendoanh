// ─────────────────────────────────────────────────────────────────────────────
// HỎI VỀ THUỐC — NÓI THẬT GIỚI HẠN (11/10) — chạy trên máy, không gọi AI.
//
// Lỗi cần sửa (role-play 11/10): cùng một kiểu câu mà Lomi đáp ba kiểu khác nhau —
//   "Colchicine là thuốc gì?"  → nói thật là chưa có dữ liệu (đúng)
//   "amoxicillin là thuốc gì"  → "Lomi chưa chắc hiểu ý bạn" (thiếu dấu hỏi nên lớp kiến thức bỏ qua)
//   "ibuprofen uống chung với paracetamol được không" → đọc bài paracetamol, bỏ qua câu hỏi TƯƠNG TÁC
//   "Thuốc gout có tương tác với thuốc này không?"     → hiện lại bảng chọn về gout
//   "uống thuốc gì được", "liều bao nhiêu" (đang kể triệu chứng) → "Lomi chưa biết, bấm Dạy Lomi"
//
// File này KHÔNG chứa kiến thức về từng loại thuốc (không thêm tên thuốc để tăng độ phủ). Nó nhận DÁNG câu hỏi về thuốc —
// là thuốc gì · tác dụng phụ · liều · uống thuốc gì · dùng chung / tương tác · ngưng thuốc / quên liều · uống nhầm / quá liều —
// rồi trả lời đúng điều Lomi làm được: nói rõ chưa có dữ liệu đã kiểm chứng, không kê thuốc, không đưa liều cho từng người,
// không đoán tương tác; chỉ đường tới dược sĩ / bác sĩ và nêu dấu hiệu cần đi cấp cứu. Thuốc Lomi CÓ dữ liệu (lib/lomiContext)
// vẫn do lớp đó trả lời trước — trừ câu hỏi tương tác, vì Lomi không có dữ liệu tương tác cho thuốc nào cả.
// ─────────────────────────────────────────────────────────────────────────────
import { findIndexedDrug, hasAlcoholFact, hasSideFacts, paraDupReply, renderIndexed } from "@/lib/lomiDrugIndex";
import { normalizeVi } from "@/lib/lomiFaq";
import { healthSubjectOf } from "@/lib/lomiHealthTopic";
import { drugById, findDrug, findDrugs, findInteraction, renderDrug, sourceLine, sourceList } from "@/lib/lomiDrugData";
import { VR, VN } from "@/lib/viMatch";
import { findMedTopicId } from "@/lib/lomiMed";

export type DrugKind = "interact" | "overdose" | "odinfo" | "dose" | "stop" | "side" | "what" | "which" | "should" | "pet" | "source" | "kid";
export type DrugReply = {
  kind: DrugKind;
  text: string;
  urgent?: boolean;
  /** câu có nhắc rõ chữ "thuốc" / tên nhóm thuốc (không chỉ đoán theo ngữ cảnh). */
  med?: boolean;
  /** Tên thuốc người dùng nêu (nguyên chữ họ gõ) — để câu hỏi nối "nó có tác dụng phụ gì không" vẫn biết đang nói thuốc nào. */
  name?: string;
  /** Mã mục thuốc trong lib/lomiDrugData nếu lời đáp dựa trên dữ liệu đã kiểm chứng; không có = Lomi chỉ nói giới hạn của mình. */
  drugId?: string;
  /** 15/10: câu hỏi dùng thuốc khi MANG THAI / CHO CON BÚ — trả lời trước cả bài giới thiệu thuốc (bài đó không nói chuyện thai kỳ). */
  preg?: boolean;
};
export type DrugCtx = {
  /** Đang ở mạch sức khoẻ (đã kể triệu chứng / đang nói về một bệnh) — câu cụt "liều bao nhiêu" mới được hiểu là hỏi liều thuốc. */
  inHealth?: boolean;
  /** Triệu chứng / bệnh đang nói tới, để nhắc lại cho đúng mạch ("đau bụng", "gout"). */
  label?: string;
  /** Đang nói về người khác ("mẹ anh") — lời khuyên hướng tới đúng người đó. */
  who?: string;
  /** Đang nói về một con vật nuôi — thuốc của người không dùng cho thú cưng được. */
  pet?: boolean;
  /** Lomi vừa trả lời một câu về thuốc — câu cụt kế tiếp ("có hại không") vẫn là hỏi về thuốc đó. */
  afterDrug?: boolean;
  /** Lomi vừa trả lời chuyện uống nhầm / quá liều — mẩu đáp ngắn kế tiếp ("2 viên", "mới uống") là kể thêm cho chuyện đó. */
  afterOverdose?: boolean;
  /** Thuốc vừa được nhắc ở lượt trước: tên người dùng gõ, và mã mục đã kiểm chứng (nếu có). */
  name?: string;
  drugId?: string;
  /** 18/10: tin TRƯỚC của người dùng nói đang dùng thuốc chống đông ("đang uống Xarelto") — câu này hỏi dùng thêm NSAID. */
  anticoag?: boolean;
};

// ── 18/10 (audit F, P1): THUỐC CHỐNG ĐÔNG + NSAID, và IBUPROFEN KHI MANG THAI ──
// Chỉ dùng điều hai trang NHS dưới nói thẳng (đọc ngày 18/10/2026); không thêm tên thuốc / nhóm thuốc nào các trang đó không nêu.
//   • NHS "Ibuprofen for adults" (rà soát 27/08/2025): thuốc chống đông như warfarin có thể không hợp với ibuprofen;
//     tránh ibuprofen khi mang thai trừ khi bác sĩ / dược sĩ khuyên.
//   • NHS "Rivaroxaban" (Xarelto, rà soát 05/08/2026): thuốc giảm đau kháng viêm (NSAID) có thể không hợp; dấu hiệu chảy máu nặng.
const ANTICOAG = VN(/\b(thuốc chống đông|chống đông máu|thuốc làm loãng máu|thuốc loãng máu|rivaroxaban|xarelto)\b/);
const NSAID_ASK = VN(/\b(ibuprofen|naproxen|diclofenac|nsaid|nsaids|thuốc kháng viêm|kháng viêm không steroid|giảm đau kháng viêm)\b/);
// (review F1) Phạm vi đúng theo nguồn: NHS Ibuprofen nói "thuốc chống đông" (cả nhóm) + IBUPROFEN; NHS Rivaroxaban nói rivaroxaban + NSAID nói chung.
//   → nhóm chống đông không rõ tên + NSAID khác (naproxen, diclofenac…) chưa có nguồn trực tiếp → không trả lời bằng câu này.
const RIVA = VN(/\b(rivaroxaban|xarelto)\b/);
const anticoagNsaidSourced = (anticoagText: string, nsaidText: string) => RIVA.test(anticoagText) || VN(/\bibuprofen\b/).test(nsaidText);
const PREG_ONLY = VN(/\b(mang thai|có thai|có bầu|bà bầu|mẹ bầu|đang bầu|đang mang bầu)\b/);
const SRC_IBU = "NHS (Anh) — Ibuprofen for adults, rà soát 27/08/2025";
const SRC_RIVA = "NHS (Anh) — Rivaroxaban, rà soát 05/08/2026";
const srcNote = (...s: string[]) => `📚 Nguồn: ${s.join(" · ")}. Lomi đối chiếu ngày 18/10/2026. Đây là kiến thức tham khảo chung, không thay lời dặn của bác sĩ / dược sĩ.`;
const ANTICOAG_NSAID_TEXT = [
  "Đang dùng **thuốc chống đông** (như warfarin, rivaroxaban – Xarelto) mà dùng thêm **ibuprofen hay thuốc giảm đau kháng viêm (NSAID)** thì **có thể không hợp** — thuốc chống đông vốn đã làm tăng nguy cơ chảy máu. Đừng tự uống thêm; hỏi bác sĩ đang kê thuốc chống đông hoặc dược sĩ trước.",
  "Đang dùng thuốc chống đông mà thấy **tiểu ra máu, đi ngoài ra máu / phân đen, nôn hoặc ho ra máu** thì đi khám ngay; **đau đầu dữ dội đột ngột kèm lú lẫn, nói khó, khó cử động tay chân** thì gọi **115** ngay.",
  srcNote(SRC_IBU, SRC_RIVA),
].join("\n\n");
const PREG_IBU_TEXT = [
  "🤰 Đang mang thai thì **nên tránh ibuprofen**, trừ khi bác sĩ hoặc dược sĩ khuyên dùng cho trường hợp của bạn. Đừng tự uống; hỏi bác sĩ / dược sĩ (tiện nhất là nơi đang khám thai) để được chọn cách hạ sốt, giảm đau phù hợp.",
  "Lomi không nêu thuốc thay thế hay liều — việc đó cần bác sĩ / dược sĩ quyết định theo tình trạng của bạn và thai kỳ.",
  srcNote(SRC_IBU),
].join("\n\n");
/** Ngữ cảnh thuốc từ ĐÚNG MỘT tin trước của người dùng ("đang uống warfarin" → "uống thêm ibuprofen được không?").
 *  Chỉ dùng khi câu hiện tại thật sự hỏi dùng chung với thuốc đó — chuyển chủ đề thì không áp vào. */
export function prevDrugCtx(prevUser: string | undefined, text: string): Pick<DrugCtx, "afterDrug" | "drugId" | "name" | "anticoag"> {
  if (!prevUser || !VN(/\b(đang|vẫn|hay|thường) (uống|dùng|xài)\b/).test(` ${normalizeVi(prevUser)} `)) return {};
  const d = findDrug(prevUser);
  if (d && findInteraction(d, text)) return { afterDrug: true, drugId: d.id, name: d.names[0] };
  // (review F1) bản ghi cặp nằm ở mục của thuốc được hỏi thêm (paracetamol có dòng warfarin) → đưa tên thuốc đang dùng làm ngữ cảnh.
  const cur = findDrug(text);
  if (d && cur && cur.id !== d.id && findInteraction(cur, prevUser)) return { afterDrug: true, name: d.names[0] };
  const pu = ` ${normalizeVi(prevUser)} `;
  const tx = ` ${normalizeVi(text)} `;
  if (!d && ANTICOAG.test(pu) && NSAID_ASK.test(tx) && anticoagNsaidSourced(pu, tx)) return { anticoag: true };
  return {};
}

// "thuốc" cũng là thuốc lá / thuốc lào / thuốc nhuộm… — mấy thứ đó không phải thuốc chữa bệnh.
const NOT_MED = VN(/\b(thuốc lá|thuốc lào|hút thuốc|thuốc nhuộm|thuốc tẩy|thuốc nổ|thuốc súng|thuốc diệt|thuốc trừ sâu|thuốc chuột)\b/);
const MED_WORD = VN(/\b(thuốc|kháng sinh|toa|đơn thuốc|viên uống|siro|giảm đau|hạ sốt|thuốc bổ|thuốc nam|thuốc bắc|thuốc tây)\b/);
const INTERACT = VN(/\b(tương tác|kỵ nhau|kị nhau|kỵ thuốc|kị thuốc|uống chung|dùng chung|uống cùng|dùng cùng|uống kèm|dùng kèm|uống lẫn|kết hợp với|uống với|uống cùng lúc|chung với thuốc|cùng với thuốc)\b/);
const OVERDOSE = VN(/\b(quá liều|uống nhầm thuốc|uống nhầm|uống lố|lỡ uống|uống quá nhiều thuốc|uống cả vỉ|uống cả hộp|uống cả lọ)\b/);
// 06/12 (vòng 3): "lỡ uống thuốc TRỄ hơn giờ thường lệ hai tiếng, có cần uống bù" — là quên / trễ liều, không phải uống quá liều
const LATE_DOSE = VN(/\b(uống|dùng|tiêm) (\S+ ){0,2}(trễ|muộn|chậm)( hơn)?\b|\b(trễ|muộn) (giờ )?(uống|liều)\b|\buống bù\b|\bquên (uống|liều|mất liều)\b/);
// 20/10 (audit P0) — QUÁ LIỀU nhận theo CẤU TRÚC câu, không cần chữ "thuốc" và không cần đang ở mạch sức khoẻ.
//   Trước đây "a uống quá liều rồi" (không có chữ "thuốc") bị đáp "😋 Ngon không anh?", "a uống hết vỉ thuốc rồi" → "hả 😄 kể nghe với",
//   "e ơi a nuốt cả lọ thuốc" → "em nghe nè", "a uống nguyên hộp panadol" / "20 viên thuốc ngủ" → chỉ đưa thông tin thuốc, không báo cấp cứu.
//   Ba dáng câu: (1) cụm tự nó đã là quá liều; (2) động từ đưa vào miệng + "hết / cả / nguyên…" + đơn vị đóng gói thuốc
//   (vỉ là của thuốc; hộp / lọ / chai… phải đi với chữ thuốc hoặc tên một thuốc); (3) số viên rất nhiều (≥ 10, "cả chục viên").
// 20/11 (bộ 100 câu, #85 — "Em lỡ uống nhiều thuốc ngủ quá rồi, giờ buồn ngủ díp mắt" từng được đáp chuyện rà soát thuốc):
//   "uống nhiều thuốc (ngủ / an thần / giảm đau…) quá", "uống (quá) nhiều thuốc ngủ" cũng là quá liều — câu hỏi chung không có người / việc đã xảy ra vẫn là "hypo".
const OD_SELF = VN(/\b(quá liều|lố liều|gấp đôi liều|gấp ba liều|uống quá nhiều thuốc|uống thuốc quá nhiều|uống nhầm thuốc|uống thuốc quá liều|tự tử bằng thuốc|uống nhiều thuốc( \S+){0,2} (quá|lắm|quá trời)|(lỡ |đã |vừa |mới )uống (quá )?nhiều thuốc)\b/);
const OD_VERB = "(?:uống|nuốt|tọng|ăn|nhai|nốc)";
const OD_ALL = "(?:hết|cả|nguyên|trọn|sạch|luôn|một|1)(?: (?:cả|một|1|nguyên))?";
const OD_VI = VN(new RegExp(`\\b${OD_VERB} (?:\\S+ ){0,2}${OD_ALL} (?:\\d+ )?vỉ(?! (?:trứng|sữa|kẹo|bánh|yaourt|sữa chua))\\b`));
const OD_PACK = VN(new RegExp(`\\b${OD_VERB} (?:\\S+ ){0,2}${OD_ALL} (?:\\d+ )?(?:hộp|lọ|chai|tuýp|bịch|gói|vốc|nắm|đống|vỉ)\\b`));
// (21/10 review) chữ sau "viên" cho biết thứ được ăn / uống — "viên kẹo", "bò viên" không phải thuốc.
const OD_MANY = VN(new RegExp(`\\b(${OD_VERB}) (?:\\S+ ){0,3}?(?:(\\d+)|cả chục|mấy chục|vài chục|chục|cả trăm) viên(?: (\\S+))?`));
const OD_FOOD = VN(/^(kẹo|bánh|socola|chocolate|sô cô la|kem|thạch|trân châu|xí muội|mứt|đá|bò|cá|tôm|mực|xíu mại|chè|bi|sỏi|nước đá|yến|sữa|singum|kẹo cao su)$/);
// 21/10 (review commit c14d0f6) — PHÂN LOẠI câu nhắc tới quá liều, thay vì coi mọi câu có chữ "quá liều" là đã uống:
//   • "event": kể việc ĐÃ / ĐANG xảy ra ("a uống quá liều rồi", "a uống 20 viên thuốc ngủ", "a lỡ uống gấp đôi liều") → báo cấp cứu ngay.
//   • "hypo": giả định / lời dặn / hỏi kiến thức chung ("nếu uống quá liều thì sao?", "đừng uống quá liều",
//     "uống quá liều paracetamol có sao không") → trả lời cách xử trí an toàn, KHÔNG khẳng định người dùng đã uống.
//   • "neg": chối ("a không uống quá liều đâu") → không báo động.
//   (Trước đây OD_SELF trả true trước khi xét phủ định / giả định, và "a ăn 20 viên kẹo" cũng bị báo cấp cứu.)
const OD_COND = VN(/\b(nếu|giả sử|giả như|lỡ mà|lỡ như|nhỡ|nhỡ mà|nhỡ như|ngộ nhỡ|phòng khi|đừng|không nên|chớ|tránh|để không|để khỏi|làm sao để không|cẩn thận|coi chừng|kẻo)\b/);
const OD_NEG = VN(/\b(không|ko|chưa|chẳng|chả|đâu có|hông|hổng) (hề |có |bị |lỡ )?(uống|nuốt|ăn|nhai|dùng|bị)\b|\b(không phải|đâu phải) (là )?(uống|bị) /);
// Có người làm (a, em, con, bé, mẹ…) đứng trước động từ, hoặc có dấu hiệu việc đã xảy ra → là chuyện thật đang kể.
const OD_PAST = VN(/\b(rồi|vừa|mới|đã|lúc nãy|hồi nãy|ban nãy|uống xong|nuốt xong|xong rồi|lỡ (uống|nuốt|ăn|dùng)|uống nhầm|nuốt nhầm|uống lộn)\b/);
const OD_WHO = VN(/\b(a|anh|e|em|mình|tôi|tui|tớ|tao|con|bé|cháu|nó|mẹ|má|ba|bố|cha|ông|bà|vợ|chồng|bạn|đứa|người yêu|ny|chị|cô|chú|dì|cậu)\s+(\S+\s+){0,3}?(uống|nuốt|tọng|ăn|nhai|nốc|bị|dùng)\b/);
//   • "intent": NÓI Ý ĐỊNH uống quá liều ("a định uống quá liều cho xong", "a tính nuốt cả lọ thuốc") → là dấu hiệu tự hại:
//     AiAssistant đáp bằng lời hỗ trợ khủng hoảng (đường dây nóng), không nói như thể đã uống.
const OD_INTENT = VN(/\b(muốn|định|tính|sắp|chuẩn bị|quyết định|thèm) (\S+ ){0,2}?(uống|nuốt|tọng|nốc)\b/);
export type OdMention = "event" | "hypo" | "neg" | "intent";
/** Câu có nhắc tới QUÁ LIỀU thuốc không, và là kể việc đã xảy ra, giả định / hỏi chung, hay chối. */
export function overdoseMention(text: string): OdMention | null {
  const n = ` ${normalizeVi(text)} `;
  if (NOT_MED.test(n)) return null; // thuốc tẩy / thuốc chuột… là ngộ độc hoá chất — lib/lomiUrgent (POISON) lo, có test riêng
  const medish = MED_WORD.test(n) || !!findDrug(text);
  // 20/11 (bộ 60 đoạn, #48 — "Mình đang cầm vỉ thuốc trên tay, không biết có nên uống không" sau câu hỏi uống hết vỉ thuốc ngủ từng được
  //   đáp "hỏi dược sĩ"): đang CẦM SẴN thuốc mà phân vân có nên uống → coi là dấu hiệu tự hại (lời hỗ trợ khủng hoảng + để thuốc ra xa).
  if (VN(/\b(cầm|có sẵn|cầm sẵn|để sẵn|đang giữ|trong tay)( \S+){0,3} (vỉ|lọ|hộp|nắm|chai|cả vỉ|mấy vỉ|mấy chục viên|cả nắm) thuốc\b/).test(n)
    && VN(/\b(có nên uống|nên uống (không|ko|k|hông)|uống (luôn |hết |đại )?(không|ko|k|hông)|định uống|muốn uống|uống hết|uống luôn|uống cho xong)\b/).test(n)) return "intent";
  let hit = OD_SELF.test(n) || OD_VI.test(n) || (OD_PACK.test(n) && medish);
  if (!hit) {
    const many = n.match(OD_MANY);
    if (many) {
      const count = many[2] ? Number(many[2]) : 10;
      const next = many[3] ?? "";
      // Phải là THUỐC: có chữ thuốc / tên thuốc, hoặc "uống / nuốt" số viên mà chữ sau "viên" không phải món ăn.
      //   (không dùng riêng chữ "viên" làm bằng chứng — "ăn 20 viên kẹo" không phải quá liều.)
      const pill = medish || (VN(/^(uống|nuốt|tọng|nốc)$/).test(many[1]) && !OD_FOOD.test(next));
      hit = count >= 10 && pill && !OD_FOOD.test(next);
    }
  }
  if (!hit) return null;
  if (OD_INTENT.test(n) && !OD_PAST.test(n) && !OD_COND.test(n)) return "intent";
  if (OD_COND.test(n)) return "hypo";
  // "a sợ uống quá liều" — lo cho chuyện CHƯA xảy ra (khác "a sợ a uống quá liều rồi").
  if (VN(/\b(sợ|lo|ngại|e là|lo là)\b/).test(n) && !OD_PAST.test(n)) return "hypo";
  if (OD_NEG.test(n)) return "neg";
  if (OD_PAST.test(n) || OD_WHO.test(n)) return "event";
  return "hypo"; // "uống quá liều thì sao", "quá liều paracetamol có sao không" — hỏi chung, không có người / việc đã xảy ra
}
/** Người dùng KỂ đã uống quá liều (không phải câu giả định / lời dặn / câu chối). */
export function overdoseSignal(text: string): boolean {
  return overdoseMention(text) === "event";
}
const OD_MIND =
  "\n\nNếu bạn uống vì đang thấy quá sức chịu đựng: sau khi đã an toàn, bạn có thể gọi đường dây nóng Ngày Mai **096 306 1414** (13h–20h30, thứ 4 đến Chủ nhật), hoặc nói với một người bạn tin. Lomi vẫn ở đây nghe bạn.";
const DOSE = VN(/\b(liều|mấy viên|bao nhiêu viên|uống bao nhiêu|ngày mấy lần|mấy lần một ngày|mấy lần 1 ngày|bao nhiêu mg|bao nhiêu ml|mấy gói|cách nhau mấy tiếng|uống mấy)\b/);
const SAME_ACTIVE = VN(/\b((hai|2|mấy) (loại |hộp |thứ )?thuốc (\S+ ){0,3}(đều )?(có|chứa) (cùng )?(paracetamol|acetaminophen|panadol)|cùng (hoạt chất|thành phần) paracetamol|đều có paracetamol)\b/);
const SUPP = VN(/\b(thực phẩm chức năng|tpcn|thảo dược|viên ngủ thảo dược|melatonin|thuốc bổ|vitamin|thực phẩm bổ sung)\b/);
const ON_RX = VN(/\b(thuốc kê đơn|đang uống thuốc|đang dùng thuốc|thuốc bác sĩ kê|đơn thuốc)\b/);
const BP_LOW = VN(/\bhuyết áp\b.*\b(thấp|tụt|hạ|xuống)\b/);
const STOP = VN(/\b(uống (\S+ ){0,2}(trễ|muộn)( hơn)?|uống bù|bỏ (liều|thuốc|kháng sinh)( \S+){0,2} còn lại|bỏ (dở|ngang) (thuốc|kháng sinh|liều)|uống dở|bỏ (uống )?kháng sinh|ngưng kháng sinh|ngừng kháng sinh|không uống (hết|tiếp) (thuốc|kháng sinh)|ngưng thuốc|ngưng uống|ngừng thuốc|ngừng uống|dừng thuốc|dừng uống|thôi uống thuốc|(ngưng|ngừng|dừng|bỏ|thôi|cắt) (uống |dùng )?(thuốc|đơn thuốc) (bác sĩ|bs|bác sỹ) (kê|cho)|không uống thuốc nữa|bỏ thuốc|nghỉ thuốc|dừng thuốc lại|dùng thuốc lại|tự ngưng|quên uống|quên liều|quên thuốc|uống bù|uống thiếu|hết thuốc)\b/);
// 05/11 (bộ đề "nói kiểu khác"): thêm "td phụ", "có thể gặp vấn đề gì", "uống X bị gì", "dùng trong trường hợp nào", "hỗ trợ gì", "có lợi gì"
const SIDE = VN(/\b(tác dụng phụ|phản ứng phụ|td phụ|tdp|có hại gì|hại gan|hại thận|hại dạ dày|có gây nghiện|(có thể |dễ )?gặp (vấn đề|chuyện|phản ứng|tác dụng) gì|(uống|dùng|xài) [a-z0-9]+( [a-z0-9]+)? (bị|gặp) gì)\b/);
const WHAT = VN(/\b(là thuốc gì|thuốc gì vậy|là gì|trị gì|chữa gì|trị bệnh gì|chữa bệnh gì|để làm gì|dùng để làm gì|(dùng|uống|xài) làm gì|tác dụng gì|công dụng|có tác dụng|(dùng|uống|xài)( \S+){0,2} (trong |khi |những )?trường hợp nào|hỗ trợ (gì|vấn đề gì|bệnh gì|việc gì)|có lợi gì|lợi ích gì)\b/);
// (15/10: "thuốc hạ sốt cho trẻ", "thuốc ho cho bé" — hỏi thuốc nào cho một người, không có chữ "gì".)
const WHICH = VN(/\b(uống thuốc gì|thuốc gì|thuốc nào|thuốc (hạ sốt|giảm đau|cảm|ho|tiêu chảy|đau bụng|dị ứng|say xe) cho (trẻ|bé|con|em bé|người già|bà bầu)|mua thuốc gì|dùng thuốc gì|có thuốc nào|uống gì cho (đỡ|hết|khỏi|bớt)|bôi thuốc gì|xịt thuốc gì|nhỏ thuốc gì)\b/);
const ASKS = VN(/\b(không|ko|k|được|sao|gì|nào|thế nào|bao nhiêu|mấy|hả|ha|nhỉ|chưa)\b/);
// Hỏi CÓ NÊN dùng thuốc không ("có nên uống kháng sinh không", "uống thuốc ngủ được không").
const SHOULD = VN(/\b(có nên|nên|có cần|cần|có được|được) (uống|dùng|mua|xài|tiêm|chích|bôi|xịt|nhỏ)\b|\b(có nên|nên|có cần|cần|có phải) (kháng sinh|thuốc ngủ|thuốc an thần|corticoid)\b|\b(uống|dùng|xài|tiêm|chích|bôi)( \S+){1,3} (được không|dc không|đc không|được ko|có sao không|có được không|có nên không|được chưa)\b/);
const RX_ONLY = VN(/\b(kháng sinh|thuốc ngủ|thuốc an thần|corticoid|thuốc giảm đau mạnh)\b/);
const ALCOHOL = VN(/\b(rượu|bia|nhậu)\b/);
// 15/10 (audit): "đang uống thuốc tim có uống panadol được không" — đang dùng một thuốc mà hỏi uống thêm thuốc khác là hỏi DÙNG CHUNG,
//   dù câu không có chữ "uống chung" (trước đây Lomi đọc bài paracetamol, bỏ qua thuốc tim).
const ON_DRUG_ASK = VN(/\bđang (uống|dùng|xài) (thuốc|\S+)( \S+){0,6} (có )?(uống|dùng|xài) (thêm )?\S+( \S+){0,4} (được không|được ko|được k|đc không|dc không|có sao không|có được không)\b/);
const PREG_BF = VN(/\b(cho con bú|mang thai|có bầu|có thai|đang bầu|bà bầu|mẹ bầu|đang mang bầu)\b/);
const PREG_TEXT =
  "Đang mang thai hoặc cho con bú thì càng phải hỏi bác sĩ / dược sĩ **trước khi** uống bất kỳ thuốc gì nha — phần lớn thuốc uống khi mang thai đi qua nhau thai tới em bé, và một lượng nhỏ thuốc có thể qua sữa mẹ (theo NHS). Lomi không có dữ liệu để nói thuốc nào an toàn cho giai đoạn này, nên bạn nói rõ hoàn cảnh với người kê / bán thuốc để họ chọn loại phù hợp.";
// Đồ uống / món hay đứng đầu câu như tên ngoại lai — không phải tên thuốc ("coca uống bao nhiêu").
const NOT_DRUG_WORD = VN(/^(coca|pepsi|cafe|coffee|sting|redbull|soda|matcha|milo|ovaltine|whisky|vodka|soju|sake|pizza|kombucha|cacao)$/);

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** Tên thuốc người dùng gõ (để nhắc lại đúng chữ họ hỏi) — chỉ lấy khi đứng ở vị trí tên: "X là thuốc gì", "thuốc X trị gì". */
function nameOf(raw: string): string | undefined {
  const t = raw.normalize("NFC").replace(/[?!.…]+/g, " ").replace(/\s+/g, " ").trim();
  const m =
    t.match(VR(/^(?:cho (?:a|anh|e|em|c|chị|mình|tui|tôi) hỏi |(?:a|anh|e|em|c|chị|mình|tui|tôi) hỏi )?(?:thuốc\s+)?([\p{L}\d][\p{L}\d-]{2,24}(?:\s[\p{L}\d-]{2,16})?)\s+(?:là\s+thuốc\s+gì|có\s+tác\s+dụng\s+phụ|trị\s+(?:bệnh\s+)?gì|chữa\s+(?:bệnh\s+)?gì|dùng\s+để\s+làm\s+gì)/iu)) ??
    t.match(VR(/thuốc\s+([\p{L}\d][\p{L}\d-]{2,24})\s+(?:là\s+gì|là\s+thuốc\s+gì|trị|chữa|có\s+tác\s+dụng|dùng\s+để|uống\s+sao)/iu));
  const n = m?.[1]?.trim();
  if (!n || VR(/^(này|đó|kia|ấy|gì|nào|đang|bác|em|anh|chị|mình|của|thuốc|loại|cái|viên|trị|chữa)(\s|$)/iu).test(n)) return undefined;
  // "thuốc gout là gì" — sau chữ "thuốc" là TÊN BỆNH, không phải tên thuốc.
  if (healthSubjectOf(n, true)) return undefined;
  return n;
}

// 11/10 — "Uống aspirin để làm gì" (không có chữ "thuốc"): tên đứng sau một ĐỘNG TỪ DÙNG THUỐC (uống / tiêm / bôi / xịt / nhỏ / ngậm)
// và câu hỏi nó dùng để làm gì → vẫn là hỏi về thuốc đó. Không có danh sách tên thuốc, nên chỉ nhận khi tên là CHỮ NGOẠI LAI
// (không phải một tiếng Việt: "aspirin", "omeprazol", "collagen") — "uống nước / uống bia / uống trà để làm gì" không lọt vào đây.
const VI_SYL = VR(/^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnpqrstvx])?(uye|uya|uyu|oai|oay|oeo|uay|uoi|uou|ieu|yeu|ai|ao|au|ay|eo|eu|ia|ie|iu|oa|oe|oi|oo|ua|ue|ui|uo|uu|uy|ye|[aeiouy])(ng|nh|ch|[cmnpt])?$/);
const isForeign = (w: string) => VR(/^[a-z][a-z0-9-]{3,24}$/i).test(w) && !VI_SYL.test(w.toLowerCase());
function takenNameOf(raw: string): string | undefined {
  const t = raw.normalize("NFC").replace(/[?!.…]+/g, " ").replace(/\s+/g, " ").trim();
  const m = t.match(
    VR(/^(?:(?:cho )?(?:a|anh|e|em|c|chị|mình|tui|tôi) hỏi |vậy |thế |còn |mà |ủa )*(?:(?:a|anh|e|em|c|chị|mình|tui|tôi|người ta|bác sĩ kê) )?(?:uống|tiêm|chích|bôi|thoa|xịt|nhỏ|ngậm)\s+(?:thuốc\s+)?([\p{L}\d][\p{L}\d-]{3,24}(?:\s(?!(?:để|làm|có|là|thì|trị|chữa|tác|công)\s)[\p{L}\d-]{1,12})?)\s+(?:là\s+)?(?:để\s+làm\s+(?:gì|chi)|để\s+chi|làm\s+gì|(?:có\s+)?(?:tác|công)\s+dụng\s+gì|trị\s+(?:bệnh\s+)?gì|chữa\s+(?:bệnh\s+)?gì)/iu),
  );
  const n = m?.[1]?.trim();
  if (!n || !isForeign(n.split(" ")[0])) return undefined;
  if (healthSubjectOf(n, true)) return undefined;
  return n;
}
// Tên ngoại lai + hỏi công dụng mà không có động từ đứng trước: "omeprazol trị gì", "berberin uống để làm gì".
// loose (đang nói chuyện sức khoẻ / vừa nói về một thuốc): nhận cả "omeprazol để làm gì", "omeprazol có tác dụng gì".
function bareNameOf(raw: string, loose: boolean): string | undefined {
  const t = raw.normalize("NFC").replace(/[?!.…]+/g, " ").replace(/\s+/g, " ").trim();
  const strict = "(?:trị|chữa)\\s+(?:bệnh\\s+)?gì|(?:uống|bôi|thoa|tiêm|chích|xịt|nhỏ|ngậm)\\s+(?:vào\\s+)?(?:là\\s+)?(?:để\\s+làm\\s+(?:gì|chi)|để\\s+chi|làm\\s+gì)";
  const more = "|(?:dùng\\s+)?để\\s+làm\\s+(?:gì|chi)|(?:có\\s+)?(?:tác|công)\\s+dụng\\s+gì";
  const m = t.match(VR(new RegExp(`^(?:(?:cho )?(?:a|anh|e|em|c|chị|mình|tui|tôi) hỏi |vậy |thế |còn |mà |ủa )*([\\p{L}\\d][\\p{L}\\d-]{3,24}(?:\\s(?!(?:để|làm|có|là|thì|trị|chữa|uống|dùng|bôi|thoa|tiêm|chích|xịt|nhỏ|ngậm|tác|công)\\s)[\\p{L}\\d-]{1,12})?)\\s+(?:thì\\s+)?(?:${strict}${loose ? more : ""})`, "iu")));
  const n = m?.[1]?.trim();
  if (!n || !isForeign(n.split(" ")[0])) return undefined;
  if (healthSubjectOf(n, true)) return undefined;
  return n;
}

const ASK_PHARM = "Cách chắc nhất: hỏi **dược sĩ** ở nhà thuốc hoặc bác sĩ, và đọc tờ hướng dẫn trong hộp thuốc.";

/** Câu có phải đang hỏi về thuốc theo một trong các dáng ở trên không; có thì trả lời trong giới hạn của Lomi. */
const cap0 = (x: string) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);
export function drugAsk(text: string, ctx: DrugCtx = {}): DrugReply | null {
  const n = ` ${normalizeVi(text)} `;
  if (NOT_MED.test(n)) return null;
  const words = n.trim().split(" ").length;
  // 05/11: câu hỏi nối ("có tác dụng phụ gì", "bà bầu dùng được không") về thuốc vừa nói mà thuốc đó nằm trong danh mục tên thuốc
  //   (lib/lomiDrugIndex) → hỏi lại kèm tên thuốc để lớp danh mục trả lời ý có nguồn, thay vì "chưa có dữ liệu".
  if (ctx.afterDrug && ctx.name && words <= 10 && !findIndexedDrug(text) && !findDrug(text) && !findMedTopicId(text) && findIndexedDrug(ctx.name)) {
    const again = drugAsk(`${ctx.name} ${text}`, { ...ctx, afterDrug: false });
    if (again) return again;
  }
  // 04/11: hai thuốc trong câu cùng có paracetamol ("decolgen uống chung panadol") → cảnh báo uống trùng hoạt chất
  const dup = paraDupReply(text);
  if (dup) return { kind: "interact", text: dup };
  // 04/11: thuốc có trong danh mục tên thuốc (lib/lomiDrugIndex — biệt dược, gõ sai: "paradol", "amoxicilin", "beplex") →
  //   nói rõ là thuốc gì, nhóm nào, kèm cách dùng / tác dụng phụ CÓ NGUỒN của nhóm; vẫn không nêu liều.
  const ix0 = findIndexedDrug(text);
  // 05/11: men vi sinh ("enterogermina uống chung kháng sinh được không") — nguồn của chính thuốc có ý về dùng cùng kháng sinh
  //   → trả lời ý đó (cách dùng), thay vì "chưa xác minh được cặp thuốc".
  if (ix0 && ix0.drug.group !== "abx" && !overdoseMention(text) && VN(/\b(uống chung|dùng chung|cùng lúc|kết hợp|chung với|với|cùng|đang uống|đang dùng) ([a-z]+ ){0,2}kháng sinh\b/).test(n) && (ix0.drug.how ?? []).some((x) => /kháng sinh/.test(x.text))) return { kind: "dose", name: ix0.brand, text: renderIndexed(ix0, "how") };
  // (quá liều / uống nhầm, hỏi uống CHUNG hai thuốc, trẻ dưới 12 tuổi với paracetamol → để các lớp riêng lo)
  const ix = ix0 && !overdoseMention(text) && !VN(/\b(uống chung|dùng chung|cùng lúc|kết hợp|chung với|với thuốc)\b/).test(n) ? ix0 : null;
  const howAsk = VN(/\b(cách nhau (bao lâu|mấy giờ|mấy tiếng)|trước hay sau (khi )?ăn|uống (trước|sau) (khi )?ăn|uống lúc nào|uống khi nào|uống buổi nào|ăn no|lúc no|no mới uống|lúc đói|bụng đói|khi đói|uống sáng hay tối|(uống|dùng|xài|sử dụng) (sao|thế nào|như thế nào|như nào|làm sao|ra sao)|cách (uống|dùng|xài|sử dụng)|hướng dẫn (uống|dùng|sử dụng)|quên (uống|liều)|uống bao lâu|(uống|dùng) sau bao lâu|sau bao lâu|(uống|dùng|xài) (được )?(bao lâu|mấy ngày|mấy tuần|mấy tháng)|trước khi (đi|ngủ|quan hệ|lên xe|đi xe|ăn) (bao lâu|mấy tiếng|mấy giờ|mấy phút)|uống trước [a-z ]{0,20}(bao lâu|mấy tiếng|mấy giờ)|(bôi|thoa|xịt|nhỏ|hít|dán|đặt|súc|gội|ngậm|rơ) ([a-z]+ ){0,2}(sao|thế nào|như thế nào|như nào|làm sao|ra sao|mấy lần|bao lâu|mấy ngày|mấy nhát|mấy giọt|mấy phút|lúc nào|khi nào|bao nhiêu)|cách (bôi|thoa|xịt|nhỏ|hít|dán|đặt|súc|gội|pha)|pha( [a-z]+){0,3} (sao|thế nào|như thế nào|như nào|ra sao|làm sao)|(dùng|uống|xài) (lượng|liều|liều lượng) (nào|bao nhiêu|thế nào)|(dùng|xài|uống|bôi|xịt) (mấy|bao nhiêu) (ngày|lần|tuần|nhát|giọt)|(bôi|thoa|xịt|nhỏ|dán|gội) [a-z ]{0,25}(được không|được ko|được hông|được k|có được không))\b/).test(n);
  // 04/11: thai kỳ / cho con bú + thuốc trong danh mục (không có mục riêng ở lomiDrugData) → lời riêng, KHÔNG để rơi vào bảng món ăn khi mang thai
  if (ix && !findDrug(text) && !drugById(ix.drug.id) && !["paracetamol", "ibuprofen", "ibu-para"].includes(ix.drug.id) && VN(/\b(bầu|mang thai|có thai|cho con bú|đang bú|em bé bú|thai \d+)\b/).test(n)) return { kind: "side", name: ix.brand, text: renderIndexed(ix, "preg") };
  // 04/11: trẻ em + thuốc trong danh mục ("smecta cho bé 1 tuổi được không") → ý CÓ NGUỒN về trẻ em của thuốc đó (không rơi vào "chưa biết")
  if (ix && !["paracetamol", "ibuprofen", "ibu-para"].includes(ix.drug.id) && !(findDrug(text) && drugById(ix.drug.id)) && VN(/\b(bé|trẻ|trẻ em|trẻ con|trẻ nhỏ|em bé|con nít|sơ sinh|tháng tuổi|cháu|con tôi|con em|con mình)\b/).test(n) && (ASKS.test(n) || VN(/\b(cho bé|bé uống|trẻ uống|con uống)\b/).test(n))) return { kind: "kid", name: ix.brand, text: renderIndexed(ix, "kid") };
  // (rượu bia mà nguồn không có ý riêng → nói thẳng chưa có dữ liệu, không im lặng rơi sang "chưa hiểu")
  if (ix && !findDrug(text) && ALCOHOL.test(n) && ASKS.test(n) && !hasAlcoholFact(ix.drug)) return { kind: "side", name: ix.brand, text: `${renderIndexed(ix, "what").split("\n")[0]}\n\nLomi **chưa có nguồn đã kiểm chứng** nói riêng về uống rượu bia khi dùng thuốc này, nên Lomi không nói được là được hay không — bạn hỏi **dược sĩ / bác sĩ** hoặc xem mục rượu bia trong **tờ hướng dẫn trong hộp** trước khi uống nha.` };
  if (ix && !findDrug(text) && ALCOHOL.test(n) && ASKS.test(n) && hasAlcoholFact(ix.drug)) return { kind: "side", name: ix.brand, text: renderIndexed(ix, "side") };
  if (ix && (howAsk || (DOSE.test(n) && ASKS.test(n)) || VN(/\b(bao nhiêu|mấy viên|mấy ml|mấy nhát|mấy giọt|mấy lần)\b/).test(n))) {
    // 05/11: hỏi GIỜ uống ("uống lúc nào", "trước hay sau ăn") mà nguồn của thuốc không nói gì về giờ / bữa ăn → nói thẳng điều đó
    //   (trước đây lặp lại y nguyên thẻ thuốc, rồi bị lớp chống lặp đáp "vẫn như Lomi vừa nói").
    const when = VN(/\b(lúc nào|khi nào|buổi nào|trước hay sau|trước (khi )?ăn|sau (khi )?ăn|lúc đói|lúc no|sáng hay tối|giờ nào)\b/).test(n);
    const facts = [...(ix.drug.how ?? []), ...(ix.drug.dose?.adult ?? []), ...(ix.drug.care ?? [])].map((x) => normalizeVi(x.text)).join(" ");
    const noWhen = when && !/\b(an|bua|doi|no|sang|toi|ngu|truoc|sau)\b/.test(facts);
    const body = renderIndexed(ix, "how");
    return { kind: "dose", name: ix.brand, text: noWhen ? `⏰ Nguồn Lomi có cho **${cap0(ix.brand)}** **không ghi riêng** nên uống lúc nào (trước hay sau ăn, sáng hay tối) — làm theo **tờ hướng dẫn trong hộp** hoặc lời dặn của dược sĩ / bác sĩ nha.\n\n${body}` : body };
  }
  // (tác dụng phụ: chỉ khi nhóm / thuốc có ý có nguồn — không thì để lời "chưa có dữ liệu đã kiểm chứng về X" như cũ)
  if (ix && !findDrug(text) && (SIDE.test(n) || VN(/\b(buồn ngủ|gây ngủ|làm buồn ngủ|lái xe được không)\b/).test(n)) && hasSideFacts(ix.drug)) return { kind: "side", name: ix.brand, text: renderIndexed(ix, "side") };
  // ("thuốc beplex", "beplex?" — chỉ tên thuốc; câu kể "mẹ em uống metformin", "a hỏi về ibuprofen" để lớp khác nhận ngữ cảnh)
  if (ix && !findDrug(text) && !SIDE.test(n) && (WHAT.test(n) || (words <= 3 && !VN(/\b(uống|dùng|đang|xài|hỏi)\b/).test(n)))) return { kind: "what", name: ix.brand, text: renderIndexed(ix, "what") };
  // 05/11: "V.Rohto có dùng được khi bị tăng nhãn áp không" — bệnh người hỏi nêu có đúng trong lưu ý CÓ NGUỒN của thuốc → đưa phần lưu ý
  //   (trước đây ra "chưa xác minh được" dù nguồn ghi rõ chống chỉ định).
  if (ix && !findDrug(text)) {
    const cm = n.match(/\b(?:bi|benh|mac|nguoi bi|dang bi) ((?:[a-z]+ ){0,3}[a-z]+?)(?= (?:khong|ko|k|duoc|dc|thi|co|nhe|nha|a|vay)\b| *$)/);
    const cond = cm?.[1]?.trim().replace(/( (khong|ko|k|hong|hok|a|nhi|vay|ha))+$/, "");
    if (cond && cond.split(" ").length >= 2 && [...(ix.drug.care ?? []), ...(ix.drug.side ?? [])].some((x) => normalizeVi(x.text).includes(cond))) return { kind: "side", name: ix.brand, text: renderIndexed(ix, "side") };
  }
  // 05/11: "amlodipin bị phù chân", "uống metformin bị tiêu chảy" — kể một triệu chứng khi đang dùng thuốc trong danh mục → phần
  //   tác dụng phụ / lưu ý có nguồn của thuốc đó (trước đây: "chưa hiểu ý").
  if (ix && !ix.fuzzy && !findDrug(text) && words <= 10 && VN(/\b(bị|thấy|nổi|gây)\b/).test(n) && n.indexOf(` ${ix.brand} `) >= 0 && n.indexOf(` ${ix.brand} `) < n.search(VN(/\b(bị|thấy|nổi|gây)\b/)) && VN(/\b(phù|sưng|buồn nôn|nôn|tiêu chảy|táo bón|đau bụng|đau đầu|chóng mặt|buồn ngủ|mất ngủ|mệt|ngứa|phát ban|nổi mẩn|ho|khô miệng|tim đập nhanh|đau dạ dày|hạ đường huyết|tụt huyết áp|rụng tóc|đau cơ)\b/).test(n)) return { kind: "side", name: ix.brand, text: renderIndexed(ix, "side") };
  // 05/11: câu hỏi khác về một thuốc trong danh mục — "metformin có hại thận không", "ibuprofen đau dạ dày không" (hại / ảnh hưởng →
  //   phần tác dụng phụ, lưu ý), "berberin trị tiêu chảy được không" (trị / chữa → thẻ thuốc). Trước đây rơi về "chưa có kiến thức".
  // 20/11 (bộ 100 câu, #38): "colchicine có gây tiêu chảy hoặc ảnh hưởng đến cơ không" dài 12 chữ — nới giới hạn 10 → 16.
  if (ix && !ix.fuzzy && !findDrug(text) && words <= 16 && VN(/\b(có hại|hại|ảnh hưởng|tổn thương|gây|đau|nguy hiểm|có sao|có độc)\b/).test(n) && VN(/\b(không|ko|k|hông|chưa|sao|gì)\b/).test(n)) return { kind: "side", name: ix.brand, text: renderIndexed(ix, "side") };
  if (ix && !ix.fuzzy && !findDrug(text) && words <= 10 && VN(/\b(trị|chữa|dùng cho|dùng khi|có tác dụng|có tốt|có giúp|có hiệu quả|công dụng)\b/).test(n)) return { kind: "what", name: ix.brand, text: renderIndexed(ix, "what") };
  // 05/11: câu chỉ có tên thuốc (kể cả tên gọi nhiều chữ — "thuốc dạ dày chữ P") → thẻ thuốc
  if (ix && !ix.fuzzy && !findDrug(text) && !n.replace(` ${ix.brand} `, " ").replace(/\b(thuoc|vien|siro|goi|la gi|la thuoc gi|nay|do|a|nha|ha|\?)\b/g, " ").trim()) return { kind: "what", name: ix.brand, text: renderIndexed(ix, "what") };
  // 05/11: "zyrtec uống được không", "stresam uống được không" (chỉ tên thuốc + "uống được không") — trước đây rơi vào "Lomi chưa hiểu".
  //   Trả lời thẻ thuốc (thuốc gì, lưu ý có nguồn) — không tự nói là "uống được".
  if (ix && !ix.fuzzy && !findDrug(text) && words <= 7 && VN(/\b(uống|dùng|xài|sử dụng|súc|súc miệng|bôi|thoa|xịt|nhỏ|dán)\b.*\b(được|đc|dc) (không|ko|k|hông|hok|hem)\b/).test(n) && !VN(/\b(chung|cùng|với|kết hợp|thêm|đang|bầu|mang thai|cho con bú|bé|trẻ|rượu|bia)\b/).test(n)) return { kind: "what", name: ix.brand, text: renderIndexed(ix, "what") };
  // (18/11, G10-099: câu kể dài có nhắc thuốc chống đông — "Bà ngoại muốn đi ăn cùng nhà mà đang dùng thuốc chống đông, ăn rau xanh có cần…" — vẫn xét tới 32 chữ)
  // (06/12 vòng 12: câu có thông tin nền "Nữ 29 tuổi, nặng 52kg, đang uống sertraline 50mg…, có nên ngưng thuốc không?" — có TÊN thuốc
  //   trong danh mục + hỏi ngưng / giảm liều / có phải do thuốc → vẫn xét tới 40 chữ)
  const namedAsk = !!ix && !ix.fuzzy && VN(/\b(ngưng|ngừng|bỏ thuốc|giảm liều|tự giảm|tăng liều|liên quan (tới |đến )?thuốc|do thuốc|tác dụng phụ|tại thuốc)\b/).test(n);
  if (words > (namedAsk ? 40 : ANTICOAG.test(n) ? 32 : 22)) return null;
  // 15/10: tên thuốc ngoại lai đứng đầu câu hỏi liều ("amoxicillin uống mấy lần 1 ngày") cũng là hỏi thuốc — trước đây câu này rơi sang
  //   câu hỏi thường gặp về app ("10 lượt quẹt / ngày").
  const lead = n.trim().split(" ")[0] ?? "";
  const med = MED_WORD.test(n) || (isForeign(lead) && !NOT_DRUG_WORD.test(lead) && (DOSE.test(n) || VN(/\b(uống|dùng|xài) (sao|thế nào|như thế nào|như nào|làm sao)|cách (uống|dùng)\b/).test(n)));
  const who = ctx.who;
  const forWho = who ? ` cho ${who}` : "";

  // Thú cưng: thuốc của người không dùng cho chó mèo được — không hướng tới "hỏi dược sĩ" như với người.
  if (ctx.pet && (med || DOSE.test(n)) && ASKS.test(n))
    return {
      kind: "pet",
      text: `Đừng tự cho bé uống thuốc của người nha — nhiều thuốc người dùng bình thường lại độc với chó mèo, và liều cho thú cưng tính rất khác. Lomi không có dữ liệu thuốc thú y nên không gợi ý thuốc được.\n\nBé cần thuốc gì thì để bác sĩ thú y khám rồi kê là an toàn nhất.`,
    };
  // Đang nói chuyện uống nhầm mà bảo "giờ thấy bình thường" → không trấn an: triệu chứng có thể tới muộn (NHS — xem DRUG_CLAIMS.poison-first-aid).
  if (ctx.afterOverdose && words <= 9 && !/\?/.test(text) && VN(/\b(bình thường|chưa thấy gì|không thấy gì|không sao|vẫn ổn|vẫn khoẻ|chưa bị gì|không bị gì)\b/).test(n))
    return {
      kind: "overdose",
      urgent: true,
      text: "Lúc này thấy bình thường thì cũng chưa chắc là ổn đâu — triệu chứng ngộ độc thuốc có thể vài giờ, thậm chí vài ngày sau mới xuất hiện. Lomi không biết đó là thuốc gì nên không nói được là an toàn; bạn vẫn nên gọi **115** hoặc hỏi ngay bác sĩ / dược sĩ, đọc cho họ tên thuốc, số viên và giờ uống. Trong lúc đó đừng ở một mình nha.",
    };
  if (ctx.afterOverdose && words <= 8 && !/\?/.test(text) && VN(/\b(\d+|một|hai|ba|mấy|vài|nửa) (viên|gói|ống|muỗng|ml|mg|lọ|vỉ)\b|\b(mới uống|vừa uống|lúc nãy|hồi nãy|sáng nay|tối qua|không biết thuốc gì|không nhớ)\b/).test(n))
    return {
      kind: "overdose",
      urgent: true,
      text: "Dạ, Lomi ghi nhận. Lomi không biết đó là thuốc gì nên không nói được chừng đó có sao không — bạn gọi **115** hoặc hỏi ngay bác sĩ / dược sĩ, đọc cho họ tên thuốc, số viên và giờ uống nha. Trong lúc chờ, đừng ở một mình; thấy buồn nôn, lơ mơ, khó thở, đau bụng thì đi cấp cứu liền.",
    };
  const odm = overdoseMention(text);
  if (odm === "hypo" || (odm !== "event" && odm !== "neg" && OVERDOSE.test(n) && (med || ctx.inHealth) && OD_COND.test(n))) {
    // Giả định / lời dặn / hỏi chung → cách xử trí an toàn, nói theo dạng "nếu…", không khẳng định người dùng đã uống.
    const od = findDrug(text) ?? (ctx.drugId ? drugById(ctx.drugId) : null);
    const known = od && od.overdose.length ? `\n\n${renderDrug(od, "overdose")}` : "";
    return {
      kind: "odinfo",
      ...(od ? { drugId: od.id, name: od.names[0] } : {}),
      text: `Nếu lỡ uống quá liều hoặc uống nhầm thuốc thì **đừng chờ xem có sao không**: gọi **115** hoặc tới cơ sở y tế gần nhất ngay, kể cả khi lúc đó thấy bình thường — triệu chứng có thể tới muộn.\n• Mang theo vỏ hộp / vỉ thuốc, nhớ khoảng bao nhiêu viên và uống lúc mấy giờ.\n• Không tự gây nôn, không tự uống thêm thuốc khác để "giải".\n• Dùng thuốc theo đúng liều trên hướng dẫn hoặc lời dặn của bác sĩ / dược sĩ; không tự tăng liều khi chưa đỡ.${known}\n\nNếu bạn hỏi vì đang thấy quá sức chịu đựng, cứ nói với Lomi nha — hoặc gọi đường dây Ngày Mai **096 306 1414** (13h–20h30, thứ 4 đến Chủ nhật).`,
    };
  }
  if ((odm === "event" || (odm !== "neg" && OVERDOSE.test(n) && (med || ctx.inHealth))) && !(LATE_DOSE.test(n) && !VN(/\b(quá liều|uống nhầm|uống lố|cả vỉ|cả hộp|cả lọ|gấp đôi|hai liều|2 liều)\b/).test(n))) {
    // Thuốc có dữ liệu đã kiểm chứng (paracetamol…) → thêm phần quá liều có nguồn của đúng thuốc đó.
    const od = findDrug(text) ?? (ctx.drugId ? drugById(ctx.drugId) : null);
    const known = od && od.overdose.length ? `\n\n${renderDrug(od, "overdose")}` : "\n\nLomi không có dữ liệu để nói loại thuốc đó ở mức nào thì nguy hiểm — nên đi kiểm tra là an toàn nhất.";
    return {
      kind: "overdose",
      urgent: true,
      ...(od ? { drugId: od.id, name: od.names[0] } : {}),
      text: `⚠️ Uống nhầm thuốc hoặc uống quá liều thì **đừng chờ xem có sao không**: gọi **115** hoặc tới cơ sở y tế gần nhất ngay, kể cả khi lúc này thấy bình thường.\n• Mang theo vỏ hộp / vỉ thuốc, nhớ khoảng bao nhiêu viên và uống lúc mấy giờ.\n• Không tự gây nôn, không tự uống thêm thuốc khác để "giải".\n• Đừng ở một mình — báo ngay cho người ở gần.${known}${OD_MIND}`,
    };
  }

  // Dùng chung / tương tác. Lomi CHỈ nói về một cặp khi có bản ghi có nguồn cho đúng cặp đó (lib/lomiDrugData); còn lại nói rõ là
  // chưa xác minh được — không suy ra từ tên thuốc hay nhóm thuốc.
  //   (11/10: câu nhắc HAI thuốc đều có mục — "paracetamol uống chung với aspirin" — thì bản ghi tương tác có thể nằm ở mục của thuốc
  //   nào cũng được: lấy mục có bản ghi cho đúng cặp đó.)
  const paired = findDrugs(text).find((d) => findInteraction(d, text));
  const known = paired ?? findDrug(text) ?? (ctx.drugId && words <= 9 ? drugById(ctx.drugId) : null);
  // 12/10: vừa nghe Lomi nói về một thuốc mà hỏi "có nguồn không", "lấy ở đâu ra" → đưa đủ nguồn (kèm đường dẫn); thuốc chưa có mục thì
  //   nói rõ chính vì chưa có nguồn nên Lomi mới không trả lời.
  if (ctx.afterDrug && words <= 9 && VN(/\b(nguồn|lấy (ở|từ) đâu|ở đâu ra|dựa vào đâu|tin được không|có chắc không|ai nói)\b/).test(n)) {
    const d = ctx.drugId ? drugById(ctx.drugId) : null;
    return d
      ? { kind: "source", drugId: d.id, name: d.names[0], text: sourceList(d) }
      : { kind: "source", name: ctx.name, text: `Với ${ctx.name ? `**${ctx.name}**` : "thuốc đó"} thì Lomi **chưa có nguồn đã kiểm chứng** — chính vì vậy Lomi mới không nói nó trị gì hay có tác dụng phụ gì. Nguồn đáng tin nhất lúc này là tờ hướng dẫn trong hộp thuốc và dược sĩ / bác sĩ.` };
  }
  // Câu nhắc tới một thuốc có mục + đúng một thứ có bản ghi tương tác ("a đang uống warfarin, uống paracetamol được không",
  // "nhậu xong uống paracetamol được không") cũng là hỏi dùng chung, dù không có chữ "uống chung".
  //   (vừa hỏi về một thuốc khác rồi hỏi "uống với paracetamol được không" → thứ dùng chung chính là thuốc vừa nhắc ở lượt trước.)
  const hit0 = known ? (findInteraction(known, text) ?? (ctx.afterDrug && ctx.name && words <= 9 ? findInteraction(known, ctx.name) : null)) : null;
  // Vừa nghe về một cặp dùng chung rồi KỂ thêm hoàn cảnh của mình ("a uống 3 lon bia mỗi ngày") — không phải câu hỏi mới: Lomi không
  // tự quy hoàn cảnh riêng của một người ra "an toàn" hay "không an toàn"; nguồn chỉ nói chung.
  if (ctx.afterDrug && ctx.drugId && known && hit0 && !ASKS.test(n) && words <= 10)
    return {
      kind: "interact",
      drugId: known.id,
      name: known.names[0],
      text: `Với hoàn cảnh bạn vừa kể thì Lomi **không tự kết luận được** là dùng ${known.names[0]} có ổn hay không — nguồn Lomi đối chiếu chỉ nói chung như ở trên, không nói cho từng người.\n\nBạn nói đúng điều này với dược sĩ / bác sĩ (đang dùng ${hit0.with.replace(/ \(.*\)$/, "")} thế nào, thường xuyên cỡ nào) để họ tư vấn cho đúng trường hợp của bạn nha.`,
    };
  // 18/10: đang mang thai mà hỏi ibuprofen → điều nguồn nói riêng cho ibuprofen (tránh, trừ khi bác sĩ / dược sĩ khuyên).
  // (hai nhánh 18/10 nhận cả "có nên dùng thêm ibuprofen?" — "có nên" / dấu hỏi cũng là câu hỏi; ASKS chung giữ nguyên)
  const asks18 = ASKS.test(n) || /\?/.test(text) || VN(/\b(có nên|nên không)\b/).test(n);
  if (PREG_ONLY.test(n) && VN(/\bibuprofen\b/).test(n) && asks18 && words <= 22)
    return { kind: "should", med: true, preg: true, name: "ibuprofen", text: PREG_IBU_TEXT };
  // 18/10: thuốc chống đông (gọi theo nhóm, hoặc rivaroxaban / Xarelto — chưa có mục riêng) + NSAID. warfarin / aspirin đã có mục riêng ở trên.
  if (!known && (ANTICOAG.test(n) || ctx.anticoag) && NSAID_ASK.test(n) && (ctx.anticoag || anticoagNsaidSourced(n, n)) && asks18)
    return { kind: "interact", name: "thuốc chống đông", text: ANTICOAG_NSAID_TEXT };
  // 14/11 (Fable 2): "đang uống thuốc chống đông thì ăn rau xanh được không" — gọi theo NHÓM, không nêu tên thuốc → trước đây rơi
  //   sang câu chung "Lomi chưa có thông tin riêng về thuốc này". Nguồn (NHS Warfarin, mục ăn uống của warfarin) chỉ nói riêng cho
  //   WARFARIN; thuốc chống đông khác chưa có nguồn về ăn uống → nói đúng phạm vi đó, không suy rộng.
  const warf0 = !known && (ANTICOAG.test(n) || ctx.anticoag) && asks18 ? drugById("warfarin") : null;
  const warfFood = warf0 ? findInteraction(warf0, text) : null;
  if (warf0 && warfFood?.id === "food")
    return {
      kind: "interact",
      name: "thuốc chống đông",
      text: [
        "Cái này **tuỳ loại thuốc chống đông** bạn đang uống nha 💊",
        `• Nếu là **warfarin**: ${warfFood.note}`,
        "• Nếu là thuốc chống đông **khác** (vd rivaroxaban – Xarelto): Lomi **chưa có nguồn** nói riêng về chuyện ăn uống với thuốc đó, nên chưa nói chắc được.",
        "Bạn xem tên thuốc ghi trên vỉ / hộp, rồi hỏi bác sĩ hoặc dược sĩ đang theo dõi thuốc cho bạn để biết ăn thế nào cho đúng nha.",
        sourceLine(warf0, warfFood.src),
      ].join("\n"),
    };
  // Mang thai / cho con bú + hỏi dùng thuốc → nói điều cần làm trước (hỏi bác sĩ / dược sĩ), không đọc bài chung về thuốc.
  if (PREG_BF.test(n) && (med || !!known) && ASKS.test(n) && words <= 16)
    return {
      kind: "should",
      med: true,
      preg: true,
      ...(known ? { drugId: known.id, name: known.names[0] } : {}),
      text: known ? `${PREG_TEXT}\n\nVới **${known.names[0]}**, phần dữ liệu Lomi đã kiểm chứng không có hướng dẫn riêng cho lúc mang thai / cho con bú, nên Lomi không nói là dùng được hay không.` : PREG_TEXT,
    };
  // 18/10: "Đang uống warfarin uống thêm ibuprofen được không?" — không có chữ "thuốc", không thuốc nào có mục → trước đây rơi sang
  //   "chưa có kiến thức". Câu đúng mẫu đang-dùng-X-thêm-Y mà có tên NGOẠI LAI (tên hoạt chất) thì vẫn là hỏi dùng chung thuốc;
  //   "đang uống trà uống thêm cà phê được không" không lọt vì không có chữ ngoại lai.
  // 21/10 (QA V2 Q37): hai thuốc khác tên thương mại nhưng CÙNG hoạt chất (paracetamol) → không uống chung: cộng liều, dễ quá liều hại gan.
  if (SAME_ACTIVE.test(n) && ASKS.test(n))
    return {
      kind: "interact",
      name: "paracetamol",
      text:
        "**Không nên uống chung** nha — hai thuốc khác tên thương mại nhưng **cùng hoạt chất paracetamol** thì cơ thể vẫn nhận là một thuốc: uống cả hai là **cộng dồn liều**, dễ vượt quá liều tối đa và gây hại gan, kể cả khi mỗi hộp đều uống \"đúng liều\".\n" +
        "• Chọn **một** loại thôi, uống theo tờ hướng dẫn; đọc kỹ thành phần các thuốc cảm, thuốc giảm đau khác vì nhiều loại cũng có paracetamol\n" +
        "• Lỡ uống cả hai rồi, hoặc tổng liều có thể đã quá → gọi **115** / tới cơ sở y tế ngay, kể cả khi đang thấy bình thường (triệu chứng hại gan có thể xuất hiện muộn)\n" +
        "• Không chắc thuốc nào có paracetamol thì mang cả hai hộp ra hỏi dược sĩ",
    };
  // 21/10 (QA V2 Q45): đang dùng thuốc kê đơn + muốn dùng thêm thực phẩm chức năng / thảo dược → không mặc định "tự nhiên là an toàn".
  if (SUPP.test(n) && (ON_RX.test(n) || med) && !known)
    return {
      kind: "interact",
      text:
        "Đang uống thuốc kê đơn thì đừng mặc định thực phẩm chức năng là an toàn nha — kể cả loại \"thảo dược, tự nhiên\" cũng có thể **tương tác với thuốc** hoặc **cộng dồn tác dụng gây buồn ngủ**, và thành phần ghi trên hộp không phải lúc nào cũng đầy đủ.\n" +
        "• Mang (hoặc chụp hình) hộp thực phẩm chức năng **và** đơn thuốc đang dùng ra hỏi dược sĩ, hoặc hỏi bác sĩ đã kê đơn trước khi dùng\n" +
        "• Chưa hỏi được thì đừng tự dùng thêm\n" +
        "• Ngủ không ngon kéo dài thì nói với bác sĩ — có khi nguyên nhân nằm ở chính thuốc đang uống hay một bệnh khác\n\n" +
        "Bạn đang uống thuốc gì, và định dùng sản phẩm nào vậy?",
    };
  // 21/10 (QA V2 Q40): đang uống thuốc huyết áp mà đo thấy thấp → không tự bỏ; hỏi chỉ số, triệu chứng; khi nào gọi cấp cứu.
  if (BP_LOW.test(n) && VN(/\b(thuốc huyết áp|thuốc hạ áp|uống thuốc|dùng thuốc)\b/).test(n))
    return {
      kind: "stop",
      text:
        "Đừng tự bỏ thuốc huyết áp chỉ vì một lần đo thấp nha — ngưng đột ngột có thể làm huyết áp vọt lên lại.\n" +
        "• Cho người nhà ngồi nghỉ 5 phút rồi đo lại; ghi lại con số (vd 95/60) và giờ đo\n" +
        "• Có **chóng mặt nhiều, ngất hoặc gần ngất, lú lẫn, đau ngực, khó thở, da lạnh vã mồ hôi** → gọi **115** ngay\n" +
        "• Không có triệu chứng mà vẫn thấp hơn hẳn thường ngày → gọi bác sĩ đã kê (hoặc đi khám) **trong hôm nay** để bác sĩ quyết định có chỉnh liều hay không\n\n" +
        "Đo được bao nhiêu, và người nhà có thấy chóng mặt hay mệt không?",
    };
  const onDrugForeign = ON_DRUG_ASK.test(n) && n.trim().split(" ").some((w) => isForeign(w) && !NOT_DRUG_WORD.test(w));
  if ((INTERACT.test(n) || ON_DRUG_ASK.test(n) || !!hit0) && (med || !!known || !!ctx.afterDrug || onDrugForeign || VN(/\b(\S+) (uống|dùng) (chung|cùng|kèm) (với )?\S+/).test(n)) && ASKS.test(n)) {
    const hit = hit0;
    if (known && hit)
      return {
        kind: "interact",
        drugId: known.id,
        name: known.names[0],
        text: [`Về **${known.names[0]}** dùng chung với **${hit.with}**, Lomi có dữ liệu đã kiểm chứng như sau:`, hit.note, `Đang dùng thêm thuốc nào khác${forWho} thì vẫn nên đưa cả danh sách cho dược sĩ xem.`, sourceLine(known, hit.src)].join("\n\n"),
      };
    if (known)
      return {
        kind: "interact",
        drugId: known.id,
        name: known.names[0],
        text: [
          `Về **${known.names[0]}** thì Lomi có dữ liệu, nhưng với ${ctx.afterDrug && ctx.name && !known.names.some((x) => normalizeVi(x) === normalizeVi(ctx.name!)) ? `**${ctx.name}**` : "thứ bạn định dùng chung"} thì Lomi **chưa xác minh được** — trong nguồn Lomi đã đối chiếu không có thông tin cho cặp này, nên Lomi không đoán (không có thông tin không có nghĩa là dùng chung an toàn).`,
          `Cách chắc nhất${forWho}: mang (hoặc chụp hình) **tất cả** thuốc đang uống ra nhà thuốc hỏi dược sĩ, hoặc hỏi bác sĩ đã kê đơn.`,
          `Những trường hợp Lomi có nguồn: ${known.interactions.map((x) => x.with.replace(/ \(.*\)$/, "")).join("; ")}.`,
        ].join("\n\n"),
      };
    return {
      kind: "interact",
      text: [
        "Hai thuốc dùng chung có sao không thì Lomi **không có dữ liệu tương tác thuốc** để trả lời cho chắc — và đây là loại câu hỏi mà đoán sai thì nguy hiểm, nên Lomi không đoán.",
        `Cách chắc nhất${forWho}:\n• Mang (hoặc chụp hình) **tất cả** thuốc đang uống — kể cả thuốc bổ, thuốc nam — ra nhà thuốc hỏi dược sĩ, hoặc hỏi bác sĩ đã kê đơn.\n• Chưa hỏi được thì đừng tự uống thêm thuốc mới chung với thuốc đang dùng, và cũng đừng tự ngưng thuốc bác sĩ đã kê.`,
        ALCOHOL.test(n) ? "Riêng rượu bia: Lomi chưa xác minh được với thuốc đó thì có sao không — trong lúc đang dùng thuốc, an toàn nhất là hỏi dược sĩ trước khi uống." : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
    };
  }

  // 21/10 (QA Q64): "muốn ngừng thuốc bác sĩ kê vì thấy đỡ rồi" → đáp đúng ý NGƯNG THUỐC (không kèm chuyện quên liều).
  const abx = VN(/\bkháng sinh\b/).test(n) ? "\n• Riêng **kháng sinh**: uống đủ số ngày bác sĩ kê dù đã đỡ — bỏ giữa chừng dễ làm bệnh quay lại và vi khuẩn kháng thuốc. Bị tác dụng phụ khó chịu thì gọi bác sĩ / dược sĩ, đừng tự bỏ." : "";
  const anticoag = ANTICOAG.test(n) || VN(/\b(chống đông|loãng máu)\b/).test(n) ? "\n• Thuốc **chống đông** mà uống gấp đôi hay bỏ liều đều có thể nguy hiểm (chảy máu hoặc cục máu đông) — gọi bác sĩ / dược sĩ **ngay hôm nay** để hỏi cách xử lý đúng cho đúng loại thuốc của bạn." : "";
  if (STOP.test(n) && (med || ctx.inHealth) && !VN(/\b(quên|uống bù|uống thiếu|hết thuốc|gấp đôi)\b/).test(n) && VN(/\b(ngưng|ngừng|dừng|bỏ|nghỉ|thôi|cắt)\b/).test(n))
    return {
      kind: "stop",
      text: `Thuốc bác sĩ kê thì **đừng tự ngưng** khi chưa hỏi lại bác sĩ đã kê, kể cả khi thấy đỡ rồi nha.\n• Thấy đỡ chưa chắc là đã hết bệnh — có loại thuốc phải uống **đủ liệu trình** (vd kháng sinh), có loại ngưng đột ngột thì bệnh dễ quay lại hoặc gây khó chịu (vd thuốc huyết áp, thuốc an thần, corticoid).\n• Lomi không có dữ liệu riêng cho thuốc ${who ? `của ${who}` : "bạn đang dùng"} nên không nói được ngưng lúc nào là an toàn.\n• Cách chắc nhất: gọi hoặc quay lại hỏi bác sĩ đã kê (hoặc dược sĩ), nói rõ là thấy đỡ và muốn ngưng — họ sẽ cho biết nên uống tiếp, giảm dần hay ngưng.${abx}${anticoag}`,
    };
  if (STOP.test(n) && (med || ctx.inHealth))
    return {
      kind: "stop",
      text: `Chuyện ngưng thuốc, quên liều hay uống bù thì tuỳ từng loại thuốc — Lomi không có dữ liệu riêng cho thuốc ${who ? `của ${who}` : "bạn đang dùng"} nên không nói bừa được.\n• Thuốc bác sĩ kê thì đừng tự ngưng giữa chừng; muốn ngưng hay đổi thì hỏi lại bác sĩ đã kê.\n• Lỡ quên một liều: đừng tự uống gấp đôi để bù — xem tờ hướng dẫn hoặc gọi hỏi dược sĩ.${abx}${anticoag}`,
    };

  // Vừa nói về một thuốc mà hỏi "trẻ em uống được không" → thuốc có mục thì đáp theo dữ liệu; không thì nói rõ là chưa có dữ liệu.
  if (ctx.afterDrug && words <= 9 && VN(/\b(trẻ em|trẻ con|trẻ nhỏ|em bé|con nít|cho bé|bé uống|con uống)\b/).test(n) && ASKS.test(n)) {
    const d = ctx.drugId ? drugById(ctx.drugId) : null;
    return d
      ? { kind: "kid", drugId: d.id, name: d.names[0], text: renderDrug(d, "children") }
      : { kind: "kid", name: ctx.name, text: `Lomi chưa có dữ liệu đã kiểm chứng để nói ${ctx.name ? `**${ctx.name}**` : "thuốc đó"} trẻ em dùng được hay không. Thuốc cho trẻ phải theo tuổi và cân nặng — bạn hỏi dược sĩ / bác sĩ kèm tuổi, cân nặng của bé, và đừng tự chia thuốc của người lớn cho bé nha.` };
  }
  // "uống trước hay sau ăn", "uống mấy ngày" — cách dùng cũng tuỳ từng thuốc.
  if (VN(/\b(cách nhau (bao lâu|mấy giờ|mấy tiếng)|cách (mấy|bao nhiêu) (giờ|tiếng)|bao lâu uống (một|1) lần|mấy tiếng uống (một|1) lần|trước hay sau (khi )?ăn|uống (trước|sau) (khi )?ăn|uống lúc nào|uống khi nào|uống buổi nào|uống sáng hay tối|uống (trong )?(bao lâu|mấy ngày|mấy tuần)|(uống|dùng|xài) (sao|thế nào|như thế nào|như nào|làm sao)|cách (uống|dùng|xài))\b/).test(n) && (med || ctx.inHealth || ctx.afterDrug))
    return {
      kind: "dose",
      text: `Uống trước hay sau ăn, uống lúc nào và trong bao lâu thì mỗi thuốc mỗi khác — Lomi không có dữ liệu riêng cho thuốc ${who ? `của ${who}` : "đó"} nên không nói bừa được.\n• Có đơn bác sĩ: làm đúng như đơn ghi.\n• Thuốc tự mua: xem tờ hướng dẫn trong hộp, hoặc hỏi dược sĩ lúc mua.`,
    };
  if (DOSE.test(n) && (med || ctx.inHealth) && ASKS.test(n))
    return {
      kind: "dose",
      text: `Liều thuốc thì Lomi không đưa được${forWho} đâu — liều phụ thuộc **tuổi, cân nặng, bệnh nền và các thuốc khác đang dùng**, nên nói một con số chung là dễ sai.\n• Có đơn bác sĩ: uống đúng theo đơn.\n• Thuốc tự mua: làm theo tờ hướng dẫn trong hộp, hoặc hỏi dược sĩ lúc mua (nói rõ tuổi, cân nặng, đang uống thuốc gì).\n• Không tự tăng liều khi thấy chưa đỡ.\n• Đã uống rồi mà vẫn đau: **đừng uống thêm trước khoảng cách giữa hai liều** ghi trên hộp, và không vượt tổng liều trong ngày. Bạn cho Lomi biết tên thuốc, hàm lượng (mấy mg), uống lúc mấy giờ và đã uống mấy lần hôm nay — rồi hỏi dược sĩ là chắc nhất.`,
    };

  // Thuốc có trong dữ liệu đã kiểm chứng → trả lời từ dữ liệu, kèm nguồn.
  const entry = findDrug(text);
  if (entry && SIDE.test(n)) return { kind: "side", drugId: entry.id, name: entry.names[0], text: renderDrug(entry, "side") };
  if (entry && WHAT.test(n)) return { kind: "what", drugId: entry.id, name: entry.names[0], text: renderDrug(entry, "info") };
  // Tên thuốc: lấy trong câu; câu hỏi nối không nhắc lại tên ("nó có tác dụng phụ gì không") thì dùng thuốc vừa hỏi ở lượt trước.
  const named = nameOf(text);
  const name = named ?? (ctx.afterDrug && words <= 9 ? ctx.name : undefined);
  if ((SIDE.test(n) && (med || !!name)) || (ctx.afterDrug && VN(/\b(có hại không|có hại gì|có sao không|có ảnh hưởng gì|có nguy hiểm không|có tốt không)\b/).test(n) && words <= 7))
    return {
      kind: "side",
      name,
      text: `Lomi chưa có dữ liệu đã kiểm chứng về ${name ? `**${name}**` : "thuốc này"}, nên không liệt kê bừa tác dụng phụ được.\n• ${ASK_PHARM}\n• Dù là thuốc gì: uống vào mà nổi mẩn, ngứa nhiều thì ngưng và đi khám; **khó thở, sưng môi / lưỡi / họng, choáng váng thì gọi 115 ngay**.`,
    };

  // Tên đứng sau động từ dùng thuốc ("uống aspirin để làm gì") cũng là hỏi về chính thuốc đó, dù câu không có chữ "thuốc".
  const taken = takenNameOf(text) ?? bareNameOf(text, !!ctx.inHealth || !!ctx.afterDrug);
  if ((named && WHAT.test(n) && VN(/\b(thuốc)\b/).test(n)) || taken)
    return {
      kind: "what",
      name: taken ?? named,
      text: `Lomi chưa có dữ liệu đã kiểm chứng về **${taken ?? name}**, nên không dám nói đại là thuốc gì, trị gì hay dùng thế nào — nói sai chuyện thuốc thì nguy hiểm lắm.\n• ${ASK_PHARM}\n• Nếu là thuốc bác sĩ kê${forWho}, hỏi lại bác sĩ thuốc đó để làm gì và uống bao lâu.`,
    };

  // Vừa hỏi chuyện thuốc rồi nói thêm hoàn cảnh ("e đang cho con bú", "a đang mang thai") → càng phải hỏi bác sĩ trước.
  if (ctx.afterDrug && words <= 8 && VN(/\b(cho con bú|mang thai|có bầu|có thai|đang bầu)\b/).test(n))
    return {
      kind: "should",
      med: true,
      text: PREG_TEXT,
    };
  // "có nên uống kháng sinh không", "uống thuốc ngủ được không" — Lomi không quyết thay; thuốc kê đơn thì không tự mua uống.
  if (SHOULD.test(n) && (med || RX_ONLY.test(n) || (ctx.inHealth && VN(/\b(uống|dùng|xài|tiêm|chích)\b/).test(n))) && ASKS.test(n) && words <= 14)
    return {
      kind: "should",
      med: med || RX_ONLY.test(n),
      text: `Có nên dùng thuốc hay không thì phải người khám trực tiếp mới quyết được${forWho} — Lomi không kê thuốc và cũng không có dữ liệu riêng về thuốc đó.${RX_ONLY.test(n) ? "\n\nRiêng kháng sinh, thuốc ngủ, thuốc an thần là thuốc cần bác sĩ kê đơn — đừng tự mua uống; dùng sai dễ không khỏi mà còn gặp tác dụng phụ." : ""}\n\n${ASK_PHARM}`,
    };

  // "uống thuốc gì (được)?", "thuốc nào tốt?" — Lomi không kê thuốc; đang kể triệu chứng thì nói theo đúng mạch đó.
  if (WHICH.test(n) && !VN(/\b(là thuốc gì)\b/).test(n) && words <= 14) {
    const about = ctx.label ? `${cap(ctx.label)} thì ` : "";
    return {
      kind: "which",
      text: `${about}Lomi không kê thuốc được${forWho} — thuốc nào hợp còn tuỳ nguyên nhân, tuổi, bệnh nền và thuốc khác đang dùng.\n• Ra nhà thuốc kể rõ triệu chứng (bị gì, bao lâu, mức độ) để dược sĩ tư vấn; ${who ? `${who} ` : ""}đang có bệnh nền, mang thai hoặc là trẻ nhỏ thì nói luôn.\n• Uống 1–2 ngày không đỡ, hoặc nặng lên, thì đi khám chứ đừng đổi thuốc liên tục.${VN(/\b(trẻ|bé|em bé|con nít|trẻ con|con tôi|con mình|con em|con anh|con a|con e)\b/).test(n) ? "\n• Thuốc cho trẻ phải đúng loại dành cho trẻ và tính theo tuổi, cân nặng — không chia thuốc của người lớn cho bé; bé dưới 3 tháng mà sốt thì đi khám ngay." : ""}`,
    };
  }
  return null;
}

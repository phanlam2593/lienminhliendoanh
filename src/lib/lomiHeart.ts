// ─────────────────────────────────────────────────────────────────────────────
// TÂM SỰ CÙNG LOMI (30/09, theo ý Kir) — lắng nghe, an ủi, tư vấn tình cảm / tâm lý nhẹ nhàng.
// Chạy hoàn toàn trên máy (không gọi AI). Nội dung tự viết, dựa trên các nguyên tắc tâm lý phổ biến:
// công nhận cảm xúc → phản chiếu → góc nhìn nhẹ nhàng → một bước nhỏ làm được → câu hỏi mở để bạn kể tiếp.
// Lomi KHÔNG chẩn đoán, không thay chuyên gia; chủ đề nặng thì nhắc nhẹ gặp chuyên gia tâm lý.
// ⚠️ Ý định tự hại luôn được lomiChat.crisisReply xử lý TRƯỚC khi tới đây.
// ─────────────────────────────────────────────────────────────────────────────

import { qtypeOf } from "@/lib/lomiQShape";
import { normalizeVi } from "@/lib/lomiFaq";
import { HEART, normStrict } from "@/lib/lomiAccent";
import { MORE_THEMES } from "@/lib/lomiHeartMore";
import { V7_ADVICE_HINTS, V7_HINTS, V7_THEMES } from "@/lib/lomiHeartV7";
import { V8_HINTS } from "@/lib/lomiHeartV8";
import { V9_HINTS } from "@/lib/lomiHeartV9";
import { DUNNO_RE, META_RE, NO_RE, YES_RE, activityOf, eventById, eventOf, type Ev } from "@/lib/lomiTalk";
import { dropNegated, VR, VN } from "@/lib/viMatch";
import { offSenseMask } from "@/lib/viSense";

export type HeartReply = { text: string; quick: string[]; theme: string; listen?: boolean; end?: boolean; story?: string };

/**
 * 10/10 — điều lớp hội thoại biết về lượt này, để câu đáp BÁM NỘI DUNG vừa nghe thay vì xoay vòng mấy câu "kể thêm đi".
 * (Trước đây phần "kể tiếp" chỉ bốc ngẫu nhiên 4 câu: “Lomi đang nghe nè…”, “Chuyện này làm bạn bận lòng nhiều không?”,
 *  “Bạn cứ kể tiếp…”, “Giờ điều bạn mong nhất là gì?” — câu nào cũng tử tế nhưng không câu nào nói tới điều người dùng vừa kể.)
 */
export type HeartCtx = {
  /** Mẩu nhắc lại câu vừa nghe, đã đổi ngôi ("vợ anh không nói chuyện với anh") — lib/lomiParse.mirrorOf. */
  mirror?: string | null;
  /** Điều vừa kể nghiêng về xấu (-1), tốt (1) hay chưa rõ (0) — theo khung câu. */
  val?: number;
  /** Vài tin gần nhất của Lomi (mới nhất trước) — không dùng lại câu / câu hỏi đã nói. */
  recent?: string[];
  /** Các mẩu người dùng đã kể trong mạch này, gồm cả mẩu vừa rồi — để tóm lại cho thấy Lomi theo kịp. */
  details?: string[];
  /** Câu nói về một NGƯỜI KHÁC (con, mẹ, bạn…) → không đọc chữ "thi", "học", "gia đình" thành chuyện của chính người dùng. */
  third?: boolean;
  /** Người đang được nhắc trong chuyện tình cảm ("người ấy", "anh ấy"). */
  person?: string;
  /** Câu vừa nghe là một mệnh đề (có vị ngữ / phủ định / mức độ), không chỉ gọi tên một chủ đề — lib/lomiFrame.isClause. */
  clause?: boolean;
  /** Chủ ngữ của câu vừa nghe là chính người dùng ("a xin lỗi rồi"). */
  self?: boolean;
  /** Câu vừa nghe là câu HỎI / có phủ định ("sếp không nói gì") — theo khung câu. */
  ask?: boolean;
  neg?: boolean;
  /** Đổi một câu mẫu sang cách xưng hô đang dùng (lịch sử lưu câu ĐÃ đổi "bạn" → "anh"…) — để so "đã nói câu này chưa". */
  say?: (x: string) => string;
};

export type Theme = {
  id: string;
  re: RegExp;
  feel: string[]; // công nhận cảm xúc
  insight: string[]; // góc nhìn tâm lý nhẹ nhàng
  step: string[]; // một bước nhỏ làm được ngay
  ask: string[]; // câu hỏi mở để kể tiếp
  advice: string[]; // khi người dùng xin lời khuyên
  tarot?: string; // câu bói hợp chủ đề (chip "Bói xem …")
  heavy?: boolean; // nhắc gặp chuyên gia nếu kéo dài
  /** [mẫu, lời đáp, trọn ý?] — trọn ý = lời đáp đủ rồi, không chêm bước làm / câu hỏi phía sau (21/10). */
  hint?: [RegExp, string, boolean?][];
  /** Như hint, nhưng CHỈ dùng khi người dùng xin lời khuyên (câu kể thì vẫn hỏi han trước, chưa khuyên vội). */
  adviceHint?: [RegExp, string][]; // câu nói trúng chi tiết người dùng kể (vd nhắc tên thuốc) → dùng thay góc nhìn ngẫu nhiên
  stepFirst?: boolean; // chuyện sức khoẻ → ngay lượt đầu đã chỉ bước nên làm (đi khám…)
  define?: string; // người dùng hỏi "X là gì" → giải thích ngắn trước
  /** 21/10: lời khuyên là các BƯỚC theo thứ tự (cách chia tay nhẹ nhàng, cách từ chối…) → xin lời khuyên thì đưa đủ, đúng thứ tự, không bốc ngẫu nhiên hai ý. */
  howto?: boolean;
};

// Chọn câu không lặp lại gần đây (nhớ trong phiên).
const used = new Map<string, number[]>();
function pick(key: string, arr: string[]): string {
  const u = used.get(key) ?? [];
  let free = arr.map((_, i) => i).filter((i) => !u.includes(i));
  if (!free.length) {
    free = arr.map((_, i) => i).filter((i) => i !== u[u.length - 1]);
    u.length = 0;
  }
  const i = free[Math.floor(Math.random() * free.length)] ?? 0;
  u.push(i);
  used.set(key, u);
  return arr[i];
}

const PRO =
  "Nếu cảm giác này kéo dài vài tuần, ảnh hưởng tới ăn ngủ hay công việc, bạn nên nói chuyện với một chuyên gia tâm lý nha — Lomi chỉ là robot nhỏ, không thay được người thật đâu 💚";

// Chủ đề mở rộng (lib/lomiHeartMore) đứng trước — từ khoá cụ thể hơn nên được ưu tiên.
const THEMES: Theme[] = [
  ...V7_THEMES,
  ...MORE_THEMES,
  {
    // Sức khoẻ nam giới — nói tế nhị, đúng y khoa, khuyên gặp bác sĩ; không đi vào chi tiết nhạy cảm.
    id: "menhealth",
    stepFirst: true,
    re: VN(/\b(xuất tinh sớm|yếu sinh lý|yếu sinh lí|rối loạn cương|khó cương|không cương|liệt dương|suy giảm ham muốn|giảm ham muốn|không còn ham muốn|chuyện phòng the|chuyện giường chiếu|sinh lý yếu|bản lĩnh đàn ông)\b/),
    define:
      "“YSL” là cách viết tắt của yếu sinh lý — cách gọi chung cho các vấn đề như giảm ham muốn, khó cương, hay xuất tinh sớm. Đây là chuyện sức khoẻ rất phổ biến, không có gì xấu hổ cả.",
    feel: [
      "Cảm ơn bạn đã tin mà chia sẻ chuyện tế nhị này với Lomi 💚 Nói ra được đã là bước quan trọng rồi.",
      "Lomi hiểu, chuyện này khó mở lời lắm, nhiều bạn nam giữ trong lòng rất lâu. Bạn không cô đơn đâu.",
      "Đây là chuyện sức khoẻ rất thường gặp, không phải lỗi của bạn và cũng không làm bạn kém đi chút nào.",
    ],
    insight: [
      "Tình trạng này khá phổ biến ở nam giới, và rất hay liên quan tới căng thẳng, lo lắng, thiếu ngủ hoặc áp lực “phải làm tốt”. Càng lo thì thường càng nặng thêm — một vòng lặp của tâm lý.",
      "Tin vui là đây là chuyện chữa được: bác sĩ có nhiều cách, từ tư vấn tâm lý, tập luyện đến điều trị bằng thuốc phù hợp với từng người.",
      "Sức khoẻ tổng thể ảnh hưởng nhiều lắm: ngủ đủ, vận động đều, bớt rượu bia thuốc lá thường giúp cải thiện rõ.",
    ],
    step: [
      "Đặt lịch khám bác sĩ Nam khoa (hoặc khoa Tiết niệu) ở bệnh viện uy tín — bác sĩ gặp chuyện này mỗi ngày nên bạn cứ yên tâm nói thật.",
      "Tránh tự mua thuốc hay “thuốc bổ” quảng cáo trên mạng, dễ tiền mất tật mang và có thể hại sức khoẻ.",
      "Nếu có người yêu, nói chuyện nhẹ nhàng với nhau — cảm giác được thấu hiểu giúp bớt áp lực đi rất nhiều.",
    ],
    ask: ["Chuyện này làm bạn lo lắng nhiều không?", "Bạn đã từng đi khám về chuyện này chưa?", "Dạo này bạn có hay căng thẳng, thiếu ngủ không?"],
    advice: [
      "Đi khám Nam khoa là cách nhanh và chắc nhất — bác sĩ sẽ tìm nguyên nhân (tâm lý hay thể chất) và hướng dẫn cách phù hợp riêng cho bạn.",
      "Giảm áp lực “phải hoàn hảo”: chuyện chăn gối là sự gần gũi của hai người, không phải bài kiểm tra.",
      "Ngủ đủ 7–8 tiếng, tập thể dục đều, hạn chế rượu bia, thuốc lá — những thói quen này hỗ trợ sức khoẻ sinh lý khá nhiều.",
    ],
  },
  {
    id: "health",
    stepFirst: true,
    re: VN(/\b(bị bệnh|mắc bệnh|ốm quá|đang ốm|bị ốm|bệnh hoài|đau bụng|đau đầu quá|đau lưng|đi khám|kết quả khám|nhập viện|nằm viện|phẫu thuật|mổ xong|sụt cân|tăng cân|béo phì|sức khỏe yếu|sức khỏe không tốt|lo về sức khỏe|ung thư|bệnh nan y)\b/),
    feel: [
      "Có chuyện sức khoẻ thì lo lắng là đương nhiên.",
      "Sức khoẻ là chuyện đáng để ý. Bạn kể rõ hơn để Lomi gợi ý sát hơn nha.",
    ],
    insight: [
      "Lúc lo về sức khoẻ, đầu mình hay tưởng tượng ra điều tệ nhất — nhất là khi đọc tìm hiểu trên mạng. Bác sĩ mới là người trả lời chính xác được.",
      "Lo cho sức khoẻ đã đủ mệt rồi, đừng để mình phải lo một mình — có người cùng nghe lời bác sĩ dặn thì nhẹ hơn nhiều.",
    ],
    step: [
      "Nếu triệu chứng kéo dài hoặc nặng lên, bạn nên đi khám sớm nha — đừng cố chịu.",
      "Nhờ một người thân đi khám cùng, vừa đỡ lo vừa có người nhớ giùm lời bác sĩ dặn.",
    ],
    ask: ["Bạn bị vậy lâu chưa?", "Bạn đã đi khám bác sĩ chưa?"],
    advice: [
      "Ghi lại triệu chứng (bắt đầu khi nào, lúc nào nặng hơn) để kể bác sĩ cho đủ.",
      "Nếu đau dữ dội, khó thở hay có dấu hiệu nguy hiểm, gọi 115 hoặc tới cơ sở y tế gần nhất ngay nha.",
    ],
    // 12/10: "a mới đi khám về" — đã đi khám rồi thì hỏi bác sĩ nói sao, không nhắc "nên đi khám sớm" hay hỏi "đã đi khám chưa".
    hint: [
      // 21/10: đi khám THƯỜNG NGÀY (răng, mắt, định kỳ) — chưa có gì đáng lo, không đưa bài "lo về sức khoẻ".
      [VN(/\bđi khám (răng|mắt|định kỳ|tổng quát|sức khoẻ định kỳ|sức khỏe định kỳ|thai|lại)\b|\bkhám (răng|mắt|định kỳ|tổng quát)\b/), "Đi khám đều đặn là tốt đó 🌿 Mong là mọi thứ ổn hết nha.", true],
      [VN(/ (bác sĩ|bs) (nói|báo|kêu) (\S+ ){0,3}(không sao|bình thường|ổn|không có gì|tốt|không vấn đề gì) /), "Bác sĩ nói không sao thì mừng rồi 💚 Nghe vậy bạn thấy nhẹ người hơn chưa?"],
      [VN(/ (mới (đi )?khám|vừa (đi )?khám|đi khám (về|rồi)|khám (xong|về)|tái khám (về|rồi|xong)) /), "Đi khám về rồi hả. Bác sĩ nói sao bạn — có điều gì làm bạn lo không?"],
    ],
  },
  {
    id: "cheat",
    re: VN(/\b(ngoại tình|cắm sừng|bị cắm sừng|phản bội|lừa dối|bị lừa|có người khác|có bạn gái khác|có bạn trai khác|đi với người khác|bắt chả|bắt gặp .* nhắn tin|tuesday|người thứ ba)\b/),
    feel: [
      "Bị người mình tin tưởng lừa dối là một trong những nỗi đau khó chịu nhất.",
      "Ôi… chuyện này chắc làm bạn chết lặng luôn. Cảm giác bị phản bội đau lắm, không phải ai cũng chịu nổi đâu 💔",
      "Lomi nghe mà thấy nghẹn thay bạn. Tin tưởng ai đó rồi bị phụ lòng — đau là đương nhiên, bạn không yếu đuối chút nào.",
    ],
    insight: [
      "Việc họ phản bội nói lên cách họ chọn sống, chứ không đo giá trị của bạn. Rất nhiều người sau chuyện này tự hỏi “mình thiếu gì?” — nhưng lỗi không nằm ở bạn.",
      "Lúc mới biết, cảm xúc sẽ lẫn lộn: giận, tủi, tiếc, thậm chí vẫn thương. Tất cả đều bình thường, không có cảm xúc nào là “sai”.",
      "Niềm tin vỡ rồi thì hàn lại được hay không là do cả hai, và cần thời gian. Bạn không có nghĩa vụ phải quyết định ngay hôm nay.",
    ],
    step: [
      "Tạm thời đừng quyết định gì lớn khi cảm xúc đang dâng cao. Ăn chút gì, ngủ một giấc, rồi hẵng tính.",
      "Nhắn cho một người bạn thân và kể thật lòng — đừng ôm chuyện này một mình.",
      "Nếu cần, tạm tắt thông báo hay ẩn trang cá nhân của người đó vài hôm để lòng mình có chỗ thở.",
    ],
    ask: ["Bạn phát hiện chuyện này lâu chưa?", "Giờ điều làm bạn đau nhất là gì — sự thật đó, hay cảm giác bị lừa?", "Bạn đã nói chuyện thẳng với người đó chưa?"],
    advice: [
      "Hỏi lòng mình: nếu gạt cảm giác sợ mất đi, mình còn muốn ở lại không? Câu trả lời thật thường nằm ở đó.",
      "Nếu muốn nói chuyện, hãy chọn lúc cả hai bình tĩnh, nói bằng “mình cảm thấy…” thay vì buộc tội — để nghe được sự thật chứ không chỉ là cãi nhau.",
      "Tha thứ hay rời đi đều là lựa chọn can đảm. Điều quan trọng là bạn chọn vì tôn trọng bản thân, chứ không phải vì sợ cô đơn.",
      "Nếu quyết định dừng lại: cắt liên lạc một thời gian, đừng tự hành hạ bằng cách lục lại tin nhắn cũ nha.",
    ],
    tarot: "chuyện tình cảm của mình sắp tới",
  },
  {
    id: "breakup",
    re: VN(/\b(chia tay|thất tình|bị đá(?! (ra )?khỏi)|bị bỏ(?! (ra )?khỏi| rơi| qua| học| việc)|bị (chồng|vợ|người yêu|bạn trai|bạn gái|bồ|crush) (bỏ|đá)|(chồng|vợ|bạn trai|bạn gái) bỏ (đi|mình|em|tôi|chị|anh|mẹ con|theo)|người yêu bỏ|người yêu (mình|tôi|em|anh|a|e|tui) bỏ|bỏ (mình|tôi|em|anh|a|e|tui) (rồi|đi)|bỏ rồi|bỏ mình|không còn yêu|hết yêu|tan vỡ|kết thúc rồi|dứt tình)\b/),
    feel: [
      "Chia tay đau lắm, Lomi hiểu mà 🥺 Như có một phần thói quen hằng ngày tự nhiên biến mất vậy.",
      "Kết thúc một mối quan hệ chưa bao giờ là chuyện nhẹ nhàng.",
      "Mất đi một người từng rất thân thì trống trải là đương nhiên.",
    ],
    insight: [
      "Tâm lý học gọi đây là một kiểu “mất mát” — mình không chỉ mất một người, mà mất cả những kế hoạch, thói quen đã có với họ. Nên buồn lâu một chút cũng không sao.",
      "Não mình quen với người kia như quen một thói quen, nên những ngày đầu hay nhớ, hay muốn nhắn tin. Cảm giác đó sẽ nhạt dần theo thời gian, thật đó.",
      "Kết thúc không có nghĩa là bạn thất bại — nó chỉ có nghĩa là hai người không còn hợp đi tiếp cùng nhau.",
    ],
    step: [
      "Hôm nay chỉ cần ăn một bữa tử tế, tắm nước ấm và ngủ sớm thôi. Vậy là đủ giỏi rồi.",
      "Thử cất tạm những thứ gợi nhớ vào một chiếc hộp — không cần vứt, chỉ cần để ngoài tầm mắt.",
      "Hẹn một người bạn đi cà phê hay đi dạo. Có người bên cạnh, lòng sẽ bớt chênh vênh.",
    ],
    ask: ["Hai bạn chia tay lâu chưa?", "Chuyện này đến bất ngờ, hay đã có dấu hiệu từ trước?", "Giờ bạn nhớ họ nhiều nhất vào lúc nào trong ngày?"],
    advice: [
      "Cho phép mình buồn, nhưng đặt “giờ buồn” — ví dụ khóc thoải mái buổi tối, còn ban ngày thì cố làm việc của mình.",
      "Hạn chế xem trang cá nhân của họ. Mỗi lần xem là một lần vết thương bị gãi lại.",
      "Viết ra 3 điều bạn đã học được từ mối quan hệ này — nó giúp não khép lại chuyện cũ nhẹ nhàng hơn.",
      "Đừng vội tìm người mới chỉ để lấp chỗ trống. Hãy thương mình trước đã.",
    ],
    tarot: "chuyện tình cảm sắp tới của mình",
  },
  {
    id: "ex",
    hint: [[VN(/\b(dù|mặc dù|trong khi|nhưng) (đang|vẫn đang) (có|ở trong|yêu|trong)( \S+){0,4} (mối quan hệ|người yêu|người mới|tình yêu)\b/), "Vẫn nhớ người cũ dù đang có một mối quan hệ tốt **không có nghĩa** là bạn không yêu người hiện tại đâu. Ký ức gắn với một quãng đời của mình nên đôi khi tự trồi lên — điều đó rất người.\n\nThử tách ba thứ: **cảm xúc** (nhớ — không chọn được), **hành động** (có liên lạc lại, có so sánh, có giấu người hiện tại không — cái này mình chọn được), và **cam kết** (mình muốn xây dựng với ai). Để ý xem nỗi nhớ đó là nhớ người ấy, hay nhớ con người mình hồi đó.\n\nNỗi nhớ này có làm bạn khó gần người hiện tại không?", true], [VN(/\b(có nên nhắn|nên nhắn|nhắn trước|có nên gọi|liên lạc lại không)\b/), "Nhắn cho người cũ hay không thì tuỳ điều bạn mong sau tin nhắn đó. Nếu chỉ là nhớ quá muốn hỏi thăm, cứ để qua một đêm rồi xem còn muốn nhắn không. Nếu mong quay lại, tự hỏi trước: lý do chia tay ngày đó đã khác chưa? Còn nếu người ấy đã có cuộc sống mới thì giữ khoảng cách thường nhẹ lòng hơn cho cả hai."], [VN(/\b(nhắn lại|nhắn tin|nhắn cho|trả lời|rep|gọi lại|liên lạc lại)\b/), "Người cũ nhắn lại thì không cần trả lời ngay đâu. Chờ một ngày cho đầu óc tỉnh táo, rồi tự hỏi: mình trả lời vì còn điều muốn nói, hay chỉ vì thói quen và nỗi nhớ? Trả lời hay không đều được — miễn là bạn chọn, chứ không phải bị kéo theo."]],
    re: VN(/\b((không|chẳng|ko) (muốn|định) (nhắn|liên lạc|gọi)( \S+){0,2} (cho|với) (anh ấy|cô ấy|người ấy|người cũ|người yêu cũ|ny cũ|ex|ảnh|cổ)( nữa)?( \S+){0,2} (mà|nhưng) (vẫn |cứ |lại )?nhớ|người yêu cũ|người cũ|ny cũ|tình cũ|bạn trai cũ|bạn gái cũ|vợ cũ|chồng cũ|nhớ người yêu cũ|nhớ người cũ|nhớ ex|quên người yêu cũ|quên người cũ|quên ex|quên đi người|quên một người|không quên được|người yêu cũ nhắn tin|người yêu cũ quay lại|quay lại với người yêu cũ|quay lại với người cũ)\b/),
    feel: [
      "Nhớ người cũ là chuyện bình thường lắm, vì mình đã từng có rất nhiều kỷ niệm với họ 🥺",
      "Có những người đi rồi mà vẫn để lại một khoảng trong lòng — Lomi hiểu cảm giác đó.",
      "Người cũ chợt hiện lên là lòng xao động liền ha. Không sao đâu, bạn đâu có sai khi còn nhớ.",
    ],
    insight: [
      "Nhiều khi mình không nhớ người đó, mà nhớ con người mình lúc ở bên họ, hoặc nhớ cảm giác được thương.",
      "Trí nhớ hay “lọc” kỷ niệm: giữ lại chuyện đẹp, làm mờ chuyện buồn. Nên người cũ trong ký ức thường đẹp hơn thực tế một chút.",
      "Muốn quên càng cố thì càng nhớ — tâm lý học gọi là hiệu ứng “con gấu trắng”. Chấp nhận là mình còn nhớ, rồi để nó đi qua, sẽ nhẹ hơn.",
    ],
    step: [
      "Lúc nhớ quá, thử viết hết ra giấy (hoặc ghi chú điện thoại) thay vì nhắn cho họ. Viết xong đọc lại vào sáng hôm sau.",
      "Lấp thời gian rảnh bằng một việc mới: một lớp học ngắn, một môn thể thao, một nhóm bạn mới.",
      "Tạm ẩn hoặc tắt thông báo từ họ. Không phải ghét, chỉ là cho lòng mình được yên.",
    ],
    ask: ["Hai bạn chia tay lâu chưa?", "Bạn nhớ họ, hay nhớ khoảng thời gian đó nhiều hơn?", "Nếu họ quay lại, bạn nghĩ mọi chuyện sẽ khác đi chứ?"],
    advice: [
      "Trước khi nghĩ tới chuyện quay lại, hỏi mình: lý do chia tay ngày đó đã thật sự được giải quyết chưa? Nếu chưa, rất dễ lặp lại.",
      "Nếu người cũ nhắn tin: không cần trả lời ngay. Chờ một ngày, khi đầu óc tỉnh táo, rồi quyết định.",
      "Quên không phải là xoá sạch, mà là nhớ tới mà không còn đau. Điều đó đến từ từ, bạn cứ cho mình thời gian.",
    ],
    tarot: "người yêu cũ có quay lại không",
  },
  {
    id: "unrequited",
    hint: [
      // 21/10 (audit): câu LO XA ("nếu người ta không thích mình thì sao") — chưa tỏ tình, không khen "dám bày tỏ".
      [VN(/^ ?(nếu|lỡ|lỡ như|nhỡ|giả sử|nhưng nếu|mà nếu) .*(không thích|không thương|không yêu|từ chối|không đáp lại)/), "Sợ bị từ chối là cảm giác ai thích một người cũng từng có 🥺 Nếu người ta không thích mình thật, mình sẽ buồn một thời gian — nhưng đó là chuyện hợp hay không hợp, không phải bằng chứng là mình không đáng được thương.\n\nTrước khi nghĩ tới chuyện đó, bạn thấy người ta đang đối với bạn thế nào?"],
[VN(/\b(có (người yêu|ny|chồng|vợ) rồi|đã có (người yêu|chủ))\b/), "Thích một người đã có đôi thì khó xử lắm, Lomi hiểu 🥺 Cảm xúc thì mình không chọn được, nhưng cách mình hành động thì chọn được. Tôn trọng mối quan hệ của họ, giữ khoảng cách vừa đủ và cho lòng mình thời gian — đó là cách vừa thương mình vừa tử tế với người ta."]],
    re: VN(/\b(đơn phương|yêu đơn phương|(bạn ấy|người ấy|họ|anh ấy|cô ấy) (đã )?có (người yêu|ny|chồng|vợ) rồi|thích người (đã )?có (người yêu|chủ)|thích đơn phương|không thích lại|không thích mình|bị từ chối|tỏ tình thất bại|bị từ chối tỏ tình|chỉ coi mình là bạn|friendzone|họ không để ý)\b/),
    feel: [
      "Thương một người mà họ không đáp lại — cảm giác đó vừa ngọt vừa đắng ghê 🥺",
      "Bị từ chối đau lắm, nhất là khi mình đã lấy hết can đảm. Lomi tự hào vì bạn đã dám thật lòng.",
      "Lomi hiểu mà, đơn phương là kiểu buồn âm thầm, chẳng biết kể với ai.",
    ],
    insight: [
      "Người ta không thích lại không có nghĩa là bạn không đáng được thương. Chỉ là hai trái tim chưa cùng nhịp thôi.",
      "Tình cảm không đáp lại thường làm mình tự hỏi “mình có vấn đề gì”. Nhưng hấp dẫn là chuyện rất khó giải thích, nó không phải bảng chấm điểm con người của bạn.",
      "Dám bày tỏ là một điểm mạnh. Người biết thương thật lòng như bạn rồi sẽ gặp người trân trọng điều đó.",
    ],
    step: [
      "Tạm giữ khoảng cách một thời gian để lòng lắng lại — không phải cắt đứt, chỉ là cho mình nghỉ.",
      "Dồn năng lượng vào việc làm mình vui: gặp bạn bè, thử cái mới, chăm chút bản thân.",
      "Viết ra những điều bạn thích ở chính mình. Nghe hơi sến, nhưng hiệu quả lắm đó.",
    ],
    ask: ["Bạn thích người đó lâu chưa?", "Họ biết tình cảm của bạn rồi phải không?", "Giờ điều bạn mong nhất là gì — được đáp lại, hay được buông nhẹ nhàng?"],
    advice: [
      "Nếu họ đã rõ ràng từ chối: tôn trọng quyết định đó cũng là tôn trọng chính mình. Đừng cố “chứng minh” thêm nha.",
      "Nếu chưa bày tỏ: một lời nói nhẹ nhàng, không gây áp lực (kiểu “mình quý bạn, muốn hiểu bạn hơn”) sẽ giúp bạn biết câu trả lời thay vì đoán mãi.",
      "Đặt cho mình một mốc — sau khoảng thời gian đó mà mọi thứ không đổi, mình cho phép bản thân bước tiếp.",
    ],
    tarot: "người ấy có tình cảm với mình không",
  },
  {
    id: "crush",
    hint: [[VN(/\b(có người yêu rồi|có bạn gái rồi|có bạn trai rồi|có vợ rồi|có chồng rồi|có gia đình rồi|có bồ rồi)\b/), "Người ấy đã có người yêu thì khó cho mình thật 😔 Thích một người không có gì sai, nhưng chen vào giữa hai người thường làm cả ba cùng tổn thương — mà chính mình cũng mệt. Cho mình buồn một thời gian, giữ khoảng cách vừa đủ, rồi để lòng mở ra với người có thể đáp lại trọn vẹn."], [VN(/\b(có người yêu rồi|có bạn gái rồi|có bạn trai rồi|có vợ rồi|có chồng rồi|có gia đình rồi|có bồ rồi)\b/), "Khi người ấy đã có người yêu, điều mình làm chủ được là khoảng cách của chính mình: bớt nhắn riêng, bớt tìm cớ gặp, và cho mình thời gian để nguôi. Nếu làm chung chỗ thì giữ mọi thứ ở mức đồng nghiệp bình thường. Không còn nuôi hy vọng mỗi ngày thì lòng sẽ dịu dần — buồn một thời gian cũng không sao."], [VN(/\b(bắt chuyện|mở lời|làm quen|nên nhắn gì|nên nói gì)\b/), "Bắt chuyện dễ nhất là từ thứ hai người đang có chung: lớp học, công việc, một chuyện vừa xảy ra. Hỏi một câu cụ thể, dễ trả lời (“bài hôm nay làm tới đâu rồi?”) thì tự nhiên hơn là “đang làm gì đó?”. Nói vài câu rồi thôi cũng được — gặp thường, mỗi lần một chút là thân dần."], [VN(/\b(đồng nghiệp|cùng công ty|cùng chỗ làm)\b/), "Thích đồng nghiệp thì hơi “nhạy cảm” một chút ha 😄 Cứ từ từ làm bạn trước, giữ chuyên nghiệp ở chỗ làm; nếu tỏ tình thì chọn lúc riêng tư ngoài giờ, và chuẩn bị tinh thần cư xử tự nhiên dù kết quả thế nào nha."], [VN(/\b(cùng lớp|bạn học|cùng trường)\b/), "Thích bạn cùng lớp thì có lợi thế là gặp nhau hằng ngày nè 😄 Rủ học nhóm, hỏi bài, đi ăn sau giờ học — gần gũi tự nhiên trước rồi hẵng tính chuyện tỏ tình nha."]],
    re: VN(/\b(crush|thích một người|thích 1 người|thích một bạn|thích 1 bạn|thích (cô|anh|chị|bạn|đứa|thằng|nhỏ|người) (ấy|đó|kia|này|đồng nghiệp|hàng xóm|cùng \S+|học chung|làm chung|\S+ cùng \S+)|đang thích|thầm thương|cảm nắng|say nắng (một |1 )?(anh|chị|em|cô|cậu|bạn|người|nhỏ|đứa|thằng|crush|ông|gái|trai)|có nên tỏ tình|tỏ tình|làm quen với|muốn làm quen|bắt chuyện|nhắn tin làm quen|họ có thích mình)\b/),
    feel: [
      "Ui, đang cảm nắng ai đó hả 😳 Cảm giác tim đập loạn xạ này dễ thương ghê!",
      "Thích một người là cảm giác vừa vui vừa hồi hộp ha 🥰",
      "Lomi nghe mà thấy rộn ràng giùm bạn luôn nè 💕",
    ],
    insight: [
      "Lúc mới thích, mình hay soi từng tín hiệu nhỏ — một cái like, một tin nhắn trả lời chậm. Đừng quá phân tích nha, dễ tự làm rối mình.",
      "Tình cảm đẹp nhất thường bắt đầu từ việc làm bạn thoải mái với nhau trước.",
      "Hồi hộp là bình thường, nó cho thấy bạn đang thật lòng — không phải dấu hiệu bạn “kém”.",
    ],
    step: [
      "Bắt đầu nhẹ nhàng: hỏi han một chuyện chung hai người cùng quan tâm, đừng vội dồn dập.",
      "Rủ đi một hoạt động nhẹ như cà phê, đi dạo — không khí thoải mái giúp hai người gần nhau tự nhiên hơn.",
      "Cứ là chính mình. Người hợp với bạn sẽ thích con người thật của bạn.",
    ],
    ask: ["Bạn quen người đó ở đâu vậy?", "Hai bạn đã nói chuyện nhiều chưa?", "Bạn thấy họ có đang để ý lại bạn không?"],
    advice: [
      "Để ý xem họ có chủ động hỏi han, nhớ những chuyện nhỏ bạn kể, hay tìm cớ nói chuyện không — đó là tín hiệu tốt.",
      "Muốn tỏ tình thì chọn lúc riêng tư, nói ngắn gọn, chân thành, và cho họ thời gian trả lời. Đừng đặt nặng áp lực kiểu “phải trả lời ngay”.",
      "Dù kết quả thế nào, dám thật lòng thì bạn đã thắng chính mình rồi.",
    ],
    tarot: "người ấy có tình cảm với mình không",
  },
  {
    id: "cold",
    re: VN(/\b((chồng|vợ|ck|vk|người yêu|ny|anh ấy|cô ấy)( \S+){0,2} (cứ )?(im ru|im re|im thin thít|chẳng nói gì|không nói gì)|lạnh nhạt|ít nhắn tin|không nhắn tin|không thèm nhắn|chẳng thèm nhắn|không thèm rep|không thèm trả lời|không thèm gọi|chẳng thèm gọi|không rep|seen không rep|không trả lời tin nhắn|chưa trả lời tin nhắn|không trả lời|không nhắn lại|seen|bị ghost|ghost mình|không quan tâm mình|hết quan tâm|không (còn )?quan tâm (mình|anh|em|tôi|tui) (như trước|nữa)|(ít|không còn) quan tâm (mình|anh|em) như trước|thay đổi rồi|khác xưa|xa cách|vô tâm|bỏ bê|không còn như trước)\b/),
    feel: [
      "Người thương tự dưng lạnh đi, cảm giác hụt hẫng và bất an lắm 🥺",
      "Chờ tin nhắn mà không thấy đâu thì lòng cứ thấp thỏm ha. Lomi hiểu mà.",
      "Thấy người kia khác xưa mà không biết vì sao — đó là kiểu buồn làm mình nghĩ mãi.",
    ],
    insight: [
      "Người ta ít nhắn có khi vì đang áp lực chuyện riêng, chứ không hẳn là hết thương. Nhưng cảm giác của bạn vẫn đáng được nói ra.",
      "Khi bất an, não hay tự điền vào chỗ trống bằng kịch bản xấu nhất. Đừng tin hết những gì đầu mình tự vẽ ra nha.",
      "Mối quan hệ nào cũng có lúc nhạt. Quan trọng là hai người có chịu ngồi lại nói với nhau không.",
    ],
    step: [
      "Thay vì trách “sao dạo này lạnh nhạt vậy”, thử hỏi “dạo này em/anh có chuyện gì mệt không?”. Mở lòng trước, người kia dễ mở lòng theo.",
      "Tạm bớt soi điện thoại chờ tin nhắn — làm việc mình thích một chút, lòng sẽ bớt thấp thỏm.",
      "Nói rõ nhu cầu của mình, kiểu “mình cần được hỏi han nhiều hơn một chút”, thay vì mong người kia tự hiểu.",
    ],
    ask: ["Người đó thay đổi từ khi nào vậy?", "Bạn đã thử hỏi thẳng họ chưa?", "Trước đây hai bạn hay nói chuyện thế nào?"],
    advice: [
      "Chọn lúc cả hai rảnh, nói chuyện trực tiếp thay vì qua tin nhắn — giọng nói và ánh mắt đỡ hiểu lầm hơn nhiều.",
      "Nếu đã nói mà người kia vẫn né tránh kéo dài, đó cũng là một câu trả lời. Bạn xứng đáng với người muốn ở bên bạn.",
      "Đừng quên chăm sóc mình: bạn bè, sở thích, công việc. Mối quan hệ lành mạnh là khi hai người vẫn có đời sống riêng.",
    ],
    tarot: "người ấy đang nghĩ gì về mình",
  },
  {
    id: "fight",
    hint: [
      // 21/10: ĐÃ xin lỗi rồi / người kia VẪN giận — không dạy lại cách xin lỗi (trước đây "a xin lỗi rồi" nhận bài "muốn xin lỗi…").
      [VN(/\b((đã |cũng )?xin lỗi rồi|xin lỗi (hoài|mấy lần|nhiều lần) rồi|vẫn (chưa hết giận|còn giận|giận)|chưa (chịu )?hết giận|chưa nguôi)\b/), "Đã xin lỗi rồi mà người ấy vẫn chưa nguôi thì sốt ruột thật 😔 Nhiều khi cơn giận cần thêm chút thời gian để hạ xuống — mình cứ giữ thái độ nhẹ nhàng, đừng ép phải hết giận ngay. Một việc nhỏ cho thấy mình để tâm (nấu món người ấy thích, làm giúp một việc) thường nói được nhiều hơn lời xin lỗi lặp lại."],
      [VN(/\b(xin lỗi|làm lành|hết giận|nguôi giận|bớt giận|làm hòa)\b/), "Muốn xin lỗi, làm lành là bước khó nhất rồi đó 💚 Một lời xin lỗi dễ được nhận thường có ba ý: nói rõ mình sai ở đâu, không kèm chữ “nhưng…”, và nói mình sẽ làm khác đi thế nào. Ví dụ: “Hôm đó mình nặng lời, mình xin lỗi. Mình không muốn tụi mình giận nhau vì chuyện này.” Chọn lúc cả hai đã nguôi rồi hẵng nói, và nghe người kia nói hết trước khi giải thích."], [VN(/\b(nói sao|nói thế nào|nên nói gì|mở lời|hết giận|bớt giận|làm lành)\b/), "Mở lời sau khi cãi nhau thì ngắn và thật là đủ, ví dụ: “Mình không muốn giận nhau nữa, tụi mình nói chuyện được không?” Nói cảm giác của mình (“mình buồn vì…”) thay cho lời trách (“lúc nào cũng…”), rồi hỏi lại: “còn điều gì chưa vui thì nói mình nghe.” Người đang giận thường cần thấy mình được nghe trước, rồi mới nghe được lời giải thích."]],
    re: VN(/\b(cãi nhau|giận nhau|chiến tranh lạnh|bất hòa|xích mích|hiểu lầm nhau|không nói chuyện với nhau|đòi chia tay|to tiếng)\b/),
    feel: [
      "Cãi nhau với người mình thương mệt lòng lắm ha 😔",
      "Lomi hiểu, giận người thân thiết thì vừa bực vừa buồn, chẳng biết phải làm sao.",
      "Mâu thuẫn xảy ra là chuyện bình thường trong mọi mối quan hệ, nhưng lúc đang trong đó thì khó chịu thật.",
    ],
    insight: [
      "Cãi nhau thường không phải vì chuyện nhỏ trước mắt, mà vì một nhu cầu chưa được đáp ứng — muốn được lắng nghe, được tôn trọng, được ưu tiên.",
      "Khi nóng giận, cả hai đều muốn “thắng”, nên chẳng ai nghe ai. Tạm dừng một chút không phải là thua đâu.",
      "Cặp đôi bền không phải là không cãi nhau, mà là biết làm lành sau khi cãi.",
    ],
    step: [
      "Nếu đang nóng, tạm dừng 20–30 phút rồi hẵng nói tiếp. Lúc bình tĩnh, lời nói sẽ khác hẳn.",
      "Thử bắt đầu bằng “mình cảm thấy… khi…” thay vì “bạn lúc nào cũng…”. Câu nói nhẹ đi, người nghe cũng mềm lại.",
      "Làm lành đôi khi chỉ cần một tin nhắn đơn giản: “Mình không muốn giận nhau nữa, mình nói chuyện nhé?”",
    ],
    ask: ["Hai bạn cãi nhau vì chuyện gì vậy?", "Chuyện này xảy ra lần đầu, hay lặp đi lặp lại?", "Giờ bạn muốn làm lành, hay cần thêm thời gian?"],
    advice: [
      "Mỗi lần chỉ nói một chuyện, đừng lôi chuyện cũ ra — càng nói càng rối.",
      "Nghe để hiểu chứ không phải nghe để cãi lại: nhắc lại ý của người kia (“ý bạn là…”) trước khi nói ý mình.",
      "Nếu mâu thuẫn cứ lặp lại một kiểu, hai người nên ngồi xuống thống nhất một “luật chơi” chung.",
    ],
    tarot: "mối quan hệ của mình và người ấy sẽ thay đổi ra sao",
  },
  {
    id: "jealous",
    hint: [[VN(/\b(bạn bè|bạn của mình|bạn thân|đồng nghiệp)\b/), "Ghen cả với bạn bè của bạn thì dễ làm bạn thấy ngột ngạt lắm 😔 Người ấy có thể đang bất an. Thử nói rõ: bạn bè là một phần cuộc sống của bạn và bạn cần được tin tưởng — đồng thời hỏi xem điều gì làm họ lo để cùng tìm cách."]],
    re: VN(/\b(ghen|ghen tuông|hay ghen|bị ghen|nghi ngờ người yêu|(người yêu|ny|bạn trai|bạn gái|chồng|vợ|anh ấy|cô ấy) (\S+ ){0,3}kiểm soát)\b/), // 10/10: "kiểm soát" một mình không phải ghen ("kiểm soát cơn giận")
    feel: [
      "Ghen là cảm xúc rất người — ai thương thật cũng có lúc ghen hết á 😅",
      "Cảm giác bất an khi thấy người thương thân với ai khác khó chịu lắm, Lomi hiểu.",
    ],
    insight: [
      "Ghen thường đến từ nỗi sợ mất đi, hoặc cảm giác mình chưa đủ tốt. Nhìn vào nỗi sợ đó sẽ giúp bạn hiểu mình hơn.",
      "Ghen một chút là gia vị, nhưng ghen quá thành kiểm soát thì cả hai đều ngột ngạt.",
    ],
    step: [
      "Khi cơn ghen nổi lên, dừng lại và hỏi mình: mình đang thấy sự thật, hay đang đoán?",
      "Nói ra cảm giác của mình bằng lời nhẹ nhàng, thay vì kiểm tra điện thoại hay hỏi dồn.",
    ],
    ask: ["Chuyện gì làm bạn thấy ghen vậy?", "Người ấy đã từng làm bạn mất lòng tin chưa?"],
    advice: [
      "Hai người nên thống nhất ranh giới rõ ràng — thế nào là ổn, thế nào là không — để khỏi mỗi người hiểu một kiểu.",
      "Xây sự tự tin cho bản thân: khi bạn thấy mình có giá trị, nỗi sợ mất ai đó sẽ nhẹ đi nhiều.",
    ],
    tarot: "người ấy nghĩ gì về mình",
  },
  {
    id: "longdist",
    re: VN(/\b(yêu xa|ở xa nhau|sống xa nhau|xa vợ|xa chồng|xa nhau (một thời gian|lâu|mấy tháng|cả năm)|xa mặt|cách nhau xa|khác thành phố|khác nước)\b/),
    feel: ["Yêu xa là thử thách lớn lắm, thương ai mà không được gặp thì nhớ muốn xỉu luôn 🥺", "Lomi hiểu, khoảng cách làm mọi cảm xúc to hơn — nhớ cũng nhiều hơn, lo cũng nhiều hơn."],
    insight: [
      "Yêu xa bền được khi hai người có chung một “điểm đến” — biết khi nào sẽ ở gần nhau.",
      "Ít gặp dễ sinh hiểu lầm qua tin nhắn. Gọi video, nghe giọng nhau giúp gắn kết hơn nhiều.",
    ],
    step: ["Thử hẹn nhau một “buổi hẹn online” cố định mỗi tuần: cùng ăn tối qua video, cùng xem phim.", "Lên kế hoạch cho lần gặp tới — có điều để mong chờ, những ngày xa cũng dễ chịu hơn."],
    ask: ["Hai bạn xa nhau lâu chưa?", "Có kế hoạch sống gần nhau không?"],
    advice: [
      "Nói rõ kỳ vọng với nhau: nhắn tin bao nhiêu là đủ, lúc nào cần gọi — đỡ tủi thân vì chờ đợi.",
      "Giữ cuộc sống riêng thật vui, để mỗi lần nói chuyện là có chuyện hay kể cho nhau.",
    ],
    tarot: "tình cảm của mình thời gian tới thế nào",
  },
  {
    id: "family",
    // 21/10: chuyện NUÔI CON ("con a học kém", "a la nó hoài, giờ nó sợ a") — trước đây "con a học kém" bị đáp "chưa hiểu".
    hint: [[VN(/\bcon (\S+ ){0,2}(học kém|học dở|học yếu|lười học|điểm kém|bị điểm kém|không chịu học|hư|bướng|không nghe lời|cãi lời|mê game|nghiện game|nghiện điện thoại)\b/), "Con học chưa tốt thì bố mẹ nào cũng sốt ruột, Lomi hiểu 😔 Nhiều khi con không lười đâu — có thể con đang hổng kiến thức từ trước, khó tập trung, hoặc đang có chuyện ở lớp mà chưa dám kể. La mắng nhiều dễ làm con sợ và né tránh hơn là cố gắng.\n\nThử ngồi xuống hỏi con xem môn nào khó nhất, khen từng tiến bộ nhỏ, và nói chuyện với cô giáo để biết con hổng ở đâu. Con nhà mình đang học lớp mấy rồi?"], [VN(/\b(la|mắng|đánh|quát) (nó|con|bé) (hoài|nhiều|suốt|hoài à)|(nó|con|bé) sợ (a|anh|e|em|mình|tôi|chị|c)\b|thấy có lỗi với (con|nó|bé)\b/), "Con sợ mình thì người làm cha mẹ nào cũng chạnh lòng 💚 Bạn để ý tới điều đó là đã thương con lắm rồi. Bố mẹ ai cũng có lúc nóng; điều quan trọng là sửa được. Một lời xin lỗi con thật lòng (“bố / mẹ nóng quá, bố / mẹ xin lỗi”) không làm mình mất uy đâu, mà dạy con cách nhận lỗi.\n\nLần tới khi sắp nổi nóng, thử dừng lại vài hơi thở rồi mới nói. Dần dần con sẽ bớt sợ và dám kể chuyện với mình hơn."], [VN(/\b(so sánh|con nhà người ta)\b/), "Bị so sánh với “con nhà người ta” là tủi lắm, Lomi hiểu 🥺 Bố mẹ thường so sánh vì muốn con tốt hơn, nhưng cách đó lại làm con thấy mình không đủ tốt. Thử nói với mẹ lúc cả hai vui vẻ: “Con biết mẹ muốn con giỏi, nhưng bị so sánh làm con buồn và mất động lực lắm.”"]],
    re: VN(/\b(con (\S+ ){0,2}(học kém|học dở|học yếu|lười học|điểm kém|bị điểm kém|không chịu học|không nghe lời|cãi lời|mê game|nghiện game)|bố mẹ|ba mẹ|cha mẹ|gia đình|bố mình|mẹ mình|ba mình|cha mình|anh chị em|bị mắng|bị la|bị so sánh với|áp đặt|cãi nhau với (bố|mẹ|ba|cha)|không hiểu mình|vợ chồng|nhà chồng|nhà vợ|mẹ chồng|bố chồng|nhà (em|anh|tui|tôi|mình|chị) (đang |cứ )?(lục đục|bất hoà|bất hòa|cãi nhau)|chia tài sản|tranh tài sản|không muốn về nhà|(ở nhà|về nhà) (toàn|chỉ toàn|suốt ngày) cãi|không còn thân (với )?(ba|bố|mẹ|má|cha)|(gửi|phụ) tiền (về )?(cho )?(nhà|ba mẹ|bố mẹ))\b/),
    feel: [
      "Chuyện gia đình là chuyện khó nói nhất, vì mình thương mà cũng mệt 😔",
      "Lomi hiểu, bị chính người nhà không hiểu thì tủi thân lắm.",
      "Gia đình là nơi mình mong được bình yên nhất, nên khi có chuyện, lòng nặng gấp đôi.",
    ],
    insight: [
      "Nhiều khi bố mẹ thương theo cách của thế hệ họ — lo lắng biến thành la mắng, kỳ vọng biến thành áp đặt. Không phải vì họ không thương.",
      "Bạn có thể thương gia đình mà vẫn có quyền có suy nghĩ, lựa chọn riêng. Hai điều đó không mâu thuẫn.",
      "Đặt ranh giới với người nhà không phải là bất hiếu, mà là giữ cho mối quan hệ lâu dài được lành mạnh.",
    ],
    step: [
      "Chọn lúc mọi người vui vẻ, nói chuyện riêng với một người trước — thường dễ hơn nói trước cả nhà.",
      "Viết một lá thư hoặc tin nhắn dài nếu nói trực tiếp khó. Viết giúp mình nói đủ ý mà không bị ngắt lời.",
      "Tìm một khoảng riêng cho mình mỗi ngày — đi dạo, nghe nhạc — để nạp lại năng lượng.",
    ],
    ask: ["Chuyện này xảy ra với ai trong nhà vậy?", "Điều bạn mong gia đình hiểu nhất là gì?", "Trong nhà có ai bạn thấy dễ nói chuyện hơn không?"],
    advice: [
      "Nói bằng cảm xúc thay vì lý lẽ: “con thấy buồn khi…” thường chạm tới bố mẹ hơn là tranh luận đúng sai.",
      "Chấp nhận là có những điều người lớn khó thay đổi. Mình tập trung vào phần mình kiểm soát được: cách mình phản ứng và lựa chọn của mình.",
      "Nếu căng thẳng quá, nhờ một người lớn mà cả nhà tôn trọng (cô, dì, chú…) đứng giữa nói giúp.",
    ],
    tarot: "chuyện gia đình mình thời gian tới",
  },
  {
    id: "friends",
    re: VN(/\b(bạn thân|bạn bè|bị bạn|bị cô lập|bị nói xấu|bị tẩy chay|bị bỏ rơi|bạn phản bội|mất bạn|không có bạn|hội bạn|nhóm bạn|bị loại ra|bị (đá|loại|kick|out|đuổi) (ra )?khỏi (nhóm|hội|team)|bạn (tôi|mình|em|tui|tớ) (bỏ đi|nghỉ chơi|hết chơi|không chơi với|xa lánh)( \S+){0,6} (hụt hẫng|buồn|trống|nhớ))\b/),
    feel: [
      "Chuyện bạn bè mà buồn thì nhói lắm, vì đó là những người mình chọn để tin 😔",
      "Bị bạn bè làm tổn thương đau không kém gì chuyện tình cảm đâu, Lomi hiểu mà.",
    ],
    insight: [
      "Tình bạn cũng thay đổi theo thời gian — có người đi cùng mình một đoạn, có người đi cả đời. Điều đó không làm bạn kém đi.",
      "Người nói xấu sau lưng thường nói nhiều về họ hơn là về bạn.",
      "Một vài người bạn thật lòng quý hơn nhiều một nhóm đông mà không thoải mái.",
    ],
    step: [
      "Nếu có hiểu lầm, thử nhắn riêng một câu nhẹ nhàng: “Mình thấy dạo này tụi mình hơi xa, có chuyện gì không?”",
      "Mở rộng vòng bạn bè: một câu lạc bộ, một lớp học, hay phòng chat Cộng đồng trong app cũng là chỗ hay để quen người mới.",
    ],
    ask: ["Chuyện gì đã xảy ra giữa bạn và họ vậy?", "Bạn còn muốn giữ tình bạn này không?"],
    advice: [
      "Nói thẳng nhưng tử tế: nói ra điều làm bạn buồn, và cho người kia cơ hội giải thích.",
      "Nếu mối quan hệ chỉ làm bạn mệt mỏi, lùi lại một bước cũng là cách thương bản thân.",
    ],
  },
  {
    id: "boss",
    hint: [[VN(/\b(nghỉ việc|bỏ việc|xin nghỉ|nghỉ làm)\b/), "Bị sếp đối xử vậy mà tính nghỉ cũng dễ hiểu lắm. Nhưng đừng quyết lúc đang ức nha — chuẩn bị khoản dự phòng, tìm chỗ mới trước khi nghỉ, và nếu nghỉ thì nghỉ đàng hoàng, giữ quan hệ tốt."]],
    re: VN(/\b(sếp (hay |cứ |lại |vừa |mới |)(mắng|la|chửi|chèn ép|khó tính|ghét|soi|bắt nẹt|trách|quát)|bị sếp|đồng nghiệp (nói xấu|chèn ép|ghét|bắt nạt|chơi xấu|tẩy chay)|bị đồng nghiệp|môi trường (làm việc )?độc hại|bị bắt nạt ở công ty|bị mắng trước mặt)\b/),
    feel: [
      "Bị đối xử như vậy ở chỗ làm chắc ấm ức lắm 😣 Lomi hiểu mà.",
      "Bị mắng hay bị chèn ép trước mặt người khác thì vừa tủi vừa quê, khó chịu thật sự.",
      "Đi làm đã mệt, còn gặp chuyện với sếp hay đồng nghiệp thì nặng lòng gấp đôi 😔",
    ],
    insight: [
      "Cách người khác cư xử phản ánh cách họ quản lý cảm xúc, không phải toàn bộ giá trị của bạn.",
      "Góp ý về công việc là bình thường, nhưng xúc phạm hay làm nhục thì không. Bạn có quyền được tôn trọng ở chỗ làm.",
      "Lúc bị mắng, não dễ phóng đại thành “mình tệ quá”. Tách riêng: phần nào là góp ý đúng để sửa, phần nào chỉ là cảm xúc của người kia.",
    ],
    step: [
      "Ghi lại sự việc (ngày, chuyện gì, ai chứng kiến) — vừa giúp bình tĩnh, vừa có căn cứ nếu cần nói chuyện với cấp trên.",
      "Tối nay làm điều gì đó để “xả” áp lực: đi bộ, tập thể dục, gặp bạn bè.",
      "Đợi cảm xúc lắng xuống rồi hẵng phản hồi, tránh đáp trả lúc đang nóng.",
    ],
    ask: ["Chuyện này xảy ra lần đầu, hay thường xuyên vậy?", "Bạn thấy mình có sai phần nào không, hay hoàn toàn bị đối xử bất công?", "Ở chỗ làm có ai bạn tin để nói chuyện không?"],
    advice: [
      "Nếu có phần mình sai: nhận phần đó ngắn gọn và nêu cách sửa — vừa chuyên nghiệp, vừa giữ được lòng tự trọng.",
      "Nếu bị đối xử bất công lặp lại: xin gặp riêng để nói thẳng, bình tĩnh, bằng sự việc cụ thể. Không ổn thì báo lên cấp cao hơn hoặc phòng nhân sự.",
      "Nếu môi trường độc hại kéo dài, âm thầm chuẩn bị một lối thoát (cập nhật CV, tìm cơ hội mới) cũng là cách thương bản thân.",
    ],
    tarot: "công việc sắp tới của mình thế nào",
  },
  {
    id: "work",
    hint: [
      // 21/10: MẤT VIỆC / thất nghiệp không phải "kiệt sức" (trước đây "a thất nghiệp 3 tháng rồi" nhận bài burnout).
      // 08/11: chỗ làm đang lung lay ("công ty sắp phá sản", "công ty nợ lương") — lo trước là bình thường, chưa chắc đã xảy ra.
      [VN(/\b(công ty|chỗ làm|cơ quan|xưởng)( \S+){0,2} (sắp |có thể |có khi |chuẩn bị |đang |bị )?(phá sản|đóng cửa|giải thể|nợ lương|chậm lương)\b/), "Chỗ làm mà lung lay thì người trong đó thấp thỏm là phải, vì nó dính tới cả thu nhập lẫn những dự định sắp tới 😟 Lo trước như vậy là phản ứng rất bình thường.\n\nChuyện đó đã chắc chắn chưa, hay mới là những dấu hiệu bạn đang thấy?"],
      //   (08/11: lúc người dùng mới KỂ thì đồng cảm trước — các bước tìm việc + mục Quẹt → Công việc chỉ đưa khi họ xin lời khuyên, xem adviceHint)
      [VN(/\b(thất nghiệp|mất việc|bị đuổi việc|bị sa thải|bị cho nghỉ|chưa có việc|chưa xin được việc|tìm việc mãi|tìm việc hoài|kiếm việc mãi|kiếm việc hoài|không xin được việc|(không|chưa|chẳng|chả) (kiếm|tìm|xin) (được )?(việc|việc làm|công việc)|gửi (cv|hồ sơ)( \S+){0,5} (không|chẳng|chưa) (ai|nơi nào|chỗ nào) (gọi|liên hệ|trả lời|hồi âm))\b/), "Mất việc rồi phải chờ đợi thì vừa lo tiền vừa dễ tự trách, Lomi hiểu 😔 Khoảng trống này không nói lên giá trị của bạn đâu — có những lúc thị trường việc làm chậm lại thôi.\n\nBạn đang tìm việc trong ngành gì?"],
[VN(/\b(đã nghỉ việc|nghỉ việc (ở )?(chỗ|công ty) cũ|nghỉ việc (\S+ ){0,4}(đã |được )?(\d+|một|hai|ba|bốn|mấy) (tuần|tháng|năm)|nghỉ việc rồi|từ khi nghỉ việc|sau khi nghỉ việc)\b/), "Nghỉ việc rồi mà sáng nào cơ thể vẫn tự dậy đúng giờ cũ — cái hụt hẫng “giờ làm gì đây” là rất thật, không phải bạn lười hay yếu đâu 💚\n\nThử cho mỗi ngày một “khung” nhỏ: một việc cố định buổi sáng (đi bộ, ra quán quen, dọn một góc nhà), một việc cho chặng sắp tới (mỗi ngày gửi 1–2 hồ sơ, học một kỹ năng 30 phút), và một việc làm mình vui. Có khung rồi ngày sẽ đỡ trống hơn nhiều.\n\nHai tháng nay bạn thấy khó nhất là lúc nào trong ngày?"], [VN(/\b(tính|định|muốn|có nên|nên|sắp|chuẩn bị) (\S+ ){0,2}(nghỉ việc|bỏ việc|xin nghỉ|nghỉ làm)\b|\bxin nghỉ việc\b/), "Nếu đang tính nghỉ việc thì đừng quyết lúc đang nóng giận nha. Thử viết ra: điều gì không chịu nổi, điều gì còn giữ bạn lại; chuẩn bị khoản dự phòng vài tháng và tìm chỗ mới trước khi nghỉ thì an toàn hơn nhiều."], [VN(/\b(sếp|quản lý)\b/), "Chuyện với sếp là áp lực lớn nhất ở chỗ làm luôn 😣 Nếu bị la nhiều, thử tách riêng: phần nào là góp ý đúng để sửa, phần nào chỉ là cảm xúc của họ. Bị xúc phạm lặp lại thì bạn có quyền nói rõ hoặc báo lên cấp cao hơn."]],
    re: VN(/\b((mệt|stress|áp lực|căng thẳng|đuối|kiệt sức) (là )?vì (công việc|việc làm|sếp|chỗ làm)|công việc (\S+ )?(không thuận lợi|không suôn sẻ|trục trặc|gặp khó|khó khăn|bế tắc|không ổn|tệ quá|không như ý|đi xuống|lận đận)|việc làm (không thuận lợi|khó khăn|lận đận)|áp lực công việc|công việc áp lực|sếp|đồng nghiệp|bị đuổi việc|bị sa thải|mất việc|thất nghiệp|nghỉ việc|chán việc|chán đi làm|ghét công việc|bị chèn ép|bị mắng ở công ty|quá tải công việc|burnout|kiệt sức|tìm việc mãi|tìm việc hoài|kiếm việc mãi|kiếm việc hoài|(không|chưa|chẳng|chả) (kiếm|tìm|xin) (được )?(việc|việc làm|công việc)|(công ty|chỗ làm|cơ quan|xưởng)( \S+){0,2} (sắp |có thể |có khi |chuẩn bị |đang |bị )?(phá sản|đóng cửa|giải thể|nợ lương|chậm lương))\b/),
    adviceHint: [
      [VN(/\b(thất nghiệp|mất việc|bị đuổi việc|bị sa thải|bị cho nghỉ|chưa có việc|tìm việc|kiếm việc|xin việc|xin được việc)\b/), "Thử chia nhỏ cho đỡ nặng: mỗi ngày làm một việc nhỏ cho chuyện tìm việc (sửa CV, gửi hai ba chỗ, nhắn một người quen trong ngành), còn lại giữ nhịp ăn ngủ và ra ngoài một chút để tinh thần không xuống. Trong app cũng có mục Quẹt → Công việc (/quet) để đăng nhu cầu tìm việc nha."],
    ],
    feel: [
      "Áp lực công việc mà kéo dài thì mệt cả thân lẫn tâm luôn 😮‍💨 Bạn vất vả rồi.",
      "Lomi hiểu, đi làm mà không vui thì mỗi sáng thức dậy đều nặng nề.",
      "Chuyện công việc ảnh hưởng tới cả tiền bạc lẫn tự tin, nên lo là đương nhiên.",
    ],
    insight: [
      "Kiệt sức (burnout) không phải do bạn yếu, mà do năng lượng bỏ ra lâu ngày nhiều hơn năng lượng được nạp lại.",
      "Giá trị của bạn lớn hơn chức danh hay một công việc. Một giai đoạn khó không định nghĩa cả con người của bạn.",
      "Nhiều người đã phải thay đổi vài lần mới tìm được chỗ hợp mình. Đổi hướng không phải là thất bại.",
    ],
    step: [
      "Chia việc thành 3 nhóm: gấp, quan trọng, để sau được. Hôm nay chỉ cần làm xong nhóm gấp.",
      "Cho mình một “ranh giới tắt máy”: sau giờ nhất định thì không đọc tin nhắn công việc nữa.",
      "Ra ngoài đi bộ 10 phút giữa giờ — nghe đơn giản nhưng giúp đầu óc nhẹ hẳn.",
    ],
    ask: ["Điều gì ở công việc làm bạn mệt nhất?", "Chuyện này kéo dài lâu chưa?", "Bạn đang muốn cố gắng tiếp, hay đang nghĩ tới chuyện đổi hướng?"],
    advice: [
      "Nếu vấn đề nằm ở khối lượng việc: nói chuyện thẳng với quản lý, kèm danh sách việc đang làm — để họ thấy và cùng sắp xếp.",
      "Nếu đang tính nghỉ: chuẩn bị trước một khoản dự phòng và cập nhật CV, đừng nghỉ trong lúc cảm xúc bùng nổ.",
      "Nếu đang tìm việc: đặt mục tiêu nhỏ mỗi ngày (vd gửi 2 hồ sơ), giữ nhịp sinh hoạt đều đặn để không bị hụt tinh thần.",
    ],
    tarot: "công việc sắp tới của mình thế nào",
  },
  {
    id: "study",
    re: VN(/\b(thi rớt|thi trượt|trượt môn|rớt môn|điểm kém|điểm thấp|học hành|áp lực học|áp lực thi|thi cử|ôn thi|học không vào|luận văn|đồ án|tốt nghiệp)\b/),
    feel: [
      "Chuyện học hành, thi cử áp lực lắm, Lomi hiểu mà 📚",
      "Điểm số không như mong đợi thì buồn là đương nhiên — nhất là khi bạn đã cố gắng.",
    ],
    insight: [
      "Một bài thi chỉ đo một thời điểm, không đo được hết khả năng hay tương lai của bạn.",
      "Học không vào thường là dấu hiệu đầu óc đang quá tải, cần nghỉ chứ không phải do bạn kém.",
    ],
    step: [
      "Thử học theo nhịp 25 phút học – 5 phút nghỉ. Chia nhỏ ra, não đỡ “sợ” hơn nhiều.",
      "Ngủ đủ quan trọng hơn thức khuya học thêm — trí nhớ được sắp xếp lại khi mình ngủ đó.",
    ],
    ask: ["Bạn đang lo nhất môn nào / việc nào?", "Còn bao lâu nữa là tới hạn vậy?"],
    advice: [
      "Xem lại bài sai để biết mình hổng ở đâu, thay vì chỉ nhìn điểm — lần sau sẽ khác hẳn.",
      "Nhờ bạn học giỏi hoặc thầy cô giảng lại phần khó. Hỏi không phải là yếu, mà là khôn.",
    ],
  },
  {
    id: "money",
    re: VN(/\b(nợ nần|mắc nợ|vỡ nợ|nợ nhiều|nợ quá|nhiều nợ|gánh nợ|trả nợ|hết tiền|thiếu tiền|kẹt tiền|áp lực tiền|lo tiền|không đủ tiền|căng tiền|tiền bạc)\b/),
    feel: ["Áp lực tiền bạc làm người ta mất ngủ thật sự đó 😔 Lomi hiểu.", "Lo chuyện tiền là một trong những nỗi lo nặng nhất, vì nó ảnh hưởng tới mọi thứ khác."],
    insight: [
      "Khi lo tiền, não dễ rơi vào chế độ “sinh tồn”, khó nghĩ xa. Nên bước đầu tiên là nhìn rõ con số, không phải tự trách.",
      "Rất nhiều người từng trải qua giai đoạn khó khăn tài chính và vượt qua được — từng bước nhỏ một.",
    ],
    step: [
      "Ghi hết ra: đang có bao nhiêu, cần trả bao nhiêu, khoản nào gấp nhất. Nhìn rõ con số là bớt sợ một nửa.",
      "Cắt tạm vài khoản chi không cần thiết trong 1–2 tháng để có chút dư thở.",
    ],
    ask: ["Khoản nào đang làm bạn lo nhất?", "Bạn có người thân nào có thể nói chuyện về chuyện này không?"],
    advice: [
      "Nếu đang có nợ: ưu tiên trả khoản lãi cao trước, và tránh vay chỗ này đắp chỗ kia — nhất là vay nóng, lãi rất nặng.",
      "Tìm thêm một nguồn thu nhỏ từ kỹ năng mình có. Nhỏ thôi nhưng đều đặn sẽ giúp rất nhiều.",
    ],
    tarot: "tài chính của mình sắp tới",
  },
  {
    id: "grief",
    re: VN(/\b((ông|bà|ba|bố|mẹ|má|cha|ngoại|nội|bà ngoại|bà nội|ông ngoại|ông nội|anh|chị|em|chồng|vợ|con|bạn thân)( \S+){0,2} (mất|qua đời|đi xa|ra đi)( \S+){0,2} (lâu|mấy năm|nhiều năm|năm rồi|lâu rồi)( \S+){0,10} nhớ|mất người thân|qua đời|tang lễ|đám tang|ông mất|bà mất|bố mất|mẹ mất|mất mẹ|mất bố|mất ông|mất bà|mất đi một người|(chồng|vợ|con|bạn thân) (mình |tôi |em )?(mất|qua đời|mất rồi)|thú cưng mất|(con|bé|em) (chó|mèo) (nhà )?(mình |tôi |em |tui )?(mất|chết)|(chó|mèo) (nhà )?(mình |tôi |em |tui )?(mất|chết) rồi|con chó chết|con mèo chết|(ba|bố|mẹ|má|cha|ông|bà nội|bà ngoại|ông nội|ông ngoại|ngoại|nội|dì|cậu|chú|bác|thầy|dượng|mợ|thím|chồng|vợ|con|anh trai|chị gái|em trai|em gái|bạn thân) (em |mình |tôi |tui |a |anh |chị |c |e )?(mất rồi|qua đời|đã mất|vừa mất|mới mất|ra đi rồi|đã ra đi|vừa ra đi|mới ra đi|vừa qua đời|đã qua đời))\b(?! (việc|công việc|việc làm|cv|job|tiền|điện|nước|ngủ|ví|điện thoại|đt|xe|đồ|hết|trắng|lòng tin|kiểm soát|bình tĩnh|cảm giác|sức|ngon|giọng|liên lạc|kết nối|mạng|wifi|sóng|tài khoản|nick|mật khẩu|dữ liệu|kinh|hứng|tập trung|thời gian|cơ hội|khách|vốn))/),
    feel: [
      "Lomi rất tiếc về sự mất mát của bạn 🤍 Không lời nào đủ để xoa dịu nỗi đau này.",
      "Mất đi người (hay bé cưng) mình thương là nỗi đau rất lớn. Lomi ở đây với bạn.",
    ],
    insight: [
      "Đau buồn không có thời hạn và không có cách “đúng”. Có ngày thấy ổn, có ngày lại oà khóc — tất cả đều bình thường.",
      "Nỗi đau lớn vì tình thương lớn. Người ấy vẫn sống trong ký ức và trong những điều tốt họ để lại nơi bạn.",
    ],
    step: [
      "Đừng ở một mình quá lâu. Ngồi cạnh người thân, dù không nói gì, cũng giúp lòng bớt trống trải.",
      "Nếu được, viết vài dòng gửi người đã đi — những điều bạn muốn nói mà chưa kịp.",
    ],
    ask: ["Bạn có muốn kể cho Lomi nghe về người ấy không?", "Chuyện này mới xảy ra phải không?"],
    advice: [
      "Cho phép mình buồn, không cần tỏ ra mạnh mẽ với ai cả.",
      "Giữ nhịp sinh hoạt tối thiểu: ăn, ngủ, uống đủ nước. Cơ thể cần sức để đi qua giai đoạn này.",
    ],
    heavy: true,
  },
  {
    id: "selfworth",
    hint: [[VN(/\b(làm sai|mắc lỗi|sai|hỏng)( một)? (việc|chuyện|lần|cái)( \S+){0,6} (kết luận|nghĩ|thấy|cho rằng) (mình |bản thân )?(là )?(kẻ |đồ |người )?(thất bại|vô dụng|tệ|kém cỏi)\b/), "Một lỗi nhỏ là **một việc mình làm chưa tốt**, không phải bằng chứng mình là “kẻ thất bại”.\n\nThử tách hai câu ra: “Mình đã làm sai việc X” — đúng, và sửa được; còn “Mình là người thất bại” — là kết luận quá rộng rút ra từ một lần. Nếu bạn thân mắc đúng lỗi này, bạn có gọi họ là kẻ thất bại không?\n\nViết ra ba dòng thôi: lỗi gì, học được gì, lần sau làm khác chỗ nào — vậy là đủ cho chuyện này rồi.", true]],
    re: VN(/\b(tự ti|thất bại|vô dụng|gánh nặng|không ai cần (mình|tôi|tui|em|anh|chị|a|e|c)\b|ăn bám|kém cỏi|không bằng ai|chẳng bằng ai|thua kém mọi người|không bằng người ta|chẳng bằng người ta|so sánh với|thua kém|ghét bản ?thân|chán bản ?thân|không làm được gì|không có giá trị|mình tệ quá|mình dở quá|không ai thương|xấu xí|béo quá|không đủ tốt|(chẳng|không|chả|ko) làm được (tích sự|trò trống|cái|việc)( gì)?( ra hồn)?|vô tích sự|chắc (mình |em |anh |chị |tui |tôi )?(dở|ngu|kém|tệ) (thật|thiệt|quá|lắm|rồi)|(mình|bản thân)( \S+){0,2} (chẳng|không|chả) (có )?ích (gì|lợi gì)|(thấy|nghĩ) (mình|bản thân) (cứ )?(đang |chỉ )?làm phiền|(vì|tại) (mình|em|tui|tôi) không (đẹp|giỏi|xinh|đủ)|không (đẹp|xinh) (bằng|nên)|bị (nói|gọi|chê) là (ăn bám|vô dụng|vô tích sự))\b/),
    feel: [
      "Nghe bạn nói vậy Lomi thương lắm 🥺 Cảm giác mình không đủ tốt nặng nề thật.",
      "Lomi hiểu, có những ngày mình nhìn đâu cũng thấy mình thua kém người ta.",
    ],
    insight: [
      "Mình hay so “hậu trường” của mình với “sân khấu” của người khác — mạng xã hội chỉ cho thấy phần đẹp nhất thôi.",
      "Tiếng nói tự chê trong đầu thường khắt khe hơn bất kỳ ai. Nếu bạn thân của bạn nói vậy về họ, bạn sẽ đáp lại họ thế nào?",
      "Giá trị của bạn không đo bằng thành tích hay ngoại hình. Việc bạn còn đang cố gắng đã là một điều đáng quý.",
    ],
    step: [
      "Tối nay thử viết 3 việc nhỏ bạn đã làm được trong ngày, dù nhỏ như “đã dậy đúng giờ”.",
      "Tạm nghỉ mạng xã hội vài ngày, xem lòng mình có nhẹ hơn không.",
    ],
    ask: ["Điều gì làm bạn thấy mình kém vậy?", "Cảm giác này có từ lâu chưa, hay mới gần đây?"],
    advice: [
      "Nói chuyện với bản thân như với một người bạn thân: tử tế, kiên nhẫn, không chê bai.",
      "Đặt mục tiêu thật nhỏ và làm được — mỗi lần làm được là một viên gạch xây lại sự tự tin.",
      "Ở gần những người làm bạn thấy thoải mái là chính mình, bớt thời gian với ai khiến bạn thấy nhỏ bé.",
    ],
    heavy: true,
  },
  {
    id: "overthink",
    re: VN(/\b(suy nghĩ nhiều|nghĩ nhiều|overthinking|overthink|nghĩ quá nhiều|không ngừng nghĩ|nghĩ linh tinh|đau đầu vì nghĩ|rối quá|rối trí|hoang mang quá|không biết phải làm sao)\b/),
    feel: ["Đầu óc cứ chạy mãi không ngừng mệt lắm ha 😵‍💫 Lomi hiểu mà.", "Suy nghĩ nhiều quá thì cả người cũng rã rời theo, bạn không một mình đâu."],
    insight: [
      "Overthinking là khi não cố “giải” một chuyện chưa xảy ra. Nó tưởng đang bảo vệ mình, nhưng thật ra chỉ làm mình mệt thêm.",
      "Phần lớn những điều mình lo chưa bao giờ xảy ra — nghiên cứu cho thấy vậy đó.",
    ],
    step: [
      "Viết hết những gì đang nghĩ ra giấy. Đưa suy nghĩ ra ngoài, đầu sẽ nhẹ hơn nhiều.",
      "Chia ra 2 cột: “việc mình làm được” và “việc ngoài tầm tay”. Chỉ tập trung vào cột đầu.",
      "Thử hít vào 4 nhịp, giữ 4 nhịp, thở ra 6 nhịp, lặp lại vài lần.",
    ],
    ask: ["Chuyện gì đang làm bạn nghĩ nhiều nhất?", "Bạn hay nghĩ nhiều vào lúc nào — tối trước khi ngủ, hay cả ngày?"],
    advice: [
      "Đặt “giờ lo lắng” 15 phút mỗi ngày. Ngoài giờ đó, suy nghĩ tới thì ghi lại, để dành tới giờ hẵng nghĩ.",
      "Vận động nhẹ (đi bộ, đạp xe) là cách kéo não ra khỏi vòng lặp suy nghĩ rất hiệu quả.",
    ],
    heavy: true,
  },
  {
    id: "insomnia",
    hint: [[VN(/\b((suy nghĩ|nghĩ|lo) (mãi|hoài|nhiều|lung tung|linh tinh|đủ thứ|miên man)|đầu óc (cứ )?(chạy|quay|nghĩ)|nằm (là )?nghĩ)\b/), "Nằm xuống là đầu óc cứ chạy hoài thì khó ngủ thật 😴 Não đang cố “giải quyết” những chuyện chưa xong trong ngày.\n\nThử thế này nha: trước khi ngủ chừng 30 phút, lấy giấy viết hết mấy điều đang nghĩ ra (kể cả việc ngày mai cần làm) — viết ra rồi thì não dễ buông hơn. Nằm 20 phút mà vẫn tỉnh thì dậy làm việc nhẹ dưới đèn mờ, buồn ngủ rồi mới quay lại giường.\n\nDạo này điều gì cứ lởn vởn trong đầu bạn nhất?"], [VN(/\b(thuốc ngủ|thuốc an thần)\b/), "Thuốc ngủ thì đừng tự mua uống nha — đó là loại thuốc cần bác sĩ khám rồi mới kê; tự dùng dễ bị lệ thuộc và che mất nguyên nhân thật của chuyện mất ngủ. Mất ngủ kéo dài thì đi khám để tìm nguyên nhân là chắc nhất, Lomi không kê thuốc được."]],
    re: VN(/\b(nằm (trên giường )?(hàng giờ|mấy tiếng|cả tiếng|mãi|hoài)( \S+){0,6} (nghĩ|suy nghĩ|lo)|nằm (mãi|hoài) (không|chẳng) ngủ|mất ngủ|không ngủ được|khó ngủ|thức trắng|ngủ không ngon|tỉnh giấc giữa đêm|thức khuya hoài|trắng đêm|thuốc ngủ)\b/),
    feel: ["Mất ngủ mệt lắm luôn, sáng dậy như chưa được sạc pin 😴", "Nằm mãi không ngủ được mà đầu cứ chạy — Lomi hiểu cảm giác đó."],
    insight: [
      "Càng cố ép mình ngủ thì càng tỉnh. Đôi khi chỉ cần nằm thư giãn thôi, giấc ngủ sẽ tự tới.",
      "Ánh sáng xanh từ điện thoại làm não tưởng vẫn còn ban ngày — đó là thủ phạm thường gặp lắm.",
    ],
    step: [
      "Cất điện thoại xa giường 30 phút trước khi ngủ, thay bằng đọc vài trang sách hay nghe nhạc nhẹ.",
      "Nếu nằm 20 phút chưa ngủ được, dậy làm việc gì nhẹ nhàng dưới ánh đèn dịu, buồn ngủ rồi hẵng quay lại giường.",
    ],
    ask: ["Bạn mất ngủ lâu chưa?", "Trước khi ngủ bạn hay nghĩ về chuyện gì?"],
    advice: [
      "Giữ giờ thức dậy cố định mỗi ngày, kể cả cuối tuần — nhịp sinh học sẽ ổn dần.",
      "Hạn chế cà phê, trà sau 2–3 giờ chiều.",
    ],
    heavy: true,
  },
  {
    id: "anxiety",
    // (08/11: lo cho những ngày tới — "a lo không biết thời gian tới sống sao" — cũng là lo âu, trước đây Lomi đáp "chưa hiểu ý")
    re: VN(/\b(lo âu|lo lắng|bất an|hoảng sợ|sợ hãi|tim đập nhanh|hồi hộp|căng thẳng|stress|áp lực quá|sợ quá|lo quá|lo (không biết )?(thời gian tới|sắp tới|sau này|tương lai|mai mốt|tháng tới|năm tới)( \S+){0,2} (sống|sẽ|ra sao|thế nào|làm sao|tính sao))\b/),
    feel: ["Lo âu làm mình như lúc nào cũng căng dây đàn, mệt lắm 😟", "Lomi hiểu, cảm giác bất an cứ lởn vởn khó chịu thật."],
    insight: [
      "Lo âu là cách cơ thể báo động khi thấy nguy hiểm — chỉ là đôi khi chuông báo hơi nhạy quá.",
      "Cảm giác lo thường lên đỉnh rồi tự hạ xuống sau vài phút. Nó không kéo dài mãi đâu.",
    ],
    step: [
      "Thử bài 5-4-3-2-1: nhìn 5 thứ quanh mình, chạm 4 thứ, nghe 3 âm thanh, ngửi 2 mùi, nếm 1 vị. Giúp kéo mình về hiện tại.",
      "Hít vào chậm bằng mũi 4 nhịp, thở ra bằng miệng 6 nhịp. Làm 5 lần.",
    ],
    ask: ["Điều gì đang làm bạn lo nhất?", "Cảm giác lo này đến thường xuyên, hay chỉ gần đây?"],
    // 12/10: lo trước một BUỔI QUAN TRỌNG (phỏng vấn, thi, thuyết trình) mà hỏi cách bớt run → gợi ý cho đúng chuyện đó, không đọc bài lo âu chung.
    adviceHint: [
      [
        VN(/ (phỏng vấn|thuyết trình|mai thi|sắp thi|kỳ thi|buổi thi|lên sân khấu|phát biểu) /),
        "Hồi hộp trước một buổi quan trọng là chuyện rất bình thường — nó cho thấy bạn coi trọng việc này.\n• Chuẩn bị trước vài ý chính và tập nói thành tiếng một hai lần; có sẵn câu mở đầu là đỡ run nhiều.\n• Ngay trước khi vào: thở chậm vài nhịp, thả lỏng vai, uống một ngụm nước.\n• Tới sớm một chút để quen chỗ, khỏi cuống.\n• Lỡ vấp thì dừng một nhịp rồi nói tiếp — người nghe ít để ý hơn mình tưởng.",
      ],
    ],
    advice: [
      "Viết điều mình lo ra, rồi tự hỏi: khả năng nó xảy ra thật là bao nhiêu? Nếu xảy ra, mình sẽ làm gì? Có kế hoạch là bớt sợ.",
      "Giảm cà phê, ngủ đủ, vận động đều — nghe cơ bản nhưng ảnh hưởng tới lo âu nhiều lắm.",
    ],
    heavy: true,
  },
  // 21/10: MẤT PHƯƠNG HƯỚNG ("a không biết nên làm gì với cuộc đời mình", "mông lung quá", "tương lai đi về đâu") — trước đây
  //   không có chủ đề nào nên Lomi chỉ nhắc lại "Làm gì hả 😄 kể nghe với".
  {
    id: "lost",
    re: VN(/\b(không biết (nên )?làm gì (với )?(cuộc đời|cuộc sống|đời mình|tương lai)|mông lung|mất phương hướng|không có phương hướng|không biết mình muốn gì|chẳng biết mình muốn gì|tương lai (đi )?về|tương lai (mù mịt|mờ mịt|bấp bênh)|không biết tương lai|chẳng biết tương lai|bế tắc quá|sống không mục tiêu|không có mục tiêu|sống vô định|chênh vênh)\b/),
    feel: ["Cảm giác chênh vênh, không biết mình đang đi về đâu — nhiều người từng trải qua lắm, bạn không lạc lõng một mình đâu 🥺", "Mông lung về cuộc đời là cảm giác khó chịu thật, như đứng giữa ngã tư mà không có bảng chỉ đường."],
    insight: [
      "Ít ai biết rõ mình muốn gì ngay từ đầu — phần lớn mọi người tìm ra dần qua việc thử, sai rồi chỉnh. Chưa có câu trả lời không có nghĩa là bạn đang thất bại.",
      "Câu hỏi “làm gì với cả cuộc đời” to quá nên dễ làm mình đứng hình. Đổi thành câu nhỏ hơn — “vài tháng tới mình muốn thử điều gì?” — thường dễ bắt đầu hơn.",
    ],
    step: [
      "Viết ra ba thứ: việc làm bạn quên thời gian, việc người khác hay nhờ bạn giúp, và điều bạn thấy bất công muốn thay đổi. Chỗ ba thứ đó gặp nhau thường là một gợi ý.",
      "Chọn một việc nhỏ để thử trong 2–4 tuần (một khoá học ngắn, làm thêm cuối tuần, gặp một người trong ngành bạn tò mò) rồi xem mình thấy thế nào.",
    ],
    ask: ["Dạo này điều gì làm bạn thấy chênh vênh nhất — công việc, học hành hay chuyện khác?", "Có việc gì gần đây làm bạn thấy hứng thú, dù chỉ một chút không?"],
    advice: [
      "Đừng đợi tìm ra “đam mê” rồi mới đi — nhiều khi phải đi một đoạn rồi mới thấy mình hợp với gì.",
      "Nói chuyện với vài người đi trước ở những hướng bạn tò mò; nghe họ kể một ngày làm việc thật sẽ rõ hơn đọc trên mạng nhiều.",
      "Giữ nhịp sống cơ bản (ngủ, ăn, vận động) trong lúc tìm hướng — đầu óc mệt thì mọi lựa chọn đều trông mù mờ.",
    ],
  },
  {
    id: "lonely",
    re: VN(/\b(cô đơn|một mình|không ai chơi|không ai hiểu|lẻ loi|lonely|không có ai|không ai quan tâm|không ai nghe|(chẳng|chả|hông|ko|k|không) (có )?ai (để )?(nói chuyện|tâm sự|chia sẻ|nghe|hiểu|chơi)|không ai để (nói chuyện|tâm sự|chia sẻ)|lạc lõng|bị bỏ rơi|bỏ rơi (mình|em|tui|tôi|anh|chị)|(mọi người|ai cũng) (đang )?xa lánh)\b/),
    feel: ["Cô đơn là cảm giác ai cũng có lúc gặp, nhưng lúc đang ở trong đó thì lạnh lắm 🥺", "Lomi ở đây với bạn nè 🤗 Cảm giác không ai hiểu mình buồn thật."],
    insight: [
      "Cô đơn không phải vì bạn có vấn đề — nhiều khi chỉ là mình chưa gặp đúng người, hoặc đang ở một giai đoạn chuyển đổi.",
      "Có thể cô đơn ngay giữa đám đông. Điều mình cần thường là một kết nối thật, chứ không phải nhiều người.",
    ],
    step: [
      "Nhắn cho một người bạn cũ lâu rồi chưa hỏi han. Một câu “dạo này sao rồi?” có khi mở ra cả buổi trò chuyện.",
      "Thử ghé Cộng đồng (/cong-dong) hoặc mục Làm quen trên Quẹt (/quet) — nhiều người quanh bạn cũng đang tìm bạn đó.",
    ],
    ask: ["Bạn thấy cô đơn nhiều nhất vào lúc nào?", "Gần đây bạn có ai để trò chuyện không?"],
    advice: [
      "Tham gia một hoạt động đều đặn (lớp học, CLB, tình nguyện) — gặp lại cùng một nhóm người nhiều lần là cách dễ nhất để thành bạn.",
      "Học cách ở một mình thật vui: đi cà phê một mình, xem phim một mình. Thoải mái với chính mình thì cô đơn cũng nhẹ bớt.",
    ],
  },
  {
    id: "love",
    re: VN(/\b(chuyện tình cảm|tư vấn tình cảm|tình yêu|người yêu|chuyện yêu đương|mối quan hệ)\b/),
    feel: ["Chuyện tình cảm luôn là chuyện làm lòng mình lên xuống nhiều nhất ha 💕", "Lomi sẵn sàng nghe chuyện tình cảm của bạn nè 🥰"],
    insight: ["Mối quan hệ nào cũng cần hai người cùng vun. Không ai hoàn hảo, quan trọng là cùng muốn hiểu nhau.", "Cảm xúc của bạn trong chuyện này đều đáng được lắng nghe, dù là vui hay buồn."],
    step: ["Kể Lomi nghe từ từ nha, chuyện gì đang làm bạn nghĩ nhiều nhất?"],
    ask: ["Chuyện tình cảm của bạn đang thế nào vậy?", "Bạn đang có người yêu, hay đang thích ai đó?"],
    advice: [
      "Giao tiếp là chìa khoá: nói ra điều mình cần, và thật sự lắng nghe điều người kia cần.",
      "Một mối quan hệ lành mạnh làm bạn thấy an toàn và được là chính mình. Nếu thường xuyên thấy ngột ngạt, bất an, hãy dừng lại nhìn kỹ nha.",
    ],
    tarot: "tình cảm của mình thời gian tới thế nào",
  },
  {
    id: "tired",
    re: VN(/\b(mệt quá|mệt mỏi|mệt ghê|mệt lắm|hơi mệt|thấy mệt|mệt mệt|đuối sức|kiệt sức|quá tải|bận quá|nhiều việc quá|chán nản|nản lòng|mất động lực|không còn động lực)\b/),
    feel: ["Bạn vất vả rồi 💚 Mệt thì nghỉ một chút, không ai trách đâu.", "Lomi nghe mà thấy thương, chắc dạo này bạn gồng nhiều lắm."],
    insight: [
      "Mệt mỏi là tín hiệu cơ thể và tâm trí đang cần nạp lại, không phải dấu hiệu bạn lười hay yếu.",
      "Mất động lực thường đến sau một thời gian dài cố quá sức. Nghỉ ngơi cũng là một phần của cố gắng.",
    ],
    step: ["Hôm nay cho phép mình làm ít đi một chút: chọn 1 việc quan trọng nhất thôi.", "Uống một ly nước, ra ngoài hít thở vài phút, rồi hẵng làm tiếp."],
    ask: ["Điều gì làm bạn mệt nhất dạo này?", "Bạn có được nghỉ ngơi đủ không?"],
    advice: [
      "Giữ giấc ngủ đều và đủ — đây là “sạc pin” quan trọng nhất.",
      "Tìm một việc nhỏ làm bạn vui mỗi ngày, dù chỉ 15 phút, để có cái mà mong chờ.",
    ],
  },
  {
    id: "sad",
    // 21/10 (audit): "buồn mà không biết vì sao" — đừng hỏi lại "chuyện gì làm bạn buồn" (người dùng vừa nói là không biết).
    //   (chỉ câu MỞ ĐẦU có chữ "buồn" — câu đáp tiếp "ko biết sao nữa" sau khi Lomi hỏi "chuyện gì" đã có lời đáp riêng ở heartContinue.)
    hint: [[VN(/\bbuồn\b.*\b(không biết (vì sao|tại sao|sao|lý do)|chẳng biết (vì sao|tại sao|sao)|chả biết (vì sao|sao)|không có lý do|không rõ (vì sao|lý do))\b|\b(tự nhiên (thấy )?buồn|buồn vô cớ)\b/), "Có những nỗi buồn tới mà không có lý do rõ ràng — không sao đâu, không cần tìm ra nguyên nhân ngay mới được buồn 🥺 Nhiều khi là cơ thể đang mệt: thiếu ngủ, ăn uống thất thường, ít ra ngoài, hoặc nhiều chuyện nhỏ dồn lại mà mình chưa kịp để ý. Nếu cảm giác này kéo dài hơn hai tuần, làm bạn mất hứng với mọi thứ thì nên nói chuyện với bác sĩ hoặc chuyên gia tâm lý nha.\n\nMấy hôm nay bạn ngủ nghỉ, ăn uống thế nào?"]],
    re: VN(/\b(buồn(?! bán| cười| ngủ| nôn)|buồn quá|buồn ghê|đang buồn|thấy buồn|buồn hiu|chán đời|tủi thân|muốn khóc|đang khóc|khóc quá|tâm trạng tệ|tâm trạng không tốt|down|bị down|nặng lòng|trống rỗng|thất vọng|không vui)\b/),
    feel: [
      "Nghe bạn buồn, Lomi thương ghê 🥺",
      "Lomi gửi bạn một cái ôm thật chặt nè 🤗",
      "Buồn thì cứ buồn một chút, không sao đâu 💚 Lomi ở đây với bạn.",
    ],
    insight: [
      "Buồn không phải là yếu đuối — đó là cách lòng mình báo rằng có điều gì đó quan trọng vừa bị chạm tới.",
      "Cảm xúc giống như thời tiết: có lúc mưa dầm, nhưng rồi trời sẽ tạnh. Hôm nay tệ không có nghĩa ngày mai cũng vậy.",
      "Nói ra được là đã nhẹ đi một nửa rồi đó.",
    ],
    step: ["Pha một ly gì ấm, nghe một bài nhạc bạn thích, cho mình nghỉ một chút nha.", "Nếu muốn khóc thì cứ khóc, nước mắt cũng là một cách để lòng nhẹ bớt."],
    ask: ["Có chuyện gì làm bạn buồn vậy? Kể Lomi nghe được không?", "Chuyện gì đang làm bạn bận lòng nè?"],
    tarot: "Bói một lá cho hôm nay",
    advice: [
      "Đừng giữ một mình: kể cho một người bạn tin tưởng, hoặc cứ kể Lomi nghe.",
      "Vận động nhẹ, ra nắng, ăn uống đầy đủ — cơ thể khoẻ lên, tâm trạng cũng dễ khá hơn.",
    ],
  },
];

// Chủ đề chỉ là "danh từ" (bạn bè, gia đình, công việc…) — nhắc tới trong lúc kể chuyện khác thì không đổi chủ đề.
const SELF_THEMES = new Set(["angerself", "regret", "selfworth", "compare", "perfect", "procrast", "confidence"]);
const NOUNISH = new Set(["friends", "family", "work", "study", "love", "single", "money", "health", "homesick"]);
const LOVE_THEMES = new Set(["breakup", "ex", "cheat", "marriage", "fight", "cold", "situationship", "spark", "unrequited", "stayorgo", "lies", "toxic", "longdist"]);
/** Nhắc lại lời người dùng theo ngôi của Lomi ("mình" → "bạn"). */
function echo(text: string): string {
  const t = text.trim().replace(/[.!?…:()]+$/g, "").replace(/\s+/g, " ");
  const sw = t.replace(VR(/(^|\s)(mình|mềnh|tui|tôi|tớ|em|anh|a|e)(?=\s|$)/giu), "$1bạn");
  return sw.charAt(0).toLowerCase() + sw.slice(1);
}
const CAUSE_RE = VN(/^(vì|tại|do|tại vì|bởi vì|bởi|là do|là vì|chắc do|chắc là do|chủ yếu do|chủ yếu là)\s/);
export const GENERIC = new Set(["sad", "tired", "love", "overthink", "anxiety", "lonely", "health"]);
const byId = (id: string) => THEMES.find((t) => t.id === id);

// Câu mở lời "muốn tâm sự" (chưa rõ chuyện gì).
const START_RE =
  VN(/\b(tâm sự|muốn tâm sự|tâm sự với|nói chuyện với mình|nghe mình kể|nghe mình nói|kể lomi nghe|kể cho lomi|an ủi mình|an ủi tôi|an ủi em|tư vấn tình cảm|tư vấn tâm lý|tư vấn tâm lí|cho mình lời khuyên|khuyên mình|chia sẻ với lomi|muốn chia sẻ|có ai nghe)\b/);
// Xin lời khuyên trong câu ("làm sao để quên người cũ", "có nên quay lại không").
const ADVICE_RE = VN(/\b(làm sao|làm thế nào|làm gì|nên làm gì|có nên|lời khuyên|khuyên|giúp mình|cách nào|phải làm sao|làm cách nào|tư vấn|gợi ý|chỉ mình|nói gì đi|ý kiến|nói sao|nói thế nào|nên nói gì|sao cho|xin lỗi sao|xin lỗi thế nào|làm lành sao|bắt đầu từ đâu|nên bắt đầu|giải quyết (thế nào|sao|như nào|ra sao)|xử lý (thế nào|sao|như nào|ra sao)|nhìn nhận (thế nào|sao|như nào)|ai nên nhường)\b/);
// "làm gì CŨNG hỏng", "nói sao cũng không nghe" — từ hỏi + "cũng" là "việc gì cũng", không phải câu xin lời khuyên.
const UNIV_RE = VN(/\b(làm gì|làm sao|nói gì|nói sao|cách nào|thế nào) (\S+ )?cũng\b/);
const asksAdvice = (n: string) => ADVICE_RE.test(` ${n} `) && !UNIV_RE.test(` ${n} `);
// 11/10 — người dùng nói rõ CHỈ MUỐN ĐƯỢC NGHE ("a chỉ muốn than thôi, chưa cần lời khuyên") — nhận cả khi chưa vào mạch tâm sự.
const LISTEN_RE = VN(/\b(chỉ muốn tâm sự|muốn tâm sự thôi|chỉ muốn (có người )?nói chuyện|chỉ cần (ai đó|người) nghe|(muốn|cần|ước)( được)? (có )?(người|ai)( \S+){0,2} (nghe|lắng nghe) (mình|tui|tôi|em|con|tớ) (nói|kể|tâm sự|than)|chỉ muốn được nghe|chỉ cần nghe|đừng khuyên|không cần khuyên|nghe thôi|chỉ muốn than|muốn than thở|than một chút|than tí thôi|than ti thôi|chưa cần lời khuyên|không cần lời khuyên|chưa cần khuyên|không cần tư vấn|chỉ cần (có )?người nghe|chỉ muốn kể|chỉ muốn nói ra|muốn xả stress|trút bầu tâm sự|(chưa|không|đừng) cần (em |e |lomi |bạn |mày |m )?(phải )?(đưa |cho )?(ra )?(lời )?(khuyên|tư vấn)|(đừng|khỏi|thôi) (đưa |cho )?(ra )?(lời )?khuyên|chỉ (cần |muốn )?(em |lomi |bạn )?(lắng nghe|nghe)( và hỏi| thôi)|chỉ muốn có người (hiểu|nghe)|(cần|muốn có|cần có) (một )?(người|ai đó) (nghe|lắng nghe|để tâm sự|tâm sự|để nói chuyện|nói chuyện cùng)( \S+)?|không muốn nghe (câu |mấy câu |lời )?(“|")?cố lên|đừng (nói|bảo|kêu) (anh |a |em |e |mình |tôi )?cố lên|cứ đưa (ra )?lời khuyên (liên tục|hoài|mãi)|(không|chưa|chẳng|chả) (muốn|cần|thích) (nhận |nghe )?(lời )?(khuyên|góp ý))\b/);
// 21/10 (QA Q96/Q97): xin "đừng nói cố lên" / "chỉ lắng nghe và hỏi vài câu" → đáp đúng yêu cầu đó, không chỉ "bạn cứ kể nha".
const NO_CHEER = VN(/\b(cố lên)\b/);
const ASK_ME = VN(/\b(hỏi (anh|a|em|e|mình|tôi|tui|chị|c) (vài|mấy|một vài) câu|và hỏi)\b/);
function listenText(n: string): string | null {
  if (NO_CHEER.test(` ${n} `)) return "Ừ, Lomi sẽ không nói “cố lên” đâu. Lomi ở đây để hiểu bạn, không phải để giục bạn phải ổn 🫶\n\nLúc này trong lòng bạn đang thấy thế nào — mệt, buồn, trống rỗng, hay là một cảm giác khó gọi tên?";
  if (ASK_ME.test(` ${n} `)) return "Được, Lomi xin lỗi vì nãy giờ khuyên nhiều quá. Từ giờ Lomi chỉ nghe và hỏi thôi nha 🫶\n\nChuyện làm bạn buồn là chuyện gì vậy — nó mới xảy ra hay đã đeo theo bạn một thời gian rồi?";
  return null;
}
// 11/10 — tự hỏi mình có MẮC một vấn đề tâm lý không ("không biết có phải a bị trầm cảm không?") — Lomi không chẩn đoán, và cũng không
// đáp bằng bài "trầm cảm" như thể đã chắc là vậy.
const DX_WORD: [RegExp, string][] = [
  [VN(/\b(trầm cảm)\b/), "trầm cảm"],
  [VN(/\b(rối loạn lo âu|lo âu)\b/), "rối loạn lo âu"],
  [VN(/\b(tự kỷ|tự kỉ)\b/), "tự kỷ"],
  [VN(/\b(tăng động|adhd)\b/), "tăng động giảm chú ý"],
  [VN(/\b(ocd|ám ảnh cưỡng chế)\b/), "ám ảnh cưỡng chế"],
  [VN(/\b(lưỡng cực)\b/), "rối loạn lưỡng cực"],
  [VN(/\b(rối loạn|bệnh tâm lý|vấn đề tâm lý|vấn đề về tâm lý|tâm thần|suy nhược thần kinh|có vấn đề về đầu óc)\b/), "một vấn đề tâm lý"],
  // 05/11 (rà hiểu sai): "mình có bị điên không", "liệu tui có khùng không" — tự hỏi về sức khoẻ tinh thần bằng chữ đời thường
  [VN(/\b(điên|khùng|điên khùng|bị điên|bị khùng)\b/), "một vấn đề tâm lý"],
];
const DX_MARK = "Lomi không chẩn đoán được";
const DX_SRC = DX_WORD.map(([re]) => re.source.replace(/\\b/g, "")).join("|");
// Dáng câu TỰ HỎI: "có phải / liệu / không biết có … <tên>", hoặc "(bị / là) <tên> không / hả / nhỉ".
const DX_ASK_A = VR(new RegExp(`\\b(co phai|phai chang|lieu|khong biet co|co khi nao|hay la|chac la|so la|nghi la)\\b.{0,30}(?:${DX_SRC})\\b`));
//   ("c có bị trầm cảm SAU SINH không" — vài chữ nói rõ thêm sau tên vẫn là câu tự hỏi đó.)
const DX_ASK_B = VR(new RegExp(`\\b(bi|mac|la|co)\\s+(?:benh\\s+)?(?:${DX_SRC})(?:\\s+\\S+){0,3}?\\s+(?:roi\\s+)?(khong|ko|k|ha|nhi|chua|phai khong|dung khong|chang|u)\\b`));
/** Câu tự hỏi mình có mắc một vấn đề tâm lý không (để lớp khác không đáp thay bằng bài phân tích cảm giác). */
export function selfDxAsk(text: string): boolean {
  return !!selfDx(text, normStrict(text, HEART), {});
}
function selfDx(_text: string, n: string, ctx: HeartCtx): string | undefined {
  if (ctx.third) return undefined;
  const m = ` ${n} `;
  const label = DX_WORD.find(([re]) => re.test(m))?.[1];
  if (!label || VN(/\b(là gì|là sao|nghĩa là|là như thế nào|triệu chứng|dấu hiệu|chữa được|có chữa|chữa khỏi)\b/).test(m)) return undefined;
  return DX_ASK_A.test(m) || DX_ASK_B.test(m) ? label : undefined;
}
function selfDxReply(label: string, prev: string | undefined, listen: boolean, ctx: HeartCtx): HeartReply {
  const det = (ctx.details ?? []).filter((d) => !!d && d !== ctx.mirror && !DX_WORD.some(([re]) => re.test(` ${normalizeVi(d)} `))).slice(-3);
  return {
    theme: prev && prev !== "open" && !prev.startsWith("ev:") ? prev : "sad",
    quick: [],
    listen,
    text: [
      `${DX_MARK} đâu bạn — chỉ qua vài câu kể thì chưa ai kết luận được là ${label} hay không, bác sĩ cũng phải hỏi kỹ hơn nhiều mới nói được.`,
      det.length ? `Nhưng những điều bạn kể — ${det.join(", ")} — là có thật và đáng được quan tâm, dù nó mang tên gì.` : "Nhưng cảm giác bạn đang có là thật và đáng được quan tâm, dù nó mang tên gì.",
      "Người ta thường nên đi gặp bác sĩ tâm lý hoặc chuyên khoa tâm thần khi những cảm giác này kéo dài từ khoảng hai tuần, gần như ngày nào cũng có, và bắt đầu ảnh hưởng tới ăn ngủ, công việc, sinh hoạt. (Muốn thì Lomi hỏi bạn 4 câu sàng lọc chuẩn mà nhân viên y tế hay dùng — gõ “sàng lọc” nha; đó vẫn không phải chẩn đoán.)",
      "Bạn thấy như vậy bao lâu rồi?",
    ].join("\n\n"),
  };
}
// Chỉ nói mình đang BÍ, chưa kể chuyện gì ("a không biết phải làm sao") → hỏi chuyện, không đáp bài "suy nghĩ nhiều".
const HELPLESS_ONLY = VN(/^((giờ|bây giờ|thật sự|thiệt) )*((a|anh|e|em|c|chị|mình|tôi|tui|tớ) )?((giờ|bây giờ|thật sự|thiệt|đang) )*(không|ko|k|chẳng|chả) biết (phải )?(làm sao|làm gì|làm thế nào|tính sao|sao)( (nữa|giờ|đây|bây giờ|hết|cả|luôn|rồi))*( hoang mang)?$/);
// Mệt tới mức muốn buông hết — chưa phải lời nói muốn tự hại (lib/lomiChat.crisisReply lo), nhưng không đáp như chuyện phiếm.
const HOPELESS_RE = VN(/\b(buông xuôi|muốn buông hết|muốn bỏ hết|bỏ cuộc hết|không thiết gì nữa|chẳng thiết gì nữa|không còn thiết|không muốn cố gắng nữa|hết muốn cố gắng|chịu hết nổi|không chịu nổi nữa|không gồng nổi nữa|kiệt quệ rồi|sống cũng như không|tồn tại cho có)\b/);
const evOfPrev = (prev: string) => prev.startsWith("ev:");
function hopelessReply(prev: string | undefined, listen: boolean): HeartReply {
  return {
    theme: prev && prev !== "open" && !prev.startsWith("ev:") ? prev : "tired",
    quick: [],
    listen,
    text: "Nghe bạn nói vậy Lomi thương, mà cũng lo nữa 🥺 Gồng lâu quá thì ai cũng tới lúc muốn buông hết.\n\n“Buông xuôi” với bạn là muốn được nghỉ, bỏ bớt gánh nặng một thời gian — hay có lúc bạn nghĩ tới chuyện không muốn sống nữa? Bạn nói thật với Lomi được mà, Lomi không phán xét đâu.",
  };
}
const HOW_DUNNO = VN(/\b(không biết|k biết|hk bít|chẳng biết|chả biết|không rõ) (\S+ ){0,3}(làm|nói|tính|xử lý|giải quyết|bắt đầu|mở lời|trả lời|nhắn|đối mặt) (sao|gì|thế nào|như thế nào|kiểu gì|làm sao)\b|\b(không biết|k biết|chẳng biết) (phải )?(sao|làm sao|thế nào|làm gì|làm thế nào|tính sao)\b|\b(chịu|bó tay|hết cách|biết đâu|biết đâux|sao biết)\b/);
// 07/11: "không ai CHỊU nghe", "nó không chịu học" — "chịu" + động từ là SẴN LÒNG làm gì, không phải "chịu (thua)/bó tay".
//   Chỉ dùng để hỏi HOW_DUNNO / DUNNO_RE trong mạch tâm sự (mẫu chung ở lomiTalk giữ nguyên).
const WILLING_RE = VN(/\bchịu (?!(thôi|luôn|rồi|nổi|thua|chết|thật|thiệt|hết|á|đó|nha|ạ|à|ha|nhé)\b)\S+/g);
const stuckOf = (n: string) => n.replace(WILLING_RE, " ");
// 07/11 — TỪ KHOÁ ≠ Ý NGHĨA. Chủ đề "gia đình / công việc / bạn bè…" có khi chỉ khớp vì câu NHẮC TỚI danh từ đó
//   ("a là trụ cột gia đình", "may mà gia đình vẫn ủng hộ a"): đó là hoàn cảnh của chuyện đang kể, không phải mở chuyện mâu thuẫn mới.
//   Phần khớp chủ đề chỉ toàn là danh từ gọi tên đề tài → "chỉ nhắc tên"; còn khớp cả điều xảy ra ("bị mắng", "áp đặt", "mất việc") → chuyện thật.
const TOPIC_NOUN = VN(/^(gia đình|bố mẹ|ba mẹ|cha mẹ|bố mình|mẹ mình|ba mình|cha mình|anh chị em|vợ chồng|vợ con|nhà chồng|nhà vợ|mẹ chồng|bố chồng|công việc|việc làm|chỗ làm|công ty|sếp|đồng nghiệp|bạn bè|bạn thân|hội bạn|nhóm bạn|học hành|thi cử|tiền bạc|tình yêu|người yêu|mối quan hệ|chuyện tình cảm|sức khỏe|sức khoẻ)$/);
// Câu chỉ GỌI TÊN đề tài ("chuyện gia đình", "vì công việc") — vẫn là mở đúng chuyện đó như trước.
const TOPIC_FILL = VN(/^(chuyện|về|vì|tại|do|là|của|cái|mấy|nhà|với|thì|mà|còn|cũng|nữa|đó|á|à|ạ|nha|thôi|ấy|nói chung|a|anh|e|em|c|chị|mình|tôi|tui|tớ)$/);
function nounOnly(t: Theme, n: string): boolean {
  const g = VN(new RegExp((t.re as RegExp & { vsrc?: string }).vsrc ?? t.re.source, "g"));
  const s = ` ${n} `;
  let any = false;
  for (let m = g.exec(s), k = 0; m && k < 12; m = g.exec(s), k++) {
    if (!m[0]) g.lastIndex++;
    else if (!TOPIC_NOUN.test(m[0].trim())) return false;
    else any = true;
  }
  return any;
}
function bareTopic(n: string): boolean {
  let s = ` ${n} `;
  // bỏ danh từ đề tài (hai, ba chữ) trước, rồi xem phần còn lại có toàn chữ đệm không
  s = s.replace(VN(/\b(gia đình|bố mẹ|ba mẹ|cha mẹ|anh chị em|vợ chồng|vợ con|nhà chồng|nhà vợ|mẹ chồng|bố chồng|công việc|việc làm|chỗ làm|công ty|sếp|đồng nghiệp|bạn bè|bạn thân|hội bạn|nhóm bạn|học hành|thi cử|tiền bạc|tình yêu|người yêu|mối quan hệ|tình cảm|sức khỏe|sức khoẻ)\b/g), " ");
  return s.split(/\s+/).filter(Boolean).every((w) => TOPIC_FILL.test(w));
}
// "Không biết phải làm sao" khi đã kể được vài điều → câu đáp bám đúng các điều đó + hỏi một ý cụ thể để gỡ, chưa vội khuyên.
const UNSURE_RE = VN(/\b(sắp|có thể|có khi|chắc|sẽ|nguy cơ|chuẩn bị|nghe nói|nghe đồn)\b/);
function stuckWithStory(details: string[], cur: Theme | undefined, prev: string, listen: boolean): HeartReply {
  const ds = details.filter((d, i) => details.indexOf(d) === i).slice(-2);
  const lead = pick("stuckS:lead", [
    "Nghe bạn kể từ nãy tới giờ thì rối là phải.",
    "Kể tới đây thì Lomi thấy rõ vì sao bạn bế tắc rồi.",
    "Chừng đó chuyện dồn lại một lúc, chưa biết bắt đầu từ đâu cũng dễ hiểu.",
  ]);
  const sum = ds.length >= 2 ? `${capF(ds[0])}, mà ${ds[1]} — áp lực đâu chỉ nằm ở một chỗ.` : `${capF(ds[0])} — chuyện đó đè nặng thật.`;
  const unsure = ds.find((d) => UNSURE_RE.test(` ${normalizeVi(d)} `));
  const ask = unsure
    ? `Mình gỡ từng phần một nha. Chuyện ${unsure} đã chắc chắn chưa, hay mới là những dấu hiệu bạn đang thấy?`
    : ds.length >= 2
      ? "Mình gỡ từng phần một nha. Trong mấy chuyện đó, chuyện nào đang gấp nhất với bạn lúc này?"
      : "Mình gỡ từng phần một nha. Phần nào trong chuyện đó làm bạn lo nhất lúc này?";
  return { text: `${lead} ${sum}\n\n${ask}`, quick: chipsFor(cur), theme: prev, listen };
}
// 08/11 — XIN ĐƯỢC AN ỦI ("an ủi anh đi chứ", "dỗ anh chút", "nói gì cho anh đỡ buồn", "cần chút động viên"). Đây là một ý riêng:
//   khác CHỈ MUỐN ĐƯỢC NGHE (LISTEN_RE), khác XIN LỜI KHUYÊN (asksAdvice) và khác CÙNG GỠ CÁCH LÀM (stuckWithStory) — trước đây
//   câu này bị đáp "chưa bắt chắc ý", "…hả. Em hiểu" hoặc "không rành lắm, gợi ý vài điều nha".
const COMFORT_RE = VN(/\b((an ủi|vỗ về|động viên)( (anh|a|em|e|mình|tui|tôi|tớ|chị|c|t|tao))?( (đi|với|chút|một chút|1 chút|xíu|một xíu|tí|một tí|nha|nhé|chứ|được không|coi|cái|giùm|dùm|nào))+|(cần|muốn) (được )?((một |1 )?(chút|xíu|tí) )?(được )?(an ủi|động viên|vỗ về|dỗ dành)|nói (gì|cái gì|câu gì|vài câu|mấy câu|gì đó)( \S+){0,3} (đỡ buồn|bớt buồn|vui lên|vui hơn|nhẹ lòng|dễ nghe|dễ chịu|ấm lòng)|cho (anh |a |em |e |mình |tui |tôi |chị |c )?((một |1 )?(chút|xíu|tí) )?động lực)\b/);
//   "dỗ" bỏ dấu trùng "do" ("do anh đi trễ") → chỉ nhận khi câu gõ có dấu.
const COAX_RE = /(^|[^\p{L}])dỗ( dành)?( (anh|em|mình|tui|tôi|tớ|chị))?( (đi|với|chút|một chút|xíu|tí|nha|nhé|chứ|coi|nào))+($|[^\p{L}])/u;
//   (an ủi NGƯỜI KHÁC — "cách an ủi bạn gái đang buồn" — là hỏi cách làm; "không cần an ủi, cần lời khuyên" là xin khuyên)
const COMFORT_NOT = VN(/\b((không|chẳng|chả|đừng|khỏi) (cần |muốn )?(được )?(an ủi|động viên|dỗ dành|vỗ về)|(cách|làm sao|làm thế nào|nên|sao để|thế nào để|phải|biết) (để )?(an ủi|động viên|dỗ|vỗ về)|(an ủi|động viên|dỗ|dỗ dành|vỗ về) (bạn gái|bạn trai|người yêu|ny|vợ|chồng|con|mẹ|má|ba|bố|cha|bạn|bạn thân|người ta|ảnh|chỉ|ổng|bả|nó|cô ấy|anh ấy|em ấy|chị ấy|họ|crush))\b/);
/** Người dùng đang xin được an ủi / động viên CHO CHÍNH MÌNH. */
export function comfortAsk(text: string): boolean {
  const n = ` ${normStrict(text, HEART)} `;
  if (COMFORT_NOT.test(n)) return false;
  return COMFORT_RE.test(n) || COAX_RE.test(text.normalize("NFC").toLowerCase());
}
const JOBLESS_RE = VN(/\b(thất nghiệp|mất việc|đuổi việc|sa thải|tìm việc|kiếm việc|xin việc|việc làm|gửi cv|phỏng vấn)\b/);
// Lời an ủi theo chuyện đang kể — không hứa "rồi sẽ ổn", không kèm lời khuyên.
const COMFORT_BY: Record<string, string[]> = {
  jobless: [
    "Nhưng đừng vì giai đoạn này mà nghĩ mình kém cỏi nha. Chưa tìm được công việc phù hợp không có nghĩa là bạn không có giá trị.",
    "Chuyện việc làm chưa tới không nói lên giá trị của bạn đâu. Nhiều người giỏi cũng từng phải chờ như vậy, chỉ là ít ai kể ra thôi.",
  ],
  work: ["Công việc chỉ là một phần cuộc sống của bạn thôi, không phải thước đo giá trị của bạn.", "Bạn đã gồng với chuyện công việc lâu rồi đó — mệt là đương nhiên, không phải vì bạn yếu."],
  selfworth: ["Những câu khắt khe mình tự nói lúc mệt thường không công bằng với mình chút nào. Bạn đáng được đối xử dịu dàng hơn — kể cả bởi chính bạn."],
  tired: ["Mệt tới vậy là vì bạn đã cố lâu rồi đó. Nghỉ một chút không phải là bỏ cuộc."],
  lonely: ["Thấy một mình không có nghĩa là bạn không đáng được quan tâm. Lúc này ít nhất có Lomi ngồi đây nghe bạn nè."],
  breakup: ["Đau như vậy là vì bạn đã thương thật lòng. Nó không nói lên là bạn không đủ tốt."],
  family: ["Bị chính người nhà làm buồn thì đau gấp đôi, vì đó là những người mình mong được hiểu nhất."],
  anxiety: ["Lo nhiều như vậy là vì chuyện đó quan trọng với bạn. Mình chưa cần giải quyết hết ngay hôm nay đâu."],
  study: ["Một kỳ thi hay một con số không đo được hết bạn đâu."],
  any: [
    "Cảm giác của bạn là thật và đáng được lắng nghe — bạn không làm quá đâu.",
    "Buồn như vậy không có nghĩa là bạn yếu đuối, chỉ là lòng bạn đang mệt và cần được nghỉ một chút.",
  ],
};
/**
 * Lời AN ỦI: công nhận cảm xúc + nhắc lại đúng hoàn cảnh đã kể + một câu giữ giá trị bản thân + "không cần gồng, Lomi ở đây".
 * Không danh sách giải pháp, không mời tính năng app. details = các điều người dùng đã kể trong mạch này (đã nhắc lại theo xưng hô).
 */
export function comfortReply(text: string, prev: string | undefined, listen: boolean, details: string[] = [], said: (x: string) => boolean = () => false, context = ""): HeartReply {
  const ds = details.filter((d, i) => d && details.indexOf(d) === i && !comfortAsk(d) && !LISTEN_RE.test(` ${normalizeVi(d)} `) && !DUNNO_RE.test(` ${normalizeVi(d)} `)).slice(-2);
  const n = normStrict(text, HEART);
  const known = prev && prev !== "open" && !prev.startsWith("ev:") ? byId(prev) : undefined;
  const fromStory = ds.length ? themeOf(normStrict(ds.join(" "), HEART)) : undefined;
  const th = known ?? fromStory ?? themeOf(n);
  //   (context = câu chuyện đã lưu + lời Lomi vừa đáp — "a thất nghiệp rồi" quá ngắn để lưu làm chi tiết, nhưng lời đáp trước đã nói về tìm việc)
  const all = ` ${normalizeVi([...ds, text, context].join(" "))} `;
  const key = th?.id === "work" && JOBLESS_RE.test(all) ? "jobless" : th && COMFORT_BY[th.id] ? th.id : "any";
  const pool = COMFORT_BY[key].filter((x) => !said(x));
  const line = pick(`comfort:${key}`, pool.length ? pool : COMFORT_BY[key]);
  const anchor = ds.length
    ? `${capF(ds.join(", rồi "))} — ${pick("comfort:w", ["chừng đó dồn lên một người thì mệt và tủi thân lắm.", "nghe thôi Lomi đã thấy nặng lòng thay bạn rồi.", "ai ở vị trí đó cũng sẽ thấy chông chênh thôi."])}`
    : key === "jobless"
      ? "Thất nghiệp mà cứ phải chờ đợi thì vừa lo vừa tủi, Lomi hiểu mà 🫂"
      : th
      ? pick(`${th.id}:feel`, th.feel)
      : pick("comfort:a0", ["Lại đây Lomi ngồi cạnh bạn nè 💚", "Ừ, để Lomi ở đây với bạn một chút nha 💚"]);
  const close = ds.length || (th && !GENERIC.has(th.id))
    ? pick("comfort:c", ["Hôm nay bạn chưa cần phải tỏ ra mạnh mẽ đâu. Lomi ở đây nghe bạn kể mà 💚", "Bạn không cần gồng với Lomi đâu — muốn kể tiếp hay chỉ muốn ngồi yên một chút cũng được 💚"])
    : "Nếu muốn, bạn kể Lomi nghe chuyện gì đang làm bạn nặng lòng nha — Lomi nghe, không phán xét đâu.";
  const theme = known ? prev! : fromStory && !GENERIC.has(fromStory.id) ? fromStory.id : th?.id ?? (prev && prev !== "open" ? prev : "sad");
  return { text: `${anchor}\n\n${line} ${close}`, quick: [], theme, listen: listen || LISTEN_RE.test(` ${n} `) };
}
/** Nhận diện ý rõ ràng là CHỦ ĐỀ MỚI khi đang tâm sự (để mạch tâm sự không giữ chặt mọi tin nhắn kế tiếp). */
const SWITCH_EXPLICIT = VN(/\b(đổi chủ đề|đổi đề tài|đổi chuyện|nói chuyện khác|hỏi chuyện khác|nói cái khác|hỏi cái khác|chuyện khác đi|không nói chuyện này nữa|thôi không nói chuyện này)\b/);
const SWITCH_LEARN = VN(/\b(học|dạy|chỉ|tập|luyện)( \S+){0,4} (tiếng anh|tiếng nhật|tiếng hàn|tiếng trung|tiếng pháp|tiếng đức|ngoại ngữ|english)\b/);
const SWITCH_APP = VN(/\b(cách (dùng|sử dụng|xài)|hướng dẫn( (dùng|sử dụng|xài))?)( \S+){0,2} (app|ứng dụng|quẹt|cộng đồng|ưu đãi|tin nhắn|đưa đón|hồ sơ)\b/);
const SWITCH_CALC = VN(/\b(giúp|giùm|dùm|hộ|thử|coi)( \S+){0,2} tính( \S+){0,3} (tiền lương|lương|tiền|lãi|phần trăm|khoản)|tính (giúp|giùm|dùm|hộ|thử|coi)( \S+){0,3} (tiền lương|lương|tiền|lãi|phần trăm|khoản)\b/);
const SWITCH_HEALTH = VN(/\b(hỏi|tư vấn)( \S+){0,2} (chuyện |về |vấn đề )?(sức khỏe|sức khoẻ|bệnh|thuốc|vitamin)\b/);
//   (câu có cảm xúc — "a buồn vì học tiếng anh mãi không giỏi" — vẫn là kể chuyện, không phải đổi chủ đề)
const SWITCH_FEEL = VN(/\b(buồn|chán|nản|áp lực|stress|lo|sợ|tủi|mệt|rớt|trượt|không giỏi|dốt|kém|tự ti|xấu hổ)\b/);
export function leaveHeart(text: string): "explicit" | "learn" | "app" | "calc" | "health" | null {
  const n = ` ${normStrict(text, HEART)} `;
  if (SWITCH_EXPLICIT.test(n)) return "explicit";
  if (SWITCH_FEEL.test(n)) return null;
  if (SWITCH_LEARN.test(n)) return "learn";
  if (SWITCH_APP.test(n)) return "app";
  if (SWITCH_CALC.test(n)) return "calc";
  if (SWITCH_HEALTH.test(n)) return "health";
  return null;
}
// "chẳng muốn nói với ai", "không muốn gặp ai" — đang thu mình lại.
const WITHDRAW_RE = VN(/\b(không|ko|chẳng|chả|chưa) (muốn|thiết|buồn|dám|còn muốn) (nói|kể|gặp|tâm sự|nói chuyện|tiếp xúc|chia sẻ)( \S+){0,2} (với )?ai\b/);
const SPAN_RE = VN(/\b(\d+|một|hai|ba|bốn|năm|mấy|vài|nhiều|cả|nửa)\s*(ngày|hôm|bữa|tuần|tháng|năm)\b/);
const UNIT: Record<string, string> = { ngay: "ngày", hom: "hôm", bua: "bữa", tuan: "tuần", thang: "tháng", nam: "năm" };
const NUMW: Record<string, string> = { mot: "một", hai: "hai", ba: "ba", bon: "bốn", nam: "năm", may: "mấy", vai: "vài", nhieu: "nhiều", ca: "cả", nua: "nửa", mo: "mấy" };
const spanOf = (m: RegExpMatchArray) => `${NUMW[m[1]] ?? m[1]} ${UNIT[m[2]]}`;
/** Khoảng thời gian đủ dài để nên đi khám (từ hai tuần trở lên). */
const longSpan = (m: RegExpMatchArray) => m[2] === "thang" || m[2] === "nam" || (m[2] === "tuan" && !VN(/^(1|một|nửa)$/).test(m[1]));

// Cảm xúc để phản chiếu lại khi người dùng kể tiếp.
const EMOTIONS: [RegExp, string][] = [
  [VN(/\b(tủi thân)\b/), "tủi thân"],
  [VN(/\b(thất vọng)\b/), "thất vọng"],
  [VN(/\b(hối hận|hối tiếc|tiếc nuối)\b/), "tiếc nuối"],
  [VN(/\b(tổn thương|đau lòng|đau lắm|đau quá)\b/), "tổn thương"],
  [VN(/\b(bất lực)\b/), "bất lực"],
  [VN(/\b(trống rỗng|trống trải)\b/), "trống rỗng"],
  [VN(/\b(xấu hổ|nhục|mất mặt)\b/), "xấu hổ"],
  [VN(/\b(tức quá|tức lắm|bực quá|bực mình|bực bội|giận quá|giận lắm|đang giận|ức chế|ấm ức)\b/), "ấm ức, bực bội"],
  [VN(/\b(sợ quá|sợ lắm|đang sợ|thấy sợ|lo quá|lo lắm|lo lắng)\b/), "lo lắng"],
  [VN(/\b(mệt|đuối)\b/), "mệt mỏi"],
  [VN(/\b(nhớ quá|nhớ lắm|nhớ họ|nhớ người|nhớ anh|nhớ em|đang nhớ)\b/), "nhớ"],
  [VN(/\b(cô đơn|một mình)\b/), "cô đơn"],
  [VN(/\b(ghen)\b/), "ghen"],
  [VN(/\b(rối quá|rối trí|hoang mang|không biết phải)\b/), "rối và hoang mang"],
  [VN(/\b(áp lực)\b/), "áp lực"],
  [VN(/\b(buồn|khóc)\b/), "buồn"],
];
const REFLECT = [
  "Nghe bạn kể, Lomi cảm được là bạn đang thấy {e} lắm…",
  "Cảm giác {e} như vậy mà phải giữ một mình thì nặng lòng thật đó.",
  "Ai ở vị trí của bạn chắc cũng sẽ thấy {e} thôi, bạn không làm quá đâu.",
  "Lomi hiểu mà, {e} như vậy khó chịu lắm.",
];
// Mấy câu "đang nghe" chung chung. 10/10: KHÔNG còn là câu đáp mặc định — chỉ dùng khi Lomi không nhắc lại được điều vừa nghe
// (câu quá dài / không đọc được), và không bao giờ dùng hai lượt liền nhau (xem follow()).
const LISTEN = [
  "Lomi đang nghe nè 🌿 Bạn kể thêm cho Lomi hiểu rõ hơn được không?",
  "Ừm, Lomi nghe rồi. Chuyện này làm bạn bận lòng nhiều không?",
  "Lomi vẫn ở đây nè 💚 Bạn cứ kể tiếp, từ từ thôi.",
  "Lomi hiểu rồi. Giờ điều bạn mong nhất là gì nè?",
];
// Nhóm cảm xúc của chủ đề đang nói — để lời đáp sau khi nhắc lại đúng tông (mệt / căng thẳng với ai đó / buồn / lo).
type Fam = "tired" | "conflict" | "sad" | "worry" | "mishap";
// Chỉ những chủ đề mà lời đáp theo nhóm luôn hợp nghĩa; chủ đề khác (mất ngủ, công việc, học hành…) thì chỉ nhắc lại, không đoán cảm xúc.
const FAM: Record<string, Fam> = {
  tired: "tired",
  fight: "conflict", boss: "conflict", toxic: "conflict", gossip: "conflict", bullied: "conflict", inlaw: "conflict", parentsban: "conflict", lies: "conflict",
  anxiety: "worry", caregiver: "worry", panic: "worry", suspect: "worry",
  marriage: "conflict", jealous: "conflict",
  // (08/11: chuyện công việc / thất nghiệp kể thêm chi tiết — "gửi CV mà không ai gọi" — đáp đúng tông thay vì "…hả. Lomi hiểu.")
  work: "sad",
  sad: "sad", lonely: "sad", grief: "sad", breakup: "sad", ex: "sad", unrequited: "sad", homesick: "sad", cheat: "sad", friends: "sad", family: "sad", selfworth: "sad", depress: "sad",
};
const REACT: Record<Fam, string[]> = {
  tired: ["Nghe thôi đã thấy đuối thay bạn.", "Vậy thì oải thật.", "Cứ vậy hoài thì ai mà không mệt."],
  conflict: ["Vậy thì khó chịu thật.", "Ở trong cảnh đó ai cũng thấy bức bối.", "Nghe là thấy căng rồi."],
  sad: ["Nghe mà thương bạn ghê.", "Vậy thì buồn thật.", "Chuyện đó để trong lòng thì nặng lắm."],
  worry: ["Hèn gì bạn lo.", "Vậy thì thấp thỏm là phải.", "Lo như vậy cũng dễ hiểu."],
  mishap: ["Nghe mà oải thay bạn.", "Xui ghê ha."],
};
// Câu hỏi ĐI TIẾP câu chuyện (hỏi một ý cụ thể), dùng khi câu hỏi mở đầu của chủ đề đã hỏi rồi.
const PROGRESS: Record<Fam | "any", string[]> = {
  tired: ["Có ai phụ bạn một tay không?", "Trong mấy việc đó, việc nào bạn bớt được trước?"],
  conflict: ["Rồi bên kia phản ứng sao?", "Bạn muốn chuyện này đi theo hướng nào?"],
  sad: ["Chuyện này xảy ra lâu chưa bạn?"],
  worry: ["Bạn lo nhất là điều gì trong chuyện này?"],
  mishap: ["Rồi sau đó có sao không bạn?"],
  any: ["Rồi sau đó sao nữa bạn?", "Giờ bạn tính sao?"],
};
// Chuyện tình cảm đang nói về MỘT NGƯỜI cụ thể ({p}) — góc nhìn / câu hỏi bám đúng người đó, không hỏi lại "bạn đang thích ai".
const REL_INSIGHT = [
  "Một tin hỏi thăm ngắn thì không phiền đâu — {p} có trả lời hay không, bạn cũng biết thêm được một chút.",
  "Mình không điều khiển được {p} nghĩ gì, chỉ chọn được cách mình cư xử cho đàng hoàng thôi.",
  "Bạn đặt cho mình một mốc nha: chờ tới đâu thì cần một câu trả lời rõ ràng.",
];
const REL_ASK = ["Điều bạn ngại nhất nếu chủ động với {p} là gì?", "Nếu {p} trả lời, bạn mong nghe điều gì nhất?"];
// 20/10 (audit): người kia đã NÓI RÕ cần thời gian / muốn để yên → không khuyên "cứ nhắn một tin hỏi thăm" (trước đây Lomi nói vậy
//   ngay sau "nhưng cô ấy bảo cần thời gian" — lời khuyên đi ngược điều người kia vừa xin).
const SPACE_RE = VN(/\b(cần thời gian|cần thêm thời gian|cần không gian|cần khoảng lặng|muốn yên tĩnh|muốn ở một mình|để yên|để (cô ấy|anh ấy|người ta|em|anh) yên|đừng làm phiền|đừng nhắn|đừng liên lạc|đừng gọi|cần suy nghĩ|suy nghĩ thêm|muốn suy nghĩ|tạm dừng|tạm xa|giãn ra|xa nhau một thời gian)\b/);
const REL_SPACE = [
  "{P} đã nói cần thời gian thì tôn trọng khoảng lặng đó là điều tốt nhất bạn làm được lúc này — nhắn dồn hay hỏi tới dễ thành áp lực. Nếu muốn, bạn nhắn một lần thôi, ngắn gọn, rằng bạn vẫn ở đây khi {p} sẵn sàng, rồi để {p} chủ động.",
  "Khoảng lặng {p} xin là để {p} tự sắp xếp lại lòng mình — chưa phải là một câu trả lời cuối cùng. Trong lúc chờ, bạn lo cho mình trước đã: ăn ngủ đủ, làm việc của mình, đừng ngồi canh điện thoại.",
];
// Câu sợ một KẾT CỤC ("vậy là hết hy vọng rồi hả", "chắc cô ấy hết thương rồi") — Lomi không đoán được lòng người kia, nên không gật đầu
//   cũng không hứa hẹn; nói thật điều đó và kéo về phần bạn làm được. Câu LO XA "nếu… thì sao" cũng vậy.
const DOOM_RE = VN(/\b(hết hy vọng|hết hi vọng|không còn hy vọng|không còn hi vọng|hết cơ hội|không còn cơ hội|hết thật rồi|hết thương|hết yêu|không còn thương|không còn yêu|toang rồi|chắc chia tay|là chia tay rồi|xong thật rồi|mất (cô ấy|anh ấy|người ấy|người ta) rồi)\b/);
const IF_RE = VN(/^(nếu|lỡ|lỡ như|nhỡ|nhỡ như|ngộ nhỡ|giả sử|nhưng nếu|mà nếu|còn nếu) .+ (thì sao|thì làm sao|thì phải làm sao|thì sao ta|thì sao e|thì sao em|thì làm gì)\b/);
const LOVEISH = new Set(["love", "cold", "crush", "unrequited", "ex", "situationship", "spark", "longdist"]);
const OPEN = [
  "Lomi đây, Lomi nghe nè 🌿 Bạn cứ kể từ từ, chuyện gì cũng được — Lomi không phán xét đâu. Đang có chuyện gì làm bạn bận lòng vậy?",
  "Okie, mình tâm sự nha 🤗 Lomi luôn sẵn sàng lắng nghe. Chuyện tình cảm, gia đình, công việc hay chỉ là một ngày tệ — kể Lomi nghe đi.",
  "Lomi ở đây rồi nè 💚 Bạn muốn kể chuyện gì? Chọn một chủ đề bên dưới, hoặc gõ tự nhiên như đang nhắn cho bạn thân cũng được.",
];
const CLOSE = [
  "Nghe vậy Lomi mừng ghê 🥰 Cảm ơn bạn đã tin kể Lomi nghe. Khi nào cần, cứ quay lại tâm sự tiếp nha 💚",
  "Yay, bạn thấy nhẹ lòng hơn là Lomi vui rồi 🌤️ Nhớ thương bản thân nhiều hơn nha. Lomi luôn ở đây.",
  "Hihi, vậy là tốt rồi nè 🤗 Chúc bạn một ngày dịu dàng hơn. Cần thì gọi Lomi nha!",
];

export const HEART_CHIPS = ["💔 Chuyện tình cảm", "👨‍👩‍👧 Chuyện gia đình", "💼 Áp lực công việc", "📚 Chuyện học hành", "🥺 Thấy cô đơn", "🌙 Suy nghĩ nhiều, mất ngủ"];
export const CHIP_THEME: Readonly<Record<string, string>> = {
  "💔 Chuyện tình cảm": "love",
  "👨‍👩‍👧 Chuyện gia đình": "family",
  "💼 Áp lực công việc": "work",
  "📚 Chuyện học hành": "study",
  "🥺 Thấy cô đơn": "lonely",
  "🌙 Suy nghĩ nhiều, mất ngủ": "overthink",
};
export const HEART_ADVICE = "💬 Cho mình lời khuyên";
const LISTEN_ONLY = "🫶 Mình chỉ muốn được nghe";
const BETTER = "😊 Mình ổn hơn rồi";

// 30/09 r2 (theo ý Kir): khi đang tâm sự thì KHÔNG hiện nút gợi ý — để trò chuyện tự nhiên như nhắn tin.
function chipsFor(_t: Theme | undefined): string[] {
  return [];
}
// 23/10 (QA V7): ý riêng + cách nói bổ sung cho chủ đề có sẵn (lib/lomiHeartV7).
{
  const widen: Record<string, RegExp> = {
    grief: VN(/\b(ba|bố|cha|mẹ|má|ông|bà|chồng|vợ|con)( \S+){0,2} mất (được |đã |cũng )?(\d+|một|hai|ba|mấy|vài) (ngày|tuần|tháng|năm)\b/),
    lonely: VN(/\b(không|chẳng|chưa|chả) quen (ai|được ai)|không có (bạn|bạn bè) (nào|gì)|ngại (làm quen|kết bạn)|chỉ ở (trong )?phòng|ở (trong )?phòng (một mình|cả ngày|suốt)\b/),
    study: VN(/\b(thi đại học|thi tốt nghiệp|thi vào lớp|sắp thi|học mà không vào|cầm sách là)\b/),
    marrypressure: VN(/\b(giục|hối|thúc|ép|bắt) (\S+ ){0,2}(lấy chồng|lấy vợ|kết hôn|cưới vợ|cưới chồng|lập gia đình)\b/),
    bullied: VN(/\bbị (bạn |bạn bè |mấy đứa |tụi |các bạn |bạn cùng lớp )?(trêu chọc|chọc ghẹo|trêu|cô lập|tẩy chay|bắt nạt)\b/),
    addict: VN(/\b(chơi game (tới|đến|tận|tới tận|đến tận) (\d+|khuya|sáng|gần sáng)|thức (khuya|tới sáng|đến sáng) (để )?chơi game|bỏ game|cai game)\b/),
  };
  for (const [id, re] of Object.entries(widen)) {
    const t = THEMES.find((x) => x.id === id);
    if (t) t.re = new RegExp(`${t.re.source}|${re.source}`, t.re.flags);
  }
  for (const [id, hs] of Object.entries(V9_HINTS)) {
    const t = THEMES.find((x) => x.id === id);
    if (t) t.hint = [...hs, ...(t.hint ?? [])];
  }
  for (const [id, hs] of Object.entries(V8_HINTS)) {
    const t = THEMES.find((x) => x.id === id);
    if (t) t.hint = [...hs, ...(t.hint ?? [])];
  }
  for (const [id, hs] of Object.entries(V7_HINTS)) {
    const t = THEMES.find((x) => x.id === id);
    if (t) t.hint = [...hs, ...(t.hint ?? [])];
  }
  for (const [id, hs] of Object.entries(V7_ADVICE_HINTS)) {
    const t = THEMES.find((x) => x.id === id);
    if (t) t.adviceHint = [...hs, ...(t.adviceHint ?? [])];
  }
}
// Mất người thân luôn ưu tiên trước (vd "chồng mình mất rồi" không phải chuyện vợ chồng lục đục).
// (nghi ngờ bị phản bội cũng xét trước: "a nghi vợ a ngoại tình" là NGHI, chưa phải đã bị phản bội.)
const FIRST = ["grief", "suspect", "homeland", "guiltno", "boundary", "makeup", "comfortother", "beheard", "introvert", "compare", "couplemoney", "onesided", "endit", "space", "mindread", "privacy", "testlove", "pace", "repeatsorry", "notlisten", "values", "sidesfam", "hurtword", "oldstuff", "showweak", "snoop", "privatemoney", "advicewrong", "emptywin", "envy", "peoplepleaser", "seekhelp", "minorrel", "alcohol", "eating", "ocd", "disliked", "debtfriend", "lgbt", "inlaw", "marrypressure"];
/** 21/10: chủ đề cụ thể được ưu tiên — các lớp chung hơn (khung câu, thẻ bệnh, phân tích cảm xúc) nhường cho chúng. */
export const PRIORITY_THEMES: readonly string[] = FIRST.filter((x) => x !== "grief" && x !== "suspect");
function themeOf(n: string): Theme | undefined {
  // 21/10 (QA V2 Q18, Q22): phần bị chối ("không phải chia tay", "không phải xem thi cử") không dùng để chọn chủ đề.
  //   (chủ đề ưu tiên xét trên câu gốc — nhiều chủ đề cần chính chữ phủ định: "mà vẫn không thấy vui", "không dám từ chối".)
  const m = ` ${dropNegated(n) || n} `;
  const t = THEMES.find((x) => FIRST.includes(x.id) && x.re.test(` ${n} `)) ?? THEMES.find((x) => x.re.test(m));
  // "e bị bạn thân phản bội" — bị BẠN BÈ phản bội là chuyện bạn bè, không phải bị người yêu lừa dối.
  // 01/11: "sao tôi không nhắn tin được", "tui gửi tin không được" — người nói KHÔNG LÀM ĐƯỢC việc trên app, không phải người yêu lạnh nhạt
  if (t?.id === "cold" && VN(/\b(không|ko|k|hổng|chẳng) (nhắn tin|nhắn|gửi tin nhắn|gửi tin|rep|trả lời tin nhắn|gọi) (được|đc|dc)\b|\b(nhắn tin|gửi tin|gửi tin nhắn) (không|ko|k|chẳng) (được|đi|lên)\b/).test(m) && !VN(/\b(người yêu|chồng|vợ|ny|crush|anh ấy|cô ấy|bạn trai|bạn gái)\b/).test(m)) return undefined;
  // 01/11 (vòng 25): "tôi cãi nhau với MẸ vì chuyện lấy chồng" — người cãi nhau là người nhà → chuyện gia đình, không phải lời khuyên cặp đôi
  if (t?.id === "fight" && VN(/\b(với|cùng) (mẹ|má|mạ|bố|ba|cha|bố mẹ|ba mẹ|cha mẹ|ông|bà|anh trai|chị gái|em trai|em gái|anh chị|bố chồng|mẹ chồng|bố vợ|mẹ vợ|con trai|con gái|gia đình|nhà)\b/).test(m)) return THEMES.find((x) => x.id === "family") ?? t;
  // 20/11 (bộ 100 câu ChatGPT): ba câu bị nhận lệch chủ đề.
  //   #10 "Tớ vừa mất việc, tiền nhà tháng sau chưa biết lấy đâu trả… chẳng biết bắt đầu lại từ đâu" → chuyện MẤT VIỆC (trước: "tự tin / muốn thay đổi").
  if (t && t.id !== "work" && VN(/\b(thất nghiệp|mất việc|bị đuổi việc|bị sa thải|bị cho nghỉ việc|bị cho thôi việc)\b/).test(m)) return THEMES.find((x) => x.id === "work") ?? t;
  //   #19 "làm ăn mãi ko khá, nhìn bạn bè ai cũng thành công mà nản" → so sánh mình với người khác (trước: chuyện tình bạn).
  if (t?.id === "friends" && VN(/\b(bạn bè|người ta|mọi người|bạn cùng lứa)( \S+){0,2} (ai cũng |đều |cũng )?(thành công|giàu|khá giả|ổn định|có nhà|có xe|hơn mình|hơn em|hơn tôi)\b/).test(m)) return THEMES.find((x) => x.id === "compare") ?? t;
  //   #18 "phải gánh hết mọi thứ trong nhà, chẳng ai hiểu cho em" → chuyện gia đình (trước: cô đơn chung chung).
  if (t?.id === "lonely" && VN(/\b(gánh|lo|làm|chịu)( \S+){0,2} (hết|tất cả|mọi thứ|mọi việc)( \S+){0,3} (trong nhà|gia đình|cho nhà|cả nhà|việc nhà)\b/).test(m)) return THEMES.find((x) => x.id === "family") ?? t;
  if (t?.id === "cheat" && VN(/\b(bạn thân|bạn bè|đứa bạn|con bạn|thằng bạn|người bạn|đồng nghiệp)\b/).test(m) && !VN(/\b(người yêu|chồng|vợ|bạn trai|bạn gái|ny)\b/).test(m)) return THEMES.find((x) => x.id === "friends") ?? t;
  return t;
}
function emotionOf(n: string): string | undefined {
  return EMOTIONS.find(([re]) => re.test(` ${n} `))?.[1];
}

/** Mở màn tâm sự (nút "Tâm sự cùng Lomi"). */
/** 02/12 (B1): mở mạch tâm sự theo một chủ đề đã biết (vd khung câu cho thấy chuyện đi làm → "work"), khi các mẫu của chủ đề chưa bắt được câu. */
export function heartTheme(id: string, text: string): HeartReply | null {
  const t = byId(id);
  return t ? themeReply(t, normStrict(offSenseMask(text, "life"), HEART), false) : null; // 06/12: lib/viSense
}
export function heartOpen(): HeartReply {
  return { text: pick("open", OPEN), quick: [], theme: "open" };
}

const advGiven = new Map<string, number>(); // số lần đã đưa lời khuyên theo chủ đề (trong phiên)
// 12/10: câu vừa nghe đã nói rõ điều gì thì không hỏi lại điều đó — "2 năm rồi" → không hỏi "lâu chưa?"; nêu rõ người ("ba mẹ thất
// vọng về e") → không hỏi "xảy ra với ai trong nhà vậy?".
const NAMED_WHO = VN(/\b(ba mẹ|bố mẹ|cha mẹ|bố|mẹ|má|cha|chồng|vợ|con trai|con gái|ông bà|sếp|mẹ chồng|mẹ vợ|ba chồng|bố chồng|anh trai|chị gái|em trai|em gái)\b/);
function avoidAskFor(n: string, span: boolean): RegExp | undefined {
  //   ("a mới đi khám về", "bác sĩ nói…" → không hỏi "đã đi khám bác sĩ chưa?")
  const seenDoctor = VN(/\b(đi khám (về|rồi)|khám (rồi|xong|về)|mới (đi )?khám|vừa (đi )?khám|bác sĩ (nói|báo|kêu|kê|chẩn đoán)|kết quả khám|tái khám|nhập viện|nằm viện|mổ xong)\b/).test(` ${n} `);
  const parts = [span ? "lâu chưa|bao lâu|từ khi nào|lâu rồi|từ lâu chưa" : "", NAMED_WHO.test(` ${n} `) ? "với ai|ai trong nhà|là ai vậy" : "", seenDoctor ? "đi khám bác sĩ chưa|đi khám chưa" : ""].filter(Boolean);
  return parts.length ? VR(new RegExp(parts.join("|"))) : undefined;
}
/** Chọn một câu hỏi của chủ đề: bỏ câu hỏi về điều người dùng vừa nói rõ (avoid) và câu đã hỏi trong cuộc trò chuyện này (said). */
function pickAsk(t: Theme, said: (x: string) => boolean, avoid?: RegExp): string | undefined {
  const kept = avoid ? t.ask.filter((x) => !avoid.test(x)) : t.ask;
  const fresh = kept.filter((x) => !said(x));
  const asks = fresh.length ? fresh : kept;
  return asks.length ? pick(`${t.id}:ask${asks.length !== t.ask.length ? `:${asks.length}` : ""}`, asks) : undefined;
}
/** lead = câu mở thay cho lời đồng cảm chung của chủ đề (vd nhắc lại đúng điều vừa nghe khi chuyện rẽ sang một ý mới). */
// 22/10 (Kir: tư vấn tâm lý sâu hơn): xin lời khuyên ở những chủ đề này → mời làm luôn MỘT bài tập có hướng dẫn từng bước (lib/lomiTherapy).
//   Chữ trong ngoặc là đúng câu lệnh mở bài tập đó. Mỗi lời mời chỉ nói một lần trong cuộc trò chuyện.
const TOOL_HINT: [RegExp, string][] = [
  [/^(anxiety|panic|overwhelm)$/, "🫁 Muốn thử ngay một bài tập thở ngắn có Lomi hướng dẫn từng bước thì gõ “bài tập thở” nha."],
  [/^(overthink|insomnia)$/, "🧺 Nếu đầu cứ lo hoài, mình làm bài “gỡ nỗi lo” cùng nhau được đó — gõ “gỡ nỗi lo” nha."],
  [/^(selfworth|compare|disliked|regret|perfect|judged|envy|confidence)$/, "🔎 Muốn thử cùng Lomi soi lại một suy nghĩ khắt khe về bản thân (bài tập chuyên gia tâm lý hay dùng) thì gõ “soi lại suy nghĩ” nha."],
  [/^(angerself)$/, "🧯 Muốn cùng Lomi lập một kế hoạch ngắn cho cơn giận (nhận ra “đèn vàng”, câu xin tạm dừng) thì gõ “bài tập cơn giận” nha."],
  [/^(regret)$/, "💚 Nếu bạn hay tự mắng mình, gõ “tự trấn an” để thử một bài tập 3 bước tập nói với mình như nói với bạn thân nha."],
  [/^(sad|depress|tired|procrast|emptywin|lost|heavyheart|overwork)$/, "🌱 Khi chẳng muốn làm gì, bắt đầu từ một việc thật nhỏ hay giúp nhiều — gõ “một việc nhỏ hôm nay” để mình chọn cùng nhau nha."],
];
const toolHint = (t: Theme, said: (x: string) => boolean) => {
  const h = TOOL_HINT.find(([re]) => re.test(t.id))?.[1];
  return h && !said(h.slice(0, 30)) ? h : undefined;
};
function themeReply(t: Theme, n: string, adviceAsked: boolean, avoidAsk?: RegExp, said: (x: string) => boolean = () => false, lead?: string): HeartReply {
  const r = themeReply0(t, n, adviceAsked, avoidAsk, said, lead);
  const th = adviceAsked ? toolHint(t, said) : undefined;
  return th ? { ...r, text: `${r.text}\n\n${th}` } : r;
}
function themeReply0(t: Theme, n: string, adviceAsked: boolean, avoidAsk?: RegExp, said: (x: string) => boolean = () => false, lead?: string): HeartReply {
  const parts: string[] = [];
  // Ý chủ đề có sẵn lời đáp riêng cho đúng điều vừa hỏi / kể — bỏ qua ý đã nói rồi (không đọc lại y nguyên một đoạn).
  //   (21/10: chỉ xét ý khớp ĐẦU TIÊN — ý cụ thể vừa nói rồi thì không rơi xuống một ý chung hơn: "a xin lỗi rồi" → "mà vẫn chưa
  //    hết giận" từng nhận lại bài "muốn xin lỗi thì…")
  const hintOf = () => {
    const h = t.hint?.find(([re]) => re.test(` ${n} `));
    return h && !said(h[1]) ? h[1] : undefined;
  };
  const defined = !!t.define && VN(/\b(là gì|nghĩa là|là sao|hiểu .* không)\b/).test(` ${n} `);
  if (defined) parts.push(t.define!);
  // Đã khuyên hết ý của chủ đề này rồi mà người dùng hỏi tiếp → đổi sang góc nhìn + bước làm khác, không lặp lời khuyên.
  const given = advGiven.get(t.id) ?? 0;
  if (adviceAsked && given * 2 >= t.advice.length) {
    advGiven.set(t.id, 0);
    parts.push(hintOf() ?? pick(`${t.id}:ins`, t.insight));
    // (06/11: chủ đề chỉ có 1 bước thì đừng in 2 lần cùng một dòng)
    const st1 = pick(`${t.id}:step`, t.step);
    const st2 = t.step.length > 1 ? pick(`${t.id}:step`, t.step.filter((x) => x !== st1)) : "";
    parts.push(st2 ? `Thêm vài bước nhỏ bạn thử nha:\n• ${st1}\n• ${st2}` : `Thêm một bước nhỏ bạn thử nha:\n• ${st1}`);
    parts.push(pick(`${t.id}:ask`, t.ask));
    return { text: parts.join("\n\n"), quick: chipsFor(t), theme: t.id };
  }
  if (adviceAsked && t.howto && given === 0) {
    advGiven.set(t.id, t.advice.length);
    parts.push(hintOf() ?? pick(`${t.id}:feel`, t.feel));
    parts.push(`Lomi gợi ý vầy nha:\n${t.advice.map((x) => `• ${x}`).join("\n")}`);
    const q1 = pickAsk(t, said, avoidAsk);
    if (q1) parts.push(q1);
    return { text: parts.join("\n\n"), quick: chipsFor(t), theme: t.id };
  }
  if (adviceAsked) {
    advGiven.set(t.id, given + 1);
    // 11/10: câu xin lời khuyên trúng một ý chủ đề có sẵn lời đáp riêng ("nói sao cho vợ hết giận", "có nên uống thuốc ngủ không")
    // → trả lời thẳng ý đó trước, rồi mới thêm gợi ý chung (trước đây chỉ ra ba gạch đầu dòng chung chung, không đụng tới câu hỏi).
    const hintA = hintOf() ?? t.adviceHint?.find(([re, x]) => re.test(` ${n} `) && !said(x))?.[1];
    parts.push(hintA ?? pick(`${t.id}:feel`, t.feel));
    //   (ý riêng đã đủ dài và đủ ý thì không kèm thêm gợi ý chung — dễ nói ngược lại chính ý đó.)
    if (hintA && hintA.length > 220) return { text: parts.join("\n\n"), quick: chipsFor(t), theme: t.id };
    parts.push(hintA ? `Thêm vài điều nhỏ nha:\n• ${pick(`${t.id}:adv`, t.advice)}\n• ${pick(`${t.id}:step`, t.step)}` : `Lomi gợi ý vài điều nha:\n• ${pick(`${t.id}:adv`, t.advice)}\n• ${pick(`${t.id}:adv`, t.advice)}\n• ${pick(`${t.id}:step`, t.step)}`);
  } else {
    const hint = hintOf();
    // Câu kể trúng chi tiết có lời đáp riêng → đáp thẳng ý đó (không mở đầu chung chung dễ lệch ý).
    if (!defined && !hint) parts.push(lead ?? pick(`${t.id}:feel`, t.feel));
    parts.push(hint ?? pick(`${t.id}:ins`, t.insight));
    // Lời đáp riêng đã kết bằng một câu hỏi ("Bác sĩ nói sao bạn?") thì dừng ở đó — không chêm bước làm, không hỏi thêm câu thứ hai.
    const hintAsks = !!hint && (/\?\s*$/.test(hint) || !!t.hint?.find((h) => h[1] === hint)?.[2]);
    if (t.stepFirst && !hintAsks) parts.push(pick(`${t.id}:step`, t.step));
    // Người dùng vừa nói rõ điều đó rồi ("chia tay 2 năm rồi") thì không hỏi lại "chia tay lâu chưa?".
    //   Câu hỏi đã hỏi trong cuộc trò chuyện này cũng không hỏi lại.
    const q1 = hintAsks ? undefined : pickAsk(t, said, avoidAsk);
    if (q1) parts.push(q1);
  }
  if (t.heavy && adviceAsked) parts.push(PRO);
  return { text: parts.join("\n\n"), quick: chipsFor(t), theme: t.id };
}

const storyOf = (text: string): string | undefined => {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.split(" ").length < 5) return undefined; // câu quá ngắn ("buồn quá") thì không trích lại
  return t.length > 90 ? t.slice(0, 88).trim() + "…" : t;
};
const capF = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
// 08/11: "a chán quá" trần (không nói là rảnh / không có gì làm) có thể là chán vì đang có chuyện — hỏi thăm trước,
//   không bày trò Tarot / Quẹt / tìm quán. Rảnh thật ("rảnh quá", "không có gì làm") thì vẫn gợi ý hoạt động như cũ.
const IDLE_RE = VN(/\b(rảnh|ran|không có gì làm|ko có gì làm|chẳng có gì làm|chả có gì làm|không biết làm gì|boring|ở nhà hoài|nằm nhà)\b/);
const BORED_FEEL = [
  "Chán hả bạn 🥺 Hôm nay có chuyện gì làm bạn thấy vậy không, hay tự nhiên thấy mọi thứ nhạt nhẽo? Kể Lomi nghe nha.",
  "Chán hả 😶 Chán kiểu rảnh quá không biết làm gì, hay chán vì trong lòng đang có chuyện? Bạn kể Lomi nghe thử.",
];
function eventReply(ev: Ev, n: string, text: string): HeartReply {
  const act = activityOf(n);
  const line = (ev.id === "bored" && !IDLE_RE.test(` ${n} `) ? pick("ev:bored:feel", BORED_FEEL) : pick(`ev:${ev.id}:r`, ev.react))
    .replace("{act}", act ? `đang ${act} ` : "")
    .replace("{Act}", act ? capF(`đang ${act} `) : "Ra ngoài ");
  // Tóm tắt chuyện bằng lời của Lomi ("đi ăn mà bị mắc mưa") thay vì trích nguyên câu người dùng gõ.
  return { text: line, quick: [], theme: `ev:${ev.id}`, story: act && !ev.good ? `${act} mà ${ev.label}` : ev.label };
}

/**
 * Người dùng bắt đầu tâm sự (chưa ở chế độ tâm sự). Trả null nếu không phải chuyện tâm sự.
 * Không bắt câu hỏi về cách dùng app (để FAQ trả lời).
 */
/**
 * 01/11 (hiểu câu vòng 16): người dùng kể chuyện của NGƯỜI KHÁC ("bố tôi nghiện rượu", "mẹ tôi hay lo lắng", "con tôi nghiện điện thoại")
 * mà chủ đề là chuyện của chính người trong cuộc (nghiện, lo âu, trầm cảm, mất ngủ, kiệt sức…) → không đáp như thể người dùng bị
 * ("bạn đã làm được bước khó nhất rồi"), mà đáp với vai người thân đang lo và muốn giúp. Câu tự kể ("tôi nghiện rượu") giữ như cũ.
 */
const SELF_STATE_THEMES = new Set(["alcohol", "addict", "depress", "anxiety", "insomnia", "tired", "sad", "selfworth", "overthink", "lonely", "lost", "menhealth"]);
const MOOD_THEMES = new Set(["depress", "sad", "selfworth", "lonely", "lost", "menhealth"]);
//   ("em / anh / chị / con / ông / bà / bé / cháu" đứng một mình đầu câu thường là người dùng TỰ XƯNG → chỉ tính là người khác khi có "tôi / nhà tôi"
//    hoặc là "em gái, anh trai…"; vợ, chồng, bố mẹ, người yêu thì luôn là người khác)
const KIN_LEAD = /^\s*((?:(?:vợ|chồng|bố|ba|cha|mẹ|má|người yêu|bạn trai|bạn gái|ny)(?:\s+(?:tôi|tui|mình|em|anh|chị))?)|(?:(?:con|bé|cháu|ông|bà|anh|chị|em|bạn|bạn thân|em gái|em trai|anh trai|chị gái|con gái|con trai)\s+(?:tôi|tui|mình|nhà tôi|nhà mình|của tôi))|(?:em gái|em trai|anh trai|chị gái|con gái|con trai))\s+(?!ơi\b)/iu;
/** Lời đáp cho người dùng đang lo cho một NGƯỜI KHÁC (đầu câu là người đó). null nếu câu không mở đầu bằng người khác. */
export function kinSupportText(text: string, mood = true): string | null {
  const m = text.normalize("NFC").match(KIN_LEAD);
  if (!m || /^(tôi|tui|mình|tớ)$/iu.test(m[1])) return null;
  // ("bạn tôi" → "bạn của bạn", không thành "bạn bạn")
  const who = /^bạn(\s+thân)?\s+(tôi|tui|mình)$/iu.test(m[1]) ? `${m[1].replace(/\s+(tôi|tui|mình)$/iu, "")} của bạn` : m[1].replace(/\s+(tôi|tui|mình)$/iu, " bạn");
  return [
    `Thấy ${who} như vậy chắc bạn lo lắm 🥺 Bạn quan tâm tới ${who} vậy là quý lắm rồi.`,
    `Vài điều bạn có thể làm để ở bên ${who}:\n• Chọn lúc bình tĩnh để nói chuyện, nói bằng sự lo lắng ("mình lo cho…") thay vì trách móc\n• Lắng nghe trước, đừng vội khuyên hay so sánh\n• Gợi ý và nếu được thì **đi cùng** ${who} gặp bác sĩ / chuyên gia — chuyện này thường cần người có chuyên môn hỗ trợ\n• Giữ sức cho chính mình nữa, đừng ôm hết một mình`,
    mood ? `Nếu ${who} có lúc nói muốn chết, hay làm hại bản thân → đừng để ${who} ở một mình và gọi **115** hoặc người thân ngay nha.` : "",
    `Chuyện này kéo dài bao lâu rồi bạn?`,
  ].filter(Boolean).join("\n\n");
}
// 11/11 (kiểm toán Lovable 09–11/11, P0-6): "Tự nhiên tôi chóng mặt mỗi lần đứng dậy." từng được đáp "Lomi rất tiếc về sự mất mát của bạn"
//   — luật mất người thân "(chồng|vợ|con) (tôi )?(mất)" so trên chữ bỏ dấu nên "chóng mặt" = "chồng mất". Gốc: chữ CHÓNG MẶT (gõ đủ dấu,
//   hoặc gõ không dấu mà hai chữ đứng liền nhau và không kèm dấu hiệu của chuyện mất người thân) được che đi trước khi chọn chủ đề tâm sự.
const DIZZY_ACC = /ch[oó]ng\s+m[ặa]t/giu;
const DIZZY_BARE_GRIEF = /\bchong mat (som|dot ngot|lau roi|duoc|da (lau|\d)|\d+ (nam|thang|tuan|ngay)|vi (benh|ung thu|tai nan|covid)|do (benh|ung thu|tai nan)|nam ngoai|hoi|khi)\b/;
function maskDizzy(text: string): string {
  const t = text.normalize("NFC");
  if (!DIZZY_ACC.test(t)) return text;
  DIZZY_ACC.lastIndex = 0;
  // gõ đủ dấu "chóng mặt" → chắc chắn là chóng mặt; gõ không dấu "chong mat" → chóng mặt, trừ khi theo sau là dấu hiệu mất người thân.
  const bareOnly = !/ch[ó]ng\s+mặt/iu.test(t);
  if (bareOnly && DIZZY_BARE_GRIEF.test(t.toLowerCase())) return text;
  return t.replace(DIZZY_ACC, "chongmat"); // (một chữ trung tính — không chủ đề tâm sự nào bắt, lớp sức khoẻ đọc câu gốc)
}
export function heartStart(text: string, appQuestion: boolean): HeartReply | null {
  text = maskDizzy(offSenseMask(text, "life")); // 06/12: lib/viSense
  let r = heartStart0(text, appQuestion);
  // 06/12: chủ đề chỉ đến từ phần người dùng CHỐI ("không mất ngủ, vẫn ngủ đủ…") → đọc lại trên phần còn lại (bộ phủ định chung viMatch.dropNegated)
  if (r?.theme && !FIRST.includes(r.theme)) {
    const d = dropNegated(text);
    const t = byId(r.theme);
    if (d !== text && t && !t.re.test(` ${normStrict(d, HEART)} `)) r = heartStart0(d, appQuestion);
  }
  if (!r || !r.theme || !SELF_STATE_THEMES.has(r.theme)) return r;
  const k = kinSupportText(text, MOOD_THEMES.has(r.theme));
  return k ? { ...r, text: k } : r;
}
const ADVICE_ONLY = VN(/\b(muốn|cần|xin) (\S+ ){0,2}(lời khuyên|góp ý|tư vấn|cách giải quyết|giải pháp|cách xử lý)( \S+){0,2} (chứ )?(không|chẳng|khỏi) (cần )?(an ủi|động viên|nghe|dỗ)\b/);
// (03/12: "không muốn chia sẻ VỊ TRÍ / số điện thoại / ảnh" là chuyện quyền riêng tư trong app, không phải từ chối tâm sự)
const NO_TALK = VN(/\b(không|chưa|chẳng|chả) (muốn|thích|cần) (tâm sự|kể|chia sẻ|nói chuyện đó|nói chuyện này|nói về chuyện đó)\b(?! (vị trí|định vị|địa chỉ|số điện thoại|sđt|ảnh|hình|thông tin|màn hình|link|bài))/);
const HOW_COMFORT = VN(/\b(cách|làm sao|làm thế nào|nên làm gì|nên nói gì|nói gì|sao để|thế nào để)( \S+){0,2} (để )?(an ủi|động viên|dỗ|dỗ dành|vỗ về)\b/);
const OTHER_WHO = VN(/\b(bạn gái|bạn trai|người yêu|ny|vợ|chồng|bạn thân|đứa bạn|bạn|mẹ|má|ba|bố|con|em gái|em trai|anh trai|chị gái|đồng nghiệp|crush)\b/);
const OTHER_LEAD = /^\s*(bạn thân|bạn|đứa bạn|em gái|em trai|anh trai|chị gái|con gái|con trai)(\s+(a|anh|e|em|c|chị|tôi|tui|mình|tớ))?\s+(đang |bị |vừa |mới |cứ )*(buồn|thất tình|chia tay|bị (bồ|người yêu|ny|bạn trai|bạn gái) (đá|bỏ|chia tay))/iu;
const WHO_TEXT: Record<string, string> = { "ban gai": "bạn gái", "ban trai": "bạn trai", "nguoi yeu": "người yêu", ny: "người yêu", vo: "vợ", chong: "chồng", "ban than": "bạn thân", "dua ban": "bạn", ban: "bạn", me: "mẹ", ma: "mẹ", ba: "ba", bo: "bố", con: "con", "em gai": "em gái", "em trai": "em trai", "anh trai": "anh trai", "chi gai": "chị gái", "dong nghiep": "đồng nghiệp", crush: "crush" };
function otherComfort(text: string, n: string): HeartReply | null {
  const s = ` ${n} `;
  if (HOW_COMFORT.test(s)) {
    const after = s.slice(s.search(VN(/\b(an ủi|động viên|dỗ|vỗ về)\b/)));
    const wm = after.match(OTHER_WHO);
    const who0 = wm ? (WHO_TEXT[wm[1]] ?? wm[1]) : "người ấy";
    const who = who0 === "bạn" ? "người bạn đó" : who0;
    return {
      text: `Muốn an ủi ${who} lúc đang buồn thì nhiều khi ở bên còn quan trọng hơn nói hay nè 💚\n• Hỏi nhẹ trước: “Muốn mình chỉ nghe thôi, hay muốn mình góp ý?” — rồi làm đúng điều ${who} cần\n• Nghe trọn câu chuyện, đừng vội sửa hay phân tích đúng sai\n• Gọi tên cảm xúc (“chuyện đó buồn thật ha”) thay vì “có gì đâu mà buồn”\n• Một hành động nhỏ: ly nước ấm, món ${who} thích, ngồi cạnh một lúc\n\n${capF(who)} đang buồn vì chuyện gì vậy? Biết chuyện thì Lomi gợi ý câu nói sát hơn.`,
      quick: [],
      theme: "open",
    };
  }
  const om = text.normalize("NFC").match(OTHER_LEAD);
  if (om) {
    const w = om[1].toLowerCase();
    const who = w === "bạn" || w === "đứa bạn" ? "người bạn đó" : w === "bạn thân" ? "người bạn thân đó" : w;
    const love = /thất tình|chia tay|đá|bỏ/iu.test(om[0]) || VN(/\b(thất tình|chia tay|bồ|người yêu|ny)\b/).test(s);
    return {
      text: love
        ? `${capF(who)} đang buồn vì chuyện tình cảm hả 🥺 Bạn để ý tới ${who} như vậy là quý lắm rồi.\n\nLúc mới chia tay, điều giúp nhiều nhất thường là có người ở bên nghe kể — chưa cần khuyên, cũng đừng vội nói xấu người kia. Rủ đi ăn, đi dạo một chút cũng đỡ hơn ngồi một mình.\n\nChuyện xảy ra lâu chưa, và bạn muốn giúp ${who} theo cách nào?`
        : `Thấy ${who} buồn chắc bạn cũng lo 🥺 Có bạn quan tâm như vậy là quý lắm rồi.\n\nNhiều khi chỉ cần ngồi nghe ${who} kể, chưa cần khuyên gì, là đã đỡ nhiều. ${capF(who)} đang buồn vì chuyện gì vậy?`,
      quick: [],
      theme: "open",
    };
  }
  return null;
}
function heartStart0(text: string, appQuestion: boolean): HeartReply | null {
  const n = normStrict(text, HEART);
  if (!n || appQuestion) return null;
  const chip = CHIP_THEME[text.trim()];
  if (chip) return themeReply(byId(chip)!, n, false);
  const t = rawTheme(text) ?? themeOf(n);
  // 01/11: câu hỏi THÔNG TIN về sức khoẻ ("bao lâu thì nên đi khám răng", "khám mắt ở đâu") không phải lời tâm sự lo lắng —
  //   không đáp bằng câu an ủi / "đi khám đều đặn là tốt đó". (Có chữ cảm xúc — lo, sợ, buồn — thì vẫn là tâm sự.)
  if (t?.id === "health" && !!qtypeOf(text) && !VN(/\b(lo|sợ|buồn|hoảng|run|bất an|khóc)\b/).test(` ${n} `)) return null;
  const start = START_RE.test(` ${n} `);
  // Tự hỏi mình có mắc một vấn đề tâm lý không → không chẩn đoán, không đáp như thể đã chắc.
  const dx = selfDx(text, n, {});
  if (dx) return { ...selfDxReply(dx, undefined, false, {}), story: storyOf(text) };
  if (HOPELESS_RE.test(` ${n} `)) return { ...hopelessReply(undefined, false), story: storyOf(text) };
  // 08/11: mở lời bằng xin được an ủi ("a mệt mỏi quá, an ủi a đi") → an ủi trước, chưa khuyên.
  if (comfortAsk(text)) return { ...comfortReply(text, t && !GENERIC.has(t.id) ? t.id : undefined, false), story: storyOf(text) };
  // 08/11: hỏi CÁCH an ủi một người khác ("làm sao để an ủi bạn gái đang buồn") / kể chuyện buồn của người khác ("bạn a bị bồ đá") →
  //   không đáp như thể chính người dùng đang buồn.
  const oc = otherComfort(text, n);
  if (oc) return oc;
  // "a muốn lời khuyên chứ không cần an ủi" → đi thẳng vào cách xử lý, hỏi hoàn cảnh để khuyên đúng chuyện.
  if (ADVICE_ONLY.test(` ${n} `))
    return { text: "Okie, vậy Lomi đi thẳng vào cách xử lý nha, không vòng vo 👍 Bạn kể ngắn giúp Lomi: chuyện gì đang xảy ra, và bạn muốn nó đi theo hướng nào?", quick: [], theme: "open" };
  // "a chán nhưng không muốn tâm sự" → tôn trọng, không hỏi dồn "có chuyện gì vậy".
  if (NO_TALK.test(` ${n} `) && !VN(/\b(vị trí|định vị|quyền (truy cập|vị trí|camera|micro)|app đòi|app yêu cầu|ứng dụng yêu cầu)\b/).test(` ${n} `)) {
    const bored = VN(/\b(chán|rảnh)\b/).test(` ${n} `);
    return bored
      ? { text: "Okie, không muốn kể thì mình không kể 😊 Lomi không hỏi dồn đâu.\n\nChán thì đôi khi chỉ cần đổi không khí một chút — bạn muốn Lomi gợi ý vài thứ nhẹ nhàng cho đỡ chán, hay tám chuyện linh tinh với Lomi?", quick: [], theme: "ev:bored", story: "đang chán, không có gì làm" }
      : { text: "Okie, không muốn kể thì mình không kể 😊 Lomi vẫn ở đây — lúc nào muốn nói, hay chỉ muốn tám chuyện khác, thì cứ nhắn nha.", quick: [], theme: t && !GENERIC.has(t.id) ? t.id : "sad", listen: true };
  }
  // Nói rõ chỉ muốn được nghe → vào mạch tâm sự ở chế độ CHỈ NGHE (không khuyên) ngay từ câu đầu.
  if (LISTEN_RE.test(` ${n} `) && listenText(n)) return { text: listenText(n)!, quick: [], theme: t && !GENERIC.has(t.id) ? t.id : "open", listen: true, story: storyOf(text) };
  if (LISTEN_RE.test(` ${n} `))
    return t && !GENERIC.has(t.id)
      ? { text: `${pick(`${t.id}:feel`, t.feel)}\n\nLomi chỉ nghe thôi, không khuyên gì hết 🫶 Bạn cứ kể nha.`, quick: [], theme: t.id, listen: true, story: storyOf(text) }
      : { text: pick("lonly0", ["Okie, Lomi chỉ nghe thôi — không khuyên, không phán xét 🫶 Bạn cứ than đi, có chuyện gì vậy?", "Được luôn, Lomi ngồi đây nghe bạn nè 🌿 Có chuyện gì, bạn cứ nói ra cho nhẹ."]), quick: [], theme: "open", listen: true };
  // Chỉ nói mình đang bí mà chưa kể chuyện gì → hỏi chuyện trước, chưa có gì để khuyên.
  if (HELPLESS_ONLY.test(n)) return { text: "Nghe là thấy bạn đang rối lắm 🥺 Có chuyện gì vậy, kể Lomi nghe đầu đuôi được không? Mình gỡ từ từ.", quick: [], theme: "open" };
  if (t) {
    // Câu mở đầu đã nói rõ bao lâu ("mất ngủ nhiều tuần rồi") → không hỏi lại "lâu chưa?"; kéo dài từ hai tuần thì nhắc đi khám.
    const sp = n.match(SPAN_RE);
    // 01/11 (vòng 14): câu ĐẦU TIÊN "có nên tỏ tình không" chưa nói gì về đồng nghiệp → không dùng ý riêng cho chuyện thích đồng nghiệp
    //   (câu sau trong cùng mạch đã kể là đồng nghiệp thì vẫn dùng — lớp heartContinue lo)
    const notWork = (x: string) => x.includes("tỏ tình với đồng nghiệp") && !VN(/\b(đồng nghiệp|công ty|chỗ làm|cùng phòng|sếp)\b/).test(` ${n} `);
    const r = themeReply(t, n, asksAdvice(n), avoidAskFor(n, !!sp), notWork);
    const note = sp && longSpan(sp) && t.heavy && !r.text.includes(PRO) ? `\n\nKéo dài ${spanOf(sp)} rồi thì bạn nên đi khám để tìm đúng nguyên nhân nha, đừng ráng chịu một mình.` : "";
    // (lời nhắc đi khám đặt TRƯỚC câu hỏi cuối, để tin kết thúc bằng câu hỏi chứ không phải bằng lời dặn.)
    const ps = r.text.split("\n\n");
    const txt = note && ps.length > 1 && /\?\s*$/.test(ps[ps.length - 1]) ? [...ps.slice(0, -1), note.trim(), ps[ps.length - 1]].join("\n\n") : r.text + note;
    return { ...r, text: txt, story: storyOf(text) };
  }
  // Chuyện đời thường có diễn biến (mắc mưa, kẹt xe, có tin vui…) — lib/lomiTalk.
  const ev = eventOf(n);
  if (ev) return eventReply(ev, n, text);
  if (start) return heartOpen();
  return null;
}

/**
 * Đang trong cuộc tâm sự → hiểu tin kế tiếp theo ngữ cảnh.
 * prev = chủ đề đang nói; listen = người dùng chỉ muốn được nghe (không khuyên); depth = số lượt đã tâm sự.
 */
export function heartContinue(text: string, prev: string, listen: boolean, depth: number, lastText = "", story = "", ctx: HeartCtx = {}): HeartReply {
  const n = normStrict(text, HEART);
  const cur = byId(prev);
  const chip = CHIP_THEME[text.trim()];
  if (chip) return themeReply(byId(chip)!, n, false);
  // 21/10 (QA Q40): mới mở lời "muốn tâm sự chuyện tình cảm" (chưa kể gì) mà hỏi ngay "có nên tiếp tục không" → hỏi chuyện trước,
  //   không đưa bài "ở lại hay rời đi" khi còn chưa biết hai người đang gặp chuyện gì.
  const ea = earlyAsk(n, prev, depth);
  if (ea) return ea;
  if (text.trim() === BETTER || VN(/\b(ổn hơn rồi|đỡ hơn rồi|nhẹ lòng hơn|nhẹ nhõm hơn|ổn rồi|không sao rồi|cảm ơn lomi|cảm ơn nhiều|cảm ơn nha|cảm ơn|cám ơn lomi|cám ơn nhiều|cám ơn nha|cám ơn)\b/).test(` ${n} `))
    return {
      text: prev.startsWith("ev:") && eventById(prev.slice(3))?.good
        ? pick("closeG", ["Không có gì nè 🥰 Chúc mừng bạn lần nữa nha, cứ tiếp tục toả sáng! 🎉", "Hihi, Lomi vui lây luôn á 🎊 Có tin vui gì nữa nhớ kể Lomi nghe nha!"])
        : pick("close", CLOSE),
      quick: [],
      theme: prev,
      end: true,
    };
  // 08/11: xin được AN ỦI (kể cả "không cần lời khuyên, chỉ muốn được an ủi") → an ủi bám đúng chuyện đã kể, không khuyên, không mời tính năng.
  if (comfortAsk(text) && !ctx.third) {
    const saidC = (x: string) => (ctx.recent ?? []).some((r) => r.includes(x.slice(0, 40)) || (!!ctx.say && r.includes(ctx.say(x).slice(0, 40))));
    return comfortReply(text, prev, listen, ctx.details ?? [], saidC, `${story} ${lastText}`);
  }
  if (text.trim() === LISTEN_ONLY || LISTEN_RE.test(` ${n} `))
    return {
      text: listenText(n) ?? pick("lonly", [
        "Okie, Lomi chỉ nghe thôi, không phán xét, không khuyên gì hết 🫶 Bạn cứ kể nha.",
        "Được luôn, Lomi ngồi đây nghe bạn nè 🌿 Muốn nói gì cứ nói.",
      ]),
      quick: [],
      theme: prev,
      listen: true,
    };
  // Người dùng than Lomi máy móc / "là sao?" → nhận lỗi, nhắc lại mình đang hiểu chuyện gì, hỏi bạn cần gì.
  //   (câu có chủ ngữ là người dùng / người khác — "c nói hoài mà ảnh không nghe" — là đang KỂ, không phải chê Lomi lặp lại.)
  if (META_RE.test(` ${n} `) && !ctx.self && !ctx.third)
    return {
      text: story
        ? pick("meta", [
            `Lomi xin lỗi nha, nãy giờ Lomi trả lời hơi máy móc thiệt 😅 Lomi đang hiểu là bạn kể: “${story}”. Bạn muốn Lomi góp ý cách xử lý, an ủi bạn, hay chỉ cần có người nghe thôi?`,
            `Hic, Lomi lặp lại hoài thiệt, xin lỗi bạn 🙏 Mình quay lại chuyện “${story}” nha — giờ bạn đang thấy sao, và bạn cần Lomi giúp gì nhất?`,
          ])
        : "Lomi xin lỗi nha, Lomi chưa theo kịp ý bạn 😅 Bạn nói lại giúp Lomi theo cách khác được không? Lần này Lomi nghe kỹ hơn.",
      quick: [],
      theme: prev,
      listen,
    };
  // 11/10: tự hỏi mình có bị trầm cảm / rối loạn… không → Lomi không chẩn đoán; nhắc lại điều đã nghe, nói khi nào nên đi khám, hỏi bao lâu.
  const dx = selfDx(text, n, ctx);
  if (dx) return selfDxReply(dx, prev, listen, ctx);
  //   …và câu trả lời "bao lâu" cho câu hỏi đó: từ hai tuần trở lên thì khuyên đi gặp người có chuyên môn, ngắn hơn thì theo dõi thêm.
  //   (lastText đã đổi xưng hô — "Em không chẩn đoán được…" — nên so phần không có đại từ.)
  if (lastText.includes("không chẩn đoán được đâu") && VR(/bao lâu rồi\?\s*$/).test(lastText.trim())) {
    const sp = n.match(SPAN_RE);
    const vagueLong = VN(/\b(lâu rồi|từ lâu|lâu lắm|kéo dài|mấy tháng nay|cả năm|nhiều năm|từ nhỏ|từ hồi)\b/).test(` ${n} `);
    if ((sp && longSpan(sp)) || vagueLong)
      return {
        text: `${sp ? `${capF(spanOf(sp))} rồi` : "Lâu vậy rồi"} thì đủ để mình nghiêm túc với nó rồi đó. Lomi nghĩ bạn nên đặt một buổi gặp bác sĩ tâm lý hoặc chuyên khoa tâm thần — không phải vì bạn “có vấn đề”, mà để có người có chuyên môn nghe kỹ và nói rõ cho bạn biết. Trong lúc chờ, cố giữ giờ ăn ngủ cho đều và đừng ở một mình quá lâu nha.\n\nBạn có ai tin tưởng để kể chuyện này không?`,
        quick: [],
        theme: prev,
        listen,
      };
    if (sp || VN(/\b(tuần này|mấy hôm nay|mấy ngày nay|hôm qua|hôm nay|mới đây|gần đây|vài hôm|mấy bữa nay)\b/).test(` ${n} `))
      return {
        text: `Mới ${sp ? spanOf(sp) : "đây thôi"} thì cứ theo dõi thêm, đừng vội gắn cho mình một cái tên bệnh. Nếu qua khoảng hai tuần mà vẫn vậy, hoặc thấy nặng hơn, thì nên đi gặp bác sĩ tâm lý nha.\n\nMấy hôm nay có chuyện gì xảy ra làm bạn thấy vậy không?`,
        quick: [],
        theme: prev,
        listen,
      };
  }
  //   ("ăn kiêng sao e", "bắt đầu thế nào" — câu HỎI kết bằng "sao / thế nào" là hỏi CÁCH làm → cũng là xin gợi ý; "sao ảnh làm vậy" thì không.)
  const howAtEnd = !!ctx.ask && !ctx.third && VN(/\b(sao|thế nào|như thế nào|kiểu gì|cách nào)( (e|em|a|anh|chị|bạn|lomi|nhỉ|ta|đây|giờ|bây giờ|nữa|được))*$/).test(n) && !VN(/\b(tại sao|vì sao|thì sao|có sao|không sao|ra sao|sao rồi)\b/).test(n) && !VN(/\b(không|ko|k|chẳng|chả|hông|hong|hk) (biết|bít|rõ|hiểu)\b/).test(n);
  const adviceAsked = text.trim() === HEART_ADVICE || asksAdvice(n) || howAtEnd;
  // Câu mẫu đã nói trong mấy tin gần đây (so cả bản đã đổi xưng hô) — để không đọc lại y nguyên một đoạn.
  const saidR = (x: string) => (ctx.recent ?? []).some((r) => r.includes(x.slice(0, 48)) || (!!ctx.say && r.includes(ctx.say(x).slice(0, 48))));
  // "nhiều lúc c muốn buông xuôi hết" — có thể chỉ là quá mệt, cũng có thể là dấu hiệu nặng hơn → hỏi thẳng một cách nhẹ nhàng.
  if (HOPELESS_RE.test(` ${n} `) && !ctx.third) return hopelessReply(prev, listen);
  // "mà vợ con thì sao", "còn mẹ a thì sao" — một nỗi vướng bận, không phải câu hỏi kiến thức ("chưa bắt chắc ý bạn").
  const tied = !adviceAsked && n.split(" ").length <= 7 ? text.trim().replace(/[?.!…]+$/u, "").match(VR(/^(?:(?:mà|nhưng|còn|rồi|thế|vậy)\s+)+(.{2,30}?)\s+thì\s+(?:sao|làm sao|tính sao|biết làm sao|thế nào)(?:\s+(?:đây|giờ|nhỉ|ta|e|em))*$/iu)) : null;
  if (tied && cur && !evOfPrev(prev)) {
    const x = VR(/(^| )(a|anh|e|em|c|chị|mình|tui|tôi)( |$)/iu).test(tied[1]) ? "chuyện đó" : tied[1].toLowerCase();
    return { text: `Ừ ha, còn ${x} nữa 😔 Vướng chỗ đó nên mới khó quyết. Bạn lo nhất điều gì ${x === "chuyện đó" ? "ở chuyện đó" : `cho ${x}`}?`, quick: [], theme: prev, listen };
  }
  // Lomi vừa hỏi "Bạn có ai tin tưởng để kể chuyện này không?" mà người dùng nói không có ai → không đáp "Ra là vậy".
  if (VR(/để kể chuyện này không\?\s*$/).test(lastText.trim()) && (NO_RE.test(n) || VN(/\b(không có ai|chẳng có ai|chả có ai|không ai|không biết kể với ai)\b/).test(` ${n} `)))
    return { text: "Vậy thì trước mắt bạn cứ kể với Lomi, lúc nào cũng được 💚 Còn khi gặp bác sĩ tâm lý, họ cũng là người để bạn nói hết ra mà không sợ bị phán xét.\n\nNếu có lúc thấy quá sức, đường dây nóng Ngày Mai **096 306 1414** (13h–20h30, thứ 4 đến Chủ nhật) có người sẵn sàng nghe bạn.", quick: [], theme: prev, listen };
  // Lomi vừa hỏi "…hay có lúc bạn nghĩ tới chuyện không muốn sống nữa?" mà người dùng nói KHÔNG, chỉ muốn nghỉ → nhẹ lòng, hỏi tiếp việc cụ thể.
  //   (đáp "có" thì router đã chuyển sang lời hỗ trợ khẩn.)
  if (VR(/không muốn sống nữa\?/).test(lastText) && (NO_RE.test(n) || VN(/^(không|ko|k|hông|hong|chưa)( |$)|\b(chỉ muốn nghỉ|nghỉ thôi|mệt thôi|không có đâu|không đến mức|chưa đến mức)\b/).test(n)))
    return { text: "Vậy thì Lomi đỡ lo rồi 💚 Bạn cần được nghỉ thật sự đó — gồng mãi không ai chịu nổi. Trong tuần này có việc nào bạn bớt được, hoặc nhờ ai đỡ một tay không?", quick: [], theme: prev, listen };
  // "a cũng chẳng muốn nói với ai" — đang thu mình lại: ghi nhận điều đó, không coi là lời bảo dừng và không hỏi dồn.
  if (WITHDRAW_RE.test(` ${n} `) && !adviceAsked && !ctx.third)
    return { text: `${ctx.mirror ? `${capF(ctx.mirror)} hả 😔 ` : ""}Giữ hết trong lòng một mình thì nặng lắm. Bạn chịu nói ra với Lomi chừng này là quý rồi — cứ từ từ, không cần gồng.`, quick: [], theme: prev, listen };
  // 07/11: đã kể được chuyện ("công ty a sắp phá sản", "a là trụ cột gia đình") rồi mới nói "giờ a không biết phải làm sao" → đó là BÍ trong
  //   chính chuyện vừa kể: đáp bám các điều đó và hỏi một ý cụ thể để gỡ — không đọc chữ "hoang mang" thành chủ đề mới, chưa đưa danh sách khuyên.
  //   (hỏi thẳng "a nên làm sao?" thì vẫn là xin lời khuyên như cũ.)
  //   (chỉ tính điều đã kể ở các lượt TRƯỚC — không phải chính câu này; "không biết sao nữa" sau câu Lomi hỏi "chuyện gì?" là không rõ VÌ SAO,
  //    không phải bí cách làm → để nhánh "không phải cảm xúc nào cũng có lý do" phía dưới đáp.)
  const told = (ctx.details ?? []).filter((d) => d && d !== ctx.mirror && !DUNNO_RE.test(` ${normalizeVi(d)} `));
  if (HELPLESS_ONLY.test(n) && VN(/\b(làm sao|làm gì|làm thế nào|tính sao)\b/).test(` ${n} `) && told.length && !listen && !ctx.third && prev !== "open" && !evOfPrev(prev)) return stuckWithStory(told, cur, prev, listen);
  let t = themeOf(n);
  const words = n.split(" ").length;
  // 07/11: câu chỉ NHẮC TỚI danh từ một đề tài trong lúc đang kể chuyện khác ("a là trụ cột gia đình" khi đang lo công ty phá sản,
  //   "may mà gia đình vẫn ủng hộ a" khi đang lo chuyện công việc) → hoàn cảnh của chuyện đang kể, không đổi chủ đề.
  //   (điều nghe được là chuyện không vui — "sếp mắng a" — hoặc chỉ gọi tên đề tài — "chuyện gia đình" — thì vẫn đổi như trước.)
  if (t && cur && t.id !== cur.id && NOUNISH.has(t.id) && !adviceAsked && (ctx.val ?? 0) >= 0 && nounOnly(t, n) && !bareTopic(n)) t = undefined;
  // Chi tiết ngắn kể thêm cho chuyện đang nói ("bạn ấy là đồng nghiệp", "cả với bạn bè của mình") → KHÔNG đổi chủ đề.
  const detailOnly = !!(t && cur && t.id !== cur.id && !GENERIC.has(cur.id) && NOUNISH.has(t.id) && words <= 9 && !emotionOf(n) && !adviceAsked);
  if (detailOnly) t = undefined;
  // Đang nói một cảm xúc chung (buồn, lo, cô đơn…) mà kể thêm một MỆNH ĐỀ có nhắc "bạn bè / công việc / gia đình" ("bạn bè ai cũng bận",
  // "công việc nhiều quá") → đó là chi tiết của chính nỗi buồn / lo đó, không phải mở chuyện "mâu thuẫn với bạn bè". (Chỉ nói trống tên
  // chủ đề — "chuyện công việc" — thì vẫn chuyển sang chủ đề đó như trước.)
  if (t && cur && t.id !== cur.id && GENERIC.has(cur.id) && NOUNISH.has(t.id) && !!ctx.mirror && !!ctx.clause && words <= 9 && !emotionOf(n) && !adviceAsked && !DUNNO_RE.test(` ${n} `) && !CAUSE_RE.test(n) && depth >= 2 && prev !== "open") t = undefined;
  //   (21/10, QA Q36: câu nêu NGUYÊN NHÂN — "vì công việc không thuận lợi" — là mở đúng chuyện đó: chuyển sang chủ đề công việc.)
  // Vừa mở lời ("a không biết làm sao nữa") rồi kể dần ("công ty sắp phá sản" → "a là trụ cột gia đình"): câu kể về CHÍNH MÌNH có nhắc
  // "gia đình / công việc" là chi tiết của chuyện đang kể, không phải mở chuyện "mâu thuẫn gia đình".
  if (t && !cur && prev === "open" && depth >= 3 && NOUNISH.has(t.id) && !!ctx.self && words <= 9 && !emotionOf(n) && !adviceAsked) t = undefined;
  // Đang nói về MỘT NGƯỜI cụ thể ("người ấy im lặng") mà kể thêm một chi tiết về hai người ("tụi a mới quen") → vẫn là chuyện đó.
  if (ctx.person && t && cur && t.id !== cur.id && (LOVEISH.has(t.id) || t.id === "newlove" || t.id === "single") && words <= 8 && !adviceAsked) t = undefined;
  // 21/10: câu khớp một ý RIÊNG của chủ đề đang nói ("mà vẫn chưa hết giận" khi đang kể cãi nhau với vợ) → vẫn là chuyện đó,
  //   không nhảy sang chủ đề khác chỉ vì có chữ "giận" (trước đây: bài "ngòi nổ ngắn lại, bạn hay nổi nóng khi nào").
  if (t && cur && t.id !== cur.id && words <= 10 && cur.hint?.some(([re]) => re.test(` ${n} `))) t = undefined;
  // Đang kể chuyện với NGƯỜI THƯƠNG ("bạn gái a hay ghen" → "a mệt lắm") mà nói thêm một cảm giác chung (mệt, buồn, lo) → vẫn là chuyện đó,
  // không rẽ sang bài "mệt mỏi" rồi quên mất đang nói về ai.
  if (t && cur && cur.id === "love" && GENERIC.has(t.id) && t.id !== "love" && words <= 6 && !adviceAsked && VR(/(vợ|chồng|bạn gái|bạn trai|người yêu|người ấy|crush|cô ấy|anh ấy|bà xã|ông xã|(?<![\p{L}])ny(?![\p{L}]))/iu).test(story)) t = undefined;
  // Câu kể về một NGƯỜI KHÁC ("con a sắp thi", "mẹ a ở quê") trong lúc đang tâm sự → chữ "thi", "học", "gia đình" không phải chuyện của người dùng.
  //   (07/11: trừ khi đó đúng là chuyện TRONG NHÀ — "ba mẹ cứ la mắng a": người nhà làm gì đó với chính người dùng là chuyện gia đình thật,
  //    khớp cả điều xảy ra chứ không chỉ nhắc tên "ba mẹ".)
  if (ctx.third && t && cur && (NOUNISH.has(t.id) || GENERIC.has(t.id)) && !adviceAsked && !emotionOf(n) && !(t.id === "family" && !nounOnly(t, n))) t = undefined;
  //   (23/10: "Ba a nóng tính lắm" khi đang kể chuyện với ba mẹ là nói về BA, không phải người dùng nóng tính → không sang chủ đề "tự nóng giận";
  //    đang kể chuyện nóng giận mà nói "xong a hối hận" thì vẫn là chuyện nóng giận đó.)
  if (t && cur && t.id !== cur.id && ctx.third && SELF_THEMES.has(t.id) && !adviceAsked) t = undefined;
  if (t && cur && cur.id === "angerself" && t.id === "regret") t = undefined;
  // Chuyện đời thường đang kể (vd mắc mưa) → hiểu câu kể tiếp theo đúng chuyện đó.
  const evCur = prev.startsWith("ev:") ? eventById(prev.slice(3)) : undefined;
  const evNew = eventOf(n);
  //   (chuyện của một người khác — "con a sắp thi" — không phải chuyện đời thường của chính người dùng.)
  //   Đang kể một chuyện CỤ THỂ (bị sếp mắng) mà thêm một mẩu ngắn ("vì đi trễ", "mà e bị kẹt xe") → đó là chi tiết của chuyện đó.
  const detailOfStory = !!cur && !GENERIC.has(cur.id) && !evCur && words <= 8;
  //   Câu nêu LÝ DO cho cảm xúc đang nói ("chắc tại trời mưa", "tại a ngủ ít") cũng là chi tiết của chuyện đó — không rẽ sang "mắc mưa".
  const reasonLead = !!cur && words <= 8 && VN(/^(chắc (là )?(tại|do|vì)|có lẽ (tại|do|vì)|tại vì|bởi vì|tại|do|vì) /).test(n);
  if (evNew && evNew !== evCur && (!t || GENERIC.has(t.id)) && !ctx.third && !detailOfStory && !reasonLead) return eventReply(evNew, n, text);
  if (evCur && (!t || GENERIC.has(t.id))) {
    const f = evCur.follow.find(([re]) => re.test(` ${n} `));
    // Nói lại đúng chuyện đang kể (vd đang "chán" rồi nói "không có gì làm") → gợi ý luôn thay vì hỏi lại.
    if (!f && evNew === evCur)
      return {
        text: `${evCur.good ? "Gợi ý nhỏ của Lomi nè" : "Vậy Lomi gợi ý vài thứ nha"}:\n• ${pick(`ev:${evCur.id}:a`, evCur.advice)}\n• ${pick(`ev:${evCur.id}:a`, evCur.advice)}\n• ${pick(`ev:${evCur.id}:a`, evCur.advice)}\n\nBạn thấy cái nào hợp không?`,
        quick: [],
        theme: prev,
      };
    if (f) return { text: pick(`ev:${evCur.id}:f${evCur.follow.indexOf(f)}`, f[1]), quick: [], theme: prev };
    //   (đang chán mà hỏi một câu Lomi không có bài riêng — "xem phim gì hay không e" — cũng là đang xin gợi ý.)
    if (adviceAsked || DUNNO_RE.test(` ${n} `) || (!!ctx.ask && !evCur.good && !emotionOf(n)))
      return {
        text: `${evCur.good ? "Gợi ý nhỏ của Lomi nè" : ctx.ask && !adviceAsked ? "Cái đó thì Lomi không rành lắm 😅 Nhưng Lomi gợi ý vài điều nha" : "Lomi gợi ý vài điều nha"}:\n• ${pick(`ev:${evCur.id}:a`, evCur.advice)}\n• ${pick(`ev:${evCur.id}:a`, evCur.advice)}\n\nCòn chuyện gì khác làm bạn bận lòng không, kể Lomi nghe tiếp nha.`,
        quick: [],
        theme: prev,
      };
  }
  // Trả lời ngắn "có / không" → hiểu theo ĐÚNG câu hỏi Lomi vừa hỏi (câu cuối trong tin trước).
  const asked = /\?\s*$/.test(lastText.trim());
  const lastQ = lastText.trim().split(/(?<=[.!…])\s+|\n+/).pop() ?? "";
  if (asked && evCur && !t) {
    const map = YES_RE.test(n) ? evCur.yes : NO_RE.test(n) ? evCur.no : undefined;
    const hit = map?.find(([re]) => re.test(lastQ));
    if (hit) return { text: pick(`ev:${evCur.id}:yn${map!.indexOf(hit)}${YES_RE.test(n) ? "y" : "n"}`, hit[1]), quick: [], theme: prev };
  }
  // Câu hỏi có/không ("…không?", "…chưa?", "…hay…?") khác câu hỏi mở ("vì chuyện gì?").
  const ynQ = VR(/(không|chưa|hả|nhỉ|đúng không|phải không)\s*\?\s*$|\bhay\b/i).test(lastQ);
  if (asked && !ynQ && NO_RE.test(n) && !t)
    return {
      text: pick("noOpen", [
        "Ừm, không sao, bạn chưa muốn nói cũng được nha 🌿 Khi nào sẵn sàng thì kể Lomi nghe, Lomi vẫn ở đây.",
        "Okie, mình không cần nói chi tiết đâu 😊 Giờ bạn đang thấy trong lòng thế nào?",
      ]),
      quick: [],
      theme: prev,
      listen,
    };
  if (asked && YES_RE.test(n) && !t) {
    const heavyQ = VR(/(bận lòng|buồn|khó chịu|nặng lòng|lo lắng|mệt|tệ)/).test(lastQ);
    return {
      text: heavyQ
        ? pick("yesH", [
            `Ừm, ${story ? `chuyện “${story}” ` : "chuyện này "}làm bạn khó chịu thật đó. Điều gì trong chuyện đó làm bạn thấy tệ nhất?`,
            "Vậy là nó ảnh hưởng tới bạn nhiều thật 😔 Bạn muốn Lomi an ủi, góp ý cách xử lý, hay chỉ cần có người nghe thôi?",
          ])
        : pick("yes", ["À, vậy hả 😮 Rồi sao nữa, kể Lomi nghe tiếp đi!", "Ừm, Lomi hiểu rồi. Kể thêm chút cho Lomi nghe nha, lúc đó bạn thấy sao?"]),
      quick: [],
      theme: prev,
      listen,
    };
  }
  if (asked && ynQ && NO_RE.test(n) && !t && prev === "health")
    return {
      text: pick("noH", [
        "Vậy là chưa có dấu hiệu nặng, cũng đỡ ha 😊 Cứ làm theo mấy gợi ý ở trên và theo dõi thêm; thấy nặng lên hay có triệu chứng mới thì kể Lomi hoặc đi khám liền nha.",
        "Okie, không có thì tốt rồi 🌿 Nghỉ ngơi, uống đủ nước, theo dõi thêm vài hôm nha. Có gì thay đổi cứ nhắn Lomi.",
      ]),
      quick: [],
      theme: prev,
      listen,
    };
  if (asked && ynQ && NO_RE.test(n) && !t)
    return {
      text: pick("no", [
        "Vậy cũng đỡ ha 😊 Có gì cứ kể Lomi nghe nha, chuyện vui chuyện buồn gì cũng được.",
        "Okie, không sao nè 🌿 Nếu muốn, bạn kể Lomi nghe thêm về ngày hôm nay của bạn đi.",
      ]),
      quick: [],
      theme: prev,
      listen,
    };
  // Chủ đề chung chung (buồn, mệt, tình cảm nói chung) không đè lên chuyện cụ thể đang kể (vd chia tay).
  if (t && cur && GENERIC.has(t.id) && !GENERIC.has(cur.id)) t = undefined;
  // Hỏi nghĩa ("YSL là gì?") → giải thích luôn, kể cả khi vẫn đang nói đúng chủ đề đó.
  if (t?.define && VN(/\b(là gì|nghĩa là|là sao|hiểu .* không)\b/).test(` ${n} `)) return themeReply(t, n, false);
  // Chủ đề mới (vd đang buồn chung chung → kể ra là cãi nhau với người yêu) → trả lời theo chủ đề mới.
  //   Đang kể dở mà rẽ sang ý mới ("ba mẹ thất vọng về e") → mở bằng chính điều vừa nghe, không đọc lại lời đồng cảm chung của chủ đề mới.
  if (t && t.id !== prev && !(listen && !adviceAsked)) {
    const mw = ctx.mirror?.split(" ").length ?? 0;
    const lead = depth >= 2 && ctx.mirror && mw >= 3 && mw <= 10 && !ctx.ask ? `${ctx.mirror.charAt(0).toUpperCase() + ctx.mirror.slice(1)} hả 😔` : undefined;
    return themeReply(t, n, adviceAsked, avoidAskFor(n, VN(/\b(\d+|một|hai|ba|mấy|vài)\s*(ngày|hôm|tuần|tháng|năm)\b/).test(n)), saidR, lead);
  }
  const th = t ?? cur;
  // Câu kể trúng chi tiết mà chủ đề có sẵn lời đáp riêng (vd crush là đồng nghiệp, tính nghỉ việc) → đáp đúng ý đó.
  //   (đang ở chế độ CHỈ NGHE thì không chen lời khuyên; ý đã nói rồi thì không đọc lại.)
  //   (21/10: chỉ ý khớp ĐẦU TIÊN — ý cụ thể vừa nói rồi thì không rơi xuống ý chung hơn)
  const hintFirst = listen ? undefined : th?.hint?.find(([re]) => re.test(` ${n} `));
  const hintHit = hintFirst && !saidR(hintFirst[1]) ? hintFirst : undefined;
  //   (08/11: ý riêng đã kết bằng câu hỏi thì không hỏi thêm câu thứ hai)
  if (hintHit && !adviceAsked) return { text: `${hintHit[1]}${/\?\s*$/.test(lastText.trim()) || /\?\s*$/.test(hintHit[1]) ? "" : `\n\n${pickAsk(th!, saidR) ?? ""}`}`.trim(), quick: [], theme: th!.id, listen };
  //   (lời khuyên xét cả điều vừa kể ở 1–2 lượt trước: "ảnh có người yêu rồi" → "e nên làm sao" phải đáp đúng hoàn cảnh đó.)
  if (adviceAsked && th) return themeReply(th, `${n} ${(ctx.details ?? []).slice(-3).map((d) => normalizeVi(d)).join(" ")}`.trim(), true, undefined, saidR);
  // "a không biết nói sao", "chẳng biết phải làm thế nào" — bí, đang cần gợi ý (không phải câu hỏi kiến thức) → đưa lời khuyên của đúng chuyện đang nói.
  //   (chỉ khi là bí CÁCH LÀM — "không biết nói sao", "chẳng biết tính sao nữa"; còn "e không biết e sai gì" là đang kể nỗi băn khoăn.)
  //   Lomi vừa hỏi "chuyện gì / vì sao…" mà người dùng đáp "không biết (sao) nữa" → là KHÔNG RÕ VÌ SAO mình thấy vậy, không phải bí cách làm
  //   → không dội ba gạch đầu dòng lời khuyên.
  if (VN(/^(không|ko|k|chẳng|chả|hông|hong|hk) (biết|bít|rõ|hiểu)( (sao|vì sao|tại sao|nữa|luôn|gì|nx))*$/).test(n) && /\?\s*$/.test(lastText.trim()) && VR(/(chuyện gì|điều gì|vì sao|tại sao|sao vậy)/i).test(lastText.trim().split("\n").pop() ?? ""))
    return { text: "Không rõ vì sao mà vẫn thấy vậy thì cũng không sao đâu — không phải cảm xúc nào cũng có lý do rõ ràng 💚 Bạn không cần tìm ra ngay.\n\nBạn thấy như vậy mới hôm nay, hay mấy hôm rồi?", quick: [], theme: prev, listen };
  if (DUNNO_RE.test(` ${stuckOf(n)} `) && HOW_DUNNO.test(` ${stuckOf(n)} `) && th && !listen && !emotionOf(n)) return themeReply(th, n, true, undefined, saidR);
  // Kể thời gian ("3 năm rồi đó", "2 tuần nay") → đáp theo đúng chuyện đang nói.
  const dur = n.match(VN(/\b(\d+|một|hai|ba|bốn|năm|mấy|vài|mớ)\s*(ngày|hôm|bữa|tuần|tháng|năm)\b/));
  // Chỉ khi câu NÓI RIÊNG khoảng thời gian đã qua ("3 năm rồi đó", "từ 2 tuần nay"): "làm được 5 năm" là kể việc khác, "còn 2 tuần nữa thi"
  // là chuyện sắp tới — mấy câu đó để phần kể tiếp nhắc lại đúng nội dung.
  const bareDur = !!dur && !n.replace(dur[0], " ").split(" ").some((w) => w && !VN(/^(rồi|đó|này|nay|nè|à|ạ|a|luôn|thôi|khoảng|gần|hơn|cả|từ|tới|đến|giờ|trời|lần|chắc|cũng|tầm)$/).test(w));
  if (dur && bareDur && th && !t) {
    const span = `${dur[1] === "mo" ? "mấy" : dur[1]} ${({ ngay: "ngày", hom: "hôm", bua: "bữa", tuan: "tuần", thang: "tháng", nam: "năm" } as Record<string, string>)[dur[2]]}`;
    const love = LOVE_THEMES.has(th.id);
    // Đang nói về MỘT NGƯỜI cụ thể ("người ấy im lặng" → "2 ngày rồi") → đáp đúng chuyện với người đó, không hỏi lại "bạn đang thích ai".
    if (ctx.person && LOVEISH.has(th.id))
      return {
        text: `${capF(span)} rồi hả 😔 Từng ấy thời gian cứ phải đoán ý ${ctx.person} thì mệt thật. Nếu bạn muốn chủ động, một tin ngắn, nhẹ nhàng là đủ — không cần giải thích dài.`,
        quick: [],
        theme: prev,
        listen,
      };
    return {
      text: love
        ? `${span} là cả một chặng đường dài đó 🥺 Gắn bó từng ấy thời gian thì buồn, hụt hẫng là đương nhiên — có biết bao kỷ niệm và thói quen chung mà. ${pick(`${th.id}:ask`, th.ask)}`
        : `${capF(span)} rồi hả — kéo dài vậy chắc bạn mệt lắm 😔 ${pick(`${th.id}:ins`, th.insight)}\n\n${pick(`${th.id}:ask`, th.ask)}`,
      quick: [],
      theme: prev,
      listen,
    };
  }
  // Chi tiết ngắn → nhắc lại cho người dùng thấy Lomi đang nghe đúng chuyện, rồi đi tiếp chuyện đang nói.
  if (detailOnly && th) return ctx.mirror ? follow(n, th, prev, listen, depth, lastText, story, ctx) : { text: `À, ${echo(text)} hả 🤔 ${pick(`${th.id}:ins`, th.insight)}\n\n${pick(`${th.id}:ask`, th.ask)}`, quick: [], theme: prev, listen };
  if (adviceAsked || (DUNNO_RE.test(` ${n} `) && !th))
    return {
      text: `${story ? `Về chuyện “${story}”, ` : ""}Lomi gợi ý vài điều nha:\n• ${pick("gadv", byId("sad")!.advice)}\n• Viết ra điều đang làm bạn bận lòng, rồi chia nhỏ xem phần nào mình làm được ngay.\n• Cho mình nghỉ ngơi đủ trước khi quyết định chuyện lớn.`,
      quick: chipsFor(th),
      theme: prev,
    };
  // 20/10 (audit): đang nói chuyện tình cảm — sợ một kết cục / lo xa "nếu… thì sao" → đáp đúng nỗi lo đó (trước đây: "chưa bắt chắc ý bạn").
  if (th && (LOVE_THEMES.has(th.id) || LOVEISH.has(th.id)) && !t) {
    const who = ctx.person ?? "người ấy";
    if (DOOM_RE.test(` ${n} `))
      return {
        text: `Chưa ai nói trước được đâu bạn 😔 Lomi không đoán được lòng ${who} — điều ${who} đang nghĩ chỉ ${who} mới nói được, và một giai đoạn khó khăn chưa phải là câu trả lời cuối cùng.\n\nĐiều bạn giữ được lúc này là cách mình đi qua nó: đừng tự kết luận thay ${who}, lo cho bản thân trước, rồi khi hai người nói chuyện được thì hỏi thẳng nhau. Lúc này điều gì làm bạn sợ nhất?`,
        quick: [],
        theme: prev,
        listen,
      };
    if (IF_RE.test(n))
      return {
        text: `Nghĩ tới cảnh đó thôi đã thấy nhói rồi ha 😔 Nếu chuyện đó xảy ra thật thì buồn là đương nhiên — nhưng nó không nói lên giá trị của bạn, và cảm giác đó rồi sẽ dịu đi.\n\nGiờ mình chưa biết chắc chuyện gì sẽ tới, nên đừng để nỗi sợ về điều chưa xảy ra lấy hết sức của bạn nha. Điều bạn lo nhất trong chuyện đó là gì?`,
        quick: [],
        theme: prev,
        listen,
      };
  }
  // Hỏi một điều Lomi không biết (không khớp chủ đề nào) → nói thật, không đáp đại cho có.
  if (!t && !NO_RE.test(n) && !YES_RE.test(n) && ((ctx.ask && !emotionOf(n)) || VN(/\?|\b(là gì|nghĩa là|hiểu .* không|biết .* không|có biết)\b/).test(`${text} ${n} `)))
    return {
      text: pick("unk", [
        "Ừa, Lomi nghe nè. Bạn nói thêm một chút để Lomi bắt đúng ý nha.",
        "Lomi chưa bắt chắc ý bạn. Bạn đang hỏi về chuyện nào — nói rõ tên chuyện đó giúp Lomi nha.",
      ]),
      quick: [],
      theme: prev,
      listen,
    };
  const out = follow(n, th, prev, listen, depth, lastText, story, ctx, !!t);
  // Đang "chỉ nghe" từ đầu (chưa rõ chuyện gì) mà câu này cho biết chuyện gì → nhớ chủ đề đó (vẫn không khuyên), để lúc người dùng xin lời khuyên thì có lời khuyên đúng chuyện.
  return listen && t && prev === "open" && !GENERIC.has(t.id) ? { ...out, theme: t.id } : out;
}

/**
 * KỂ TIẾP (10/10) — đáp bám nội dung:
 *   1. nhắc lại đúng điều vừa nghe (hoặc gọi tên cảm xúc người dùng vừa nói ra);
 *   2. xoay kiểu đi tiếp theo lượt: một góc nhìn → một câu hỏi CỤ THỂ → một bước nhỏ / chỉ ở bên — không phải lượt nào cũng hỏi,
 *      và không hỏi dồn khi lượt trước Lomi vừa hỏi;
 *   3. kể được vài ý rồi thì TÓM LẠI các ý đó và hỏi bạn cần gợi ý hay chỉ cần người nghe;
 *   4. không dùng lại câu đã nói trong mấy tin gần đây. Mấy câu "đang nghe" chung chung chỉ là phương án cuối, không dùng hai lượt liền.
 */
function follow(n: string, th: Theme | undefined, prev: string, listen: boolean, depth: number, lastText: string, story: string, ctx: HeartCtx, newTheme = false): HeartReply {
  const recent = ctx.recent ?? (lastText ? [lastText] : []);
  const lowR = recent.map((r) => r.toLowerCase());
  const said = (x: string) => lowR.some((r) => r.includes(x.toLowerCase()) || (!!ctx.say && r.includes(ctx.say(x).toLowerCase())));
  // Chọn câu CHƯA nói; trong số đó ưu tiên câu có chung từ với điều người dùng vừa kể ("sợ làm phiền" → câu nói về "không phiền").
  //   (so chữ CÓ DẤU: "hàng" trong "nợ ngân hàng" không phải "hẵng" trong "rồi hẵng phản hồi".)
  const keyWords = (x: string) => x.normalize("NFC").toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 4 && !STOP.has(normalizeVi(w)));
  const mine = new Set(keyWords(ctx.mirror ?? ""));
  const fresh = (key: string, arr: string[] | undefined) => {
    const pool = (arr ?? []).filter((x) => !said(x));
    if (!pool.length) return undefined;
    const near = mine.size ? pool.filter((x) => keyWords(x).some((w) => mine.has(w))) : [];
    return near.length ? near[0] : pick(key, pool);
  };
  const evCur = prev.startsWith("ev:") ? eventById(prev.slice(3)) : undefined;
  const fam: Fam | undefined = evCur ? (evCur.good ? undefined : "mishap") : th ? FAM[th.id] : undefined;
  const e = emotionOf(n);
  const m = ctx.mirror?.trim();
  const p = ctx.person && th && LOVEISH.has(th.id) ? ctx.person : undefined;
  const lastAsked = /\?\s*$/.test(lastText.trim());
  // (21/10: "vẫn chưa hết giận", "chưa đỡ" — điều tốt CHƯA tới là chuyện chưa vui, dù bộ đọc câu thấy chữ "hết giận" là tích cực)
  const notYet = VN(/\b(chưa|vẫn chưa|còn chưa) (chịu )?(hết|nguôi|bớt|đỡ|khỏi|ổn|tha thứ)\b/).test(` ${n} `);
  // (07/11: "may mà gia đình vẫn ủng hộ a", "cũng may là còn việc" — điều may giữa chuyện đang lo là tin nhẹ lòng, không đáp "hèn gì bạn lo")
  const relief = VN(/^(may mà|may là|may sao|cũng may|còn may|may quá|được cái)( |$)/).test(n);
  const good = ((ctx.val ?? 0) > 0 || relief) && !notYet;
  const bad = (ctx.val ?? 0) < 0 || notYet;
  const parts: string[] = [];

  // 3) Tóm lại khi đã kể được vài ý.
  const det = (ctx.details ?? []).filter(Boolean);
  const sumMark = "hay chỉ cần có người nghe thôi";
  //   (lượt trước Lomi vừa hỏi thì lời mời ở cuối là câu KỂ, không thêm một câu hỏi nữa — không hỏi dồn.)
  if (th && !evCur && det.length >= 4 && depth >= 5 && !said("từng đó") && !said(sumMark) && !good) {
    const list = det.slice(-4).join(", ");
    parts.push(`${capF(list)} — từng đó chuyện dồn lại thì ai mà không ${fam === "tired" ? "kiệt sức" : fam === "worry" ? "lo" : "nặng lòng"} 🥺`);
    if (!listen) parts.push(lastAsked ? "Bạn cần Lomi gợi ý gì thì cứ nói nha, còn không thì Lomi cứ ngồi đây nghe bạn." : `Bạn muốn Lomi gợi ý vài cách cho nhẹ bớt, ${sumMark}?`);
    return { text: parts.join("\n\n"), quick: chipsFor(th), theme: prev, listen };
  }

  // "thôi kệ", "bỏ đi", "ừ", "vậy thôi" sau một câu Lomi không hỏi gì → người dùng đang khép lại: đáp nhẹ, không hỏi dồn, không "kể thêm đi".
  if (!lastAsked && !e && CLOSE_RE.test(n)) {
    const soft = "Khi nào muốn nói tiếp thì cứ nhắn Lomi nha.";
    return { text: said(soft) ? "Dạ 🌿" : `Dạ 🌿 ${soft}`, quick: [], theme: prev, listen };
  }
  let reacted = false;
  // 1) Mở đầu: nhắc lại điều vừa nghe / gọi tên cảm xúc.
  if (m) {
    // Mặt buồn chỉ khi điều vừa kể là chuyện không vui; việc bình thường của chính người dùng ("tụi a mới quen", "a xin lỗi rồi") thì không.
    //   (21/10: chuyện VUI như mới quen — "tụi a đi cà phê", "nói chuyện hợp lắm" — không gắn mặt buồn.)
    const posTheme = !!th && POS_THEMES.has(th.id) && !bad && !e;
    const mark = good || posTheme ? " 😊" : ctx.neg && fam === "mishap" ? "" : bad || e || ((fam || th) && !ctx.self && !evCur?.good) ? (fam === "mishap" ? " 😩" : " 😔") : "";
    const head = `${capF(m)} hả${mark || "."}`;
    // Đã nhắc lại đúng lời người dùng thì không cần gọi tên cảm xúc thêm lần nữa; chỉ thêm một lời đáp đúng tông (không lặp câu đã nói).
    //   (câu có phủ định — "sếp không nói gì" — là chuyện KHÔNG xảy ra, chưa chắc là điều tệ → chỉ nhắc lại.)
    //   Lời đáp đó chỉ dành cho điều xảy đến với người dùng ("làm cả ngày", "vợ a không nói chuyện với a"); còn việc chính họ làm / muốn
    //   ("a xin lỗi rồi", "a muốn nghỉ") thì chỉ nhắc lại, không phán "vậy thì khó chịu thật".
    //   (trong chuyện mâu thuẫn, điều chính người dùng làm — "a quên sinh nhật cô ấy" — không đáp "ai cũng thấy bức bối".)
    const react = posTheme ? fresh("react:pos", ["Nghe dễ thương ghê.", "Thích ghê ha.", "Vậy là có tín hiệu vui rồi đó."]) : good ? "Nghe vậy cũng nhẹ được một chút ha." : fam && !p && !(ctx.neg && fam === "mishap") && (!ctx.self || (bad && fam !== "conflict")) ? fresh(`react:${fam}`, REACT[fam]) : undefined;
    // 07/11: chi tiết kể thêm chưa có lời đáp đúng tông ("a là trụ cột gia đình" sau "công ty a sắp phá sản") → nối với điều vừa kể
    //   ở lượt trước, để thấy Lomi hiểu hai chuyện chồng lên nhau ("Thêm chuyện công ty bạn sắp phá sản nữa thì bảo sao bạn lo.").
    const before = det[det.length - 1] === m ? det[det.length - 2] : det[det.length - 1];
    const tie = !react && !listen && !good && !posTheme && !e && !p && fam && fam !== "mishap" && before && before !== m && !(lowR[0] ?? "").includes("thêm chuyện")
      ? `Thêm chuyện ${before} nữa thì ${fam === "worry" ? "bảo sao bạn lo" : fam === "tired" ? "bảo sao bạn đuối" : fam === "conflict" ? "càng khó chịu hơn" : "nghe càng nặng lòng"}.`
      : undefined;
    reacted = !!react;
    if (tie) {
      parts.push(`${head} ${tie}`);
      return { text: parts.join("\n\n"), quick: chipsFor(th), theme: prev, listen };
    }
    // Chỉ nhắc lại trơ trọi mà lượt này không nói thêm gì nữa (đang "chỉ nghe") thì thêm một lời ngắn cho thấy Lomi vẫn theo kịp.
    const lone = !react && (listen || good) ? fresh("support", SUPPORT) : undefined;
    parts.push([head, react, lone].filter(Boolean).join(" "));
  } else if (e) parts.push(fresh("reflect", REFLECT.map((x) => x.replace("{e}", e))) ?? `Lomi hiểu, ${e} như vậy khó chịu lắm.`);
  else {
    // Phương án cuối: câu "đang nghe" — không dùng hai lượt liền nhau.
    const justListened = LISTEN.some((x) => said(x) && ((lowR[0] ?? "").includes(x.toLowerCase()) || (!!ctx.say && (lowR[0] ?? "").includes(ctx.say(x).toLowerCase()))));
    parts.push(
      justListened
        ? story && !lastAsked
          ? `Ừm. Trong chuyện “${story}”, điều gì làm bạn khó chịu nhất?`
          : "Ừm, Lomi hiểu."
        : (fresh("listen", LISTEN) ?? "Ừm, Lomi hiểu."),
    );
    if (!justListened || !th) return { text: parts.join("\n\n"), quick: chipsFor(th), theme: prev, listen };
  }
  if (listen || good) return { text: parts.join("\n\n"), quick: chipsFor(th), theme: prev, listen };

  // 2) Đi tiếp: xoay kiểu theo lượt.
  // Chủ đề chung chung (buồn, mệt, lo…) mà người dùng chỉ đang KỂ chi tiết, không nói ra cảm xúc → không chen bài "góc nhìn / bước nhỏ"
  // (kể "con học không tốt" mà được khuyên "hít thở 4 nhịp" là tư vấn tâm lý không ai hỏi). Chỉ nhắc lại + hỏi tiếp một ý cụ thể.
  const calmDetail = !!th && GENERIC.has(th.id) && !newTheme && !e;
  const insight = () => (p ? fresh("rel:ins", REL_INSIGHT.map((x) => x.split("{p}").join(p))) : th && !calmDetail ? fresh(`${th.id}:ins`, th.insight) : undefined);
  const step = () => (th && !p && !calmDetail ? fresh(`${th.id}:step`, th.step) : undefined);
  const ask = () => {
    if (lastAsked) return undefined; // lượt trước vừa hỏi → lượt này không hỏi dồn
    if (p) return fresh("rel:ask", REL_ASK.map((x) => x.split("{p}").join(p)));
    // Câu hỏi mở đầu của chủ đề ("Có chuyện gì làm bạn buồn vậy?") chỉ hợp lúc mới vào chuyện; sau đó hỏi một ý cụ thể để đi tiếp.
    //   (câu mở đầu đã nói rõ bao lâu — "mất ngủ nhiều tuần rồi" — thì không hỏi lại "lâu chưa?".)
    const knownDur = SPAN_RE.test(normalizeVi(story));
    const opening = th && depth <= 2 && !GENERIC.has(th.id) ? fresh(`${th.id}:ask`, knownDur ? th.ask.filter((x) => !VR(/lâu chưa|bao lâu|từ khi nào|lâu rồi/).test(x)) : th.ask) : undefined;
    const upcoming = VR(/(^| )(sắp|sẽ|chuẩn bị|tính|định|sap|se|chuan bi)( |$)/).test(m ?? "");
    //   (vừa kể người kia phản ứng thế nào — "cô ấy vẫn không nói gì" — thì không hỏi lại "bên kia phản ứng sao".)
    const toldReact = VR(/(không nói gì|im lặng|không trả lời|không thèm|bảo là|nói là|kêu là|chửi|la |mắng)/).test(m ?? "");
    const prog = fam ? PROGRESS[fam].filter((x) => !(toldReact && VR(/phản ứng/).test(x))) : undefined;
    return opening ?? (prog ? fresh(`prog:${fam}`, prog) : undefined) ?? fresh("prog:any", upcoming ? PROGRESS.any.filter((x) => !VR(/sau đó/).test(x)) : PROGRESS.any);
  };
  // Ý có CHUNG TỪ với điều vừa kể thì dùng ngay (đó là đáp đúng nội dung); còn lại xoay theo lượt và dè dặt với "bài học chung":
  //   lượt 1 hỏi tiếp một ý cụ thể · lượt 2 chỉ ghi nhận (có nói ra cảm xúc thì thêm một góc nhìn) · lượt 3 một bước nhỏ / góc nhìn.
  const nearOf = (arr: string[] | undefined) => (mine.size ? (arr ?? []).filter((x) => !said(x) && keyWords(x).some((w) => mine.has(w)))[0] : undefined);
  const relevant = p ? nearOf(REL_INSIGHT.map((x) => x.split("{p}").join(p))) : th && !calmDetail ? (nearOf(th.insight) ?? nearOf(th.step)) : undefined;
  const k = depth % 3;
  //   Người dùng CHỈ ĐANG KỂ (không nói ra cảm xúc) thì Lomi nghe: nhắc lại, thỉnh thoảng hỏi tiếp một ý — không chen lời khuyên không ai hỏi
  //   (lời khuyên có khi người dùng xin, hoặc khi Lomi tóm lại và mời). Có nói ra cảm xúc thì mới thêm một góc nhìn / bước nhỏ.
  const space = p && SPACE_RE.test(` ${n} `) ? fresh("rel:space", REL_SPACE.map((x) => x.split("{P}").join(capF(p)).split("{p}").join(p))) : undefined;
  // (21/10) ý riêng của chủ đề khớp đúng câu vừa kể → dùng luôn (vd đang cãi nhau: "đã xin lỗi rồi mà vẫn chưa hết giận").
  //   (chỉ ý khớp ĐẦU TIÊN — ý đó vừa nói rồi thì thôi, không rơi xuống một ý khác chung chung hơn)
  const hintM = th?.hint?.find(([re]) => re.test(` ${n} `));
  const hintF = hintM && !said(hintM[1]) ? hintM[1] : undefined;
  const extra = space ?? hintF ?? relevant ?? (e || p ? (k === 0 && !p ? (step() ?? insight()) : (insight() ?? ask())) : k === 1 || (k === 2 && !reacted) ? ask() : undefined);
  const added = !!extra;
  if (extra) parts.push(extra);
  // Chỉ nhắc lại trơ trọi thì cụt quá → thêm một lời ngắn cho thấy Lomi vẫn theo kịp (không lặp câu vừa dùng).
  if (!added && m && parts.length === 1 && !reacted) {
    const s = fresh("support", SUPPORT);
    if (s) parts[0] = `${parts[0]} ${s}`;
  }
  if (th?.heavy && e && depth >= 3 && depth % 3 === 0 && !said(PRO)) parts.push(PRO);
  return { text: parts.join("\n\n"), quick: chipsFor(th), theme: prev, listen };
}
const CLOSE_RE = VN(/^(không|ko|hông|hong|không có|thôi|thôi kệ|kệ đi|kệ nó|kệ|bỏ đi|thôi bỏ đi|thôi bỏ qua|bỏ qua đi|không sao|không có gì|vậy thôi|thế thôi|vậy đó|ừ|u|uh|ừh|um|ừm|uhm|ừhm|ok|oke|okie|dạ|vâng|ủa)( (nha|nhé|nhe|à|ạ|a|đi|em|e|lomi|vậy|thôi))*$/);
const SUPPORT = ["Lomi hiểu.", "Ra là vậy."];
// Chủ đề tâm sự mang tin VUI (đang mới quen, có người để ý) — nhắc lại câu kể không gắn mặt buồn, đáp vui lây.
const POS_THEMES = new Set(["newlove"]);
const STOP = new Set("khong nhung nhieu duoc nguoi minh chuyen muon dang thoi cung nhau biet nghe thay luon chua".split(" "));

/** Kể tiếp một chuyện đời thường không vui (kẹt xe, mắc mưa…) bằng một mẩu ngắn không khớp bài nào → đáp bám nội dung, đúng tông. */
function earlyAsk(n: string, prev: string, depth: number): HeartReply | null {
  if (!((prev === "love" || prev === "open") && depth <= 2 && VN(/\b(có nên|nên) (tiếp tục|chia tay|dừng lại|buông|ở lại|quay lại)( hay không| không| nữa không)?\b/).test(` ${n} `))) return null;
  return {
    text: "Chuyện này quan trọng nên Lomi không muốn trả lời đại khi chưa hiểu chuyện của bạn 🙏\n\nBạn kể Lomi nghe chút nha: hai người đang gặp chuyện gì, và điều gì làm bạn phân vân muốn dừng lại? Lomi sẽ cùng bạn nhìn rõ hơn — còn quyết định thì vẫn là của bạn.",
    quick: [],
    theme: "stayorgo",
  };
}
export function heartFollow(text: string, prev: string, listen: boolean, depth: number, lastText = "", story = "", ctx: HeartCtx = {}): HeartReply {
  const ea = earlyAsk(normStrict(text, HEART), prev, depth);
  if (ea) return ea;
  return follow(normStrict(text, HEART), byId(prev), prev, listen, depth, lastText, story, ctx);
}

/** Chủ đề tâm sự khớp với câu (để biết câu này là chuyện cụ thể hay chỉ là cảm xúc chung). */
// 21/10 (QA V3): từ mượn không dấu ("anh là gay", "mình là les") — so trên câu gốc còn dấu, vì khi bỏ dấu "gay" trùng "gây / gầy".
const RAW_LGBT = /(^|[\s,.])(là|mình là|anh là|em là|tôi là|tui là|tớ là|bị nói là) (gay|les|lesbian|bisexual|queer)(?![\p{L}])|(^|[\s,.])(lgbt|lgbtq\+?)(?![\p{L}])/iu;
function rawTheme(text: string): Theme | undefined {
  return RAW_LGBT.test(text.normalize("NFC")) ? byId("lgbt") : undefined;
}
/** 21/11 (bộ 50 đoạn — tâm sự kể dần 4 lượt rồi hỏi "giờ mình nên làm gì"): đọc CẢ MẠCH chuyện người dùng đã kể để chọn đúng chủ đề,
 *  rồi trả lời theo chủ đề đó (trước: câu hỏi cuối bị đáp chung chung "Bạn đang phân vân chuyện gì nè?" hoặc lệch chủ đề). */
export function threadAdvice(turns: string[]): HeartReply | null {
  const all = turns.join(". ");
  const n = normStrict(all, HEART);
  if (!n) return null;
  const has = (re: RegExp) => VN(re).test(` ${n} `);
  // Người dùng là người ĐI VAY (chủ đề debtfriend viết cho người cho vay) / người thân (không phải mình) nghiện game → lời riêng.
  if (has(/\b(mình|mk|tôi|tui|em|tớ|t) (có |đã |lỡ )?(mượn|vay|nợ)\b/) && has(/\b(bạn|bạn thân|người quen)\b/))
    return { text: "Mượn tiền chưa trả kịp mà thấy bạn bắt đầu tránh mặt thì áy náy lắm, Lomi hiểu 😔 Việc bạn muốn chủ động nói chuyện là điều tốt nhất có thể làm lúc này.\n\nLomi gợi ý vầy nha:\n• **Nhắn trước, đừng đợi bạn đòi**: “Mình biết đã quá hẹn lâu rồi, mình xin lỗi vì để bạn phải chờ.”\n• **Nói thật hoàn cảnh**, ngắn gọn, không viện cớ dài dòng\n• **Đưa kế hoạch cụ thể**: trả trước một phần (dù ít), phần còn lại chia mỗi tháng bao nhiêu, ngày nào — và giữ đúng hẹn\n• Ghi lại bằng tin nhắn cho rõ ràng, để bạn yên tâm\n• Cảm ơn bạn đã tin và giúp mình lúc khó\n\nTình bạn thường không mất vì nợ, mà mất vì im lặng. Bạn muốn Lomi giúp soạn thử tin nhắn đầu tiên không?", theme: "debtfriend", quick: [] };
  if (has(/\b(em trai|em gái|anh trai|chị gái|con trai|con gái)\b/) && has(/\b(chơi game|nạp (tiền|thẻ)( vào)? game|nghiện game)\b/) && !has(/\b(mình|mk|tôi|tui|anh|a) (nghiện|chơi game|chơi)\b/))
    return { text: "Thấy người thân chìm vào game tới mức bán đồ, giấu gia đình thì lo và bực là dễ hiểu lắm 😔\n\nLomi gợi ý vầy nha:\n• **Chọn lúc bình tĩnh, nói riêng**, đừng mở đầu bằng trách móc hay chuyện cái xe — kiểu “Dạo này chị thấy em ít nói, em có ổn không?”\n• **Hỏi để hiểu**: vì sao nghỉ học, game đang giúp em quên chuyện gì (chán, áp lực, mất phương hướng)\n• **Nói rõ điều mình lo** bằng “chị lo / chị sợ” thay vì “em lúc nào cũng…”\n• Khi em đã chịu nói: hỏi rõ **đã nạp bao nhiêu, có đang nợ ai không** — rồi **cùng em** thống nhất tạm để người nhà giữ thẻ, giấy tờ xe một thời gian (em đồng ý thì mới bền, ép quá em sẽ giấu kỹ hơn)\n• Gợi ý **một việc nhỏ thay thế** có lịch rõ: đi làm thêm, học nghề ngắn hạn\n• Nếu em không kiểm soát được việc chơi, bỏ ăn ngủ, cáu gắt nhiều → nên tìm **chuyên gia tâm lý** cùng em\n\nCâu mở đầu thử nè: “Chị không định la em đâu. Chị nghe chuyện cái xe, chị lo cho em hơn là tiếc cái xe. Dạo này em thấy sao, có chuyện gì làm em mệt không?”", theme: "family", quick: [] };
  // #3: người dùng LÀ cha / mẹ của bé (chủ đề minorrel viết cho người ngoài — "báo ba mẹ em biết" thì sai vai)
  if (has(/\bcon (gái|trai) (mình|mk|em|tôi|tui|tớ|t)\b|\b(hai|2) (mẹ|ba|bố) con\b/) && has(/\b(người lớn hơn|lớn hơn (khá )?nhiều tuổi|người lạ|đàn ông|ông chú)\b/)) {
    const pv = has(/\b(mẹ con|là mẹ|làm mẹ)\b/) ? "mẹ" : has(/\b(ba con|bố con|là ba|là bố)\b/) ? (has(/\bbố\b/) ? "bố" : "ba") : "mẹ";
    return { text: ("Bạn lo là đúng — con tuổi này nhắn với người lớn hơn nhiều tuổi là chuyện cha mẹ cần để tâm, mà cũng phải đi khéo để con không đóng cửa hơn 🤍\n\nLomi gợi ý vầy nha:\n• **Chọn lúc cả hai bình tĩnh**, nói riêng, mở đầu bằng lo lắng chứ không tra hỏi: “Mẹ không định la con. Hôm qua mẹ hỏi gắt quá, mẹ xin lỗi. Mẹ chỉ lo vì người đó lớn hơn con nhiều.”\n• **Hỏi để nghe**: con quen người đó ở đâu, hai người hay nói chuyện gì — nghe hết rồi mới nói, đừng chê bai người kia ngay (dễ làm con bênh và giấu kỹ hơn)\n• **Nói rõ giới hạn an toàn**, ít mà chắc: không gặp riêng người quen qua mạng, không gửi ảnh riêng tư, ai bảo con giữ bí mật với mẹ là dấu hiệu không ổn\n• **Giữ kênh mở**: “Có gì làm con khó chịu hay sợ, con nói mẹ, mẹ sẽ không mắng.” — và giữ lời khi con kể\n• Để ý dấu hiệu đáng lo: người đó tặng quà / tiền, xin ảnh nhạy cảm, rủ gặp riêng, xúi con giấu cha mẹ\n• Nghi con bị dụ dỗ, đe doạ hay xâm hại: gọi tổng đài bảo vệ trẻ em **111** (miễn phí, 24/7) hoặc báo công an **113**, giữ lại tin nhắn làm bằng chứng\n\nCon cần thấy mẹ là chỗ an toàn nhất để kể, hơn là người kiểm tra điện thoại 💚").replace(/\bmẹ\b/g, pv).replace(/\bMẹ\b/g, pv[0].toUpperCase() + pv.slice(1)), theme: "minorrel", quick: [] };
  }
  const askWho = has(/\b(nói (chuyện )?với ai|ai trước|với (chồng|vợ|ck|vk) hay|hay (mẹ chồng|mẹ vợ|bố chồng|bố vợ))\b/);
  // #1: mẹ chồng / nhà chồng lấn ranh giới, chồng bảo "nhịn" — hỏi nói với ai trước
  if (has(/\b(mẹ chồng|mẹ vợ|bố chồng|bố vợ|ba chồng|ba vợ|nhà chồng|nhà vợ)\b/) && (askWho || has(/\b(nhịn|phòng (vợ chồng|riêng)|tự ý)\b/)))
    return { text: "Phòng riêng của hai vợ chồng mà bị tự ý vào sắp xếp, chồng lại chỉ bảo nhịn — vậy thì ấm ức là phải 😔\n\nLomi nghĩ nên **nói với chồng trước**, riêng hai người, lúc cả hai bình tĩnh:\n• Nói rõ **chuyện cụ thể** chứ không phải chê mẹ: “Em không thoải mái khi đồ trong phòng mình bị sắp lại mà em không biết. Em cần anh hiểu và đứng cùng em chuyện này.”\n• **Cùng thống nhất một điều nhỏ** muốn đề nghị (vd mẹ gõ cửa / hỏi trước khi vào phòng) — đừng gom hết mọi chuyện một lần\n• **Để chồng là người mở lời với mẹ**, hoặc cả hai cùng nói nhẹ nhàng: “Tụi con muốn tự dọn phòng mình, mẹ cứ để tụi con lo nha mẹ.” Con ruột nói thường đỡ căng hơn con dâu nói một mình\n• Nếu chồng vẫn gạt đi, nói tiếp lần nữa bằng **cảm giác của mình** (“em thấy mình không có chỗ riêng”) thay vì đúng – sai\n\nNói với mẹ chồng trước khi chồng chưa cùng phe thì dễ thành bạn đứng một mình, nên mình đi từng bước nha 💚", theme: "family", quick: [] };
  // #5: chăm người thân nằm một chỗ, anh chị em từ chối phụ
  if (has(/\b(chăm (ba|bố|mẹ|má|ông|bà)|nằm một chỗ|liệt giường|tai biến)\b/) && has(/\b(anh chị em|anh chị|các anh|các chị|em (trai|gái) (mình )?(ở xa|bận))\b/) && has(/\b(bận|ở xa|không (chịu|phụ|giúp)|từ chối)\b/))
    return { text: "Hai năm chăm ba nằm một chỗ, vừa đi làm, anh chị em lại hay bảo bận — kiệt sức như vậy là rất thật, không phải bạn yếu đâu 🤍\n\nLomi gợi ý vầy nha:\n• **Nhờ cụ thể, có lịch** thay vì “phụ chị với”: liệt kê việc (tiền thuốc, tã, công thuê người, ngày cuối tuần) rồi đề nghị mỗi người nhận **một phần rõ ràng** — người ở xa không về được thì **góp tiền** thuê người chăm vài buổi / tuần\n• **Thuê người chăm theo giờ** hoặc nhờ người quen tin cậy một vài buổi để bạn có ngày nghỉ thật sự\n• Hỏi **bác sĩ / trạm y tế phường** về chăm sóc tại nhà, phục hồi chức năng, hội người chăm bệnh nhân tai biến — có nơi có điều dưỡng tới nhà\n• Giữ cho mình **một khoảng nghỉ cố định** mỗi tuần, ngủ đủ; mệt không phải là có lỗi\n• Thấy mình buồn bã, mất ngủ, cáu gắt kéo dài vài tuần → nói chuyện với **chuyên gia tâm lý**, người chăm bệnh lâu dễ bị kiệt sức lắm\n\nCó thể nhắn anh chị em kiểu: “Em chăm ba hai năm rồi, giờ em đuối thật. Mỗi tháng mình chia vầy được không: …” — có con số, có việc, người ta khó né hơn.", theme: "caregiver", quick: [] };
  // #6: em / anh chị lấy tiền của ba mẹ, mình đứng giữa
  if (has(/\b(lấy tiền|lấy trộm|tiền tiết kiệm|mượn tạm)\b/) && has(/\b(em gái|em trai|anh trai|chị gái)\b/) && has(/\b(mẹ|ba|bố|má)\b/))
    return { text: "Thấy mẹ khóc, em thì nói “mượn tạm” mà chưa biết khi nào trả — bạn đứng giữa chắc rối lắm 😔\n\nLomi nghĩ bạn **nên đứng ra làm cầu nối**, nhưng **không quyết thay** hai mẹ con:\n• **Nói riêng với em trước**, bình tĩnh, không mắng: “Mẹ buồn không chỉ vì tiền mà vì em lấy không nói. Em tính trả mẹ thế nào?” — giúp em nghĩ ra **số tiền trả mỗi tháng, bắt đầu từ khi nào** — để em tự đề xuất trước, vì em hiểu khả năng của mình nhất\n• **Hỏi mẹ muốn gì**: mẹ cần lấy lại tiền gấp, hay cần em xin lỗi đàng hoàng trước\n• Rồi **ngồi cả ba người**, để em tự xin lỗi và tự nói kế hoạch trả; bạn chỉ giữ cho cuộc nói chuyện đừng thành cãi nhau\n• Ghi kế hoạch trả ra (tin nhắn cũng được) để mẹ yên tâm\n• **Đừng tự bỏ tiền trả thay** nếu chưa bàn — dễ thành em không thấy trách nhiệm, còn bạn thì gánh mãi\n\nTiền thì trả dần được, quan trọng là lòng tin của mẹ được nối lại 💚", theme: "family", quick: [] };
  // #7: họ hàng đem chuyện hiếm muộn / con cái ra đùa
  if (has(/\b(hiếm muộn|chưa có con|chuyện con cái|vô sinh|sinh con)\b/) && has(/\b(đùa|chọc|trêu|nói vui|đem chuyện|lôi chuyện)\b/))
    return { text: "Chuyện hiếm muộn đã đủ đau rồi, bị đem ra đùa trước cả họ thì không phải “nói vui” nữa đâu — vợ bạn khóc là dễ hiểu lắm 😔\n\nLần tới bác nói, bạn có thể **nói ngắn, rõ, bình tĩnh** (không cần cãi tay đôi):\n• “Dạ chuyện con cái là chuyện riêng của vợ chồng con, **con mong bác đừng nhắc hay đùa chuyện này nữa** ạ.”\n• Nếu bác vẫn nói tiếp: “Tụi con không thấy vui với chuyện này. Mình nói chuyện khác nha bác.” — rồi **đổi chủ đề hoặc đưa vợ ra chỗ khác**\n\nTrước buổi họp mặt:\n• **Bàn với vợ trước** cách hai người phản ứng, để vợ biết bạn sẽ lên tiếng thay, vợ không phải tự chịu\n• **Nói riêng với ba mẹ**: “Mỗi lần vậy vợ con về khóc. Con mong ba mẹ nói giúp với bác một tiếng.” — người cùng vai vế nói thường hiệu quả hơn\n• Nhắc rồi mà bác vẫn tiếp tục thì **xin phép về trước** — đứng cạnh vợ, ra về sớm — bảo vệ vợ quan trọng hơn giữ không khí\n\nHai bạn đang đi qua chuyện khó, cần nhau nhất lúc này 💚", theme: "family", quick: [] };
  // #8: mang ơn người từng giúp, giờ bị nhờ vả / vay tiền liên tục
  if (has(/\b(giúp (mình|mk|em|tôi|tui) (rất nhiều|nhiều|lúc khó)|ngày xưa (cô|chú|bác|chị|anh) giúp|mắc nợ (tình cảm|ân tình)|vô ơn)\b/) && has(/\b(từ chối|nhờ|vay|trông cháu|mượn)\b/))
    return { text: "Biết ơn người từng giúp mình là tốt, nhưng **biết ơn không có nghĩa là phải nhận lời mọi lần** — từ chối một việc không xoá đi chuyện bạn quý cô ấy 🤍\n\nLomi gợi ý vầy nha:\n• **Tách từng việc**, đừng gộp thành “từ chối cô”: trông cháu thì nhận được lúc rảnh, còn vay tiền thì tuỳ khả năng — bạn có quyền nói khác nhau cho từng chuyện\n• **Trông cháu**: “Dạ hôm nay con kẹt việc nên không trông bé được, cuối tuần con rảnh thì con phụ cô nha.” — từ chối ngay, kèm lúc mình làm được (nếu muốn)\n• **Vay tiền**: “Dạ dạo này con cũng đang kẹt tiền, con không cho mượn được, con ngại lắm nhưng phải nói thật với cô.” — ngắn, không cần giải thích dài\n• Cô nhắc chuyện ngày xưa: “Dạ con nhớ hết, con biết ơn cô thật lòng. Nhưng chuyện này thì con không làm được, mong cô thông cảm.” — lặp lại nhẹ nhàng, không cãi\n• Muốn trả ơn thì **trả theo cách mình chọn** (thăm hỏi, phụ lúc cô ốm, quà dịp lễ) — không phải đáp ứng mọi lời nhờ\n\nCô có thể chưa vui ngay, nhưng bạn vẫn có quyền giữ giới hạn của mình; còn nếu lần nào từ chối cũng bị trách, đó là áp lực chứ không còn là tình nghĩa nữa.", theme: "boundary", quick: [] };
  const id =
    has(/\b(\d{2} tuổi|con gái|con trai|tuổi dậy thì|con (mình|em|tôi|mk))\b/) && has(/\b(người lớn hơn|lớn hơn (khá )?nhiều tuổi|người lạ|đàn ông|ông chú)\b/) ? "minorrel"
    : has(/\b(mượn tiền|vay tiền|nợ tiền|chưa trả (tiền|nợ)|hứa (\S+ ){0,3}trả)\b/) && has(/\b(bạn|bạn thân|người quen)\b/) ? "debtfriend"
    : has(/\b(nói xấu|đồn|kể với mọi người|bịa chuyện|hỏi móc|nói sau lưng)\b/) ? "gossip"
    : has(/\b(chăm (ba|bố|mẹ|má|ông|bà|người bệnh|chồng|vợ)|nằm một chỗ|liệt giường|tai biến)\b/) ? "caregiver"
    : has(/\b(gửi tiền về|tiền (sinh hoạt|chung|bạc)|tiền của (vợ|chồng|vk|ck))\b/) && has(/\b(vợ|chồng|vk|ck|hai vợ chồng)\b/) ? "couplemoney"
    : has(/\b(từ chối|nhờ (vả|trông|giữ)|vay tiền|mắc nợ (tình cảm|ân tình)|vô ơn)\b/) ? "boundary"
    : has(/\b(đem chuyện|lôi chuyện|đùa (về|trước mặt)|chọc|trêu)\b/) && has(/\b(họ hàng|bác|chú|cô|dì|người lớn)\b/) ? "boundary"
    : has(/\b(lấy tiền|lấy trộm|tiền tiết kiệm)\b/) && has(/\b(em gái|em trai|anh trai|chị gái|mẹ|ba)\b/) ? "family"
    : has(/\b(con (gái|trai)|tuổi dậy thì|không nghe lời|khoá cửa phòng|khóa cửa phòng)\b/) ? "parenting"
    : undefined; // chỉ dùng khi mạch chuyện có dấu hiệu RÕ — còn lại để luồng tâm sự sẵn có lo (đã đúng mạch trong đa số ca)
  const t = id ? byId(id) : undefined;
  if (!t) return null;
  return themeReply(t, n, true);
}

export function heartThemeOf(text: string): string | undefined {
  text = maskDizzy(offSenseMask(text, "life")); // 06/12: chữ nhiều nghĩa (lib/viSense) — "thuê người QUẢN LÝ quán" không phải chuyện với sếp
  // 06/12 (vòng 8): câu nhờ NẤU / chuẩn bị bữa (nhắc tới mẹ chồng, bố, con… chỉ là người ăn) mà không kể cảm xúc → không phải chuyện tâm sự
  if (VN(/\b(nấu|nồi lẩu|nước dùng|chế biến|thực đơn|làm bánh|chuẩn bị (bữa|món|đồ ăn))\b/).test(` ${normalizeVi(text)} `) && !VN(/\b(buồn|tủi|giận|cãi|chán|áp lực|khó chịu|stress|bực|ghét|khóc|mệt mỏi|chê|trách|so sánh|không (vừa ý|hài lòng))\b/).test(` ${normalizeVi(text)} `)) return undefined;
  const id = (rawTheme(text) ?? themeOf(normStrict(text, HEART)))?.id;
  // 06/12: chủ đề chỉ có trong phần người dùng CHỐI ("không mất ngủ, vẫn ngủ đủ tám tiếng", "không ghen nhưng…") → đọc lại trên phần còn lại
  //   (chủ đề ưu tiên FIRST vẫn xét trên câu gốc — nhiều chủ đề cần chính chữ phủ định)
  if (!id || FIRST.includes(id)) return id;
  const d = dropNegated(text);
  if (d === text) return id;
  const t = byId(id);
  const nd = ` ${normStrict(d, HEART)} `;
  if (t && !t.re.test(nd) && !rawTheme(d)) return (themeOf(normStrict(d, HEART)))?.id;
  return id;
}

/** 23/10 (QA V7): đang tâm sự chủ đề `themeId` mà người dùng XIN CÁCH LÀM ("không biết bắt đầu từ đâu", "làm sao bỏ") →
 *  ý riêng của đúng chủ đề đó (nếu có), để không bị lớp nhắc lại câu bắt mất. null nếu không có ý riêng khớp. */
/** Câu kể có trúng một ý riêng của chủ đề không (để lớp nghe kể nhường cho lớp tâm sự khi đã có lời đáp đúng chuyện). */
export function heartHintMatches(themeId: string | undefined, text: string): boolean {
  const t = themeId ? byId(themeId) : undefined;
  const n = normalizeVi(text);
  return !!t?.hint?.some(([re]) => re.test(` ${n} `));
}
export function heartAdviceHint(themeId: string | undefined, text: string): string | null {
  const t = themeId ? byId(themeId) : undefined;
  if (!t) return null;
  // (so trên câu đã chuẩn hoá thường: bộ đọc tâm sự bỏ phần bị phủ định — "mà KHÔNG BIẾT bắt đầu từ đâu" — nên mất đúng chỗ đang hỏi)
  const n = normalizeVi(text);
  if (!asksAdvice(n)) return null;
  return t.hint?.find(([re]) => re.test(` ${n} `))?.[1] ?? t.adviceHint?.find(([re]) => re.test(` ${n} `))?.[1] ?? null;
}

// Cùng cách đọc lời nhờ với heartStart và heartContinue. Phủ định
// lời khuyên cũng là bằng chứng người nói muốn được lắng nghe.
export function supportMode(text: string) {
  const n = normStrict(text, HEART);
  if (LISTEN_RE.test(" " + n + " ")) return "listen";
  if (comfortAsk(text)) return "comfort";
  if (asksAdvice(n)) return "advice";
}

// Chỉ gọi sau khi bộ chọn đã xác nhận người dùng đổi cách muốn được hỗ trợ.
// Giữ chủ đề và dữ kiện cũ, không đưa lại các lời khuyên đã dùng gần đây.
export function supportReply(mode: import("./viSupport").SupportRequest["mode"], text: string,
  theme: string, recent: string[], story?: string): HeartReply | undefined {
  const said = (line: string) => recent.some(previous => previous.includes(line.slice(0,40)));
  if (mode === "comfort") return comfortReply(text, theme, true, [], said, story);
  if (mode === "listen") {
    const n = normStrict(text, HEART);
    const lines = [
      "Lomi nghe đây. Bạn cứ kể theo cách của mình, mình sẽ không vội đưa lời khuyên.",
      "Ừ, mình ở đây nghe bạn. Cứ từ từ, bạn muốn kể từ đâu cũng được.",
    ];
    return {theme, listen:true, quick:[], text:listenText(n) ?? lines.find(line => !said(line)) ?? pick("lonly", LISTEN)};
  }
  if (theme === "open") return {
    theme, quick:[], text:"Bạn muốn Lomi góp ý về chuyện gì? Kể mình nghe điều đang làm bạn phân vân nhé.",
  };
  const topic = byId(theme);
  if (!topic) return;
  return themeReply(topic, normStrict([story,text].filter(Boolean).join(". "), HEART), true, undefined, said);
}

// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiDeficiency — 04/12 tối (Kir gửi danh sách "thiếu vitamin X → triệu chứng Y" đọc trên mạng).
// Mỗi ý dưới đây Claude đã TỰ MỞ đọc nguồn ngày 04/12: Office of Dietary Supplements (NIH, Mỹ) — tờ thông tin cho người dùng về
// B12, B2, B6, E, magie, kali, vitamin D, sắt, omega-3; MedlinePlus (NIH) — vitamin A, C, K; NHS (Anh) — thiếu máu thiếu sắt, táo bón.
// Ý trong danh sách mạng mà nguồn KHÔNG ghi (thiếu omega-3 → đau vai gáy, thiếu E → rụng tóc / ra mồ hôi, thiếu magie → mất ngủ / lo âu,
// thiếu vitamin D → đau khớp, tóc bạc sớm do thiếu khoáng) thì Lomi nói thật là nguồn không ghi vậy — không lặp lại như sự thật.
// Nguyên tắc: triệu chứng thiếu chất thường KHÔNG đặc hiệu → muốn biết phải xét nghiệm máu; không tự uống vitamin / khoáng liều cao.
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { VN } from "@/lib/viMatch";

type Nut = { id: string; name: string; re: RegExp; signs: string; who?: string; myth?: string; src: string };

const ODS = "Office of Dietary Supplements – NIH (Mỹ)";
const NUTS: Nut[] = [
  { id: "b12", name: "vitamin B12", re: VN(/\b(b12|vitamin b12|vitamin b 12)\b/), signs: "mệt, yếu sức, da xanh xao, hồi hộp tim đập mạnh, chán ăn, sụt cân; tê hoặc châm chích tay chân, khó giữ thăng bằng, trầm buồn, lú lẫn, giảm trí nhớ; **đau rát miệng hoặc lưỡi**", who: "người lớn tuổi, người ăn chay trường, người bệnh dạ dày – ruột (viêm teo dạ dày, Crohn, celiac, đã mổ dạ dày), người dùng lâu thuốc giảm tiết acid dạ dày hoặc metformin", src: `${ODS} — Vitamin B12` },
  { id: "b2", name: "vitamin B2 (riboflavin)", re: VN(/\b(b2|vitamin b2|riboflavin)\b/), signs: "bệnh ngoài da, **lở ở hai mép miệng**, môi sưng và nứt, rụng tóc", myth: "Nguồn không ghi \"nổi mụn quanh mặt\" là dấu hiệu thiếu B2.", src: `${ODS} — Riboflavin` },
  { id: "b6", name: "vitamin B6", re: VN(/\b(b6|vitamin b6)\b/), signs: "thiếu máu, **phát ban ngứa**, môi bong vảy, nứt mép, lưỡi sưng; thiếu nặng có thể trầm buồn, lú lẫn, sức đề kháng yếu", src: `${ODS} — Vitamin B6` },
  { id: "c", name: "vitamin C", re: VN(/\b(vitamin c|vit c|vitamin c)\b/), signs: "da khô, sần, bong vảy; **chảy máu chân răng**, viêm nướu; tóc khô chẻ ngọn; **dễ bầm tím**; vết thương lâu lành", myth: "Nguồn ghi da khô sần chứ không ghi cụ thể \"môi khô nứt\".", src: "MedlinePlus (NIH) — Vitamin C" },
  { id: "a", name: "vitamin A", re: VN(/\b(vitamin a|vit a)\b/), signs: "**quáng gà** (nhìn kém lúc chạng vạng / trong tối — hồi phục được), tổn thương giác mạc làm khô mắt (có thể không hồi phục), da khô sần", src: "MedlinePlus (NIH) — Vitamin A" },
  { id: "k", name: "vitamin K", re: VN(/\b(vitamin k|vit k)\b/), signs: "**dễ bầm tím, dễ chảy máu**", who: "rất hiếm ở người khoẻ — hay gặp khi ruột kém hấp thu hoặc dùng kháng sinh lâu ngày", src: "MedlinePlus (NIH) — Vitamin K" },
  { id: "e", name: "vitamin E", re: VN(/\b(vitamin e|vit e)\b/), signs: "tổn thương thần kinh – cơ làm tê tay chân, khó điều khiển cử động, yếu cơ, giảm thị lực, sức đề kháng yếu", who: "**rất hiếm ở người khoẻ** — hầu như chỉ gặp ở bệnh làm kém hấp thu chất béo", myth: "Nguồn không ghi rụng tóc hay dễ ra mồ hôi là dấu hiệu thiếu vitamin E.", src: `${ODS} — Vitamin E` },
  { id: "d", name: "vitamin D", re: VN(/\b(vitamin d|vit d)\b/), signs: "ở người lớn: **nhuyễn xương — đau xương và yếu cơ**", myth: "Nguồn ghi đau XƯƠNG, yếu cơ — không ghi đau khớp.", src: `${ODS} — Vitamin D` },
  { id: "mg", name: "magie", re: VN(/\b(magie|magiê|magnesium|ma giê)\b/), signs: "chán ăn, buồn nôn, nôn, mệt, yếu; thiếu nặng: tê, châm chích, chuột rút, co giật, thay đổi tính tình, nhịp tim không đều", myth: "Nguồn không ghi mất ngủ hay lo âu là dấu hiệu thiếu magie.", src: `${ODS} — Magnesium` },
  { id: "k+", name: "kali", re: VN(/\b(kali|potassium)\b/), signs: "táo bón, mệt, yếu cơ, người khó chịu; thiếu nặng: tiểu nhiều, đầu óc kém minh mẫn, liệt cơ, khó thở, **nhịp tim không đều** — thiếu kali nặng có thể nguy hiểm tính mạng", myth: "Nguồn ghi nhịp tim KHÔNG ĐỀU (khi thiếu nặng), không phải cứ tim đập nhanh là thiếu kali.", src: `${ODS} — Potassium` },
  { id: "fe", name: "sắt", re: VN(/\b(thiếu sắt|chất sắt|sắt)\b/), signs: "mệt, thiếu năng lượng, **hụt hơi / khó thở**, tim đập mạnh (hồi hộp), da xanh hơn bình thường, đau đầu, khó tập trung", src: "NHS (Anh) — Iron deficiency anaemia; " + `${ODS} — Iron` },
  { id: "omega3", name: "omega-3", re: VN(/\b(omega 3|omega3|omega)\b/), signs: "da sần, bong vảy, phát ban đỏ, sưng, ngứa", myth: "Nguồn không ghi đau vai gáy là dấu hiệu thiếu omega-3.", src: `${ODS} — Omega-3 Fatty Acids` },
  { id: "fiber", name: "chất xơ", re: VN(/\b(chất xơ|chất sơ)\b/), signs: "ăn thiếu chất xơ là một trong những nguyên nhân hay gặp nhất của **táo bón** — tăng chất xơ từ từ (cám, yến mạch, hạt lanh), uống đủ nước, vận động mỗi ngày", src: "NHS (Anh) — Constipation" },
];

// lời đồn hay gặp: [nhận câu, tên hiển thị, chữ (bỏ dấu) phải có trong bảng dấu hiệu thì mới tính là đúng]
const CLAIM: [RegExp, string, string[]][] = [
  [VN(/\b(đau vai gáy|vai gáy|cứng cổ|đau cổ)\b/), "đau vai gáy", ["vai gay", "co"]],
  [VN(/\b(rụng tóc|tóc rụng)\b/), "rụng tóc", ["rung toc"]],
  [VN(/\b(ra mồ hôi|đổ mồ hôi|mồ hôi)\b/), "ra nhiều mồ hôi", ["mo hoi"]],
  [VN(/\b(mất ngủ|khó ngủ|ngủ không sâu)\b/), "mất ngủ", ["mat ngu"]],
  [VN(/\b(lo âu|lo lắng|bồn chồn)\b/), "lo âu", ["lo au"]],
  [VN(/\b(tóc bạc)\b/), "tóc bạc", ["toc bac"]],
  [VN(/\b(tim đập nhanh|nhịp tim nhanh)\b/), "tim đập nhanh", ["tim dap nhanh"]],
  [VN(/\b(nhịp tim không đều|loạn nhịp)\b/), "nhịp tim không đều", ["nhip tim khong deu"]],
  [VN(/\b(mụn|mụn trứng cá|nổi mụn)\b/), "nổi mụn", ["mun"]],
  [VN(/\b(tăng cân|béo|khó giảm cân)\b/), "tăng cân", ["tang can"]],
  [VN(/\b(đau khớp|nhức khớp)\b/), "đau khớp", ["dau khop"]],
  [VN(/\b(đau xương)\b/), "đau xương", ["dau xuong"]],
  [VN(/\b(chuột rút|vọp bẻ)\b/), "chuột rút", ["chuot rut"]],
  [VN(/\b(trầm cảm|buồn chán)\b/), "trầm cảm", ["tram buon", "tram cam"]],
  [VN(/\b(da khô|khô da|bong vảy)\b/), "da khô", ["da kho", "bong vay"]],
  [VN(/\b(bầm tím|dễ bầm)\b/), "dễ bầm tím", ["bam tim"]],
  [VN(/\b(lở miệng|nhiệt miệng|loét miệng)\b/), "lở miệng", ["mieng"]],
  [VN(/\b(mệt|mệt mỏi|uể oải)\b/), "mệt mỏi", ["met"]],
  [VN(/\b(chóng mặt|tối sầm)\b/), "chóng mặt", ["chong mat"]],
  [VN(/\b(hụt hơi|khó thở|thở dốc)\b/), "hụt hơi", ["hut hoi"]],
  [VN(/\b(da xanh|xanh xao|nhợt nhạt)\b/), "da xanh", ["xanh"]],
  [VN(/\b(tê tay|tê chân|tê bì|châm chích|tê)\b/), "tê, châm chích", ["te", "cham chich"]],
  [VN(/\b(hay quên|giảm trí nhớ|lú lẫn)\b/), "hay quên", ["tri nho", "lu lan"]],
];
const SIGNS = VN(/\b(dấu hiệu|triệu chứng|biểu hiện|bị gì|bị sao|gây (ra )?gì|ra sao|làm sao biết|nhận biết|thế nào)\b/);
const WHICH = VN(/\b(có phải (là )?(do )?thiếu|do thiếu|thiếu (vitamin|vi ta min|chất|khoáng|vi chất)( gì| nào)?|vitamin gì|chất gì)\b/);
// triệu chứng → chất mà nguồn GHI là dấu hiệu thiếu (chỉ những cặp đã đối chiếu ở trên)
const SYM: [RegExp, string[]][] = [
  [VN(/\b(lở miệng|nhiệt miệng|loét miệng|đau miệng|rát miệng|đau lưỡi|rát lưỡi|lưỡi sưng)\b/), ["b12", "b6"]],
  [VN(/\b(nứt mép|lở mép|chốc mép|mép miệng|môi nứt|nứt môi|môi khô nứt)\b/), ["b2", "b6"]],
  [VN(/\b(chảy máu chân răng|chảy máu nướu|dễ bầm|bầm tím|hay bầm)\b/), ["c", "k"]],
  [VN(/\b(quáng gà|khô mắt|nhìn kém (lúc )?tối)\b/), ["a"]],
  [VN(/\b(hụt hơi|da xanh|xanh xao|hồi hộp)\b/), ["fe", "b12"]],
  [VN(/\b(tê tay|tê chân|châm chích|tê bì)\b/), ["b12"]],
  [VN(/\b(đau xương|yếu cơ)\b/), ["d"]],
  [VN(/\b(táo bón)\b/), ["fiber"]],
  [VN(/\b(phát ban|nổi ban|ngứa da)\b/), ["b6", "omega3"]],
];

/** Câu hỏi về DẤU HIỆU thiếu vitamin / khoáng chất → thẻ có nguồn; null để các lớp sẵn có trả lời (công dụng, liều, bệnh…). */
export function nutrientReply(raw: string, prev = ""): string | null {
  const n = ` ${normalizeVi(raw.normalize("NFC"))} `;
  // (dấu hiệu rối loạn ăn uống — sợ ăn, nôn ra sau ăn — lớp tâm sự / hỗ trợ trả lời, không phải thẻ vitamin)
  if (VN(/\b(sợ ăn|không dám ăn|móc họng|nôn hết ra|ghét bản thân|nhịn ăn|sợ (mập|béo|tăng cân))\b/).test(n)) return null;
  // "có cần TỰ TĂNG LIỀU (vitamin D theo đơn) vì vẫn mệt" — kể cả khi tên chất nằm ở câu trước
  const np = ` ${normalizeVi(`${prev} ${raw}`.normalize("NFC"))} `;
  if (VN(/\b(tự )?(tăng liều|uống gấp đôi|gấp đôi liều|uống thêm liều|tăng lên gấp|uống nhiều hơn (đơn|chỉ định))\b/).test(n) && VN(/\b(vitamin|sắt|canxi|kẽm|magie|omega|vi chất|khoáng chất)\b/).test(np) && !VN(/\b(quên|giảm đau|hạ sốt|kháng sinh)\b/).test(np))
    return "⚠️ **Đừng tự tăng liều** nha — liều trong đơn bác sĩ đã tính theo kết quả xét nghiệm và cơ thể bạn; uống nhiều hơn không làm khoẻ nhanh hơn mà có thể gây hại (nhiều vitamin, khoáng chất thừa sẽ tích lại gây ngộ độc).\n• Vẫn mệt sau thời gian dùng → **tái khám** để bác sĩ xem lại: có thể cần xét nghiệm lại, hoặc mệt do nguyên nhân khác\n• Có triệu chứng lạ (buồn nôn, nôn, khát nhiều, tiểu nhiều, lú lẫn) khi đang dùng → báo bác sĩ sớm";
  if (!VN(/\b(thiếu|thiếu hụt|vi chất)\b/).test(n)) return null;
  const named = NUTS.filter((x) => x.re.test(n));
  const card = (xs: Nut[]) =>
    xs
      .slice(0, 3)
      .map((x) => `🧪 **Thiếu ${x.name}** — theo ${x.src}: ${x.signs}.${x.who ? `\n• Hay gặp ở: ${x.who}.` : ""}${x.myth ? `\n• Lưu ý: ${x.myth}` : ""}`)
      .join("\n\n");
  // "thiếu B12 thì có dấu hiệu gì", "thiếu sắt bị sao"
  if (named.length && SIGNS.test(n) && !VN(/\b(có (gây|làm|bị)|gây (ra )?(mất ngủ|đau|rụng|lo))\b/).test(n)) return `${card(named)}\n\n${NOTE}`;
  // "chóng mặt, tim đập nhanh, đứng lên tối sầm… có phải thiếu sắt" — người dùng kể triệu chứng của mình / người nhà
  if (named.length && VN(/\b(có phải (là )?(do |bị )?thiếu|chắc (là )?thiếu|bị thiếu (\S+ ){0,2}(không|hả|à|ha))\b/).test(n) && !VN(/\b(nghe nói|người ta (bảo|nói)|trên mạng|mạng nói|lời đồn|bài (viết|báo)|clip)\b/).test(n)) {
    const x = named[0];
    const syms = CLAIM.filter(([re]) => re.test(n));
    const ins = syms.filter(([, , w]) => w.some((k) => normalizeVi(x.signs).includes(k))).map(([, d]) => d);
    const outs = syms.filter(([, , w]) => !w.some((k) => normalizeVi(x.signs).includes(k))).map(([, d]) => d);
    const red = VN(/\b(tối sầm|ngất|xỉu|đau ngực|khó thở nặng|lơ mơ|co giật|yếu nửa người)\b/).test(n)
      ? "🚨 Có lúc **ngất, đau ngực, khó thở nặng** thì đi cấp cứu / gọi **115** ngay; đứng lên tối sầm mắt hay chóng mặt nhiều thì nên đi khám sớm.\n\n"
      : "";
    return `${red}Lomi không chẩn đoán được qua tin nhắn — thiếu ${x.name} chỉ biết chắc khi **xét nghiệm máu**.${ins.length ? ` Trong những gì bạn kể, **${ins.join(", ")}** có nằm trong dấu hiệu thiếu ${x.name} nguồn ghi.` : ""}${outs.length ? ` **${outs.join(", ")}** thì không có trong danh sách đó — có thể do nguyên nhân khác.` : ""}\n\n${card([x])}\n\n${NOTE}`;
  }
  // "thiếu omega-3 có gây đau vai gáy không", "người ta bảo thiếu vitamin E là rụng tóc, đúng không" — kiểm LỜI ĐỒN theo đúng bảng dấu hiệu
  //   nguồn ghi: triệu chứng có trong bảng → nói có (kèm "không đặc hiệu"); không có → nói rõ nguồn không ghi, kèm dấu hiệu nguồn ghi.
  if (named.length === 1 && VN(/\b(đúng không|có đúng|thật không|chuẩn không|đáng tin|có gây|có làm|nghe nói|người ta (bảo|nói)|trên mạng|mạng nói|lời đồn|bài (viết|báo)|đọc được|clip)\b/).test(n)) {
    const x = named[0];
    const sym = CLAIM.find(([re]) => re.test(n));
    if (sym) {
      const inList = sym[2].some((w) => normalizeVi(x.signs).includes(w));
      return inList
        ? `🧪 **${sym[1]}** có nằm trong dấu hiệu thiếu ${x.name} mà ${x.src} ghi — nhưng triệu chứng này còn nhiều nguyên nhân khác, không tự kết luận được.\n\n${card([x])}\n\n${NOTE}`
        : `🧪 Theo ${x.src}, **${sym[1]}** *không* có trong các dấu hiệu thiếu ${x.name} nguồn liệt kê — nên Lomi không xác nhận được lời đồn đó. ${sym[1].replace(/^./u, (c) => c.toUpperCase())} có nhiều nguyên nhân khác, kéo dài thì nên đi khám.\n\nDấu hiệu thiếu ${x.name} nguồn có ghi: ${x.signs}.${x.who ? `\n• Hay gặp ở: ${x.who}.` : ""}\n\n${NOTE}`;
    }
  }
  // "hay lở miệng có phải thiếu vitamin không", "tóc bạc sớm do thiếu chất gì"
  if (WHICH.test(n) && !named.length) {
    if (VN(/\b(tóc bạc)\b/).test(n))
      return "🧪 **Tóc bạc sớm có phải do thiếu khoáng chất?** Lomi chưa tìm thấy nguồn y khoa đáng tin xác nhận chuyện thiếu sắt, magie, canxi hay kẽm làm tóc bạc sớm. Muốn biết có thiếu chất gì thì **xét nghiệm máu**, đừng tự uống khoáng chất liều cao.\n\n" + NOTE;
    const ids = [...new Set(SYM.filter(([re]) => re.test(n)).flatMap(([, v]) => v))];
    if (ids.length) return `Trong các nguồn y khoa Lomi đối chiếu, triệu chứng này **có nằm trong** dấu hiệu thiếu các chất dưới đây — nhưng cũng có nhiều nguyên nhân khác:\n\n${card(NUTS.filter((x) => ids.includes(x.id)))}\n\n${NOTE}`;
  }
  // "dấu hiệu thiếu vitamin", "thiếu vi chất có biểu hiện gì"
  if (!named.length && SIGNS.test(n) && VN(/\b(thiếu (vitamin|vi ta min|vi chất|khoáng chất|chất))\b/).test(n)) return OVERVIEW;
  return null;
}

/** 04/12 tối (Kir: "lồng ghép vô… nếu liên quan"): câu kể triệu chứng có trong bảng dấu hiệu thiếu chất → một dòng gợi ý nối thêm vào thẻ sức khoẻ. */
export function deficiencyHint(raw: string): string | null {
  const n = ` ${normalizeVi(raw.normalize("NFC"))} `;
  const ids = [...new Set(SYM.filter(([re]) => re.test(n)).flatMap(([, v]) => v))];
  if (!ids.length) return null;
  const names = NUTS.filter((x) => ids.includes(x.id)).map((x) => x.name);
  // (05/12 chiều: bỏ "(theo NIH / NHS)" giữa câu — lớp gọn trích dẫn đổi thành "(theo có nguồn / nguồn khác)"; nói theo hướng xét nghiệm để không
  //   nghịch với câu đầu "chưa có vitamin nào được khuyên uống thêm để chữa")
  return `💡 Nếu bị **tái đi tái lại** thì nên hỏi bác sĩ xét nghiệm máu xem có thiếu **${names.join(", ")}** không — thiếu thật mới cần bổ sung, đừng tự uống liều cao.`;
}

const NOTE =
  "⚠️ Các dấu hiệu này **không đặc hiệu** — mệt, lở miệng, rụng tóc… có rất nhiều nguyên nhân khác. Muốn biết có thiếu chất thật không thì đi khám và **xét nghiệm máu**; đừng tự uống vitamin / khoáng chất liều cao (nhiều chất thừa cũng gây hại, và có thể tương tác với thuốc đang dùng).";

const OVERVIEW = [
  "🧪 **Dấu hiệu thiếu vi chất — điều nguồn y khoa xác nhận** (NIH, NHS):",
  "• **B12**: mệt, da xanh, tê châm chích tay chân, **đau rát miệng / lưỡi**",
  "• **B2**: lở hai mép miệng, môi sưng nứt · **B6**: phát ban ngứa, nứt mép, lưỡi sưng",
  "• **Vitamin C**: chảy máu chân răng, dễ bầm tím, da khô sần, vết thương lâu lành",
  "• **Vitamin A**: quáng gà, khô mắt · **Vitamin K**: dễ bầm, dễ chảy máu (rất hiếm ở người khoẻ)",
  "• **Sắt**: mệt, hụt hơi, hồi hộp, da xanh · **Vitamin D**: đau xương, yếu cơ",
  "• **Kali** (thiếu nặng): yếu cơ, nhịp tim không đều · **Chất xơ**: táo bón",
  "",
  "❌ Mạng hay nói nhưng nguồn **không ghi**: thiếu omega-3 → đau vai gáy; thiếu vitamin E → rụng tóc, ra mồ hôi; thiếu magie → mất ngủ, lo âu; thiếu vitamin D → đau khớp; thiếu khoáng → tóc bạc sớm.",
  "",
].join("\n") + NOTE;

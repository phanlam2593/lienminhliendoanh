// 15/10 — Kir: câu trả lời sức khoẻ đọc "máy móc" vì chỗ nào cũng "NHS: …", "NIDDK khuyên …", cuối lại một dòng "📚 Nguồn …".
// Cách làm: nội dung VẪN lấy nguyên từ thẻ có nguồn, chỉ đổi cách TRÌNH BÀY —
//   • bỏ tên cơ quan ở đầu ý ("NHS: …", "Theo CDC, …", "NIDDK khuyên tránh …" → "Tránh …");
//   • dòng "📚 Nguồn …" tách khỏi lời đáp, cất theo tin (Msg.src) — ai hỏi "nguồn đâu?" thì Lomi mới đưa ra (kèm đường dẫn nếu có thẻ).
// Nguồn và ngày rà soát không mất: vẫn nằm trong thẻ, trong Msg.src và trong câu trả lời khi được hỏi.
import { VN } from "@/lib/viMatch";
import { normalizeVi } from "@/lib/lomiFaq";

// Tên cơ quan / trang nguồn hay gặp trong các ý của thẻ (phân biệt hoa thường — "WHO" không phải "who").
const PUB =
  "(?:(?:Guy's and St Thomas' NHS|NHS Healthier Together(?: \\(Wessex\\))?|NHS Every Mind Matters|NHS inform|NHS(?: \\(Anh\\)| Anh)?|NIDDK|NIAMS|NIMH|NINDS|NHLBI|NIAID|NICHD|NCCIH|NIDCD|NIDCR|NIDA|NIAAA|NEI|NIA|NCI|NIH|CDC|WHO|FDA|AAO|AAP|AAD|AAFP|ACOG|AHA|ADA|ACS|SAMHSA|USPSTF|Mayo Clinic|Mayo|MedlinePlus Magazine|MedlinePlus|StatPearls|NCBI Bookshelf|NCBI|Cleveland Clinic|Johns Hopkins|NICE|UNICEF|Bộ Y tế|(?:[Tt]ra cứu dược chất |[Tt]ra cứu dược liệu |[Tt]rang bệnh )?(?:[Nn]hà thuốc )?(?:FPT )?Long Châu|Vinmec|Tâm Anh|Hello Bacsi|Healthline|Dược thư(?: Quốc gia)?(?: Việt Nam)?)(?: \\((?:Mỹ|Hoa Kỳ|Anh|NIH, Hoa Kỳ)\\))?)";
const PUBS = `${PUB}(?:(?:, | và | lẫn | cùng |\\/)${PUB})*`;
const S = "(^|[.;:!?]\\s+|\\(|\\n(?:• )?|• )"; // đầu một ý
const CUE = "(?:nêu thêm|nêu rõ|nêu|cho biết|mô tả|ghi rõ|ghi nhận|ghi|lưu ý|nhấn mạnh|liệt kê|nói rõ|nói|định nghĩa|giải thích|thêm)";
const ADVISE = "(?:khuyến khích|khuyên|khuyến cáo|khuyến nghị|gợi ý|đề nghị|hướng dẫn)";
const WHO_TO = "(mọi người|bạn|người bệnh|người lớn|phụ nữ mang thai|cha mẹ|người chăm sóc)";
const NEG = "(?:không|đừng|tránh|hạn chế|nên|chỉ|hãy|theo)";
const IMPER = "(?:nên|không|đừng|tránh|hạn chế|hãy|cần|chỉ|giữ|bỏ|ngưng|ngừng|uống|ăn|tập|đi|gọi|dùng|cho|chọn|giảm|tăng|thay|kiểm tra|theo dõi|nghỉ|ngủ|rửa|che|đeo|tiêm|bôi|chườm)";
const NB = "(?![\\p{L}])";

const RULES: [RegExp, string | ((...a: string[]) => string)][] = [
  // 12/11 (Kir): "nếu ai hỏi nguồn thì mới nói nguồn" — bỏ luôn các cụm "theo nguồn" (không tên) trong câu chữ.
  [/\s*\((?:theo|lấy theo) nguồn\)/gu, ""],
  [/(^|[.;:!?]\s+|\n(?:• )?|• |\*\*\s*)[Tt]heo nguồn(?: tham khảo)?,\s*([a-zà-ỹđ])/gu, (_m: string, a: string, c: string) => `${a}${/^$|[.!?]\s+$|• $|\n$/u.test(a) ? c.toUpperCase() : c}`],
  [/(^|[.;!?]\s+|\n(?:• )?|• )[Tt]heo nguồn(?: tham khảo)?:\s*/gu, "$1"],
  [/ theo nguồn(?: tham khảo)?(?: của (?:từng|mỗi) (?:bệnh|thuốc|thẻ))?(?=[\s.,:;)!]|$)/gu, ""],
  [/,? theo nguồn(?: tham khảo)?,/gu, ","],
  [/\s*\(theo nguồn khác\)/gu, ""],
  // (05/12: "(theo NIH / NHS)" sau khi bỏ tên thành "(theo có nguồn / nguồn khác)" — bỏ hẳn ngoặc)
  [/\s*\(theo (?:có nguồn|nguồn khác)(?:\s*(?:\/|,|và)\s*(?:có nguồn|nguồn khác))*\)/gu, ""],
  // câu nêu cơ quan như CHỦ NGỮ của một sự kiện — đổi thành lời chung
  [new RegExp(`[Tt]hẻ này dựa trên ${PUBS}`, "gu"), "Thông tin này dựa trên nguồn nước ngoài"],
  [new RegExp(`nay ${PUBS} gọi là`, "gu"), "nay còn được gọi là"],
  [new RegExp(`(^|[.;:!?]\\s+|\\n(?:• )?|• )(?:Cả )?${PUBS} (?:đều )?(?:nói|nêu|cho biết)(?: rằng)? (?=chưa biết)`, "gu"), "$1Hiện "],
  [new RegExp(`Bệnh viện ${PUBS} dặn`, "gu"), "Bác sĩ dặn"],
  [new RegExp(`(được |đã )?${PUBS} xếp là`, "gu"), "được xếp là"],
  // "**Sỏi niệu quản** — Nhà thuốc Long Châu xếp vào nhóm bệnh: thận - tiết niệu." → "… — thuộc nhóm bệnh: thận - tiết niệu."
  [new RegExp(`${PUBS} xếp (?:bệnh này )?vào nhóm`, "gu"), "thuộc nhóm"],
  // "Theo tra cứu dược chất Long Châu, Nepafenac là: …" → "Nepafenac là: …"
  [new RegExp(`(^|[.;:!?]\\s+|\\n(?:• )?|• )[Tt]heo ${PUBS},\\s*`, "gu"), "$1\uE000"],
  // số khẩn của Anh không dùng được ở Việt Nam: "(NHS 111 ở Anh)", "(ở Anh là gọi đường dây NHS 111)", "(NHS Anh nêu gọi 111)"
  [/\s*\((?:ở Anh là |gọi )?(?:gọi )?(?:đường dây )?NHS(?: Anh)? (?:nêu gọi )?111(?: ở Anh)?\)/gu, ""],
  // (30/10) các cách ghi số 111 của Anh còn sót — người dùng ở Việt Nam không gọi được
  [/\s*\((?:NHS )?(?:nêu )?đường dây tư vấn 111 của Anh\)/gu, ""],
  [/\s*\(ở Anh là 111\)/gu, ""],
  [/ đường dây y tế 111 \(ở Anh\)/gu, " cơ sở y tế gần nhất"],
  [/; mới sinh hoặc không gọi được thì gọi 111 \(Anh\)/gu, "; không gọi được thì đến cơ sở y tế gần nhất"],
  // "(NHS)", "(theo CDC)", "(NHS, CDC)" — chú thích nguồn trong ngoặc; "(NHS Anh nêu 11h–15h)" → "(11h–15h)"
  [new RegExp(`\\s*\\((?:theo |nguồn:? )?${PUBS}\\)`, "gu"), ""],
  [new RegExp(`\\((?:theo )?${PUBS} ${CUE} `, "gu"), "("],
  // "Theo NHS, …" / "Theo NHS thì …"
  [new RegExp(`${S}[Tt]heo ${PUBS}(?:,| thì)?\\s+(?!${CUE}|:)`, "gu"), "$1\uE000"],
  // "NHS (khi nôn hoặc tiêu chảy): …" → "Khi nôn hoặc tiêu chảy: …"; "NHS (về rung nhĩ) nêu …" → "Với rung nhĩ, …"
  [new RegExp(`${S}${PUBS} \\(về ([^()]{2,40})\\) (?:${CUE}|${ADVISE})\\s+`, "gu"), "$1\uE000với $2, "],
  [new RegExp(`${S}${PUBS} \\((?:về |nói về )?([^()]{2,60})\\):\\s*`, "gu"), "$1\uE000$2: "],
  // "Mayo Clinic, đợi cấp cứu: …"
  [new RegExp(`${S}${PUBS}, (?=[a-zà-ỹđ])`, "gu"), "$1\uE000"],
  // 18/10: "CDC nêu thêm vẹm, sò điệp…" — bỏ tên cơ quan mà cắt cả động từ thì còn trơ một danh sách ("Vẹm, sò điệp…", 36 thẻ có kiểu
  //   câu này) → giữ ý "thêm" bằng lời thường: "Ngoài ra còn vẹm, sò điệp…".
  [new RegExp(`${S}(?:[Tt]heo )?${PUBS}(?: (?:cũng|còn))? nêu thêm(?: rằng)?:?\\s+`, "gu"), "$1\uE000ngoài ra còn "],
  // "NHS: …", "NHS cũng nêu: …", "MedlinePlus nêu thêm: …", "Theo MedlinePlus: …", "Mayo Clinic ghi rõ …"
  [new RegExp(`${S}(?:[Tt]heo )?${PUBS}(?: (?:cũng|còn|thì))?(?: ${CUE})?(?: rằng| là)?\\s*:\\s*`, "gu"), "$1\uE000"],
  [new RegExp(`${S}(?:[Tt]heo )?${PUBS}(?: (?:cũng|còn))? ${CUE}(?: rằng| là)?\\s+`, "gu"), "$1\uE000"],
  // "NHS gợi ý kiểu ăn Địa Trung Hải" → "Nên theo kiểu ăn Địa Trung Hải"
  [new RegExp(`${S}${PUBS}(?: (?:cũng|còn))? ${ADVISE} (kiểu|chế độ|cách ăn)`, "gu"), "$1\uE000nên theo $2"],
  [new RegExp(`(?<=[\\p{L}\\d,;)] )${PUBS}(?: (?:cũng|còn))? ${ADVISE} (kiểu|chế độ|cách ăn)`, "gu"), "nên theo $1"],
  // "NHS khuyên tránh …" → "Tránh …"; "NHS khuyên mọi người cân nhắc …" → "Mọi người nên cân nhắc …"; "khuyên ăn …" → "Nên ăn …"
  [new RegExp(`${S}${PUBS}(?: (?:cũng|còn))? ${ADVISE}(?: rằng)? ${WHO_TO} (?!${IMPER}${NB})`, "gu"), "$1\uE000$2 nên "],
  [new RegExp(`${S}${PUBS}(?: (?:cũng|còn))? ${ADVISE}(?: rằng)?(?: ${WHO_TO})?\\s+(?=${NEG}${NB})`, "gu"), "$1\uE000$2 "],
  [new RegExp(`${S}${PUBS}(?: (?:cũng|còn))? ${ADVISE}(?: rằng)?(?: ${WHO_TO})?\\s+`, "gu"), "$1\uE000$2 nên "],
  // "NHS xếp cà phê vào …" → "cà phê được xếp vào …"
  [new RegExp(`${S}${PUBS} xếp (.{2,80}?) vào `, "gu"), "$1\uE000$2 được xếp vào "],
  // "NIDDK không nêu …" → "Hướng dẫn y khoa không nêu …"
  [new RegExp(`${S}${PUBS} (không|chưa) `, "gu"), "$1\uE000hướng dẫn y khoa $2 "],
  // giữa câu
  //  "được Mayo Clinic gợi ý" → "được gợi ý", "mức NHS khuyến cáo" → "mức khuyến cáo"
  [new RegExp(`(được|do|mà|mức) ${PUBS} (${ADVISE}|${CUE})`, "gu"), "$1 $2"],
  //  "**Cà phê:** theo FDA (Mỹ), người lớn …" → "**Cà phê:** người lớn …"; "ngưỡng 140/90 của NHS" → "ngưỡng 140/90"
  [new RegExp(`(:\\**) theo ${PUBS},\\s*`, "gu"), "$1 "],
  [new RegExp(`([Ll]ời khuyên|[Hh]ướng dẫn) của ${PUBS}`, "gu"), "$1 y khoa"],
  [new RegExp(` của ${PUBS}(?=[\\s,.;:)]|$)`, "gu"), ""],
  //  "Yếu tố nguy cơ theo Mayo Clinic: …", "…, theo NHS", "theo NHS đa số …" → bỏ "theo …"
  [new RegExp(`,? theo ${PUBS}(?=[\\s.,:;)]|$)`, "gu"), ""],
  //  "Các dạng nốt NHS nêu: …", "các yếu tố khởi phát NHS và NINDS nêu." → bỏ "NHS nêu"
  [new RegExp(` ${PUBS} (?:${CUE})(?=[.:,;])`, "gu"), ""],
  //  "Khi đau răng NHS khuyên không ăn …" → "Khi đau răng không ăn …"; "MedlinePlus khuyên ăn ít …" → "nên ăn ít …"
  [new RegExp(`(?<=[\\p{L}\\d,;)] )${PUBS}(?: (?:cũng|còn))? ${ADVISE}(?: rằng)? ${WHO_TO} (?!${IMPER}${NB})`, "gu"), "$1 nên "],
  [new RegExp(`(?<=[\\p{L}\\d,;)] )${PUBS}(?: (?:cũng|còn))? ${ADVISE}(?: rằng)?(?: ${WHO_TO})?\\s+(?=${NEG}${NB})`, "gu"), "$1 "],
  [new RegExp(`(?<=[\\p{L}\\d,;)] )${PUBS}(?: (?:cũng|còn))? ${ADVISE}(?: rằng)?(?: ${WHO_TO})?\\s+`, "gu"), "$1 nên "],
  //  "MedlinePlus nói ngưng rượu là …", "NIH còn nêu da xanh …", "Mayo Clinic cho biết tránh …" → bỏ tên + động từ trích dẫn
  [new RegExp(`(?<=[\\p{L}\\d,;)] )${PUBS}(?: (?:cũng|còn))? (?:nêu thêm|nêu|cho biết|nói|ghi nhận|ghi)(?: rằng)?:?\\s+`, "gu"), ""],
  //  "Nguồn MedlinePlus ghi …" → "Nguồn ghi …"; "lời khuyên của NHS và Mayo Clinic" → "lời khuyên y khoa"
  [new RegExp(`([Nn]guồn) ${PUBS}`, "gu"), "$1"],
  // còn lại: tên cơ quan đứng đầu ý trước một động từ ("NHS chỉ cho ăn …") → bỏ tên
  [new RegExp(`${S}${PUBS} (?=[a-zà-ỹđ])`, "gu"), "$1\uE000"],
];

const PUB_RE = new RegExp(PUB, "gu");
// Hai nguồn nói KHÁC nhau trong cùng một ý ("NHS tính là trước 24 tuần; MedlinePlus tính là trước tuần 20") → giữ nguyên tên,
// bỏ tên đi thì thành hai câu mâu thuẫn không rõ của ai.
const CONTRAST = /(khác nhau|chưa thống nhất|(^|\s)lại\s|trong khi|cho rằng|tính là|nhưng)/u;
function plainLine(line: string): string {
  // (12/11: khi ghép các ý, chữ đầu ý sau dấu ";" bị viết thường — "medlinePlus nói…", "mayo Clinic…" — đưa về đúng tên để các luật dưới nhận ra)
  line = line.replace(/(?<![\p{L}])medlinePlus/gu, "MedlinePlus").replace(/(?<![\p{L}])mayo(?= Clinic|[\s,.;:)])/gu, "Mayo").replace(/(?<![\p{L}])nHS(?![\p{L}])/gu, "NHS");
  const pubs = new Set((line.match(PUB_RE) ?? []).map((x) => x.replace(/ (Clinic|\(Anh\)|Anh)$/u, "")));
  let s = line;
  // 12/11 (Kir): kể cả khi hai nguồn nói khác nhau cũng không nêu tên — "Mayo Clinic nói khoảng 10 phút…, MedlinePlus nói ít nhất 5 đến 30 phút"
  //   → "có nguồn nói khoảng 10 phút…, nguồn khác nói ít nhất 5 đến 30 phút". Tên vẫn có khi người dùng hỏi nguồn.
  if (pubs.size >= 2 && CONTRAST.test(line)) {
    let k = 0;
    s = s.replace(new RegExp(`(?:[Cc]ả )?${PUBS}(?: (?:cũng|còn|thì|đều))?`, "gu"), () => (k++ === 0 ? "có nguồn" : "nguồn khác"));
    s = s.replace(/(^|[.!?]\s+|• )có nguồn/gu, "$1Có nguồn");
  }
  for (const [re, to] of RULES) s = s.replace(re, to as string);
  s = s.replace(/\uE000\s+/gu, "\uE000");
  // viết hoa lại chữ đầu ý chỗ vừa bỏ tên ("NHS: tránh …" → "Tránh …"); trong ngoặc / sau dấu ":" thì giữ chữ thường
  s = s.replace(/\uE000([a-zà-ỹđ])?/gu, (_m, c: string | undefined, off: number, all: string) => {
    if (!c) return "";
    const before = all.slice(0, off);
    return before === "" || /([.!?]\s+|• )$/u.test(before) ? c.toUpperCase() : c;
  });
  return s.replace(/\bnên nên /gu, "nên ").replace(/[ \t]{2,}/g, " ");
}

/** Bỏ tên cơ quan nguồn khỏi câu chữ hiển thị (nội dung giữ nguyên). Xét từng dòng. */
export function plainPub(text: string): string {
  return text.split("\n").map(plainLine).join("\n");
}

/** Tách các dòng "📚 Nguồn …" khỏi lời đáp. */
export function splitSource(content: string): { text: string; src?: string } {
  const lines = content.split("\n");
  const src = lines.filter((l) => /^📚 Nguồn/u.test(l.trim()));
  if (!src.length) return { text: content };
  // "đã hơn một năm" là lời nhắc an toàn (thông tin có thể cũ) — vẫn để lại trong lời đáp
  const stale = src.some((l) => /đã hơn một năm/u.test(l));
  const text = lines.filter((l) => !/^📚 Nguồn/u.test(l.trim())).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { text: stale ? `${text}\n\n(Thông tin này Lomi kiểm lại đã hơn một năm — bạn nên hỏi lại dược sĩ / bác sĩ cho chắc.)` : text, src: src.join("\n") };
}

/** Lời đáp sức khoẻ có nguồn → câu chữ tự nhiên + nguồn cất riêng. Lời đáp không có dòng nguồn thì giữ nguyên. */
export function tidyCited(content: string): { text: string; src?: string } {
  // (câu trả lời KHI ĐƯỢC HỎI NGUỒN thì giữ nguyên tên trang)
  if (isSourceAnswer(content)) return { text: content };
  const r = splitSource(content);
  // 12/11 (Kir): lời đáp nào cũng không đọc tên nguồn, kể cả lời không kèm dòng "📚 Nguồn"
  return r.src ? { text: plainPub(r.text), src: r.src } : { text: plainPub(r.text) };
}
/** Lời đáp cho câu "nguồn đâu?" (lib/lomiDrugData.sourceList, sourceSay) — phải giữ tên trang. */
export const isSourceAnswer = (content: string) => /^(Phần Lomi vừa nói dựa trên|Mấy điều Lomi nói về \*\*[^*]+\*\* lấy từ các trang sau)/u.test(content.trim());

/** Hỏi nguồn ngắn gọn: "nguồn đâu", "lấy ở đâu ra", "dựa vào đâu", "có nguồn không" (không phải "nguồn gốc", "nguồn canxi"…). */
export function asksSource(text: string): boolean {
  const n = normalizeVi(text);
  return n.split(" ").length <= 9 && VN(/\b(có nguồn|nguồn (ở )?đâu|nguồn nào|nguồn gì|nguồn tham khảo|nguồn tin|xin nguồn|cho (xin )?nguồn|dẫn nguồn|lấy (ở|từ) đâu|ở đâu ra|dựa vào đâu|căn cứ (vào )?đâu|tài liệu nào|trang nào)\b|^nguồn( (e|em|ạ|vậy|nha|nhé|đâu))?$/).test(n);
}

/** Dòng nguồn đã cất → câu trả lời khi được hỏi. */
export function sourceSay(src: string): string {
  const items = src.split("\n").map((l) => l.replace(/^📚 Nguồn\s*[:—-]\s*/u, "").trim()).filter(Boolean);
  return [`Phần Lomi vừa nói dựa trên:`, items.map((x) => `• ${x}`).join("\n")].join("\n\n");
}

// 30/10 — Kir: "coi lại hết mấy chỗ lặp lại trong 1 câu" — thẻ gộp nhiều nguồn nên có câu gần như trùng nhau
// ("Trẻ dưới 2 tuổi cần bác sĩ kê đơn." … "Trẻ dưới 2 tuổi cần bác sĩ kê thuốc."). Bỏ câu sau nếu gần trùng một câu trước đó.
const SENT_TOKS = (x: string) => new Set(normalizeVi(x.replace(/\*\*|[^\p{L}\p{N}\s]/gu, " ")).split(/\s+/).filter((w) => w.length > 1));
const jacc = (a: Set<string>, b: Set<string>) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };
/** Câu `x` đã được nói (gần như nguyên ý) trong `seen` chưa — `x` gồm phần lớn chữ của một câu trong đó. */
export function saidBefore(x: string, seen: string): boolean {
  const t = SENT_TOKS(x);
  if (t.size < 4) return false;
  return seen.split(/\n+|(?<=[.;!?])\s+/u).some((s) => { const u = SENT_TOKS(s); let i = 0; for (const w of t) if (u.has(w)) i++; return u.size >= 4 && i / t.size >= 0.75; });
}
export function dropRepeats(text: string): string {
  // Chữ phủ định / con số khác nhau thì KHÔNG coi là trùng ("nên ăn X" ≠ "không nên ăn X", "dưới 2 tuổi" ≠ "dưới 6 tuổi").
  const NEG = new Set(["khong", "dung", "tranh", "chua", "chang", "cam"]);
  const sig = (x: string) => `${[...SENT_TOKS(x)].filter((w) => NEG.has(w)).sort().join(",")}|${(x.match(/\d+/g) ?? []).join(",")}`;
  const seen: { t: Set<string>; g: string }[] = [];
  const out: string[] = [];
  let urgent = false;
  for (const line of text.split("\n")) {
    // Không loại cảnh báo chỉ vì câu trước đó cùng nhắc một triệu chứng.
    if (!line.trim()) urgent = false;
    if (/^\s*🚨/u.test(line)) urgent = true;
    if (urgent) {
      out.push(line);
      continue;
    }
    const m = line.match(/^(\s*(?:• |- |\d+\. )?)(.*)$/u)!;
    // chỉ bỏ câu trong các ý gạch đầu dòng; dòng tóm tắt ("🚫 Nên tránh: …") là khung trả lời, giữ nguyên
    // (05/12 tối: ý mở đầu bằng tên in đậm — "• **Mã đề** — …" — là một mục riêng; bỏ nó thì các dòng ↳ của nó dính sang mục trên)
    const bullet = !!m[1].trim() && !/^\*\*[^*]+\*\*/u.test(m[2]);
    const parts = m[2].split(/(?<=[.;!?])\s+(?=\p{Lu})/u);
    const keep = parts.filter((p) => {
      const t = SENT_TOKS(p);
      const g = sig(p);
      const dup = bullet && t.size >= 5 && seen.some((u) => u.g === g && (jacc(u.t, t) >= 0.7 || [...t].filter((w) => u.t.has(w)).length / t.size >= 0.85));
      if (dup) return false;
      for (const c of p.split(/[.;—]\s*/u)) if (SENT_TOKS(c).size >= 4) seen.push({ t: SENT_TOKS(c), g: sig(c) });
      return true;
    });
    if (!keep.length && parts.length) continue;
    out.push(m[1] + keep.join(" "));
  }
  return out.join("\n");
}

// 05/12 chiều — Kir (ảnh "Nhiệt miệng nên ăn gì"): phần "Tóm theo món: 🚫 Nên tránh: đồ ăn cay, đồ ăn mặn… 👍 Nên ăn: đồ ăn mềm" lặp lại
//   y nguyên các ý gạch đầu dòng ngay phía trên. Dòng tóm tắt chỉ giữ những món CHƯA được nhắc phía trên; hết món thì bỏ cả dòng / cả mục.
const GENERIC_W = new Set(["do", "an", "uong", "mon", "thuc", "pham", "nuoc", "cac", "loai", "nhieu", "it", "rat", "qua"]);
const toks = (x: string) => normalizeVi(x.replace(/\*\*|[^\p{L}\p{N}\s]/gu, " ")).split(/\s+/).filter(Boolean);
export function dropSummaryRepeats(text: string): string {
  const lines = text.split("\n");
  const out: string[] = [];
  const before = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(/^(\s*(?:🚫|👍|✅|⚠️|❌|🟢|🟡|🔴)\s*[^:：]{2,30}[:：]\s*)(.+)$/u);
    if (m) {
      // tách theo dấu phẩy NGOÀI ngoặc ("thịt đỏ (vd thịt heo, thịt cừu…)" là một món)
      const items: string[] = [];
      let depth = 0, cur = "";
      for (const ch of m[2]) {
        if (ch === "(") depth++;
        if (ch === ")") depth = Math.max(0, depth - 1);
        if (ch === "," && depth === 0) { items.push(cur.trim()); cur = ""; continue; }
        cur += ch;
      }
      if (cur.trim()) items.push(cur.trim());
      const keep = items.filter((it) => {
        const all = toks(it.replace(/\(.*\)/gu, ""));
        const core0 = all.filter((w) => !GENERIC_W.has(w));
        const core = core0.length ? core0 : all; // ("nước uống" — toàn chữ chung thì so cả chữ chung)
        if (!core.length) return true;
        return core.filter((w) => before.has(w)).length / core.length < 0.5;
      });
      if (!keep.length) continue;
      out.push(m[1] + keep.join(", "));
      continue;
    }
    out.push(line);
    for (const w of toks(line)) before.add(w);
  }
  // tiêu đề mục tóm tắt không còn dòng nào dưới nó → bỏ tiêu đề
  const res: string[] = [];
  for (let i = 0; i < out.length; i++) {
    if (/^\s*(Tóm theo món|Tóm lại theo món|Tóm tắt)\s*[:：]\s*$/u.test(out[i]) && !(out[i + 1] ?? "").trim()) continue;
    if (/^\s*(Tóm theo món|Tóm lại theo món|Tóm tắt)\s*[:：]\s*$/u.test(out[i]) && /^(\s*$|📚|_?Nguồn)/u.test(out[i + 1] ?? "")) continue;
    res.push(out[i]);
  }
  return res.join("\n").replace(/\n{3,}/g, "\n\n");
}
/** Lượt trả lời bất kỳ: bỏ câu gạch đầu dòng gần trùng câu trước + món trong dòng tóm tắt đã nói phía trên. */
export function dedupeReply(text: string): string {
  if (!text || text.length < 120) return text;
  return dropSummaryRepeats(dropRepeats(text));
}

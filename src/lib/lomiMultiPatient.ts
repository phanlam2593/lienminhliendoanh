import { patientRole } from "./lomiSymptomContext";
import { analyzeBody, redFlagsIn, bodyAlarm } from "./lomiSymptoms";
import { localSymptomReply, type LocalSymptom } from "./lomiLocalSymptoms";
import { painSiteReply } from "./lomiPainSite";
import { urinaryReply } from "./lomiUrinary";
import { digestiveReply } from "./lomiDigestive";
import { urgentOf } from "./lomiUrgent";

export type PatientPart = { role: string; sx: string[]; description: string; localSymptom?: LocalSymptom };
const subject = /^(?:(?:mẹ|má|ba|bố|cha|con trai|con gái|con|bé|vợ|chồng|em gái|em trai|anh trai|chị gái|ông nội|ông ngoại|bà nội|bà ngoại|ông|bà|bạn thân|bạn|người yêu|cháu|anh|chị|em)(?: của)? (?:tôi|em|mình|anh|chị|tui|tớ|a|e)|tôi|tui|mình|tớ|em|anh|chị|mẹ|má|ba|bố|cha|bé|con|vợ|chồng)(?= |$)/u;
const boundary = new RegExp(String.raw`(?:[,;.!?\n]+\s*(?:(?:còn|và|nhưng|trong khi)\s+)?|\s+(?:còn|và|nhưng|trong khi)\s+(?=${subject.source.slice(1)}))`, "gu");
const selfOnly = /^(?:tôi|tui|mình|em|anh|chị|tớ)$/;
const intro = /^(?:thì |lại |cũng |đang |bị |còn |hay |vừa )+/;
const display = (role: string) => role === "self" ? "Bạn" : role === "bạn" ? "Người bạn của bạn" : role.charAt(0).toUpperCase() + role.slice(1) + " bạn";

// Chỉ tách tại chỗ có chủ ngữ mới. “Tiểu buốt và sốt” vẫn cùng người.
export function patientParts(input: string) {
  if (input.length > 450 || !/[,;.!?\n]| (?:còn|và|nhưng|trong khi) /iu.test(input)) return;
  const text = input.toLowerCase().normalize("NFC").trim().replace(/[.!?]+$/, "");
  if (!subject.test(text) || /(?:bảo |kể |nói |hỏi giúp|giả sử|ví dụ|dịch sang|viết |tarot|tự tử|đánh tôi|hồi nhỏ|năm ngoái|đã khỏi)/.test(text)) return;
  const parts = new Map<string,string[]>();
  let current: string | undefined;
  for (const clause of text.split(boundary)) {
    const part = clause.trim().replace(/[ \t]+/g," ");
    if (!part) continue;
    const who = part.match(subject)?.[0];
    const role = who && patientRole(part);
    if (who && !role) return;
    if (role) current = role;
    if (!current) return;
    const description = part.slice(who?.length ?? 0).trim().replace(intro,"");
    // Không biến lời phủ định hay lời đính chính thành một ca bệnh.
    if (/^(?:không|ko|chưa|hết|đã hết|khỏi|chẳng) (?!thở được|tiểu được|nuốt được)/.test(description)) return;
    if (!description || !/^[\p{L}\p{N} °%]+$/u.test(description)) return;
    if (!parts.has(current)) parts.set(current,[]);
    parts.get(current)!.push(description);
  }
  if (parts.size < 2 || parts.size > 4) return;
  return [...parts].map(([role, signs]) => ({role, description: signs.join(", ")}));
}

function assess(part: {role: string; description: string}) {
  const text = part.description;
  const q = "bị " + text;
  const body = analyzeBody(q, [], false, true);
  const urgent = urgentOf(text);
  const local = localSymptomReply(text);
  const pain = painSiteReply(text);
  const urinary = urinaryReply(text);
  const digestive = digestiveReply(text);
  const sx = body?.sx ?? local?.sx ?? pain?.sx ?? urinary?.sx ?? digestive?.sx;
  if (!sx?.length && !urgent && !local?.urgent && !pain?.urgent && !urinary?.urgent && !digestive?.content.startsWith("🚨")) return;
  const warnings = [urgent?.head, local?.urgent && local.content, pain?.urgent && pain.content,
    body?.text, digestive?.content, urinary?.content].filter((s): s is string => !!s && typeof s === "string" && /^(🚨|⚠️)/u.test(s));
  const breathing = sx?.includes("breath") || sx?.includes("severebreath");
  const warning = warnings.find(x => x.startsWith("🚨")) ?? urgent?.head ??
    (breathing ? "🚨 Nếu đang khó thở, gọi 115 ngay." : warnings[0]);
  const advice = warning?.split("\n\n📚")[0] ?? (
    local?.localSymptom?.site === "nose" ? "Ngồi cúi nhẹ về trước, bóp phần mềm mũi liên tục 10–15 phút. Nếu vẫn chảy, máu nhiều hoặc choáng, đi cấp cứu ngay." :
    local?.localSymptom?.site === "gum" ? "Nên khám nha sĩ. Nếu máu không cầm được, đi cấp cứu ngay." :
    sx?.includes("diarrhea") ? "Bù nước từng ngụm, pha oresol đúng hướng dẫn trên gói. Khám gấp nếu tiểu ít, có máu hoặc không uống được." :
    sx?.includes("painpee") ? "Nên khám để tìm nguyên nhân. Nếu kèm sốt hoặc đau hông lưng, cần khám trong ngày." :
    sx?.includes("fever") ? "Đo nhiệt độ và theo dõi thời gian sốt." :
    sx?.includes("cough") ? "Tránh khói thuốc. Nếu khó thở hoặc ho ra máu, cần khám khẩn." :
    sx?.includes("headache") ? "Nếu đau đột ngột dữ dội hoặc kèm yếu một bên, gọi 115 ngay." :
    "");
  const rank = warning ? (/^🚨|là dấu hiệu cần đi cấp cứu|^⚠️.*gọi.{0,5}115 ngay/i.test(warning) ? 2 : 1) : 0;
  return { patient: { ...part, sx: sx ?? [], localSymptom: local?.localSymptom }, advice, rank };
}

export function multiPatientReply(input: string) {
  const parts = patientParts(input);
  if (!parts) return;
  const rows = [];
  for (const part of parts) {
    const row = assess(part);
    if (!row) return;
    rows.push(row);
  }
  rows.sort((a,b) => b.rank - a.rank);
  // Không thay thế cảnh báo toàn câu nếu chưa xác định được người có dấu hiệu đỏ.
  const whole = urgentOf(input);
  if (whole && !parts.some(p => urgentOf(p.description)?.id === whole.id)) return;
  if (redFlagsIn(input).length && !rows[0].rank) return;
  const lines = rows.map(({patient,advice}) => `**${display(patient.role)}** — ${patient.description}. ${advice}`.trim());
  if (!rows[0].rank) lines.push("Bạn muốn hỏi kỹ hơn về ai? Cho Lomi biết người đó bị từ khi nào nhé.");
  return { content: lines.join("\n\n"), patients: rows.map(row => row.patient) };
}

// Chỉ khôi phục đúng một người đã chọn. Nếu câu ngắn không có chủ ngữ,
// hỏi lại thay vì mặc định đó là người đứng đầu danh sách.
export function selectPatient(input: string, patients: PatientPart[]) {
  const t = input.normalize("NFC").toLowerCase().trim().replace(/[.!]+$/, "")
    .replace(/^(?:dạ |hỏi về |về |cho |là |còn )+/, "").replace(/(?: trước| ạ| nhé| nha)+$/, "");
  const who = selfOnly.test(t) ? "self" : patientRole(t);
  const selected = patients.find(person => person.role === who || person.role === t);
  if (selected && (t === selected.role || selfOnly.test(t) || t === t.match(subject)?.[0])) {
    const row = assess(selected);
    const content = row?.rank ? row.advice : "Tình trạng này bắt đầu từ khi nào và có nặng lên không?";
    return { content: `**${display(selected.role)}** — ${selected.description}. ${content}`, patient: selected.role, sx: selected.sx, localSymptom: selected.localSymptom, health: { label: selected.description } };
  }
  if (!who && /^(?:có|không|cả hai|vẫn vậy|chưa đỡ|nặng hơn|(?:đã |khoảng |hơn )?(?:\d+|hai|ba|mấy) (?:ngày|hôm|tuần)(?: rồi)?)$/.test(t) && !bodyAlarm(input))
    return { content: "Bạn đang nói về ai trong những người vừa kể? Hãy ghi rõ người đó và triệu chứng hiện tại nhé.", patients };
}

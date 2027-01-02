import { faceDoctor } from "./lomiFaceSymptoms";
import { childSubject, patientRole } from "./lomiSymptomContext";
import { analyzeBody, redFlagsIn, bodyAlarm } from "./lomiSymptoms";
import { localSymptomReply, type LocalSymptom } from "./lomiLocalSymptoms";
import { painSiteReply } from "./lomiPainSite";
import { urinaryReply } from "./lomiUrinary";
import { digestiveReply } from "./lomiDigestive";
import { urgentOf } from "./lomiUrgent";

export type PatientPart = { role: string; sx: string[]; description: string; localSymptom?: LocalSymptom };
const family = /^(?:(?:mẹ|má|ba|bố|cha|con trai|con gái|con|bé|vợ|chồng|em gái|em trai|anh trai|chị gái|ông nội|ông ngoại|bà nội|bà ngoại|ông|bà|bạn thân|bạn|người yêu|cháu|anh|chị|em)(?: của)? (?:tôi|em|mình|anh|chị|tui|tớ|a|e)|tôi|tui|mình|tớ|em|anh|chị|mẹ|má|ba|bố|cha|bé|con|vợ|chồng)(?= |$)/u;
const subject = new RegExp(`^(?:${childSubject.source}|${family.source.slice(1)})`, "u");
// Only consume a contrast marker when another explicit subject follows.
const contrast = String.raw`(?:(?:còn|nhưng|và)\s+riêng|còn về|về phần|riêng|còn|và|nhưng|trong khi)`;
const newSubject = String.raw`${contrast}\s+(?=${subject.source.slice(1)})`;
const boundary = new RegExp(String.raw`(?:[;!?\n]|[,.](?!\d))+\s*(?:${newSubject})?|\s+${newSubject}`, "gu");
const selfOnly = /^(?:tôi|tui|mình|em|anh|chị|tớ)$/;
const intro = /^(?:thì |lại |cũng |đang |bị |còn |hay |vừa )+/;
const display = (role: string) => role.startsWith("bé ") ? "Bé " + role.slice(3) : role === "self" ? "Bạn" : role === "bạn" ? "Người bạn của bạn" : role.charAt(0).toUpperCase() + role.slice(1) + " bạn";

// Chỉ tách tại chỗ có chủ ngữ mới. “Tiểu buốt và sốt” vẫn cùng người.
export function patientParts(input: string) {
  if (input.length > 450 || !/[,;.!?\n]| (?:còn|và|nhưng|trong khi|riêng|về phần) /iu.test(input)) return;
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
    if (!description || !/^[\p{L}\p{N} °%]+$/u.test(description.replace(/(\d)[,.](?=\d)/g,"$1"))) return;
    if (!parts.has(current)) parts.set(current,[]);
    parts.get(current)!.push(description);
  }
  if (parts.size < 2 || parts.size > 4) return;
  return [...parts].map(([role, signs]) => ({role, description: signs.join(", ")}));
}

function youngChild(role: string) {
  const age = role.match(/^bé (\d+) (tuổi|tháng|tuần)$/);
  return role === "bé sơ sinh" || !!age && Number(age[1]) < ({tuổi: 2, tháng: 24, tuần: 104}[age[2]] ?? 0);
}

export function childFollowUp(input: string, previous?: { patient?: string; sx?: string[] }) {
  const explicit = patientRole(input);
  const role = explicit ?? previous?.patient;
  if (!role?.startsWith("bé ")) return;
  const t = input.toLowerCase().normalize("NFC").trim().replace(/[.!]+$/,"");
  // Chỉ bổ sung tuổi đã xác định cho câu nối trống chủ ngữ.
  const same = role === previous?.patient;
  const from = same ? previous?.sx ?? [] : [];
  if (!explicit && !/^(?:giờ |nay |lại |còn |bị |đang |vừa |thêm )*(?:sốt|chảy máu cam|chảy máu mũi)/.test(t)) return;
  if (/không (?:bị |có |còn )?(?:sốt|chảy)|chưa (?:bị |có )?(?:sốt|chảy)|đã hết|hết rồi|hồi trước|từng bị|năm ngoái|nếu |thuốc|hỏi về|là gì/.test(t)) return;
  if (youngChild(role) && /sốt/.test(t)) {
    const body = analyzeBody(explicit ? t : role + " " + t, from, true, true);
    if (body && /^(?:🚨|⚠️)/u.test(body.text))
      return {content: body.text, sx: body.sx, patient: role, health: {label:"sốt ở trẻ em"}};
  }
  if (!/(?:chảy máu cam|chảy máu mũi)/.test(t) || /sau ngã|chấn thương|bị đánh|tai nạn|uống nhầm/.test(t)) return;
  if (/khó thở|nôn ra máu|ho ra máu|bất tỉnh|co giật|li bì|tím tái/.test(t)) return;
  const nose = localSymptomReply(t.replace(subject, "").trim(), same ? previous : undefined);
  if (!nose || (!nose.urgent && nose.localSymptom?.site !== "nose")) return;
  const extra = youngChild(role) && !nose.urgent ? "Trẻ dưới 2 tuổi chảy máu cam cần được đưa đi khám, kể cả khi đã cầm máu. " : "";
  return {...nose, content: extra + nose.content, patient:role, health:{label:"chảy máu mũi"}};
}

function assess(part: {role: string; description: string}) {
  const text = part.description;
  const q = (part.role.startsWith("bé ") ? part.role + " " : "") + "bị " + text;
  const body = analyzeBody(q, [], false, true);
  const urgent = urgentOf(q);
  const local = localSymptomReply(text);
  const pain = painSiteReply(text);
  const urinary = urinaryReply(text);
  const digestive = digestiveReply(text);
  // Some localized signs (e.g. gritty eyes) only have a site, no general
  // symptom ID. Retain that evidence without inventing a diagnosis.
  const sx = [body?.sx, local?.sx, pain?.sx, urinary?.sx, digestive?.sx].find(ids => ids?.length);
  if (!sx?.length && !local?.localSymptom && !urgent && !local?.urgent && !pain?.urgent && !urinary?.urgent && !digestive?.content.startsWith("🚨")) return;
  const warnings = [urgent?.head, local?.urgent && local.content, pain?.urgent && pain.content,
    body?.text, digestive?.content, urinary?.content].filter((s): s is string => !!s && typeof s === "string" && /^(🚨|⚠️)/u.test(s));
  const breathing = sx?.includes("breath") || sx?.includes("severebreath");
  const warning = warnings.find(x => x.startsWith("🚨")) ?? urgent?.head ??
    (breathing ? "🚨 Nếu đang khó thở, gọi 115 ngay." : warnings[0]);
  const site = local?.localSymptom?.site;
  const faceCare = site === "eye" || site === "lid" || site === "ear" || site === "tooth"
    ? faceDoctor[site] : "";
  const advice = warning?.split("\n\n📚")[0] ?? (
    local?.localSymptom?.site === "nose" ? (youngChild(part.role) ? "Trẻ dưới 2 tuổi cần đi khám. " : "") + "Ngồi cúi nhẹ về trước, bóp phần mềm mũi liên tục 10–15 phút. Nếu vẫn chảy, máu nhiều hoặc choáng, đi cấp cứu ngay." :
    local?.localSymptom?.site === "gum" ? "Nên khám nha sĩ. Nếu máu không cầm được, đi cấp cứu ngay." :
    sx?.includes("diarrhea") ? "Bù nước từng ngụm, pha oresol đúng hướng dẫn trên gói. Khám gấp nếu tiểu ít, có máu hoặc không uống được." :
    sx?.includes("painpee") ? "Nên khám để tìm nguyên nhân. Nếu kèm sốt hoặc đau hông lưng, cần khám trong ngày." :
    sx?.includes("fever") ? "Đo nhiệt độ và theo dõi thời gian sốt." :
    sx?.includes("cough") ? "Tránh khói thuốc. Nếu khó thở hoặc ho ra máu, cần khám khẩn." :
    sx?.includes("headache") ? "Nếu đau đột ngột dữ dội hoặc kèm yếu một bên, gọi 115 ngay." :
    faceCare);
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
    .replace(/^(?:dạ |hỏi về |về |cho |là |còn )+/, "").replace(/(?: trước| ạ| nhé| nha| thì sao)+$/, "");
  const who = selfOnly.test(t) ? "self" : patientRole(t);
  const selected = patients.find(person => person.role === who || person.role === t);
  if (selected && (t === selected.role || selfOnly.test(t) || t === t.match(subject)?.[0])) {
    const row = assess(selected);
    const content = row?.rank ? row.advice : "Tình trạng này bắt đầu từ khi nào và có nặng lên không?";
    return { content: `**${display(selected.role)}** — ${selected.description}. ${content}`, patients, patient: selected.role, sx: selected.sx, localSymptom: selected.localSymptom, health: { label: selected.description } };
  }
  if (!who && /^(?:bé|con|có|không|cả hai|vẫn vậy|chưa đỡ|nặng hơn|(?:đã |khoảng |hơn )?(?:\d+|hai|ba|mấy) (?:ngày|hôm|tuần)(?: rồi)?)$/.test(t) && !bodyAlarm(input))
    return { content: "Bạn đang nói về ai trong những người vừa kể? Hãy ghi rõ người đó và triệu chứng hiện tại nhé.", patients };
}


// Chỉ sửa vai khi câu đính chính không có triệu chứng mới và khớp
// người vừa kể. Không chuyển cảnh báo, thuốc hoặc tuổi sang người khác.
export function correctedPatient(input: string, previous: {patient?: string; patients?: PatientPart[]; sx?: string[]}) {
  const t = input.normalize("NFC").toLowerCase().trim().replace(/[.!]+$/, "");
  const correction = t.match(/^(?:à |mình nhầm |em nhầm )?không phải (.+?)(?:,? mà là |,? là |,? mà )(.+?)(?: mới đúng| ạ)?$/);
  if (!correction) return;
  function role(s: string) {
    if (selfOnly.test(s)) return "self";
    return s.match(subject)?.[0] === s ? patientRole(s) : undefined;
  }
  const from = role(correction[1]), to = role(correction[2]);
  if (!from || !to || from === to) return;
  const list = previous.patients;
  if (list) {
    const original = list.find(p => p.role === from);
    if (!original) return;
    if (list.some(p => p.role === to))
      return { content: "Bạn nói lại giúp mình từng người đang có triệu chứng gì để tránh ghép nhầm nhé." };
    const replacement = { ...original, role: to };
    const row = assess(replacement);
    const detail = row?.advice || "Tình trạng này bắt đầu từ khi nào?";
    return { content: `**${display(to)}** — ${original.description}. ${detail}`, patient: to, sx: original.sx,
      localSymptom: original.localSymptom, patients: list.map(p => p === original ? replacement : p) };
  }
  if (!previous.sx?.length || (previous.patient ?? "self") !== from) return;
  if (/^(?:bé|con)/.test(to) || /^(?:bé|con)/.test(from))
    return { content: `Mình hiểu người đang bệnh là **${display(to)}**. Bạn cho biết tuổi và các triệu chứng hiện tại để mình hướng dẫn cho đúng nhé.` };
  return { content: `Mình hiểu người có triệu chứng vừa kể là **${display(to)}**. Tình trạng này bắt đầu từ khi nào?`, patient: to, sx: previous.sx };
}

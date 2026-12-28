/** Read-only quality reporting. No chatbot routing or learning rules are changed. */
export type QualitySource = "feedback" | "unanswered" | "stuck" | "taught";
export type QualityRow = {
  source: QualitySource; id: string; question: string; answer: string; kind: string;
  status: string; at: string; occurrences: number; context: { r: "u" | "a"; t: string }[];
};
export type QualityFilters = { from: string; to: string; source: string; kind: string; status: string; topic: string };
export const SOURCE_LABELS: Record<QualitySource, string> = {
  feedback: "Người dùng gửi", unanswered: "Lomi bí", stuck: "Hội thoại bí", taught: "Đã dạy",
};
export const KIND_LABELS: Record<string, string> = {
  unknown: "Chưa biết", wrong: "Trả lời sai", offtopic: "Lạc đề", other: "Khác",
  unknown_med: "Thiếu kiến thức y khoa", unknown_care: "Thiếu kiến thức chăm sóc",
  not_understood: "Không hiểu câu", fallback: "Đáp chung chung", suggest: "Chỉ gợi ý câu hỏi",
  generic_listen: "Chỉ lắng nghe chung", health_detail: "Thiếu chi tiết sức khỏe",
  kb_partial: "Kiến thức chưa đủ", mismatch: "Đáp lạc chủ đề", wrong_match: "Khớp nhầm chủ đề",
  wrong_aspect: "Sai điều được hỏi", wrong_route: "Sai lớp trả lời", tab_offtopic: "Lạc chủ đề đang chọn",
  claude_fail: "Lỗi AI cũ", unanswered: "Chưa trả lời", taught: "Đã dạy",
};
export const STATUS_LABELS: Record<string, string> = {
  new: "Chưa xử lý", taught: "Đã dạy", dismissed: "Bỏ qua", fixed: "Đã sửa", ignored: "Bỏ qua",
  active: "Đang bật", inactive: "Đang tắt", untracked: "Không lưu trạng thái",
};
export function qualityTopic(row: Pick<QualityRow, "source" | "kind">): string {
  return row.source === "stuck" && ["unknown_med", "unknown_care", "health_detail"].includes(row.kind) ? "health" : "unclassified";
}
/** Keep accents, negation, speaker, quantities and word order: chó ≠ cho, có ≠ không. */
export function qualityKey(text: string): string {
  return text.normalize("NFKC").toLocaleLowerCase("vi-VN")
    .replace(/[\p{P}\p{S}]+/gu, (mark, offset, original) => {
      const before = original[offset - 1] ?? "", after = original[offset + mark.length] ?? "";
      // Decimal separators, fractions, ranges and signed numbers carry meaning.
      if (/\d/.test(after) && (/\d/.test(before) || /^[+−-]$/.test(mark))) return mark;
      return " ";
    }).replace(/\s+/g, " ").trim();
}
export function validQualityRange(from: string, to: string): boolean {
  const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
  try { return valid(from) && valid(to) && from <= to; } catch { return false; }
}
export function qualityBounds(from: string, to: string) {
  return { start: `${from}T00:00:00+07:00`, end: `${to}T23:59:59.999+07:00` };
}
export function qualityBuckets(from: string, to: string) {
  const start = Date.parse(`${from}T00:00:00Z`), end = Date.parse(`${to}T00:00:00Z`), day = 86400000;
  const days = Math.round((end - start) / day) + 1;
  const step = Math.max(1, Math.ceil(days / 7));
  return Array.from({ length: Math.ceil(days / step) }, (_, i) => ({
    from: new Date(start + i * step * day).toISOString().slice(0, 10),
    to: new Date(Math.min(end, start + ((i + 1) * step - 1) * day)).toISOString().slice(0, 10),
  }));
}
export function cleanQualityContext(value: unknown): QualityRow["context"] {
  if (!Array.isArray(value)) return [];
  return value.filter((x) => x && (x.r === "u" || x.r === "a") && typeof x.t === "string")
    .slice(-8).map((x) => ({ r: x.r, t: x.t.slice(0, 400) }));
}
export function matchesQuality(row: QualityRow, filters: QualityFilters) {
  return (filters.source === "all" || row.source === filters.source)
    && (filters.kind === "all" || row.kind === filters.kind)
    && (filters.status === "all" || row.status === filters.status)
    && (filters.topic === "all" || qualityTopic(row) === filters.topic);
}
export function groupQuality(rows: QualityRow[]) {
  const groups = new Map<string, { key: string; question: string; occurrences: number; rows: QualityRow[] }>();
  for (const row of rows) {
    const key = JSON.stringify([row.source, row.kind, row.status, qualityKey(row.question) || row.id]);
    const group = groups.get(key) ?? { key, question: row.question, occurrences: 0, rows: [] };
    group.occurrences += row.occurrences;
    group.rows.push(row);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.occurrences - a.occurrences || a.key.localeCompare(b.key));
}
/** Deliberately export aggregates only. No free text, ids, keys, context or timestamps from individual chats. */
export function qualityExport(rows: QualityRow[]) {
  const groups = new Map<string, { source: string; type: string; status: string; topic: string; records: number }>();
  for (const row of rows) {
    const source = SOURCE_LABELS[row.source];
    const type = KIND_LABELS[row.kind] ?? "Khác";
    const status = STATUS_LABELS[row.status] ?? "Khác";
    const topic = qualityTopic(row) === "health" ? "Sức khỏe (loại đã lưu)" : "Chưa phân loại";
    const key = JSON.stringify([source, type, status, topic]);
    const group = groups.get(key) ?? { source, type, status, topic, records: 0 };
    group.records++;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.records - a.records);
}
export function qualityCsv(rows: ReturnType<typeof qualityExport>): string {
  const quote = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  return "\uFEFF" + [["Nguồn", "Loại", "Trạng thái", "Chủ đề", "Số bản ghi"], ...rows.map((r) => [r.source, r.type, r.status, r.topic, r.records])]
    .map((r) => r.map(quote).join(",")).join("\r\n");
}
export function downloadQuality(text: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

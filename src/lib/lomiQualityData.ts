import { supabase } from "@/integrations/supabase/client";
import { qualityBounds, qualityBuckets, type QualityRow, type QualitySource, type QualityFilters, cleanQualityContext, matchesQuality } from "./lomiQuality";
const db = supabase as any;
const TABLES: Record<QualitySource, { table: string; date: string; id: string; columns: string }> = {
  feedback: { table: "lomi_feedback", date: "created_at", id: "id", columns: "id,question,answer,reason,status,created_at" },
  unanswered: { table: "lomi_unanswered", date: "last_at", id: "key", columns: "key,sample,ask_count,last_at" },
  stuck: { table: "lomi_stuck_log", date: "created_at", id: "id", columns: "id,question,reply,kind,status,created_at,context" },
  taught: { table: "lomi_taught", date: "updated_at", id: "id", columns: "id,question,answer,active,updated_at" },
};
function query(source: QualitySource, filters: QualityFilters, head = false) {
  const config = TABLES[source], { start, end } = qualityBounds(filters.from, filters.to);
  let q = db.from(config.table).select(head ? config.id : config.columns, head ? { count: "exact", head: true } : undefined)
    .gte(config.date, start).lte(config.date, end);
  if (filters.kind !== "all") {
    if (source === "feedback") q = q.eq("reason", filters.kind);
    else if (source === "stuck") q = q.eq("kind", filters.kind);
    else if (filters.kind !== source) q = q.eq(config.id, source === "taught" ? "00000000-0000-0000-0000-000000000000" : "__no_match__");
  }
  if (filters.status !== "all") {
    if (source === "feedback" || source === "stuck") q = q.eq("status", filters.status);
    else if (source === "taught" && ["active", "inactive"].includes(filters.status)) q = q.eq("active", filters.status === "active");
    else if (!(source === "unanswered" && filters.status === "untracked")) q = q.eq(config.id, source === "taught" ? "00000000-0000-0000-0000-000000000000" : "__no_match__");
  }
  if (filters.topic !== "all") {
    const healthKinds = ["unknown_med", "unknown_care", "health_detail"];
    if (source === "stuck") q = filters.topic === "health" ? q.in("kind", healthKinds) : q.not("kind", "in", `(${healthKinds.join(",")})`);
    else if (filters.topic === "health") q = q.eq(config.id, source === "unanswered" ? "__no_match__" : "00000000-0000-0000-0000-000000000000");
  }
  return q;
}
function sources(filters: QualityFilters): QualitySource[] {
  return (Object.keys(TABLES) as QualitySource[]).filter((s) => filters.source === "all" || filters.source === s);
}
async function count(source: QualitySource, filters: QualityFilters, kind?: string) {
  let q = query(source, filters, true);
  if (kind) q = q.in("reason", kind === "negative" ? ["wrong", "offtopic"] : [kind]);
  const result = await q;
  if (result.error) throw new Error("Không tải được thống kê. Vui lòng thử lại.");
  if (typeof result.count !== "number") throw new Error("Máy chủ chưa trả về số liệu đầy đủ.");
  return result.count;
}
export async function loadQualityStats(filters: QualityFilters) {
  const selected = sources(filters), counts: Record<QualitySource, number> = { feedback: 0, unanswered: 0, stuck: 0, taught: 0 };
  await Promise.all(selected.map(async (s) => { counts[s] = await count(s, filters); }));
  const [offtopic, negative] = selected.includes("feedback") ? await Promise.all([count("feedback", filters, "offtopic"), count("feedback", filters, "negative")]) : [0, 0];
  const trend = [];
  // Count requests aggregate on the server over every matching row, never over a truncated list.
  for (const bucket of qualityBuckets(filters.from, filters.to)) {
    const range = { ...filters, from: bucket.from, to: bucket.to };
    const [feedback, stuck] = await Promise.all([
      selected.includes("feedback") ? count("feedback", range) : 0,
      selected.includes("stuck") ? count("stuck", range) : 0,
    ]);
    trend.push({ ...bucket, feedback, stuck });
  }
  return { counts, offtopic, negative, trend };
}
export async function loadQualityRows(filters: QualityFilters): Promise<QualityRow[]> {
  const all: QualityRow[] = [];
  for (const source of sources(filters)) {
    const config = TABLES[source]; let offset = 0;
    for (;;) {
      const { data, error } = await query(source, filters).order(config.date, { ascending: false }).order(config.id, { ascending: true }).range(offset, offset + 249);
      if (error || !Array.isArray(data)) throw new Error("Không tải được danh sách đầy đủ. Chưa thể xuất dữ liệu.");
      if (!data.length) break;
      for (const r of data) {
        const row: QualityRow = { source, id: r[config.id], question: r.question ?? r.sample ?? "", answer: r.answer ?? r.reply ?? "",
          kind: r.reason ?? r.kind ?? source, status: source === "taught" ? (r.active ? "active" : "inactive") : r.status ?? "untracked",
          at: r[config.date], occurrences: source === "unanswered" ? r.ask_count : 1, context: cleanQualityContext(r.context) };
        if (matchesQuality(row, filters)) all.push(row);
      }
      offset += data.length; // Also works when the server's response cap is lower than 250.
    }
  }
  return all;
}

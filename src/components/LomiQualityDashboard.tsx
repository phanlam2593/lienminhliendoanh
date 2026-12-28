import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Activity, Download, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { loadQualityRows, loadQualityStats } from "@/lib/lomiQualityData";
import { SOURCE_LABELS, KIND_LABELS, STATUS_LABELS, qualityTopic, groupQuality, qualityExport, qualityCsv, downloadQuality, validQualityRange, type QualityRow, type QualityFilters } from "@/lib/lomiQuality";

function dateAgo(days: number) { return new Date(Date.now() - days * 86400000).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }); }
export function LomiQualityDashboard({ onTeach }: { onTeach: (row: QualityRow) => void }) {
  const { isAdmin, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const filters: QualityFilters = { from: params.get("lq_from") ?? dateAgo(29), to: params.get("lq_to") ?? dateAgo(0),
    source: params.get("lq_source") ?? "all", kind: params.get("lq_kind") ?? "all", status: params.get("lq_status") ?? "all", topic: params.get("lq_topic") ?? "all" };
  const valid = validQualityRange(filters.from, filters.to);
  const enabled = isAdmin && !loading && valid;
  const stats = useQuery({ queryKey: ["lomi-quality", "stats", filters], queryFn: () => loadQualityStats(filters), enabled, staleTime: 60000, retry: 1 });
  const records = useQuery({ queryKey: ["lomi-quality", "rows", filters], queryFn: () => loadQualityRows(filters), enabled, staleTime: 60000, retry: 1 });
  const groups = groupQuality(records.data ?? []);
  const page = Math.max(1, Number(params.get("lq_page")) || 1);
  const pages = Math.max(1, Math.ceil(groups.length / 10));
  const currentPage = Math.min(page, pages);
  function change(patch: Record<string, string>) {
    setParams((prev) => { const next = new URLSearchParams(prev); Object.entries(patch).forEach(([k, v]) => next.set(`lq_${k}`, v)); if (!("page" in patch)) next.delete("lq_page"); return next; }, { replace: true });
  }
  const refresh = () => { void stats.refetch(); void records.refetch(); };
  const exportRows = (format: "json" | "csv") => {
    if (!records.data || records.isError || records.isFetching || stats.isError || stats.isFetching) return;
    const safe = qualityExport(records.data);
    const text = format === "json" ? JSON.stringify({ period: { from: filters.from, to: filters.to, timezone: "Asia/Ho_Chi_Minh" }, note: "Chỉ tổng hợp bản ghi; không chứa câu hỏi, câu trả lời, danh tính hoặc ngữ cảnh. Không phải tỷ lệ chính xác.", totals: stats.data, groups: safe }, null, 2) : qualityCsv(safe);
    downloadQuality(text, format === "json" ? "application/json;charset=utf-8" : "text/csv;charset=utf-8", `lomi-quality-${filters.from}-${filters.to}.${format}`);
  };
  if (loading) return <p role="status">Đang kiểm tra quyền truy cập…</p>;
  if (!isAdmin) return <p role="alert">Chỉ quản trị viên được xem chất lượng Lomi.</p>;
  const metrics = stats.data;
  const max = Math.max(1, ...(metrics?.trend.map((b) => b.feedback + b.stuck) ?? []));
  return <section aria-label="Dashboard chất lượng Lomi" className="space-y-4 pb-24">
    <div className="rounded-2xl border bg-card overflow-hidden">
      <div className="bg-gradient-brand text-white p-4 sm:p-5 flex items-center gap-3">
        <Activity className="h-6 w-6 shrink-0" /><div className="flex-1"><h2 className="text-lg font-bold">Chất lượng Lomi</h2><p className="text-xs opacity-90">Quan sát phản hồi · Ưu tiên vấn đề · Duyệt trước khi dạy</p></div>
        <Button variant="secondary" size="icon" aria-label="Làm mới dashboard" disabled={stats.isFetching || records.isFetching} onClick={refresh}><RefreshCw className="h-4 w-4" /></Button>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-2">{[[7, "7 ngày"], [30, "30 ngày"], [365, "12 tháng"]].map(([days, label]) => <Button key={days} size="sm" variant="outline" onClick={() => change({ from: dateAgo(Number(days) - 1), to: dateAgo(0) })}>{label}</Button>)}</div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
          <label className="text-xs space-y-1 min-w-0">Từ ngày<input aria-label="Từ ngày" type="date" value={filters.from} onChange={(e) => change({ from: e.target.value })} className="block h-10 w-full min-w-0 rounded-md border bg-background px-2 text-sm" /></label>
          <label className="text-xs space-y-1 min-w-0">Đến ngày<input aria-label="Đến ngày" type="date" value={filters.to} onChange={(e) => change({ to: e.target.value })} className="block h-10 w-full min-w-0 rounded-md border bg-background px-2 text-sm" /></label>
          <Filter label="Nguồn phản hồi" value={filters.source} onChange={(source) => change({ source })} choices={SOURCE_LABELS} />
          <Filter label="Loại phản hồi" value={filters.kind} onChange={(kind) => change({ kind })} choices={KIND_LABELS} />
          <Filter label="Trạng thái xử lý" value={filters.status} onChange={(status) => change({ status })} choices={STATUS_LABELS} />
          <Filter label="Chủ đề đã lưu" value={filters.topic} onChange={(topic) => change({ topic })} choices={{ health: "Sức khỏe", unclassified: "Chưa phân loại" }} />
        </div>
        <p className="text-xs text-muted-foreground">Theo giờ Việt Nam. Chủ đề chỉ dựa trên loại đã lưu, không đoán từ nội dung. Danh sách Lomi bí dùng ngày hỏi gần nhất; Đã dạy dùng ngày cập nhật.</p>
      </div>
    </div>
    {!valid ? <p role="alert" className="text-sm text-destructive">Chọn khoảng ngày hợp lệ: ngày bắt đầu không sau ngày kết thúc.</p> : <>
      {stats.isError || records.isError ? <div role="alert" className="border border-destructive/30 rounded-xl p-4 text-sm"><p>Không tải được dữ liệu đầy đủ. Số liệu và xuất file tạm ẩn để tránh báo sai.</p><Button variant="outline" size="sm" onClick={refresh} className="mt-2">Thử lại</Button></div> : <>
        {stats.isPending ? <div role="status" className="grid grid-cols-2 sm:grid-cols-4 gap-3"><span className="sr-only">Đang tải thống kê…</span>{[0, 1, 2, 3].map((n) => <div key={n} className="h-24 rounded-xl bg-muted animate-pulse" />)}</div> : <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
            <Metric label="Nhóm câu chưa trả lời" value={metrics?.counts.unanswered ?? 0} note="Theo lần hỏi gần nhất" />
            <Metric label="Báo cáo lạc đề" value={metrics?.offtopic ?? 0} note="Người dùng chọn Lạc đề" />
            <Metric label="Phản hồi tiêu cực" value={metrics?.negative ?? 0} note="Sai + lạc đề, không phải tổng chat" />
            <Metric label="Hội thoại bí" value={metrics?.counts.stuck ?? 0} note="Nhật ký đã lưu" />
          </div>
          <p className="text-xs text-muted-foreground">{metrics?.counts.feedback ?? 0} phản hồi người dùng · {metrics?.counts.taught ?? 0} mục đã dạy trong kỳ. Không đủ dữ liệu để tính tỷ lệ trả lời chính xác.</p>
          <div className="border bg-card rounded-xl p-4 space-y-3"><h3 className="font-semibold text-sm">Phản hồi theo thời gian</h3><p className="text-xs text-muted-foreground">Số bản ghi mới: người dùng gửi + hội thoại bí. Không cộng lượt hỏi tích lũy của Lomi bí.</p>
            <div className="space-y-2">{metrics?.trend.map((bucket) => <div key={bucket.from} className="grid grid-cols-[90px_1fr_36px] items-center gap-2 text-xs"><span>{bucket.from.slice(5)}{bucket.from !== bucket.to ? ` → ${bucket.to.slice(5)}` : ""}</span><div className="h-3 flex bg-muted rounded-full overflow-hidden" aria-hidden="true"><div className="bg-primary" style={{ width: `${bucket.feedback / max * 100}%` }} /><div className="bg-primary/40" style={{ width: `${bucket.stuck / max * 100}%` }} /></div><span className="text-right tabular-nums">{bucket.feedback + bucket.stuck}</span><span className="sr-only">{bucket.feedback} phản hồi, {bucket.stuck} hội thoại bí</span></div>)}</div>
            <p className="text-xs text-muted-foreground">● Phản hồi người dùng · ◐ Hội thoại bí</p>
          </div>
        </>}
        <div className="border bg-card rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-sm flex-1">Vấn đề phổ biến</h3><Button size="sm" variant="outline" disabled={!records.data?.length || records.isFetching || stats.isFetching || !metrics} onClick={() => exportRows("json")}><Download className="mr-1 h-3 w-3" />Xuất JSON</Button><Button size="sm" variant="outline" disabled={!records.data?.length || records.isFetching || stats.isFetching || !metrics} onClick={() => exportRows("csv")}>Xuất CSV</Button></div>
          <p className="text-xs text-muted-foreground">Gom cách viết khác hoa/thường, khoảng trắng và dấu câu; giữ dấu tiếng Việt, phủ định, số và chủ thể. Lượt của Lomi bí là tích lũy toàn thời gian, không phải số lượt trong kỳ.</p>
          <p className="text-xs text-muted-foreground flex items-start gap-1"><ShieldCheck className="h-3 w-3 shrink-0 mt-0.5" />File xuất chỉ chứa thống kê theo nguồn, loại, trạng thái; không chứa câu chat hay danh tính.</p>
          {records.isPending ? <p role="status" className="text-sm py-4">Đang tải đầy đủ danh sách…</p> : !groups.length ? <p className="text-sm text-muted-foreground text-center py-8">Không có dữ liệu phù hợp trong khoảng ngày đã chọn.</p> : <>
            <p className="text-xs text-muted-foreground">{records.data?.length} bản ghi · {groups.length} nhóm · Xếp theo số lần xuất hiện</p>
            {groups.slice((currentPage - 1) * 10, currentPage * 10).map((group) => <details key={group.key} className="rounded-xl border p-3 min-w-0">
              <summary className="cursor-pointer text-sm break-words"><span className="font-semibold">{group.question}</span><span className="block text-xs text-muted-foreground mt-1">{SOURCE_LABELS[group.rows[0].source]} · {KIND_LABELS[group.rows[0].kind] ?? "Khác"} · {STATUS_LABELS[group.rows[0].status] ?? group.rows[0].status} · {group.occurrences} lần{group.rows[0].source === "unanswered" ? " (tích lũy)" : ""}</span></summary>
              <div className="pt-3 space-y-3">{group.rows.map((row) => <article key={`${row.source}:${row.id}`} className="text-sm space-y-2 bg-muted/40 rounded-lg p-3 break-words">
                <p className="text-xs text-muted-foreground">{new Date(row.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} · {qualityTopic(row) === "health" ? "Sức khỏe" : "Chưa phân loại"}</p>
                <p className="whitespace-pre-wrap"><b>Câu hỏi: </b>{row.question}</p>
                {row.answer && <p className="whitespace-pre-wrap"><b>Lomi đã trả lời: </b>{row.answer}</p>}
                {!!row.context.length && <div><h4 className="text-xs font-semibold">Ngữ cảnh đã lưu ({row.context.length} lượt)</h4><div className="mt-2 space-y-2">{row.context.map((turn, i) => <p key={i} className="whitespace-pre-wrap text-xs"><b>{turn.r === "u" ? "Người hỏi" : "Lomi"}: </b>{turn.t}</p>)}</div></div>}
                <Button size="sm" variant="outline" onClick={() => onTeach(row)}>{row.source === "taught" ? "Sửa câu đã dạy" : "Duyệt & dạy Lomi"}</Button>
              </article>)}</div>
            </details>)}
            <div className="flex items-center justify-between text-xs scroll-mb-32"><Button size="sm" variant="outline" disabled={currentPage <= 1} onClick={() => change({ page: String(currentPage - 1) })}>Trang trước</Button><span>Trang {currentPage}/{pages}</span><Button size="sm" variant="outline" disabled={currentPage >= pages} onClick={() => change({ page: String(currentPage + 1) })}>Trang sau</Button></div>
          </>}
        </div>
      </>}
    </>}
  </section>;
}
function Metric({ label, value, note }: { label: string; value: number; note: string }) { return <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-3xl font-bold tabular-nums my-2">{value.toLocaleString("vi-VN")}</p><p className="text-[11px] text-muted-foreground">{note}</p></div>; }
function Filter({ label, value, choices, onChange }: { label: string; value: string; choices: Record<string, string>; onChange: (value: string) => void }) { return <div className="text-xs space-y-1"><span>{label}</span><Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả</SelectItem>{Object.entries(choices).map(([key, name]) => <SelectItem key={key} value={key}>{name}</SelectItem>)}</SelectContent></Select></div>; }

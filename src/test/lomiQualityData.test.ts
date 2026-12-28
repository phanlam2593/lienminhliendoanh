import { beforeEach, describe, expect, it, vi } from "vitest";
const { from, pages } = vi.hoisted(() => ({ from: vi.fn(), pages: [] as any[] }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
import { loadQualityRows, loadQualityStats } from "@/lib/lomiQualityData";
const filters = { from: "2026-12-01", to: "2026-12-01", source: "unanswered", kind: "all", status: "all", topic: "all" };
beforeEach(() => {
 from.mockReset(); pages.length = 0;
 from.mockImplementation(() => {
  const builder: any = {};
  for (const key of ["select", "gte", "lte", "eq", "in", "not", "order"]) builder[key] = vi.fn(() => builder);
  builder.range = vi.fn(() => Promise.resolve(pages.shift()));
  builder.then = (resolve: any) => Promise.resolve({ count: 82, error: null }).then(resolve);
  return builder;
 });
});
describe("quality data reads", () => {
 it("continues after short server pages until a successful empty page", async () => {
  pages.push({ data: [{ key: "1", sample: "one", ask_count: 7, last_at: "2026-12-01" }] }, { data: [{ key: "2", sample: "two", ask_count: 2, last_at: "2026-12-01" }] }, { data: [] });
  const rows = await loadQualityRows(filters);
  expect(rows).toHaveLength(2); expect(rows[0].occurrences).toBe(7);
  const ranges = from.mock.results.map((r) => r.value.range.mock.calls[0]);
  expect(ranges).toEqual([[0, 249], [1, 250], [2, 251]]);
 });
 it("rejects a failed later page instead of exporting partial data", async () => {
  pages.push({ data: [{ key: "1", sample: "one", ask_count: 1 }] }, { data: null, error: { message: "failure" } });
  await expect(loadQualityRows(filters)).rejects.toThrow("Chưa thể xuất");
 });
 it("counts all matching rows on the server, not the 200-row legacy list", async () => {
  const stats = await loadQualityStats(filters);
  expect(stats.counts.unanswered).toBe(82); expect(stats.negative).toBe(0);
  expect(from.mock.results[0].value.select).toHaveBeenCalledWith("key", { count: "exact", head: true });
 });
});

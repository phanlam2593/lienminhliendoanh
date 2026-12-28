import { describe, expect, it } from "vitest";
import { cleanQualityContext, groupQuality, matchesQuality, qualityBuckets, qualityCsv, qualityExport, qualityKey, qualityTopic, validQualityRange, type QualityRow } from "@/lib/lomiQuality";
const row = (patch: Partial<QualityRow> = {}): QualityRow => ({ source: "feedback", id: "private-uuid", question: "Tôi đau đầu", answer: "private answer", kind: "wrong", status: "new", at: "2026-12-01", occurrences: 1, context: [], ...patch });
describe("Lomi quality — conservative grouping", () => {
 it("groups case, spacing and terminal punctuation without losing occurrence counts", () => {
  const groups = groupQuality([row(), row({ id: "2", question: "  TÔI   ĐAU ĐẦU? " })]);
  expect(groups).toHaveLength(1); expect(groups[0].occurrences).toBe(2);
 });
 it.each([["có đau đầu", "không đau đầu"], ["chó bị ốm", "cho bị ốm"], ["con đau đầu", "mẹ đau đầu"], ["đau 2 ngày", "đau 20 ngày"], ["1.5 mg", "15 mg"], ["-5 độ", "5 độ"]])("keeps meaning distinct: %s / %s", (a, b) => {
  expect(qualityKey(a)).not.toBe(qualityKey(b));
 });
 it("does not merge feedback reasons or processing statuses", () => {
  expect(groupQuality([row(), row({ kind: "offtopic" }), row({ status: "taught" })])).toHaveLength(3);
 });
 it("ranks unanswered lifetime counts without adding them to period feedback counts", () => {
  const groups = groupQuality([row(), row({ source: "unanswered", occurrences: 12, kind: "unanswered" })]);
  expect(groups[0].occurrences).toBe(12); expect(groups[0].rows[0].source).toBe("unanswered");
 });
});
describe("Lomi quality — stored context and filtering", () => {
 it("only accepts valid stored chat turns and caps to eight", () => {
  expect(cleanQualityContext({ text: "not a conversation" })).toEqual([]);
  expect(cleanQualityContext([{ r: "u", t: "question" }, { r: "a", t: 4 }, { r: "system", t: "bad" }])).toEqual([{ r: "u", t: "question" }]);
  expect(cleanQualityContext(Array.from({ length: 12 }, () => ({ r: "a", t: "reply" })))).toHaveLength(8);
 });
 it("does not infer a medical topic from free text", () => {
  expect(qualityTopic(row())).toBe("unclassified");
  expect(qualityTopic(row({ source: "stuck", kind: "unknown_med" }))).toBe("health");
 });
 it("applies source, type, status and stored topic together", () => {
  const filters = { from: "2026-12-01", to: "2026-12-31", source: "stuck", kind: "unknown_med", status: "fixed", topic: "health" };
  expect(matchesQuality(row({ source: "stuck", kind: "unknown_med", status: "fixed" }), filters)).toBe(true);
  expect(matchesQuality(row({ source: "stuck", kind: "unknown_med" }), filters)).toBe(false);
 });
 it("rejects invalid and reversed dates", () => {
  expect(validQualityRange("2026-02-30", "2026-12-31")).toBe(false);
  expect(validQualityRange("2026-12-31", "2026-12-01")).toBe(false);
  expect(validQualityRange("", "2026-12-01")).toBe(false);
  expect(validQualityRange("2026-12-01", "2026-12-01")).toBe(true);
 });
 it("covers the whole range with at most seven non-overlapping count buckets", () => {
  const buckets = qualityBuckets("2026-01-01", "2026-12-31");
  expect(buckets).toHaveLength(7); expect(buckets[0].from).toBe("2026-01-01"); expect(buckets.at(-1)?.to).toBe("2026-12-31");
 });
});
describe("Lomi quality — safe exports", () => {
 it("excludes identities, raw questions, answers, health details and context", () => {
  const safe = qualityExport([row({ question: "Nguyễn Văn A 0901234567 secret@example.com bệnh riêng", answer: "sensitive health", context: [{ r: "u", t: "private conversation" }] })]);
  const text = JSON.stringify(safe);
  for (const secret of ["Nguyễn", "0901234567", "secret@", "bệnh riêng", "sensitive", "private"]) expect(text).not.toContain(secret);
  expect(safe[0].records).toBe(1);
 });
 it("unknown kinds and statuses cannot leak arbitrary text or spreadsheet formulas", () => {
  const safe = qualityExport([row({ kind: '=HYPERLINK("secret")', status: "patient name" })]);
  expect(qualityCsv(safe)).not.toContain("HYPERLINK"); expect(qualityCsv(safe)).not.toContain("patient");
  expect(qualityCsv(safe)).toContain('"Số bản ghi"');
 });
});

// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiClassify — 03/12 tối: bộ phân loại MẢNG câu học từ dữ liệu (hồi quy logistic trên mảnh chữ), chạy trên máy, không gọi AI.
// Dạy bằng scripts/lomi-classify/train.py trên các câu đã gắn nhãn (gpt_*, dev_*; không dùng bộ giữ riêng doclap / gpt_holdout)
// → src/lib/lomiClassModel.json (chunk riêng, nạp khi rảnh như mô hình đoán dấu).
// Đặc trưng PHẢI trùng train.py: chữ thường NFC, bỏ dấu câu; từ đơn + cặp từ ("w:"), mảnh 2–4 ký tự trong từ có đệm khoảng trắng ("c:"),
// trên câu có dấu và bản bỏ dấu (tiền tố "b:"); có / không, chuẩn hoá L2. Test: src/test/lomiClassify.test.ts (so với số Python tính).
// Đây là MỘT nguồn bằng chứng cho lõi (viCore.routeVi) — không tự trả lời, không vượt lớp an toàn.
// ─────────────────────────────────────────────────────────────────────────────────────────────

export type ClassLabel = "askback" | "biz" | "chat" | "faq" | "food" | "health" | "heart" | "safety" | "tarot";
type Model = { v: number; classes: ClassLabel[]; b: number[]; scale: number; f: Record<string, number[]> };

let model: Model | null = null;
let loading: Promise<void> | null = null;

export function useClassModel(m: Model) {
  model = m;
}
export function loadClassModel(): Promise<void> {
  if (model) return Promise.resolve();
  loading ??= import("@/lib/lomiClassModel.json").then(
    (mod) => {
      model = ((mod as { default?: Model }).default ?? (mod as unknown as Model)) as Model;
    },
    () => {
      loading = null;
    },
  );
  return loading;
}
export const classReady = () => !!model;

const bare = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC").replace(/đ/g, "d");
// (Python: re.sub(r"[^\w\s]|_", " ") với \w Unicode — chữ, số; dấu kết hợp đã gộp NFC)
const clean = (t: string) =>
  t
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s]|_/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

export function classFeats(text: string): string[] {
  const out = new Set<string>();
  const c = clean(text);
  for (const [pre, s] of [["", c], ["b:", bare(c)]] as const) {
    const w = s.split(" ").filter(Boolean);
    w.forEach((x, i) => {
      out.add(`${pre}w:${x}`);
      if (i + 1 < w.length) out.add(`${pre}w:${x} ${w[i + 1]}`);
      const p = ` ${x} `;
      const chars = [...p];
      for (const n of [2, 3, 4]) for (let j = 0; j + n <= chars.length; j++) out.add(`${pre}c:${chars.slice(j, j + n).join("")}`);
    });
  }
  return [...out];
}

const memo = new Map<string, Record<ClassLabel, number> | null>();
/** Xác suất từng mảng (null khi mô hình chưa nạp). */
export function classProbs(text: string): Record<ClassLabel, number> | null {
  if (!model) return null;
  const hit = memo.get(text);
  if (hit !== undefined) return hit;
  const m = model;
  const fs = classFeats(text).filter((f) => f in m.f);
  const s = [...m.b];
  if (fs.length) {
    const k = m.scale / Math.sqrt(fs.length);
    for (const f of fs) {
      const w = m.f[f];
      for (let c = 0; c < s.length; c++) s[c] += w[c] * k;
    }
  }
  const mx = Math.max(...s);
  const e = s.map((x) => Math.exp(x - mx));
  const z = e.reduce((a, b) => a + b, 0);
  const out = Object.fromEntries(m.classes.map((c, i) => [c, e[i] / z])) as Record<ClassLabel, number>;
  if (memo.size > 300) memo.clear();
  memo.set(text, out);
  return out;
}

/** Mảng mạnh nhất và độ chắc. */
export function classTop(text: string): { label: ClassLabel; p: number; second: number } | null {
  const pr = classProbs(text);
  if (!pr) return null;
  const arr = (Object.entries(pr) as [ClassLabel, number][]).sort((a, b) => b[1] - a[1]);
  return { label: arr[0][0], p: arr[0][1], second: arr[1]?.[1] ?? 0 };
}

// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiFaqSem — 05/12 (bộ ChatGPT APP-001–200): tìm câu hỏi app theo NGHĨA, cùng cách với lomiSymptomKb.
// matchFaq chấm theo từ khoá + từ trùng, nên câu hỏi nói khác đi ("tài khoản thường có nhận ưu đãi được không", "giá app hiện ra
// có phải giá cuối cùng không") hay rơi trượt hoặc vớ nhầm câu chung chung. Ở đây mỗi FAQ là một tập "câu mẫu" = câu hỏi của FAQ
// + từng cụm từ khoá; câu người dùng được so độ giống (mảnh chữ, trọng số độ hiếm giữa các FAQ) với từng câu mẫu.
// Chỉ là lớp DỰ PHÒNG: matchFaq vẫn quyết trước; lớp này dùng khi matchFaq không chắc (xem matchFaq / AiAssistant).
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { classFeats } from "@/lib/lomiClassify";
import { FAQS, type Faq } from "@/lib/lomiFaq";

type Vec = Map<string, number>;
// khung hỏi chung — giống nhau ở mọi FAQ ("được không", "làm sao", "ở đâu", "thế nào")
const FRAME = /\b(được không|duoc khong|dc ko|dc k|đc không|có được không|làm sao|lam sao|làm thế nào|thế nào|như thế nào|the nao|ở đâu|o dau|chỗ nào|vậy|vay|ạ|nha|nhé|không|khong|ko|hông|hk|em ơi|ta|z|thì|thi|có|co|là|la|gì|gi|tôi|toi|mình|minh|anh|a|em|e|bạn|ban|ilomi|app|ứng dụng|trên|tren)\b/giu;
const clean = (t: string) => t.toLowerCase().replace(FRAME, " ").replace(/\s+/g, " ").trim();
let IDX: { f: Faq; v: Vec }[] | null = null;
let IDF: Map<string, number> | null = null;
const docsOf = (f: Faq) => [f.q.vi, ...f.kw];
function build() {
  const df = new Map<string, number>();
  const sets = FAQS.map((f) => new Set(docsOf(f).flatMap((d) => classFeats(clean(d)))));
  for (const s of sets) for (const x of s) df.set(x, (df.get(x) ?? 0) + 1);
  IDF = new Map([...df].map(([x, n]) => [x, Math.log((1 + sets.length) / (1 + n))]));
  IDX = FAQS.flatMap((f) => docsOf(f).map((d) => ({ f, v: vec(d) })));
}
function vec(t: string): Vec {
  const m = new Map<string, number>();
  for (const x of classFeats(clean(t))) {
    const w = IDF!.get(x);
    if (w && w > 0) m.set(x, w);
  }
  let n = 0;
  for (const v of m.values()) n += v * v;
  n = Math.sqrt(n) || 1;
  for (const [k, v] of m) m.set(k, v / n);
  return m;
}
/** FAQ gần nhất theo nghĩa: {f, score, second} (second = FAQ khác gần nhất). */
export function faqNearest(text: string): { f: Faq; score: number; second: number } | null {
  if (!IDX) build();
  const v = vec(text);
  if (!v.size) return null;
  const best = new Map<string, { f: Faq; s: number }>();
  for (const it of IDX!) {
    let s = 0;
    for (const [k, x] of v) {
      const u = it.v.get(k);
      if (u) s += x * u;
    }
    const b = best.get(it.f.id);
    if (!b || s > b.s) best.set(it.f.id, { f: it.f, s });
  }
  const r = [...best.values()].sort((a, b) => b.s - a.s);
  return r.length ? { f: r[0].f, score: r[0].s, second: r[1]?.s ?? 0 } : null;
}

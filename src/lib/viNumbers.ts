// Đọc số đếm trong văn bản đã chuẩn hoá, dùng chung cho phép tính và FAQ.
const DIG: Record<string, number> = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9 };
const DW = "(khong|mot|hai|ba|bon|nam|sau|bay|tam|chin)";
const TAIL = "(?: (mot|hai|ba|bon|tu|nam|lam|sau|bay|tam|chin))?";
// từ đếm đứng sau số ("ba vòng", "hai bàn", "một cây bút") — chỉ đổi chữ số khi có từ đếm, để "ba" (bố), "năm" (năm tháng) không bị đổi bừa
const COUNTER = "(?:vong|ban|phan|quyen|cay|cai|nguoi|doi|ly|coc|chai|hop|km|lan|mon|to|dia|chiec|ve|buoi|tang|qua|trai|con|bo|suat|tieng|gio|phut|dong|nghin|ngan|trieu|tr|k|tram)";
const D1 = (w?: string) => (w ? (w === "tu" ? 4 : w === "lam" ? 5 : DIG[w]) : 0);
export function numWords(n: string): string {
  return n
    .replace(new RegExp(`\\b${DW} tram ruoi\\b`, "g"), (_m, a: string) => String(DIG[a] * 100 + 50))
    .replace(new RegExp(`\\b${DW} tram(?: (?:le|linh) ${DW}| ${DW} muoi${TAIL}| muoi${TAIL})?\\b`, "g"), (_m, a: string, l?: string, t?: string, u?: string, u2?: string) =>
      String(DIG[a] * 100 + (l ? DIG[l] : t ? DIG[t] * 10 + D1(u) : u2 !== undefined || /muoi/.test(_m) ? 10 + D1(u2) : 0)))
    .replace(new RegExp(`\\b${DW} muoi${TAIL}\\b`, "g"), (_m, a: string, b?: string) => String(DIG[a] * 10 + D1(b)))
    .replace(new RegExp(`\\bmuoi${TAIL}\\b`, "g"), (_m, b?: string) => String(10 + D1(b)))
    .replace(new RegExp(`\\b${DW}(?= ${COUNTER}\\b)`, "g"), (_m, a: string) => String(DIG[a]))
    .replace(/\b(\d+) (nghin|ngan|trieu|tr|k) ruoi\b/g, (_m, a: string, u: string) => `${Number(a) + 0.5} ${u}`);
}

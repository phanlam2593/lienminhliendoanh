// 06/12 (Kir): Lomi không đoán dấu nữa — câu gõ KHÔNG DẤU (từ 3 chữ) được nhờ gõ lại có dấu. Các ca thử viết không dấu bỏ qua.
export function bareVi(t: string): boolean {
  const ws = t.normalize("NFC").match(/\p{L}+/gu) ?? [];
  const m = ws.filter((w) => /[^\x00-\x7F]/.test(w)).length;
  return ws.length >= 3 && !(m > 0 && m / ws.length >= 0.2);
}

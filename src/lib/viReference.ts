const ranks: Record<string, number> = {
  đầu:1, nhất:1, một:1, hai:2, ba:3, tư:4, bốn:4, năm:5, sáu:6, bảy:7, tám:8, chín:9, mười:10,
};
const heads = new Set("phần mục ý câu cái lựa phương số thứ".split(" "));
const fillers = new Set(("dạ à ừ ờ vậy thế còn chọn xem muốn hỏi nhờ giúp giải thích rõ kỹ hơn " +
  "mình em anh chị tôi tui tớ bạn lomi cho với về lấy là nói nhầm xin lỗi nhé nha ạ đi lại chỉ " +
  "tiên cùng theo án đó này kia ấy làm sao nào cách như gì ở đâu được không cần biết").split(" "));

// Một tham chiếu phải giải thích được toàn bộ cụm từ. Không tìm số
// bất kỳ trong câu: đó có thể là tuổi, số tiền, số ngày hoặc liều dùng.
export function resolveReference(text: string, size: number, selected?: number) {
  if (!size) return;
  const words = text.toLowerCase().normalize("NFC").match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.some((w,i) => ["không","chẳng","đừng","khỏi","chưa"].includes(w) && i < words.length - 1)) return;
  if (!words.some(w => heads.has(w)) && !(words.length === 1 && /^\d+$/.test(words[0]))) return;
  let pointer = false;
  const found = new Set<number>();
  for (const w of words) {
    if (heads.has(w)) continue;
    if (["đó","kia","này","ấy"].includes(w)) pointer = true;
    if (fillers.has(w)) continue;
    const rank = /^\d+$/.test(w) ? Number(w) : Object.prototype.hasOwnProperty.call(ranks,w) ? ranks[w] : undefined;
    if (rank !== undefined) found.add(rank - 1);
    else if (w === "cuối") found.add(size - 1);
    else if (w === "sau" || w === "trước" || w === "tiếp") {
      if (selected !== undefined) found.add(selected + (w === "trước" ? -1 : 1));
      else if (size === 2 && w !== "tiếp") found.add(w === "sau" ? 1 : 0);
      else return "ask";
    } else return;
  }
  if (!found.size) return pointer ? selected ?? "ask" : undefined;
  const [index] = found;
  return found.size === 1 && index >= 0 && index < size ? index : "ask";
}

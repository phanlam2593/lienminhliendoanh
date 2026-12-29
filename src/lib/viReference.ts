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

// Lựa chọn nhiều mục trong một danh sách có thứ tự. Không suy diễn
// nếu một toán hạng chứa dữ kiện ngoài ngữ pháp tham chiếu.
export function resolveSelection(text: string, size: number, selected?: number, prior?: number[]): number[] | "ask" | undefined {
  if (size < 2 || text.length > 240) return;
  // Giữ cụm thứ tự nguyên nghĩa trước khi tách liên từ “cùng”.
  const n = text.normalize("NFC").toLowerCase().trim().replace(/[.!?…]+$/u,"").replace(/\s+/gu," ")
    .replace(/(^| )cuối cùng(?= |,|$)/gu, "$1cuối")
    .replace(/(^| )đầu tiên(?= |,|$)/gu, "$1đầu");
  // “Còn lại” lấy phần bù của lần chọn gần nhất trong đúng danh sách.
  const universe = Array.from({length:size},(_,i)=>i);
  const rest = /^(?:(?:cho|giúp|xin|mình|tôi|em|anh|chị|tớ|tui|muốn|chọn|xem|hỏi|lấy|giải thích|còn) )*(?:những |các )?(?:mục|phần|ý|câu|lựa chọn) (?:còn lại|khác)(?: thì sao| nữa)?(?: nhé| ạ| đi| nha)?$/u;
  if (rest.test(n)) {
    const last = prior ?? (selected === undefined ? [] : [selected]);
    if (!last.length || !last.every(i=>universe.includes(i))) return "ask";
    const remaining = universe.filter(i=>!last.includes(i));
    return remaining.length ? remaining : "ask";
  }
  const all = /^(?:(?:cho|giúp|xin|mình|tôi|em|anh|chị|tớ|tui|muốn|chọn|xem|hỏi|lấy|giải thích) )*(?:tất cả|toàn bộ|cả (hai|ba|bốn|năm|\d+))(?: (?:các )?(?:mục|phần|ý|câu|lựa chọn))?(?: (?:nhé|ạ|đi|nha))?$/u;
  const [include, exclude, extra] = n.split(/,? (?:ngoại trừ|trừ|bỏ qua) /u);
  if (extra !== undefined) return;
  const every = all.exec(include);
  if (!every && !/(?:^| )(?:mục|phần|ý|câu|thứ|số|cái|lựa chọn|phương án)(?= |$)/u.test(include)) return;
  const read = (phrase:string) => {
    const parts = phrase.split(/(?:, *| +)(?:(?:và|với|cùng|rồi(?: đến)?|hoặc|hay) +)|, */u);
    const indexes = new Set<number>();
    let unclear = /(?:^| )(?:hoặc|hay)(?= |$)/u.test(phrase);
    for (const part of parts) {
      const bare = /^(?:\d+|một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mười|đầu|cuối)(?: (?:ạ|nhé|nha))?$/u.test(part);
      const ref = resolveReference(bare ? "mục "+part : part, size, selected);
      if (ref === undefined) return;
      if (ref === "ask") unclear = true;
      else indexes.add(ref);
    }
    return unclear ? "ask" as const : [...indexes];
  };
  if (!every && exclude === undefined && !/(?:,| (?:và|với|cùng|rồi|hoặc|hay) )/u.test(include)) return;
  const wanted = every ? universe : read(include);
  const omitted = exclude === undefined ? [] : read(exclude);
  if (!wanted || !omitted) return;
  if (every?.[1] && (ranks[every[1]] ?? Number(every[1])) !== size) return "ask";
  if (wanted === "ask" || omitted === "ask") return "ask";
  const result = wanted.filter(i=>!omitted.includes(i));
  return result.length ? result : "ask";
}

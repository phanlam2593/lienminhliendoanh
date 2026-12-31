const ranks: Record<string, number> = {
  đầu:1, nhất:1, một:1, hai:2, ba:3, tư:4, bốn:4, năm:5, sáu:6, bảy:7, tám:8, chín:9, mười:10,
};
const heads = new Set("phần mục ý câu cái lựa phương số thứ".split(" "));
const fillers = new Set(("dạ à ừ ờ vậy thế còn chọn xem muốn hỏi nhờ giúp giải thích rõ kỹ hơn " +
  "mình em anh chị tôi tui tớ bạn lomi cho với về lấy là nói nhầm xin lỗi nhé nha ạ đi lại chỉ " +
  "tiên cùng theo án đó này kia ấy làm sao nào cách như gì ở đâu được không cần biết").split(" "));

function referenceText(text:string) {
  return text.normalize("NFC").toLowerCase().trim().replace(/[.!?…]+$/u,"").replace(/\s+/gu," ")
    .replace(/(^| )(?:gợi ý|câu hỏi)(?= |,|$)/gu,"$1mục");
}

const rest = /^(?:(?:cho|giúp|xin|mình|tôi|em|anh|chị|tớ|tui|muốn|chọn|xem|hỏi|lấy|giải thích|còn) )*(?:những |các )?(?:mục|phần|ý|câu|lựa chọn) (?:còn lại|khác)(?: thì sao| nữa)?(?: nhé| ạ| đi| nha)?$/u;
export function asksForRemaining(text:string) {
  return rest.test(referenceText(text));
}

// Một tham chiếu phải giải thích được toàn bộ cụm từ. Không tìm số
// bất kỳ trong câu: đó có thể là tuổi, số tiền, số ngày hoặc liều dùng.
export function resolveReference(text: string, size: number, selected?: number) {
  if (!size) return;
  const words = referenceText(text).match(/[\p{L}\p{N}]+/gu) ?? [];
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
  const n = referenceText(text)
    .replace(/(^| )cuối cùng(?= |,|$)/gu, "$1cuối")
    .replace(/(^| )đầu tiên(?= |,|$)/gu, "$1đầu");
  // “Còn lại” lấy phần bù của lần chọn gần nhất trong đúng danh sách.
  const universe = Array.from({length:size},(_,i)=>i);
  const last = prior ?? (selected === undefined ? [] : [selected]);
  if (rest.test(n)) {
    if (!last.length || !last.every(i=>universe.includes(i))) return "ask";
    const remaining = universe.filter(i=>!last.includes(i));
    return remaining.length ? remaining : "ask";
  }
  const all = /^(?:(?:cho|giúp|xin|mình|tôi|em|anh|chị|tớ|tui|muốn|chọn|xem|hỏi|lấy|giải thích) )*(?:tất cả|toàn bộ|cả (hai|ba|bốn|năm|\d+))(?: (?:các )?(?:mục|phần|ý|câu|lựa chọn))?(?: (?:nhé|ạ|đi|nha))?$/u;
  const hasHead = (phrase:string) => /(?:^| )(?:mục|phần|ý|câu|thứ|số|cái|lựa chọn|phương án)(?= |$)/u.test(phrase);
  const endpoint = (part:string) => {
    const bare = /^(?:\d+|một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mười|đầu|cuối)(?: (?:ạ|nhé|nha|đi))?$/u.test(part);
    return resolveReference(bare ? "mục "+part : part, size, selected);
  };
  const interval = / +(?:đến|tới) +| *[–—-] */u;
  const read = (phrase:string) => {
    const parts = phrase.split(/(?:, *| +)(?:(?:và|với|cùng|rồi(?: đến)?|hoặc|hay) +)|, */u);
    const indexes = new Set<number>();
    let unclear = /(?:^| )(?:hoặc|hay)(?= |$)/u.test(phrase);
    for (const part of parts) {
      const bounds = part.split(interval);
      if (bounds.length > 2) return;
      if (bounds.length === 2) {
        const start = endpoint(bounds[0].replace(/^(.*? )?từ /u,(_,lead)=>lead ?? ""));
        const end = endpoint(bounds[1]);
        if (start === undefined || end === undefined) return;
        if (start === "ask" || end === "ask" || start > end) unclear = true;
        else for(let i=start;i<=end;i++) indexes.add(i);
        continue;
      }
      const ref = endpoint(part);
      if (ref === undefined) return;
      if (ref === "ask") unclear = true;
      else indexes.add(ref);
    }
    return unclear ? "ask" as const : [...indexes];
  };
  // Chỉnh tập đang xem nhưng giữ số thứ tự của danh sách ban đầu.
  const edit = /^(?:(?:cho|giúp|mình|tôi|em|anh|chị|tớ|tui|muốn|chọn|xem|lấy) )*(thêm|bỏ|loại|đổi|thay) (.+)$/u.exec(n);
  if (edit && hasHead(edit[2])) {
    const replace = edit[1] === "đổi" || edit[1] === "thay";
    const operands = replace ? edit[2].split(/ (?:thành|sang|bằng) /u) : [edit[2]];
    if (replace && operands.length !== 2) return;
    const targets = read(operands[0]);
    const next = replace ? read(operands[1]) : [];
    if (!targets || !next) return;
    if (targets === "ask" || next === "ask" || !last.length || !last.every(i=>universe.includes(i))) return "ask";
    if (edit[1] === "thêm") return [...new Set([...last,...targets])];
    if (!targets.every(i=>last.includes(i))) return "ask";
    if (replace) {
      if (targets.length !== 1 || next.length !== 1) return "ask";
      return [...new Set(last.map(i=>i===targets[0] ? next[0] : i))];
    }
    const kept = last.filter(i=>!targets.includes(i));
    return kept.length ? kept : "ask";
  }
  const [include, exclude, extra] = n.split(/,? (?:ngoại trừ|trừ|bỏ qua) /u);
  if (extra !== undefined) return;
  const every = all.exec(include);
  if (!every && !hasHead(include)) return;
  if (!every && exclude === undefined && !interval.test(include) && !/(?:,| (?:và|với|cùng|rồi|hoặc|hay) )/u.test(include)) return;
  const wanted = every ? universe : read(include);
  const omitted = exclude === undefined ? [] : read(exclude);
  if (!wanted || !omitted) return;
  if (every?.[1] && (ranks[every[1]] ?? Number(every[1])) !== size) return "ask";
  if (wanted === "ask" || omitted === "ask") return "ask";
  const result = wanted.filter(i=>!omitted.includes(i));
  return result.length ? result : "ask";
}

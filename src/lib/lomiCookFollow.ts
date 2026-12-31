// ─────────────────────────────────────────────────────────────────────────────
// B6 (02/12/2026) — CÂU HỎI NỐI sau một công thức nấu (chạy trên máy, không AI).
// Đo B6: sau "cách nấu canh chua cá lóc" mà hỏi "không có dứa thì thay bằng gì", "nấu bao lâu thì được", "không có lò thì sao"
// → Lomi nói "chưa hiểu". Câu nối này chỉ có nghĩa khi đọc cùng công thức vừa đưa (ngữ cảnh), nên lib/AiAssistant gọi hàm này khi lượt trước
// là công thức (🍳 **Tên món** (khoảng N phút)) và lượt này Lomi bí.
//   • hỏi THỜI GIAN  → lấy số phút từ chính công thức
//   • THIẾU / THAY nguyên liệu, dụng cụ → bảng thay thế thường dùng trong bếp nhà (SUBS); không có trong bảng → hướng dẫn chung, nói thật
// ─────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { VN } from "@/lib/viMatch";

// [các tên gọi (có dấu), cách thay]
const SUBS: [string[], string][] = [
  [["dứa", "thơm", "khóm"], "cà chua chín + chút me (hoặc khế chua) — vẫn ra vị chua ngọt, chỉ bớt mùi thơm của dứa"],
  [["me", "me chua"], "chanh, giấm gạo, khế chua hoặc sấu — cho từ từ rồi nếm, vì chanh / giấm chua gắt hơn me"],
  [["cà chua"], "ớt chuông đỏ hoặc một chút tương cà để có màu; vị chua thì thêm ít me / chanh"],
  [["lò", "lò nướng"], "hấp cách thuỷ, nồi chiên không dầu, hoặc nồi cơm điện (nấu như hấp) — nhiệt nhẹ, đậy kín, canh thời gian lâu hơn chút"],
  [["nồi chiên không dầu", "nồi chiên"], "chảo chống dính lửa vừa (lật đều tay) hoặc lò nướng"],
  [["nồi áp suất"], "nồi thường, ninh lửa nhỏ lâu hơn khoảng gấp đôi thời gian"],
  [["nước mắm"], "muối + chút đường, hoặc nước tương (xì dầu)"],
  [["nước tương", "xì dầu"], "nước mắm pha loãng hoặc muối + chút đường"],
  [["đường"], "mật ong hoặc đường phèn — mật ong ngọt hơn nên bớt khoảng 1/3"],
  [["bột ngọt", "mì chính"], "hạt nêm, hoặc chút đường phèn + nước hầm xương cho ngọt tự nhiên"],
  [["hạt nêm"], "muối + chút đường, nước luộc xương / tôm khô cho ngọt"],
  [["sữa tươi"], "sữa đặc pha với nước ấm (khoảng 1 phần sữa đặc : 3 phần nước, bớt đường trong công thức) hoặc sữa bột pha"],
  [["sữa đặc"], "sữa tươi + đường (đun cho sệt lại)"],
  [["bột năng"], "bột bắp (bột ngô) — tạo sệt tương tự, hoà nước lạnh trước khi cho vào"],
  [["bột bắp", "bột ngô"], "bột năng hoặc bột mì (dùng ít hơn)"],
  [["hành tím"], "hành tây hoặc tỏi phi"],
  [["sả"], "lá chanh hoặc gừng — mùi khác nhưng vẫn thơm"],
  [["rau thơm", "ngò", "ngò gai", "rau om"], "hành lá hoặc loại rau thơm nhà đang có"],
  [["giá"], "bắp cải thái sợi hoặc dưa leo"],
  [["bơ"], "dầu ăn (bớt khoảng 1/4 lượng) — món bánh sẽ kém béo thơm hơn"],
  [["rượu", "rượu trắng"], "nước gừng đập dập — để khử mùi tanh"],
  [["cá lóc"], "cá basa, cá diêu hồng hoặc cá trê"],
  [["thịt bò"], "thịt heo nạc hoặc gà — điều chỉnh thời gian theo loại thịt, nếu dùng gà thì phần dày nhất cần đạt 74°C"],
  [["trứng"], "món mặn: đậu hũ non; bánh: khó thay hoàn toàn, nên dùng trứng"],
];

const TIME_ASK = VN(/\b(bao lâu|mấy phút|bao nhiêu phút|mấy tiếng|mất bao lâu|lâu không|lâu ko|lâu hông|nấu lâu|hầm lâu|ninh lâu|bao giờ (thì )?(chín|được|xong))\b/);
const SUB_ASK = VN(/\b(không có|ko có|k có|hông có|hổng có|hết|thiếu|thay|thế bằng|dùng .{1,20} thay|bỏ qua|không dùng|ko dùng)\b/);

/** Trả lời câu hỏi nối về công thức vừa đưa; null = không phải câu nối loại này. */
export function recipeFollow(text: string, prevRecipe: string): string | null {
  const m = /^🍳 \*\*([^*]+)\*\* \(khoảng (\d+) phút\)/u.exec(prevRecipe.trim());
  if (!m) return null;
  const name = m[1];
  const mins = Number(m[2]);
  const n = ` ${normalizeVi(text)} `;
  if (n.trim().split(" ").length > 16) return null;
  if (TIME_ASK.test(n) && !SUB_ASK.test(n)) {
    const h = mins >= 90 ? ` (khoảng ${Math.round((mins / 60) * 10) / 10} tiếng)` : "";
    return `Món **${name}** tính cả sơ chế mất khoảng **${mins} phút**${h} nha ⏱️ Phần ninh / hầm / kho là lâu nhất — nêm nếm và thử độ mềm trước khi tắt bếp. Muốn nhanh hơn thì cắt nguyên liệu nhỏ hơn hoặc dùng nồi áp suất.`;
  }
  if (!SUB_ASK.test(n)) return null;
  // tìm nguyên liệu / dụng cụ người dùng nhắc
  let best: [string, string] | null = null;
  for (const [names, how] of SUBS) {
    for (const nm of names) {
      if (VN(new RegExp(`\\b${nm}\\b`)).test(n) && (!best || nm.length > best[0].length)) best = [nm, how];
    }
  }
  if (best) return `Làm **${name}** mà không có **${best[0]}** thì thay bằng: ${best[1]} 👍 Thay xong nhớ nếm lại cho vừa khẩu vị nhà mình nha.`;
  const what = /\b(?:không có|ko có|k có|hết|thiếu)\s+([^\s,.?!]+(?:\s+[^\s,.?!]+)?)/iu.exec(text)?.[1];
  return `Làm **${name}** mà thiếu ${what ? `**${what}**` : "một nguyên liệu"} thì thường vẫn nấu được nha 🙂 Nguyên liệu phụ (rau thơm, gia vị nêm) bỏ bớt cũng không sao; nguyên liệu chính thì chọn loại có vị / độ chín gần giống. Bạn nói Lomi đang có sẵn gì, Lomi gợi ý cách thay sát hơn nè.`;
}

// Only answer short substitution requests for ingredients actually used here.
// Exact accented names keep "me" separate from "mè" and "mẹ".
export function recipeSubstitution(input:string, name:string, steps:string[]) {
  const text=input.normalize("NFC").toLowerCase().replace(/[?!.]+$/u,"").trim();
  const ask=text.replace(/^(?:(?:nhà )?(?:mình|em|tôi|anh) )?/u,"");
  const recipe=" "+steps.join(" ").toLowerCase().replace(/[^\p{L}]+/gu," ")+" ";
  const lead=ask.replace(/^(?:không có|hết|thiếu|thay|không dùng) /u,"");
  for(const [names,substitute] of SUBS) {
    if(!names.some(n=>recipe.includes(" "+n+" "))) continue;
    for(const ingredient of names){
      if(!lead.startsWith(ingredient)) continue;
      const rest=lead.slice(ingredient.length);
      if(lead===ask && !rest.startsWith(" thay")) continue;
      if(!/^(?: thì)?(?: thay(?: bằng| thế bằng)?(?: gì| cái gì)| sao| làm sao| được không)?(?: ạ| vậy)?$/u.test(rest)) continue;
      return {ingredient:names[0],content:`Với **${name}**, bạn có thể thay **${ingredient}** bằng ${substitute}. Hương vị sẽ hơi khác, bạn nêm lại từng chút nhé.`};
    }
  }
}

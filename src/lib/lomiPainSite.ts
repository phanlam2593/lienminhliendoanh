import { switchesPatient } from "./lomiSymptomContext";
import { dropNegated } from "./viMatch";

// Đọc cụm giải phẫu đầy đủ, giữ dấu ở "đầu", "gối", "cổ" và "tay".
const locations = {
  knee: { word: /(?:đầu gối|khớp gối|gối)/, label: "đầu gối", sx: "jointpain" },
  back: { word: /(?:thắt lưng|lưng dưới|vùng lưng|lưng)/, label: "lưng", sx: "backpain" },
  neck: { word: /(?:cổ vai gáy|vai gáy|cổ gáy|sau gáy|vùng gáy)/, label: "cổ vai gáy", sx: "neckpain" },
  shoulder: { word: /(?:khớp vai|bả vai|vai)/, label: "vai", sx: "jointpain" },
  wrist: { word: /(?:khớp cổ tay|cổ tay)/, label: "cổ tay", sx: "jointpain" },
  finger: { word: /(?:đầu |đầu các |khớp )?ngón tay/, label: "ngón tay", sx: "" },
  toe: { word: /(?:đầu |đầu các |khớp )?ngón chân/, label: "ngón chân", sx: "" },
} as const;
type Site = keyof typeof locations;
export type PainSite = { site: Site; side?: string };
type Previous = { patient?: string; painSite?: PainSite; med?: { id: string } };
const cardSites: Record<string, Site> = { "dau-goi": "knee", "dau-lung": "back", "dau-vai-gay": "neck" };
const pain = "(?:đau|nhức|mỏi|đau nhức|đau mỏi|đau nhói|nhức mỏi|đau âm ỉ)";
const rules = (Object.keys(locations) as Site[]).map(site => {
  const region = locations[site].word.source;
  return { site, re: new RegExp(`(?:^| )(?:${pain} (?:ở |vùng |cả hai |cả |hai )?${region}|${region}(?: bên| trái| phải| tôi| em| mình| bị| hay| cứ| rất| tự nhiên){0,5} ${pain})(?= |$)`, "u") };
});

const warnings = {
  back: "Nếu tê hoặc yếu cả hai chân, mất cảm giác vùng kín hay thay đổi kiểm soát đại tiểu tiện, đi cấp cứu ngay.",
  knee: "Khám gấp nếu gối biến dạng, sưng nhiều, kẹt khớp, không đứng được hoặc nóng đỏ kèm sốt.",
  neck: "Khám sớm nếu đau lan xuống tay, tê rần hoặc tay lạnh.",
  shoulder: "Đi khám sớm nếu đau tăng, yếu tay hoặc khó nâng cánh tay. Nếu kèm đau ngực, khó thở, gọi 115.",
  wrist: "Khám nếu đau kéo dài, tê các ngón hoặc cầm nắm yếu đi.",
  finger: "Khám sớm nếu đau tăng, sưng đỏ, có mủ, tê hoặc khó cử động ngón tay.",
  toe: "Khám sớm nếu ngón chân sưng nóng đỏ, có vết thương, tê bì hoặc bạn bị tiểu đường.",
};
const care = {
  knee: "Giảm tải cho gối, tránh đứng lâu và chườm lạnh qua khăn. Nếu đau không đỡ sau vài tuần, nên khám cơ xương khớp.",
  back: "Nếu đau nhẹ và không có dấu hiệu cảnh báo, hãy vận động vừa sức, tránh nằm bất động lâu. Khám sớm nếu đau tăng, đau về đêm hoặc ảnh hưởng sinh hoạt.",
  neck: "Thử đổi tư thế thường xuyên, chườm ấm qua khăn và cử động cổ nhẹ trong giới hạn dễ chịu. Tránh tự bẻ cổ.",
  shoulder: "Bạn đau khi giơ tay hay cả lúc nghỉ? Nếu không do chấn thương, tạm tránh mang nặng và cử động nhẹ trong giới hạn không đau.",
  wrist: "Tạm giảm động tác gập cổ tay lặp lại hoặc nắm chặt. Bạn có tê ngón cái, ngón trỏ hay ngón giữa, nhất là về đêm không?",
  finger: "Bạn đau ở đầu ngón, quanh móng hay tại khớp? Có vết xước, sưng đỏ hoặc vừa bị va đập không?",
  toe: "Kiểm tra xem móng có chọc vào da, giày có ép ngón hoặc có vết thương không. Tránh giày chật.",
};
const sources: Partial<Record<Site, string>> = { knee: "Knee pain", back: "Back pain", neck: "Neck pain and stiff neck" };

export function painSiteReply(input: string, prev?: Previous) {
  if (switchesPatient(input, prev?.patient)) prev = undefined;
  const text = dropNegated(input.normalize("NFC").toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (!text || /(?:^| )(?:bé|trẻ em|con tôi|mang thai|có bầu|thú cưng|mèo|chó|tarot|dịch sang)(?: |$)/.test(text)) return;
  const matches = rules.filter(r => r.re.test(text));
  const current = matches[0]?.site;
  const last = prev?.painSite?.site ?? cardSites[prev?.med?.id ?? ""];
  const site = current ?? last;
  if (!site || (!current && /(?:^| )(?:mẹ|bố|ba|vợ|chồng|con|em gái|anh trai) (?:tôi|em|mình|bị)/.test(text))) return;
  const side = text.match(/(?:^| )(?:bên |phía |gối |vai |lưng |tay |chân |^)(trái|phải)(?! (?:làm|đi|ăn|uống|khám|dùng|sao|không))(?= |$)/)?.[1]
    ?? (!current ? prev?.painSite?.side : undefined);
  const { label, sx } = locations[site];
  const where = site === "back" && text.includes("lưng dưới") ? "lưng dưới"
    : (site === "finger" || site === "toe") && text.includes("đầu ngón") ? "đầu " + label : label;
  const name = where + (side ? " bên " + side : "");
  const answer = (body: string, urgent = false) => ({
    content: body + (sources[site] ? "\n\n📚 Nguồn: NHS – " + sources[site] : ""),
    urgent, label, sx: sx ? [sx] : [], painSite: { site, side }, localSymptom: undefined,
  });

  // Các dấu hiệu này có thể chỉ xuất hiện sau khi đã hỏi về đau lưng.
  const active = text.replace(/(?:không|chưa) (?:bị |có |còn )?(?:tê|yếu|bí tiểu|khó tiểu|tiểu không tự chủ|mất cảm giác)/gu, " ");
  const bilateral = /(?:tê|yếu|đau|đau lan|ngứa ran) (?:bì |xuống |cả )*(?:hai|2) chân|(?:hai|2) chân (?:đều |bị )?(?:tê|yếu)/.test(active);
  const saddle = /(?:tê|mất cảm giác) (?:ở |quanh )?(?:vùng kín|hậu môn|vùng sinh dục)/.test(active);
  const bladder = /bí tiểu|không (?:đi )?tiểu (?:được|nổi)|khó (?:đi )?tiểu|(?:tiểu|đại tiện|tiểu tiện|đi ngoài) (?:tiện )?không (?:tự chủ|kiểm soát|được)|(?:mất|không) kiểm soát (?:được )?(?:tiểu|đại tiện|bàng quang)/u.test(active);
  if ((site === "back" || matches.some(m => m.site === "back")) && (bilateral || saddle || bladder))
    return answer("🚨 **Đi cấp cứu ngay**. Đau lưng kèm thay đổi đại tiểu tiện, tê vùng kín hoặc tê yếu cả hai chân có thể do chèn ép thần kinh nghiêm trọng. Nhờ người đưa đi hoặc gọi 115, đừng tự lái xe.", true);
  if (site === "knee" && /không (?:thể )?(?:đứng|đi lại|đi|duỗi|gập|cử động|chịu lực)(?: lên| chân| gối| được| nổi|$)|không (?:thể )?chống chân|kẹt khớp|khuỵu gối|gối biến dạng|sưng (?:rất )?to|sưng nhiều|đỏ nóng|nóng đỏ/.test(text))
    return answer("⚠️ **Khám gấp trong ngày** vì có dấu hiệu bất thường ở đầu gối. Không cố đứng chịu lực hay ép gập duỗi gối. Nếu kèm sốt và gối nóng đỏ, đến cấp cứu ngay.", true);
  if (/(?:^| )(?:thuốc|dán cao|ngâm|châm cứu|bấm huyệt|thiếu|vitamin|omega|sau sinh|ngã|tai nạn|té|gãy|đau bụng|đau ngực|khó thở|sốt|tiểu buốt|tiểu ra máu|đau đầu bên|là gì|có lây|ở đâu gần|hôm trước đã khỏi)(?: |$)/.test(text)) return;
  if (matches.length > 1 && !(site === "neck" && matches[1].site === "shoulder")) return;
  if (/(?:^| )(?:năm ngoái|đã khỏi|khỏi rồi|hồi nhỏ|hết đau|từng bị|tập gym có nên)(?: |$)/.test(text)) return;
  if (site === "wrist" && /(?:tê|châm chích|kim châm)/.test(active) && /(?:ngón|bàn tay|ban đêm|về đêm)/.test(text))
    return answer("Đau cổ tay kèm tê các ngón, nhất là về đêm, có thể liên quan đến chèn ép thần kinh. Tránh gập cổ tay lâu, nên khám sớm nếu tê tăng hoặc yếu tay.\n\n📚 Nguồn: NHS – Carpal tunnel syndrome");
  if ((site === "finger" || site === "toe") && /(?:quanh móng|có mủ|sưng đỏ|đỏ lan)/.test(text))
    return answer(`Với đau ${label} kèm bất thường quanh móng, tránh tự chích hoặc nặn. Nếu sưng đỏ, có mủ hoặc đau tăng, hãy khám trong ngày.`);
  if (site === "back" && /đau lan (?:xuống |ra )?(?:mông|chân)|tê (?:một |bên )?chân/.test(active))
    return answer("Đau lưng lan xuống chân có thể liên quan đến kích thích dây thần kinh. Hãy khám sớm để kiểm tra cảm giác và sức cơ. " + warnings.back);
  if (!current) {
    if (/^(?:giờ |em |mình |tôi )*(?:làm sao|nên làm gì|chăm sóc thế nào|làm sao cho đỡ)(?: ạ)?$/.test(text))
      return answer(`Với đau **${name}**, bạn có thể lưu ý những điều sau. ${care[site]} ${warnings[site]}`);
    if (/^(?:giờ |em |mình |tôi )*(?:đau hơn|đau tăng dần|không đỡ|nặng hơn|khám khoa nào|đi khám ở đâu|khám ở đâu|\d+ (?:ngày|tuần|tháng))(?: rồi| ạ)?$/.test(text))
      return answer(`Với đau **${name}** kéo dài hoặc nặng lên, nên khám cơ xương khớp để kiểm tra. ${warnings[site]}`);
    if (site === "neck" && /(?:xoay|quay|cúi|ngửa|nghiêng) (?:cổ|đầu|sang|qua)/.test(text))
      return answer("Nếu quay cổ gây đau, đừng cố xoay hết tầm hay tự bẻ cổ. Tránh lái xe khi cổ bị hạn chế vận động. " + warnings.neck);
    if (!side || !/^(?:còn |ở |là |đau |chỉ )*(?:bên |phía )?(?:trái|phải)(?: thì sao| thôi| nữa| ạ)?$/.test(text)) return;
    return answer(`Đau **${name}** cũng cần xem mức đau và khả năng vận động. Đổi bên chưa đủ để xác định nguyên nhân. ${warnings[site]}`);
  }
  // Câu chỉ nêu tên chung tiếp tục dùng thẻ đầy đủ của kho.
  if (site === "knee" && !side) return;
  if (!side && /(?:^| )(?:đau (?:thắt )?lưng(?: dưới)?|(?:đau|nhức) (?:đầu |khớp )?gối|(?:đầu )?gối (?:bị |hay |cứ |lại )?đau|đau vai gáy|mỏi cổ vai gáy)$/.test(text)) return;
  if (/(?:nên ăn|kiêng|nguyên nhân|vì sao|bài tập|cách chữa)/.test(text)) return;
  if (site === "finger" && where.startsWith("đầu ")) return answer(`**Đau ${name}**. Có vết xước, sưng đỏ quanh móng hay vừa bị va đập không? ${warnings.finger}`);
  return answer(`**Đau ${name}**. ${care[site]}\n\n${warnings[site]}`);
}

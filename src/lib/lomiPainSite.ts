import { painSpelling } from "./lomiPainSpelling";
import { switchesPatient } from "./lomiSymptomContext";
import { dropNegated } from "./viMatch";

// Đọc cụm giải phẫu đầy đủ, giữ dấu ở "đầu", "gối", "cổ" và "tay".
const locations = {
  ankle: { word: /(?:khớp cổ chân|cổ chân|mắt cá chân)/, label: "cổ chân", sx: "jointpain" },
  sole: { word: /(?:gan|lòng) bàn chân/, label: "lòng bàn chân", sx: "" },
  instep: { word: /mu bàn chân/, label: "mu bàn chân", sx: "" },
  heel: { word: /gót chân/, label: "gót chân", sx: "" },
  calf: { word: /bắp chân/, label: "bắp chân", sx: "" },
  elbow: { word: /(?:khớp khuỷu tay|khuỷu tay|khuỷu|cùi chỏ|cùi trỏ)/, label: "khuỷu tay", sx: "jointpain" },
  arm: { word: /(?:cánh tay|bắp tay|cẳng tay)/, label: "cánh tay", sx: "" },
  knee: { word: /(?:sau đầu gối|khoeo chân|đầu gối|khớp gối|gối)/, label: "đầu gối", sx: "jointpain" },
  back: { word: /(?:thắt lưng|lưng dưới|vùng lưng|lưng)/, label: "lưng", sx: "backpain" },
  neck: { word: /(?:cổ vai gáy|vai gáy|cổ gáy|sau gáy|vùng gáy)/, label: "cổ vai gáy", sx: "neckpain" },
  shoulder: { word: /(?:khớp vai|bả vai|vai)/, label: "vai", sx: "jointpain" },
  wrist: { word: /(?:khớp cổ tay|cổ tay)/, label: "cổ tay", sx: "jointpain" },
  finger: { word: /(?:đầu |đầu các |khớp )?ngón tay(?: cái| trỏ| giữa| áp út| út)?/, label: "ngón tay", sx: "" },
  toe: { word: /(?:đầu |đầu các |khớp )?ngón chân(?: cái| út)?/, label: "ngón chân", sx: "" },
} as const;
type Site = keyof typeof locations;
export type PainSite = { site: Site; side?: string; where?: string; asked?: boolean };
type Previous = { patient?: string; painSite?: PainSite; med?: { id: string } };
const cardSites: Record<string, Site> = { "dau-goi": "knee", "dau-lung": "back", "dau-vai-gay": "neck" };
const pain = "(?:đau|nhức|mỏi|đau nhức|đau mỏi|đau nhói|nhức mỏi|đau âm ỉ)";
const rules = (Object.keys(locations) as Site[]).map(site => {
  const region = locations[site].word.source;
  return { site, re: new RegExp(`(?:^| )(?:${pain} (?:ở |vùng |cả hai |cả |hai |phía ){0,2}${region}|${region}(?: bên| trái| phải| tôi| em| mình| bị| hay| cứ| rất| tự nhiên){0,5} ${pain})(?= |$)`, "u") };
});

const footWarning = "Khám sớm nếu đau tăng, bàn chân tê, có vết thương hoặc bạn bị tiểu đường. Nếu chân lạnh tái, mất cảm giác hoặc biến dạng, đi cấp cứu ngay.";
const warnings = {
  ankle: footWarning, sole: footWarning, instep: footWarning, heel: footWarning,
  calf: "Nếu một chân sưng, nóng hoặc đỏ, cần khám gấp để loại trừ cục máu đông. Nếu kèm khó thở hoặc đau ngực, gọi 115 ngay.",
  elbow: "Khám sớm nếu khớp sưng nóng, đau tăng, tê bàn tay hoặc khó gập duỗi.",
  arm: "Nếu đau đột ngột kèm tức ngực, khó thở, vã mồ hôi hoặc yếu một bên người, gọi 115 ngay.",

  back: "Nếu tê hoặc yếu cả hai chân, mất cảm giác vùng kín hay thay đổi kiểm soát đại tiểu tiện, đi cấp cứu ngay.",
  knee: "Khám gấp nếu gối biến dạng, sưng nhiều, kẹt khớp, không đứng được hoặc nóng đỏ kèm sốt.",
  neck: "Khám sớm nếu đau lan xuống tay, tê rần hoặc tay lạnh.",
  shoulder: "Đi khám sớm nếu đau tăng, yếu tay hoặc khó nâng cánh tay. Nếu kèm đau ngực, khó thở, gọi 115.",
  wrist: "Khám nếu đau kéo dài, tê các ngón hoặc cầm nắm yếu đi.",
  finger: "Khám sớm nếu đau tăng, sưng đỏ, có mủ, tê hoặc khó cử động ngón tay.",
  toe: "Khám sớm nếu ngón chân sưng nóng đỏ, có vết thương, tê bì hoặc bạn bị tiểu đường.",
};
const care = {
  ankle: "Bạn có vừa trẹo chân hay bị sưng quanh mắt cá không? Nếu đau nhẹ, tạm giảm đi lại, kê cao chân và chườm lạnh qua khăn.",
  sole: "Bạn đau gần gót, ở vòm chân hay dưới các ngón? Kiểm tra xem có vết xước, chai da hay dị vật. Tạm giảm đứng lâu và đi giày có đệm.",
  instep: "Kiểm tra xem dây giày có siết lên mu chân không. Tạm giảm chạy nhảy, nới dây giày và kê cao chân khi nghỉ.",
  heel: "Nếu đau nhất ở những bước đầu sau khi ngủ dậy hoặc ngồi lâu, một khả năng là viêm cân gan chân. Thử giày có đệm gót và tránh đi chân trần trên nền cứng.",
  calf: "Bạn đau sau vận động hay cả lúc nghỉ? So sánh hai chân xem có bên nào sưng, nóng hoặc đổi màu không.",
  elbow: "Bạn đau mặt trong, mặt ngoài hay sau khuỷu? Tạm giảm động tác xoay vặn, cầm nắm nặng và tránh tì khuỷu lên mặt cứng.",
  arm: "Bạn đau khi cử động hay cả lúc nghỉ? Nếu đau nhẹ sau vận động, tạm giảm mang nặng, cử động nhẹ trong tầm không đau.",

  knee: "Giảm tải cho gối, tránh đứng lâu và chườm lạnh qua khăn. Nếu đau không đỡ sau vài tuần, nên khám cơ xương khớp.",
  back: "Nếu đau nhẹ và không có dấu hiệu cảnh báo, hãy vận động vừa sức, tránh nằm bất động lâu. Khám sớm nếu đau tăng, đau về đêm hoặc ảnh hưởng sinh hoạt.",
  neck: "Thử đổi tư thế thường xuyên, chườm ấm qua khăn và cử động cổ nhẹ trong giới hạn dễ chịu. Tránh tự bẻ cổ.",
  shoulder: "Bạn đau khi giơ tay hay cả lúc nghỉ? Nếu không do chấn thương, tạm tránh mang nặng và cử động nhẹ trong giới hạn không đau.",
  wrist: "Tạm giảm động tác gập cổ tay lặp lại hoặc nắm chặt. Bạn có tê ngón cái, ngón trỏ hay ngón giữa, nhất là về đêm không?",
  finger: "Bạn đau ở đầu ngón, quanh móng hay tại khớp? Có vết xước, sưng đỏ hoặc vừa bị va đập không?",
  toe: "Kiểm tra xem móng có chọc vào da, giày có ép ngón hoặc có vết thương không. Tránh giày chật.",
};
const sources: Partial<Record<Site, string>> = { knee: "Knee pain", back: "Back pain", neck: "Neck pain and stiff neck" };

const lowerLimb = new Set<Site>(["ankle", "sole", "instep", "heel", "calf"]);
export function specificLimb(site: Site) {
  return lowerLimb.has(site) || site === "elbow" || site === "arm";
}

// Tách dấu hiệu tại chỗ khỏi dấu hiệu toàn thân. "Đau bắp chân và sưng
// mắt" không đồng nghĩa với "bắp chân sưng". Giữ vế sau từ nối dù vế
// phủ định phía trước đã bị dropNegated loại bỏ.
const onset = /^(?:(?:nhưng|mà|và|rồi|giờ|bây giờ|lúc này|tự nhiên|đột nhiên|mình|em|tôi|nó|thấy|cũng|bị|có|hơi|rất|còn|kèm|thêm|đang|vẫn|lại|thì|bỗng|bên đó|chỗ đó) )+/;
const localChange = /^(?:sưng|phù|đỏ|nóng|lạnh|tái|mất cảm giác|biến dạng|sốt|không (?:thể )?(?:đứng|đi|bước|chống|chịu|đặt|dẫm|giẫm)|đau nhất|mới ngủ dậy|sáng ngủ dậy|bước đầu)(?: |$)/;
const breathing = /(?:^| )(?:khó thở|đau ngực|tức ngực|hụt hơi|thở không nổi|thở không được)(?: |$)/;
const cannotWalk = /(?:không (?:thể )?(?:đứng|đi lại|đi|chống chân|chịu lực|bước|đặt chân|dẫm chân|giẫm chân)(?: lên| xuống đất| được| nổi|$)|(?:đứng|đi lại|đi|bước|chống chân|chịu lực) không (?:được|nổi))/;
const circulation = /(?:lạnh tái|tái lạnh|lạnh ngắt|mất cảm giác|biến dạng|tím lạnh)/;

function limbSigns(site: Site, text: string, current: boolean) {
  const affirmed = text.replace(/(?:không|chưa|hết) (?:bị |có |còn )?(?:sưng|đỏ|nóng|khó thở|hụt hơi|đau ngực|tức ngực|sốt|mất cảm giác)(?: (?:sưng|đỏ|nóng))*/g, " ");
  const local: string[] = [];
  let chest = false;
  for (const part of affirmed.split(/ (?:nhưng|mà|kèm|và|đồng thời|còn) /)) {
    const clause = part.trim().replace(onset, "");
    if (!clause || /(?:^| )(?:nếu|giả sử|phòng khi|lỡ bị|đã hết|hết rồi)(?: |$)/.test(clause)) continue;
    if (breathing.test(clause) && (current || /^(?:khó thở|đau ngực|tức ngực|hụt hơi|thở không)/.test(clause)))
      chest = true;
    // Bỏ tên vị trí đang xét trước khi tìm một vị trí khác.
    const same = clause.replace(locations[site].word, " ").replace(/\s+/g, " ").trim();
    if (/(?:^| )(?:răng|mắt|mặt|đầu gối|họng|lưng|ngón|bụng|tai|mũi|môi|lợi|nướu|mí|má|cổ tay|bắp chân|cổ chân|gót chân|khuỷu tay|vai|đùi)(?: |$)/.test(same)) continue;
    const leg = lowerLimb.has(site);
    if (leg ? /(?:^| )tay(?: |$)/.test(same) : /(?:^| )chân(?: |$)/.test(same)) continue;
    const symptom = same.replace(/^(?:ở )?(?:bàn )?(?:chân|tay)(?: đó| này)?(?: |$)/, "")
      .replace(/^(?:bên )?(?:trái|phải)(?: |$)/, "").replace(onset, "");
    if (current || localChange.test(symptom) || cannotWalk.test(symptom)) local.push(clause);
  }
  return { chest, local: local.join(" và ") };
}

// Câu trả lời về vận động, vị trí nhỏ hơn và dấu hiệu kèm theo.
// Chỉ nhận “có/không” khi chính lượt trước đã hỏi một dấu hiệu.
function painDetail(site: Site, name: string, raw: string, asked: boolean) {
  const t = raw.replace(/^(?:em |mình |anh |tôi |dạ |vâng |giờ |bị |thấy |đau |chỉ |ở )+/, "").replace(/(?: ạ| thôi| nhé| rồi)+$/, "");
  const yes = asked && /^(?:có|có bị|đúng rồi|có ạ)$/.test(t);
  const no = asked && /^(?:không|không có|không bị)$/.test(t);
  const pain = "Đau **" + name + "**";
  if (site === "wrist") {
    if (yes) return pain + " kèm tê ngón tay có thể liên quan đến chèn ép thần kinh. Giữ cổ tay ở tư thế thẳng, tránh gập lâu và khám sớm nếu tê kéo dài hoặc cầm nắm yếu.";
    if (no || /^(?:không|chưa) (?:bị )?tê(?: tay| ngón tay| ngón nào)?$/.test(t))
      return pain + " dù không tê ngón vẫn có thể do quá tải. Tạm giảm các động tác lặp lại và tránh nắm chặt. " + warnings.wrist;
  }
  if (site === "sole") {
    if (/^(?:phần |vùng |chỗ )?(?:giữa lòng bàn chân|vòm chân|vòm bàn chân|gan giữa bàn chân)$/.test(t))
      return pain + " ở vòm chân có thể liên quan đến tải trọng khi đi đứng. Hãy thử giày nâng đỡ vòm chân, giảm đứng lâu và tránh đi chân trần trên nền cứng. " + footWarning;
    if (/^(?:gần |sát |ngay |dưới )?gót(?: chân)?$/.test(t))
      return pain + " gần gót. " + care.heel + " " + footWarning;
    if (/^(?:ngay )?(?:dưới |sát )?(?:các |gốc các |gốc )?ngón(?: chân)?$/.test(t))
      return pain + " dưới gốc ngón chân có thể tăng khi phần trước bàn chân chịu nhiều lực. Chọn giày rộng mũi có đệm và tạm giảm chạy nhảy. " + footWarning;
  }
  if (site === "ankle" && /^(?:không (?:bị )?(?:trẹo|lật)(?: chân)? nhưng )?(?:có |bị |hơi )*sưng(?: ở| quanh| ngay)?(?: mắt cá(?: chân)?| cổ chân)?$/.test(t))
    return pain + " kèm sưng quanh cổ chân. Hạn chế chịu lực và kê cao chân khi nghỉ. Nếu không rõ nguyên nhân, sưng đột ngột, sưng nóng đỏ hoặc không bước được, cần khám gấp trong ngày. Nếu kèm khó thở hoặc đau ngực, gọi 115.";
  if (site === "shoulder" || site === "arm" || site === "calf") {
    if (/^(?:cả |ngay cả |vẫn )?(?:khi |lúc )?(?:nghỉ|nghỉ ngơi|nằm nghỉ|không vận động|không cử động)(?: cũng đau| vẫn đau)?$/.test(t))
      return pain + " cả lúc nghỉ cần được khám sớm, nhất là nếu mới xuất hiện hoặc tăng dần. " + warnings[site];
    if (site !== "calf" && /^(?:mỗi khi |khi |lúc )?(?:giơ tay|nâng tay|đưa tay|cử động|vận động)(?: lên| cao| lên cao| qua đầu)?$/.test(t))
      return pain + " khi cử động có thể liên quan đến cơ, gân hoặc khớp. Tạm giảm động tác gây đau, không cố nâng vật nặng và cử động nhẹ trong tầm dễ chịu. " + warnings[site];
  }
  if (site === "finger" || site === "toe") {
    if (/^(?:ngay |phần )?đầu ngón(?: tay| chân)?$/.test(t))
      return pain + " ở đầu ngón. Kiểm tra xem có vết xước, móng đâm vào da hoặc dấu va đập không. " + warnings[site];
    if (/^(?:ngay |phần |tại )?(?:khớp|khớp ngón|khớp ngón tay|khớp ngón chân)$/.test(t))
      return pain + " tại khớp. Tạm giảm tải, không tự bẻ hoặc nắn khớp. " + warnings[site];
    if (/^(?:có |bị )?(?:sưng đỏ|sưng nóng|đỏ lan|có mủ|chảy mủ)$/.test(t))
      return pain + " kèm " + t.replace(/^(?:có |bị )/, "") + " cần được khám sớm, nhất là khi đau tăng hoặc khó cử động. Không tự chích nặn. Nếu có mủ, đỏ lan hoặc sốt, hãy đi khám trong ngày.";
  }
}

export function painSiteReply(input: string, prev?: Previous) {
  if (switchesPatient(input, prev?.patient)) prev = undefined;
  const raw = input.normalize("NFC").toLowerCase()
    .replace(/(?:không còn|không có) cảm giác(?= (?:ở |tại )?(?:chân|tay|bàn chân|bàn tay)|[.!?]*$)/g, "mất cảm giác");
  const correction = prev?.painSite && raw.match(/^không phải [^,.!?]+?[, ]+mà là (.+)$/);
  const text = dropNegated(correction ? "đau " + correction[1] : raw).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (!text || /(?:^| )(?:bé|trẻ em|con tôi|mang thai|có bầu|thú cưng|mèo|chó|tarot|dịch sang|viết bài|viết caption|viết thơ|viết truyện|dịch câu|tiếng anh|game|nhân vật|lời bài hát|từng bị|hết đau|khỏi rồi)(?: |$)/.test(text)) return;
  const matches = rules.filter(r => r.re.test(text));
  const current = matches[0]?.site;
  const last = prev?.painSite?.site ?? cardSites[prev?.med?.id ?? ""];
  const site = current ?? last;
  if (!site || (!current && /(?:^| )(?:mẹ|bố|ba|vợ|chồng|con|em gái|anh trai) (?:tôi|em|mình|bị)/.test(text))) return;
  const mentionedSide = text.match(/(?:^| )(?:bên |phía |gối |vai |lưng |tay |chân |chỏ |trỏ |cái |giữa |út |^)(trái|phải)(?! (?:làm|đi|ăn|uống|khám|dùng|sao|không))(?= |$)/)?.[1];
  const previousSide = !current ? prev?.painSite?.side : undefined;
  const both = /(?:cả )?(?:hai|2) (?:bên|bắp chân|cổ chân|bàn chân|gót chân|cánh tay|khuỷu tay)/.test(text);
  const side = both ? "hai bên" : mentionedSide ?? previousSide;
  const { label, sx } = locations[site];
  const precise = current && ["arm", "finger", "toe", "ankle", "knee"].includes(site)
    ? text.match(locations[site].word)?.[0] : undefined;
  const where = !current && prev?.painSite?.where ? prev.painSite.where : precise && !["gối", "khớp gối"].includes(precise) ? precise : site === "back" && text.includes("lưng dưới") ? "lưng dưới"
    : (site === "finger" || site === "toe") && text.includes("đầu ngón") ? "đầu " + label : label;
  const name = where + (side === "hai bên" ? " hai bên" : side ? " bên " + side : "");
  const answer = (body: string, urgent = false, painSide = side, asked = false) => ({
    content: body + (sources[site] ? "\n\n📚 Nguồn: NHS – " + sources[site] : ""),
    urgent, label, sx: sx ? [sx] : [], painSite: { site, side: painSide, where, asked }, localSymptom: undefined,
  });

  // Các dấu hiệu này có thể chỉ xuất hiện sau khi đã hỏi về đau lưng.
  const active = text.replace(/(?:không|chưa) (?:bị |có |còn )?(?:tê|yếu|bí tiểu|khó tiểu|tiểu không tự chủ|mất cảm giác)/gu, " ");
  const bilateral = /(?:tê|yếu|đau|đau lan|ngứa ran) (?:bì |xuống |cả )*(?:hai|2) chân|(?:hai|2) chân (?:đều |bị )?(?:tê|yếu)/.test(active);
  const saddle = /(?:tê|mất cảm giác) (?:ở |quanh )?(?:vùng kín|hậu môn|vùng sinh dục)/.test(active);
  const bladder = /bí tiểu|không (?:đi )?tiểu (?:được|nổi)|khó (?:đi )?tiểu|(?:tiểu|đại tiện|tiểu tiện|đi ngoài) (?:tiện )?không (?:tự chủ|kiểm soát|được)|(?:mất|không) kiểm soát (?:được )?(?:tiểu|đại tiện|bàng quang)/u.test(active);
  if ((site === "back" || matches.some(m => m.site === "back")) && (bilateral || saddle || bladder))
    return answer("🚨 **Đi cấp cứu ngay**. Đau lưng kèm thay đổi đại tiểu tiện, tê vùng kín hoặc tê yếu cả hai chân có thể do chèn ép thần kinh nghiêm trọng. Nhờ người đưa đi hoặc gọi 115, đừng tự lái xe.", true);
  if (specificLimb(site)) {
    const { chest, local } = limbSigns(site, active, !!current);
    if ((site === "calf" || site === "arm") && chest)
      return answer(`🚨 Đau ${name} kèm triệu chứng ở ngực hoặc hô hấp có thể nguy hiểm. **Gọi 115 ngay**, không tự lái xe.`, true);
    if (circulation.test(local))
      return answer(`🚨 **Đi cấp cứu ngay** vì có dấu hiệu bất thường ở ${lowerLimb.has(site) ? "chân" : "tay"}. Hạn chế cử động vùng đau, nhờ người đưa đi hoặc gọi 115.`, true);
    const swellingSide = local.match(/(?:sưng|phù) (?:ở )?(?:chân |tay )?(?:bên )?(trái|phải)(?= |$)|(?:chân|tay|bên) (trái|phải) (?:bị )?(?:sưng|phù)(?= |$)/);
    const inflamed = swellingSide?.[1] ?? swellingSide?.[2];
    const painSide = previousSide ?? mentionedSide;
    if (!both && painSide && painSide !== "hai bên" && inflamed && painSide !== inflamed)
      return answer(`Bạn nói đau ${where} bên ${painSide}, còn bên ${inflamed} đang sưng hoặc nóng đỏ. Hai dấu hiệu này ở hai bên khác nhau đúng không? Nếu mới sưng một bên, hãy khám gấp trong ngày. Nếu đau ngực hoặc khó thở, gọi 115 ngay.`, true, painSide);
    if (site === "calf" && /sưng|nóng đỏ|đỏ nóng|phù(?: |$)/.test(local))
      return answer(`⚠️ Đau ${name} kèm dấu hiệu sưng hoặc nóng đỏ cần **khám gấp trong ngày** để loại trừ cục máu đông. Không xoa bóp chân. Nếu đau ngực hoặc khó thở, gọi 115 ngay.`, true);
    if (lowerLimb.has(site) && cannotWalk.test(local))
      return answer(`⚠️ Đau ${name} đến mức không chịu lực được cần **khám gấp trong ngày**. Không cố đi lại. Nếu chân biến dạng, lạnh tái hoặc mất cảm giác, đi cấp cứu ngay.`, true);
    if (/sưng nóng|nóng đỏ|đỏ nóng/.test(local) && /sốt/.test(local))
      return answer(`⚠️ Đau ${name} kèm sưng nóng và sốt cần được khám gấp ngay để loại trừ nhiễm trùng.`, true);
    if (current && /sưng|phù/.test(active) && !/sưng|phù/.test(local)) {
      const other = active.match(/(?:sưng|phù) (?:ở )?(mắt cá chân|mí mắt|mắt|môi|má|mặt|cổ tay|đầu gối|bàn tay|nướu|lợi)(?= |$)/)?.[1];
      if (other) return answer(`Bạn nói đau **${name}** và sưng **${other}**. Hai triệu chứng bắt đầu cùng lúc hay khác lúc? Nếu sưng lan nhanh, khó thở hoặc khó nuốt, gọi 115 ngay.`);
    }
    if (!current && (site === "heel" || site === "sole") && /mới ngủ dậy|bước đầu|sáng ngủ dậy/.test(local))
      return answer(`Đau **${name}** khi mới đứng dậy. ${care.heel} ${footWarning}`);
  }
  // Giữ thẻ chuyên biệt cho đau cách hồi khi đi bộ và co cơ.
  if (site === "calf" && (/chuột rút|co cứng|co rút|giật giật/.test(text)
    || /(?:đi bộ|đi được|đi chợ|đi lại|đi một đoạn|vận động|mét|km)/.test(text)
      && /(?:nghỉ|đứng lại|dừng|ngồi xuống)/.test(text)
    || /nghỉ .{0,20}(?:hết|đỡ)/.test(text))) return;
  if (site === "knee" && /không (?:thể )?(?:đứng|đi lại|đi|duỗi|gập|cử động|chịu lực)(?: lên| chân| gối| được| nổi|$)|không (?:thể )?chống chân|kẹt khớp|khuỵu gối|gối biến dạng|sưng (?:rất )?to|sưng nhiều|đỏ nóng|nóng đỏ/.test(text))
    return answer("⚠️ **Khám gấp trong ngày** vì có dấu hiệu bất thường ở đầu gối. Không cố đứng chịu lực hay ép gập duỗi gối. Nếu kèm sốt và gối nóng đỏ, đến cấp cứu ngay.", true);
  if (/(?:^| )(?:thuốc|dán cao|ngâm|châm cứu|bấm huyệt|thiếu|vitamin|omega|sau sinh|ngã|tai nạn|té|gãy|đau bụng|đau ngực|khó thở|sốt|tiểu buốt|tiểu ra máu|đau đầu bên|là gì|có lây|ở đâu gần|hôm trước đã khỏi)(?: |$)/.test(text)) return;
  if (matches.length > 1 && !(site === "neck" && matches[1].site === "shoulder")) return;
  if (/(?:^| )(?:năm ngoái|đã khỏi|khỏi rồi|hồi nhỏ|hết đau|từng bị|tập gym có nên)(?: |$)/.test(text)) return;
  if (!current && prev?.painSite) {
    const detail = painDetail(site, name, raw.replace(/[^\p{L}\p{N}]+/gu, " ").trim(), !!prev.painSite.asked);
    if (detail) return { ...answer(detail), answered: true };
  }
  if (site === "wrist" && /(?:tê|châm chích|kim châm)/.test(active) && /(?:ngón|bàn tay|ban đêm|về đêm)/.test(text))
    return answer("Đau cổ tay kèm tê các ngón, nhất là về đêm, có thể liên quan đến chèn ép thần kinh. Tránh gập cổ tay lâu, nên khám sớm nếu tê tăng hoặc yếu tay.\n\n📚 Nguồn: NHS – Carpal tunnel syndrome");
  if ((site === "finger" || site === "toe") && /(?:quanh móng|có mủ|sưng đỏ|đỏ lan)/.test(text))
    return answer(`Với đau ${name} kèm bất thường quanh móng, tránh tự chích hoặc nặn. Nếu sưng đỏ, có mủ hoặc đau tăng, hãy khám trong ngày.`);
  if (site === "back" && /đau lan (?:xuống |ra )?(?:mông|chân)|tê (?:một |bên )?chân/.test(active))
    return answer("Đau lưng lan xuống chân có thể liên quan đến kích thích dây thần kinh. Hãy khám sớm để kiểm tra cảm giác và sức cơ. " + warnings.back);
  if (!current) {
    if (/^(?:giờ |em |mình |tôi )*(?:làm sao|nên làm gì|chăm sóc thế nào|làm sao cho đỡ)(?: ạ)?$/.test(text))
      return answer(`Với đau **${name}**, bạn có thể lưu ý những điều sau. ${care[site]} ${warnings[site]}`);
    if (/^(?:giờ |em |mình |tôi )*(?:đau hơn|đau tăng dần|không đỡ|nặng hơn|khám khoa nào|đi khám ở đâu|khám ở đâu|\d+ (?:ngày|tuần|tháng))(?: rồi| ạ)?$/.test(text))
      return answer(`Với đau **${name}** kéo dài hoặc nặng lên, nên khám cơ xương khớp để kiểm tra. ${warnings[site]}`);
    if (site === "neck" && /(?:xoay|quay|cúi|ngửa|nghiêng) (?:cổ|đầu|sang|qua)/.test(text))
      return answer("Nếu quay cổ gây đau, đừng cố xoay hết tầm hay tự bẻ cổ. Tránh lái xe khi cổ bị hạn chế vận động. " + warnings.neck);
    if (site === "ankle" && /^(?:có |vừa |bị |mới |em |mình |tôi )*(?:trẹo|lật|trật) (?:cổ chân|chân|mắt cá)(?: ạ| rồi)?$/.test(text))
      return answer(`Sau khi trẹo **${name}**, đừng cố đi nếu đau. Kê cao chân, chườm lạnh qua khăn và tránh tự nắn. Nếu sưng nhiều, đau tăng hoặc không bước được, hãy đi khám gấp.`);
    if (site === "elbow" && /^(?:đau |ở )*(?:mặt ngoài|mặt trong|phía sau)(?: khuỷu tay| khuỷu)?$/.test(text))
      return answer(`Với đau **${name}** ở ${text.replace(/^(?:đau |ở )+/, "").replace(/ khuỷu.*$/, "")}, hãy tạm giảm các động tác gây đau như xoay cổ tay hoặc nâng vật nặng. ${warnings.elbow}`);
    if (site === "calf" && /^(?:chỉ |đau |bị )*(?:sau khi |sau |khi )(?:vận động|chạy bộ|tập thể dục|chơi thể thao)$/.test(text))
      return answer(`Đau **${name}** sau vận động có thể liên quan đến căng cơ. Tạm ngừng bài tập gây đau. ${warnings.calf}`);
    if (!side || !/^(?:còn |ở |là |đau |chỉ )*(?:bên |phía )?(?:trái|phải)(?: thì sao| thôi| nữa| ạ)?$/.test(text)) return;
    return answer(`Đau **${name}** cũng cần xem mức đau và khả năng vận động. Đổi bên chưa đủ để xác định nguyên nhân. ${warnings[site]}`);
  }
  // Câu chỉ nêu tên chung tiếp tục dùng thẻ đầy đủ của kho.
  if (site === "knee" && !side && !/sau đầu gối|khoeo chân/.test(text)) return;
  if (!side && /(?:^| )(?:đau (?:thắt )?lưng(?: dưới)?|(?:đau|nhức) (?:đầu |khớp )?gối|(?:đầu )?gối (?:bị |hay |cứ |lại )?đau|đau vai gáy|mỏi cổ vai gáy)$/.test(text)) return;
  if (/(?:nên ăn|kiêng|nguyên nhân|vì sao|bài tập|cách chữa)/.test(text)) return;
  if (site === "finger" && where.startsWith("đầu ")) return answer(`**Đau ${name}**. Có vết xước, sưng đỏ quanh móng hay vừa bị va đập không? ${warnings.finger}`);
  return answer(`**Đau ${name}**. ${care[site]}\n\n${warnings[site]}`, false, side, site === "wrist");
}

// Chỉ vượt qua bước hỏi lại dấu nếu luật hiện có xác nhận cần xử trí gấp.
export function painAlarmFromShorthand(input: string, prev?: Previous, pending = "") {
  if (!pending && !prev?.painSite && !prev?.med?.id && !/(?:^| )(?:dau|đau) /i.test(input)) return;
  const expanded = painSpelling(input);
  if (!expanded || (!pending && expanded === input.toLowerCase().trim().replace(/[.!?,]+$/, ""))) return;
  const reply = painSiteReply(expanded, prev);
  if (reply?.urgent) return reply;
  // Sau yêu cầu thêm dấu, chỉ dùng một cụm vị trí đơn lẻ ở lượt trước.
  // Không ghi vị trí chưa xác nhận vào trạng thái người bệnh.
  if (!pending || reply) return;
  const prior = painSpelling(pending);
  if (!prior || !/^đau (?:bắp chân|cổ chân|gót chân|cánh tay|lưng|thắt lưng|đầu gối|gối)(?: (?:bên )?(?:trái|phải))?$/.test(prior)) return;
  const combined = painSiteReply(prior + " " + expanded);
  if (!combined?.urgent) return;
  return { ...combined, painSite: undefined, sx: [],
    content: "Nếu ý bạn là **" + prior + "** và hiện có dấu hiệu vừa kể, hãy lưu ý ngay.\n\n" + combined.content };
}

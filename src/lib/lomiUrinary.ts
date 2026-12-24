import { asking } from "./lomiHealthAnswers";
// Dùng chung cách đọc dấu hiệu cho câu đầu và câu bổ sung. Không suy ra
// tiểu nhiều từ tiểu buốt, cũng không gán máu trong phân cho đường tiểu.
import { switchesPatient, namesOtherSite } from "./lomiSymptomContext";
import { dropNegated } from "./viMatch";

type Previous = {
  patient?: string;
  sx?: string[];
  med?: { id: string };
  painSite?: { site: string };
  urinary?: boolean;
};

const urinaryIds = ["painpee", "peemuch", "bloodpee"];
const urinaryCards = ["nhiem-trung-duong-tiet-nieu", "lc-di-tieu-nhieu", "tieu-ra-mau", "lc-tieu-rat-tieu-kho"];
const urine = /(?:^| )(?:buốt cuối bãi|tiểu(?! đường| học| thuyết| sử| thương| cầu)|đái(?! tháo)|đi tè|nước tè)(?= |$)/;
const bowel = /(?:^| )(?:đi ngoài|đi cầu|đi tiêu|đại tiện|hậu môn|trong phân|phân (?:đen|có|lẫn|dính|ra|toàn|màu|cứng|lỏng))(?= |$)/;
const blood = /(?:ra|có|lẫn|thấy|dính|toàn|chảy) (?:chút |ít |cả |một ít )?máu|máu (?:cục|đông|tươi|trong nước tiểu)/;
const bloodColor = /(?:màu )?(?:hồng|đỏ|nâu sẫm|nâu đậm)(?= |$)/;
const otherBleed = /(?:chân răng|nướu|máu cam|máu mũi|vết thương|kinh nguyệt|âm đạo|ho ra máu|nôn ra máu)/;
const retention = /(?:bí tiểu|(?:tiểu|đái|tè) (?:mà )?không (?:ra|được|nổi)|không (?:thể )?(?:đi )?(?:tiểu|đái|tè) được|không ra (?:giọt|chút|nước tiểu))/;
const burning = /(?:^| )(?:buốt|rát|xót|nóng rát|đau khi (?:đi )?tiểu|tiểu (?:bị )?đau)(?= |$)/;
const frequency = /(?:tiểu|đái|tè) (?:rắt|gắt|nhiều|liên tục|đêm|hoài|liên miên|lắt nhắt|thường xuyên|(?:\d+|ba|bốn|năm) lần)|(?:hay|liên tục|thường xuyên|cứ) (?:đi |mắc |buồn |muốn )?(?:tiểu|đái|tè)|mỗi lần (?:chỉ )?(?:được |ra )?(?:một |vài )?(?:ít|giọt)/;
const systemic = /(?:^| )(?:sốt|rét run|ớn lạnh|lạnh run|run cầm cập|nôn|ói)(?= |$)/;
const flank = /(?:đau|nhức|quặn) (?:ở |vùng )?(?:thắt lưng|lưng|hông|mạn sườn|bụng dưới)|(?:lưng|hông|bụng dưới) (?:cũng |bị )?đau/;
const thirst = /(?:khát (?:nước|liên tục|nhiều|hoài)|sụt cân|sút cân)/;
const highRisk = /(?:đang mang thai|có thai|có bầu|tiểu đường|đái tháo đường|đặt ống thông|suy giảm miễn dịch|là nam|nam giới)/;
const question = /(?:^| )(?:mẹo|ngâm|đắp|nhỏ vào|uống nước tiểu|dùng nước tiểu|thuốc gì|liều dùng|có lây|phòng ngừa|là gì|dịch sang|tarot|chó|mèo)(?= |$)/;
const history = /(?:năm ngoái|trước đây|hồi nhỏ|từng bị|đã khỏi|khỏi rồi|hết bệnh)/;
const source = "📚 Nguồn: NHS – Urinary tract infections";

export function urinaryReply(input: string, prev?: Previous, previousInput = "") {
  let raw = input.toLowerCase().normalize("NFC");
  if (history.test(raw)) {
    const clauses = raw.split(/(?:nhưng|hiện tại|bây giờ|hôm nay)/);
    if (clauses.length === 1) return;
    raw = clauses[clauses.length - 1].trim();
  }
  const t = dropNegated(raw).replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/(?:^| )(?:không|chưa|ko) (?:hề |bị |có |còn |thấy |kèm )*(?:(?:đi )?(?:tiểu |đái |tè )?(?:ra máu|có máu|lẫn máu|máu|buốt|rát|xót|nhiều lần|nhiều|bí tiểu|đau lưng|sốt|ớn lạnh|rét run|chóng mặt|khát nước|lú lẫn|nói khó))(?= |$)/gu, " ").trim();
  const changed = switchesPatient(raw, prev?.patient);
  const before = changed ? [] : prev?.sx ?? [];
  const prior = !changed && (prev?.urinary || urinaryCards.includes(prev?.med?.id ?? "") || before.some(id => urinaryIds.includes(id)));
  const explicit = urine.test(t);
  const denied = /(?:không|chưa) (?:bị |có |thấy |còn )?(?:sốt|đau lưng|buốt|rát|máu|tiểu ra máu|ra máu)/.test(raw);
  const last = changed || !previousInput ? "" : dropNegated(previousInput.normalize("NFC").toLowerCase());
  const stool = bowel.test(t);
  const answer = (content: string, sx: string[], urgent = false, citation = source) => ({
    content: citation ? content + "\n\n" + citation : content, sx, urgent,
    label: sx.includes("bloodstool") || sx.includes("analpain") ? "đại tiện" : "đường tiểu",
  });
  if (!explicit && (before.includes("bloodstool") || (stool && blood.test(t))) && /(?:chóng mặt|choáng|ngất|lả đi|ra nhiều máu|vẫn chảy)/.test(t))
    return answer("🚨 **Gọi 115 ngay** nếu đi ngoài ra máu hoặc phân đen kèm choáng, ngất hay chảy máu nhiều. Đừng tự lái xe.", ["bloodstool"], true, "");
  if (stool && !explicit) {
    if (blood.test(t) || /phân đen/.test(t)) return;
    if (/(?:rát|đau|xót) (?:ở )?hậu môn|hậu môn (?:bị )?(?:đau|rát)|đau rát khi (?:đi cầu|đại tiện)/.test(t) && !question.test(t) && !systemic.test(t))
      return answer("**Đau rát hậu môn** khi đi cầu có thể do nứt kẽ hậu môn, nhất là sau khi đi phân cứng. Chỉ cảm giác đau rát chưa đủ để xác định trĩ. Uống đủ nước, tăng chất xơ, tránh nhịn đi cầu và thử ngâm vùng hậu môn trong nước ấm sau khi đi. Khám nếu nặng lên hoặc sau 7 ngày không đỡ. Nếu chảy máu nhiều hoặc choáng, đi cấp cứu ngay.", ["analpain"], false, "📚 Nguồn: NHS – Anal fissure");
    return;
  }
  if (!explicit && !prior) return;
  if (stool && (blood.test(t) || t.includes("phân đen"))) return;
  if (!explicit && (otherBleed.test(t) || namesOtherSite(t))) return;
  if (/đau đầu|rát họng|rát mắt|buốt răng|buốt chân|buốt tay|xót mắt|ngứa mắt/.test(t) && !blood.test(t)) return;
  if (!explicit && /(?:đau đầu|đau răng|đau ngực|đau gối|đau cổ|đau mắt|ngứa mắt|đau họng|da tay|cổ tay|chân răng|đau vai|trào ngược)/.test(t)) return;
  if (/(?:^| )(?:chó|mèo|thú cưng|dịch sang|viết bài)(?: |$)/.test(t)) return;
  const urgent = (msg: string) => answer("🚨 " + msg, [], true, "");
  if ((retention.test(t) || (prior && /^(?:giờ |vẫn )?không ra (?:giọt nào|được)/.test(t))) && !/không ra (?:máu|mủ|dịch)/.test(t))
    return urgent("**Đến khoa cấp cứu ngay** nếu rất buồn tiểu nhưng không tiểu được, nhất là khi căng đau bụng dưới. Không cố uống thật nhiều nước để ép đi tiểu.");
  const red = (!namesOtherSite(t) || /(?:tiểu|đái|tè) (?:có|ra|lẫn) máu/.test(t)) && !otherBleed.test(t) && !stool && (blood.test(t) || (bloodColor.test(t) && /(?:nước tiểu|nước đái|nước tè|tiểu ra|đái ra|^màu )/.test(t)));
  if ((red || before.includes("bloodpee")) && /(?:máu (?:ra )?nhiều|nhiều máu|choáng|ngất|lả đi)/.test(t))
    return urgent("**Đi cấp cứu ngay** nếu tiểu ra nhiều máu, choáng hoặc ngất. Gọi 115 nếu cần trợ giúp, không tự lái xe.");
  const pain = burning.test(t);
  const often = frequency.test(t);
  const cloudy = /(?:đục|nặng mùi|mùi khai|mùi hôi)/.test(t);
  const foam = /(?:có |nổi |nhiều )bọt/.test(t);
  const dark = /(?:vàng đậm|sẫm màu|màu sẫm)/.test(t);
  const sign = red || pain || often || cloudy || foam || dark;
  if (!prior && !sign) return;
  if (prior && !explicit && /(?:đau bụng trên|viêm họng|tróc da|nhức đầu|cảm cúm|sổ mũi|đau dạ dày|bị ho|tiêu chảy|đi ngoài)/.test(t)) return;
  if (/(?:lú lẫn|li bì|khó đánh thức|nói khó|ngất xỉu)/.test(t))
    return urgent("**Gọi 115 ngay** khi có triệu chứng đường tiểu kèm lú lẫn, li bì, nói khó hoặc ngất. Không tự lái xe.");
  const back = flank.test(t) || (sign && !/không (?:còn )?đau lưng/.test(raw) &&
    (before.some(s => ["backpain","flankpain"].includes(s)) || (!changed && prev?.painSite?.site === "back")
      || (before.includes("bellyache") && /bụng dưới/.test(last))));
  const previousBack = prior && before.includes("backpain") && !denied;
  const fever = systemic.test(t) || (sign && !/không (?:còn )?sốt/.test(raw) && before.some(s => ["fever","highfever","chills"].includes(s)));
  const thirsty = thirst.test(t) || (often && (before.includes("thirst") || thirst.test(last)));
  const sx = new Set(before.filter(id => urinaryIds.includes(id)));
  if (pain) sx.add("painpee");
  if (often) sx.add("peemuch");
  if (red) sx.add("bloodpee");
  if ((back && /(?:lưng|hông|sườn)/.test(t + " " + last)) || previousBack) sx.add("backpain");
  if (thirsty && !/sụt cân|sút cân/.test(t)) sx.add("thirst");
  if (fever && t.includes("sốt")) sx.add("fever");
  const reply = (body: string, urgent = false, citation = source) => answer(body, [...sx], urgent, citation);
  if (red) return reply("⚠️ **Khám gấp trong ngày** nếu thấy hoặc nghi có máu trong nước tiểu, kể cả chỉ một lần, rất ít hay không đau. Nước tiểu hồng, đỏ hoặc nâu sẫm có thể có máu. Nếu không tiểu được, choáng hoặc ra nhiều máu, đến cấp cứu ngay.", true, "📚 Nguồn: NHS – Blood in urine");
  if (back || fever) {
    const place = /bụng dưới/.test(t + " " + last) ? "đau bụng dưới" : "đau hông lưng";
    const symptom = /sốt/.test(t) || before.includes("fever") ? "sốt" : /nôn|ói/.test(t) ? "nôn" : "rét run";
    const warning = [(back || previousBack) && place, fever && symptom].filter(Boolean).join(" và ");
    return reply(`⚠️ **Đi khám ngay trong ngày**. Triệu chứng đường tiểu kèm ${warning} cần được kiểm tra để tìm nguyên nhân, chẳng hạn nhiễm trùng đường tiểu hoặc sỏi. Nếu đau dữ dội, nôn liên tục hay lả đi, đến cấp cứu ngay. Gọi 115 nếu lú lẫn hoặc khó đánh thức.`, true);
  }
  if (thirsty && sx.has("peemuch"))
    return reply("⚠️ **Đi khám sớm trong ngày để kiểm tra đường huyết**. Tiểu nhiều kèm khát liên tục hoặc sụt cân có thể gặp ở người bị đái tháo đường. Cần xét nghiệm để xác định. Nếu nôn, thở nhanh sâu hoặc lơ mơ, đi cấp cứu ngay.", true, "📚 Nguồn: NHS – Diabetes");
  if (question.test(t) || /(?:^| )(?:bé|trẻ|sơ sinh|thai nhi|thuốc|kháng sinh|kiêng|vitamin)(?: |$)/.test(t)) return;
  if (prior && /(?:khám (?:khoa|ở đâu|gì)|gặp bác sĩ|đi viện)/.test(t))
    return reply("Bạn có thể khám **tiết niệu** hoặc nội tổng quát để bác sĩ đánh giá và cân nhắc xét nghiệm nước tiểu. Nếu có máu, sốt, đau hông lưng hay đau bụng dưới, hãy đi khám gấp trong ngày.");
  if (highRisk.test(t) && (pain || often || cloudy || prior))
    return reply("⚠️ Khi có yếu tố nguy cơ và nghi nhiễm trùng đường tiểu, bạn nên **khám trong ngày** để được đánh giá. Không tự dùng kháng sinh.", true);
  // Thời lượng đứng riêng là lời bổ sung, còn “đau chân 3 ngày” là chuyện mới.
  const duration = /^(?:mình |em |tôi |đã |bị |khoảng |hơn |gần |vẫn |nay |được |kéo dài |giờ |cũng )*(?:không đỡ|nặng hơn|tái phát|lại bị|(?:\d+|mấy|hai|ba) (?:ngày|tuần|tháng))(?= |$)/;
  if (prior && duration.test(t))
    return reply("Triệu chứng đường tiểu kéo dài, nặng lên hoặc tái phát cần được khám sớm. Nếu sau 48 giờ vẫn không đỡ, hãy khám gấp trong ngày. Đừng tự dùng lại kháng sinh cũ.");
  if (prior && !sign && (denied || /^(?:giờ |vậy |mình |em |cần |nên )*(?:làm sao|làm gì|xử lý thế nào|có sao không)(?: ạ)?$/.test(t))) {
    if (sx.has("bloodpee")) return reply("Ngay cả khi hết đau hay nước tiểu đã trong trở lại, bạn vẫn nên khám gấp trong ngày nếu từng thấy máu trong nước tiểu.", true, "📚 Nguồn: NHS – Blood in urine");
    return reply("Hãy theo dõi số lần đi tiểu, lượng nước tiểu và cảm giác buốt. Nếu còn khó chịu, bạn nên đi khám để tìm nguyên nhân. Khám gấp nếu có sốt, đau hông lưng hoặc thấy máu.");
  }
  if (prior && !sign && /(?:đêm|ban ngày|mỗi ngày) (?:đi )?(?:\d+|ba|bốn|năm) lần/.test(t))
    return reply("Hãy ghi lại giờ và lượng nước tiểu mỗi lần, kèm lượng nước uống. Nếu đi nhiều lần về đêm, ảnh hưởng giấc ngủ hoặc tình trạng này mới xuất hiện, bạn nên đi khám.");
  if (pain || often || cloudy) {
    const frequent = /đêm/.test(t) ? "đi tiểu nhiều lần ban đêm" : /mỗi lần|từng giọt|lắt nhắt|rắt|gắt/.test(t) ? "tiểu rắt, mỗi lần ít" : "đi tiểu nhiều lần";
    const label = [pain && "buốt hoặc rát khi tiểu", often && frequent, cloudy && (t.includes("đục") ? "nước tiểu đục" : "nước tiểu nặng mùi")].filter(Boolean).join(", ");
    const advice = pain || cloudy
      ? "Có thể liên quan đến nhiễm trùng đường tiểu, nhưng cần khám để tìm nguyên nhân. Uống đủ nước nếu bác sĩ không dặn hạn chế dịch và không tự dùng kháng sinh."
      : "Hãy ghi lại số lần đi, lượng nước tiểu mỗi lần và lượng nước uống. Nếu tình trạng mới xuất hiện, kéo dài hoặc làm gián đoạn giấc ngủ, nên đi khám.";
    const ask = denied ? "Tình trạng này đã kéo dài bao lâu?" : often && !pain ? "Bạn có khát nhiều hay thấy buốt khi tiểu không?" : "Bạn có sốt hoặc đau hông lưng không?";
    return asking(reply(`Bạn mô tả **${label}**. ${advice}\n\nKhám gấp nếu sốt, đau lưng, đau bụng dưới hoặc có máu trong nước tiểu. ${ask}`), denied ? undefined : often && !pain ? "thirstOrPain" : "urinaryWarning");
  }
  if (foam) return asking(reply("**Nước tiểu có bọt** chưa đủ để kết luận bệnh thận. Nếu bọt xuất hiện thường xuyên hoặc kèm phù, hãy đi khám để bác sĩ cân nhắc xét nghiệm nước tiểu tìm protein. Bạn thấy bọt ở nhiều lần đi tiểu hay chỉ thỉnh thoảng?", false, ""), "foam");
  if (dark) return reply("**Nước tiểu vàng đậm** có thể do uống ít nước. Nếu không phải hạn chế dịch, hãy uống đủ nước và theo dõi. Nếu màu bất thường kéo dài, hãy đi khám. Nếu nước tiểu hồng, đỏ, nâu sẫm hoặc kèm sốt, đau lưng, cần khám trong ngày.");
}

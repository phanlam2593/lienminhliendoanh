import { asking } from "./lomiHealthAnswers";
import { switchesPatient, namesOtherSite } from "./lomiSymptomContext";
import { dropNegated } from "./viMatch";

type Previous = { patient?: string; sx?: string[]; med?: { id: string } };

const stool = "(?:đi cầu|đi tiêu|đi ngoài|đại tiện|đi nặng)";
const watery = new RegExp(stool + " (?:ra |toàn |toàn là )?nước(?= |$)(?! tiểu)");
const blocked = new RegExp("(?:chưa (?:thể )?" + stool + "|không (?:thể )?" + stool + " được|" + stool + " không được)");
const repeated = new RegExp(stool + " (?:tới |đến )?(?:[3-9]|\\d{2}|ba|bốn|năm|sáu|nhiều) lần");
const otherSite = /tiểu (?:buốt|rát|ra máu)|nước tiểu (?:đỏ|có máu)|chân răng|nướu|máu cam|âm đạo|ho ra máu|nôn ra máu/;

// Chỉ nối lời bổ sung vào nhóm triệu chứng của lượt trước. Không coi
// số lần đi ngoài là đủ để kết luận tiêu chảy.
export function digestiveReply(input: string, prev?: Previous) {
  const raw = input.normalize("NFC").toLowerCase().replace(/\s+/g, " ");
  if (/tarot|dịch sang|chó|mèo|năm ngoái|hồi nhỏ|đã khỏi|hết rồi|từng bị/.test(raw)) return;
  const t = dropNegated(raw).replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/(?:không|chưa|ko) (?:bị |có |thấy |còn )*(?:ra máu|dính máu|máu|tiêu chảy|táo bón|nuốt khó|khó nuốt|ợ hơi|ợ chua|nôn|tiểu ít|khô miệng|chướng bụng)(?= |$)/g, " ");
  const changed = switchesPatient(raw, prev?.patient);
  const previous = (id: string, card: string) => !changed && (prev?.sx?.includes(id) || prev?.med?.id === card);
  const loose = watery.test(t) || /tiêu chảy|phân lỏng|đi (?:ngoài|tiêu|cầu) lỏng/.test(t);
  const stopped = blocked.test(raw) || /táo bón|phân cứng/.test(t);
  const diarrhea = loose || (!stopped && previous("diarrhea", "tieu-chay"));
  const constipation = stopped || (!loose && previous("constip", "tao-bon"));
  const bloated = /bụng (?:bị )?(?:chướng|trướng|căng phồng)|(?:chướng|trướng) bụng/.test(t);
  const reply = (content: string, sx: string[], label = "tiêu hóa") => ({ content, sx, label });

  if (/không (?:thể )?nuốt (?:được |nổi )?(?:cả )?nước bọt|nước bọt (?:cũng )?nuốt không (?:được|nổi)/.test(raw))
    return reply("🚨 **Gọi 115 ngay** nếu không nuốt được nước bọt. Ngồi thẳng, đừng cố ăn uống hay nuốt thêm để đẩy vật mắc xuống.", [], "khó nuốt");
  if (/(?:không|chẳng) (?:thể )?(?:đánh hơi|xì hơi|trung tiện) được|(?:xì hơi|đánh hơi) không được/.test(raw) && (constipation || bloated || /đau bụng|nôn/.test(t)))
    return reply("🚨 **Đến khoa cấp cứu ngay** vì không xì hơi được kèm bí đại tiện, chướng bụng, đau bụng hoặc nôn cần loại trừ tắc ruột. Đừng tự dùng thuốc xổ. Gọi 115 nếu đau dữ dội hoặc lả đi.", constipation ? ["constip"] : ["bloat"]);
  if (otherSite.test(t) || (!loose && !stopped && namesOtherSite(t) && !/nuốt|trong phân/.test(t))) return;
  if ((diarrhea || constipation) && /(?:dính|lẫn|ra|có|thấy) (?:ít |chút )?máu|máu tươi/.test(t)) {
    if (/choáng|ngất|chóng mặt|nhiều máu|máu nhiều/.test(t))
      return reply("🚨 **Gọi 115 ngay** nếu đi ngoài ra nhiều máu hoặc kèm choáng, ngất. Đừng tự lái xe.", ["bloodstool"]);
    return reply("⚠️ Nếu máu dính trên giấy lau hoặc lẫn trong phân, bạn nên **đi khám trong hôm nay** để tìm nguyên nhân. Đi cấp cứu nếu máu ra nhiều, không ngừng, phân đen như hắc ín hoặc thấy choáng.", ["bloodstool"]);
  }
  const vomiting = /không (?:thể )?(?:uống được nước|giữ được nước|uống nổi nước)|(?:cứ )?uống (?:nước )?(?:vào )?(?:là |lại )?(?:nôn|ói)/.test(raw);
  if (diarrhea && (vomiting || /tiểu ít|ít đi tiểu|khô miệng|khát liên tục|chóng mặt khi đứng/.test(t))) {
    if (/lú lẫn|khó đánh thức|thở nhanh|ngất/.test(t))
      return reply("🚨 **Gọi 115 ngay** vì có thể mất nước nặng sau tiêu chảy. Đừng ép uống nếu người bệnh lơ mơ.", ["diarrhea"]);
    return reply("⚠️ Tiêu chảy " + (vomiting ? "mà không giữ được nước" : "kèm dấu hiệu mất nước") + " cần **đi khám gấp**. Nếu còn tỉnh táo và nuốt được, nhấp từng ngụm nhỏ oresol pha đúng lượng nước ghi trên gói. Gọi 115 nếu lú lẫn, khó đánh thức hoặc thở nhanh.", ["diarrhea"]);
  }
  if (/khó nuốt|nuốt (?:thấy |bị |hay )?(?:khó|nghẹn|vướng)|nghẹn khi (?:ăn|nuốt)/.test(t))
    return reply("⚠️ **Khó nuốt hoặc nuốt nghẹn** cần đi khám sớm trong ngày, kể cả khi có ợ chua. Đừng cố nuốt miếng thức ăn đang mắc. Nếu không nuốt được nước bọt hoặc khó thở, gọi 115 ngay.", [], "khó nuốt");
  if (/ăn gì|uống gì|kiêng|thuốc|là gì|có lây|trẻ|em bé|sơ sinh/.test(t)) return;
  if (diarrhea && /^(?:mình |em |tôi |dạ )*(?:không|chưa|ko) (?:hề |thấy |có |lẫn |ra )*máu(?: đâu| ạ)?[.! ]*$/.test(raw))
    return asking(reply("Bạn chưa thấy máu trong phân. Khi tiêu chảy, hãy tiếp tục bù nước bằng oresol pha theo hướng dẫn trên gói. Nếu tiểu ít hoặc nôn không giữ được nước, cần khám gấp. Bạn còn uống được nước và đi tiểu bình thường không?", ["diarrhea"]), "hydration");
  if (watery.test(t) && !t.includes("toàn nước"))
    return reply("Đi ngoài ra nước dễ gây **mất nước**. Nhấp từng ngụm oresol pha đúng hướng dẫn trên gói. Đi khám gấp nếu tiểu ít, nôn không giữ được nước, phân có máu hoặc đau bụng nhiều. Bạn đi mấy lần và từ khi nào?", ["diarrhea"]);
  if (blocked.test(raw) && !loose && !/nôn|ói|đau dữ|đau nhiều|máu|sốt/.test(t))
    return reply("Chưa đi ngoài được có thể do **táo bón**. Nếu vẫn xì hơi được và không đau nhiều hay nôn, hãy uống đủ nước, tăng chất xơ từ từ và đi lại nhẹ. Khám nếu kéo dài hoặc tái diễn. Nếu bí cả xì hơi, bụng chướng đau hoặc nôn, đi cấp cứu ngay.", ["constip"]);
  if (repeated.test(t) && !loose && !stopped && !/máu|phân đen|đau|sốt/.test(t))
    return asking(reply("Bạn đi ngoài phân vẫn thành khuôn hay phân lỏng, toàn nước? Chỉ dựa vào số lần thì chưa biết có tiêu chảy hay không.", []), "stool");
  if (!loose && !stopped && /ợ hơi/.test(t) && !/ợ chua|nóng rát|đau|nôn|máu/.test(t))
    return reply("**Ợ hơi** có thể do nuốt nhiều không khí khi ăn nhanh hoặc uống nước có ga. Thử ăn chậm, chia nhỏ bữa. Nếu kéo dài hoặc kèm sụt cân, nên đi khám. Bạn có thấy vị chua hoặc nóng rát sau xương ức không?", []);
  if (/ợ chua/.test(t) && previous("bloat", "kho-tieu"))
    return reply("**Đầy bụng kèm ợ chua** sau ăn có thể gặp khi trào ngược. Thử ăn bữa nhỏ và tránh ăn trong 3–4 giờ trước khi ngủ. Nếu thường xuyên tái diễn, khó nuốt hay sụt cân, hãy đi khám.", ["heartburn", "bloat"]);
}

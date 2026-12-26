import { switchesPatient } from "./lomiSymptomContext";

type Prompt = "meal" | "bowel" | "pattern" | "level" | "side";
type Region = "unknown" | "left" | "right" | "above" | "below" | "lowerRight" | "around" | "upperRight" | "upperLeft" | "lowerLeft" | "dizzy";
type Previous = { patient?: string; bodyPrompt?: Prompt; bodyRegion?: Region; sx?: string[]; health?: { label?: string }; med?: { id: string } };
const labels = {
  unknown: "đau bụng",
  left: "đau bụng bên trái", right: "đau bụng bên phải", above: "đau bụng trên rốn",
  below: "đau bụng dưới rốn", lowerRight: "đau bụng dưới bên phải",
  around: "đau bụng quanh rốn", upperRight: "đau bụng trên bên phải",
  upperLeft: "đau bụng trên bên trái", lowerLeft: "đau bụng dưới bên trái", dizzy: "chóng mặt",
};
function answer(bodyRegion: Region, content: string, urgent = false, bodyPrompt?: Prompt) {
  return { bodyRegion, bodyPrompt, content, urgent, health: { label: labels[bodyRegion] }, sx: [bodyRegion === "dizzy" ? "dizzy" : "bellyache"] };
}
const abdominalAlarm = "Nếu đau đột ngột dữ dội, bụng cứng, ngất, nôn ra máu hoặc đi ngoài phân đen, hãy đi cấp cứu ngay.";
const balanceAlarm = "Nếu đột ngột yếu một bên người, nói khó, nhìn đôi hoặc không đi vững, gọi 115 ngay.";
const dizzyStart = /^(?:hoa mắt )?(?:chóng mặt|choáng váng)(?: hoa mắt)?(?: |$)/;
const stomachStart = /^(?:đau|đau nhói|đau quặn|đau âm ỉ) (?:ở )?bụng(?: |$)/;
const positions = [
  ["upperRight", /^(?:(?:phía |bên )?phải (?:ở |phía )?trên(?: rốn)?|(?:phía )?trên (?:rốn )?(?:bên |phía )?phải|(?:hạ|dưới|dưới bờ) sườn phải)$/],
  ["upperLeft", /^(?:(?:phía |bên )?trái (?:ở |phía )?trên(?: rốn)?|(?:phía )?trên (?:rốn )?(?:bên |phía )?trái|(?:hạ|dưới|dưới bờ) sườn trái)$/],
  ["lowerLeft", /^(?:(?:phía |bên )?trái (?:ở |phía )?dưới(?: rốn)?|(?:phía )?dưới (?:rốn )?(?:bên |phía )?trái|hố chậu trái)$/],
  ["around", /^(?:ngay |ở )?(?:quanh|xung quanh|gần|ngang) (?:vùng )?rốn$/],
] as const;

// Một lượt có thể chỉ xác định một trục. Giữ trục còn lại khi người
// dùng sửa bên, nhưng không mang vị trí sang một cơn đau mới.
function abdomenPosition(place: string, last?: Region): Region | undefined {
  const corrected = place
    .replace(/^không phải (?:bên |phía )?(?:trái|phải|trên|dưới)(?: rốn)? mà (?:là )?/, "")
    .replace(/^(?:à |nhầm |nói nhầm |ghi nhầm |ý (?:mình|em|tôi|anh) là |phải là |là |ở )+/, "")
    .replace(/(?: cơ| mới đúng| mới phải)$/, "");
  const exact = positions.find(([, pattern]) => pattern.test(corrected));
  if (exact) return exact[0];
  if (/^(?:dưới (?:rốn )?(?:bên )?phải|bên phải (?:phía )?dưới(?: rốn)?|hố chậu phải)$/.test(corrected)) return "lowerRight";
  if (place === "phải") return; // Có thể là lời xác nhận.
  const side = corrected.match(/^(?:bên |phía )?(trái|phải)$/)?.[1];
  const level = corrected.match(/^(?:phía )?(trên|dưới)(?: rốn)?$/)?.[1];
  if (/^dưới (?:xương ức|mũi ức)$/.test(corrected)) return "above";
  if (!side && !level) return;
  const horizontal = side ?? (last === "left" || last?.endsWith("Left") ? "trái" : last === "right" || last?.endsWith("Right") ? "phải" : undefined);
  const vertical = level ?? (last === "above" || last?.startsWith("upper") ? "trên" : last === "below" || last?.startsWith("lower") ? "dưới" : undefined);
  if (!vertical) return horizontal === "trái" ? "left" : "right";
  if (!horizontal) return vertical === "trên" ? "above" : "below";
  if (vertical === "trên") return horizontal === "trái" ? "upperLeft" : "upperRight";
  return horizontal === "trái" ? "lowerLeft" : "lowerRight";
}

function afterMeal(site: Region) {
  const tip = site === "upperRight" ? "Nên khám để kiểm tra túi mật, nhất là nếu đau sau món nhiều dầu mỡ. Nếu đau kéo dài, sốt, vàng da hay nôn, hãy khám gấp."
    : "Ghi lại món ăn, thời gian từ lúc ăn đến khi đau và các dấu hiệu như ợ chua, đầy bụng. Nếu tái diễn hoặc không đỡ, nên đi khám.";
  return answer(site, "Bạn mô tả " + labels[site] + " sau ăn. " + tip + " " + abdominalAlarm);
}

export function bodyDetail(input: string, prev?: Previous, prior = "") {
  const raw = input.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (switchesPatient(raw, prev?.patient)) { prev = undefined; prior = ""; }
  const t = raw.replace(/^(?:(?:dạ|em|tôi|mình|anh|giờ|bây giờ|đang|cứ|hay|bị|chỉ|thấy|thường) )+/, "")
    .replace(/(?: ạ| thôi| thì bị| là bị| là sao| có sao không| phải làm sao)+$/, "");
  if (prev?.bodyRegion && prev.bodyRegion !== "dizzy") {
    const site = prev.bodyRegion;
    if (prev.bodyPrompt === "side" && /^(?:ở |ngay |chính )*(?:giữa|giữa bụng|giữa rốn)$/.test(t)) {
      if (site === "above") return answer(site, "Đau ở giữa bụng trên rốn là vùng thượng vị. Nếu đau kèm tức ngực, khó thở hoặc vã mồ hôi, gọi 115 ngay. Đau có liên quan đến bữa ăn không? " + abdominalAlarm, false, "meal");
      if (site === "below") return answer(site, "Đau giữa bụng dưới rốn cần xem xét cả đường ruột, tiết niệu và cơ quan sinh sản. Bạn có táo bón, tiêu chảy hay tiểu buốt không? Nếu có khả năng mang thai hoặc đau tăng, cần khám gấp. " + abdominalAlarm, false, "bowel");
      return answer(site, "Bạn đau ngay quanh rốn, ở giữa phía trên hay phía dưới rốn? " + abdominalAlarm, false, "level");
    }
    const duration = t.match(/^(?:(?:đau|kéo dài|mỗi cơn|mỗi lần|khoảng|tầm|chừng|gần|hơn|đã) )*((?:vài|một|hai|ba|\d+) (?:phút|tiếng|giờ|ngày))(?: rồi| nay| thì hết)?$/);
    if (duration) {
      const each = /mỗi cơn|mỗi lần/.test(t);
      return answer(site, "Bạn mô tả " + labels[site] + (each ? ", mỗi cơn khoảng " : " khoảng ") + duration[1] +
        ". Thời gian đau chưa đủ để kết luận nguyên nhân. Nếu đau kéo dài, tăng dần hoặc tái diễn, nên đi khám sớm. " + abdominalAlarm);
    }
    const yes = /^(?:có|đúng|đúng rồi|có bị|có nhé)$/.test(t);
    const no = /^(?:không|không có|không bị|không có gì cả)$/.test(t);
    if (prev.bodyPrompt === "meal" && yes) return afterMeal(site);
    if (prev.bodyPrompt === "meal" && no)
      return answer(site, "Vậy chưa thấy " + labels[site] + " liên quan đến bữa ăn. Nếu đau kéo dài hoặc tăng dần, hãy đi khám. " + abdominalAlarm);
    if (prev.bodyPrompt === "bowel" && yes)
      return answer(site, "Bạn đang bị táo bón, tiêu chảy hay tiểu buốt? Mỗi dấu hiệu cần được xem xét riêng. " + abdominalAlarm);
    if (prev.bodyPrompt === "bowel" && no)
      return answer(site, "Dù chưa thấy các dấu hiệu vừa hỏi, vẫn chưa rõ nguyên nhân " + labels[site] + ". Nếu đau tăng, sốt hay có khả năng mang thai, hãy khám gấp. " + abdominalAlarm);
    const sign = t.replace(/^không (?:bị |có )?(?:sốt|nôn|tiêu chảy) nhưng /, "").replace(/^(?:kèm |thêm |có |còn |thấy |bị )+/, "");
    if (site === "lowerRight" && /^(?:đau tăng dần|đau hơn|sốt|buồn nôn|nôn|nôn nhiều)$/.test(sign))
      return answer(site, "🚨 Đau bụng dưới bên phải kèm " + sign + " cần đi cấp cứu ngay để loại trừ viêm ruột thừa. Nếu đau dữ dội hoặc choáng, gọi 115.", true);
    if (/^(?:đau dữ dội|đau không chịu nổi|bụng cứng|ngất|nôn ra máu|đi ngoài phân đen)$/.test(sign))
      return answer(site, "🚨 Với " + labels[site] + " kèm " + sign + ", hãy **gọi 115 hoặc đến cấp cứu ngay**. Đừng tự lái xe.", true);
    if (/^(?:đau tăng dần|đau hơn|nặng hơn|sốt|sốt cao|nôn nhiều|vàng mắt|vàng da)$/.test(sign))
      return answer(site, "Với " + labels[site] + " kèm " + sign + ", bạn cần được khám gấp trong ngày. " + abdominalAlarm, true);
    if (/^(?:có |đau |chỉ |cứ |hay )*(?:sau ăn|sau khi ăn|ăn xong)(?: đồ dầu mỡ| đồ chiên| đồ béo)?$/.test(t)) return afterMeal(site);
    if (/^(?:đau |quặn |đau quặn )?(?:từng cơn|từng đợt|liên tục|không ngớt)$/.test(sign)) {
      const persist = /liên tục|không ngớt/.test(sign);
      const tip = persist ? "liên tục, bạn cần được khám sớm, đặc biệt nếu đau tăng." : "từng cơn, hãy ghi lại khoảng cách giữa các cơn và thời gian mỗi cơn.";
      return answer(site, "Với tình trạng " + labels[site] + " " + tip + (site === "around" ? " Nếu đau chuyển xuống bụng dưới bên phải, cần khám ngay để loại trừ viêm ruột thừa." : "") + " " + abdominalAlarm);
    }
    if (/^(?:buồn nôn|nôn|ói)$/.test(sign))
      return answer(site, "Bạn bị " + labels[site] + " kèm " + sign + ". Nếu đau kéo dài, tăng dần hoặc không giữ được nước, hãy đi khám ngay. " + abdominalAlarm);
    if ((site === "lowerLeft" || site === "below") && /^(?:táo bón|khó đi ngoài|tiêu chảy|tiểu buốt)$/.test(sign))
      return answer(site, "Bạn bị " + labels[site] + " kèm " + sign + " cần lưu ý " +
        (sign === "tiểu buốt" ? "đường tiết niệu. Bạn nên đi khám để kiểm tra nước tiểu." : "đường tiêu hóa. Nếu đau kéo dài, sốt hoặc có máu trong phân, hãy đi khám ngay.") + " " + abdominalAlarm);
  }
  const context = prev?.health ? (prev.health.label ?? "") + " " + prior.toLowerCase() : "";
  const dizzy = dizzyStart.test(t);
  const belly = stomachStart.test(t) || /^đau (?:ở )?quanh rốn$/.test(t);
  const last = prev?.bodyRegion;
  if (dizzy || (!belly && (last === "dizzy" || prev?.med?.id === "chong-mat" || prev?.sx?.includes("dizzy") || /chóng mặt/.test(context)))) {
    const sign = t.replace(dizzyStart, "").replace(/^(?:khi |lúc |mỗi khi |cứ |bị |kèm |có |vừa |thấy |rất |đột nhiên )+/, "");
    const sensation = sign.replace(/^không phải (?:xoay tròn|phòng quay|quay cuồng) mà (?:là )?/, "");
    if (/^(?:mắt )?(?:tối sầm|tối sầm mắt|hoa mắt|choáng khi đứng lên)(?: lại)?$/.test(sensation) ||
        /^(?:ngồi|nằm) xuống (?:thì |là )?(?:đỡ|hết)$/.test(sign))
      return answer("dizzy", "Chóng mặt " + (sensation.includes("xuống") ? "và đỡ khi nghỉ" : "kèm " + sensation) + " có thể là cảm giác sắp ngất. Hãy nằm xuống nếu an toàn, tránh đứng dậy đột ngột và đi khám nếu tái diễn. Nếu ngất, đau ngực hoặc khó thở, gọi 115 ngay.");
    const timed = sign.match(/^(?:(?:kéo dài|mỗi lần|mỗi cơn|khoảng|chừng|tầm) )*((?:vài|một|hai|ba|\d+) (?:giây|phút|tiếng|giờ)) (?:khi|lúc|mỗi khi) (quay đầu|xoay đầu|trở mình|đổi tư thế|nằm xuống)$/);
    if (timed)
      return answer("dizzy", "Chóng mặt khoảng " + timed[1] + " khi " + timed[2] + " có thể liên quan đến hệ thăng bằng ở tai trong. Ngồi yên khi lên cơn, tránh lái xe và nên khám nếu tái diễn. " + balanceAlarm);
    if (/^(?:kéo dài |mỗi lần |mỗi cơn |khoảng |chừng |tầm )*(?:vài|mấy|một|hai|ba|\d+) (?:giây|phút|tiếng|giờ)(?: rồi| thì hết)?$/.test(sign))
      return answer("dizzy", "Bạn mô tả cơn chóng mặt " + sign + ". Thời lượng chưa đủ để kết luận nguyên nhân. Hãy ghi lại tư thế lúc khởi phát và đi khám nếu cơn tái diễn hoặc không đỡ. " + balanceAlarm);
    if (/^(?:từ (?:nằm|ngồi) )?(?:đứng lên|đứng dậy|ngồi dậy|đứng bật dậy)(?: nhanh| đột ngột| từ từ)?$/.test(sign))
      return answer("dizzy", "Chóng mặt lúc đứng dậy có thể liên quan đến tụt huyết áp khi đổi tư thế. Ngồi hoặc nằm xuống để tránh ngã, khi đỡ hãy đứng lên từ từ và có điểm tựa. Nếu tái diễn, nên khám để kiểm tra huyết áp và các thuốc đang dùng. " + balanceAlarm);
    if (/^(?:đổi tư thế|thay đổi tư thế|quay đầu|xoay đầu|trở mình|nằm xuống|ngửa đầu)(?: trên giường)?$/.test(sign))
      return answer("dizzy", "Chóng mặt khi đổi tư thế cần phân biệt cảm giác xoay tròn khi quay đầu với choáng lúc đứng lên. Bạn thấy phòng quay hay tối sầm mắt? Hãy ngồi xuống khi lên cơn và tránh lái xe. " + balanceAlarm);
    if (/^(?:cảm giác |như |mọi thứ |xung quanh |phòng |nhà cửa |đang |cứ )*(?:xoay tròn|xoay vòng|quay cuồng|quay tròn|quay)(?: quanh mình)?$/.test(sign))
      return answer("dizzy", "Cảm giác mọi thứ xoay tròn có thể gặp khi hệ thăng bằng ở tai trong bị ảnh hưởng. Ngồi yên hoặc nằm xuống, tránh lái xe. Cơn kéo dài bao lâu, có khởi phát khi quay đầu không? Nếu mới xuất hiện hoặc tái diễn, nên đi khám. " + balanceAlarm);
    if (/^(?:ù tai|tai (?:trái|phải) (?:bị )?ù|nghe kém|giảm thính lực|mất thính lực)(?: (?:tai )?(?:bên )?(?:trái|phải))?$/.test(sign)) {
      const loss = /nghe kém|thính lực/.test(sign);
      return answer("dizzy", "Chóng mặt kèm " + sign + " có thể liên quan đến tai trong. " +
        (loss ? "Nếu sức nghe giảm đột ngột, đến cơ sở cấp cứu ngay." : "Nên khám tai mũi họng sớm. Nếu đột ngột nghe kém, cần đi cấp cứu ngay.") + " " + balanceAlarm, loss);
    }
    if (/^(?:nhìn đôi|đi không vững|không đi vững|nói khó|méo miệng|yếu nửa người|yếu một bên người)$/.test(sign))
      return answer("dizzy", "🚨 Chóng mặt kèm " + sign + " có thể là dấu hiệu đột quỵ. **Gọi 115 ngay**, ghi lại giờ bắt đầu và đừng tự lái xe.", true);
  }
  if (!belly && (!prev || !(last && last !== "dizzy" || prev.sx?.includes("bellyache") || prev.med?.id === "dau-bung" || /đau bụng/.test(context)))) return;
  const place = t.replace(stomachStart, "").replace(/^(?:đau |âm ỉ |ở |vùng |ngay )+/, "");
  if (last === "around" && /^(?:chuyển|lan|dồn|dịch) (?:xuống |sang )?(?:bụng dưới |phía dưới )?(?:bên )?phải$/.test(place))
    return answer(last, "⚠️ Đau quanh rốn rồi chuyển sang bên phải có thể là dấu hiệu viêm ruột thừa. **Đi khám ngay** tại cơ sở cấp cứu, kể cả khi chưa sốt. Nếu đau dữ dội hoặc choáng, gọi 115.", true);
  if (/^(?:sau khi ăn|sau ăn|ăn xong)$/.test(place))
    return answer("unknown", "Đau bụng sau ăn có thể do nhiều nguyên nhân. Bạn đau ở đâu so với rốn, trên hay dưới, bên trái hay bên phải? " + abdominalAlarm, false, "side");
  const region = abdomenPosition(place, belly ? undefined : last);
  if (!region) return;
  if (region === "lowerRight") {
    if (belly && !/rốn/.test(place)) return; // giữ luồng cảnh báo chuyên biệt hiện có
    return answer(region, "⚠️ Đau bụng dưới bên phải cần **đi khám ngay** để loại trừ viêm ruột thừa, kể cả khi chưa sốt. " + abdominalAlarm, true);
  }
  if (region === "left" || region === "right")
    return answer(region, "Bạn nói " + labels[region] + ". Bạn đau phía trên hay dưới rốn?" + (region === "right" ? " Nếu đau ở dưới bên phải hoặc đau tăng dần, hãy khám ngay để loại trừ viêm ruột thừa." : "") + " " + abdominalAlarm, false, "level");
  if (region === "above" || region === "below")
    return answer(region, "Bạn nói " + labels[region] + ". Vị trí đau ở giữa, lệch bên trái hay bên phải? " + abdominalAlarm, false, "side");
  const detail = {
    around: "Đau bụng quanh rốn có nhiều nguyên nhân. Nếu đau tăng dần hoặc chuyển xuống bụng dưới bên phải, hãy đi khám ngay để loại trừ viêm ruột thừa. Bạn đau liên tục hay từng cơn?",
    upperRight: "Đau bụng trên bên phải, nhất là dưới sườn phải, có thể liên quan đến túi mật. Nếu đau kéo dài, kèm sốt, nôn hoặc vàng da, cần khám gấp. Cơn đau có xuất hiện sau ăn không?",
    upperLeft: "Đau bụng trên bên trái có thể liên quan đến dạ dày hoặc các cơ quan lân cận. Nếu vừa bị va đập vùng bụng hoặc đau lan ra lưng và nôn, hãy đi cấp cứu. Bạn có đau sau ăn không?",
    lowerLeft: "Đau bụng dưới bên trái có thể liên quan đến đường ruột, tiết niệu hoặc cơ quan sinh sản. Bạn có táo bón, tiêu chảy hay tiểu buốt không? Nếu đau tăng, sốt hoặc có khả năng mang thai, hãy khám gấp.",
  };
  return answer(region, detail[region] + " " + abdominalAlarm, false, region === "around" ? "pattern" : region === "lowerLeft" ? "bowel" : "meal");
}

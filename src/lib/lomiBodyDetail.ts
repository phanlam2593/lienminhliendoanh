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

// Tách dấu hiệu theo vế, giữ nguyên những cụm có thể làm thay đổi
// mức khẩn. Nếu không nhận diện trọn câu thì nhường luồng tổng quát.
function associatedSigns(site: Region, text: string, explicitSite: boolean) {
  // “Không chỉ A mà còn B” xác nhận cả hai. “Không phải A mà là B”
  // chỉ xác nhận B. Giữ liên từ để phân biệt “không A hay B” với “A hay B”.
  const clauses = text.replace(/^không chỉ (.+?) mà còn /, "$1 và ")
    .replace(/^(?:vừa |và |kèm |có |thêm )+/, "")
    .split(/ (vừa|và|nhưng|kèm|cùng với|mà là|mà|hay|hoặc) /);
  const positive: string[] = [];
  let denied = false;
  for (let i = 0; i < clauses.length; i += 2) {
    const alternative = clauses[i - 1] === "hay" || clauses[i - 1] === "hoặc";
    if (alternative && !denied) return;
    const part = clauses[i].replace(/^(?:chỉ |lại |cũng |kèm )+/, "");
    if (part.startsWith("không chỉ ")) return;
    denied = alternative || /^(?:không|chưa) /.test(part);
    const sign = part.replace(/^(?:không phải |không |chưa |bị |có |thấy |còn |là |chỉ )+/, "");
    if (!/^(?:đau hơn|nặng hơn|đau không chịu nổi|đi ngoài phân đen|khó đi ngoài|ói|sốt|sốt cao|nôn|nôn nhiều|buồn nôn|vàng da|vàng mắt|đau tăng dần|đau dữ dội|bụng cứng|nôn ra máu|ngất|tiểu buốt|táo bón|tiêu chảy)$/.test(sign)) return;
    if (!denied && !positive.includes(sign)) positive.push(sign);
  }
  // Phủ định đứng riêng thuộc luồng cập nhật triệu chứng của hội thoại.
  if (!positive.length && !explicitSite) return;
  const report = "Bạn bị " + labels[site] + (positive.length ? " kèm " + positive.join(", ") : "") + ". ";
  if (site === "lowerRight")
    return answer(site, "🚨 " + report + "Hãy đến cấp cứu ngay để loại trừ viêm ruột thừa. Nếu đau dữ dội hoặc choáng, gọi 115.", true);
  if (!positive.length)
    return answer(site, report + "Dù không có dấu hiệu vừa nêu, vẫn chưa thể xác định nguyên nhân. Nếu đau kéo dài hoặc tăng dần, hãy đi khám sớm. " + abdominalAlarm);
  if (positive.some(x => /^(?:đau dữ dội|đau không chịu nổi|đi ngoài phân đen|bụng cứng|nôn ra máu|ngất)$/.test(x)))
    return answer(site, "🚨 " + report + "Hãy gọi 115 hoặc đến cấp cứu ngay. Đừng tự lái xe.", true);
  if (positive.some(x => /^(?:sốt|vàng|nôn nhiều|đau hơn|nặng hơn|đau tăng)/.test(x))) {
    const urgent = site === "upperRight" && positive.some(x => x.startsWith("sốt")) && positive.some(x => x.startsWith("vàng"));
    return answer(site, report + (urgent ? "Đến cấp cứu ngay vì cần loại trừ nhiễm trùng đường mật." : "Bạn cần được khám gấp trong ngày.") + " " + abdominalAlarm, true);
  }
  if (positive.includes("tiểu buốt"))
    return answer(site, report + "Hãy khám trong ngày để kiểm tra đường tiết niệu. Nếu sốt cao, rét run, đau hông lưng hoặc nôn, cần khám gấp. " + abdominalAlarm, true);
  const digestive = positive.some(x => /táo bón|khó đi ngoài|tiêu chảy/.test(x));
  return answer(site, report + (digestive ? "Cần lưu ý đường tiêu hóa. Nếu có máu trong phân, hãy khám ngay. " : "") +
    "Nếu đau kéo dài, tăng dần hoặc không giữ được nước, hãy đi khám ngay. " + abdominalAlarm);
}

function abdominalFollow(site: Region, t: string, prompt?: Prompt, explicitSite = false) {
  if (site === "around" && /^(?:rồi |giờ )?(?:chuyển|lan|dồn|dịch) (?:xuống |sang )?(?:bụng dưới |phía dưới )?(?:bên )?phải$/.test(t))
    return answer("lowerRight", "⚠️ Đau quanh rốn rồi chuyển sang bên phải có thể là dấu hiệu viêm ruột thừa. **Đi khám ngay** tại cơ sở cấp cứu, kể cả khi chưa sốt. Nếu đau dữ dội hoặc choáng, gọi 115.", true);
  if (prompt === "side" && /^(?:ở |ngay |chính )*(?:giữa|giữa bụng|giữa rốn)$/.test(t)) {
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
  if (prompt === "meal" && yes) return afterMeal(site);
  if (prompt === "meal" && no)
    return answer(site, "Vậy chưa thấy " + labels[site] + " liên quan đến bữa ăn. Nếu đau kéo dài hoặc tăng dần, hãy đi khám. " + abdominalAlarm);
  if (prompt === "bowel" && yes)
    return answer(site, "Bạn đang bị táo bón, tiêu chảy hay tiểu buốt? Mỗi dấu hiệu cần được xem xét riêng. " + abdominalAlarm);
  if (prompt === "bowel" && no)
    return answer(site, "Dù chưa thấy các dấu hiệu vừa hỏi, vẫn chưa rõ nguyên nhân " + labels[site] + ". Nếu đau tăng, sốt hay có khả năng mang thai, hãy khám gấp. " + abdominalAlarm);
  const combined = associatedSigns(site, t, explicitSite);
  if (combined) return combined;
  const sign = t.replace(/^(?:kèm |thêm |có |còn |thấy |bị )+/, "");
  if (/^(?:có |đau |chỉ |cứ |hay )*(?:sau ăn|sau khi ăn|ăn xong)(?: đồ dầu mỡ| đồ chiên| đồ béo)?$/.test(t)) return afterMeal(site);
  if (/^(?:đau |quặn |đau quặn )?(?:từng cơn|từng đợt|liên tục|không ngớt)$/.test(sign)) {
    const persist = /liên tục|không ngớt/.test(sign);
    const tip = persist ? "liên tục, bạn cần được khám sớm, đặc biệt nếu đau tăng." : "từng cơn, hãy ghi lại khoảng cách giữa các cơn và thời gian mỗi cơn.";
    return answer(site, "Với tình trạng " + labels[site] + " " + tip + (site === "around" ? " Nếu đau chuyển xuống bụng dưới bên phải, cần khám ngay để loại trừ viêm ruột thừa." : "") + " " + abdominalAlarm);
  }
}

// “Không đi vững” là một dấu hiệu dương tính. Xét cả cụm trước
// khi xử lý phủ định để không bỏ sót dấu hiệu thần kinh.
const neuroSign = /^(?:nhìn đôi|đi không vững|không đi vững|không đứng vững|nói khó|khó nói|nói đớ|nói ngọng|méo miệng|lệch mặt|yếu nửa người|yếu một bên người|yếu (?:tay|chân) (?:trái|phải))$/;
const earSign = /^(?:ù tai|tai (?:trái|phải) (?:bị )?ù|nghe kém|giảm thính lực|mất thính lực)(?: (?:tai )?(?:bên )?(?:trái|phải))?$/;

function dizzySigns(text: string) {
  const positive = new Set<string>();
  const list = text.replace(/^không chỉ (.+?) mà còn /, "$1 và ");
  for (const clause of list.split(/ (?:và|nhưng|kèm|vừa|mà|cùng với) /)) {
    const part = clause.replace(/^(?:có |bị |lại |thấy |đột nhiên |đột ngột |còn |là )+/, "");
    const denied = !neuroSign.test(part) && /^(?:không|chưa) /.test(part);
    const sign = denied ? part.replace(/^(?:không|chưa) (?:phải |bị |có |thấy )*/, "") : part;
    if (!neuroSign.test(sign) && !earSign.test(sign) &&
        !/^(?:buồn nôn|nôn|đau đầu|hoa mắt|tối sầm mắt|quay đầu|đứng dậy|đứng lên|phòng quay|xoay tròn)$/.test(sign)) return;
    if (!denied) positive.add(sign);
  }
  const signs = [...positive];
  const report = "Chóng mặt kèm " + signs.join(", ");
  if (signs.some(s => neuroSign.test(s)))
    return answer("dizzy", "🚨 " + report + " có thể là dấu hiệu đột quỵ. **Gọi 115 ngay**, ghi lại giờ bắt đầu và đừng tự lái xe.", true);
  if (signs.some(s => earSign.test(s))) {
    const loss = signs.some(s => /nghe kém|thính lực/.test(s));
    return answer("dizzy", report + " có thể liên quan đến tai trong. " +
      (loss ? "Nếu sức nghe giảm đột ngột, đến cơ sở cấp cứu ngay." : "Nên khám tai mũi họng sớm. Nếu đột ngột nghe kém, cần đi cấp cứu ngay.") + " " + balanceAlarm, loss);
  }
}

function bodyPhrase(raw: string) {
  return raw.replace(/^(?:(?:dạ|em|tôi|mình|anh|giờ|bây giờ|đang|cứ|hay|bị|chỉ|thấy|thường) )+/, "")
    .replace(/(?: ạ| thôi| thì bị| là bị| là sao| có sao không| phải làm sao)+$/, "");
}

function dizzyPhrase(t: string) {
  return t.replace(dizzyStart, "").replace(/^(?:và |khi |lúc |mỗi khi |cứ |bị |kèm |có |vừa |thấy |rất |đột nhiên )+/, "");
}

export function bodyDetail(input: string, prev?: Previous, prior = "") {
  const raw = input.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (switchesPatient(raw, prev?.patient)) { prev = undefined; prior = ""; }
  const t = bodyPhrase(raw);
  if (prev?.bodyRegion && prev.bodyRegion !== "dizzy") {
    const detail = abdominalFollow(prev.bodyRegion, t, prev.bodyPrompt);
    if (detail && prev.bodyRegion === "lowerRight" && !detail.urgent)
      return answer("lowerRight", "Đau bụng dưới bên phải cần đi khám ngay để loại trừ viêm ruột thừa, kể cả khi cơn đau ngắt quãng. Nếu đau dữ dội hoặc choáng, gọi 115.", true);
    if (detail) return detail;
  }
  const context = prev?.health ? (prev.health.label ?? "") + " " + prior.toLowerCase() : "";
  const dizzy = dizzyStart.test(t);
  const belly = stomachStart.test(t) || /^đau (?:ở )?quanh rốn$/.test(t);
  const last = prev?.bodyRegion;
  if (dizzy || (!belly && (last === "dizzy" || prev?.med?.id === "chong-mat" || prev?.sx?.includes("dizzy") || /chóng mặt/.test(context)))) {
    let sign = dizzyPhrase(t);
    const reversed = sign.match(/^(quay đầu|xoay đầu|trở mình|đổi tư thế|nằm xuống) ((?:khoảng |tầm |chừng |kéo dài )*(?:vài|một|hai|ba|\d+) (?:giây|phút|tiếng|giờ))$/);
    if (reversed) sign = reversed[2] + " khi " + reversed[1];
    if (/^(?:đứng lên|đứng dậy|ngồi dậy) (?:kèm|và|thì) (?:tối sầm mắt|hoa mắt)$/.test(sign))
      return answer("dizzy", "Chóng mặt, hoa mắt hoặc tối sầm mắt khi đứng dậy có thể liên quan đến tụt huyết áp tư thế. Ngồi hoặc nằm xuống ngay để tránh ngã. Nếu tái diễn, hãy đi khám. Nếu ngất, đau ngực hoặc khó thở, gọi 115.");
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
    const detail = dizzySigns(sign);
    if (detail) return detail;
    if (/[,;]/.test(input)) {
      const list = input.normalize("NFC").toLowerCase()
        .replace(/[,;]+\s*(?!(?:và|nhưng|kèm|mà) )(?=\p{L})/gu, " và ")
        .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      const grouped = dizzySigns(dizzyPhrase(bodyPhrase(list)));
      if (grouped) return grouped;
    }
  }
  if (!belly && (!prev || !(last && last !== "dizzy" || prev.sx?.includes("bellyache") || prev.med?.id === "dau-bung" || /đau bụng/.test(context)))) return;
  const place = t.replace(stomachStart, "").replace(/^(?:đau |âm ỉ |ở |vùng |ngay )+/, "");
  // Vị trí có thể nằm cùng câu với câu trả lời cho bước hỏi tiếp.
  // Tìm cụm vị trí dài nhất trước để không cắt “trên bên phải” thành “trên”.
  const words = place.split(" ");
  for (let end = Math.min(words.length - 1, 6); end > 0; end--) {
    const site = abdomenPosition(words.slice(0, end).join(" "), belly ? undefined : last);
    if (!site) continue;
    const tail = words.slice(end).join(" ").replace(/^(?:và |kèm |rồi )/, "");
    const result = abdominalFollow(site, tail, undefined, true);
    if (result && (site !== "lowerRight" || result.urgent)) return result;
    break;
  }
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

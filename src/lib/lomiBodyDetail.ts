import { switchesPatient } from "./lomiSymptomContext";

type Region = "around" | "upperRight" | "upperLeft" | "lowerLeft" | "dizzy";
type Previous = { patient?: string; bodyRegion?: Region; sx?: string[]; health?: { label?: string }; med?: { id: string } };
const labels = {
  around: "đau bụng quanh rốn", upperRight: "đau bụng trên bên phải",
  upperLeft: "đau bụng trên bên trái", lowerLeft: "đau bụng dưới bên trái", dizzy: "chóng mặt",
};
function answer(bodyRegion: Region, content: string, urgent = false) {
  return { bodyRegion, content, urgent, health: { label: labels[bodyRegion] }, sx: [bodyRegion === "dizzy" ? "dizzy" : "bellyache"] };
}
const abdominalAlarm = "Nếu đau đột ngột dữ dội, bụng cứng, ngất, nôn ra máu hoặc đi ngoài phân đen, hãy đi cấp cứu ngay.";
const balanceAlarm = "Nếu đột ngột yếu một bên người, nói khó, nhìn đôi hoặc không đi vững, gọi 115 ngay.";
const dizzyStart = /^(?:hoa mắt )?(?:chóng mặt|choáng váng)(?: hoa mắt)?(?: |$)/;
const stomachStart = /^(?:đau|đau nhói|đau quặn|đau âm ỉ) (?:ở )?bụng(?: |$)/;
const positions = [
  ["upperRight", /^(?:(?:phía |bên )?phải (?:ở |phía )?trên(?: rốn)?|(?:phía )?trên (?:rốn )?(?:bên |phía )?phải|dưới (?:bờ )?sườn phải)$/],
  ["upperLeft", /^(?:(?:phía |bên )?trái (?:ở |phía )?trên(?: rốn)?|(?:phía )?trên (?:rốn )?(?:bên |phía )?trái|dưới (?:bờ )?sườn trái)$/],
  ["lowerLeft", /^(?:(?:phía |bên )?trái (?:ở |phía )?dưới(?: rốn)?|(?:phía )?dưới (?:rốn )?(?:bên |phía )?trái|hố chậu trái)$/],
  ["around", /^(?:ngay |ở )?(?:quanh|xung quanh|gần|ngang) (?:vùng )?rốn$/],
] as const;

export function bodyDetail(input: string, prev?: Previous, prior = "") {
  const raw = input.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (switchesPatient(raw, prev?.patient)) { prev = undefined; prior = ""; }
  const t = raw.replace(/^(?:(?:dạ|em|tôi|mình|anh|giờ|bây giờ|đang|cứ|hay|bị|chỉ|thấy|thường) )+/, "")
    .replace(/(?: ạ| thôi| thì bị| là bị| là sao| có sao không| phải làm sao)+$/, "");
  if (prev?.bodyRegion && prev.bodyRegion !== "dizzy") {
    const site = prev.bodyRegion;
    const sign = t.replace(/^(?:kèm |thêm |có |còn |thấy |bị )+/, "");
    if (/^(?:đau dữ dội|đau không chịu nổi|bụng cứng|ngất|nôn ra máu|đi ngoài phân đen)$/.test(sign))
      return answer(site, "🚨 Với " + labels[site] + " kèm " + sign + ", hãy **gọi 115 hoặc đến cấp cứu ngay**. Đừng tự lái xe.", true);
    if (/^(?:đau tăng dần|đau hơn|nặng hơn|sốt|sốt cao|nôn nhiều|vàng mắt|vàng da)$/.test(sign))
      return answer(site, "Với " + labels[site] + " kèm " + sign + ", bạn cần được khám gấp trong ngày. " + abdominalAlarm, true);
    if (site === "upperRight" && /^(?:đau |chỉ |cứ |hay )*(?:sau ăn|sau khi ăn|ăn xong)(?: đồ dầu mỡ| đồ chiên| đồ béo)?$/.test(t))
      return answer(site, "Đau bụng trên bên phải sau ăn, nhất là sau món nhiều dầu mỡ, cần khám để kiểm tra túi mật. Nếu đau kéo dài hoặc kèm sốt, vàng da hay nôn, hãy khám gấp. " + abdominalAlarm);
    if (site === "lowerLeft" && /^(?:táo bón|khó đi ngoài|tiêu chảy|tiểu buốt)$/.test(sign))
      return answer(site, "Đau bụng dưới bên trái kèm " + sign + " cần lưu ý " +
        (sign === "tiểu buốt" ? "đường tiết niệu. Bạn nên đi khám để kiểm tra nước tiểu." : "đường tiêu hóa. Nếu đau kéo dài, sốt hoặc có máu trong phân, hãy đi khám ngay.") + " " + abdominalAlarm);
  }
  const context = prev?.health ? (prev.health.label ?? "") + " " + prior.toLowerCase() : "";
  const dizzy = dizzyStart.test(t);
  const belly = stomachStart.test(t) || /^đau (?:ở )?quanh rốn$/.test(t);
  const last = prev?.bodyRegion;
  if (dizzy || (!belly && (last === "dizzy" || prev?.med?.id === "chong-mat" || prev?.sx?.includes("dizzy") || /chóng mặt/.test(context)))) {
    const sign = t.replace(dizzyStart, "").replace(/^(?:khi |lúc |mỗi khi |cứ |bị |kèm |có |vừa |thấy |rất |đột nhiên )+/, "");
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
  const region = positions.find(([, pattern]) => pattern.test(place))?.[0];
  if (!region) return;
  const detail = {
    around: "Đau bụng quanh rốn có nhiều nguyên nhân. Nếu đau tăng dần hoặc chuyển xuống bụng dưới bên phải, hãy đi khám ngay để loại trừ viêm ruột thừa. Bạn đau liên tục hay từng cơn?",
    upperRight: "Đau bụng trên bên phải, nhất là dưới sườn phải, có thể liên quan đến túi mật. Nếu đau kéo dài, kèm sốt, nôn hoặc vàng da, cần khám gấp. Cơn đau có xuất hiện sau ăn không?",
    upperLeft: "Đau bụng trên bên trái có thể liên quan đến dạ dày hoặc các cơ quan lân cận. Nếu vừa bị va đập vùng bụng hoặc đau lan ra lưng và nôn, hãy đi cấp cứu. Bạn có đau sau ăn không?",
    lowerLeft: "Đau bụng dưới bên trái có thể liên quan đến đường ruột, tiết niệu hoặc cơ quan sinh sản. Bạn có táo bón, tiêu chảy hay tiểu buốt không? Nếu đau tăng, sốt hoặc có khả năng mang thai, hãy khám gấp.",
  };
  return answer(region, detail[region] + " " + abdominalAlarm);
}

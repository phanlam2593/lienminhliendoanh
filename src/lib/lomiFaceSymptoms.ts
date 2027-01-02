import { optionalSide } from "./viLocalSigns";
// Tóm lược các thẻ NHS có sẵn trong medkb: chay-mau-cam, u-tai,
// dau-rang, kho-mat, viem-ket-mac, chap-leo-mat.
export const faceDetails = {
  nose: ["bleed", "Nosebleed", "chảy máu mũi"],
  tooth: ["toothache", "Toothache", "đau hoặc ê răng"],
  eye: ["", "Dry eyes, Conjunctivitis", "đỏ hoặc cộm mắt"],
  lid: ["", "Stye", "cục ở mi mắt"],
  ear: ["earpain", "Tinnitus", "ù tai"],
} as const;
export type FaceSite = keyof typeof faceDetails;

export const faceDoctor: Record<FaceSite, string> = {
  nose: "Nếu hay chảy máu mũi, hãy khám tai mũi họng. Nếu đã ép mũi 10–15 phút mà máu vẫn chảy, đến cấp cứu ngay.",
  tooth: "Hãy khám nha sĩ hoặc khoa răng hàm mặt nếu đau răng quá 2 ngày, đau khi cắn, sốt hoặc sưng má. Nếu sưng quanh mắt, sưng cổ, khó thở hay khó nuốt, đi cấp cứu ngay.",
  eye: "Khám chuyên khoa mắt nếu không đỡ. Nếu mắt đỏ kèm đau hoặc bạn đang đeo kính áp tròng, cần khám gấp. Nếu thị lực thay đổi hay đau khi nhìn ánh sáng, đi cấp cứu ngay.",
  lid: "Khám chuyên khoa mắt nếu cục ở mi không đỡ sau vài tuần. Nếu đau nhiều, sưng lan, có mủ hoặc ảnh hưởng thị lực, cần khám gấp.",
  ear: "Hãy khám tai mũi họng nếu ù tai kéo dài, tái diễn hoặc ảnh hưởng giấc ngủ. Nếu đột ngột nghe kém hoặc chóng mặt quay cuồng, đi cấp cứu ngay.",
};

// Link the symptom to its own anatomical site in either order. Keep
// unrelated words (especially another site or a negation) out of the gap.
const modifier = "(?:(?:của|mình|em|anh|chị|tui|tớ|tôi|bị|hay|cứ|thường|lại|đang|thấy|có|rất|hơi|tự nhiên|đột nhiên|bỗng|đột ngột|thỉnh thoảng|lâu lâu|đôi khi|dạo này|gần đây) ){0,8}";

const locator = "(?:(?:ở|trong|từ|phía|một|hai|bên|cả) ){0,4}";
function linked(site:string,sign:string){
  const area="(?:"+site+")"+optionalSide;
  const symptom="(?:"+sign+")";
  return new RegExp("(?:^| )(?:"+area+" "+modifier+symptom+"|"+symptom+" "+locator+area+")(?= |$)","u");
}
const noseBleed=linked("(?:lỗ )?mũi(?! (?:giày|dép|kim|dao)(?= |$))","(?:chảy|ra|rỉ|rịn|rướm|ứa) (?:chút |ít )?máu|máu chảy(?: ra)?");
const toothPain=linked("(?:chân |cái )?răng(?! cưa)(?: hàm| cửa| nanh| khôn)?","ê(?: buốt)?|buốt|đau|nhức");
const earNoise=linked("tai(?! (?:nghe (?:bluetooth|không dây|bị|bên)|thỏ|mèo|chó)(?= |$))","ù|(?:nghe )?(?:tiếng )?(?:vo ve|ve kêu|ù ù)");
const eyeIrritation=linked("mắt(?! (?:cá|kính|lưới|xích|camera)(?= |$))","đỏ|cộm|xốn|ngứa|khô rát|rát");
export const redEyeIdiom=/(?:^| )(?:(?:tìm|kiếm|chờ|đợi) (?:đến |mỏi )?đỏ mắt|đỏ mắt (?:tìm|kiếm|chờ|đợi))(?= |$)/giu;

// Recover the omitted noun only for a contrasting pair of sides in adjacent clauses.
export function expandSideContrast(text: string) {
  return text.replace(
    /(?:^| )(mắt|tai|mũi|răng(?: hàm| cửa| nanh| khôn)?) (?:bên |phía )?(trái|phải) (?:thì )?(?:không|chẳng|chưa|bình thường)(?: (?:bị|có|sao|đau|nhức|ê|buốt|ù|ngứa|xốn|cộm|đỏ|rát|gì|cả|đâu)){0,4}?(?:[,;] *| )(?:(?:nhưng|còn|chỉ|mà) )*(?=(?:bên|phía) (trái|phải)(?: |$))/gu,
    (span, noun, first, second) => first === second ? span : span + noun + " ",
  );
}

// Use the side within the symptom match before considering other locations.
export function linkedFaceSide(site: FaceSite, text: string) {
  const pattern = { nose: noseBleed, tooth: toothPain, ear: earNoise, eye: eyeIrritation, lid: undefined }[site];
  const match = pattern?.exec(site === "eye" ? text.replace(redEyeIdiom, " ") : text);
  // Each word order has captures for both “bên phải” and bare “phải”.
  return match?.slice(1).find(Boolean);
}

export function faceSites(text: string): FaceSite[] {
  const sites: FaceSite[] = [];
  if (noseBleed.test(text) || /(?:^| )(?:chảy|ra) máu cam(?= |$)/u.test(text)) sites.push("nose");
  if (toothPain.test(text)) sites.push("tooth");
  if (earNoise.test(text)) sites.push("ear");
  if (/(?:mi|mí) mắt.{0,28}(?:nổi|mọc|có) (?:một )?(?:cục|mụn|hột)|(?:cục|mụn|hột).{0,15}(?:mi|mí) mắt|lẹo (?:ở )?mắt/.test(text)) sites.push("lid");
  else if (eyeIrritation.test(text.replace(redEyeIdiom," "))) sites.push("eye");
  return sites;
}

const pressure = "Ngồi thẳng, **NGHIÊNG NGƯỜI VỀ TRƯỚC**, há miệng để thở. Bóp chặt phần mềm ngay trên hai lỗ mũi liên tục 10–15 phút, không thả ra kiểm tra giữa chừng. Đừng ngửa đầu.";
const stillBleeding = /\b(van (?:con )?chay|chua (?:cam|ngung|het)|khong (?:cam|ngung|dung lai)|chay mai)\b/;
function bleedingStopped(n: string) {
  if (stillBleeding.test(n)) return false;
  return /\b(?:da cam|da ngung|cam duoc mau|het chay|ngung chay|het roi|cam roi|ngung roi|khong con chay)\b/.test(n);
}
const vision = /\b(nhin mo|mo mat|mat mo|nhin khong ro|khong nhin thay|mat thi luc|chop sang|so anh sang|dau khi nhin (?:anh )?sang|nhin (?:anh )?sang (?:thay |la )?dau|thay quang sang)\b/;
const hearing = /\b(nghe kem|nghe khong ro|nghe khong thay|khong nghe (?:duoc|thay)|diec|(?:mat|giam) thinh luc)\b/;
const swelling = /sưng (?:cả |một bên |vùng )?(?:má|hàm|mặt|nướu|lợi)|(?:má|hàm|mặt) (?:bị )?sưng/;

export function faceAlarm(site: FaceSite, n: string, text: string) {
  switch (site) {
    case "nose": {
      const minutes = n.match(/\b(\d+) phut\b/);
      const prolonged = (minutes && Number(minutes[1]) >= (stillBleeding.test(n) ? 10 : 15)) || /\b(muoi lam phut|nua tieng|mot tieng|\d+ (?:tieng|gio) roi)\b/.test(n);
      if (/(?:^| )(?:sốt|sxh)(?: |$)/.test(text)) return "Sốt kèm chảy máu mũi có thể là dấu hiệu cảnh báo sốt xuất huyết. Hãy đi cấp cứu ngay.";
      if (/\b((?:chay |chay ra |ra )(?:mau )?(?:rat )?nhieu|choang|chong mat|kho tho|dap dau|chan thuong dau)\b/.test(n)
        || (!bleedingStopped(n) && ((prolonged && (stillBleeding.test(n) || !/\b(cach day|phut truoc|hom qua|neu|gia su|co nen)\b/.test(n))) || /\bkhong cam (?:duoc|noi)\b/.test(n))))
        return "Đến khoa cấp cứu ngay. Nếu mất nhiều máu, choáng hoặc khó thở, gọi 115. Trong lúc chờ, tiếp tục bóp phần mềm của mũi và cúi người về trước.";
      break;
    }
    case "tooth":
      if (/\b(kho tho|kho nuot|nuot kho|kho noi|nuot khong duoc)\b/.test(n) || /sưng (?:cả |vùng )?(?:quanh mắt|cổ|lan (?:đến |lên |xuống )?(?:mắt|cổ))/.test(text))
        return "Đau răng kèm sưng quanh mắt hoặc cổ, khó nuốt, khó nói hay khó thở cần cấp cứu ngay. Gọi 115, đừng tự lái xe.";
      break;
    case "eye":
    case "lid":
      if (vision.test(n) || /\b(dau dau du doi|chan thuong mat|vat mac ket)\b/.test(n))
        return "Đến cấp cứu ngay để kiểm tra mắt, đừng tự lái xe. Thay đổi thị lực hoặc đau khi nhìn ánh sáng có thể cần điều trị khẩn.";
      break;
    case "ear":
      if ((hearing.test(n) && /\b(dot nhien|dot ngot|bat ngo|bong nhien|tu nhien|bong|tu sang nay)\b/.test(n))
        || /\b(chong mat quay cuong|troi dat quay|yeu (?:co )?mat|meo mieng|chan thuong dau|dap dau)\b/.test(n))
        return "Ù tai kèm giảm thính lực đột ngột, yếu mặt, chóng mặt quay cuồng hoặc sau chấn thương đầu cần đi cấp cứu ngay. Nhờ người đưa đi hoặc gọi 115, đừng tự lái xe.";
  }
}

export function faceAdvice(site: FaceSite, n: string, text: string, follow: boolean, side?: string) {
  const where = side ? " bên " + side : "";
  if (follow && side && /^(?:con |o |la |chi )*(?:ben |phia )?(?:trai|phai)(?: thi sao| nua| thoi| a)?$/.test(n))
    return `Với ${faceDetails[site][2]}${where}, riêng vị trí chưa đủ để xác định nguyên nhân. ${faceDoctor[site]}`;
  if (follow && /^(?:vay |gio |minh |em |phai |nen |can )*(?:lam gi|lam sao|cham soc the nao|xu ly the nao|lam sao cho do)(?: a| bay gio)?$/.test(n)) {
    const care: Record<FaceSite, string> = {
      ear: "Tạm tránh tiếng ồn lớn, giảm âm lượng tai nghe và thử âm thanh nền nhẹ khi nghỉ.",
      eye: "Tạm ngưng kính áp tròng, tránh dụi mắt và nghỉ mắt khi dùng màn hình.",
      lid: "Chườm khăn sạch ấm 5–10 phút mỗi lần, không tự nặn cục ở mi.",
      tooth: "Ăn thức ăn mềm, tránh đồ quá nóng hoặc lạnh và nhai ở bên không đau.",
      nose: pressure,
    };
    return care[site] + " " + faceDoctor[site];
  }
  switch (site) {
    case "nose":
      if (follow && /^(?:minh |em |toi |hay |thuong |cu )*(?:bi lai|tai dien|lap lai|chay lai)(?: hoai| nhieu lan)?$/.test(n)) return faceDoctor.nose;
      if (bleedingStopped(n)) return "Khi máu đã ngừng, trong 24 giờ tránh xì mũi, ngoáy mũi, uống đồ nóng và gắng sức. Nếu thường xuyên tái phát, nên khám tai mũi họng.";
      if (follow && /\b(ngua dau|ngua co)\b/.test(n)) return "Không ngửa đầu vì máu có thể chảy xuống họng. Cúi nhẹ về trước và bóp liên tục phần mềm của mũi. Nếu sau 10–15 phút vẫn còn chảy máu, đi cấp cứu ngay.";
      if (follow && !stillBleeding.test(n) && !/\b(ngua dau|ngua co|bop mui|cui dau|lam sao|lam gi|phut)\b/.test(n)) return;
      return `**Chảy máu mũi (máu cam)**. ${pressure}\n\nNếu sau 10–15 phút vẫn chảy, máu ra nhiều hoặc thấy choáng, hãy đi cấp cứu ngay.`;
    case "tooth":
      if (swelling.test(text) || /\b(sot|co mu|dau khi can)\b/.test(n))
        return "Đau răng kèm sưng hoặc dấu hiệu nhiễm trùng cần khám nha sĩ trong ngày. Nếu sưng lan đến cổ hoặc quanh mắt, khó nuốt hay khó thở, đi cấp cứu ngay.";
      if (follow && /\b(lanh|nong|do ngot)\b/.test(n)) return "Nếu chỉ ê khi gặp nóng, lạnh hoặc đồ ngọt, tránh tác nhân đó và chải nhẹ bằng bàn chải mềm. Nếu ê kéo dài sau khi ăn uống hoặc chuyển thành đau tự phát, nên đi khám nha sĩ.";
      if (follow && !/\b(lanh|nong|e buot|do ngot|khi nhai)\b/.test(n)) return;
      return `**Đau hoặc ê buốt răng${where}** có thể liên quan đến răng nhạy cảm, sâu răng hoặc vết nứt. Tạm tránh đồ quá nóng, lạnh hoặc ngọt, ăn mềm và nhai bên còn lại.\n\n${faceDoctor.tooth}\n\nRăng chỉ ê khi ăn uống hay còn đau cả lúc nghỉ?`;
    case "ear":
      if (/\b(nhip tim|nhip mach|mach dap)\b/.test(n)) return "Nếu tiếng ù trùng nhịp mạch, hãy đi khám tai mũi họng khẩn để tìm nguyên nhân.";
      if (hearing.test(n)) return "Bạn nên khám tai mũi họng sớm để đo thính lực. Nếu sức nghe giảm đột ngột, hãy đến cấp cứu ngay.";
      if (follow) return;
      if (/\b(mot ben|ben trai|ben phai|tai trai|tai phai)\b/.test(n) && /\b(tu nhien|dot nhien|dot ngot|bat ngo)\b/.test(n))
        return `Bạn mới bị **ù tai${where || " một bên"}**. Nếu tai đó đột ngột nghe kém hơn, hãy đi cấp cứu ngay, đừng chờ xem có tự hết không. Nếu vẫn nghe bình thường nhưng tiếng ù một bên không giảm, nên khám tai mũi họng sớm trong 1–2 ngày. Bạn có thấy sức nghe hai bên khác nhau không?`;
      return `Bạn thấy **ù tai${where}**. Tránh tiếng ồn lớn. Khi nghỉ, có thể dùng âm thanh nền nhẹ thay vì để phòng hoàn toàn im lặng.\n\n${faceDoctor.ear}\n\nBạn có thấy nghe kém đi hoặc tiếng ù trùng nhịp tim không?`;
    case "eye":
    case "lid":
      if (/\b(kinh ap trong|deo lens|dau nhieu|rat dau|sung lan|sung nhieu|chay mu)\b/.test(n) || (site === "eye" && /(?:^| )(đau|nhức)(?: |$)/.test(text)))
        return "Hãy khám mắt gấp trong ngày. Nếu đang đeo kính áp tròng, tháo ra và tạm ngừng sử dụng. Nếu nhìn mờ hoặc đau khi nhìn ánh sáng, đi cấp cứu ngay.";
      if (follow && /\b(co ghen|nhieu ghen|dinh ghen)\b/.test(n)) return "Nếu có ghèn, dùng bông sạch thấm nước đun sôi để nguội lau nhẹ lông mi, dùng riêng cho mỗi mắt. Rửa tay trước và sau khi lau. Nếu đau hoặc thị lực thay đổi, cần khám ngay.";
      if (follow && !/\b(chay nuoc mat|ngua|com|co cat)\b/.test(n)) return;
      if (site === "lid") return `**Cục ở mi mắt${where}** có thể là lẹo hoặc chắp. Chườm khăn sạch ấm vừa phải lên mắt nhắm 5–10 phút, vài lần mỗi ngày. Không nặn hoặc chích.\n\n${faceDoctor.lid}`;
      if (text.includes("ngứa")) return `**Ngứa mắt${where}** có thể gặp khi dị ứng, khô mắt hoặc viêm kết mạc. Tránh dụi mắt, thử chườm mát bằng khăn sạch và không dùng chung khăn. ${faceDoctor.eye}`;
      return `Tình trạng **${text.match(/(?:^| )(khô rát|xốn|rát|đỏ|cộm)(?= |$)/u)?.[1] ?? "cộm"} mắt${where}** có thể do khô mắt, kích ứng hoặc viêm kết mạc. Không dụi mắt, rửa tay thường xuyên, dùng khăn riêng và nghỉ mắt khi nhìn màn hình.\n\n${faceDoctor.eye}\n\nMắt có đau, nhìn mờ hoặc sợ ánh sáng không?`;
  }
}

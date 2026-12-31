// Keep accents: “đã” is not skin and “bóng” is not peeling. The link
// between sign and site must contain only anatomical or descriptive words.
type Site = "hand" | "foot";
type SkinSign = {site:Site; both:boolean; kind:"cracked"|"scaly"|"peeling"};
const area = "(?:đầu |kẽ |giữa |lòng |mu |quanh )?(?:mấy |các |hai |cả hai |cả )?(?:ngón |bàn |gót |móng |cổ )?(tay|chân)";
const modifiers = "(?:(?:của|mình|tôi|em|anh|chị|tui|tớ|bên|phải|trái|cứ|hay|thường|xuyên|lại|đang|bị|có|rất|hơi|cũng|đều|rồi|và|khô|ráp|dạo này|gần đây|dạo gần đây|thỉnh thoảng|lâu lâu) ){0,10}";
const change = "(?:bong(?: tróc)?|tróc|lột|nẻ|nứt nẻ|khô nứt|nứt da|đóng vảy|đóng vẩy|tróc vảy|tróc vẩy)";
const layers = "(?: từng (?:lớp|mảng|miếng))?";
const skinFirst = new RegExp("(?:^| )((?:da (?:ở )?)?"+area+") "+modifiers+"("+change+layers+"(?: da)?)(?= |$)","gu");
const changeFirst = new RegExp("(?:^| )("+change+layers+"(?: da)?) (?:ở |trên |chỗ |vùng |phần )*("+area+")(?= |$)","gu");
const unrelated = /(?:^| )(?:bong gân|bong móng|bong sơn|bong keo|lột vỏ|lột găng|sơn móng|móng giả|găng tay da|bao tay da|găng tay bị|kem lột|mặt nạ lột)(?: |$)/u;

// A material can also be the trigger, e.g. hand irritation after nail
// polish. An explicit skin complaint must survive that mention.
export function nonSkinObject(text:string){
  const n=text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  if(!unrelated.test(n) && !/(?:^| )(?:giày da|túi da|da ghế|dây da|móng (?:tay|chân) (?:bị )?bong)(?= |$)/u.test(n)) return false;
  return !/(?:^| )(?:da (?:ở |quanh )?(?:móng |bàn |ngón )?(?:tay|chân)|ngứa|kích ứng|nổi mẩn|phồng rộp|dị ứng|nứt nẻ)(?= |$)/u.test(n);
}

// Only coordinate directly joined sites. Do not merge two patients or
// two different complaints just because both limbs occur in the sentence.
const pair=/(?:^| )((?:cả )?(?:da )?(?:bàn )?)(tay|chân) (?:và|lẫn|với) (?:da )?(?:bàn )?(tay|chân)(?= |$)/u;

export function activeSkinDetails(text:string){
  return text.replace(/(?:^| )(?:không|chưa|chẳng) (?:hề |bị |có |thấy |còn )*(?:rỉ dịch|chảy mủ|rỉ mủ|mủ|sưng nóng|đỏ lan|đau tăng|ngứa|mụn nước|nứt rát)(?= |$)/gu," ");
}

export function skinSign(text:string):SkinSign|undefined {
  if(!/(?:^| )(?:bong|tróc|lột|nẻ|nứt|vảy|vẩy)(?= |$)/u.test(text) || /(?:^| )(?:bỏng|phỏng)(?= |$)/u.test(text) || nonSkinObject(text)) return;
  const joined=pair.exec(text);
  const both=!!joined && joined[2]!==joined[3];
  if(both) text=text.replace(pair," $1$2").replace(/ +/gu," ").trim();
  let found:SkinSign|undefined;
  for(const pattern of [skinFirst,changeFirst]){
    for(const match of text.matchAll(pattern)){
      const [span,first,second,third]=match;
      const limb=pattern===skinFirst ? second : third;
      const site=limb==="tay" ? "hand" : "foot";
      const changeText=pattern===skinFirst ? third : first;
      const before=text.slice(0,match.index).trim();
      if(/(?:^| )(?:không|chẳng|chưa|hết)(?: hề| còn| bị| có)*$/u.test(before)) continue;
      if(/(?:^| )(?:găng|bao|móng|sơn|giày|túi|ghế|dây|gác)$/u.test(before)) continue;
      // A bare “tay bị bong” does not establish what has peeled.
      if(!/(?:^| )(?:da|ngón|kẽ|lòng|gót|nẻ|vảy|vẩy)(?: |$)/u.test(span)) continue;
      if(found && found.site!==site) return;
      const kind=/nẻ|nứt/u.test(changeText) ? "cracked" : /vảy|vẩy/u.test(changeText) ? "scaly" : "peeling";
      found={site,kind,both};
    }
  }
  return found;
}

// Input is accent-preserving text after negation filtering. Only link a
// sensation to a site across known modifiers, never across an arbitrary gap.
const gap = "(?:(?:của|mình|tôi|em|anh|chị|tui|tớ|cứ|hay|thường|lại|bị|thấy|đang|hơi|rất|bỗng|đột nhiên|đột ngột|thỉnh thoảng|lâu lâu|đôi lúc|tự nhiên|bỗng dưng) ){0,7}";
const head = "(?:nửa |vùng )?(?:thái dương|đầu(?! (?:ngón|gối|vai|ti|dương vật|mũi|vú|trận|hiệp|năm|tháng|tuần|ngày)))";
// “Đầu phải làm gì?” uses a modal verb, not a side. Keep this guard
// shared with the older position extractor.
const direction = "(trái|phải(?! (?:làm|đi|uống|ăn|khám|xử lý|xử trí|dùng|không|sao|chăng|kiêng|chữa|bôi|gặp|đến|vào|gọi|nghỉ|mua|lo|chú ý|theo dõi|cần)(?= |$)))";
const explicit = "(?:bên|phía) (trái|phải)";
export const optionalSide = "(?: (?:" + explicit + "|" + direction + "))?";
const explicitLocation = new RegExp("(?:^| )"+explicit+"(?= |$)","u");
const location = new RegExp("(?:^| )(?:nửa đầu|đầu|thái dương|đau|nhức) "+direction+"(?= |$)","u");
export function reportedSide(text:string) {
  return explicitLocation.exec(text)?.[1] ?? location.exec(text)?.[1];
}
const pain = "(?:đau|nhức|nhói)(?: nhói| nhức| nhối| âm ỉ| từng cơn| buốt)?";
const sensation = "(?:"+pain+"|giật giật)";
const sites = [explicit,direction].flatMap(side=>[head+" "+side, side+" "+head]);
const patterns = sites.flatMap(site=>[
  new RegExp("(?:^| )"+site+" "+gap+"("+sensation+")(?= |$)","u"),
  new RegExp("(?:^| )("+sensation+") (?:ở |phần |vùng )?"+site+"(?= |$)","u"),
]);
patterns.push(new RegExp("(?:^| )"+head+" "+gap+"("+sensation+") (?:ở )?"+explicit+"(?= |$)","u"));

export function lateralHeadSign(text:string) {
  if(!/(?:^| )(?:trái|phải)(?= |$)/u.test(text)) return;
  for(const pattern of patterns){
    const m=pattern.exec(text);
    if(!m) continue;
    const position=m[1]==="trái" || m[1]==="phải" ? m[1] : m[2];
    return {side:position, uncertain:m.includes("giật giật") && !/(?:^| )(?:đau|nhức|nhói)(?= |$)/u.test(m[0])};
  }
}

const gum = "(?:nướu(?: răng)?|lợi|chân răng)";
const blood = "(?:chảy|rỉ|rịn|rướm|tươm|ứa|tứa|ra) (?:một |vài )?(?:ít |chút |giọt )?máu";
const atSite = new RegExp("(?:^| )"+gum+" "+gap+blood+"(?= |$)","u");
const fromSite = new RegExp("(?:^| )(?:"+blood+"|có máu|thấy máu) (?:ở |từ |quanh |chỗ )?"+gum+"(?= |$)","u");
export function oralBloodSign(text:string){
  return atSite.test(text) || fromSite.test(text);
}

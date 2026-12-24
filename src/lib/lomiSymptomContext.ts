// Vị trí được gọi tên trong câu mới quan trọng hơn triệu chứng mơ hồ
// như "rát", "buốt", "thấy máu" của lượt trước.
const differentSite = /(?:^| )(?:họng|cổ họng|răng|nướu|lợi|miệng bị loét|mắt|mũi|tai|lưỡi|dạ dày|bao tử|ngực|da tay|bàn tay|bàn chân|vết thương|kinh nguyệt|âm đạo|máu cam|ho|khạc|đờm|ói ra máu|nôn ra máu|trào ngược)(?= |$)/;
// Chỉ theo dõi vai xưng hô, không lưu tên hay suy đoán danh tính.
// "Mẹ tôi còn sốt" nối tiếp "mẹ mình", khác "còn tôi thì sốt".
const relative = /^(?:còn |nhưng |vậy |giờ |hiện tại |bây giờ |dạ |riêng |thế |với |hôm nay )*(mẹ|má|bố|ba|cha|con trai|con gái|con|bé|vợ|chồng|em gái|em trai|anh trai|chị gái|ông nội|ông ngoại|bà nội|bà ngoại|ông|bà|bạn thân|bạn|người yêu|cháu|anh|chị|em)(?: của)? (tôi|em|mình|anh|chị|tui|tớ|a|e|bị|đang|cũng|còn|thì)(?= |$)/;
const alias: Record<string,string> = { má: "mẹ", ba: "bố", cha: "bố" };
const symptoms = /(?:^| )(?:bị|đau|nhức|ngứa|rát|sốt|ho|khò khè|thở|tức|khó thở|tiểu|đi ngoài|chảy|nôn|ói|buồn nôn|khô|choáng|chóng mặt|tiêu chảy|mệt|tê|sưng|phát ban|nổi mẩn|có máu|nghẹt|lú lẫn|ngất|đờm|khát|ù tai|nhìn mờ)(?= |$)/;
export function patientRole(raw: string) {
  const text = raw.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  if (/^(?:mẹ|bố|ba|má|anh|chị|bạn|em|con) (?:tôi|mình|em|anh) (?:bảo|nói|hỏi|khuyên|kể|nghe) /.test(text)) return;
  const m = text.match(relative);
  if (m) {
    const [, who, owner] = m;
    const bare = /^(?:bị|đang|cũng|còn|thì)$/.test(owner);
    if (!(bare && /^(?:em|anh|chị|bạn|cháu)$/.test(who))) return alias[who] ?? who;
  }
  if (/^(?:còn |nhưng |giờ |riêng |dạ )*(?:tôi|tui|mình|tớ|em|anh|chị) (?:thì |lại |cũng |đang |bị |vừa |còn )*/.test(text)
    && symptoms.test(text) && !/hỏi (?:cho|giúp|về)|lo cho|đưa .* khám/.test(text)) return "self";
}

export function switchesPatient(raw: string, previous?: string) {
  const who = patientRole(raw);
  return (!!who && who !== (previous ?? "self")) || /chuyện khác|hỏi cái khác|không liên quan|đổi chủ đề/.test(raw);
}

export function newPatientTurn(raw: string, previous?: string) {
  const who = patientRole(raw);
  return !!who && who !== (previous ?? "self") && symptoms.test(raw.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu," "));
}
export function namesOtherSite(text: string) {
  return differentSite.test(text);
}

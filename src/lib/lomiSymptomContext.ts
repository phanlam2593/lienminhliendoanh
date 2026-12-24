// Vị trí được gọi tên trong câu mới quan trọng hơn triệu chứng mơ hồ
// như "rát", "buốt", "thấy máu" của lượt trước.
const differentSite = /(?:^| )(?:họng|cổ họng|răng|nướu|lợi|miệng bị loét|mắt|mũi|tai|lưỡi|dạ dày|bao tử|ngực|da tay|bàn tay|bàn chân|vết thương|kinh nguyệt|âm đạo|máu cam|ho|khạc|đờm|ói ra máu|nôn ra máu|trào ngược)(?= |$)/;
const person = /(?:^| )(?:mẹ|bố|ba|con|bé|vợ|chồng|em gái|anh trai|chị gái|ông|bà) (?:tôi|em|mình|anh|bị|đang|cũng)(?= |$)/;
export function switchesPatient(raw: string) {
  return person.test(raw) || /chuyện khác|hỏi cái khác|không liên quan|đổi chủ đề/.test(raw);
}
export function namesOtherSite(text: string) {
  return differentSite.test(text);
}

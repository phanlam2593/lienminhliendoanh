// Giảm dữ liệu nhận dạng trước khi một câu chat rời khỏi máy (câu Lomi bí, góp ý, tra câu đã học).
// Chỉ che thứ gần như chắc chắn là thông tin liên hệ / số giấy tờ: địa chỉ email và dãy từ 9 chữ số trở lên
// (số điện thoại, CCCD, tài khoản ngân hàng). Liều lượng, giá tiền, ngày giờ ngắn hơn nên không bị đụng tới.
// Đây KHÔNG phải ẩn danh hoá: tên riêng, địa chỉ, chuyện đời tư trong câu vẫn còn nguyên.
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const LONG_NUMBER = /\+?\d(?:[ .-]?\d){8,}/g;

export function redactContact(text: string): string {
  return text.replace(EMAIL, "[email]").replace(LONG_NUMBER, "[số]");
}

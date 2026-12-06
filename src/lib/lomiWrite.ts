// ─────────────────────────────────────────────────────────────────────────────
// 06/12/2026 (vòng 5) — NHỜ VIẾT cho chỗ làm ăn / lời nhắn thường ngày, chạy trên máy (không AI tạo chữ).
//
// Bộ GPT-5501–5578: "soạn lời xin lỗi khách vì giao trễ", "viết caption đăng hình homestay", "viết phản hồi đánh giá món hơi mặn",
// "báo khách mẫu hoa đã hết, đề xuất mẫu gần giống", "lời chúc khai trương", "lời cảm ơn mọi người đã tới họp mặt" — trước đây
// Lomi trả lời bằng câu hỏi app ("Lomi không tự đăng bài thay bạn") hay bài tư vấn chung. Giờ: nhận đúng LOẠI bài cần viết,
// đưa 2–3 mẫu có chỗ trống để người dùng sửa. Không bịa chi tiết người dùng chưa nói (giờ giao, giá, tên…) — để trong [ngoặc vuông].
// ─────────────────────────────────────────────────────────────────────────────
import { VN } from "@/lib/viMatch";
import { normalizeVi } from "@/lib/lomiFaq";

const ASK_WRITE = VN(/\b(viết|soạn|soạn thảo|nghĩ|đặt) (giúp|hộ|dùm|giùm|cho|giúp tôi|giúp mình|giúp em|tôi|mình|em)\b|\b(giúp|nhờ) (tôi |mình |em |tui )?(viết|soạn)\b|^ ?(viết|soạn) (một |1 |vài |mấy )?(tin nhắn|lời|caption|mô tả|đoạn|bài|phản hồi|câu)\b/);

type Kind = "apology" | "review" | "outofstock" | "caption" | "describe" | "opening" | "thanks" | "debt" | "leave" | "hiring" | "decline";

function kindOf(n: string): Kind | null {
  // 06/12 (vòng 11): nhắc khách / người quen trả nợ, xin nghỉ phép, đăng tuyển người, từ chối lời rủ
  if (VN(/\b(nhắc|đòi|hỏi)( \S+){0,3} (thanh toán|trả tiền|trả nợ|khoản nợ|công nợ|nợ quá hạn|tiền hàng)\b|\b(nợ quá hạn|công nợ)\b/).test(n)) return "debt";
  if (VN(/\b(xin nghỉ|xin phép nghỉ|xin off|đơn nghỉ phép|xin nghỉ phép)\b/).test(n)) return "leave";
  if (VN(/\b(tuyển|tìm người làm|cần người|bài tuyển)\b/).test(n)) return "hiring";
  if (VN(/\b(từ chối|không đi được|khéo léo né)\b/).test(n) && VN(/\b(rủ|mời|lời mời|đi nhậu|đi chơi|dự tiệc)\b/).test(n)) return "decline";
  if (VN(/\b(phản hồi|trả lời|đáp lại)( \S+){0,4} (đánh giá|góp ý|review|nhận xét|bình luận)\b|\b(đánh giá|góp ý|review|nhận xét)( \S+){0,8} (viết|soạn) (\S+ ){0,2}(phản hồi|trả lời)\b/).test(n)) return "review";
  if (VN(/\b(xin lỗi)\b/).test(n) && VN(/\b(khách|khách hàng|người đặt|đơn)\b/).test(n)) return "apology";
  if (VN(/\b(đã hết|hết hàng|hết mẫu|không còn|hết món)\b/).test(n) && VN(/\b(khách|đề xuất|gợi ý|đổi)\b/).test(n)) return "outofstock";
  if (VN(/\b(khai trương|mới mở (quán|tiệm|cửa hàng|shop))\b/).test(n) && VN(/\b(chúc|lời chúc)\b/).test(n)) return "opening";
  if (VN(/\b(cảm ơn|cám ơn)\b/).test(n) && VN(/\b(mọi người|cả nhà|anh chị|các bạn|đã đến|đã tới|đã dự|đã ghé)\b/).test(n)) return "thanks";
  if (VN(/\b(caption|chú thích|đăng hình|đăng ảnh|đăng bài)\b/).test(n)) return "caption";
  if (VN(/\b(mô tả|giới thiệu) (\S+ ){0,2}(món|sản phẩm|hàng|phòng|dịch vụ)\b|\bphần giới thiệu\b/).test(n)) return "describe";
  return null;
}

// Tên thứ được nói tới (món, sản phẩm, chỗ) — lấy chữ người dùng gõ (giữ dấu), ngắn gọn; không có thì để trống cho người dùng điền.
function thingOf(raw: string, kind: Kind): string {
  const t = raw.normalize("NFC");
  const pats: RegExp[] = kind === "describe"
    ? [/(?:mô tả|giới thiệu)\s+(?:món|sản phẩm|phòng|dịch vụ)?\s*([^,.;!?]{2,40}?)(?=\s+(?:có|để|nhấn mạnh|với|gồm|,|\.)|[,.;!?]|$)/iu]
    : kind === "caption"
      ? [/(?:đăng hình|đăng ảnh|hình|ảnh)\s+([^,.;!?]{2,50}?)(?=,|\.|;|!|\?|\s+giọng|\s+đừng|$)/iu]
      : [];
  for (const re of pats) {
    const m = t.match(re);
    if (m && m[1]) return m[1].trim().replace(/^(của|cho)\s+/iu, "");
  }
  return "";
}
// Lý do người dùng nêu ("vì đơn dâu giao trễ do mưa lớn") — giữ nguyên chữ để lời xin lỗi đúng chuyện.
function reasonOf(raw: string): string {
  const m = raw.normalize("NFC").match(/\b(?:vì|do)\s+([^,.;!?]{4,80}?)(?=,|\.|;|!|\?|\s+đồng thời|\s+và (?:nói|hứa)|$)/iu);
  return m ? m[1].trim() : "";
}

export function writeReply(raw: string): string | null {
  const n = ` ${normalizeVi(raw)} `;
  if (!ASK_WRITE.test(n)) return null;
  const kind = kindOf(n);
  if (!kind) return null;
  const why = reasonOf(raw);
  const thing = thingOf(raw, kind);
  const lead = "Lomi soạn thử vài mẫu nè ✍️ Chỗ trong [ngoặc vuông] bạn điền / sửa cho đúng nha:";
  const tail = "\n\nMuốn giọng thân hơn hay trang trọng hơn thì nói Lomi đổi nha.";
  switch (kind) {
    case "apology":
      return `${lead}\n\n📝 Mẫu 1: “Dạ [tên khách] ơi, cho [tên tiệm] xin lỗi${why ? ` vì ${why}` : " vì sự bất tiện vừa rồi"} ạ 🙏 Tiệm đã [kiểm tra lại / sắp xếp lại] để lần sau không để anh/chị phải chờ nữa. Cảm ơn anh/chị đã thông cảm và vẫn ủng hộ tiệm!”\n\n📝 Mẫu 2: “Tiệm thành thật xin lỗi anh/chị${why ? ` — ${why}` : ""}. Đây là lỗi của tiệm, tiệm xin [tặng kèm … / giảm … cho đơn sau] như một lời xin lỗi nhỏ. Mong anh/chị cho tiệm cơ hội phục vụ tốt hơn ạ.”\n\n💡 Lời xin lỗi tốt: nhận lỗi rõ, nói việc sẽ làm để không lặp lại, không đổ lỗi cho khách hay hoàn cảnh quá nhiều.${tail}`;
    case "review":
      return `${lead}\n\n📝 Mẫu 1: “Cảm ơn anh/chị đã ghé và góp ý thật lòng ạ 🙏 ${why ? `Tiệm ghi nhận chuyện ${why}` : "Tiệm ghi nhận góp ý của anh/chị"} và đã [điều chỉnh lại … / nhắc bếp …]. Lần tới anh/chị ghé, tiệm mong được phục vụ ngon hơn — nhắn tiệm trước để tiệm chuẩn bị chu đáo nha!”\n\n📝 Mẫu 2: “Dạ tiệm xin lỗi vì trải nghiệm chưa trọn vẹn của anh/chị. Góp ý này giúp tiệm sửa ngay [điều cần sửa]. Rất mong anh/chị quay lại để thấy tiệm đã tốt hơn ạ.”\n\n💡 Trả lời đánh giá: cảm ơn trước, nhận phần đúng, nói rõ đã sửa gì, mời quay lại — đừng tranh cãi công khai.${tail}`;
    case "outofstock":
      return `${lead}\n\n📝 Mẫu 1: “Dạ [tên khách] ơi, tiệm báo tiếc là [mẫu / món anh chị chọn] vừa hết rồi ạ 🙏 Tiệm có [mẫu gần giống] — [điểm giống / khác: màu, kích cỡ, giá]. Anh/chị xem hình tiệm gửi, nếu ưng thì tiệm làm liền; không thì tiệm hoàn lại tiền / đổi theo ý anh/chị nha.”\n\n📝 Mẫu 2: “Tiệm xin lỗi vì [mẫu] đã hết. Tiệm gợi ý [mẫu thay thế] — giá [giữ nguyên / chênh …]. Anh/chị đồng ý đổi thì nhắn tiệm một câu, tiệm giữ giờ giao như cũ ạ.”\n\n💡 Luôn hỏi ý khách trước khi đổi, gửi kèm hình mẫu thay thế.${tail}`;
    case "debt":
      return `${lead}\n\n📝 Mẫu 1: “Dạ [tên khách] ơi, [tên tiệm] xin phép nhắc khoản **[số tiền]** cho đơn [ngày / mã đơn] đã quá hạn từ [ngày hẹn]. Anh/chị thu xếp thanh toán giúp tiệm **trước ngày [hạn mới]** nha. Nếu đã chuyển rồi thì anh/chị gửi tiệm biên lai để tiệm đối chiếu ạ. Cảm ơn anh/chị nhiều 🙏”\n\n📝 Mẫu 2 (cứng hơn, lần nhắc sau): “Chào anh/chị, tiệm đã nhắc khoản **[số tiền]** từ ngày [ngày]. Mong anh/chị thanh toán trước **[hạn cuối]**; sau thời hạn này tiệm xin phép tạm ngưng giao hàng ghi nợ. Có khó khăn gì anh/chị báo để mình thống nhất cách trả dần ạ.”\n\n💡 Giữ lời lẽ lịch sự, nêu rõ số tiền – hạn – cách trả; lưu lại tin nhắn làm bằng chứng.${tail}`;
    case "leave":
      return `${lead}\n\n📝 “Dạ chào anh/chị [tên quản lý], em xin phép nghỉ **[ngày / buổi]** vì [lý do ngắn gọn]. Việc [đầu việc đang làm] em đã [bàn giao cho … / làm xong trước], có gì gấp anh/chị cứ gọi em qua [số điện thoại]. Em cảm ơn anh/chị ạ.”\n\n📝 Ngắn hơn: “Anh/chị ơi, em xin nghỉ [ngày] vì [lý do], em đã nhờ [tên] trực thay. Em cảm ơn ạ.”${tail}`;
    case "hiring":
      return `${lead}\n\n📢 **[TÊN QUÁN] TUYỂN [VỊ TRÍ]**\n• Thời gian: [ca / giờ làm, part-time hay full-time]\n• Công việc: [mô tả ngắn]\n• Yêu cầu: [kinh nghiệm / ưu tiên sinh viên, chăm chỉ, vui vẻ…]\n• Quyền lợi: [lương theo giờ / thoả thuận, bao ăn, thưởng…]\n• Địa chỉ: [địa chỉ ở Đà Lạt]\n• Liên hệ: [tên – số điện thoại / nhắn tin trang quán]\n\n💡 Có thể đăng ở Cộng đồng (phòng Việc làm) trên iLomi.${tail}`;
    case "decline":
      return `${lead}\n\n💬 “Cảm ơn mấy ông đã rủ nha, nay tui [bận việc nhà / phải dậy sớm / đang giữ sức khoẻ] nên xin kiếu. Hôm nào đi cà phê thì tui tham gia liền!”\n\n💬 “Tui dạo này hạn chế nhậu rồi, ngồi chơi uống nước ngọt thì được nha, đừng ép tui nghen 😄”\n\n💡 Từ chối ngắn, vui vẻ, đưa một lựa chọn khác (gặp cà phê, đi ăn) là ít mất lòng nhất; không cần giải thích dài.${tail}`;
    case "opening":
      return `${lead}\n\n🎉 “Chúc mừng [tên bạn] khai trương [tên quán]! Chúc quán đông khách, khách tới một lần là nhớ quay lại, và chủ quán lúc nào cũng vui như hôm nay nha!”\n\n🎉 “Mừng ngày đầu mở cửa! Chúc [tên quán] buôn may bán đắt, mỗi ly mỗi món đều được khen. Hôm nào mình ghé ủng hộ liền!”\n\n🎉 “Chúc mừng bạn đã biến dự định thành sự thật 🎊 Khai trương hồng phát, vạn sự hanh thông!”${tail}`;
    case "thanks":
      return `${lead}\n\n💛 “Cảm ơn cả nhà hôm qua đã tới đông đủ, có mặt mọi người là vui lắm rồi. Mong lần sau lại được ngồi với nhau lâu hơn nữa nha!”\n\n💛 “Cảm ơn mọi người đã bớt chút thời gian về [họp mặt / dự tiệc]. Đồ ăn chưa được chu đáo lắm mà ai cũng vui vẻ, thương cả nhà nhiều!”${tail}`;
    case "caption": {
      const th = thing || "[chỗ / món của bạn]";
      const Th = th.charAt(0).toUpperCase() + th.slice(1);
      return `${lead}\n\n📸 “${Th} — sáng nay nắng nhẹ, ngồi nghe gió là quên luôn giờ giấc. Ghé chơi với tụi mình nha 💚”\n\n📸 “Không cần đi xa mới thấy Đà Lạt đẹp — ${th}, một ly trà ấm, vậy là đủ một ngày dễ chịu.”\n\n📸 “${Th}: chỗ để chậm lại một chút. [Giờ mở cửa / cách đặt] để ở bình luận nha.”\n\n💡 Caption gần gũi: kể một khoảnh khắc thật, ít từ “nhất / số 1”, cuối bài nói rõ cách liên hệ.${tail}`;
    }
    case "describe": {
      const th = thing || "[tên món / sản phẩm]";
      const ingM = raw.normalize("NFC").match(/\bcó\s+([^.;!?]{3,70}?)(?=\s+để|\s+nhấn mạnh|\s+không|[.;!?]|$)/iu);
      const ing = ingM ? ingM[1].trim() : "[nguyên liệu chính]";
      return `${lead}\n\n🧾 “**${th}** — ${ing}, [cách làm / điểm đặc biệt]. Vị [mô tả vị: thơm, béo, chua ngọt…], hợp [ăn lúc nào / với ai]. [Giá / quy cách].”\n\n🧾 Ngắn cho thực đơn: “${th}: [2–3 nguyên liệu chính] · [điểm nổi bật] · [giá]”\n\n🧾 Thêm dòng bảo quản / lưu ý nếu cần: “Bảo quản [nơi / nhiệt độ], dùng trong [thời gian] sau khi mở.”\n\n💡 Chỉ ghi điều chắc chắn đúng (nguồn gốc, chứng nhận) — không tự nhận “hữu cơ”, “không chất bảo quản” nếu chưa có giấy tờ.${tail}`;
    }
  }
  return null;
}

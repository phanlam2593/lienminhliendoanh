// 06/12 (vòng 7): lời đáp cho KHOE tin vui, PHÂN VÂN "có nên…", PHÀN NÀN dịch vụ bên ngoài, CHĂM THÚ CƯNG.
//   Gọi sớm trong send() (sau writeReply) để các lớp FAQ / tìm chỗ / tư vấn chủ quán không bắt nhầm trước; và gọi lại ở cửa ra.
import { consumerComplaint, goodNews, lifeDecision } from "@/lib/viAnalyze";

const VR = (re: RegExp) => re;
function hash(raw: string): number { let h = 0; for (const ch of raw) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }

// ── Thú cưng: bệnh vặt / hành vi / mới nuôi ─────────────────────────────────
const PET = VR(/(^|\s)(chó|mèo|cún|con chó|con mèo|chú chó|chú mèo|bé cún|bé mèo|mèo con|chó con|thú cưng)(\s|$|,)/iu);
const PET_SICK = VR(/(^|\s)(bỏ ăn|không chịu ăn|nằm (một chỗ|li bì|im)|khập khiễng|đi cà nhắc|sưng|nôn|ói|tiêu chảy|đi ngoài ra máu|ho|hắt hơi|chảy (nước mắt|nước mũi|mủ)|gãi (liên tục|hoài|nhiều)|rụng lông|sốt|uống nước (rất )?ít|ít uống nước|gầy (đi|sút)|mệt|lừ đừ)(?=\s|$|[,.?!])/iu);
const PET_URGENT = VR(/(^|\s)(co giật|khó thở|thở (gấp|há miệng)|chảy máu nhiều|bụng (căng|chướng)|không (đi tiểu|tiểu) được|rặn (tiểu|mà không)|bất tỉnh|nằm im không (dậy|phản ứng)|bị xe (tông|cán)|ngã từ (tầng|cao))(?=\s|$|[,.?!])/iu);
const PET_BARK = VR(/(^|\s)(sủa|cắn phá|cào (ghế|sofa|cửa)|đi vệ sinh (bậy|lung tung)|tè bậy|ị bậy|hú|gầm gừ)(?=\s|$|[,.?!])/iu);
const PET_NEW = VR(/(^|\s)(mới (nhận )?nuôi|mới (đem|mang|rước) về|nhận nuôi|chuẩn bị (những |các )?(đồ|vật dụng)|cần mua (gì|những gì))(?=\s|$|[,.?!])/iu);
export function petCare(raw: string, early = false): string | null {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (!PET.test(t)) return null;
  if (VR(/(ăn thịt (chó|mèo)|thịt chó|lẩu (chó|mèo)|quán)/iu).test(t)) return null;
  const meo = VR(/mèo/iu).test(t) && !VR(/chó|cún/iu).test(t);
  const be = meo ? "mèo" : "chó";
  if (PET_URGENT.test(t)) return `🚨 Dấu hiệu này cần đưa bé đi **cấp cứu thú y ngay** hôm nay, đừng chờ qua đêm nha. Gọi trước cho phòng khám để họ chuẩn bị; trên đường đi giữ bé ấm, nằm yên, đừng cho ăn uống gì thêm.`;
  if (PET_SICK.test(t) && !early) return `Bé ${be} không khoẻ thì mình để ý mấy điều này nha 🐾\n• **Đưa đi thú y trong hôm nay / sớm nhất có thể** nếu: bỏ ăn **từ 24 giờ** trở lên${meo ? " (mèo nhịn ăn lâu dễ hại gan)" : ""}, uống rất ít hoặc không đi tiểu, nôn / tiêu chảy nhiều lần, nằm li bì, đau khi chạm, sưng to nhanh, hoặc bé còn nhỏ / đã già\n• **Trước khi đi khám**: để bé nghỉ chỗ yên tĩnh, ấm; hạn chế cho chạy nhảy (nhất là khi đi khập khiễng); để sẵn nước sạch\n• **Đừng tự cho uống thuốc của người** (paracetamol, ibuprofen… rất độc với ${be})\n• Ghi lại: bé bỏ ăn / đau từ lúc nào, ăn gì lạ, đi tiêu tiểu ra sao — bác sĩ thú y cần mấy thông tin này\n\nBé được mấy tuổi rồi bạn?`;
  if (PET_SICK.test(t)) return null;
  if (PET_BARK.test(t)) return `Mấy thói quen này dạy dần được nha 🐾\n• **Tìm lý do**: sủa vì sợ, vì canh nhà, vì chán hay vì muốn được chú ý — mỗi lý do cách xử lý khác\n• **Đừng la lớn hay đánh**: bé dễ hiểu là mình "sủa cùng" hoặc càng sợ hơn\n• **Tập từ từ**: cho bé nghe tiếng động (tiếng xe…) ở mức nhỏ / xa, lúc bé bình tĩnh thì khen và thưởng, tăng dần\n• **Thưởng lúc bé im lặng** thay vì chỉ để ý khi bé sủa; dạy một lệnh như "ngồi" / "lại đây" để chuyển hướng\n• Cho bé **vận động, đi dạo, đồ chơi gặm** đủ mỗi ngày — bé đỡ dư năng lượng thì đỡ quậy\n\nBé đột ngột thay đổi tính nết (dữ hơn, sủa hoài cả đêm) thì nên cho đi thú y kiểm tra xem có đau chỗ nào không nha.`;
  if (PET_NEW.test(t)) return meo
    ? `Chúc mừng bạn có thành viên mới 🐱 Đồ cơ bản cho mèo con nè:\n• **Khay cát + cát vệ sinh**, đặt chỗ yên tĩnh, xa chỗ ăn\n• **Bát ăn, bát nước** riêng; **thức ăn cho mèo con** (hỏi chỗ cũ bé đang ăn loại gì để đổi từ từ)\n• **Ổ nằm / hộp giấy lót khăn**, chỗ ấm để bé trốn mấy ngày đầu\n• **Trụ cào móng**, vài món đồ chơi\n• **Lồng / túi vận chuyển** để đi thú y\n\nTrong tuần đầu nên đưa bé đi **khám thú y** để kiểm tra, tẩy giun và hẹn lịch tiêm phòng nha. Bé được mấy tháng rồi bạn?`
    : `Chúc mừng bạn có thành viên mới 🐶 Đồ cơ bản nè:\n• **Bát ăn, bát nước**; **thức ăn hợp tuổi** (hỏi chỗ cũ bé đang ăn loại gì để đổi từ từ)\n• **Ổ nằm**, khăn lót; tấm lót vệ sinh nếu bé còn nhỏ\n• **Vòng cổ / dây dắt**, thẻ tên có số điện thoại\n• **Đồ chơi gặm** (giúp bé đỡ cắn phá)\n\nTrong tuần đầu nên đưa bé đi **khám thú y** để kiểm tra, tẩy giun và hẹn lịch tiêm phòng nha. Bé được mấy tháng rồi bạn?`;
  return null;
}

/** Câu chỉ nói về thú cưng (không có người bị gì) — để triệu chứng "co giật", "khó thở" của CHÓ / MÈO không đi vào thẻ cấp cứu người (gọi 115). */
export function petOnly(raw: string): boolean {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (!PET.test(t)) return false;
  const u = t.replace(/(chó|mèo|cún)( con)? (nhà|của) (tôi|mình|em|tui|anh|chị)/gu, " PET ");
  return !VR(/(^|\s)(tôi|mình|em|tui|con (tôi|mình|trai|gái)|bé nhà|mẹ|bố|ba|ông|bà|vợ|chồng|cháu)( \S+){0,2} (bị|đang bị|thấy|cũng)(\s|$)/iu).test(u)
    && !VR(/(cắn|cào)( \S+){0,3} (tôi|bé|con|người|cháu|em)/iu).test(u);
}

/** early = gọi sớm trong send() (trước FAQ / tìm chỗ): chỉ những loại chắc chắn (tin vui, phàn nàn dịch vụ, thú cưng hành vi / mới nuôi / nguy cấp).
 *  "có nên…" và thú cưng ốm thường để lớp tâm sự / thẻ có sẵn trả lời — chỉ thay khi lời đáp lạc mảng (early = false). */
export function lifeReply(raw: string, early = false): { content: string; routed: string } | null {
  const hh = hash(raw);
  const gn = goodNews(raw);
  if (gn) {
    const G = gn === "other"
      ? ["Chúc mừng cả nhà nha 🎉🥳 Chuyện vui như vậy đáng kể cho cả xóm nghe luôn! Bạn chắc là vui và tự hào lắm ha — cả nhà định ăn mừng sao nè?", "Ôi tuyệt quá 🎉 Lomi vui lây luôn! Những cột mốc như vậy nhớ chụp lại một tấm hình nha. Bạn thấy sao lúc chứng kiến?"]
      : ["Chúc mừng bạn nha 🎉🥳 Công sức bỏ ra cuối cùng cũng được đền đáp rồi! Bạn định tự thưởng cho mình cái gì nè?", "Quá đỉnh luôn 👏🎉 Lomi vui lây đó! Nhớ ghi lại cảm giác hôm nay — lúc nào nản thì đọc lại. Kể Lomi nghe chặng vừa rồi bạn đã cố gắng thế nào đi!"];
    return { content: G[hh % G.length], routed: "grp-goodnews" };
  }
  const ld = early ? null : lifeDecision(raw);
  if (ld) {
    const extra = ld.topic === "money" ? "\n• **Tiền**: chỉ dùng / góp / vay số tiền mà **lỡ mất cũng không ảnh hưởng chuyện ăn ở hằng ngày**; giữ quỹ dự phòng vài tháng chi tiêu. Góp vốn với người quen thì nên **ghi rõ trên giấy**: ai góp bao nhiêu, ai làm việc gì, chia lời và rút vốn thế nào. Vay / trả góp: tính tổng tiền phải trả (cả lãi) chứ không chỉ số tiền mỗi tháng."
          : ld.topic === "kid" ? "\n• **Con**: hỏi ý con trước (con muốn gì, sợ gì), thử một thời gian ngắn rồi xem lại; để ý con có vui, có mệt hơn không."
          : ld.topic === "job" ? "\n• **Công việc**: so cả những thứ không nằm trong lương — thời gian đi lại, sức khoẻ, cơ hội học hỏi, người cùng làm; nếu đổi, cố có việc mới / khoản dự phòng trước khi nghỉ chỗ cũ."
          : ld.topic === "move" ? "\n• **Chuyển chỗ ở / làm việc**: thử hình dung một ngày bình thường ở chỗ mới; hỏi trước việc làm, chi phí sống, người thân sẽ giúp được gì."
          : "";
    return { content: `Đây là quyết định đáng cân nhắc kỹ, Lomi cùng bạn gỡ cho rõ nha 🤔\n• Viết ra **được gì / mất gì** cho từng hướng — cả tiền, thời gian, sức khoẻ, các mối quan hệ\n• Hỏi mình: **chuyện tệ nhất** nếu chọn hướng đó là gì, mình có chịu được không?\n• Quyết định này có **làm lại / đổi lại được** không? Đổi lại được thì có thể thử trước một thời gian ngắn${extra}\n\nBạn đang nghiêng về hướng nào, và điều gì làm bạn còn lấn cấn nhất?`, routed: "grp-decide" };
  }
  const cc = consumerComplaint(raw);
  if (cc) return { content: cc === "deposit"
    ? "Đã chuyển tiền / cọc mà bên kia không giữ đúng thì làm từng bước cho chắc nha 💪\n• **Giữ lại bằng chứng**: biên lai chuyển khoản, tin nhắn xác nhận, hình chụp màn hình đặt chỗ\n• Nhắn bên kia **ngắn gọn, rõ yêu cầu**: “Tôi đã chuyển … ngày … theo xác nhận …; đề nghị hoàn lại tiền / sắp xếp lại trong hôm nay.”\n• Đặt qua ứng dụng / trang trung gian thì **khiếu nại ngay trên đó** — họ thường giữ tiền hoặc hỗ trợ hoàn\n• Họ không trả lời, chặn liên lạc → báo **ngân hàng** của bạn để tra soát và trình báo **công an phường**, mang theo bằng chứng\n\nBạn đã chuyển khoản trực tiếp hay qua ứng dụng đặt phòng / vé?"
    : "Gặp chuyện vậy bực là đúng rồi 😣 Làm vầy cho đỡ căng mà vẫn được việc:\n• **Chụp lại bằng chứng**: hoá đơn, hình món / hàng, giờ nhận, tin nhắn báo giá\n• Nói **đúng sự việc, giọng bình tĩnh**: “Em thấy hoá đơn ghi … mà cộng từng món chỉ … — anh/chị kiểm tra lại giúp em nha.”\n• Nêu rõ **mình muốn gì**: tính lại, đổi món / đổi hàng, hoàn tiền, hay chỉ góp ý\n• Không xong thì phản ánh lên **tổng đài / ứng dụng** của bên đó (bên giao hàng, hãng taxi…) kèm bằng chứng; có thể để lại đánh giá trung thực\n\nBạn muốn Lomi soạn giúp tin nhắn phản ánh luôn không?", routed: "grp-consumer" };
  const pc = petCare(raw, early);
  if (pc) return { content: pc, routed: "grp-pet" };
  return null;
}

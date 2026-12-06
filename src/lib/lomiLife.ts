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

// ── Cha mẹ hỏi cách giúp con / chi tiêu gia đình (06/12 vòng 8) ───────────────
//   "con ngồi im, hỏi chỉ bảo không có gì, xin nghỉ học", "học thêm kín tuần mà điểm không tăng", "con cứ trì hoãn bài tập",
//   "con lớp mười muốn đi làm thêm", "con xin đi cắm trại qua đêm" — trước đây ra bài tâm sự cho chính người nói / tìm chỗ cắm trại.
const KID = VR(/(^|\s)(con (tôi|mình|em|trai|gái)|cháu (nhà|tôi)|bé nhà|con nhà (tôi|mình)|đứa (lớn|nhỏ) nhà|(đưa|đón|cho|để|hỏi|ép) con)(\s|$|,)/iu);
const PARENT_ASK = VR(/(cần (\S+ ){0,3}(gì|những gì)|trước khi (đồng ý|cho)|nên (làm gì|làm sao|hỏi|nói|trao đổi|đặt|xử lý|bắt đầu)|làm sao (để|cho)|có cách nào|thế nào|ra sao|như thế nào|giúp con|cho con)/iu);
export function parentAdvice(raw: string): string | null {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (!KID.test(t) || !PARENT_ASK.test(t)) return null;
  if (VR(/(^|\s)(sốt|ho|nôn|ói|tiêu chảy|đau|bệnh|thuốc|phát ban|co giật|khó thở|ăn dặm|bú|cân nặng|dị ứng|tiêm|tự tử|tự làm đau|rạch tay)(?=\s|$|[,.?!])/iu).test(t)) return null;
  if (VR(/(ngồi im|không (muốn )?(kể|nói)|bảo không có gì|xin nghỉ học|không muốn đi học|sợ đi học|bị (bạn )?(bắt nạt|trêu|đánh)|thu mình)/iu).test(t))
    return "Con đột nhiên ít nói, xin nghỉ học thì mình để ý nhẹ nhàng là đúng rồi 💛\n• **Chọn lúc thoải mái** (đi dạo, nấu ăn chung, trước giờ ngủ) thay vì hỏi dồn ngay khi về\n• Hỏi **mở và cụ thể**: “Hôm nay ở lớp có chuyện gì làm con không vui không?”, “Giờ ra chơi con hay chơi với ai?”\n• Nói trước: **“Con kể gì mẹ/ba cũng không la đâu”** — rồi giữ lời, nghe hết đã\n• Để ý thêm: mất đồ, vết trầy, ngủ kém, sợ một bạn / một thầy cô nào đó\n• Nhắn **giáo viên chủ nhiệm** hỏi tình hình ở lớp gần đây\n\nNếu con kể bị bắt nạt, đe doạ hay ai đó làm con sợ, cùng nhà trường xử lý ngay; có thể gọi **111** (tổng đài bảo vệ trẻ em) để được tư vấn.";
  if (VR(/(trì hoãn|lười học|không tự giác|nhắc (hoài|mãi|nhiều)|ngồi vào bàn học)/iu).test(t))
    return "Trẻ trì hoãn thường vì **bài thấy quá to, khó bắt đầu**, chứ không hẳn là lười đâu 😊\n• **Chia nhỏ**: “làm 3 câu đầu thôi” dễ bắt đầu hơn “làm hết bài”\n• **Giờ cố định + góc học gọn**, cất điện thoại / TV trong lúc học\n• Thử **hẹn giờ 20–25 phút** học rồi nghỉ 5 phút\n• **Khen sự cố gắng** (“con ngồi vào bàn đúng giờ rồi đó”) hơn là chỉ khen điểm; tránh so với anh chị, bạn bè\n• Cho con **tự chọn** thứ tự môn — có quyền chọn thì dễ tự giác hơn\n\nCon đang học lớp mấy vậy bạn?";
  if (VR(/(học thêm|điểm( kiểm tra| số)?( vẫn)? (không|chẳng) (tăng|lên)|thi chuyển cấp|thi vào|ôn thi|học kém|học đuối)/iu).test(t))
    return "Học nhiều mà điểm không lên thì cả con lẫn ba mẹ đều nản, mình gỡ từng chỗ nha 📚\n• **Hỏi con trước**: môn nào / dạng bài nào con thấy khó, con mệt ở đâu — đôi khi chỉ hổng một phần kiến thức cũ\n• **Gặp giáo viên** xin nhận xét cụ thể: con sai vì không hiểu, vì ẩu, hay vì áp lực khi làm bài\n• **Bớt bớt lịch** nếu con thiếu ngủ, không còn giờ tự ôn — học thêm chỉ hiệu quả khi con có thời gian tự làm lại\n• Thử **làm đề có bấm giờ** ở nhà rồi cùng xem lỗi sai\n• Ghi nhận tiến bộ nhỏ để con giữ động lực\n\nCon đang học thêm mấy môn một tuần vậy bạn?";
  if (VR(/(làm thêm|đi làm|kiếm tiền)/iu).test(t))
    return "Con muốn tự kiếm tiền là điều đáng khen 👍 Mình có thể đồng ý kèm vài **giới hạn rõ ràng**:\n• **Số giờ tối đa** mỗi tuần, không làm đêm muộn; việc học và giấc ngủ là ưu tiên\n• Biết **chỗ làm, người quản lý, giờ giấc**; tránh việc nặng nhọc, độc hại hay phải đi xa, ở lại qua đêm\n• Lưu ý luật lao động có quy định riêng cho người **dưới 18 tuổi** (giờ làm, loại việc được làm)\n• Thoả thuận trước: **điểm số / sức khoẻ đi xuống** thì tạm dừng\n• Cùng con lập kế hoạch tiết kiệm cho món muốn mua\n\nBạn lo nhất điều gì — việc học hay chỗ làm?";
  if (VR(/(cắm trại|đi chơi qua đêm|ngủ lại|dã ngoại|đi tham quan)/iu).test(t))
    return "Trước khi đồng ý cho con đi qua đêm, mình hỏi rõ với giáo viên / ban tổ chức mấy điều này nha 🏕️\n• **Địa điểm, lịch trình**, giờ đi – giờ về, ngủ ở đâu (lều, nhà nghỉ), bạn cùng phòng\n• **Bao nhiêu người lớn đi kèm**, ai phụ trách nhóm của con, **số điện thoại liên lạc** suốt chuyến\n• Chỗ đó có sóng điện thoại không, có y tế / cơ sở y tế gần đó không\n• Báo trước nếu con có **dị ứng, bệnh hay thuốc phải uống**\n• Dặn con quy tắc an toàn: không tách nhóm, không xuống nước khi không có người lớn, gọi về giờ nào\n\nCon đi với lớp hay một nhóm bạn tự tổ chức vậy bạn?";
  return null;
}
const BUDGET = VR(/(chi tiêu|ngân sách|nhiều khoản (phải )?(chi|trả)|khoản (phải )?chi|tiền (học|điện|nhà|sửa xe|thuốc)( \S+){0,6} (đến hạn|cùng lúc|phát sinh)|quán xuyến (chi tiêu|tiền)|sắp xếp (thứ tự )?(thanh toán|trả tiền))/iu);
export function budgetAdvice(raw: string): string | null {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (!BUDGET.test(t) || !PARENT_ASK.test(t) && !VR(/(cách nào|ra sao|thế nào|nên)/iu).test(t)) return null;
  if (VR(/(^|\s)(quán(?! xuyến)|tiệm|cửa hàng|khách|doanh thu|vốn)(?=\s|$|[,.?!])/iu).test(t)) return null;
  return "Mấy khoản dồn một lúc thì sắp theo **mức quan trọng** cho đỡ rối nha 🧾\n• **Trả trước** các khoản thiết yếu / bị phạt hay cắt nếu trễ: tiền nhà, điện nước, tiền học đến hạn, thuốc men\n• Khoản nào **xin dời hoặc trả góp** được (sửa xe chưa gấp, mua sắm) thì hỏi lùi lại vài tuần\n• **Chia tiền theo hũ** ngay khi nhận lương: thiết yếu, con cái, sức khoẻ, dự phòng — ghi vào sổ / ghi chú điện thoại\n• Mỗi tháng ghi lại khoản **phát sinh** để tháng sau để dành trước một phần (tiền học, thuốc của người lớn tuổi)\n• Cố giữ một khoản **dự phòng nhỏ** cho chuyện bất ngờ\n\nTháng này khoản nào gấp nhất với bạn?";
}

// ── Chuyện với bạn bè / đồng nghiệp / hàng xóm (06/12 vòng 9) ─────────────────
//   "cho bà bạn mượn tiền ba tháng im re", "bạn mượn xe làm trầy mà không nói", "bạn cùng phòng tự ý lấy đồ", "đồng nghiệp đẩy việc / nhận công",
//   "hàng xóm đem chuyện nhà tui kể khắp xóm", "nhóm chat riêng thêm ai cũng trừ tui" — trước đây chỉ có lời ôm an ủi chung.
const PEER = VR(/(^|\s)(bạn|bà bạn|ông bạn|bạn thân|bạn cũ|bạn cùng phòng|bạn cùng trọ|bả|ổng|đồng nghiệp|con nhỏ cùng tổ|người cùng tổ|hàng xóm|anh họ|chị họ|ông anh họ|tổ làm việc|cả phòng|mọi người)(\s|$|,)/iu);
export function peerIssue(raw: string): string | null {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (!PEER.test(t)) return null;
  if (VR(/(người yêu|bạn trai|bạn gái|chồng|vợ|crush|chia tay|đánh|đe doạ|đe dọa|tự tử|muốn chết)/iu).test(t)) return null;
  if (VR(/(mượn|vay) (\S+ ){0,2}tiền|cho (\S+ ){0,3}mượn (\S+ ){0,2}tiền|nợ (tui|tôi|mình)/iu).test(t) && VR(/(không trả|chưa trả|im re|im luôn|khất|lơ|né|hứa)/iu).test(t))
    return "Đòi tiền người quen khó mở lời thật, nhưng nhắc **rõ ràng, nhẹ nhàng** không làm mất tình nghĩa đâu 💛\n• Nhắn riêng, nói **sự việc + mốc cụ thể**: “Bà ơi, khoản 2 triệu hồi tháng 9 bà hẹn cuối tháng trả, giờ tui đang cần, tuần này bà xoay giúp tui được không?”\n• Hỏi khó khăn của họ và **đề nghị trả dần** nếu cần: “Không tiện một lần thì mỗi tuần một ít cũng được”\n• Ghi lại thoả thuận mới (tin nhắn là đủ)\n• Sau này cho mượn chỉ số tiền **mất cũng không quá ảnh hưởng** tới mình\n\nBạn muốn Lomi viết giúp tin nhắn nhắc khéo không?";
  if (VR(/mượn (\S+ ){0,2}(xe|đồ|máy|điện thoại|sách)/iu).test(t) && VR(/(hư|hỏng|trầy|bể|vỡ|mất|trả trễ|không trả)/iu).test(t))
    return "Hỏi thẳng được mà, miễn là nói về **sự việc**, không trách con người 🙂\n• “Hôm trước xe mình bị trầy chỗ yên sau, lúc cho bạn mượn chưa có — bạn có biết chuyện gì không?”\n• Nói điều mình mong: cùng chia tiền sửa, hoặc lần sau báo mình ngay khi có chuyện\n• Giữ giọng bình tĩnh, nói riêng, đừng nhắc chuyện cũ khác vào\n• Sau này đặt lệ: cho mượn thì **trả đúng hẹn, có gì báo liền**\n\nBạn lo nhất là mất lòng hay mất tiền sửa?";
  if (VR(/(tự ý|không hỏi|không xin phép)( \S+){0,3} (lấy|dùng|xài|mặc)|lấy đồ (của )?(tui|tôi|mình)/iu).test(t))
    return "Đặt giới hạn sớm thì chuyện nhỏ mới không thành lớn 👍\n• Nói lúc cả hai bình thường: “Mình muốn đồ cá nhân thì hỏi nhau trước khi dùng nha, mình cũng sẽ vậy”\n• Nêu **cụ thể** món nào được dùng chung, món nào không\n• Có thể dán ghi chú / để đồ riêng một ngăn\n• Lặp lại vẫn vậy thì nói rõ hơn, hoặc nhờ chủ trọ / người lớn hơn nói giúp\n\nĐồ bạn ấy hay lấy là đồ gì vậy?";
  if (VR(/(đẩy việc|đổ việc|việc khó cho|nhận công|nhận phần việc dễ|đổ lỗi)/iu).test(t))
    return "Chuyện chia việc thì nên nói bằng **dữ kiện**, đỡ bị coi là “không hoà đồng” 💼\n• Ghi lại việc nào ai làm, ngày nào (tin nhắn, email giao việc)\n• Nói riêng với người đó trước: “Mấy việc A, B tuần này mình làm, lần tới mình chia đều nha”\n• Không đổi thì đề nghị với sếp **phân việc rõ bằng văn bản / nhóm chat** — trình bày như cách làm cho trôi việc, không phải mách\n• Lúc báo cáo kết quả, nói rõ phần mình đã làm\n\nSếp của bạn có hay giao việc trực tiếp từng người không?";
  if (VR(/(kể chuyện (riêng|nhà)|đem chuyện (\S+ ){0,2}(đi )?kể|nói xấu|đồn)/iu).test(t))
    return "Bị đem chuyện riêng đi kể thì mất lòng tin là phải rồi 😔\n• Nói thẳng một lần, bình tĩnh: “Chuyện nhà tui, tui mong chỉ hai người biết thôi. Nghe người khác nhắc lại tui buồn lắm”\n• Từ giờ **chia sẻ ít lại** chuyện riêng với người đó — vẫn chào hỏi, giữ quan hệ ở mức xã giao cũng được\n• Ai hỏi lại thì trả lời ngắn: “Chuyện nhà tui, tui tự lo được, cảm ơn nha”\n\nBạn muốn giữ tình bạn này hay chỉ cần họ thôi kể?";
  if (VR(/(mở nhạc (lớn|to)|hát karaoke|karaoke|ồn ào|làm ồn|tiếng ồn|để rác|xả rác|đậu xe (trước|chắn))/iu).test(t) && !VR(/(giận|nhìn mặt|làm hoà|làm hòa|nghỉ chơi|thân (mấy|lâu|nhiều))/iu).test(t))
    return "Chuyện hàng xóm (ồn ào, rác, đậu xe…) nên đi từng bước, vừa giữ hoà khí vừa có cơ sở 🏘️\n• **Ghi lại sự việc**: ngày giờ, kéo dài bao lâu, quay video / ghi âm ngắn (ồn sau giờ nghỉ đêm), chụp hình rác / xe chắn\n• Nhắc lần nữa **bằng lời nhẹ hoặc tin nhắn**, nói rõ ảnh hưởng: “Nhà em có người già / con nhỏ, sau 10 giờ mong anh chị vặn nhỏ giúp”\n• Không đổi → phản ánh với **tổ trưởng tổ dân phố / ban quản lý khu trọ, chung cư**, mang theo ghi chép\n• Vẫn tái diễn, nhất là ồn ào ban đêm → báo **công an phường** để được xử lý theo quy định\n• Tránh lời qua tiếng lại lúc đang bực\n\nBạn đã có ghi lại ngày giờ mấy lần trước chưa?";
  if (VR(/(không ai rủ|chẳng ai rủ|cô lập|trừ (tui|tôi|mình)|bỏ (tui|tôi|mình) ra|không ai nói chuyện)/iu).test(t))
    return "Cảm giác bị bỏ ra ngoài khó chịu lắm 🫂 Thử vài bước nhỏ nha:\n• **Chủ động một lần**: rủ một hai người đi ăn trưa / uống nước, hỏi chuyện công việc đơn giản\n• Hỏi thẳng nhẹ nhàng nếu thân hơn: “Nhóm mình có chat chung không, cho mình vô với để tiện theo việc”\n• Nếu vừa có hiểu lầm (vd góp ý sổ sách), nói rõ ý mình là vì công việc, không phải mách ai\n• Tìm một người hợp tính trước — từ một người sẽ quen dần cả nhóm\n\nChuyện này mới xảy ra gần đây hay từ lúc bạn mới vào?";
  return null;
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
  { const pa = parentAdvice(raw) ?? budgetAdvice(raw); if (pa) return { content: pa, routed: "grp-parent" }; }
  const pc = petCare(raw, early);
  if (pc) return { content: pc, routed: "grp-pet" };
  return null;
}

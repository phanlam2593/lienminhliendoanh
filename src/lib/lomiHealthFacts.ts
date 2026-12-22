// ─────────────────────────────────────────────────────────────────────────────
// HỎI – ĐÁP KIẾN THỨC SỨC KHOẺ THƯỜNG GẶP (30/09 r6, theo ý Kir) — chạy trên máy, không gọi AI.
// Dành cho câu hỏi kiểu "uống cà phê nhiều có sao không", "ăn gì để đẹp da", "ngủ bao nhiêu là đủ".
// (Kể triệu chứng thì do lib/lomiSymptoms lo.) Kiến thức phổ thông, không kê thuốc / liều lượng,
// không đưa chế độ ăn kiêng cụ thể; luôn nhắc hỏi bác sĩ khi có bệnh nền, đang mang thai, cho trẻ nhỏ.
// ─────────────────────────────────────────────────────────────────────────────

import { normalizeVi } from "@/lib/lomiFaq";
import { HEALTH, normStrict } from "@/lib/lomiAccent";
import { VR, VN, dropNegated } from "@/lib/viMatch";

// cue = chủ đề chỉ là TÊN đồ uống ("cà phê", "trà sữa") → phải có thêm ý hỏi về sức khoẻ mới trả lời kiến thức,
// để "cf?", "đi cà phê không", "trà sữa ở đâu ngon" không bị đáp thành bài sức khoẻ (01/10 r3, test thật trên app).
// src (15/10, audit sức khoẻ): nguồn đã đối chiếu cho đúng các ý trong câu trả lời; không có = kiến thức phổ thông CHƯA gắn nguồn
//   (câu đáp ghi rõ điều đó). Các con số (lượng caffeine, giờ ngủ, lượng nước, phút vận động…) chỉ giữ khi khớp nguồn.
type Fact = { id: string; re: RegExp; a: string; cue?: boolean; src?: string; checked?: string; first?: boolean; symptomReport?: boolean; early?: boolean; minAge?: number; topic?: string };
const HEALTH_CUE =
  VN(/\b(có sao|có hại|có tốt|tốt không|hại không|tác hại|lợi ích|ảnh hưởng|sức khoẻ|uống nhiều|nhiều quá|quá nhiều|mỗi ngày|bao nhiêu|mấy ly|mấy cốc|lúc nào|buổi tối|buổi sáng|khi đói|bụng đói|dạ dày|mất ngủ|khó ngủ|tim đập|huyết áp|mang thai|có bầu|cho con bú|trẻ em|béo|mập|tăng cân|giảm cân|đường|nghiện|cai|bỏ được|nóng trong|lợi tiểu|nên uống|có nên uống|uống được không)\b/);

const FACTS: Fact[] = [
  {
    // 05/12 (bộ GPT-3601–3900 đợt 2): "thịt heo mua về rửa bằng nước muối hay giấm" — USDA FSIS "Washing Food: Does it Promote Food Safety?"
    id: "wash-meat",
    early: true,
    re: VN(/\b((rửa|ngâm|chà|khử) (\S+ ){0,3}(thịt|gà|vịt|bò|heo|lợn)( \S+){0,6} (nước muối|muối|giấm|dấm|chanh|xà phòng|nước rửa)|(thịt|gà|vịt|bò|heo|lợn)( \S+){0,5} (rửa|ngâm) (\S+ ){0,2}(nước muối|muối|giấm|dấm|chanh|xà phòng|nước)( \S+){0,4} (sạch|được không|có cần|có nên|hay|không)|có (cần|nên) rửa thịt|rửa thịt (sống )?(trước|có))\b/),
    a: "🥩 **Rửa thịt sống** (heo, bò, gà…):\n• Cơ quan an toàn thực phẩm Mỹ **không khuyên rửa thịt sống** — rửa không làm sạch vi khuẩn mà còn làm **nước văng bắn vi khuẩn** ra bồn, thớt, đồ xung quanh. Vi khuẩn chết khi **nấu chín kỹ**.\n• **Ngâm nước muối** chỉ là sở thích riêng, **không giúp an toàn hơn**; giấm, chanh cũng vậy. Nếu vẫn muốn ngâm thì để trong tủ lạnh và giữ không để nước dính ra chỗ khác.\n• **Không dùng xà phòng / nước rửa chén** cho thịt.\n• Rửa tay, thớt, dao bằng nước nóng + xà phòng sau khi đụng thịt sống; thớt thịt sống để riêng với đồ ăn chín, rau sống.",
    src: "USDA FSIS (Mỹ) — Washing Food: Does it Promote Food Safety?",
    checked: "05/12/2026",
  },
  {
    // 05/12: "sữa tươi mở nắp để ngoài bàn từ sáng tới chiều còn uống được không" — USDA FSIS "Danger Zone" (2 giờ; trên 32°C là 1 giờ)
    id: "left-out",
    early: true,
    re: VN(/\b(sữa|sữa tươi|sữa chua|thịt|cá|trứng|đồ ăn|thức ăn|món|salad|trái cây cắt|đồ nấu)( \S+){0,6} (để ngoài|để trên bàn|ngoài bàn|để nhiệt độ phòng|quên cất|quên bỏ tủ|rã đông ngoài)( \S+){0,6} (uống được|ăn được|còn uống|còn ăn|có sao|được không|được ko|có hư|bị hư)\b/),
    a: "⏰ **Đồ dễ hư để ngoài tủ lạnh** (sữa, thịt, cá, trứng, đồ nấu chín, trái cây đã cắt):\n• Chỉ nên để ở nhiệt độ phòng **tối đa 2 giờ** — trời nóng **trên khoảng 32°C thì chỉ 1 giờ**. Quá thời gian đó thì **nên bỏ**.\n• Từ khoảng 4°C đến 60°C vi khuẩn sinh sôi rất nhanh (có thể gấp đôi sau 20 phút), mà **ngửi hay nếm không biết được** đồ đã nhiễm khuẩn chưa.\n• Lần sau: dùng xong cất tủ lạnh ngay, đồ mang đi thì để thùng đá.",
    src: "USDA FSIS (Mỹ) — Danger Zone (40°F–140°F) / quy tắc 2 giờ",
    checked: "05/12/2026",
  },
  {
    // 04/10: hỏi thuốc / tác dụng phụ / liều → không kê thuốc, không đưa liều cho cá nhân.
    id: "meds",
    re: VN(/\b(tác dụng phụ|uống thuốc gì|thuốc gì|dùng thuốc gì|liều dùng|liều lượng|uống mấy viên|uống bao nhiêu viên|thuốc nào tốt|thuốc nào hiệu quả|uống thuốc .* được không|uống chung (với|thuốc))\b/),
    a: "💊 **Về thuốc:** Lomi chưa có thông tin riêng về thuốc này, và không kê thuốc hay đưa liều cho từng người được, vì thuốc nào hợp và liều bao nhiêu phụ thuộc tuổi, cân nặng, bệnh nền và thuốc khác đang dùng.\n• Hỏi trực tiếp **dược sĩ** ở nhà thuốc hoặc bác sĩ — mang theo tên các thuốc đang uống.\n• Đọc kỹ tờ hướng dẫn đi kèm (liều tối đa, chống chỉ định, tác dụng phụ thường gặp).\n• Ngưng thuốc và đi khám nếu sau khi uống bị nổi mẩn, ngứa nhiều; **gọi 115 ngay** nếu khó thở, sưng môi/lưỡi/họng, choáng váng.\nBạn đang hỏi cho mình hay cho người nhà, và đang dùng để trị triệu chứng gì?",
  },
  {
    id: "coffee",
    cue: true,
    re: VN(/\b(cà phê|cafe|cf|caffeine|cafein)\b/),
    a: "☕ **Cà phê:** theo FDA (Mỹ), người lớn khoẻ mạnh dùng tới khoảng **400 mg caffeine/ngày** — cỡ 2–3 cốc cà phê lớn (khoảng 350 ml/cốc) — thường không gây tác hại.\n• Dùng **quá nhiều** dễ bị: tim đập nhanh, hồi hộp, tăng huyết áp, mất ngủ, lo âu, bồn chồn, khó chịu dạ dày, buồn nôn, đau đầu.\n• Đang mang thai, định có thai, cho con bú, có bệnh hoặc đang dùng thuốc thì hỏi bác sĩ xem có cần bớt caffeine không.\n• Trẻ em và tuổi teen không nên dùng nước tăng lực.\n• Để ý lượng đường, sữa đặc trong ly cà phê nữa nha 😄",
    src: "FDA (Hoa Kỳ) — Spilling the Beans: How Much Caffeine is Too Much?, cập nhật 28/08/2024",
  },
  {
    id: "tea",
    cue: true,
    re: VN(/\b(trà sữa|uống trà|trà xanh|trà đặc)\b/),
    a: "🍵 **Trà / trà sữa:** trà xanh, trà thảo mộc uống vừa phải khá tốt. Trà sữa thì thường **nhiều đường và chất béo**, trân châu nhiều tinh bột — nên xem là món thỉnh thoảng thôi.\n• Chọn ít đường (30–50%), ít topping.\n• Trà đặc cũng có caffeine, tránh uống buổi tối nếu khó ngủ.",
  },
  {
    // 08/10: "pizza ăn nhiều có hại không?" là hỏi SỨC KHOẺ (không phải nhờ chọn món). Kiến thức phổ thông, không số liệu riêng.
    id: "fastfood",
    // Phải có ý hỏi sức khoẻ đi kèm tên món — "pizza bao nhiêu tiền", "tìm quán gà rán" không phải câu hỏi sức khoẻ.
    re: VN(/\b(pizza|gà rán|burger|hamburger|khoai tây chiên|đồ ăn nhanh|fast food|fastfood|xúc xích|đồ chiên rán|đồ chiên)\b(?=.*\b(có hại|có sao|có tốt|tốt không|hại không|tác hại|ảnh hưởng|sức khoẻ|ăn nhiều|nhiều quá|quá nhiều|thường xuyên|mỗi ngày|hàng ngày|hằng ngày|béo|mập|tăng cân|calo|mỡ máu)\b)|\b(có hại|có sao|có tốt|tác hại|ảnh hưởng|sức khoẻ|ăn nhiều|thường xuyên|mỗi ngày|hàng ngày|hằng ngày|béo|mập|tăng cân|calo)\b(?=.*\b(pizza|gà rán|burger|hamburger|khoai tây chiên|đồ ăn nhanh|fast food|fastfood|xúc xích|đồ chiên rán|đồ chiên)\b)/),
    a: "🍕 **Đồ ăn nhanh (pizza, gà rán, burger, khoai tây chiên…):** thỉnh thoảng ăn thì không sao. Ăn **nhiều và thường xuyên** thì dễ dư năng lượng, nhiều chất béo, muối và tinh bột — lâu dài dễ tăng cân, ảnh hưởng mỡ máu, huyết áp, và hay bị đầy bụng, khó tiêu.\n• Ăn kèm rau, chọn phần vừa phải, bớt nước ngọt đi kèm.\n• Xen kẽ với bữa cơm nhà có rau, cá, đạm nạc.",
  },
  {
    id: "water",
    re: VN(/\b(uống bao nhiêu nước|uống nước bao nhiêu|uống mấy (ly|cốc|lít|chai) nước|bao nhiêu (ly|cốc|lít|chai) nước|uống đủ nước|uống ít nước|uống nhiều nước|nước lọc|thiếu nước|uống nước theo (cảm giác )?khát|khát (mới|thì) uống|uống đủ (một )?con số)\b/),
    a: "💧 **Uống nước:** NHS khuyên uống khoảng **6–8 cốc / ly mỗi ngày**, đủ để **nước tiểu có màu vàng nhạt, trong**. Nước lọc, sữa ít béo, đồ uống ít / không đường, cả trà và cà phê đều được tính.\n• Nước ép trái cây, sinh tố cũng tính nhưng có đường tự do — gộp lại chỉ nên khoảng 150 ml/ngày.\n• Người bệnh thận, tim nên hỏi bác sĩ lượng nước phù hợp.",
    src: "NHS (Anh) — The Eatwell Guide, rà soát 29/11/2022",
  },
  {
    // 21/10 (QA Q44): "ngủ đủ 8 tiếng mà sáng dậy vẫn mệt" — trước đây nhận bài "ngủ bao nhiêu tiếng là đủ" (không trả lời câu hỏi).
    id: "sleeptired",
    symptomReport: true, // Mô tả triệu chứng cũng đủ rõ dù không có dấu hỏi.
    first: true,
    re: VN(/\b(ngủ (đủ|nhiều|đủ giấc|đủ \d+ tiếng|\d+ tiếng|8 tiếng|tám tiếng)( \S+){0,5} (mà|nhưng|vẫn|còn) (\S+ )?(mệt|buồn ngủ|uể oải|đuối|không tỉnh|lừ đừ)|dậy (vẫn|còn|mà vẫn) (mệt|uể oải|buồn ngủ|lừ đừ)|lúc nào cũng (mệt|buồn ngủ) dù ngủ đủ)\b/),
    a:
      "😴 **Ngủ đủ giờ mà dậy vẫn mệt** — ngủ đủ GIỜ chưa chắc là ngủ đủ SÂU. Hay gặp:\n" +
      "• Giấc ngủ bị chia cắt: hay thức giấc, giờ ngủ thất thường, xem điện thoại sát giờ ngủ\n" +
      "• Lối sống: rượu bia, cà phê trong vài giờ trước khi ngủ, ăn uống thiếu chất, ít vận động\n" +
      "• Căng thẳng, lo âu, trầm cảm cũng làm ngủ không sâu\n" +
      "• Đôi khi là bệnh: **ngưng thở khi ngủ** (ngáy to, thở hắt / sặc khi ngủ), **thiếu máu do thiếu sắt** (hồi hộp, khó thở, da xanh), tiểu đường, bệnh tuyến giáp\n\n" +
      "👉 Thử 2 tuần: ngủ – dậy cùng giờ (kể cả cuối tuần), cất điện thoại trước khi ngủ, tránh cà phê / rượu buổi tối.\n" +
      "🩺 Nên đi khám nếu mệt vài tuần không rõ lý do, mệt ảnh hưởng sinh hoạt, hoặc kèm sụt cân, thay đổi tâm trạng, hay được nói là ngáy to / thở hắt khi ngủ.",
    src: "NHS 111 Wales — Tiredness and fatigue",
    checked: "21/10/2026",
  },
  {
    // 21/10 (QA Q50): làm máy tính cả ngày → bảo vệ mắt.
    id: "screeneyes",
    first: true,
    re: VN(/\b(bảo vệ mắt|mỏi mắt|khô mắt|nhức mắt|đau mắt)( \S+){0,6} (máy tính|màn hình|điện thoại|laptop)|(máy tính|màn hình|điện thoại|laptop)( \S+){0,10} (bảo vệ mắt|mỏi mắt|khô mắt|nhức mắt|hại mắt|đau mắt|mắt (\S+ ){0,2}(khô|mỏi|nhức|cay))\b/),
    a:
      "👀 **Nhìn màn hình cả ngày** — Hội Nhãn khoa Hoa Kỳ (AAO) khuyên:\n" +
      "• Quy tắc **20-20-20**: cứ 20 phút, nhìn một vật cách khoảng 6 m (20 feet) trong ít nhất 20 giây\n" +
      "• Đặt màn hình cách mắt khoảng **một sải tay**, hơi thấp hơn tầm mắt để nhìn hơi xuống\n" +
      "• Chỉnh độ sáng, độ tương phản vừa mắt; giảm chói (có thể dán màn chống chói), đèn xung quanh dịu bớt\n" +
      "• Nhìn màn hình làm mình chớp mắt ít đi — mắt khô thì dùng nước mắt nhân tạo\n" +
      "• Đeo kính lens thì lúc làm máy tính lâu nên đổi sang kính gọng\n\n" +
      "🩺 Mờ mắt, đau mắt, đỏ mắt kéo dài hay thị lực giảm thì nên đi khám Mắt.",
    src: "American Academy of Ophthalmology (qua HealthDay, 22/12/2023 — cập nhật 18/01/2024)",
    checked: "21/10/2026",
  },
  {
    // 31/10 (danh sách ChatGPT lần 6): "một ngày nên nghỉ mắt mấy lần khi dùng máy tính"
    id: "screenbreak",
    first: true,
    re: VN(/\b(nghỉ mắt|cho mắt nghỉ|nghỉ ngơi mắt)\b/),
    a:
      "👀 Khi dùng máy tính, Hội Nhãn khoa Hoa Kỳ (AAO) khuyên quy tắc **20-20-20**: **cứ 20 phút** thì nhìn một vật cách khoảng 6 m trong **ít nhất 20 giây** — tức là nghỉ mắt ngắn nhiều lần trong ngày, không phải một hai lần dài.\n" +
      "• Nhớ chớp mắt; mắt khô thì dùng nước mắt nhân tạo\n" +
      "• Màn hình cách mắt khoảng một sải tay, hơi thấp hơn tầm mắt",
    src: "American Academy of Ophthalmology (qua HealthDay, 22/12/2023 — cập nhật 18/01/2024)",
    checked: "31/10/2026",
  },

  {
    // 21/10 (QA V2 Q17): tim đập nhanh sau khi uống nhiều cà phê — trước đây nhận bài "400 mg caffeine/ngày" chung chung.
    id: "caffeinepalp",
    first: true,
    re: VN(/\b(tim đập nhanh|tim đập mạnh|hồi hộp|đánh trống ngực|run tay|bồn chồn)\b.*\b(cà phê|cafe|cf|caffeine|cafein|nước tăng lực|trà đặc)\b|\b(cà phê|cafe|cf|caffeine|cafein|nước tăng lực|trà đặc)\b.*\b(tim đập nhanh|tim đập mạnh|hồi hộp|đánh trống ngực)\b/),
    a:
      "☕ **Tim đập nhanh sau khi uống nhiều cà phê** thường do caffeine, và hay dịu dần trong vài giờ khi caffeine được đào thải.\n" +
      "• Ngưng uống thêm cà phê, trà, nước tăng lực hôm nay; uống nước lọc, ngồi nghỉ, thở chậm\n" +
      "• Gọi **115** / đi cấp cứu ngay nếu có: **đau hoặc tức ngực, khó thở, ngất hoặc gần ngất, tim đập rất nhanh hay loạn nhịp kéo dài**, hoặc bạn có bệnh tim\n" +
      "• Hay bị hồi hộp kể cả khi không uống cà phê → nên đi khám Tim mạch\n\n" +
      "Bạn đang có thấy tức ngực hay khó thở không?",
  },
  {
    // 21/10 (QA V2 Q86): đau bụng / buồn nôn mỗi lần sắp đi làm vì lo — có thể do lo âu, nhưng không bỏ qua nguyên nhân thể chất.
    id: "anxietygut",
    first: true,
    early: true,
    re: VN(/\b(đau bụng|buồn nôn|tiêu chảy|đau dạ dày|muốn ói|quặn bụng)\b.*\b(vì lo|lo lắng|căng thẳng|hồi hộp|áp lực)\b|\b(lo lắng|căng thẳng|hồi hộp|áp lực)\b.*\b(đau bụng|buồn nôn|đau dạ dày|muốn ói|quặn bụng)\b/),
    a:
      "Đau bụng, buồn nôn mỗi lần sắp đi làm **có thể** do lo âu — ruột và não “nói chuyện” với nhau rất nhiều, căng thẳng làm bụng phản ứng thật chứ không phải tưởng tượng. Nhưng đừng mặc định chỉ là tâm lý nha.\n" +
      "• Đi khám (Nội tổng quát / Tiêu hoá) nếu: đau cả ngày nghỉ, đau về đêm, sụt cân, nôn ra máu, đi ngoài ra máu hoặc phân đen, sốt — để loại trừ nguyên nhân thể chất\n" +
      "• Đau dữ dội đột ngột, bụng cứng, nôn liên tục → đi cấp cứu\n\n" +
      "Nếu chủ yếu xảy ra vào lúc sắp đi làm:\n• Thử để ý điều gì ở chỗ làm làm bạn lo nhất (một người, một việc, áp lực chung)\n• Buổi sáng ăn nhẹ, đủ nước, thở chậm vài phút trước khi đi\n• Kéo dài vài tuần, ảnh hưởng công việc → nói chuyện với bác sĩ hoặc chuyên gia tâm lý\n\n" +
      "Chuyện ở chỗ làm có điều gì đang làm bạn căng thẳng không?",
  },
  {
    // 21/10 (QA V2 Q94): thiền mà càng ngồi càng lo.
    id: "meditateanx",
    first: true,
    re: VN(/\b(thiền|ngồi thiền|chánh niệm)\b.*\b(càng (thấy )?(lo|bồn chồn|khó chịu|hoảng|bứt rứt)|lại (thấy )?(lo|hoảng|khó chịu))\b/),
    a:
      "Không phải bạn làm sai đâu — **không phải ai cũng hợp với kiểu ngồi yên**, nhất là khi đang nhiều lo âu: lúc yên lặng, những suy nghĩ khó chịu dễ trồi lên rõ hơn.\n" +
      "• Thấy khó chịu nhiều thì cứ dừng lại, không cần ráng\n" +
      "• Thử kiểu có chuyển động hoặc có điểm tựa bên ngoài: đi bộ chậm chú ý bước chân, yoga nhẹ, thiền có hướng dẫn bằng giọng nói, mở mắt nhìn một vật\n" +
      "• Bắt đầu thật ngắn (2–3 phút) thay vì ngồi lâu\n" +
      "• Nếu lo âu nhiều tới mức ảnh hưởng sinh hoạt, hoặc thiền làm bạn hoảng sợ, nói chuyện với chuyên gia tâm lý để có cách phù hợp hơn",
  },
  {
    // 21/10 (QA V2 Q50): "nước chanh thải độc, chữa bệnh gan" — tuyên bố sai trên mạng.
    id: "detox",
    first: true,
    re: VN(/\b(nước chanh|chanh|detox|giải độc|thải độc|thanh lọc)\b.*\b(thải (hết )?độc|giải độc|chữa (bệnh )?gan|mát gan|thanh lọc gan|chữa bệnh)\b/),
    a:
      "🍋 **Không đúng đâu** — nước chanh không \"thải hết độc tố\" và không chữa được bệnh gan.\n" +
      "• Gan và thận vốn là cơ quan tự lọc, đào thải chất cần thải; chưa có bằng chứng nước chanh hay sản phẩm \"detox\" làm việc đó tốt hơn\n" +
      "• Uống nước chanh pha loãng thì không sao (nhưng dễ xót dạ dày, mòn men răng nếu uống nhiều, đặc)\n" +
      "• Cẩn thận: tin vào mẹo \"giải độc gan\" mà bỏ khám, hoặc tự uống thuốc nam / thực phẩm chức năng \"mát gan\" không rõ nguồn gốc có khi còn hại gan hơn\n\n" +
      "🩺 Có **vàng da, vàng mắt, nước tiểu sẫm, đau hạ sườn phải, bụng chướng, ngứa nhiều** → đi khám Tiêu hoá – Gan mật sớm.",
  },
  {
    // 21/10 (QA Q48): bị cảm có nên tắm không.
    id: "coldbath",
    first: true,
    re: VN(/\b(cảm|cảm lạnh|cảm cúm|cúm|sốt|sổ mũi|nghẹt mũi)( \S+){0,4} (có nên|được|nên|có được|có sao không khi) (tắm|gội đầu|tắm gội)|(tắm|gội đầu|tắm gội)( \S+){0,3} (khi|lúc) (bị )?(cảm|cảm lạnh|cúm|sốt)\b/),
    a:
      "🚿 **Bị cảm vẫn tắm được** — giữ vệ sinh còn giúp dễ chịu hơn. Chỉ cần:\n" +
      "• Tắm nước **ấm**, nhanh gọn, trong phòng kín gió\n" +
      "• Lau khô người và tóc ngay, mặc đồ ấm, tránh ra gió lạnh liền sau khi tắm\n" +
      "• Đang sốt cao, mệt lả hay chóng mặt thì lau người bằng khăn ấm thay vì tắm lâu, và nên có người ở gần\n" +
      "• Uống đủ nước, nghỉ ngơi — cảm lạnh thường tự khỏi sau khoảng 1–2 tuần",
  },
  {
    // 21/10 (QA V3): "ngủ có 4 tiếng mà vẫn khoẻ, có sao không" — trước đây "chưa được tiếp thu".
    id: "shortsleep",
    first: true,
    re: VN(/\bngủ (có |chỉ |chừng |khoảng )?(\d|bốn|năm|ba|sáu) (tiếng|giờ)( \S+){0,4} (mà|nhưng) (vẫn )?(khoẻ|khỏe|tỉnh|ổn|bình thường)\b/),
    a:
      "😴 Người lớn nên ngủ **từ 7 tiếng trở lên** mỗi đêm. Có một số rất ít người ngủ ngắn mà vẫn khoẻ thật, nhưng phần lớn là mình đã **quen với thiếu ngủ** mà không nhận ra — vẫn thấy “ổn” trong khi tập trung, trí nhớ, tâm trạng đã kém đi.\n" +
      "• Thiếu ngủ kéo dài liên quan tới nguy cơ cao hơn của tiểu đường type 2, bệnh tim, béo phì và trầm cảm\n" +
      "• Thử vài tuần ngủ đủ 7–8 tiếng xem có thấy khác không (tỉnh táo hơn, ít cáu hơn, ít thèm ngọt hơn)\n" +
      "• Ban ngày hay buồn ngủ, ngủ gật khi lái xe, hoặc muốn ngủ mà không ngủ được → nên đi khám",
    src: "CDC (Hoa Kỳ) — About Sleep, rà soát 20/11/2023",
  },
  {
    id: "sleep",
    minAge: 13,
    topic: "giờ ngủ",
    re: VN(/\b(ngủ bao nhiêu|ngủ mấy tiếng|ngủ bao lâu|ngủ đủ|thức khuya có sao|thức khuya|ngủ muộn)\b/),
    a: "😴 **Giấc ngủ** theo CDC (Mỹ): tuổi teen 13–17 cần **8–10 tiếng**; người lớn 18–60 tuổi **từ 7 tiếng trở lên**; 61–64 tuổi **7–9 tiếng**; từ 65 tuổi **7–8 tiếng** mỗi đêm.\n• Thức khuya thường xuyên dễ làm mệt, kém tập trung, tâm trạng thất thường.\n• Mẹo: ngủ – dậy giờ cố định, cất điện thoại trước khi ngủ, phòng tối và yên tĩnh, tránh cà phê buổi chiều.",
    src: "CDC (Hoa Kỳ) — About Sleep, rà soát 20/11/2023",
  },
  {
    id: "skin",
    re: VN(/\b(đẹp da|da đẹp|trắng da|sáng da|da mụn|chăm sóc da|ăn gì tốt cho da|dùng gì cho da)\b/),
    a: "✨ **Ăn gì để đẹp da:**\n• Rau xanh, trái cây nhiều màu (cam, ổi, cà chua, cà rốt, bơ) — giàu vitamin C, A, chất chống oxy hoá.\n• Cá, các loại hạt (óc chó, hạnh nhân), dầu olive — chất béo tốt giúp da mềm.\n• Uống đủ nước, ngủ đủ giấc — quan trọng không kém ăn uống.\n• **Hạn chế:** đồ ngọt, trà sữa, đồ chiên, rượu bia, thuốc lá, thức khuya.\n• Luôn dùng kem chống nắng khi ra ngoài — đây là cách “trẻ da” hiệu quả nhất.\nMụn nhiều, viêm, để lại sẹo thì nên khám Da liễu nha.",
  },
  {
    id: "stomachfood",
    re: VN(/\b(đau dạ dày (nên )?ăn gì|dạ dày nên ăn|ăn gì tốt cho dạ dày|đau bao tử ăn gì|kiêng gì khi đau dạ dày|trào ngược (nên )?ăn gì)\b/),
    a: "🍚 **Đau dạ dày nên ăn:** cháo, cơm mềm, súp, khoai lang, chuối, bánh mì, sữa chua (nếu hợp), rau luộc; ăn đúng giờ, chia nhỏ bữa, nhai kỹ.\n**Nên tránh:** đồ cay, chua, chiên nhiều dầu mỡ, cà phê, rượu bia, nước có ga, ăn quá no, ăn khuya, nằm ngay sau ăn.\nĐau tái đi tái lại thì nên khám Tiêu hoá (có thể nội soi, xét nghiệm HP) nha.",
  },
  {
    id: "sickfood",
    re: VN(/\b(ốm (nên )?ăn gì|sốt (nên )?ăn gì|cảm (nên )?ăn gì|bị bệnh (nên )?ăn gì|ăn gì cho mau khoẻ|ăn gì để mau hết)\b/),
    a: "🍲 **Khi ốm, sốt, cảm:** ưu tiên đồ lỏng, dễ tiêu: cháo, súp, canh rau, nước trái cây (cam, chanh), sữa; chia nhiều bữa nhỏ.\n• Uống nhiều nước (nước lọc, oresol, nước canh) nhất là khi sốt, tiêu chảy.\n• Tránh đồ chiên, cay, rượu bia; không cần kiêng quá mức — cơ thể cần đủ chất để hồi phục.",
  },
  {
    id: "exercise",
    minAge: 19,
    topic: "mức vận động",
    re: VN(/\b(tập thể dục|tập gym|chạy bộ|đi bộ bao lâu|đi bộ bao nhiêu|đi bộ mấy|đi bộ mỗi ngày|mỗi ngày (nên )?đi bộ|tập bao nhiêu|vận động bao nhiêu|nên tập gì|bắt đầu tập)\b/),
    a: "🏃 **Vận động** (NHS, người 19–64 tuổi): ít nhất **150 phút/tuần** vận động vừa (đi bộ nhanh, đạp xe, bơi…) **hoặc 75 phút/tuần** vận động mạnh, cộng thêm bài tập sức mạnh cho các nhóm cơ chính **ít nhất 2 ngày/tuần**.\n• Bớt thời gian ngồi / nằm, chen vào những lúc ngồi lâu vài hoạt động nhẹ.\n• Có bệnh tim, huyết áp, xương khớp thì hỏi bác sĩ trước khi tập nặng.",
    src: "NHS (Anh) — Physical activity guidelines for adults aged 19 to 64, rà soát 22/05/2024",
  },
  // 04/11 (Kir: hoàn thiện dinh dưỡng) — mỗi mục đối chiếu trang NHS đọc ngày 04/11/2026.
  {
    id: "gainweight",
    early: true,
    re: VN(/\b(ăn gì (để |cho |mà )?(tăng cân|lên cân|mập lên|béo lên)|muốn (tăng cân|lên cân|mập lên)|làm sao (để )?(tăng cân|lên cân|mập lên)|(tăng cân|lên cân) (lành mạnh|thế nào|bằng cách nào|ăn gì|nhanh)|gầy quá|người gầy (nên )?ăn gì|thiếu cân)\b/),
    a: "🍚 **Tăng cân lành mạnh** — tăng **từ từ** bằng calo lành mạnh:\n• Chia nhiều bữa nhỏ, thêm bữa phụ lành mạnh giữa các bữa (sữa chua, chè / pudding gạo…)\n• Thêm đạm vào bữa: đậu, cá, trứng, thịt nạc; thêm phô mai, các loại hạt cho nhiều năng lượng hơn\n• Uống sữa, sinh tố giữa các bữa — nhưng đừng uống no nước ngay trước bữa ăn\n• Ăn đa dạng các nhóm thực phẩm; tập sức mạnh hoặc yoga để lên cơ và ăn ngon miệng hơn\n🚫 Đừng dựa vào sô-cô-la, bánh ngọt, nước ngọt để tăng cân.\n🧑‍⚕️ Nên đi khám nếu **sụt cân đột ngột** hoặc sụt cân mà không đổi cách ăn / vận động.",
    src: "NHS (Anh) — Healthy ways to gain weight, rà soát 28/03/2023",
  },
  {
    id: "salt",
    early: true,
    re: VN(/\b(bao nhiêu muối|bao nhiêu gam muối|muối bao nhiêu|mấy gam muối)\b|\b(ăn (nhiều )?muối|ăn mặn|nhiều muối|bớt muối|giảm muối)\b(?=.*\b(hại|có sao|tác hại|bao nhiêu|tốt không|ảnh hưởng|nên|mỗi ngày|làm sao|cách)\b)/),
    a: "🧂 **Muối:** người lớn nên ăn **không quá 6 g muối mỗi ngày** (khoảng 1 thìa cà phê gạt) — tính cả muối có sẵn trong đồ ăn, nước mắm, nước tương, đồ chế biến.\n• Ăn nhiều muối có thể gây **tăng huyết áp**, làm tăng nguy cơ **đau tim, đột quỵ**.\n• Trẻ em cần ít hơn nữa; em bé dưới 1 tuổi gần như không nên ăn muối vì thận chưa phát triển đủ.\n• Mẹo bớt muối: nêm bằng rau thơm, gia vị, tiêu, tỏi, ớt, nước cốt chanh; đừng để sẵn lọ muối trên bàn; chọn đồ hộp ngâm nước thay vì ngâm muối.",
    src: "NHS (Anh) — Salt: the facts, rà soát 17/04/2023",
  },
  {
    id: "vegan",
    early: true,
    re: VN(/\b(ăn chay|ăn thuần chay|thuần chay|ăn chay trường|người ăn chay)\b(?=.*\b(thiếu chất|đủ chất|thiếu gì|có tốt|tốt không|có sao|bổ sung|có đủ|thiếu máu|cần gì|nên ăn gì|ăn gì)\b)/),
    a: "🥗 **Ăn chay vẫn đủ chất được** nếu ăn **đa dạng, cân bằng**, có thêm thực phẩm bổ sung vi chất khi cần. Mấy chất cần để ý:\n• **Vitamin B12** — thực vật gần như không có, thường cần thực phẩm bổ sung B12 (ngũ cốc, sữa đậu nành có bổ sung) hoặc viên bổ sung\n• **Sắt** — từ các loại đậu, bánh mì nguyên cám, rau lá xanh đậm, các loại hạt, trái cây sấy; ăn kèm món giàu vitamin C và tránh uống trà / cà phê ngay trong hay sau bữa chính\n• **Canxi** — bông cải xanh, bắp cải, đậu bắp, đậu phụ làm bằng canxi, mè, sữa đậu nành có bổ sung canxi\n• **Vitamin D** — nắng, thực phẩm có bổ sung; **omega-3** — hạt lanh, hạt chia, óc chó, dầu cải\n🧑‍⚕️ Bà bầu, trẻ nhỏ, người có bệnh nền ăn chay thì hỏi bác sĩ / chuyên viên dinh dưỡng để không thiếu chất.",
    src: "NHS (Anh) — The vegan diet, rà soát 05/06/2026",
  },
  {
    id: "cowmilk",
    early: true,
    re: VN(/\b(sữa tươi|sữa bò|sữa con bò)\b(?=.*\b(bé|trẻ|con|em bé|cháu|tháng|tuổi)\b)|\b(bé|trẻ|con|em bé|cháu)\b(?=.*\b(uống sữa tươi|uống sữa bò)\b)/),
    a: "🥛 **Sữa bò (sữa tươi) cho bé:**\n• Từ **khoảng 6 tháng**: dùng sữa bò để **nấu hoặc trộn vào món ăn dặm** được\n• **Chưa cho uống làm thức uống chính trước 12 tháng tuổi**; từ **12 tháng** mới cho uống sữa bò làm thức uống chính\n• Dưới 12 tháng: bé không cần nước ép hay sinh tố; bú mẹ hoàn toàn thì chưa cần uống nước cho tới khi ăn dặm (khoảng 6 tháng), sau đó cho bé nhấp nước bằng cốc trong bữa ăn\n🧑‍⚕️ Bé dị ứng sữa, sinh non hay chậm tăng cân thì hỏi bác sĩ nhi trước.",
    src: "NHS (Anh) — Drinks and cups for babies and young children, rà soát 05/10/2022",
  },
  {
    id: "olderfood",
    early: true,
    re: VN(/\b(người già|người lớn tuổi|người cao tuổi|ông bà|bố mẹ già|ba mẹ già|cụ già)\b(?=.*\b(nên ăn gì|ăn gì|ăn uống|nên uống gì|ăn thế nào|bồi bổ)\b)/),
    a: "👵 **Ăn uống cho người lớn tuổi** — nguyên tắc chung theo nguồn:\n• Ăn **đa dạng, cân bằng** các nhóm thực phẩm; đủ đạm từ đậu, cá, trứng, thịt nạc\n• Uống đủ nước — khoảng **6–8 ly mỗi ngày** (nước lọc, sữa ít béo, trà, cà phê đều tính)\n• **Ít muối** — không quá 6 g mỗi ngày, vì muối làm tăng huyết áp\n• Ăn kém, sụt cân thì chia nhiều bữa nhỏ, thêm bữa phụ; **sụt cân đột ngột không rõ lý do thì đi khám**\n🧑‍⚕️ Người có bệnh nền (tiểu đường, huyết áp, thận, gout…) thì hỏi Lomi theo đúng bệnh hoặc hỏi bác sĩ để biết món nào cần hạn chế.",
    src: "NHS (Anh) — The Eatwell Guide, rà soát 29/11/2022 · Salt: the facts, rà soát 17/04/2023 · Healthy ways to gain weight, rà soát 28/03/2023",
  },
  {
    // 18/11 (G05-014): lá cây / thuốc nam / thảo dược thay hoặc uống chung với thuốc bác sĩ kê
    id: "herbal",
    early: true,
    re: VN(/\b(lá cây|thuốc nam|thuốc bắc|thảo dược|cây thuốc|thuốc lá cây|lá thuốc|đông y)\b(?=.*\b(thuốc (bác sĩ|bs|tây|đang uống|đang dùng)|bác sĩ kê|đơn thuốc|thay thuốc|bỏ thuốc|uống chung|uống cùng|chữa (hết|khỏi) (bệnh|mọi bệnh)|chữa bách bệnh)\b)|\b(thay|bỏ) thuốc (bác sĩ|tây)( \S+){0,3} (bằng|uống) (lá|thuốc nam|thảo dược)\b/),
    a: "🌿 **Lá cây, thuốc nam, thảo dược khi đang uống thuốc bác sĩ kê:**\n• **Đừng tự ngưng thuốc bác sĩ kê** — muốn đổi gì cũng hỏi bác sĩ trước.\n• Thảo dược **có thể gây hại hoặc làm thuốc đang uống mất tác dụng** (ví dụ thuốc chống đông warfarin, thuốc mỡ máu, thuốc tiểu đường metformin, thuốc huyết áp, thuốc chống trầm cảm, thuốc tránh thai).\n• Muốn thử thì **hỏi dược sĩ / bác sĩ trước**, mang theo tên lá hoặc sản phẩm. Người mang thai, cho con bú, bệnh gan / thận và **trẻ em** càng không nên tự dùng.\n• Không có loại lá nào “chữa hết bệnh” — tránh hàng trôi nổi mua trên mạng.",
    src: "NHS (Anh) — Herbal medicines, rà soát 01/05/2026",
  },
  {
    // 18/11 (G07-021, G05-025): tăng cân / sụt cân không rõ lý do — tách khỏi "weight" (đang trộn lời khuyên giảm cân)
    id: "gain",
    early: true,
    re: VN(/\b(tăng cân thế nào|làm sao (để )?tăng cân|muốn tăng cân|ăn (sao|gì|thế nào|như nào) (để|cho) (tăng|lên) cân|tăng cân (cho|lành mạnh|an toàn)|khó (tăng|lên) cân|ăn mãi không (mập|béo|lên cân)|ăn hoài không (mập|béo|lên cân)|người (gầy|ốm) quá|bị gầy|nhẹ cân|thiếu cân)\b/),
    a: "🍚 **Tăng cân lành mạnh** — lên **từ từ**, bằng bữa ăn đủ chất chứ không phải đồ ngọt:\n• Chia **nhiều bữa nhỏ** trong ngày, xen bữa phụ (sữa chua, sữa, chuối, các loại hạt, bánh mì trứng)\n• Mỗi bữa đủ nhóm: tinh bột, rau trái, sữa; thêm **đạm** (đậu, cá, trứng, thịt nạc); rắc thêm phô mai, hạt để bữa ăn nhiều năng lượng hơn\n• **Đừng uống no nước trước bữa ăn**; uống sữa, sinh tố giữa các bữa\n• **Đừng dựa vào** bánh ngọt, sô-cô-la, nước ngọt để lên cân\n• Tập **sức mạnh** (hoặc yoga) để lên cơ — vận động cũng giúp ăn ngon miệng hơn\n🩺 Nên đi khám nếu bị **sụt cân đột ngột**, hoặc **sụt cân dù không đổi cách ăn / vận động** — có thể có bệnh cần tìm ra.",
    src: "NHS (Anh) — Healthy ways to gain weight, rà soát 28/03/2023",
  },
  {
    id: "lossunexplained",
    early: true,
    re: VN(/\b(tự nhiên sụt cân|sụt cân (không rõ|mà không|dù|liên tục|hoài)|giảm cân (không rõ lý do|mà không ăn kiêng|dù không)|cân nặng (vẫn |cứ |lại )?(giảm|sụt) (liên tục|dần|hoài|mãi|đều))\b/),
    a: "⚖️ **Sụt cân dù không cố giảm** (ăn uống, vận động vẫn như cũ) là điều **nên đi khám**, không nên chờ — bác sĩ sẽ hỏi bạn sụt bao nhiêu, trong bao lâu và có kèm gì khác (mệt, khát nước nhiều, tiêu chảy, ho, sốt về chiều, hồi hộp, run tay…) để tìm nguyên nhân.\n• Trước khi đi: ghi lại **cân nặng mấy tuần gần đây**, ăn uống mỗi ngày ra sao, và các triệu chứng đi kèm.\n🩺 Đi khám **sớm hơn** nếu sụt cân nhanh, hoặc kèm sốt, đau, nôn, đi ngoài ra máu, khó nuốt.",
    src: "NHS (Anh) — Healthy ways to gain weight, rà soát 28/03/2023",
  },
  {
    id: "weight",
    re: VN(/\b(giảm cân lành mạnh|giảm cân thế nào|làm sao giảm cân|muốn giảm cân)\b/),
    a: "⚖️ **Thay đổi cân nặng lành mạnh:** đi từ từ, bền vững quan trọng hơn nhanh.\n• Ăn đủ bữa, nhiều rau, đủ đạm (thịt, cá, trứng, đậu), bớt đồ ngọt, nước ngọt, đồ chiên.\n• Vận động đều, ngủ đủ, bớt căng thẳng.\n• Tránh nhịn ăn, thuốc giảm cân trôi nổi — dễ hại sức khoẻ và tăng lại.\nMuốn có kế hoạch riêng cho mình thì gặp bác sĩ Dinh dưỡng nha. Nếu việc lo về cân nặng làm bạn căng thẳng hay sợ ăn, hãy nói chuyện với chuyên gia nhé.",
  },
  {
    id: "sugar",
    // 21/11 (bộ 60 đoạn, #44): "đường ăn có ảnh hưởng gì đến sức khỏe" — đường ăn (đường trắng, đường kính), không phải đường huyết
    re: VN(/\b(ăn ngọt|ăn nhiều đường|nước ngọt|đồ ngọt có sao|ăn kẹo|đường ăn (có|ảnh hưởng|tác hại|hại|có hại)|đường (trắng|kính|cát) (có|ảnh hưởng|hại))\b/),
    a: "🍬 **Đồ ngọt:** thỉnh thoảng thì không sao, nhưng ăn/uống ngọt nhiều thường xuyên dễ gây tăng cân, sâu răng, mụn, tăng nguy cơ tiểu đường, gan nhiễm mỡ.\n• Thay nước ngọt bằng nước lọc, trà không đường.\n• Chọn trái cây thay bánh kẹo khi thèm ngọt.",
  },
  {
    id: "alcohol",
    early: true,
    // (20/11: "uống rượu nhiều có sao ko", "nhậu nhìu có hại gì" — trước bị lớp rủ đi nhậu đáp "Nghe là thấy vui rồi 🍻")
    re: VN(/\b(uống rượu bia có sao|uống bia có sao|uống rượu có sao|nhậu nhiều có sao|uống bia hàng ngày|uống bia hằng ngày|giải rượu|giải say|(bia|rượu|rượu bia)( \S+){0,2} (với|cùng|chung với|và) (bia|rượu|nước ngọt|nước tăng lực|cà phê|soda)( \S+){0,3} (được không|được ko|đc ko|có sao|chung được|uống chung)|(uống|nhậu) (rượu|bia|rượu bia)( \S+){0,4} (có sao|có hại|hại gì|sao không|sao ko|sao k|có s|tác hại|tác dụng phụ)|(rượu|bia|rượu bia|nhậu) (\S+ ){0,3}(nhiều|nhìu|thường xuyên|hằng ngày|hàng ngày|mỗi ngày)( \S+){0,3} (có sao|có hại|hại gì|sao không|sao ko|sao k|có s))\b/),
    a: "🍺 **Rượu bia:** WHO khẳng định **không có mức uống rượu bia nào an toàn** cho sức khoẻ — càng ít càng tốt. Uống nhiều gây hại gan, dạ dày, tim mạch, giấc ngủ và tinh thần.\n• Nếu uống: ăn no trước, uống chậm, xen nước lọc, biết điểm dừng.\n• **Đã uống thì không lái xe.**\n• Chuyện “giải rượu” bằng thuốc hay mẹo dân gian không làm rượu hết nhanh hơn — chỉ có thời gian, nước và nghỉ ngơi.",
    src: "WHO châu Âu — No level of alcohol consumption is safe for our health, 04/01/2023 (ý “không có mức an toàn”; các mẹo còn lại là kiến thức phổ thông)",
  },
  {
    id: "smoke",
    re: VN(/\b(hút thuốc có sao|thuốc lá có hại|vape có hại|thuốc lá điện tử có sao|hút vape)\b/),
    a: "🚭 **Thuốc lá (kể cả thuốc lá điện tử):** gây nghiện nicotine và hại phổi, tim mạch, răng miệng, da; khói thuốc còn hại người xung quanh. Bỏ thuốc lúc nào cũng có lợi — cơ thể bắt đầu hồi phục ngay từ những ngày đầu.\nMuốn bỏ thì kể Lomi nghe nha, Lomi có vài mẹo; bác sĩ cũng có cách hỗ trợ cai thuốc.",
  },
  {
    id: "vitamin",
    re: VN(/\b(uống vitamin|vitamin gì|thực phẩm chức năng|tpcn|uống thuốc bổ|collagen|omega 3)\b/),
    a: "💊 **Vitamin, thực phẩm chức năng:** ăn uống đa dạng thì phần lớn người khoẻ mạnh không cần uống thêm. Uống bổ sung khi bác sĩ thấy bạn thiếu (qua khám, xét nghiệm) hoặc trong giai đoạn đặc biệt (mang thai…).\n• Uống quá liều một số vitamin (A, D, sắt…) có thể gây hại.\n• Cẩn thận sản phẩm quảng cáo “thần kỳ”, không rõ nguồn gốc.\nHỏi dược sĩ/bác sĩ trước khi dùng nha.",
  },
  {
    id: "seafoodallergy",
    re: VN(/\b(dị ứng hải sản|dị ứng tôm|dị ứng cua|dị ứng đồ ăn|dị ứng thức ăn|ăn hải sản bị ngứa)\b/),
    a: "🦐 **Dị ứng hải sản / thức ăn:** thường nổi mẩn ngứa, mề đay, sưng môi mắt, có thể đau bụng, tiêu chảy sau khi ăn vài phút tới vài giờ.\n• Ngưng ăn món nghi ngờ, uống nước, nghỉ ngơi, theo dõi.\n• **Gọi 115 / đi cấp cứu ngay** nếu: khó thở, khò khè, sưng môi lưỡi họng, choáng váng, tụt huyết áp — đó có thể là sốc phản vệ.\n• Hay bị lại thì khám chuyên khoa Dị ứng để biết mình dị ứng gì và cách xử trí.\nBạn đang bị những biểu hiện gì? Kể Lomi nghe nha.",
  },
  {
    id: "carsick",
    re: VN(/\b(say xe|say tàu|say máy bay|chóng mặt khi đi xe)\b/),
    a: "🚌 **Say xe:** ngồi hàng ghế đầu hoặc gần cửa sổ, nhìn ra xa về phía trước, không đọc hay nhìn điện thoại, ăn nhẹ trước khi đi (đừng quá no hay quá đói), mở hé cửa cho thoáng. Ngậm gừng, kẹo gừng giúp một số người đỡ buồn nôn. Cần thuốc chống say thì hỏi dược sĩ loại phù hợp nha.",
  },
  {
    id: "breakfast",
    re: VN(/\b(bỏ ăn sáng|nhịn ăn sáng|không ăn sáng|ăn khuya có sao|ăn đêm có sao)\b/),
    a: "🍳 **Bữa sáng / ăn khuya:** bỏ bữa sáng thường xuyên dễ đói cồn cào, mệt, kém tập trung, ăn bù quá nhiều bữa sau. Ăn khuya sát giờ ngủ dễ khó ngủ, ợ nóng, trào ngược.\n• Bữa sáng đơn giản cũng được: bánh mì trứng, xôi, sữa, trái cây.\n• Người hay ợ nóng / trào ngược: NHS khuyên **không ăn trong 3–4 tiếng trước khi ngủ**.",
    src: "NHS (Anh) — Heartburn and acid reflux, rà soát 20/11/2023 (ý ăn trước khi ngủ; phần còn lại là kiến thức phổ thông)",
  },
  {
    id: "coldwater",
    re: VN(/\b(uống nước đá|uống nước lạnh có sao|tắm đêm|tắm khuya|tắm đêm có sao|tắm nước lạnh)\b/),
    a: "🧊 **Nước đá / tắm đêm:** với người khoẻ, uống nước lạnh không gây bệnh, nhưng dễ làm đau họng, ê răng, khó chịu dạ dày ở người nhạy cảm. Tắm đêm thì nên tắm nước ấm, nhanh, lau khô, sấy tóc trước khi ngủ — nhất là trời lạnh như Đà Lạt; người già, người bệnh tim, huyết áp nên tránh tắm quá khuya và tắm nước lạnh.",
  },
  {
    id: "screen",
    // (20/11: + "ngồi máy tính nhiều có sao k", "chơi game cả ngày có hại không")
    re: VN(/\b(nhìn điện thoại nhiều có sao|xài điện thoại nhiều|ánh sáng xanh|nhìn màn hình nhiều có sao|dùng điện thoại trước khi ngủ|(ngồi|dùng|xài|nhìn|chơi) (máy tính|laptop|máy vi tính|màn hình|điện thoại|game|điện tử)( \S+){0,3} (nhiều|lâu|cả ngày|suốt ngày)( \S+){0,3} (có sao|có hại|sao không|sao ko|sao k|có s|hại gì|ảnh hưởng))\b/),
    a: "📱 **Dùng điện thoại/màn hình nhiều:** dễ mỏi mắt, khô mắt (nhìn chăm chú lâu thì ít chớp mắt), đau cổ vai gáy, khó ngủ.\n• Quy tắc 20-20-20 (Viện Hàn lâm Nhãn khoa Mỹ): **cứ 20 phút, nhìn một vật xa ít nhất 20 feet (khoảng 6 mét) trong ít nhất 20 giây**.\n• Màn hình thường đặt cách mặt khoảng 50–65 cm, hơi thấp hơn tầm mắt.\n• Cất điện thoại một lúc trước khi ngủ.",
    src: "American Academy of Ophthalmology — Eye Strain (aao.org)",
  },
  {
    // 20/11: "ăn nhiều mà vẫn đói có sao không", "dạo này hay đói bụng là bị gì" — trước: "chưa biết" / gợi ý món ăn.
    //   Chỉ nêu dấu hiệu NÊN ĐI KHÁM theo NHS (tiểu đường type 2, cường giáp); không chẩn đoán.
    id: "hunger",
    early: true,
    re: VN(/\b(ăn (nhiều|nhiều lắm|rất nhiều|hoài|mãi|liên tục)( \S+){0,3} (vẫn|mà vẫn|cũng|vẫn còn) (đói|thèm ăn)|(hay|dễ|nhanh|lúc nào cũng|suốt ngày|cứ) đói( bụng)?( \S+){0,4} (là bị gì|bị gì|có sao|có bệnh|có phải|sao không|sao ko|tại sao|vì sao|là sao)|(tại sao|vì sao|sao) (mình |em |tôi |tui )?(hay|dễ|nhanh|lúc nào cũng) đói|ăn không biết no|ăn mãi không no|ăn hoài không no)\b/),
    a: "🍽️ **Hay đói / ăn nhiều mà vẫn đói:**\n• Có thể thử trước: mỗi bữa có **đạm** (trứng, cá, thịt, đậu) và **rau**; bớt đồ ngọt, nước ngọt; ăn chậm; ngủ đủ — rồi xem có đỡ không.\n🩺 **Nên đi khám** nếu hay đói **kèm** một trong các dấu hiệu: **khát nước suốt, đi tiểu nhiều hơn hẳn, mệt nhiều, sụt cân dù không cố giảm**, nhìn mờ, vết thương lâu lành (dễ là dấu hiệu **tiểu đường**); hoặc **sụt cân dù ăn nhiều hơn**, tim đập nhanh, run tay, ra nhiều mồ hôi, sợ nóng (có thể do **tuyến giáp hoạt động quá mức**). Bác sĩ thường cho thử đường huyết, chức năng tuyến giáp.",
    src: "NHS (Anh) — Type 2 diabetes: symptoms, rà soát 10/02/2025; Overactive thyroid: symptoms, rà soát 11/04/2023 (phần dấu hiệu nên đi khám; mẹo thử trước là kiến thức phổ thông)",
    checked: "20/11/2026",
  },
  {
    // 20/11: "ăn nhiều rau có tốt không", "ăn trái cây nhiều có sao" — NHS 5 A Day
    id: "veg",
    re: VN(/\b(ăn (nhiều )?(rau|rau xanh|rau củ|trái cây|hoa quả|rau quả)( \S+){0,3} (có tốt|tốt không|tốt ko|tốt k|có sao|có hại|sao không|có s)|(rau|trái cây|hoa quả|rau quả) (có )?tốt (gì|không|ko|k)|mỗi ngày (nên )?ăn bao nhiêu (rau|trái cây|hoa quả))\b/),
    a: "🥦 **Rau và trái cây:** ăn nhiều là **tốt** — nên ăn ít nhất **5 phần mỗi ngày** (một phần khoảng **80 g**), tính chung cả rau lẫn trái cây, càng nhiều loại càng tốt.\n• Có nhiều vitamin, khoáng chất (folate, vitamin C, kali) và **chất xơ** — tốt cho tiêu hoá, đỡ táo bón.\n• Giúp giảm nguy cơ bệnh tim, đột quỵ, một số loại ung thư; thường ít béo, ít năng lượng nên dễ giữ cân (miễn đừng chiên, xào quá nhiều dầu).\n• Khoai tây, khoai mì (sắn) không tính vào 5 phần vì chủ yếu là tinh bột.\n⚠️ Người bệnh thận được dặn hạn chế kali, hay đang uống thuốc chống đông thì hỏi bác sĩ lượng rau quả phù hợp.",
    src: "NHS (Anh) — Why 5 A Day?, rà soát 30/09/2026",
    checked: "20/11/2026",
  },
  {
    // 20/11: "cơm để qua đêm ăn được không", "thịt để tủ lạnh được bao lâu", "đồ ăn thừa hâm lại mấy lần" — FSA
    id: "leftover",
    early: true,
    re: VN(/\b((để nguội|nguội hẳn) (rồi )?(mới )?(cho|bỏ|cất) (vào )?tủ lạnh|cho (đồ|nồi canh|nồi|đồ ăn|canh) (còn )?nóng vào tủ lạnh|(cơm|đồ ăn|thức ăn|món|canh|thịt|cá|đồ) (\S+ ){0,2}(để|cất) (qua đêm|tủ lạnh|tủ mát|ngoài|lâu|mấy ngày|qua ngày)|(cơm|đồ ăn|thức ăn) (thừa|nguội|qua đêm)( \S+){0,3} (ăn được|có sao|được không|được ko|đc ko|đc k|để được|bao lâu|hâm)|(để|cất) (trong )?tủ lạnh (được )?bao lâu|hâm (lại|nóng)( \S+){0,3} (mấy lần|nhiều lần|được không)|đồ ăn thừa)\b/),
    a: "🍱 **Đồ ăn thừa, cơm để qua đêm:**\n• Nấu xong chưa ăn thì để **nguội rồi cho vào tủ lạnh trong vòng 1–2 giờ** — chia hộp nhỏ, đậy kín cho nhanh nguội; đừng để ngoài cả đêm.\n• Trong tủ lạnh (0–5°C) nên **ăn hết trong 2 ngày** — riêng **món cơm chỉ 1 ngày**; không kịp thì cấp đông.\n• **Chỉ hâm lại một lần**, hâm cho **nóng sôi đều** rồi mới ăn.\n• Đồ rã đông thì ăn trong 24 giờ, không cấp đông lại.\n• **Thịt, cá sống**: bọc kín, để **ngăn dưới cùng** tủ lạnh cho khỏi nhỏ nước sang đồ khác, dùng trước **hạn dùng** ghi trên bao bì.\n⚠️ Thấy mùi lạ, chua, nhớt thì bỏ, đừng tiếc — người già, bà bầu, trẻ nhỏ càng nên cẩn thận.",
    src: "FSA — Cơ quan Tiêu chuẩn Thực phẩm Anh (food.gov.uk), hướng dẫn bảo quản đồ ăn thừa",
    checked: "20/11/2026",
  },
  {
    // 20/11: "bôi kem chống nắng mỗi ngày có sao k", "kem chống nắng SPF bao nhiêu" — NHS
    id: "sunscreen",
    early: true,
    re: VN(/\b(kem chống nắng|chống nắng|spf)\b(?=.*\b(có sao|có hại|sao không|sao ko|sao k|có s|được không|được ko|đc ko|bao nhiêu|loại nào|thế nào|như nào|mỗi ngày|bôi lại|có cần|nên|có tốt|hại gì)\b)/),
    a: "🧴 **Kem chống nắng:**\n• Chọn loại **SPF từ 30 trở lên** (chống tia UVB) và có **chống UVA** (trên bao bì ghi UVA / PA / phổ rộng).\n• Bôi **đủ dày** — đa số người bôi quá mỏng nên che chắn kém; ra nắng lâu thì bôi **30 phút trước khi ra ngoài** và bôi lại ngay trước lúc đi.\n• **Bôi lại khoảng mỗi 2 giờ**, và sau khi bơi, lau khăn, ra nhiều mồ hôi.\n• Đừng chỉ dựa vào kem: thêm **áo dài tay, mũ rộng vành, kính râm, tìm bóng râm** lúc nắng gắt; trời âm u vẫn có thể cháy nắng.\n• Dùng hằng ngày được; nổi mẩn, ngứa, rát sau khi bôi thì đổi loại khác (da nhạy cảm chọn loại dịu nhẹ) hoặc hỏi bác sĩ da liễu.",
    src: "NHS (Anh) — Sunscreen and sun safety, rà soát 24/03/2026",
    checked: "20/11/2026",
  },
  {
    // 20/11: "uống thuốc xong bao lâu thì được ăn", "thuốc uống trước hay sau ăn" — không có nguồn riêng cho từng thuốc → chỉ đọc nhãn / hỏi dược sĩ
    id: "pilltiming",
    re: VN(/\b(uống thuốc (xong|rồi)( \S+){0,3} (bao lâu|mấy tiếng|mấy phút)( \S+){0,3} (ăn|được ăn)|thuốc (uống|này uống) (trước|sau) (ăn|bữa ăn) (hay|hoặc) (trước|sau)|(uống thuốc|thuốc) (trước|sau) (khi )?ăn (bao lâu|mấy tiếng|mấy phút)|uống thuốc lúc (đói|no)( \S+){0,2} (được không|được ko|có sao))\b/),
    a: "💊 **Uống thuốc trước hay sau ăn, cách bữa bao lâu** thì **mỗi thuốc mỗi khác** — Lomi không đoán chung được:\n• Xem **tờ hướng dẫn / nhãn**: có ghi “uống lúc đói”, “trước bữa ăn”, “sau bữa ăn” hay “trong bữa ăn” — làm đúng như vậy.\n• Thuốc bác sĩ kê thì xem dặn dò trên **đơn thuốc**.\n• Không thấy ghi, hay không chắc thì **hỏi dược sĩ chỗ mua** — hỏi nhanh mà chắc nhất.\n• Một số thuốc dễ gây khó chịu dạ dày nên thường được dặn uống sau ăn; ngược lại có thuốc phải uống lúc đói mới hấp thu tốt — vì vậy đừng tự đổi giờ uống.",
  },
  {
    id: "sitlong",
    re: VN(/\b(ngồi nhiều có sao|ngồi lâu có sao|ngồi văn phòng|dân văn phòng)\b/),
    a: "🪑 **Ngồi nhiều:** dễ đau lưng, cổ vai gáy, mỏi người, tăng cân, táo bón.\n• NHS khuyên **bớt thời gian ngồi / nằm**, và chen vào những lúc ngồi lâu bằng vài hoạt động — đứng dậy đi lại, vươn vai.\n• Ghế có tựa lưng, màn hình ngang tầm mắt, hai chân chạm sàn.\n• Uống đủ nước (vừa tốt, vừa buộc phải đứng dậy đi vệ sinh 😄).",
    src: "NHS (Anh) — Physical activity guidelines for adults aged 19 to 64, rà soát 22/05/2024 (ý bớt ngồi; phần còn lại là kiến thức phổ thông)",
  },
  {
    id: "bp",
    re: VN(/\b(huyết áp cao (nên )?ăn gì|huyết áp (nên )?kiêng gì|tiểu đường (nên )?ăn gì|tiểu đường kiêng gì|mỡ máu cao ăn gì|gout (nên )?ăn gì|gout kiêng gì)\b/),
    a: "🥗 **Ăn uống khi có bệnh mạn tính** (huyết áp, tiểu đường, mỡ máu, gout): nguyên tắc chung là ăn nhạt, nhiều rau, bớt đồ ngọt, đồ chiên, nội tạng, rượu bia, đồ chế biến sẵn; giữ cân nặng hợp lý, vận động đều.\nMỗi bệnh có lưu ý riêng và cần phối hợp với thuốc, nên bạn hỏi bác sĩ đang điều trị hoặc bác sĩ Dinh dưỡng để có thực đơn đúng cho mình nha.",
  },
  // ── 04/12: TRIỆU CHỨNG HAY GẶP MÀ LOMI CÒN BÍ (đếm trên các bộ câu GPT; nấc cụt, giật mí mắt đã có thẻ riêng) — mỗi ý lấy từ trang nguồn Claude tự mở đọc ngày 04/12.
  {
    // (giật MÍ MẮT đã có thẻ riêng; thẻ này cho cơ ở chỗ khác — bắp chân, bắp tay, đùi…)
    id: "muscle-twitch",
    early: true,
    re: VN(/^(?!.*\b(co giật|lên cơn|sùi bọt|bất tỉnh|ngất|mắt|mí)\b).*\b(bắp chân|bắp tay|bắp đùi|đùi|cánh tay|cơ|bắp thịt|bụng chân) (\S+ ){0,3}(bị )?giật( giật)?( \S+){0,2} (liên tục|hoài|mãi|mấy ngày|cả tuần|nhiều ngày|suốt|có sao)\b/),
    a: "💪 **Cơ bị giật** (bắp chân, bắp tay…) đa phần **vô hại** — hay do căng thẳng, lo âu, mệt mỏi, cà phê, rượu bia hoặc một số thuốc; thường tự hết sau **vài ngày đến vài tuần**. Có khi kèm tê rần hay chuột rút ở chỗ đó.\n• Nghỉ ngơi, ngủ đủ, tìm cách thư giãn — càng lo càng dễ giật hơn\n• Bớt cà phê, trà, rượu bia; chỗ bị chuột rút thì giãn cơ, xoa bóp nhẹ\n• Đang dùng thuốc theo đơn mà nghi do thuốc thì **đừng tự ngưng**, hỏi bác sĩ trước\n🩺 Đi khám (Thần kinh) khi: giật **quá 2 tuần**, giật **ở nhiều chỗ** trên người, hoặc chỗ đó thấy **yếu đi, cứng lại**.",
    src: "NHS (Anh) — Twitching eyes and muscles (nhs.uk/conditions/twitching-eyes-and-muscles)",
    checked: "04/12/2026",
  },
  {
    id: "heel",
    early: true,
    re: VN(/^(?!.*\b(nứt gót|chai)\b).*\b(đau (\S+ ){0,2}gót( chân)?|gót chân (\S+ ){0,3}(đau|nhức|buốt)|nhức gót|buốt gót)\b/),
    a: "🦶 **Đau gót chân** có nhiều nguyên nhân. Hay gặp là **viêm cân gan chân**: đau nhói giữa vòm bàn chân và gót, **đau hơn lúc bắt đầu bước đi**, đỡ khi nghỉ — hay do vận động quá sức, đứng lâu trên nền cứng, thừa cân. Đau phía sau gót lan lên bắp chân thì hay là viêm gân gót (gân Achilles).\n• Nghỉ, kê cao chân khi được; chườm đá bọc khăn **tối đa 20 phút, mỗi 2–3 giờ**\n• Giày rộng, đế mềm, gót thấp; lót đệm gót; giãn cơ nhẹ đều đặn; giảm cân nếu thừa cân\n• Tránh đi chân trần, đứng / đi lâu, giày cao gót, giày chật mũi nhọn\n• Thuốc giảm đau không kê đơn: hỏi dược sĩ, dùng đúng hướng dẫn trên hộp\n🩺 Khám Cơ xương khớp khi: đau nhiều, nặng dần hay tái lại, **không đỡ sau 2 tuần** tự chăm, tê / mất cảm giác bàn chân, hoặc **đang bị tiểu đường**.\n🚨 Đau dữ dội sau chấn thương, nghe tiếng **rắc / bụp** lúc bị, bàn chân / cổ chân **lệch, biến dạng**, **không đi / không nhón gót được**, sưng bầm bắp chân – cổ chân → đi cấp cứu (có thể gãy xương, đứt gân).",
    src: "NHS (Anh) — Heel pain (nhs.uk/conditions/heel-pain)",
    checked: "04/12/2026",
  },
  {
    id: "raynaud",
    early: true,
    re: VN(/\b(raynaud|(ngón tay|ngón chân|đầu ngón|các ngón|tay|ngón) (\S+ ){0,4}(trắng bệch|tái nhợt|trắng ra|trắng toát|trắng nhợt|tím tái|tái đi)( \S+){0,5} (lạnh|gặp lạnh|trời lạnh|nước lạnh|rét)|(lạnh|gặp lạnh|trời lạnh|nước lạnh|rét) (\S+ ){0,4}(ngón tay|ngón chân|đầu ngón|các ngón) (\S+ ){0,3}(trắng bệch|tái nhợt|trắng ra|trắng toát|trắng nhợt|tím tái|tái đi))\b/),
    a: "🖐️ **Ngón tay / ngón chân trắng bệch khi gặp lạnh** rất giống **hội chứng Raynaud** — máu tới ngón tay, ngón chân tạm thời bị giảm, thường khi lạnh, lo âu hay căng thẳng: da trắng / tái, có khi chuyển xanh tím rồi đỏ lên khi máu chảy lại, kèm đau, tê, châm chích; mỗi cơn vài phút đến vài giờ.\n• Giữ ấm nhà cửa và người, nhất là tay chân (găng tay, vớ); tránh đổi nhiệt độ đột ngột\n• Vận động đều, tập thở / yoga cho thư giãn; bỏ thuốc lá; bớt cà phê, trà, nước cola, sô-cô-la\n🩺 Đi khám khi: nặng hoặc nặng dần, ảnh hưởng sinh hoạt, **chỉ bị một bên người**, kèm **đau khớp, nổi ban, yếu cơ**, **trên 30 tuổi mới bị lần đầu**, hoặc **trẻ dưới 12 tuổi** bị — vì đôi khi đây là dấu hiệu của bệnh khác.",
    src: "NHS (Anh) — Raynaud's (nhs.uk/conditions/raynauds)",
    checked: "04/12/2026",
  },
  {
    id: "tinnitus",
    early: true,
    re: VN(/^(?!.*\b(nhạc|bài hát|loa|tai nghe)\b).*\b(nghe (\S+ ){0,3}(tim đập|tiếng tim|mạch đập|nhịp tim|tiếng đập|tiếng vo ve|tiếng rít|tiếng o o|tiếng ù) (\S+ ){0,3}(trong )?tai|tai (\S+ ){0,2}(kêu|nghe tiếng|có tiếng) (\S+ ){0,3}(vo ve|rít|o o|ù ù|đập|tim|mạch)|ù tai (liên tục|hoài|mãi|cả ngày|mấy ngày|suốt)|tinnitus)\b/),
    a: "👂 Nghe tiếng trong tai mà xung quanh không có (ù, rít, vo ve, **tiếng đập theo nhịp tim**) gọi là **ù tai (tinnitus)** — thường không nguy hiểm và có thể tự đỡ.\n⚠️ Riêng tiếng **đập theo đúng nhịp mạch / nhịp tim** thì nên **đi khám sớm**, đừng để lâu.\n• Thư giãn (hít thở sâu, yoga), ngủ đúng giờ, bớt cà phê; tránh tiếng ồn lớn, căng thẳng\n• Đừng ngồi trong im lặng hoàn toàn — mở nhạc nhẹ / âm thanh nền cho đỡ để ý\n🩺 Khám Tai Mũi Họng khi ù tai thường xuyên, nặng dần, làm mất ngủ, khó tập trung hay thấy lo âu.\n🚨 Ù tai **sau chấn thương đầu**, hoặc kèm **mất nghe đột ngột, yếu / méo cơ mặt, chóng mặt quay cuồng** → đi cấp cứu / gọi **115**, đừng tự lái xe.",
    src: "NHS (Anh) — Tinnitus (nhs.uk/conditions/tinnitus)",
    checked: "04/12/2026",
  },
  {
    // 05/12 đêm: "móng chân cái có một vệt đen chạy dọc, trước giờ không có" — Mayo Clinic, Fingernails: Do's and don'ts (mục khi nào đi khám)
    id: "nail-streak",
    early: true,
    re: VN(/\b(móng (tay|chân)?( \S+){0,4} (vệt|sọc|đường|lằn) (đen|nâu|thâm)|(vệt|sọc|đường|lằn) (đen|nâu|thâm)( \S+){0,4} (móng|dưới móng)|móng (\S+ ){0,3}(đổi màu|chuyển màu|thâm đen|đen lại))\b/),
    a: "💅 **Vệt đen / nâu chạy dọc móng** (hoặc móng đổi màu cả móng) là thay đổi **nên đi khám** bác sĩ da liễu hoặc bác sĩ gia đình để xem nguyên nhân — nhất là vệt **mới xuất hiện**, rộng dần, đậm hơn, hoặc lan ra da quanh móng.\n• Đừng tự cạo, giũa mỏng móng để xem\n• Nếu nhớ có va đập, kẹt móng thì kể cho bác sĩ, chụp ảnh lại để so theo thời gian",
    src: "Mayo Clinic — Fingernails: Do's and don'ts for healthy nails",
    checked: "05/12/2026",
  },
  {
    id: "nail-ridges",
    early: true,
    re: VN(/\b(móng (tay|chân)?( \S+){0,4} (sọc|vằn|gờ|rãnh|đường kẻ|đường sọc|đường dọc|đường ngang)|(sọc|vằn|gờ|rãnh) (\S+ ){0,2}(trên |ở )?móng)\b/),
    a: "💅 **Móng có sọc / gờ dọc** (chạy từ gốc móng ra đầu móng) thường **vô hại** và rõ dần theo tuổi.\n• Rãnh **ngang** sâu trên móng có thể xuất hiện sau một đợt ốm, sẽ mọc ra dần\n• Móng có lỗ rỗ nhỏ, móng lõm như cái thìa, đầu ngón phình to với móng cong khum → nên đi khám\n🩺 Khám Da liễu khi: có **vệt sẫm màu dưới móng**, móng đổi màu / đổi hình không rõ lý do, dày lên hoặc mỏng đi, **bong khỏi da**, chảy máu, sưng đau quanh móng, móng không mọc, hoặc kèm triệu chứng khác.",
    src: "Mayo Clinic — Fingernails: Do's and don'ts for healthy nails; NHS (Anh) — Nail problems",
    checked: "04/12/2026",
  },
  {
    id: "thirst",
    early: true,
    re: VN(/\b((hay|cứ|luôn|rất) khát( nước)?|khát nước (\S+ ){0,2}(liên tục|hoài|suốt|mãi|cả ngày|nhiều)|uống (\S+ ){0,4}(vẫn|mà vẫn|cũng) (còn )?khát|(dậy|thức dậy|tỉnh dậy) (\S+ ){0,4}khát|khát (\S+ ){0,3}(ban đêm|về đêm|nửa đêm))\b/),
    a: "💧 **Hay khát nước** thường do cơ thể đang cần thêm nước: ra mồ hôi nhiều, ói / tiêu chảy, uống ít, uống nhiều rượu bia hay cà phê, ăn mặn / cay, sốt, mang thai.\n• Uống thêm nước, bớt rượu bia, cà phê xem có đỡ không\n• Để ý dấu hiệu mất nước: nước tiểu vàng sẫm, mùi nặng, tiểu ít, chóng mặt, mệt, khô miệng – môi – mắt\n• Có khi là **khô miệng** chứ không hẳn khát (rát miệng, đổi vị, khó nói / khó nuốt)\n🩺 Đi khám khi: đã uống nhiều nước **vài ngày** mà vẫn khát, **đi tiểu nhiều lần**, hoặc đang mang thai — bác sĩ sẽ kiểm tra tiểu đường, thiếu máu, tác dụng của thuốc đang dùng.",
    src: "NHS (Anh) — Excessive thirst (nhs.uk/conditions/thirst)",
    checked: "04/12/2026",
  },
];

/** Câu hỏi kiến thức sức khoẻ ("… có sao không", "ăn gì …", "nên …") → trả lời, không thì null. */
/** 21/10: mục "early" — câu trộn cảm xúc + triệu chứng ("đau bụng vì lo lắng") mà các lớp thẻ bệnh hay bắt sớm → trả lời trước. */
export function healthFactEarly(text0: string): string | null {
  const text = dropNegated(text0); // 06/12: bộ phủ định chung
  const n = ` ${normalizeVi(text)} `;
  const f = FACTS.find((x) => x.early && x.re.test(n));
  return f ? renderFact(f) : null;
}
/** 21/10: câu hỏi trúng một mục "first" (câu hỏi rất cụ thể — bị cảm có nên tắm, ngủ đủ mà vẫn mệt) → trả lời trước cả thẻ bệnh chung. */
export function healthFactFirst(text0: string): string | null {
  const text = dropNegated(text0);
  const n = ` ${normStrict(text, HEALTH)} `;
  return FACTS.some((x) => x.first && x.re.test(n)) ? healthFact(text) : null;
}
export function healthFact(text0: string): string | null {
  const text = dropNegated(text0);
  const n = ` ${normStrict(text, HEALTH)} `;
  const isQ = text.includes("?") || VN(/\b(có sao|có hại|có tốt|ăn gì|uống gì|nên|bao nhiêu|thế nào|làm sao|có nên|được không|không|là đủ|đủ chưa|bao lâu|mấy tiếng|mấy ly|có mập|có béo|tác dụng phụ)\b/).test(n);
  // 21/10 (QA V2 Q16): "mở quán cà phê cần bao nhiêu vốn" là chuyện kinh doanh — tên đồ uống không phải câu hỏi sức khoẻ.
  const biz = VN(/\b(mở quán|mở tiệm|kinh doanh|bao nhiêu vốn|vốn bao nhiêu|cần vốn|bán cà phê|quán cà phê của)\b/).test(n);
  const ok = (x: Fact) => (isQ || x.symptomReport) && x.re.test(n) && (!x.cue || (HEALTH_CUE.test(n) && !biz));
  //   (mục "first" là câu hỏi cụ thể hơn — "tim đập nhanh sau 3 ly cà phê" — được ưu tiên trước mục chung "cà phê")
  const f = FACTS.find((x) => x.first && ok(x)) ?? FACTS.find(ok);
  if (!f) return null;
  // 01/11 (vòng 22): số liệu trong mục chỉ áp cho một độ tuổi ("trẻ 5 tuổi ngủ bao nhiêu tiếng" — kho chỉ có từ tuổi teen 13)
  //   → nói rõ là chưa có số cho tuổi đó, không đưa số của người lớn như thể là câu trả lời.
  if (f.minAge) {
    const age = askedAge(n);
    if (age !== null && age < f.minAge)
      return `Lomi chỉ có số liệu ${f.topic} cho người **từ ${f.minAge} tuổi trở lên**, chưa có số chắc cho ${age > 0 ? `**${age} tuổi**` : "**trẻ nhỏ**"} nên Lomi không đoán đâu nha 🙏\nVới trẻ nhỏ, bạn hỏi bác sĩ nhi hoặc nhân viên y tế lúc khám định kỳ là chắc nhất 🩺`;
  }
  // hỏi SỐ BƯỚC mà mục chỉ có số phút → nói rõ trước, không đánh tráo con số
  if (f.id === "exercise" && /\bbuoc\b/.test(n)) return `Lomi chưa có con số **bước chân** chuẩn để nói chắc nha, chỉ có khuyến nghị theo **phút** như sau:\n\n${renderFact(f)}`;
  return renderFact(f);
}
function askedAge(n: string): number | null {
  const m = n.match(/\b(\d{1,2}) (tuoi|thang tuoi)\b/);
  if (m) return m[2] === "tuoi" ? Number(m[1]) : 0;
  return /\b(tre so sinh|so sinh|em be|tre nho|tre em|be mam non|mau giao|hoc sinh tieu hoc|tre \d)\b/.test(n) ? 0 : null;
}
function renderFact(f: Fact): string {
  return f.src
    ? `${f.a}\n\n📚 Nguồn: ${f.src}. Lomi đối chiếu ngày ${f.checked ?? "15/10/2026"}. Kiến thức tham khảo chung — có bệnh nền, đang mang thai hay cho trẻ nhỏ thì hỏi bác sĩ nha 🩺`
    : `${f.a}\n\n(Kiến thức phổ thông Lomi tổng hợp, **chưa gắn nguồn y khoa cụ thể** — có bệnh nền, đang mang thai hay cho trẻ nhỏ thì hỏi bác sĩ nha 🩺)`;
}

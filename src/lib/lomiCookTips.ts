// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiCookTips — 03/12 (AI tắt): mẹo bếp thường gặp (lỡ nêm mặn, phi hành không cháy, giữ rau thơm, cá đỡ tanh, đồ ăn để qua đêm,
// tủ lạnh mất điện…). Trước đây những câu này rơi xuống "Lomi chưa biết" hoặc bị hiểu lạc (lỡ nêm mặn → "bấm ↺ hoàn tác").
// Mỗi mẹo cần CẢ chủ đề (món / nguyên liệu) LẪN vấn đề (cách làm / lỗi / bảo quản) — một chữ "cá" hay "trứng" thôi không đủ.
// Nội dung là kiến thức nấu ăn phổ thông; phần an toàn thực phẩm theo mốc phổ biến (đồ dễ hỏng không để ngoài quá 2 giờ,
// tủ lạnh mất điện giữ lạnh khoảng 4 giờ nếu không mở cửa).
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { VN } from "@/lib/viMatch";

type Tip = { id: string; topic: RegExp; issue: RegExp; text: string; not?: RegExp };

const T = (id: string, topic: RegExp, issue: RegExp, text: string, not?: RegExp): Tip => ({ id, topic, issue, text, not });
// (04/12: món nói rõ CÁCH NẤU khác — "HẤP gà không bị khô" — thì mẹo của cách nấu kia trả lời, không phải mẹo thịt kho / cá chiên)
const OTHER_TECH = (keep: string) => VN(new RegExp(`\\b(${["hấp", "nướng", "chiên", "rán", "luộc", "xào", "kho", "ướp", "rã đông", "đông đá", "hầm", "ninh"].filter((w) => !keep.split("|").includes(w)).join("|")})\\b`));

const TIPS: Tip[] = [
  T("hotpot-veg", VN(/\b(lẩu chay|lẩu nấm)\b/), VN(/\b(chuẩn bị|cần (mua|gì)|mua (những )?gì|cho \d+ người|cho (bốn|năm|ba|sáu) người|bao nhiêu)\b/),
    "🍲 **Lẩu chay cho khoảng 4 người** chuẩn bị:\n• Nước dùng: 2–2,5 lít — hầm củ cải, cà rốt, bắp, su su, nấm khô 30–45 phút\n• Nấm các loại 500–700 g (kim châm, đùi gà, bào ngư, rơm), đậu hũ 2–3 bìa (chiên / non), tàu hũ ky\n• Rau 600–800 g (cải thảo, cải ngọt, rau muống, mồng tơi, tần ô), bắp, khoai môn\n• Bún / mì 600–800 g\n• Chấm: chao, nước tương ớt\n💡 Nêm muối, đường phèn, nước tương; nấm tươi và rau nhúng sau cùng."),
  T("banana-dessert", VN(/\b(chuối|chuối chín)\b/), VN(/\b(sữa chua|tráng miệng|món ngọt|ăn vặt)\b/),
    "🍌 **Tráng miệng chuối + sữa chua**: • **Ly sữa chua chuối**: chuối cắt lát + sữa chua + granola / hạt + chút mật ong • **Kem chuối sữa chua**: chuối cắt khoanh đông đá, dầm hoặc xay với sữa chua rồi để đông tiếp 1 tiếng • **Chuối nhúng sữa chua đông**: xiên chuối, nhúng sữa chua, lăn dừa nạo, để ngăn đá."),
  T("salty", VN(/\b(canh|súp|nồi|món|kho|thịt kho|cá kho|nước dùng|nước lèo|xào|đồ ăn)\b/), VN(/\b(lỡ (tay )?(nêm|cho|bỏ)|nêm (hơi |quá )?mặn|bị mặn|mặn quá (thì|phải|làm sao|cứu|rồi)|quá mặn (thì|rồi)|cứu sao|cứu thế nào|cân bằng vị)\b/),
    "🧂 **Lỡ nêm mặn** thì cứu vầy nè:\n• Món nước (canh, súp): thêm **nước lọc / nước dùng chưa nêm**, thêm rau củ (bí, khoai, cà chua) cho ngọt lại\n• Món kho: thêm **nước dừa**, trứng luộc, đậu hũ hoặc củ cải để \"chia\" bớt vị mặn, kho thêm chút\n• Một chút đường hoặc vị chua (chanh, cà chua) giúp vị bớt gắt\n• Mẹo bỏ vài lát khoai tây vào nấu chỉ đỡ chút ít, chủ yếu vẫn là pha loãng nha"),
  T("spicy", VN(/\b(canh|súp|nồi|món|sốt|nước sốt|lẩu)\b/), VN(/\b(cay quá|quá cay|lỡ (tay )?(cho|bỏ) (nhiều |quá nhiều )?(tiêu|ớt|sa tế)|nhiều tiêu quá|nhiều ớt quá)\b/),
    "🌶️ **Lỡ cho nhiều tiêu / ớt**:\n• Pha loãng thêm nước dùng, thêm rau củ hoặc nguyên liệu chính\n• Thêm chút **sữa tươi, kem, nước cốt dừa** (hợp món súp, cà ri) để dịu cay\n• Chút đường hoặc vị chua giúp cân lại\n• Tiêu nguyên hạt thì vớt bớt ra được"),
  T("fried-shallot", VN(/\b(hành phi|tỏi phi|phi hành|phi tỏi|hành khô|tép tỏi|củ tỏi)\b/), VN(/\b(giòn|cháy|đắng|vàng đều|không cháy|bị cháy|bị đắng|bị mềm|mềm)\b/),
    "🧅 **Phi hành / tỏi giòn mà không cháy, không đắng**:\n• Thái **mỏng đều**, để thật ráo nước\n• Cho vào chảo khi **dầu còn ấm** (dầu ngập hành), lửa vừa, đảo đều tay\n• Thấy **vàng nhạt** là vớt ngay — ra ngoài hành vẫn vàng thêm; để vàng đậm trong chảo là sẽ đắng\n• Trải lên giấy thấm dầu, để nguội rồi mới cho vào hũ kín"),
  T("herbs", VN(/\b(rau thơm|hành lá|ngò|rau mùi|húng|tía tô|rau|rau sống|xà lách|ngò rí)\b/), VN(/\b(bảo quản|giữ (được )?lâu|để lâu|giữ tươi|tươi lâu|héo|bị úng|úng|bị dập|cất)\b/),
    "🌿 **Giữ rau thơm, hành lá tươi lâu**:\n• Nhặt bỏ lá úng, **để thật ráo** (rửa rồi thì thấm khô hẳn)\n• Quấn **khăn giấy** rồi cho vào hộp kín / túi zip, để ngăn rau củ tủ lạnh\n• Hành lá, ngò: có thể **cắm gốc vào ly nước** để trong tủ, thay nước 2–3 ngày một lần\n• Húng quế không thích lạnh — cắm ly nước để ngoài chỗ mát"),
  T("boil-greens", VN(/\b(rau muống|rau|cải|bông cải|súp lơ|đậu que|rau lang)\b/), VN(/\b(luộc( \S+){0,4} (xanh|thâm|vàng|đen)|xanh mướt|giữ màu xanh|luộc sao|luộc thế nào|bị thâm|bị đen)\b/),
    "🥬 **Luộc rau xanh mướt**:\n• Nước **thật nhiều, sôi bùng**, thêm chút muối\n• Cho rau vào, **mở nắp**, đảo cho chín đều — rau vừa chín tới là vớt\n• Vớt ra thả ngay vào **thau nước đá / nước lạnh** cho rau giữ màu và giòn"),
  T("beef-stirfry", VN(/\b(thịt bò|bò xào)\b/), VN(/\b(dai|mềm|xào sao|xào thế nào|hợp không|xào với)\b/),
    "🥩 **Bò xào mềm**:\n• Thái **ngang thớ**, mỏng\n• Ướp chút nước mắm, tiêu, tỏi, **1 muỗng dầu ăn** (thêm chút bột năng càng mềm)\n• **Lửa lớn, xào nhanh** cho tái rồi trút ra; xào rau riêng rồi mới cho bò vào đảo lại\nBò xào hợp với rau cần, cần tây, hành tây, bông cải, giá, khổ qua."),
  T("braise", VN(/\b(thịt kho|kho thịt|kho tàu|cá kho|thịt bò|thịt)\b/), VN(/\b(khô|cứng|dai|bở|mềm|không mềm|khô quắt|săn)\b/),
    "🍖 **Thịt kho mềm mà không bở**:\n• Chọn **ba chỉ / nạc vai** (có chút mỡ), cắt miếng vừa\n• Ướp ít nhất 30 phút, thắng màu rồi đảo cho thịt săn\n• Kho bằng **nước dừa** ngập thịt, **lửa liu riu**, đậy hé nắp; thiếu nước thì thêm nước **nóng**, đừng thêm nước lạnh\n• Thịt khô quắt thường do lửa to, ít nước; bở là do kho quá lâu với thịt nạc", VN(/\b(hấp|nướng|chiên|rán|luộc|xào|ướp|rã đông|đông đá|hầm|ninh|màu|lên màu|thấm)\b/)),
  T("porridge", VN(/\b(cháo)\b/), VN(/\b(tỉ lệ|tỷ lệ|bao nhiêu nước|mấy nước|nồi cơm điện|nhừ|nhanh|mau|nhuyễn|loại gạo|gạo gì|gạo nào|bị khê|khê|người già|người lớn tuổi|cho bé)\b/),
    "🥣 **Nấu cháo nhừ nhanh**:\n• Vo gạo, **ngâm 1–2 tiếng** (hoặc vo xong để ngăn đá qua đêm) — hạt nở nhanh hơn\n• Có thể rang sơ gạo cho thơm, nước khoảng **8–10 phần nước : 1 phần gạo**\n• Nồi áp suất / nồi cơm điện chế độ cháo đỡ canh lửa; nấu bếp thì khuấy đều đáy cho khỏi khê\n• Người lớn tuổi, em bé: gạo tẻ thơm mềm, nấu loãng nhừ, có thể xay nhuyễn"),
  T("fish-stick", VN(/\b(cá|đậu hũ|đậu phụ)\b/), VN(/\b(dính chảo|bị dính|bể|nát|vỡ)\b/),
    "🐟 **Chiên cá không dính chảo, không nát**:\n• **Thấm thật khô** cá (có thể lăn qua chút bột năng / bột mì mỏng)\n• Làm nóng chảo trước, rồi mới cho dầu, đợi **dầu nóng** mới thả cá\n• **Đừng lật sớm** — mặt dưới vàng giòn thì cá tự tách khỏi chảo\n• Mẹo chà lát gừng lên mặt chảo nóng trước khi cho dầu cũng đỡ dính", OTHER_TECH("chiên|rán")),
  T("fishy", VN(/\b(cá|tôm|mực|hải sản|cá hấp|cá kho|cá chiên)\b/), VN(/\b(tanh|khử mùi|hết mùi|mùi tanh)\b/),
    "🐟 **Cá đỡ tanh**:\n• Chọn **cá tươi** (mắt trong, mang đỏ) — cá kém tươi thì gừng cũng khó cứu\n• Làm sạch **màng đen trong bụng**, máu, nhớt; chà muối hạt hoặc rửa nước muối loãng / giấm / chanh rồi xả lại\n• Ướp với gừng, sả, hành, chút rượu trắng\n• Hấp: hấp khi nồi **đã sôi mạnh**, lửa to, đừng mở nắp giữa chừng"),
  T("butter-sub", VN(/\b(bơ|bơ lạt|bơ thực vật)\b/), VN(/\b(thay|thay bằng|thay thế|không có bơ|dầu ăn)\b/),
    "🧈 **Thay bơ bằng dầu ăn khi làm bánh**:\n• Được với bánh **bông lan, muffin, bánh chuối** — dùng khoảng **3/4 lượng bơ** (100 g bơ ≈ 75–80 ml dầu)\n• Khó thay với bánh cần **đánh bông bơ** (cookie giòn, bơ đánh kem) hoặc bánh ngàn lớp — kết cấu sẽ khác\n• Dầu không mùi (dầu hướng dương, dầu đậu nành) đỡ át vị bánh"),
  T("flour-sub", VN(/\b(bột bắp|bột ngô|bột năng|bột mì|bột gạo)\b/), VN(/\b(thay|thay bằng|thay thế|thay được)\b/),
    "🌾 **Thay bột trong làm bánh**: bột bắp / bột năng **không thay hẳn bột mì** được vì không có gluten để giữ khung bánh. Thường chỉ thay **một phần (khoảng 1/4)** bột mì bằng bột bắp — bánh quy sẽ xốp, mềm hơn. Thay toàn bộ thì bánh dễ vụn, không lên."),
  T("cake-fall", VN(/\b(bánh bông lan|bông lan|bánh gato|bánh chiffon|bánh)\b/), VN(/\b(xẹp|lún|bị sụp|không nở|không phồng)\b/),
    "🍰 **Bánh bông lan bị xẹp** thường do:\n• **Mở lò sớm** trong 2/3 thời gian đầu\n• Lò chưa đủ nóng hoặc quá nóng (bánh phồng nhanh rồi sụp)\n• Đánh trứng chưa tới hoặc **trộn bột quá tay** làm vỡ bọt khí\n• Bánh **chưa chín** ruột — thử bằng tăm, tăm khô mới lấy ra; bánh chiffon nên úp ngược khuôn khi nguội"),
  T("flan", VN(/\b(flan|bánh flan|caramen|bánh caramen)\b/), VN(/\b(rỗ|bị rỗ|lỗ|không mịn|mịn)\b/),
    "🍮 **Flan mịn không rỗ**:\n• Khuấy nhẹ, **đừng đánh nổi bọt**; lọc hỗn hợp qua rây, vớt bọt trên mặt\n• Hấp **lửa nhỏ**, quấn khăn nắp nồi (hoặc hé nắp) để hơi nước không nhỏ xuống\n• Nước hấp chỉ lăn tăn, không sôi sùng sục — nóng quá là mặt bánh rỗ"),
  T("egg", VN(/\b(trứng)\b/), VN(/\b(lòng đào|luộc( \S+){0,3} (bao lâu|mấy phút)|chín tới|luộc sao)\b/),
    "🥚 **Luộc trứng** (trứng gà cỡ vừa, thả vào nước **đã sôi**):\n• **6–7 phút**: lòng đỏ đào, sánh\n• **9–10 phút**: lòng đỏ vừa chín, còn ẩm\n• **11–12 phút**: chín kỹ\nVớt ra ngâm nước lạnh cho dễ bóc. Trứng lòng đào nên dùng trứng tươi; bà bầu, trẻ nhỏ, người lớn tuổi nên ăn chín kỹ."),
  T("peanut", VN(/\b(đậu phộng|lạc|mè|vừng|hạt điều)\b/), VN(/\b(rang|giòn|cháy|bong vỏ|tróc vỏ)\b/),
    "🥜 **Rang đậu phộng giòn đều, không cháy**:\n• Chảo khô (hoặc rang cùng muối hạt), **lửa nhỏ**, đảo liên tục\n• Nghe lách tách, hạt thơm và vàng nhẹ bên trong là tắt bếp — để trong chảo nóng thêm chút\n• **Để nguội hẳn** mới giòn; muốn giữ vỏ lụa thì đừng rửa nước trước khi rang"),
  T("honey", VN(/\b(mật ong)\b/), VN(/\b(đặc|kết tinh|đóng đường|lắng|lên men|sủi|bọt|chua|hư|hỏng|để lâu|thật giả|phân biệt)\b/),
    "🍯 **Mật ong**:\n• **Đặc lại / kết tinh** (lợn cợn như đường) là bình thường, không phải hư — ngâm hũ trong nước ấm (dưới 40°C) cho tan\n• **Lên men**: có bọt sủi, mùi chua như rượu, nắp phồng — thường do mật loãng, lẫn nước; không nên dùng nữa\n• Đậy kín, để chỗ khô mát, dùng muỗng khô\n• Trẻ **dưới 1 tuổi** không được ăn mật ong"),
  T("leftover", VN(/\b(cơm|đồ ăn|thức ăn|khoai|khoai lang|canh|thịt|cá|đồ ăn thừa)\b/), VN(/\b(qua đêm|để ngoài|để lâu|để từ hôm qua|để từ tối qua)\b/),
    "🍱 **Đồ ăn để qua đêm**:\n• Đồ đã nấu (cơm, thịt, canh, khoai) **để ngoài nhiệt độ phòng quá 2 giờ** thì vi khuẩn dễ sinh độc tố — hâm lại cũng không hết, nên bỏ\n• Muốn để dành: để nguội bớt rồi **cất tủ lạnh trong vòng 2 giờ**, ăn trong 1–2 ngày, hâm nóng kỹ\n• Có mùi lạ, chua, nhớt → bỏ, đừng tiếc", VN(/\b(ướp|rã đông|rã đá|đông đá)\b/)),
  T("refreeze", VN(/\b(đồ đông lạnh|tủ đông|ngăn đá|thịt|cá|đồ ăn)\b/), VN(/\b(rã đông|rã đá|cấp đông lại|đông lại)\b/),
    "❄️ **Rã đông rồi cấp đông lại được không?**\n• Rã đông **trong tủ mát** và còn lạnh → cấp đông lại được (thịt sẽ kém ngon hơn chút)\n• Rã đông **ngoài nhiệt độ phòng / ngâm nước** → nên **nấu chín** rồi mới cấp đông lại\n• Lần sau chia nhỏ từng phần trước khi cấp đông, dùng tới đâu rã tới đó", /^(?!.*\blai\b)/),
  T("outage", VN(/\b(tủ lạnh|tủ đông)\b/), VN(/\b(mất điện|cúp điện|hư|hỏng)\b/),
    "🔌 **Tủ lạnh mất điện**:\n• **Đừng mở cửa tủ** — tủ mát giữ lạnh được khoảng **4 giờ**, ngăn đá đầy giữ được lâu hơn nhiều (khoảng 1–2 ngày)\n• Mất điện **quá 4 giờ**: bỏ thịt, cá, hải sản, sữa, đồ ăn đã nấu, trứng đã luộc trong ngăn mát\n• Thường giữ được: rau củ quả nguyên, bơ, phô mai cứng, nước chấm\n• Ngăn đá: đồ còn đá cứng / còn lạnh buốt thì cấp đông lại được\nKhông chắc thì bỏ — đừng nếm thử để kiểm tra."),
  T("coconut-water", VN(/\b(nước dừa|dừa)\b/), VN(/\b(chua|lên men|sủi|có mùi|để lâu|uống được không)\b/),
    "🥥 **Nước dừa bị chua** là đã lên men — **không nên uống**, dễ đau bụng. Nước dừa tươi nên uống trong ngày; để tủ lạnh tối đa 1–2 ngày."),
  T("coconut-milk", VN(/\b(nước cốt dừa|cốt dừa)\b/), VN(/\b(tách|tách lớp|tách dầu|vón|lợn cợn)\b/),
    "🥥 **Nước cốt dừa bị tách lớp**: thường do **đun sôi mạnh**. Hạ lửa nhỏ, khuấy đều; có thể thêm chút **bột năng hoà nước lạnh** để kết lại. Lần sau cho cốt dừa vào cuối, lửa nhỏ, không đun sôi lâu."),
  T("rice-paper", VN(/\b(bánh tráng|gỏi cuốn|cuốn)\b/), VN(/\b(mềm nhũn|nhũn|rách|bị rách|dính|bị mềm|khô cứng)\b/),
    "🥢 **Cuốn gỏi không rách, không nhũn**:\n• Nhúng bánh tráng **thật nhanh** qua nước (hoặc lau ướt bằng khăn), đừng ngâm\n• Nhân để **ráo nước**, cuốn chặt tay\n• Cuốn xong để trên đĩa khô, đừng xếp chồng sát nhau; phủ khăn ẩm nếu chưa ăn liền"),
  T("banh-xeo", VN(/\b(bánh xèo|bánh khọt)\b/), VN(/\b(giòn|bị mềm|mềm|ỉu|không giòn)\b/),
    "🥞 **Bánh xèo giòn lâu**:\n• Bột gạo pha thêm chút **bột năng / bột chiên giòn**, nước cốt dừa, để bột nghỉ 30 phút\n• Chảo **thật nóng**, đủ dầu, **đổ mỏng**, chiên lửa vừa lâu hơn chút cho khô giòn\n• Bánh chín để trên rổ / vỉ cho thoát hơi, đừng chồng lên nhau"),
  T("noodle", VN(/\b(mì gói|mì tôm|mì ăn liền)\b/), VN(/\b(bớt mặn|đỡ mặn|ít mặn|lành mạnh|đỡ hại|bớt hại|chế biến|biến tấu|món gì|làm gì|nhàm|đỡ ngán)\b/),
    "🍜 **Biến tấu mì gói**:\n• **Mì xào**: trụng mì, xào với trứng, rau cải, xúc xích / thịt\n• **Mì trộn**: dùng gói gia vị + chút sa tế, hành phi, trứng ốp la\n• **Mì nấu** kèm trứng, nấm, rau, đậu hũ cho đủ chất\n• Mì gói nhiều muối — nên bớt gói gia vị, ăn kèm rau"),
  T("yogurt", VN(/\b(sữa chua)\b/), VN(/\b(chế biến|làm món|món gì|tận dụng|ướp|làm sốt|nước sốt)\b/),
    "🥛 **Tận dụng sữa chua không đường**:\n• **Sốt salad**: sữa chua + nước cốt chanh + tỏi băm + chút mật ong, muối, tiêu\n• **Ướp gà / thịt** 2–4 tiếng trong tủ lạnh cho mềm thịt\n• Sinh tố trái cây, sữa chua trái cây + yến mạch\n• Thay một phần kem / sữa khi làm bánh"),
  T("milk-marinade", VN(/\b(gà|thịt gà|thịt)\b/), VN(/\b(ướp (\S+ ){0,2}sữa|sữa tươi|sữa chua)\b/),
    "🍗 **Ướp gà bằng sữa tươi / sữa chua**: được nha — sữa giúp thịt mềm và đỡ mùi. Ngâm **2–4 tiếng (tối đa qua đêm) trong tủ lạnh**, thêm muối, tỏi, tiêu, rồi để ráo trước khi nướng / chiên."),
  T("dressing", VN(/\b(sốt salad|nước sốt|sốt trộn|salad|xà lách trộn)\b/), VN(/\b(không (dùng|có|cần) mayonnaise|thay mayonnaise|không mayonnaise|kiểu khác|cách làm|làm sao)\b/),
    "🥗 **Sốt trộn salad không cần mayonnaise**:\n• **Dầu giấm**: 3 phần dầu ô liu / dầu ăn + 1 phần giấm hoặc nước cốt chanh + chút mù tạt, mật ong, muối, tiêu\n• **Sốt mè rang**: mè rang giã + nước tương + giấm + đường + chút dầu mè\n• **Sốt sữa chua**: sữa chua không đường + chanh + tỏi + mật ong"),
  T("orange-peel", VN(/\b(vỏ cam|vỏ quýt|vỏ bưởi|vỏ chanh)\b/), VN(/\b(tận dụng|làm món|làm gì|làm mứt|thức uống|làm trà)\b/),
    "🍊 **Tận dụng vỏ cam**: rửa thật sạch (chọn cam ít thuốc), bỏ bớt phần cùi trắng cho đỡ đắng.\n• **Mứt vỏ cam**: luộc qua 2–3 nước cho bớt đắng, sên với đường\n• **Trà vỏ cam**: vỏ phơi / sấy khô hãm với trà hoặc mật ong\n• Bào vỏ (zest) cho vào bánh, nước sốt, trà"),
  T("peach-tea", VN(/\b(trà đào|trà vải|trà chanh)\b/), VN(/\b(pha|cách làm|tại nhà|không cần siro|không có siro)\b/),
    "🍑 **Trà đào tại nhà không cần siro chai**:\n• Đào (tươi hoặc đào ngâm) cắt miếng, nấu với **đường phèn + chút nước** khoảng 10 phút thành siro\n• Pha trà đen (hoặc trà túi lọc) đậm, để nguội\n• Ly: đá + trà + siro đào + vài miếng đào, thêm lát chanh / sả nếu thích"),
  T("chay-meal", VN(/\b(chay|bữa chay|món chay|ăn chay)\b/), VN(/\b(đủ chất|ít nguyên liệu|dễ làm|người mới|bữa)\b/),
    "🥦 **Bữa chay đủ chất, ít nguyên liệu**: nhớ đủ 3 nhóm — **đạm** (đậu hũ, đậu các loại, nấm, trứng nếu ăn chay có trứng), **tinh bột** (cơm gạo lứt, khoai), **rau củ**.\nVí dụ một bữa: đậu hũ sốt cà chua + canh nấm rau cải + cơm, tráng miệng trái cây. Chú ý thêm mè, đậu phộng cho chất béo tốt."),
  T("com-chay", VN(/\b(cơm cháy)\b/), VN(/\b(cách làm|làm sao|cơm nguội|tại nhà)\b/),
    "🍘 **Cơm cháy từ cơm nguội**:\n• Trộn cơm với chút muối, dầu; **ép mỏng, chặt tay** lên khay\n• Phơi nắng / sấy (hoặc nướng 100–120°C) đến **khô cứng**\n• Bẻ miếng, chiên dầu nóng đến vàng phồng, để ráo\n• Rưới mỡ hành + chà bông / ruốc là thành cơm cháy chà bông"),
  T("garlic-bread", VN(/\b(bánh mì bơ tỏi|bánh mì nướng)\b/), VN(/\b(nồi chiên|cách làm|làm sao)\b/),
    "🍞 **Bánh mì bơ tỏi bằng nồi chiên không dầu**:\n• Trộn bơ mềm + tỏi băm + mùi tây / hành lá + chút đường, muối\n• Cắt bánh mì, phết đều sốt bơ tỏi\n• Nồi chiên **160–170°C khoảng 5–7 phút**, xem vàng giòn là được"),
  // ── đợt 9 (03/12, dev_b24 Claude tự viết) ──
  T("steamed-egg", VN(/\b(trứng hấp|hấp trứng|chawanmushi)\b/), VN(/\b(mịn|mềm|rỗ|không rỗ|kiểu nhật|như nhà hàng|cách làm|làm sao)\b/),
    "🥚 **Trứng hấp mềm mịn (kiểu Nhật)**:\n• Tỉ lệ khoảng **1 trứng : 150 ml nước dùng** (nước dùng nguội), thêm chút nước tương, muối\n• Đánh nhẹ cho tan, **đừng đánh nổi bọt**, lọc qua rây\n• Đậy chén bằng màng bọc / đĩa nhỏ, hấp **lửa nhỏ 12–15 phút** (hé nắp nồi), lắc nhẹ thấy rung như thạch là được"),
  T("corn", VN(/\b(bắp|ngô)\b/), VN(/\b(luộc|hấp)( \S+){0,4} (bao lâu|ngọt|khô|ngon|mềm|dẻo)|luộc sao\b/),
    "🌽 **Luộc bắp ngọt, không khô**: để lại 1–2 lớp vỏ lụa trong, cho bắp vào khi **nước đã sôi**, thêm chút muối (vài lát lá dứa nếu thích); bắp ngọt luộc **10–15 phút**, bắp nếp 20–25 phút. Vớt ra ngay, đừng ngâm lâu trong nồi. Muốn giữ ẩm thì bọc khăn hoặc để lại vỏ."),
  T("lotus", VN(/\b(hạt sen|sen khô|đậu xanh|đậu đỏ|đậu đen|hạt|đậu nành)\b/), VN(/\b(ngâm( \S+){0,3} (bao lâu|mấy tiếng|bao nhiêu)|ngâm trước)\b/),
    "🫘 **Ngâm hạt trước khi nấu / làm sữa hạt**:\n• Hạt sen khô: ngâm **2–4 tiếng** (hoặc qua đêm trong tủ lạnh), bỏ tim sen cho đỡ đắng\n• Đậu đỏ, đậu đen, đậu nành: **6–8 tiếng / qua đêm**\n• Đậu xanh cà vỏ: **1–2 tiếng**\nNgâm xong đổ nước ngâm, rửa lại rồi mới nấu / xay."),
  T("stew-wine", VN(/\b(bò sốt vang|bò kho|sốt vang|bò hầm)\b/), VN(/\b(không (có |dùng |cần )?(rượu|vang)|thay (rượu|vang)|thay bằng gì|không rượu)\b/),
    "🍷 **Bò sốt vang / bò kho không dùng rượu**: thay rượu vang bằng **nước ép nho đỏ** (hoặc nước ép lựu) pha chút giấm / nước cốt chanh để có vị chua nhẹ, thêm cà chua, cà rốt, hoa hồi, quế. Ướp bò với chút nước ép + tỏi + tiêu, hầm lửa nhỏ 1–1,5 tiếng là mềm."),
  T("bao", VN(/\b(bánh bao|màn thầu)\b/), VN(/\b(xẹp|nhăn|teo|không nở|bị chai|bị vàng)\b/),
    "🥟 **Bánh bao hấp bị xẹp, nhăn mặt** thường do:\n• Bột **ủ quá lâu** (quá nở) hoặc ủ chưa đủ\n• Hấp xong **mở nắp ngay** — nên tắt bếp, đợi 3–5 phút rồi hé nắp từ từ\n• Lửa quá to, hơi nước nhỏ giọt xuống mặt bánh — quấn khăn nắp nồi\n• Nước hấp chưa sôi đã cho bánh vào"),
  T("mungbean", VN(/\b(chè đậu xanh|đậu xanh|chè đậu|đậu)\b/), VN(/\b(nát|không nát|còn nguyên|nguyên hạt|bị bể|bể hạt)\b/),
    "🫘 **Chè đậu xanh không nát hạt**: dùng đậu xanh **còn vỏ / nguyên hạt**, ngâm 1–2 tiếng; nấu lửa vừa đến khi hạt vừa mềm (bấm thử), **cho đường ở cuối** và để lửa nhỏ, khuấy nhẹ — đường cho sớm, khuấy mạnh là hạt bể."),
  T("banana", VN(/\b(chuối)\b/), VN(/\b(chín (quá|nẫu|đen)|đen vỏ|tận dụng|làm gì|làm món|khỏi phí|sắp hư)\b/),
    "🍌 **Chuối chín quá** càng ngọt, làm được:\n• **Bánh chuối nướng / hấp**, bánh chuối chiên\n• **Sinh tố**, kem chuối (cắt khúc để ngăn đá rồi xay)\n• Pancake chuối (chuối nghiền + trứng / bột yến mạch)\n• Trộn vào yến mạch ăn sáng"),
  T("yogurt-make", VN(/\b(sữa chua|yaourt|da ua)\b/), VN(/\b(làm (sữa chua|tại nhà)|ủ|sữa đặc|cách làm|làm bằng)\b/),
    "🥛 **Sữa chua nhà làm (sữa đặc + sữa tươi)**: khoảng **1 lon sữa đặc + 3 lon sữa tươi không đường (hoặc 2 sữa tươi + 1 nước sôi)**, hâm ấm (~40°C, nhúng ngón tay thấy ấm), khuấy với **1 hũ sữa chua cái**; rót hũ, ủ ấm **6–8 tiếng** (thùng xốp + nước ấm, nồi cơm chế độ giữ ấm) tới khi đông, rồi cất tủ lạnh. Dụng cụ tráng nước sôi cho sạch."),
  T("tomato-peel", VN(/\b(cà chua)\b/), VN(/\b(bóc vỏ|lột vỏ|bỏ vỏ|tróc vỏ)\b/),
    "🍅 **Bóc vỏ cà chua nhanh**: khứa nhẹ chữ thập ở đáy, nhúng **nước sôi 20–30 giây** rồi thả ngay vào nước lạnh — vỏ tự bong, lấy tay tuột ra là xong."),
  T("glaze", VN(/\b(sườn rim|rim sườn|sườn ram|thịt rim|tôm rim|rim)\b/), VN(/\b(màu|bóng|đẹp|cháy|khét|đắng)\b/),
    "🍖 **Rim sườn màu đẹp, không cháy**: thắng nước màu nhẹ (đường vàng cánh gián thì tắt), hoặc dùng nước màu dừa; sườn chiên / áp chảo sơ cho săn trước. Rim **lửa nhỏ**, đảo đều, **cho đường + nước mắm ở cuối** và rim tới khi sệt bóng — đường cho sớm, lửa to là cháy đắng."),
  T("eggless", VN(/\b(pancake|bánh kếp|bánh rán|bánh)\b/), VN(/\b(không (dùng |có |cần )?trứng|hết trứng|thay trứng|không trứng)\b/),
    "🥞 **Pancake không trứng**: 1 chén bột mì + 1 muỗng cà phê bột nở + chút muối, đường + **3/4 chén sữa** + 2 muỗng dầu ăn; thay trứng bằng **1/2 quả chuối nghiền** hoặc 3 muỗng sữa chua. Để bột nghỉ 5 phút, chiên chảo chống dính lửa vừa."),
  T("stirfry-greens", VN(/\b(rau muống|rau|cải|giá|bông cải|đậu que)\b/), VN(/\b(xào( \S+){0,4} (giòn|xanh|thâm|nhũn|ra nước)|xào sao)\b/),
    "🥬 **Rau xào xanh giòn**: rửa rồi **để thật ráo**; có thể chần rau 30 giây rồi thả nước đá; xào **chảo nóng già, lửa lớn**, phi tỏi xong cho rau vào đảo nhanh, nêm cuối, xào chín tới là tắt — xào lâu, đậy nắp là rau thâm, ra nước."),
  T("fried-rice", VN(/\b(cơm nguội|cơm chiên|cơm để tủ lạnh|cơm)\b/), VN(/\b(mấy ngày|bao lâu|ba ngày|3 ngày|còn (dùng|ăn|chiên) được|để tủ lạnh)\b/),
    "🍚 **Cơm nguội trong tủ lạnh**: cất tủ lạnh **trong vòng 1–2 giờ** sau khi nấu thì dùng được khoảng **1 ngày** (tối đa 2 ngày nếu tủ đủ lạnh) — chiên lại cho thật nóng. Để tới **3 ngày** thì không nên dùng nữa, nhất là cơm từng để ngoài lâu. Cơm có mùi chua, nhớt → bỏ."),
  T("creamless", VN(/\b(súp|soup|cháo bí|bí đỏ|súp bí)\b/), VN(/\b(không (có |dùng |cần )?kem|béo mà|thay kem|không kem)\b/),
    "🎃 **Súp bí đỏ béo mà không cần kem tươi**: nấu bí với hành tây xào bơ / dầu, thêm **khoai tây** (cho sánh), xay nhuyễn rồi thêm **sữa tươi hoặc nước cốt dừa**; rắc hạt bí rang. Có thể thêm chút phô mai hoặc sữa chua không đường khi múc ra."),
  T("banh-cuon", VN(/\b(bánh cuốn|bánh ướt|bánh tráng)\b/), VN(/\b(dính|dính vào nhau|bị dính)\b/),
    "🥢 **Bánh cuốn không dính vào nhau**: phết lớp **dầu mỏng (dầu hành)** lên đĩa / mặt bánh trước khi xếp; tráng xong để bánh **nguội bớt** trên đĩa thoa dầu rồi mới cuốn, đừng chồng bánh còn nóng. Bột pha thêm chút bột năng cho dai, đỡ dính."),
  T("sweet-potato", VN(/\b(khoai lang|khoai lang mật|khoai)\b/), VN(/\b(nướng( \S+){0,4} (chảy mật|mật|ngon|dẻo)|chảy mật)\b/),
    "🍠 **Nướng khoai lang chảy mật**: chọn **khoai lang mật** (để vài ngày sau khi mua cho ngọt hơn), rửa sạch để nguyên vỏ; nướng lò / nồi chiên **180–200°C khoảng 45–60 phút** (lật giữa chừng) — nướng lâu ở nhiệt vừa thì tinh bột chuyển thành đường và chảy mật."),
  T("celery", VN(/\b(cần tây|nước ép|nước ép cần tây|cải bó xôi|rau má)\b/), VN(/\b(khó uống|dễ uống|pha với|kết hợp|ép với|đắng|hăng)\b/),
    "🥤 **Nước ép cần tây dễ uống hơn**: ép chung với **táo xanh, dứa, dưa leo, cam** hoặc chút gừng, chanh; uống ngay khi vừa ép, có thể thêm đá. Người đang uống thuốc huyết áp / chống đông nên hỏi bác sĩ trước khi uống nhiều mỗi ngày."),
  T("meatball", VN(/\b(thịt viên|xíu mại|bò viên|thịt băm)\b/), VN(/\b(khô|cứng|bở|vỡ|không mềm|mềm)\b/),
    "🍡 **Thịt viên mềm, không khô**: chọn thịt có chút mỡ (nạc vai), trộn **bánh mì ngâm sữa** hoặc chút bột năng + trứng + hành; quết / nhồi kỹ cho dẻo; áp chảo sơ cho săn rồi **om lửa nhỏ** trong sốt cà, đậy nắp — đun sôi mạnh lâu là viên cứng."),
  // (03/12 đợt 10)
  T("fluffy-egg", VN(/\b(trứng chiên|chiên trứng|trứng rán|rán trứng|trứng tráng|tráng trứng|ốp la)\b/), VN(/\b(phồng|xốp|bông|mềm|không (bị )?khô|bị khô|bị dai|dai)\b/),
    "🍳 **Trứng chiên phồng, mềm**: đánh trứng thật kỹ cho nổi bọt, thêm **1–2 thìa nước hoặc sữa** cho mỗi 2 trứng (thêm chút bột năng nếu muốn xốp lâu); dầu vừa đủ, **chảo nóng rồi hạ lửa vừa**, đổ vào để yên cho phồng, đậy nắp 1 phút; lật một lần, tắt bếp khi mặt còn hơi ướt — để lửa to lâu là trứng dai, khô."),
  T("milk-porridge", VN(/\b(cháo|súp|yến mạch)\b/), VN(/\b(sữa (tươi|đặc|bò)?|bằng sữa)\b/),
    "🥛 **Nấu cháo với sữa** được nha: nấu gạo với nước cho nở mềm trước, **cho sữa tươi vào cuối**, đun lửa nhỏ, khuấy đều vài phút (đừng để sôi mạnh lâu — sữa dễ trào, khét đáy và tách váng). Nấu hoàn toàn bằng sữa từ đầu thì dễ cháy đáy, phải khuấy liên tục. Cháo cho bé dưới 1 tuổi thì hỏi bác sĩ / dùng sữa bé đang uống."),
  T("no-blender", VN(/\b(kem|sinh tố|kem chuối|kem trái cây|smoothie)\b/), VN(/\b(không có máy xay|không dùng máy xay|không cần máy xay|không có máy|hết máy xay|máy xay hư)\b/),
    "🍌 **Làm kem trái cây không cần máy xay**: chuối (hoặc xoài, bơ) chín kỹ, **dầm thật nhuyễn bằng nĩa / chày**, trộn chút sữa đặc hoặc sữa chua, cho vào hộp kín đông đá; **cứ 30–45 phút lấy ra cào xới bằng nĩa** 3–4 lần cho kem mịn, không đóng đá cục. Sinh tố thì dầm nhuyễn rồi lắc với sữa + đá trong bình kín."),
  T("veg-broth", VN(/\b(lẩu chay|lẩu nấm|nước dùng chay|nước lèo chay|canh chay|lẩu)\b/), VN(/\b(không (có |dùng |cần )?(xương|nước hầm|nước dùng)|không hầm xương|thay xương|chay)\b/),
    "🍄 **Nước dùng không xương** vẫn ngọt: hầm **củ cải trắng, cà rốt, bắp (ngô), su su, hành tây** 30–45 phút; thêm **nấm khô (nấm hương, nấm đông cô) ngâm lấy cả nước**, vài lát táo / lê cho ngọt thanh; nêm muối, đường phèn, nước tương. Nấm tươi cho vào sau cùng để giữ giòn."),
  T("stale-bread", VN(/\b(bánh mì)\b/), VN(/\b(mềm ỉu|ỉu|bị mềm|hết giòn|giòn lại|cứng|để qua (ngày|đêm)|cũ|bị khô|khô|để lâu|mấy hôm)\b/),
    "🥖 **Bánh mì cũ, cứng**: phun chút nước rồi nướng lại 3–5 phút là giòn như mới; hoặc làm **bánh mì nướng bơ tỏi / bơ đường**, **cắt hạt lựu chiên giòn** ăn với súp, **xay làm bột chiên xù**, hay ngâm trứng sữa áp chảo (bánh mì nướng kiểu Pháp). Bánh có đốm mốc thì bỏ cả ổ, đừng cắt bỏ phần mốc rồi ăn."),
  T("burnt-pot", VN(/\b(nồi|chảo|thịt kho|cá kho|cơm|canh|cháo|món)\b/), VN(/\b(cháy (khét )?đáy|bị khét|khét đáy|cháy khét|bị cháy)\b/),
    "🔥 **Món bị cháy đáy**: tắt bếp ngay, **đừng khuấy**, múc phần bên trên sang nồi khác (đừng vét đáy); nếm thử — còn mùi khét nhẹ thì thả vài lát hành tây / khoai tây, đun lại vài phút cho hút bớt mùi. Khét nặng, đắng thì nên bỏ. Nồi cháy: ngâm nước + baking soda (hoặc giấm) rồi đun sôi, chà nhẹ."),
  T("lowsugar-bake", VN(/\b(bánh quy|bánh bông lan|bánh nướng|cookie|bánh)\b/), VN(/\b(ít đường|giảm đường|không đường|bớt ngọt|ít ngọt)\b/),
    "🍪 **Bánh ít đường**: giảm đường còn ~1/2–2/3 công thức vẫn lên ổn; bù vị ngọt bằng **chuối chín nghiền, chà là, nho khô**, thêm quế / vani cho thơm; dùng bột yến mạch / bột nguyên cám cho giòn bùi. Bớt đường thì bánh nhạt màu và mau khô hơn — nướng ngắn hơn vài phút. Người bị tiểu đường thì vẫn nên ăn lượng ít, hỏi bác sĩ về lượng tinh bột."),
  T("avocado-sauce", VN(/\b(bơ chín|trái bơ|quả bơ)\b/), VN(/\b(sốt|nước sốt|mì ý|pasta|spaghetti)\b/),
    "🥑 **Sốt bơ cho mì Ý** được nha: dầm / xay 1 trái bơ chín với tỏi, nước cốt chanh, dầu ô liu, muối tiêu (thêm phô mai, húng quế nếu có); **trộn với mì vừa luộc** + chút nước luộc mì cho sánh. Đừng đun sốt bơ (bị đắng) và ăn liền cho khỏi thâm."),
  T("sticky-rice", VN(/\b(xôi|nếp)\b/), VN(/\b(sượng|bị sống|không chín|cứng|khô)\b/),
    "🍚 **Xôi không sượng**: **ngâm nếp 4–6 tiếng** (đậu xanh ngâm riêng), để ráo; hấp lửa lớn khi nồi đã sôi mạnh, giữa chừng **rưới chút nước muối / vẩy nước và đảo đều**. Xôi đã sượng: rưới thêm ít nước nóng, trộn đều, hấp tiếp 10–15 phút."),
  T("airfryer-nuts", VN(/\b(hạt điều|đậu phộng|lạc|hạt|óc chó|hạnh nhân)\b/), VN(/\b(nồi chiên không dầu|lò nướng|air fryer)\b/),
    "🥜 **Rang hạt bằng nồi chiên không dầu** được: trải một lớp mỏng, **140–160°C khoảng 8–12 phút**, cứ 3–4 phút lắc giỏ một lần; hạt nhỏ dễ bay nên có thể đậy bằng lá nhôm có đục lỗ. Lấy ra hạt còn hơi mềm, nguội sẽ giòn — đừng để quá vì cháy rất nhanh ở phút cuối."),
  // 05/12 (bộ GPT-3601–3900 đợt 2): "nước chấm chay ăn với rau luộc" — trước trượt hết vì mẹo nước chấm chỉ có nước mắm
  T("dip-chay", VN(/\b(nước chấm|nước tương chấm|tương chấm|nước mắm)\b/), VN(/\b(chay|không (dùng |có )?(nước )?mắm|người ăn chay)\b/),
    "🥢 **Nước chấm chay** (chấm rau luộc, đậu hũ, gỏi cuốn):\n• **Nước tương chua ngọt**: 2 muỗng nước tương + 1 muỗng đường + 1 muỗng nước cốt chanh (hoặc giấm) + 3–4 muỗng nước ấm, khuấy tan đường rồi thêm ớt băm\n• **Kho quẹt chay**: nước tương + đường thắng sệt với chút tiêu, ớt — chấm rau luộc rất hợp\n• Có **nước mắm chay** bán sẵn thì pha y như nước mắm thường\n💡 Nếm lại rồi chỉnh chua / ngọt / mặn theo khẩu vị nhà mình."),
  T("nuoc-cham", VN(/^(?!.*\b(chiên|kho|rim|xào|nướng|đậu phộng|tương|sốt) nước mắm|.*\b(đậu phộng|tương đen|bơ đậu)\b).*\b(nước mắm chua ngọt|nước chấm|mắm nêm|pha nước mắm|nước mắm pha|nước mắm)\b/), VN(/\b(chua ngọt|pha|tỉ lệ|chấm (gỏi|bánh|bún|thịt|chả|nem))\b/),
    "🥢 **Nước mắm chua ngọt** (chấm gỏi cuốn, bánh ướt, bún): tỉ lệ dễ nhớ **1 mắm : 1 đường : 1 chanh (hoặc giấm) : 3–4 nước ấm**; khuấy tan đường rồi mới cho tỏi ớt băm để nổi đẹp. Mắm nêm: mắm nêm lọc + đường + nước thơm (dứa) xay + tỏi ớt, khuấy đều; nếm lại theo khẩu vị nhà mình."),
  // (03/12 đợt 11)
  T("corn-milk", VN(/\b(sữa bắp|sữa ngô)\b/), VN(/\b(cách làm|làm|nấu|máy xay|xay)\b/),
    "🌽 **Sữa bắp tại nhà** (máy xay yếu vẫn làm được): bào hoặc cắt sát hạt bắp, **luộc lõi bắp lấy nước** cho ngọt; xay hạt từng mẻ nhỏ với nước luộc, xay lâu hơn chút rồi **lọc qua rây / khăn mỏng 2 lần**; nấu lửa nhỏ, khuấy đều 10–15 phút, thêm đường, chút muối, sữa đặc hoặc nước cốt dừa tuỳ thích. Không có máy xay: bào hạt thật nhuyễn bằng bàn nạo rồi nấu và lọc."),
  T("airfryer-fish", VN(/\b(cá|cá nướng|nướng cá)\b/), VN(/\b(nồi chiên không dầu|air fryer)\b/),
    "🐟 **Nướng cá bằng nồi chiên không dầu**: cá khứa vài đường, thấm khô, phết chút dầu; **lót giấy nến / giấy bạc có đục lỗ** cho cá khỏi dính (bọc kín thì cá mềm như hấp, không vàng da). Khoảng **180°C, 12–18 phút** tuỳ độ dày, giữa chừng lật một lần; 3–5 phút cuối mở giấy cho da vàng giòn."),
  T("banh-trang-tron", VN(/\b(bánh tráng trộn|bánh tráng)\b/), VN(/\b(ít dầu|không (muốn )?(trộn )?(quá )?nhiều dầu|ít mỡ|bớt dầu|healthy|ăn vặt)\b/),
    "🥢 **Bánh tráng trộn ít dầu**: thay dầu sa tế / mỡ hành bằng **nước sốt tắc (quất) + nước mắm + chút đường + ớt**, thêm **xoài xanh, rau răm, trứng cút luộc, khô bò / mực xé, đậu phộng rang**; muốn thơm thì chỉ cần 1 thìa hành phi. Hoặc làm **bánh tráng cuốn** rau, trứng, chà bông — đỡ dầu hơn nhiều."),
  T("eggplant-grill", VN(/\b(cà tím)\b/), VN(/\b(nướng|mềm|cháy|cháy đen|mỡ hành)\b/),
    "🍆 **Cà tím nướng mềm ruột, không cháy vỏ**: nướng lửa vừa (lò / nồi chiên không dầu ~200°C 20–25 phút), **châm vài lỗ** hoặc rạch dọc, xoay đều; trên bếp than / gas thì bọc giấy bạc. Cà xẹp, bấm mềm là được; lột vỏ hoặc bổ đôi, rưới **mỡ hành + nước mắm chua ngọt**, rắc đậu phộng."),
  T("cream-sub", VN(/\b(whipping|whipping cream|kem tươi|kem béo|heavy cream)\b/), VN(/\b(không có|thay|thay bằng|hết)\b/),
    "🥛 **Không có whipping cream**: sốt (như sốt trứng muối, sốt kem) thay bằng **sữa tươi không đường + bơ** (khoảng 3 phần sữa : 1 phần bơ, đun lửa nhỏ), hoặc sữa tươi + chút **phô mai con bò cười / cream cheese**, thêm 1 thìa bột năng hoà nước nếu cần sánh. Muốn đánh bông thì không thay được — dùng sữa dừa béo để lạnh qua đêm lấy phần đặc."),
  T("dip-no-peanut", VN(/\b(nước chấm|tương chấm)\b/), VN(/\b(không (có |dùng )?đậu phộng|không có lạc|không dùng lạc|dị ứng đậu phộng|hết đậu phộng)\b/),
    "🥢 **Chấm gỏi cuốn không đậu phộng**: • **Nước mắm chua ngọt** (1 mắm : 1 đường : 1 chanh : 3–4 nước, tỏi ớt) • **Tương đen** pha chút nước, đường, tỏi phi, thêm **mè rang giã** cho bùi • Dị ứng đậu phộng thì xem kỹ nhãn tương / sốt mua sẵn vì có thể có lạc."),
  T("canh-chua-chay", VN(/\b(canh chua chay|canh chua)\b/), VN(/\b(chay|đậm|đậm đà|thanh)\b/),
    "🥣 **Canh chua chay đậm vị**: nước dùng hầm **thơm (dứa), cà chua, củ cải, nấm** cho ngọt; chua bằng **me** (dầm lấy nước) — nêm cân **chua – ngọt – mặn** bằng đường, muối, nước tương / nước mắm chay; phi **tỏi + chút sả** cho thơm; cho đậu hũ chiên, bạc hà (dọc mùng), đậu bắp, giá; tắt bếp mới thả rau om, ngò gai. Nhạt thường do thiếu ngọt từ rau củ hoặc thiếu chút béo — thêm đậu hũ chiên hay vài muỗng dầu phi."),
  T("caramel-sub", VN(/\b(nước màu|kho cá|cá kho|thịt kho)\b/), VN(/\b(không có nước màu|hết nước màu|thay nước màu|không (dùng )?nước màu|thay bằng)\b/),
    "🍯 **Hết nước màu** thì tự thắng nhanh: 2–3 thìa đường + ít dầu, lửa vừa, để yên tới khi chuyển **màu cánh gián** (đừng để đen, sẽ đắng) rồi chế chút nước sôi. Không muốn thắng đường: dùng **nước dừa tươi** (kho lâu tự lên màu), chút **nước tương / hắc xì dầu**, hoặc màu điều (hạt điều màu phi dầu)."),
  // ── 04/12 tối: thêm mẹo cho những câu hỏi nấu ăn hay gặp còn thiếu (đếm trên các bộ câu) — kiến thức bếp phổ thông.
  T("rice-toast", VN(/\b(gạo rang|rang gạo|cháo)\b/), VN(/\b(gạo rang|rang gạo)\b/),
    "🍚 **Gạo rang nấu cháo**: rang gạo khô trên chảo **lửa nhỏ** tới khi hạt vàng nhẹ, thơm; vo sơ cho sạch bụi rồi **cho vào nồi lúc nước đã sôi**, khuấy đều cho hạt không dính đáy. Gạo rang nở nhanh, cháo thơm, hạt bung đều. Nấu với nước luộc gà (đã hớt bọt) thì cho gạo vào khi nước sôi lại, hạ lửa liu riu và khuấy thường xuyên."),
  T("egg-roll", VN(/\b(trứng cuộn|cuộn trứng|tamagoyaki|trứng chiên cuộn)\b/), VN(/\b(sữa|nước|đẹp|mềm|không rách|bị rách|cuộn sao|làm sao|cách làm|xốp)\b/),
    "🥚 **Trứng cuộn mềm, đẹp**: mỗi 3 trứng thêm **2–3 thìa sữa hoặc nước dùng** (sữa cho béo mềm, nước dùng cho mọng và đậm, nước lọc cũng được), chút đường, nước mắm; đánh tan và **lọc qua rây** cho mịn. Chảo chống dính **lửa nhỏ**, quét dầu mỏng, đổ lớp trứng mỏng, mặt còn hơi ướt thì cuộn; đẩy cuộn về một đầu, đổ lớp tiếp và cuộn tiếp. Cuộn xong để nghỉ 2–3 phút rồi mới cắt."),
  T("syrup", VN(/\b(nước đường|siro|sirô|đường phèn|nấu đường)\b/), VN(/\b(lại đường|kết tinh|đóng cục|vón|đục|cát|bị đặc)\b/),
    "🍯 **Nước đường không bị lại đường (kết tinh)**: đun đường với nước tới khi tan hẳn rồi **thôi khuấy**; thêm **vài giọt nước cốt chanh** (hoặc chút mạch nha) — vị chua giúp đường khỏi kết tinh. Lau thành nồi bằng cọ nhúng nước để tinh thể đường bám thành không rơi lại. Để nguội, cất lọ sạch, khô; nấu đậm quá (sên lâu) cũng dễ lại đường."),
  T("onion-raw", VN(/\b(hành tây|hành tím|hành)\b/), VN(/\b(hăng|bớt hăng|đỡ hăng|cay mắt|nồng)\b/),
    "🧅 **Hành tây bớt hăng mà vẫn giòn** (làm gỏi, salad): thái mỏng, **ngâm nước đá / nước lạnh pha chút muối hoặc giấm 10–15 phút**, rồi vắt ráo. Muốn giòn hơn thì để hành ngâm trong tủ lạnh. Đừng bóp muối mạnh tay lâu — hành sẽ mềm, mất giòn."),
  T("starch", VN(/\b(bột năng|bột bắp|bột ngô|bột sắn)\b/), VN(/\b(sôi|vón|vón cục|cho vào lúc|lúc nào|khi nào|sánh|đặc|lợn cợn)\b/),
    "🥣 **Cho bột năng vào chè / súp cho sánh mà không vón**: hoà bột với **nước lạnh** trước (đừng đổ bột khô vào nồi), **hạ lửa nhỏ** cho nồi chỉ lăn tăn, vừa đổ từ từ vừa **khuấy đều tay**; nồi sôi to mà đổ vào là bột chín cục ngay. Thấy trong và sánh là tắt bếp — chè để nguội sẽ đặc thêm."),
  T("sweet-potato-fry", VN(/\b(khoai lang kén|khoai kén|khoai lang chiên|khoai chiên)\b/), VN(/\b(giòn|dẻo|bột gì|trộn bột|áo bột|ỉu|mềm)\b/),
    "🍠 **Khoai lang kén giòn ngoài, dẻo trong**: khoai hấp chín, nghiền mịn, trộn thêm **bột nếp** (dẻo) và chút **bột năng / bột chiên giòn**, đường; viên dài, **lăn qua lớp bột chiên giòn khô** (hoặc nhúng bột ướt mỏng rồi lăn vụn bánh mì). Chiên dầu ngập **lửa vừa** cho vàng đều, vớt ra rổ cho ráo — chiên lửa to thì ngoài cháy, trong chưa nóng."),
  // ── 04/12: KỸ THUẬT CHUNG (Kir: "mẹo dùng cho nhiều món") — xếp CUỐI để mẹo riêng từng món thắng trước.
  //   Chủ đề là CÁCH NẤU (hấp, luộc, chiên, nướng, kho, xào, ướp, hầm, rã đông, nấu cơm…), vấn đề là kết quả muốn có / lỗi hay gặp.
  //   Mốc an toàn thực phẩm theo khuyến cáo phổ biến (USDA / FSA): ướp và rã đông trong tủ mát, không để đồ sống ngoài quá 2 giờ.
  T("tech-steam", VN(/\b(hấp|hấp cách thủy)\b/), VN(/\b(khô|bị khô|không (bị )?khô|mềm|mọng|ngọt thịt|nát|bị nát|bao lâu|mấy phút|chín|nồi cơm điện|không có xửng|không có nồi hấp|đọng nước|nhỏ nước)\b/),
    "♨️ **Hấp sao cho mềm, mọng, không khô**:\n• Đợi nồi **sôi mạnh, hơi bốc nhiều** rồi mới cho đồ vào; **đậy kín, đừng mở nắp** giữa chừng\n• Hấp vừa chín là tắt — hấp quá lâu là thịt khô, cá nát. Mốc tham khảo: cá nguyên con ~500 g khoảng **12–15 phút**, gà chặt miếng **20–25 phút**, gà nguyên con 1–1,2 kg **35–45 phút** (xiên chỗ dày nhất, nước chảy ra trong là chín)\n• Ướp trước chút muối, dầu ăn / mỡ gà; lót gừng, hành, sả dưới đáy cho thơm và đỡ dính\n• Quấn khăn nắp nồi để hơi nước không nhỏ xuống làm nhão mặt\n• **Nồi cơm điện** hấp được: đổ nước ~2–3 cm, đặt xửng / đĩa lên trên, bật nấu (cook) — món lâu chín thì châm thêm nước sôi"),
  T("tech-boil-meat", VN(/\bluộc (\S+ ){0,3}(thịt|thịt heo|ba chỉ|chân giò|gà|vịt|bò|lưỡi|lòng|giò heo|tim|bao tử)\b|\b(thịt luộc|gà luộc|vịt luộc|lòng luộc)\b/), VN(/\b(trắng|hôi|không hôi|khử mùi|mềm|dai|nứt da|vàng|vàng da|giòn da|ngọt|bao lâu|mấy phút|chín|thâm|đỏ|sao cho|làm sao|thế nào)\b/),
    "🍖 **Luộc thịt / gà trắng, thơm, không hôi**:\n• **Chần sơ**: cho thịt vào nước lạnh, đun sôi 2–3 phút rồi đổ nước, rửa lại — bỏ được bọt bẩn và mùi\n• Luộc lại với nước mới + chút muối, hành khô / gừng đập dập; **thịt heo, bò: thả từ nước lạnh**; gà, vịt: thả khi nước sôi lăn tăn để da không nứt\n• Sôi rồi thì **hạ lửa liu riu, hé nắp**, hớt bọt — sôi bùng là thịt co, dai, nước đục\n• Mốc: ba chỉ / nạc vai 500 g **20–25 phút**, gà ta 1,2 kg **25–30 phút rồi tắt bếp ngâm thêm 10–15 phút**, vịt 40–50 phút; xiên que không thấy nước hồng là chín\n• Vớt ra thả **nước đá / nước lạnh** vài phút: thịt trắng, gà da vàng giòn, không thâm"),
  T("tech-fry", VN(/\b(chiên|rán|chiên giòn|chiên xù|bột chiên|bột chiên giòn|đồ chiên|chiên ngập dầu)\b/), VN(/\b(giòn|giòn lâu|ỉu|bị ỉu|mềm|ngấm dầu|thấm dầu|ngậm dầu|ngập dầu|nhiều dầu|cháy ngoài|sống trong|nước đá|nước lạnh|nước thường|bắn dầu|văng dầu|như ngoài tiệm|vàng đều|bao nhiêu độ)\b/),
    "🍤 **Chiên giòn, không ngấm dầu**:\n• **Thấm thật khô** nguyên liệu — nước là nguyên nhân bắn dầu và ỉu\n• Bột chiên giòn pha **nước đá / nước thật lạnh**, khuấy vừa tan (còn chút lợn cợn cũng được), pha xong dùng ngay\n• Dầu phải **đủ nóng (~170–180°C)**: thả mẩu bột vào thấy sủi bọt mạnh và nổi lên ngay. Dầu nguội là đồ ăn ngấm dầu; quá nóng thì cháy ngoài sống trong\n• Chiên **từng mẻ nhỏ** để dầu không tụt nhiệt; miếng dày thì lửa vừa cho chín trong\n• Muốn giòn lâu (gà, khoai tây): **chiên 2 lần** — lần 1 cho chín, để ráo vài phút, lần 2 dầu nóng hơn cho giòn\n• Vớt ra **rổ / vỉ cho ráo**, đừng úp lên đĩa kín hơi (hơi nước làm ỉu)"),
  T("tech-roast", VN(/\b(nướng|lò nướng|nồi chiên không dầu|air fryer|nướng than)\b/), VN(/\b(khô|bị khô|không (bị )?khô|cháy ngoài|sống trong|bị cháy|khét|mềm|mọng|bao nhiêu độ|mấy độ|bao lâu|bao nhiêu phút|nguyên con|da vàng|vàng da|giòn da|giấy bạc|mở giấy|lá chuối)\b/),
    "🔥 **Nướng mềm, không khô, không cháy ngoài sống trong**:\n• Ướp đủ lâu (30 phút – qua đêm **trong tủ mát**); thêm chút dầu / mật ong / sữa chua cho thịt mọng; thịt từ tủ lạnh để ngoài 15–20 phút cho bớt lạnh rồi mới nướng\n• **Nhiệt vừa (khoảng 180–200°C)** cho chín đều bên trong, **mấy phút cuối mới tăng nhiệt** cho vàng mặt; thấy mặt vàng nhanh mà trong chưa chín thì **phủ giấy bạc**\n• Nướng **bọc giấy bạc** (cá, gà): giấy giữ ẩm nên thịt mềm như hấp — **5–10 phút cuối mở giấy ra** cho da / mặt vàng giòn\n• Thịt dày nên khứa, phết nước sốt / dầu giữa chừng; nướng than thì để than hồng, không để lửa bốc lên\n• Mốc tham khảo: sườn / thịt xiên ~**200°C 20–25 phút** (lật giữa chừng), gà nguyên con 1,2–1,5 kg ~**180°C 60–75 phút** — xiên đùi thấy nước trong là chín\n• Nướng xong **để nghỉ 5–10 phút** rồi mới cắt cho nước thịt không chảy hết"),
  T("tech-braise", VN(/\b(kho|om|rim) (\S+ ){0,2}(cá|thịt|gà|sườn|tôm|trứng|đậu|vịt|bò|heo|mực|ba chỉ|tộ|tiêu|quẹt)\b|\b(cá|thịt|gà|sườn|tôm|trứng|đậu|vịt|bò|heo|mực|ba chỉ) (\S+ ){0,2}(kho|om|rim)\b/), VN(/\b(thấm|không thấm|đậm|đậm đà|màu đẹp|lên màu|màu|nát|không nát|bị nát|ngon|khô|sánh|keo)\b/),
    "🍲 **Kho thấm, màu đẹp, không nát**:\n• **Ướp trước** 30 phút – 1 tiếng (nước mắm, đường, hành tỏi, tiêu, chút nước màu)\n• Cá: chiên / áp chảo sơ cho săn mặt, **xếp một lớp**, kho lửa nhỏ và **đừng đảo** — chỉ nghiêng nồi hoặc rưới nước kho lên; thịt: đảo cho săn rồi mới cho nước\n• Màu đẹp nhờ **nước màu thắng vừa tới (cánh gián)** hoặc nước màu dừa — đừng dùng nhiều nước tương làm đen\n• Nước kho (nước dừa / nước sôi) vừa xăm xắp, **lửa liu riu, đậy hé**; thiếu thì thêm nước **nóng**\n• Kho xong để nguội rồi hâm lại một lần — món sẽ thấm hơn"),
  T("tech-stirfry", VN(/\b(xào)\b/), VN(/\b(dai|bị dai|không (bị )?dai|mềm|giòn|ra nước|bị ra nước|nhão|bị nhão|dính|bị dính|nát|nhũn)\b/),
    "🥢 **Xào mềm, giòn, không ra nước**:\n• Nguyên liệu **để thật ráo**, cắt đều; thịt thái mỏng **ngang thớ**, ướp chút dầu (thêm ít bột năng) cho mềm\n• **Chảo nóng già, lửa lớn**, xào **từng mẻ nhỏ** — cho nhiều một lúc là chảo tụt nhiệt, thịt / rau ra nước rồi thành luộc\n• Xào **thịt riêng cho tái rồi trút ra**, xào rau xong mới cho thịt vào đảo lại; mực, tôm chỉ xào **1–2 phút** — lâu là dai\n• Mì, nui: luộc vừa tới, xả nước lạnh, trộn chút dầu cho khỏi dính rồi mới xào lửa lớn\n• Nêm cuối cùng — nêm muối sớm làm rau, thịt ra nước"),
  T("tech-marinate", VN(/\b(ướp|ướp thịt|ướp cá|ướp gà|ướp sườn|tẩm ướp)\b/), VN(/\b(bao lâu|mấy tiếng|mấy giờ|thấm|qua đêm|để ngoài|ngăn mát|tủ lạnh|tủ mát|nhiệt độ phòng|được không)\b/),
    "🧂 **Ướp thịt cá bao lâu cho thấm**:\n• Cá, tôm, mực: **15–30 phút** là đủ (ướp lâu với chanh / giấm làm thịt bở)\n• Thịt heo, gà miếng nhỏ: **30 phút – 2 tiếng**; sườn, gà nguyên con, thịt miếng to: **4 tiếng – qua đêm**\n• Ướp lâu hơn 30 phút thì **để ngăn mát tủ lạnh**, đậy kín — **không để ngoài nhiệt độ phòng quá 2 giờ** (trời nóng trên 32°C thì 1 giờ), vi khuẩn sinh sôi nhanh\n• Khứa vài đường / xăm lỗ cho thấm nhanh; nước ướp đã ngâm thịt sống muốn dùng làm sốt thì phải **đun sôi** lại"),
  T("tech-broth", VN(/\b(nước dùng|nước lèo|nước súp|hầm xương|ninh xương|nước hầm|xương hầm|nước phở|nước bún|nước lẩu)\b/), VN(/\b(trong|đục|bị đục|ngọt|ngọt nước|hôi|tanh|bao lâu|mấy tiếng|sao cho|làm sao|béo|váng)\b/),
    "🍜 **Nước dùng trong và ngọt**:\n• **Chần xương**: cho vào nước lạnh, đun sôi 3–5 phút, đổ bỏ nước, rửa sạch xương\n• Hầm lại với **nước lạnh**, sôi rồi **hạ lửa liu riu, mở hé nắp**, hớt bọt thường xuyên — sôi sùng sục là nước đục\n• Thêm **hành tây, củ cải, hành khô / gừng nướng** cho ngọt thơm; nêm muối nhẹ lúc đầu, nêm đủ lúc cuối\n• Thời gian: xương heo **2–3 tiếng**, xương bò **4–6 tiếng** (nồi áp suất khoảng 45–60 phút), xương gà 1–1,5 tiếng\n• Muốn trong hơn: lọc qua rây / khăn; để nguội cho mỡ đông rồi vớt bớt váng"),
  T("tech-thaw", VN(/\b(rã đông|rã đá|đồ đông lạnh|đông đá|ngăn đá|thịt đông|cá đông)\b/), VN(/\b(nhanh|cách|làm sao|thế nào|ra sao|sao cho|an toàn|để ngoài|cho tan|ngâm nước|lò vi sóng|bao lâu|được không|nước nóng|bở|bị bở)\b/),
    "❄️ **Rã đông an toàn**:\n• Tốt nhất: chuyển xuống **ngăn mát tủ lạnh** từ tối hôm trước (miếng to cần 12–24 giờ)\n• Nhanh: để nguyên trong **túi kín, ngâm nước lạnh**, cứ 30 phút thay nước một lần — miếng nhỏ khoảng 1 tiếng\n• Gấp: chế độ rã đông **lò vi sóng**, rồi **nấu ngay**\n• **Không** để thịt cá ngoài nhiệt độ phòng nhiều giờ cho tan, **không** ngâm nước nóng — mặt ngoài ấm lên là vi khuẩn sinh sôi trong khi giữa còn đá\n• Rã đông bằng nước / vi sóng thì nấu chín rồi mới cấp đông lại"),
  T("tech-rice", VN(/\b(nấu cơm|cơm|nồi cơm)\b/), VN(/\b(nhão|bị nhão|khô|bị khô|sống|bị sống|sượng|khê|cháy|tỉ lệ|tỷ lệ|bao nhiêu nước|mấy nước|tơi|dính|không dính)\b/),
    "🍚 **Nấu cơm & cứu cơm**:\n• Tỉ lệ thường **1 gạo : 1,1–1,3 nước** (gạo mới / gạo dẻo ít nước hơn, gạo cũ / gạo nở nhiều nước hơn); mẹo nhanh: nước ngập trên mặt gạo khoảng **1 đốt ngón tay**\n• **Cơm nhão**: mở nắp, để nồi ở chế độ giữ ấm 10–15 phút cho bay hơi, hoặc đặt vài lát bánh mì lên mặt hút bớt nước\n• **Cơm sống / sượng**: rưới đều vài muỗng nước (hoặc chút rượu trắng), xới đều, đậy nắp nấu / ủ thêm 10 phút\n• **Cơm chiên tơi**: dùng **cơm nguội** (cất tủ lạnh), bóp tơi trước; chảo nóng già, ít dầu, lửa lớn, đảo nhanh — trộn trứng vào cơm trước khi chiên là hạt vàng đều, không vón", VN(/\b(cháo|xôi|nếp|quả|trái|độc|có độc)\b/)),
  T("tech-beans", VN(/\b(đậu đỏ|đậu đen|đậu xanh|đậu trắng|đậu gà|đậu nành|đậu ván|hạt sen|nấu đậu|hầm đậu)\b/), VN(/\b(lâu mềm|không mềm|mãi không mềm|chưa mềm|mềm nhanh|nhanh mềm|nhừ|sượng)\b/),
    "🫘 **Nấu đậu nhanh mềm**:\n• **Ngâm** đậu đỏ, đậu đen, đậu nành **6–8 tiếng / qua đêm** (đậu xanh tách vỏ 1–2 tiếng), đổ nước ngâm, rửa lại\n• Nấu với nước lạnh, sôi rồi để lửa nhỏ; **đừng cho đường, muối sớm** — đường, muối và vị chua làm vỏ đậu cứng, lâu nhừ; khi đậu mềm hẳn mới nêm\n• Đậu để lâu năm (đậu cũ) rất khó mềm — mua đậu mới, hạt bóng\n• Nhanh nhất: **nồi áp suất 20–30 phút** sau khi ngâm; hoặc ngâm xong để ngăn đá vài tiếng rồi nấu cũng nhanh nhừ hơn"),
  T("tech-store", VN(/\b(thịt tươi|thịt sống|thịt|cá tươi|cá|hải sản|tôm|dâu|dâu tây|trái cây|rau củ|rau|nho|chuối|bơ|xoài)\b/), VN(/\b(bảo quản|để (\S+ ){0,3}(được )?(bao lâu|mấy ngày)|giữ (được )?lâu|tươi lâu|bao lâu thì hư)\b/),
    "🧊 **Bảo quản đồ tươi**:\n• **Thịt, cá sống ngăn mát** (0–4°C): thịt băm, cá, hải sản **1–2 ngày**; thịt miếng **2–3 ngày**. Để lâu hơn thì chia phần nhỏ, gói kín, **cấp đông**\n• **Dâu tây, nho, trái mềm**: **đừng rửa** trước khi cất; nhặt bỏ quả dập, lót giấy thấm trong hộp, để ngăn mát, ăn trong 2–4 ngày — ăn tới đâu rửa tới đó\n• **Rau lá**: để ráo, gói khăn giấy rồi cho vào túi / hộp kín; **chuối, xoài, bơ chưa chín** để ngoài cho chín rồi mới cất tủ\n• Đồ sống để **ngăn dưới**, đậy kín, tránh nhỏ nước xuống đồ ăn chín"),
  T("tech-blanch", VN(/\b(chần|trụng) (\S+ ){0,2}(rau|xương|thịt|cải|giá|bông cải|đậu que|mì|nước sôi)\b|\b(chần|trụng) sơ\b|\b(chần|trụng) là (gì|sao|làm sao)\b/), VN(/\b(là gì|là sao|là làm sao|làm sao|cách|bao lâu|mấy phút|thế nào|để làm gì)\b/),
    "🥬 **Chần (trụng)** là nhúng nhanh nguyên liệu vào **nước sôi** trong thời gian ngắn rồi vớt ra:\n• **Rau, đậu que, bông cải**: 30 giây – 1 phút rồi thả ngay **nước đá** — giữ màu xanh, giòn, đỡ hăng; hay làm trước khi xào hoặc trộn gỏi\n• **Xương, thịt**: cho vào nước lạnh, sôi 2–5 phút rồi đổ bỏ nước — sạch bọt bẩn, đỡ mùi trước khi hầm / luộc\n• **Cà chua, đào**: 20–30 giây để bóc vỏ dễ"),
];

/** Mẹo bếp cho câu này (cần cả chủ đề lẫn vấn đề); null nếu không có. */
export function cookTip(raw: string): { id: string; text: string } | null {
  const n = ` ${normalizeVi(raw.normalize("NFC"))} `;
  // (tìm quán / mua ở đâu → lớp tìm chỗ; mẹo chỉ cho câu hỏi CÁCH làm / VÌ SAO / CÓ ĐƯỢC KHÔNG)
  // (04/12: normalizeVi bỏ dấu — "bảo quản" thành "bao quan" ≈ "quán"; "giòn như ngoài tiệm" là hỏi cách làm, không phải tìm quán)
  const nq = n.replace(/ bao quan /g, " ").replace(/ (nhu|giong) (ngoai |o )?(tiem|quan|nha hang)\b/g, " ");
  if (VN(/\b(quán|tiệm|chỗ nào|ở đâu|tìm|mua ở|giao tận)\b/).test(nq)) return null;
  // (người bệnh hỏi ăn uống — "bị gout ăn thịt bò được không" (không dấu: "bo" ≈ "bở") — để lớp sức khoẻ trả lời theo bệnh)
  if (VN(/(\b(bị|mắc) (bệnh )?(gout|gút|tiểu đường|huyết áp|dạ dày|sỏi|gan|thận|tim|mỡ máu|viêm|đau|tiêu chảy|ho|sốt)|\b(bệnh|đang uống thuốc|bà bầu|mang thai|có bầu|cho con bú))\b( \S+){0,4} (ăn|uống)\b/).test(n)) return null;
  for (const t of TIPS) if (t.topic.test(n) && t.issue.test(n) && !t.not?.test(n)) return { id: t.id, text: t.text };
  // 04/12 tối (BAO_CAO §23): KHÁI NIỆM thay cho từng chữ — đọc lại câu với cách hỏi quy về dạng chuẩn rồi thử lần nữa:
  //   "bao nhiêu phút / mấy tiếng / mất bao lâu" = "bao lâu"; "làm thế nào / cách nào / bí quyết / mẹo" = "làm sao"
  //   (trước: "luộc bắp BAO NHIÊU PHÚT" trượt mẹo luộc bắp dù mẹo đó hỏi "bao lâu").
  const c = canonAsk(n);
  if (c !== n) for (const t of TIPS) if (t.topic.test(c) && t.issue.test(c) && !t.not?.test(c)) return { id: t.id, text: t.text };
  return null;
}
const ASK_CANON: [RegExp, string][] = [
  [/ (bao nhieu phut|may phut|bao nhieu tieng|may tieng|mat bao lau|bao nhieu lau|trong bao lau|bao nhieu gio|may gio dong ho) /g, " bao lau "],
  [/ (lam the nao|lam cach nao|cach nao|bi quyet|meo nao|co meo|meo gi) /g, " lam sao "],
];
function canonAsk(n: string): string {
  let c = n;
  for (const [re, to] of ASK_CANON) c = c.replace(re, to);
  return c;
}

/** 04/12: câu hỏi về đồ SỐNG (ướp, rã đông, thịt cá TƯƠI để được mấy ngày) — mẹo kỹ thuật thay thẻ "đồ ăn thừa" (thẻ đó nói về đồ đã nấu).
 *  "thịt để tủ lạnh được bao lâu" (không nói sống hay chín) vẫn để thẻ có nguồn trả lời. */
export function rawFoodTip(raw: string): boolean {
  const id = cookTip(raw)?.id ?? "";
  if (id === "tech-marinate" || id === "tech-thaw") return true;
  return id === "tech-store" && VN(/\b(tươi|sống|mới mua|vừa mua|dâu|dâu tây|trái cây|rau|rau củ|nho|chuối|xoài)\b/).test(` ${normalizeVi(raw.normalize("NFC"))} `);
}

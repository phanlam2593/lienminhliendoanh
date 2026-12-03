// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiCookTips — 03/12 (AI tắt): mẹo bếp thường gặp (lỡ nêm mặn, phi hành không cháy, giữ rau thơm, cá đỡ tanh, đồ ăn để qua đêm,
// tủ lạnh mất điện…). Trước đây những câu này rơi xuống "Lomi chưa biết" hoặc bị hiểu lạc (lỡ nêm mặn → "bấm ↺ hoàn tác").
// Mỗi mẹo cần CẢ chủ đề (món / nguyên liệu) LẪN vấn đề (cách làm / lỗi / bảo quản) — một chữ "cá" hay "trứng" thôi không đủ.
// Nội dung là kiến thức nấu ăn phổ thông; phần an toàn thực phẩm theo mốc phổ biến (đồ dễ hỏng không để ngoài quá 2 giờ,
// tủ lạnh mất điện giữ lạnh khoảng 4 giờ nếu không mở cửa).
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { VN } from "@/lib/viMatch";

type Tip = { id: string; topic: RegExp; issue: RegExp; text: string };

const T = (id: string, topic: RegExp, issue: RegExp, text: string): Tip => ({ id, topic, issue, text });

const TIPS: Tip[] = [
  T("salty", VN(/\b(canh|súp|nồi|món|kho|thịt kho|cá kho|nước dùng|nước lèo|xào|đồ ăn)\b/), VN(/\b(lỡ (tay )?(nêm|cho|bỏ)|nêm (hơi |quá )?mặn|bị mặn|mặn quá (thì|phải|làm sao|cứu|rồi)|quá mặn (thì|rồi)|cứu sao|cứu thế nào|cân bằng vị)\b/),
    "🧂 **Lỡ nêm mặn** thì cứu vầy nè:\n• Món nước (canh, súp): thêm **nước lọc / nước dùng chưa nêm**, thêm rau củ (bí, khoai, cà chua) cho ngọt lại\n• Món kho: thêm **nước dừa**, trứng luộc, đậu hũ hoặc củ cải để \"chia\" bớt vị mặn, kho thêm chút\n• Một chút đường hoặc vị chua (chanh, cà chua) giúp vị bớt gắt\n• Mẹo bỏ vài lát khoai tây vào nấu chỉ đỡ chút ít, chủ yếu vẫn là pha loãng nha"),
  T("spicy", VN(/\b(canh|súp|nồi|món|sốt|nước sốt|lẩu)\b/), VN(/\b(cay quá|quá cay|lỡ (tay )?(cho|bỏ) (nhiều |quá nhiều )?(tiêu|ớt|sa tế)|nhiều tiêu quá|nhiều ớt quá)\b/),
    "🌶️ **Lỡ cho nhiều tiêu / ớt**:\n• Pha loãng thêm nước dùng, thêm rau củ hoặc nguyên liệu chính\n• Thêm chút **sữa tươi, kem, nước cốt dừa** (hợp món súp, cà ri) để dịu cay\n• Chút đường hoặc vị chua giúp cân lại\n• Tiêu nguyên hạt thì vớt bớt ra được"),
  T("fried-shallot", VN(/\b(hành phi|tỏi phi|phi hành|phi tỏi|hành khô|tỏi)\b/), VN(/\b(giòn|cháy|đắng|vàng đều|không cháy|bị cháy|bị đắng|bị mềm|mềm)\b/),
    "🧅 **Phi hành / tỏi giòn mà không cháy, không đắng**:\n• Thái **mỏng đều**, để thật ráo nước\n• Cho vào chảo khi **dầu còn ấm** (dầu ngập hành), lửa vừa, đảo đều tay\n• Thấy **vàng nhạt** là vớt ngay — ra ngoài hành vẫn vàng thêm; để vàng đậm trong chảo là sẽ đắng\n• Trải lên giấy thấm dầu, để nguội rồi mới cho vào hũ kín"),
  T("herbs", VN(/\b(rau thơm|hành lá|ngò|rau mùi|húng|tía tô|rau|rau sống|xà lách|ngò rí)\b/), VN(/\b(bảo quản|giữ (được )?lâu|để lâu|giữ tươi|tươi lâu|héo|bị úng|bị dập)\b/),
    "🌿 **Giữ rau thơm, hành lá tươi lâu**:\n• Nhặt bỏ lá úng, **để thật ráo** (rửa rồi thì thấm khô hẳn)\n• Quấn **khăn giấy** rồi cho vào hộp kín / túi zip, để ngăn rau củ tủ lạnh\n• Hành lá, ngò: có thể **cắm gốc vào ly nước** để trong tủ, thay nước 2–3 ngày một lần\n• Húng quế không thích lạnh — cắm ly nước để ngoài chỗ mát"),
  T("boil-greens", VN(/\b(rau muống|rau|cải|bông cải|súp lơ|đậu que|rau lang)\b/), VN(/\b(luộc( \S+){0,4} (xanh|thâm|vàng|đen)|xanh mướt|giữ màu xanh|luộc sao|luộc thế nào|bị thâm|bị đen)\b/),
    "🥬 **Luộc rau xanh mướt**:\n• Nước **thật nhiều, sôi bùng**, thêm chút muối\n• Cho rau vào, **mở nắp**, đảo cho chín đều — rau vừa chín tới là vớt\n• Vớt ra thả ngay vào **thau nước đá / nước lạnh** cho rau giữ màu và giòn"),
  T("beef-stirfry", VN(/\b(thịt bò|bò xào)\b/), VN(/\b(dai|mềm|xào sao|xào thế nào|hợp không|xào với)\b/),
    "🥩 **Bò xào mềm**:\n• Thái **ngang thớ**, mỏng\n• Ướp chút nước mắm, tiêu, tỏi, **1 muỗng dầu ăn** (thêm chút bột năng càng mềm)\n• **Lửa lớn, xào nhanh** cho tái rồi trút ra; xào rau riêng rồi mới cho bò vào đảo lại\nBò xào hợp với rau cần, cần tây, hành tây, bông cải, giá, khổ qua."),
  T("braise", VN(/\b(thịt kho|kho thịt|kho tàu|cá kho|thịt bò|thịt)\b/), VN(/\b(khô|cứng|dai|bở|mềm|không mềm|khô quắt|săn)\b/),
    "🍖 **Thịt kho mềm mà không bở**:\n• Chọn **ba chỉ / nạc vai** (có chút mỡ), cắt miếng vừa\n• Ướp ít nhất 30 phút, thắng màu rồi đảo cho thịt săn\n• Kho bằng **nước dừa** ngập thịt, **lửa liu riu**, đậy hé nắp; thiếu nước thì thêm nước **nóng**, đừng thêm nước lạnh\n• Thịt khô quắt thường do lửa to, ít nước; bở là do kho quá lâu với thịt nạc"),
  T("porridge", VN(/\b(cháo)\b/), VN(/\b(nhừ|nhanh|mau|nhuyễn|loại gạo|gạo gì|gạo nào|bị khê|khê|người già|người lớn tuổi|cho bé)\b/),
    "🥣 **Nấu cháo nhừ nhanh**:\n• Vo gạo, **ngâm 1–2 tiếng** (hoặc vo xong để ngăn đá qua đêm) — hạt nở nhanh hơn\n• Có thể rang sơ gạo cho thơm, nước khoảng **8–10 phần nước : 1 phần gạo**\n• Nồi áp suất / nồi cơm điện chế độ cháo đỡ canh lửa; nấu bếp thì khuấy đều đáy cho khỏi khê\n• Người lớn tuổi, em bé: gạo tẻ thơm mềm, nấu loãng nhừ, có thể xay nhuyễn"),
  T("fish-stick", VN(/\b(cá|đậu hũ|đậu phụ)\b/), VN(/\b(dính chảo|bị dính|bể|nát|vỡ)\b/),
    "🐟 **Chiên cá không dính chảo, không nát**:\n• **Thấm thật khô** cá (có thể lăn qua chút bột năng / bột mì mỏng)\n• Làm nóng chảo trước, rồi mới cho dầu, đợi **dầu nóng** mới thả cá\n• **Đừng lật sớm** — mặt dưới vàng giòn thì cá tự tách khỏi chảo\n• Mẹo chà lát gừng lên mặt chảo nóng trước khi cho dầu cũng đỡ dính"),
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
    "🍱 **Đồ ăn để qua đêm**:\n• Đồ đã nấu (cơm, thịt, canh, khoai) **để ngoài nhiệt độ phòng quá 2 giờ** thì vi khuẩn dễ sinh độc tố — hâm lại cũng không hết, nên bỏ\n• Muốn để dành: để nguội bớt rồi **cất tủ lạnh trong vòng 2 giờ**, ăn trong 1–2 ngày, hâm nóng kỹ\n• Có mùi lạ, chua, nhớt → bỏ, đừng tiếc"),
  T("refreeze", VN(/\b(đồ đông lạnh|tủ đông|ngăn đá|thịt|cá|đồ ăn)\b/), VN(/\b(rã đông|rã đá|cấp đông lại|đông lại)\b/),
    "❄️ **Rã đông rồi cấp đông lại được không?**\n• Rã đông **trong tủ mát** và còn lạnh → cấp đông lại được (thịt sẽ kém ngon hơn chút)\n• Rã đông **ngoài nhiệt độ phòng / ngâm nước** → nên **nấu chín** rồi mới cấp đông lại\n• Lần sau chia nhỏ từng phần trước khi cấp đông, dùng tới đâu rã tới đó"),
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
  T("noodle", VN(/\b(mì gói|mì tôm|mì ăn liền)\b/), VN(/\b(chế biến|biến tấu|món gì|làm gì|nhàm|đỡ ngán)\b/),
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
];

/** Mẹo bếp cho câu này (cần cả chủ đề lẫn vấn đề); null nếu không có. */
export function cookTip(raw: string): { id: string; text: string } | null {
  const n = ` ${normalizeVi(raw.normalize("NFC"))} `;
  // (tìm quán / mua ở đâu → lớp tìm chỗ; mẹo chỉ cho câu hỏi CÁCH làm / VÌ SAO / CÓ ĐƯỢC KHÔNG)
  if (VN(/\b(quán|tiệm|chỗ nào|ở đâu|tìm|mua ở|giao tận)\b/).test(n)) return null;
  // (người bệnh hỏi ăn uống — "bị gout ăn thịt bò được không" (không dấu: "bo" ≈ "bở") — để lớp sức khoẻ trả lời theo bệnh)
  if (VN(/(\b(bị|mắc) (bệnh )?(gout|gút|tiểu đường|huyết áp|dạ dày|sỏi|gan|thận|tim|mỡ máu|viêm|đau|tiêu chảy|ho|sốt)|\b(bệnh|đang uống thuốc|bà bầu|mang thai|có bầu|cho con bú))\b( \S+){0,4} (ăn|uống)\b/).test(n)) return null;
  for (const t of TIPS) if (t.topic.test(n) && t.issue.test(n)) return { id: t.id, text: t.text };
  return null;
}

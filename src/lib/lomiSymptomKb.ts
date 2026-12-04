// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiSymptomKb — 05/12 (Kir: "phần nào Lomi cần thêm kiến thức thì nhờ ChatGPT bổ sung").
// ChatGPT soạn 40 mục triệu chứng kèm 5 câu hỏi mẫu + link nguồn (scripts/lomi-audit/b0/pending/kb_health_h001_h040.jsonl).
// Claude TỰ MỞ từng link ngày 05/12: 12 mục bị bỏ vì link sai trang (vd "nước tiểu có bọt" trỏ tới trang bệnh bunion, "phân xanh" trỏ
// tới trang phân bạc màu, "ngáp nhiều" trỏ tới trang khác hẳn), trang không mở được, hoặc trang không nói điều mục đó khẳng định.
// 28 mục còn lại: Claude VIẾT LẠI nội dung chỉ từ điều trang nguồn ghi (không giữ câu ChatGPT nào trang không ghi).
//
// Tìm thẻ theo NGHĨA (bước 2 của BAO_CAO §23): mỗi thẻ có câu hỏi mẫu; câu người dùng được so độ giống (mảnh chữ, cùng đặc trưng với
// bộ phân loại lomiClassify) với mọi câu mẫu — giống đủ và hơn hẳn thẻ thứ hai thì đáp. Thêm thẻ = thêm câu mẫu, không viết regex.
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { classFeats } from "@/lib/lomiClassify";
import BG from "@/lib/lomiSymptomKbBg.json";

export type KbCard = { id: string; title: string; q: string[]; a: string; src: string };

const NHS = (p: string) => `NHS (Anh) — ${p}`;
const MAYO = (p: string) => `Mayo Clinic — ${p}`;
const MED = (p: string) => `MedlinePlus (NIH) — ${p}`;

export const KB: KbCard[] = [
  {
    id: "H001",
    title: "Nghe lục cục, lụp bụp trong tai",
    q: ["Nuốt nước bọt nghe trong tai tách tách là sao?", "Mỗi lần ăn uống tai cứ lục cục, có nguy hiểm không em?", "Tai kêu bụp bụp khi nuốt nước bọt, không đau.", "Sao ba anh cứ than nuốt cái gì cũng nghe tiếng trong tai?", "nuot nuoc bot tai keu tac tac la bi gi", "Mỗi lần nuốt nước bọt lại nghe tiếng lục cục trong tai, có sao không?"],
    a: "👂 Tiếng **lục cục, lụp bụp** trong tai, kèm cảm giác **tai đầy, nghe ù như dưới nước**, hay gặp khi **vòi nhĩ** (ống thông tai giữa với họng) không cân bằng được áp lực — thường sau cảm lạnh, viêm xoang, dị ứng. Có thể kèm đau tai, ù tai, chóng mặt.\n• Nhẹ thường tự hết; thử **ngáp, há miệng rộng, ăn uống** cho tai thông\n• Bịt mũi thổi nhẹ để \"thông tai\" — **đừng thổi mạnh**\n• Nghẹt mũi: hỏi dược sĩ thuốc xịt thông mũi (dùng ngắn ngày); dị ứng thì hỏi thuốc kháng dị ứng\n🩺 Kéo dài **quá 3 tuần** → khám Tai Mũi Họng.",
    src: "Chelsea and Westminster Hospital (NHS) — Eustachian tube dysfunction",
  },
  {
    id: "H002",
    title: "Nóng rát, tê châm chích bàn chân",
    q: ["Tối nằm ngủ hai bàn chân cứ nóng như bị bỏng là sao?", "Bàn chân nóng ran nhưng sờ vào không nóng, có bệnh gì không?", "Đêm nào chân cũng châm chích khó chịu.", "Mẹ anh hay bị nóng lòng bàn chân lúc đi ngủ, có phải thiếu chất không?", "ban dem nong ran long ban chan la thieu vitamin gi", "Bàn chân có cảm giác nóng ran vào ban đêm dù không sốt là do đâu?"],
    a: "🦶 Nóng rát, đau như kim châm, tê hay châm chích ở bàn chân là dấu hiệu hay gặp của **bệnh thần kinh ngoại biên** (dây thần kinh tay chân bị tổn thương).\n• Nguyên nhân hay gặp nhất là **tiểu đường**; ngoài ra: thiếu **vitamin B12**, uống rượu nhiều năm, một số thuốc (vài kháng sinh, hoá trị), bệnh thận, celiac, zona… — có khi không rõ lý do\n• Chân giảm cảm giác thì vết thương ở bàn chân dễ không biết và dễ nhiễm trùng — để ý kiểm tra chân\n• Thuốc giảm đau thông thường (paracetamol, ibuprofen) thường không đỡ đau kiểu thần kinh — đừng tự uống thuốc bổ thần kinh, đi khám để tìm đúng nguyên nhân\n🩺 Có các triệu chứng này → đi khám (Nội / Thần kinh). **Khám sớm** nếu triệu chứng xuất hiện **đột ngột**, hoặc vết thương ở chân lâu lành, có mủ, sưng nóng đỏ.",
    src: NHS("Peripheral neuropathy"),
  },
  {
    id: "H003",
    title: "Đau quai hàm khi nhai, khớp hàm kêu",
    q: ["Nhai cơm mà hai bên quai hàm đau là bị gì?", "Há miệng nghe khục khục, ăn đồ dai thì đau.", "Đau ngay trước tai mỗi lần nhai, có phải khớp hàm không?", "Ba mình ăn uống hay bị đau hàm, không biết có liên quan răng không.", "nhai do cung ham dau va keu loc coc la sao", "Hay bị đau quai hàm khi nhai đồ cứng, có thể liên quan khớp thái dương hàm không?"],
    a: "🦷 Đau quanh hàm, tai, thái dương, **kêu lục cục khi há miệng**, khó há to, có lúc **kẹt hàm**, đau hơn khi nhai — rất giống **rối loạn khớp thái dương hàm (TMD)**. Thường không nguy hiểm và hay tự đỡ. Hay do nghiến răng, căng thẳng, va đập, khớp mòn, khớp cắn lệch.\n• **Nên**: ăn đồ mềm (cháo, súp, trứng), chườm lạnh (túi đá bọc khăn, tối đa 5 phút) hoặc chườm ấm (15–20 phút, 2 lần/ngày) tuỳ cái nào dễ chịu hơn, xoa bóp nhẹ cơ hàm, tập thư giãn\n• **Tránh**: nhai kẹo cao su, cắn đầu bút, cắn móng tay, cắn đồ bằng răng cửa, ngáp quá to, nghiến chặt răng (lúc không ăn hai hàm răng nên hở nhẹ)\n• Thuốc giảm đau không kê đơn: hỏi dược sĩ, dùng đúng hướng dẫn\n🩺 Khám **Răng Hàm Mặt** nếu nghi do nghiến răng hoặc đau kéo dài. **Khám ngay** nếu không ăn uống được, kẹt hàm, đau đầu dữ dội thường xuyên, đau ở thái dương / da đầu, hoặc **nhìn đôi, giảm thị lực**.",
    src: NHS("Temporomandibular disorder (TMD)"),
  },
  {
    id: "H004",
    title: "Da tay khô, nứt nẻ",
    q: ["Đầu ngón tay cứ khô rồi nứt chảy máu là sao?", "Da quanh móng tay bong tróc, nứt đau hoài.", "Làm việc rửa chén nhiều bị nứt đầu ngón tay thì làm sao?", "Tay mẹ anh nứt từng đường nhỏ, có phải thiếu vitamin không?", "da dau ngon tay nut toac ra boi gi cho nhanh lanh", "Da tay bị nứt ở đầu ngón dù không tiếp xúc hóa chất nhiều, vì sao?"],
    a: "🖐️ Da tay **khô, nứt, ngứa, có khi phồng rộp** hay gặp ở **viêm da tiếp xúc** — thường do **xà phòng, nước rửa chén, chất tẩy, tiếp xúc nước thường xuyên**; ít hơn là dị ứng mỹ phẩm, kim loại (nickel), có người bị khi cầm rau củ quả sống.\n• Tránh chất gây kích ứng — ngừng tiếp xúc thì da thường lành\n• Sau khi tiếp xúc, rửa bằng nước ấm rồi thoa **kem dưỡng ẩm** ngay; thoa **thường xuyên, thoa nhiều**; có thể dùng sữa rửa dạng dưỡng ẩm thay xà phòng\n• **Đeo găng** khi rửa chén, giặt giũ (thỉnh thoảng tháo ra cho đỡ đổ mồ hôi; lót găng vải bên trong nếu bị kích ứng với cao su)\n• Hỏi dược sĩ loại kem dưỡng phù hợp\n🩺 Khám Da liễu nếu kéo dài, tái đi tái lại hoặc nặng.",
    src: NHS("Contact dermatitis"),
  },
  {
    id: "H006",
    title: "Đau cổ vai gáy, tê lan xuống tay",
    q: ["Đau cổ bên phải rồi chạy xuống cánh tay là sao?", "Ngồi máy tính lâu bị đau vai gáy, tê cả bàn tay.", "Đau từ cổ xuống ngón tay có phải thoát vị đĩa đệm không?", "Ba anh đau cổ lan xuống tay, cầm đồ đôi lúc thấy yếu.", "dau co vai gay lan xuong canh tay co nguy hiem ko", "Đau vùng cổ vai gáy lan xuống cánh tay có thể do chèn ép dây thần kinh không?"],
    a: "🧍 Đau cổ vai gáy hay do **ngủ sai tư thế**, **ngồi bàn làm việc lâu**, **dây thần kinh bị chèn ép**, hoặc chấn thương (té, va chạm). Kèm **tê, châm chích hay lạnh ở cánh tay** thì nên đi khám vì có thể nghiêm trọng hơn.\n• Giữ cổ cử động nhẹ nhàng, tập các động tác giãn cổ; đừng giữ cổ một tư thế quá lâu\n• Chườm lạnh (túi đá bọc khăn, 5 phút, 3 lần/ngày) hoặc chườm ấm (20 phút, 2–3 lần/ngày)\n• Gối thấp, chắc; nệm cứng; ngồi thẳng lưng; **đừng nằm sấp**, đừng xoay vặn cổ mạnh khi nằm\n• Đừng tự đeo nẹp cổ khi bác sĩ không chỉ định; cổ khó xoay thì tránh lái xe\n• Thuốc giảm đau không kê đơn: hỏi dược sĩ, dùng đúng hướng dẫn\n🩺 Khám Cơ xương khớp / Thần kinh nếu **có tê, châm chích, lạnh ở tay**, đau không đỡ sau **vài tuần**, uống thuốc giảm đau không đỡ.\n🚨 Yếu liệt tay chân đột ngột, méo miệng, nói khó → gọi **115**.",
    src: NHS("Neck pain"),
  },
  {
    id: "H007",
    title: "Đau bụng trên bên phải (sỏi mật?)",
    q: ["Ăn đồ chiên xong đau bụng phía trên bên phải là sao?", "Cứ ăn thịt mỡ là đau dưới xương sườn bên phải.", "Đau bụng bên phải sau bữa ăn no, có liên quan túi mật không?", "Mẹ anh ăn đồ béo là đau bụng, đôi khi lan ra sau lưng.", "an nhieu dau mo xong dau bung tren ben phai", "Đau vùng bụng trên bên phải sau bữa ăn nhiều dầu mỡ thì cần lưu ý gì?", "Cứ ăn đồ béo là buồn nôn, có phải túi mật đang có vấn đề không?"],
    a: "🫃 Cơn đau do **sỏi mật** thường **dữ dội, liên tục**, ở **giữa bụng trên hoặc ngay dưới sườn phải**, kéo dài **hơn 30 phút** (có khi vài giờ), có thể kèm buồn nôn, nôn. Ăn nhiều chất béo, ít chất xơ làm tăng nguy cơ sỏi mật. Nhưng đau bụng trên còn nhiều nguyên nhân khác — cần khám mới biết.\n• Đang chờ khám: **ăn ít dầu mỡ**, tránh món làm đau; thuốc giảm đau không kê đơn thì hỏi dược sĩ\n🩺 Cơn đau bụng **kéo dài hơn 30 phút** → đi khám **trong ngày**.\n🚨 Đi **cấp cứu / gọi 115** nếu: đau bụng **dữ dội, đột ngột**; đau lan ra lưng kèm nôn; **sốt cao, rét run**; **vàng da, vàng mắt** — đừng tự lái xe.",
    src: NHS("Gallstones"),
  },
  {
    id: "H009",
    title: "Đi bộ thì đau mỏi bắp chân, nghỉ thì hết",
    q: ["Đi bộ một đoạn là bắp chân đau tê, nghỉ tí lại hết.", "Cứ đi bộ lâu là chân bị mỏi và đau, ngồi xuống lại bình thường.", "Ba anh đi chợ được một đoạn phải dừng vì đau chân.", "Đau chân khi vận động, nghỉ thì hết có phải thiếu máu không?", "di mot luc te chan nghi ngoi thi het la bi gi", "Sau khi đi bộ một lúc thì hai bàn chân tê rần, ngồi nghỉ mới hết, có thể do đâu?"],
    a: "🚶 Đau, mỏi, nóng rát hay khó chịu ở **bắp chân, đùi, bàn chân khi đi bộ**, **nghỉ vài phút thì đỡ** là dấu hiệu điển hình của **bệnh động mạch ngoại biên** — mảng xơ vữa làm hẹp động mạch chân, máu tới cơ không đủ khi vận động.\n• Dễ gặp hơn ở người **hút thuốc, tiểu đường, bệnh tim, mỡ máu cao, huyết áp cao**, bệnh thận chạy thận, từng đột quỵ; hay gặp ở nam trên 50 tuổi\n• Bỏ thuốc lá; giữ huyết áp, mỡ máu, đường huyết, cân nặng ổn; đi bộ xen kẽ nghỉ — hỏi bác sĩ trước khi bắt đầu tập\n• Chăm sóc bàn chân: giày vừa vặn, vết xước vết loét đi khám sớm\n🩺 Có triệu chứng này → khám **Tim mạch** để kiểm tra mạch máu chân.\n🚨 Cấp cứu / **115** nếu chân hay bàn chân **lạnh, tái, tím, tê** đột ngột; **đau ngực, khó thở** kèm đau chân; chân đau cả khi nghỉ không hết; chân sưng nóng đỏ, có vết loét mới, sốt.",
    src: MED("Peripheral artery disease – legs"),
  },
  {
    id: "H010",
    title: "Mỏi mắt, đau đầu sau làm máy tính",
    q: ["Làm máy tính cả ngày xong hai bên thái dương đau âm ỉ.", "Ngồi nhìn màn hình lâu là đau đầu vùng thái dương.", "Cứ chiều làm việc là đau đầu, nghỉ mắt một lúc thì đỡ.", "Chồng mình làm văn phòng hay đau hai bên thái dương.", "lam may tinh lau bi dau dau hai ben thai duong", "Hay bị đau nhức hai bên thái dương sau khi làm việc máy tính cả ngày là do gì?"],
    a: "💻 **Mỏi mắt** do nhìn màn hình lâu (nhất là **từ 2 giờ liền trở lên** mỗi ngày) có thể gây **đau đầu**, mắt mỏi, rát, ngứa, khô hoặc chảy nước, nhìn mờ, mỏi cổ vai lưng, khó tập trung. Nhìn màn hình thì **chớp mắt ít hơn** nên mắt khô hơn.\n• Hay nặng thêm do: màn hình chói, ánh sáng quá tối / quá sáng, ngồi sai tư thế, bàn làm việc không hợp, gió quạt / máy lạnh thổi vào mắt, căng thẳng, mệt, mắt cận chưa đeo kính đúng\n• Thường **đỡ khi cho mắt nghỉ** — xen giờ nghỉ, chủ động chớp mắt\n🩺 Tự chăm sóc mà không đỡ → khám **Mắt** (có khi là bệnh mắt cần điều trị).\n🚨 Đau đầu **đột ngột dữ dội**, kèm yếu liệt, méo miệng, nói khó, lú lẫn → gọi **115**.",
    src: MAYO("Eyestrain"),
  },
  {
    id: "H011",
    title: "Mắt nhiều ghèn, đỏ mắt (viêm kết mạc)",
    q: ["Sáng ngủ dậy mắt có nhiều ghèn vàng là sao?", "Mắt cứ đóng ghèn sau khi ngủ, có bị viêm không?", "Ghèn mắt trắng đục, hơi dính ở khóe mắt mỗi sáng.", "Con anh ngủ dậy mắt dính lại vì nhiều ghèn.", "sang ngu day mat co nhieu ghen vang la bi gi", "Sáng ngủ dậy thấy mắt có nhiều ghèn hơn bình thường, lúc nào thì cần đi khám?"],
    a: "👁️ Mắt **đỏ, cộm như có cát, ngứa, chảy nước, ghèn dính mi** (thường cả hai mắt) hay gặp ở **viêm kết mạc** — ghèn có thể lây.\n• Lau ghèn bằng bông sạch nhúng nước đun sôi để nguội, **mỗi mắt một miếng bông**\n• Chườm khăn mát vài phút; tạm ngưng kính áp tròng\n• Rửa tay thường xuyên; giặt vỏ gối, khăn mặt bằng nước nóng; **không dùng chung khăn, gối**, đừng dụi mắt\n• Hỏi dược sĩ thuốc nhỏ mắt phù hợp — trẻ dưới 2 tuổi phải có đơn bác sĩ; đừng tự dùng thuốc nhỏ mắt có kháng sinh / corticoid\n🩺 Khám mắt nếu **em bé** bị đỏ mắt có ghèn, không đỡ sau **7 ngày**.\n⚠️ **Khám ngay trong ngày** nếu: **đau mắt**, sợ ánh sáng, **nhìn mờ / thấy chớp sáng, đường gợn sóng**, mắt đỏ rất nhiều, hoặc **bé dưới 1 tháng tuổi** đỏ mắt có ghèn.",
    src: NHS("Conjunctivitis"),
  },
  {
    id: "H012",
    title: "Rát lưỡi, bỏng rát miệng",
    q: ["Ăn cam hay dứa là đầu lưỡi bị rát, tại sao?", "Đầu lưỡi cứ xót khi ăn đồ chua hoặc cay.", "Lưỡi không loét mà ăn trái cây chua vẫn đau.", "Mẹ anh ăn chanh là than đầu lưỡi bỏng rát.", "dau luoi bi xot khi an chua co thieu chat khong", "Đầu lưỡi bị rát khi ăn đồ chua dù trước đây không bị, có thể do gì?"],
    a: "👅 Cảm giác **bỏng rát lưỡi / miệng** (có khi kèm khô miệng, đắng hoặc vị kim loại, tê) mà nhìn vào thường không thấy gì — có lúc không tìm ra nguyên nhân, có lúc do bệnh khác:\n• **Khô miệng** (do thuốc, bệnh), **nấm miệng**\n• **Thiếu chất**: sắt, kẽm, folate, vitamin nhóm B (B1, B2, B6, B12)\n• Dị ứng thức ăn, phẩm màu, vật liệu nha khoa, sản phẩm vệ sinh răng miệng; **trào ngược dạ dày**; một số thuốc (nhất là thuốc huyết áp)\n• Thói quen cắn, đẩy lưỡi, nghiến răng; chải răng quá mạnh, dùng nước súc miệng quá nhiều; răng giả không vừa\n• Tiểu đường, suy giáp; lo âu, căng thẳng\n• Tạm **bớt đồ chua, cay, nước có ga**, bỏ thuốc lá\n🩺 Rát kéo dài → khám **Răng Hàm Mặt** hoặc bác sĩ để tìm nguyên nhân (có thể cần xét nghiệm).",
    src: MAYO("Burning mouth syndrome"),
  },
  {
    id: "H013",
    title: "Móng vàng, dày, giòn (nấm móng)",
    q: ["Móng chân cái tự nhiên vàng rồi dày lên, bị gì vậy?", "Móng chân sần sùi, dễ vụn, có phải nấm không?", "Móng chân đổi màu vàng và khó cắt.", "Ba anh có móng chân dày cứng nhiều năm, nên xử lý sao?", "mong chan vang day cung va vun la nam mong ha", "Móng chân cái đổi màu vàng và dày lên từ từ, có thể là nấm móng không?"],
    a: "🦶 Móng **giòn, dày lên, đổi màu vàng hoặc trắng**, bắt đầu từ mép móng rồi lan ra, có khi vụn hoặc bong — hay gặp ở **nấm móng** (chủ yếu móng chân). Dễ bị khi chân hay ẩm, nóng, mang giày bít lâu, hoặc nấm kẽ chân không chữa.\n• Chữa nấm kẽ chân sớm; cắt móng ngắn; giữ chân **sạch, khô**, thay tất mỗi ngày; mang dép ở phòng tắm chung, giày vừa và rộng mũi\n• **Không dùng chung** khăn, giày, bấm móng\n• Hỏi dược sĩ thuốc bôi móng — thường phải bôi **6–12 tháng**; khỏi là khi móng mới mọc lại khoẻ từ gốc\n🩺 Khám **Da liễu** nếu nặng, bôi không đỡ, lan sang móng khác, hoặc **đang bị tiểu đường** / suy giảm miễn dịch (thuốc uống cần xét nghiệm máu theo dõi).",
    src: NHS("Fungal nail infection"),
  },
  {
    id: "H014",
    title: "Khàn tiếng",
    q: ["Giọng bị khàn cả tháng không khỏi là sao?", "Không đau họng nhưng nói chuyện cứ khàn khàn.", "Anh bị mất giọng nhẹ, uống nước vẫn không hết.", "Mẹ mình khàn tiếng lâu ngày, có cần nội soi không?", "khan tieng hon 3 tuan co nguy hiem khong", "Bị khàn tiếng kéo dài dù không đau họng thì nên kiểm tra gì?"],
    a: "🗣️ Khàn tiếng, mất tiếng hay do **viêm thanh quản** — thường sau cảm cúm, hoặc do dị ứng (bụi, khói), **trào ngược dạ dày**, ho lâu ngày, hay **hắng giọng**. Thường khỏi trong **1–2 tuần**.\n• Nói ít; **đừng thì thầm, đừng nói to**\n• Uống nhiều nước; giữ không khí ẩm; súc họng nước muối ấm (không cho trẻ nhỏ)\n• Tránh thuốc lá, chỗ khói bụi; bớt cà phê, rượu bia\n🩺 Khám **Tai Mũi Họng** nếu **không đỡ sau 2 tuần**, hoặc hay bị khàn tiếng tái đi tái lại. Nuốt rất đau, rất khó → khám ngay trong ngày.\n🚨 **Khó thở** → gọi **115** / đi cấp cứu, đừng tự lái xe.",
    src: NHS("Laryngitis"),
  },
  {
    id: "H015",
    title: "Vướng đờm, dịch nhầy ở họng",
    q: ["Cổ họng lúc nào cũng có cảm giác vướng đờm mà không ho.", "Cứ muốn khạc nhổ nhưng không có gì ra.", "Sáng nào cũng thấy nhớt ở cổ, nuốt nước bọt khó chịu.", "Ba anh cứ nói có đờm mắc trong cổ họng suốt ngày.", "vuong dom co hong khong ho la viem hong ha", "Cổ họng cứ vướng đờm dù không ho, thường do nguyên nhân nào?"],
    a: "😮‍💨 Cảm giác vướng đờm, nhầy ở cổ thường do **dịch nhầy ở mũi xoang chảy xuống họng** — sau cảm cúm, viêm xoang, do khói thuốc / ô nhiễm, **dị ứng** (phấn hoa, bụi, lông thú), polyp mũi. Thường tự hết.\n• Uống nhiều nước; **nhấp từng ngụm nước lạnh** thay vì cứ khạc / đằng hắng\n• Xông hơi (ngồi trong phòng tắm có vòi sen nước nóng) cho đờm loãng; súc họng nước muối\n• Rửa mũi nước muối, tối đa 3 lần/ngày (pha mới mỗi ngày); hỏi dược sĩ thuốc thông mũi\n🩺 Khám **Tai Mũi Họng** nếu kéo dài **vài tuần**, hoặc có thêm đau họng, **nuốt khó**, mất khứu giác.",
    src: NHS("Catarrh"),
  },
  {
    id: "H017",
    title: "Miệng đắng, đổi vị",
    q: ["Sáng ngủ dậy miệng đắng nghét là bị gì?", "Đánh răng rồi mà vẫn thấy đắng miệng.", "Đêm ngủ bình thường nhưng sáng dậy miệng đắng khó chịu.", "Mẹ anh hay bị đắng miệng lúc mới ngủ dậy.", "sang ngu day mieng dang co phai bi gan khong", "Mỗi sáng thức dậy miệng đắng, có đáng lo không?"],
    a: "👄 **Đổi vị, miệng có vị lạ** có thể do:\n• Răng miệng: **viêm nướu**, khô miệng, tổn thương trong miệng\n• **Thuốc**: thuốc tuyến giáp, vài kháng sinh (clarithromycin, rifampin…), thuốc hoá trị…\n• Cảm cúm, viêm xoang, viêm họng; hút thuốc nhiều; thiếu vitamin B12 hoặc kẽm\n• Vị giác thường trở lại sau khi hết cảm; hút thuốc thì bỏ thuốc\n🩺 Vị lạ **không hết**, hoặc kèm triệu chứng khác (đau bụng, ợ nóng, sụt cân, vàng da) → đi khám.",
    src: MED("Taste – impaired"),
  },
  {
    id: "H020",
    title: "Bụng sôi ùng ục",
    q: ["Bụng cứ kêu ọc ọc dù không đói là sao?", "Ngồi yên mà bụng sôi liên tục, nghe rõ luôn.", "Ăn xong bụng vẫn réo ùng ục có vấn đề gì không?", "Con anh bụng kêu suốt nhưng không than đau.", "bung soi lien tuc co phai roi loan tieu hoa", "Bụng hay sôi ùng ục dù không đói, có phải rối loạn tiêu hóa không?"],
    a: "🫃 Tiếng sôi bụng là do **ruột co bóp đẩy thức ăn** — đa số **bình thường**, nghĩa là đường tiêu hoá đang làm việc; sôi nhiều hơn **sau ăn** hoặc khi **tiêu chảy**. Sôi bụng kèm triệu chứng khác thì có thể do tiêu chảy nhiễm trùng, dị ứng thức ăn, bệnh viêm ruột…\n🩺 Đi khám nếu kèm: **đi ngoài ra máu**, buồn nôn / nôn, **tiêu chảy hoặc táo bón kéo dài**.\n🚨 Đi cấp cứu nếu **đau bụng dữ dội, bụng chướng căng, nôn liên tục, không xì hơi / không đi ngoài được** — có thể tắc ruột.",
    src: MED("Abdominal sounds"),
  },
  {
    id: "H024",
    title: "Thèm nhai đá",
    q: ["Dạo này cứ thích nhai đá lạnh, có phải thiếu chất không?", "Không uống nước đá cũng phải nhai đá mới chịu.", "Anh nghiện nhai đá, ngày nào cũng tìm đá ăn.", "Mẹ anh cứ nhai đá liên tục, có liên quan thiếu máu không?", "them an da vien lien tuc co phai thieu sat", "Dạo này em cứ thèm ăn đá lạnh, ngày nào cũng nhai đá. Cơ thể bị gì vậy?"],
    a: "🧊 Thèm và nhai đá liên tục gọi là **pagophagia** — một dạng thèm ăn thứ không có dinh dưỡng. Nó **hay đi kèm thiếu sắt** (có hoặc chưa thiếu máu), dù chưa rõ vì sao; ít gặp hơn là thiếu chất khác, hoặc liên quan căng thẳng, rối loạn ám ảnh cưỡng chế.\n• **Đừng tự uống sắt** — đi khám, **xét nghiệm máu** (công thức máu, dự trữ sắt) để biết có thiếu không\n🩺 Nên khám sớm, nhất là khi kèm **mệt, da xanh, hụt hơi, chóng mặt**.",
    src: MAYO("Chewing ice: a sign of iron deficiency?"),
  },
  {
    id: "H025",
    title: "Khô mắt, cộm mắt khi nhìn màn hình",
    q: ["Nhìn điện thoại một lúc là mắt khô như có cát.", "Làm máy tính lâu mắt cứ cộm và cay.", "Mắt không đỏ nhưng cứ chớp liên tục vì khô.", "Vợ anh làm văn phòng hay bị khô mắt vào buổi chiều.", "nhin man hinh lau mat kho va mo la bi gi", "Mắt hay bị khô và cộm khi nhìn màn hình lâu, nên chăm sóc thế nào?"],
    a: "👁️ **Khô mắt**: rát, cộm như có gì trong mắt, đỏ, sợ ánh sáng, nhìn mờ, mỏi mắt, có khi lại **chảy nước mắt** (phản xạ). Nhìn màn hình lâu thì **chớp mắt ít** nên nước mắt bay hơi nhanh; ngoài ra do tuổi tác, gió, khói, không khí khô, dị ứng, một số thuốc, bệnh tuyến giáp, thiếu vitamin A…\n• **Nghỉ giữa giờ**, chủ động chớp mắt hoặc nhắm mắt một lúc\n• Đặt màn hình **thấp hơn tầm mắt**\n• Không để quạt, máy lạnh, máy sấy thổi thẳng vào mắt; phòng khô thì dùng máy tạo ẩm; tránh khói thuốc\n• Khô mắt lâu ngày: hỏi dược sĩ **nước mắt nhân tạo** và nhỏ đều\n🩺 Khám **Mắt** nếu không đỡ, mắt cứ đỏ, đau, mỏi.",
    src: MAYO("Dry eyes"),
  },
  {
    id: "H026",
    title: "Chảy máu cam",
    q: ["Trời lạnh khô là mũi anh hay chảy máu.", "Sáng ngủ dậy ngoáy mũi nhẹ cũng chảy máu.", "Máu cam tự nhiên chảy một ít rồi tự hết, có sao không?", "Con anh hay chảy máu mũi khi thời tiết hanh khô.", "troi kho hay chay mau cam phai lam sao", "Hay bị chảy máu cam khi trời khô, có cần kiểm tra gì không?"],
    a: "🩸 **Chảy máu cam** hay do **ngoáy mũi, xì mũi quá mạnh**, **niêm mạc mũi khô** khi thời tiết thay đổi; ít hơn do chấn thương, bệnh đông máu, thuốc chống đông.\n**Cầm máu đúng cách**: ngồi, **cúi người ra trước**, há miệng thở; **bóp chặt phần mềm của mũi** (ngay trên lỗ mũi) **10–15 phút** — đừng ngửa đầu ra sau.\n• 24 giờ sau đó: đừng xì hay ngoáy mũi, tránh đồ uống nóng, rượu bia, mang vác nặng, nằm thẳng\n🩺 Đi khám nếu hay bị lại, **trẻ dưới 2 tuổi** chảy máu cam, có dấu hiệu thiếu máu (hồi hộp, hụt hơi, da xanh), đang uống **thuốc chống đông**, có bệnh đông máu.\n🚨 Đi **cấp cứu** nếu bóp đúng cách **hơn 10–15 phút** không cầm, chảy rất nhiều, nôn ra máu nuốt vào, sau va đập đầu, hoặc kèm yếu, chóng mặt, khó thở.",
    src: NHS("Nosebleed"),
  },
  {
    id: "H029",
    title: "Uống sữa bị đầy hơi, tiêu chảy",
    q: ["Uống sữa xong bụng chướng và xì hơi liên tục.", "Cứ uống sữa bò là đau bụng, đi ngoài.", "Anh uống sữa tươi không đường vẫn bị đầy bụng.", "Con mình uống sữa xong hay sôi bụng, có phải không dung nạp lactose?", "uong sua vao bi day hoi dau bung la sao", "Mỗi lần uống sữa là bụng đầy hơi và đi ngoài, có thể không dung nạp lactose không?"],
    a: "🥛 Đau bụng, **đầy hơi, xì hơi, sôi bụng**, tiêu chảy (hoặc táo bón), buồn nôn — xuất hiện vài phút tới vài giờ sau khi uống sữa — hay gặp ở **không dung nạp lactose**: cơ thể **thiếu men lactase** để tiêu hoá đường sữa. Cũng có thể xảy ra sau nhiễm trùng ruột, bệnh celiac, bệnh viêm ruột.\n• Uống **lượng nhỏ hơn** hoặc tránh đồ có lactose thì đỡ; **đừng tự bỏ hẳn nhóm thực phẩm** khi chưa hỏi bác sĩ / chuyên gia dinh dưỡng\n• Không dung nạp khác với **dị ứng thức ăn**\n🩺 Đi khám nếu triệu chứng cứ lặp lại, thay đổi đi ngoài / đầy bụng **kéo dài 3 tuần**, đi ngoài ra máu, **sụt cân không rõ lý do**.\n🚨 **Sưng môi, miệng, họng, lưỡi** hoặc khó thở → gọi **115** (dị ứng nặng).",
    src: NHS("Lactose intolerance"),
  },
  {
    id: "H030",
    title: "Đầy bụng sau ăn bánh mì / đồ từ lúa mì",
    q: ["Ăn bánh mì xong bụng cứ trướng lên.", "Cứ ăn bánh mì là anh bị đầy hơi, có phải dị ứng gluten không?", "Ăn mì, bánh mì đều thấy bụng khó chịu.", "Mẹ anh ăn bánh mì xong hay đau bụng và xì hơi.", "an banh mi bi day bung co phai khong dung nap gluten", "Hay bị đầy bụng và ợ hơi sau khi ăn bánh mì, có thể do gluten không?"],
    a: "🍞 Đầy bụng sau ăn bánh mì có nhiều nguyên nhân, không nhất thiết là gluten. Riêng **bệnh celiac** là bệnh tự miễn: ăn **gluten** (có trong lúa mì, lúa mạch, lúa mạch đen) thì ruột non bị tổn thương, gây **đầy bụng, xì hơi, tiêu chảy, đau bụng, khó tiêu, táo bón**, kèm mệt, **sụt cân**, phát ban ngứa.\n• **Đừng tự cắt gluten** trước khi hỏi bác sĩ — đổi chế độ ăn có thể ảnh hưởng xét nghiệm\n🩺 Có triệu chứng kéo dài, hoặc **người thân ruột thịt bị celiac** → đi khám để được xét nghiệm.",
    src: NHS("Coeliac disease"),
  },
  {
    id: "H031",
    title: "Đang ngủ giật mình, thở hổn hển (ngưng thở khi ngủ?)",
    q: ["Đang ngủ tự nhiên giật mình tỉnh dậy như không thở được.", "Đêm nào cũng có lúc tỉnh giấc vì cảm giác hụt hơi.", "Ngủ ngáy xong có lúc im bặt rồi giật mình thở mạnh.", "Chồng mình đang ngủ tự nhiên bật dậy hít một hơi thật sâu.", "dang ngu tu nhien tinh giac hut hoi co phai ngung tho khi ngu", "Có lúc đang ngủ tự nhiên giật mình tỉnh dậy như bị hụt hơi, nguyên nhân nào thường gặp?"],
    a: "😴 Hay tỉnh giấc ban đêm kèm **thở hổn hển, khịt, nghẹn**; **ngáy to, thở ngưng rồi thở lại**; ban ngày **buồn ngủ, khó tập trung**, sáng dậy đau đầu — là dấu hiệu của **ngưng thở khi ngủ**.\n• Dễ gặp hơn khi: **thừa cân, cổ to**, lớn tuổi, gia đình có người bị, uống rượu, hút thuốc, amidan to, **ngủ nằm ngửa**, bệnh phổi tắc nghẽn\n• Không chữa thì có thể thành chuyện nghiêm trọng; đang buồn ngủ ban ngày nhiều thì **đừng lái xe**\n🩺 Khám (Hô hấp / chuyên khoa giấc ngủ) — rủ người ngủ cùng đi theo để kể lại.\n🚨 Khó thở dữ dội lúc đang thức, đau ngực, tím môi → gọi **115**.",
    src: NHS("Sleep apnoea"),
  },
  {
    id: "H032",
    title: "Đứng lên bị chóng mặt, tối sầm",
    q: ["Đứng lên khỏi giường là thấy choáng vài giây.", "Ngồi lâu đứng dậy mắt tối sầm rồi hết.", "Cúi xuống đứng lên tự nhiên chóng mặt.", "Mẹ anh mỗi lần đứng dậy đều phải vịn vào tường.", "dung len dot ngot bi choang la thieu mau ha", "Cứ thay đổi tư thế là chóng mặt xoay vòng vài giây, có thể do tiền đình không?"],
    a: "🌀 Chóng mặt, choáng khi **đứng dậy hay đổi tư thế** thường do **tụt huyết áp tư thế**. Huyết áp thấp có thể kèm buồn nôn, nhìn mờ, yếu, lú lẫn, ngất. Hay gặp ở người lớn tuổi, có thai, tiểu đường, dùng một số thuốc.\n• **Đứng dậy từ từ** khi đang nằm / ngồi\n• Ăn bữa nhỏ, chia nhiều bữa, nghỉ một chút sau ăn; **uống thêm nước**; hạn chế rượu bia\n• Tránh ngồi / đứng quá lâu, tránh cúi người hay đổi tư thế đột ngột\n🩺 Hay bị chóng mặt hoặc ngất → đi khám (đang uống thuốc huyết áp, lợi tiểu thì mang theo).\n🚨 **Ngất không tỉnh lại**, **đau ngực, khó thở**, thấy rất mệt bất thường → gọi **115**.",
    src: NHS("Low blood pressure (hypotension)"),
  },
  {
    id: "H033",
    title: "Đau lưng dưới",
    q: ["Sáng ngủ dậy lưng dưới cứng và đau, đi lại mới đỡ.", "Nằm ngủ cả đêm xong thức dậy đau thắt lưng.", "Đau lưng buổi sáng có phải do thoát vị đĩa đệm không?", "Ba anh sáng nào cũng phải ngồi một lúc mới đứng thẳng được.", "ngu day sang som bi dau that lung la sao", "Ngủ dậy bị đau lưng dưới, đi lại một lúc mới đỡ, nguyên nhân nào hay gặp?"],
    a: "🧍 Đau lưng thường đỡ dần với chăm sóc tại nhà:\n• **Giữ vận động**, sinh hoạt bình thường — **đừng nằm lì trên giường**\n• Chườm lạnh hoặc chườm ấm (bọc khăn); tập các bài giãn lưng; đi bộ, bơi, yoga cũng giúp\n• Thuốc giảm đau: hỏi dược sĩ / bác sĩ trước\n🩺 Đi khám nếu sau **vài tuần** không đỡ, đau làm không sinh hoạt được, **sụt cân không rõ lý do**, có khối u / sưng / lưng biến dạng, **đau hơn về đêm**, khi ho, hắt hơi.\n⚠️ Khám ngay trong ngày nếu **sốt, rét run**, đau dữ dội đột ngột hoặc tăng nhanh.\n🚨 Đi **cấp cứu / gọi 115** nếu: **tê, yếu cả hai chân**; **tê vùng mông, bộ phận sinh dục**; **bí tiểu hoặc tiểu / đại tiện không tự chủ**; đau ngực; đau sau tai nạn nặng.",
    src: NHS("Back pain"),
  },
  {
    id: "H035",
    title: "Đỏ mắt khi ngủ dậy",
    q: ["Sáng ngủ dậy một bên mắt đỏ ngầu nhưng không đau.", "Ngủ dậy thấy lòng trắng mắt đỏ một mảng.", "Một mắt đỏ sau khi ngủ, không biết có phải viêm kết mạc không?", "Mẹ anh thức dậy thấy mắt đỏ một bên, thị lực vẫn bình thường.", "ngu day thay mot ben mat do la bi gi", "Mắt đỏ một bên sau khi ngủ dậy nhưng không đau, có cần đi khám ngay không?"],
    a: "👁️ Mắt đỏ có nhiều nguyên nhân; hay gặp là **viêm kết mạc** (thường cả hai mắt, kèm cộm, ngứa, chảy nước, ghèn). Đừng dụi mắt, đừng tự nhỏ thuốc có kháng sinh / corticoid.\n⚠️ **Khám mắt ngay trong ngày** nếu: **đau mắt**, **sợ ánh sáng**, **nhìn mờ / thấy chớp sáng, đường gợn sóng**, mắt đỏ rất nhiều (một hay hai bên), hoặc **bé dưới 1 tháng tuổi** đỏ mắt.\n🩺 Không có các dấu hiệu trên mà sau **7 ngày** không đỡ → đi khám.",
    src: NHS("Conjunctivitis"),
  },
  {
    id: "H036",
    title: "Sưng môi sau ăn (dị ứng thức ăn?)",
    q: ["Ăn tôm xong môi hơi sưng, có phải dị ứng không?", "Mỗi lần ăn một món nào đó môi lại phù lên.", "Môi dưới sưng nhẹ sau bữa ăn nhưng không đau.", "Con anh ăn bánh xong môi sưng, cần theo dõi gì?", "an xong moi bi sung nhe co phai di ung thuc an", "Thỉnh thoảng môi bị sưng nhẹ sau khi ăn một số món, có thể là dị ứng không?"],
    a: "🚨 **Gọi 115 ngay** nếu sau ăn: **môi, miệng, lưỡi, họng sưng nhanh**; thở rất nhanh hay khó thở; **họng thắt lại, khó nuốt**; da / môi tái xanh, xám; **lú lẫn, lơ mơ, chóng mặt**, ngất — đó là dị ứng nặng. Có bút tiêm adrenaline thì dùng ngay rồi vẫn gọi 115; đừng tự lái xe.\n\n🍤 **Dị ứng thức ăn** có thể gây: sưng môi, mặt, quanh mắt; ngứa, nổi mề đay; chóng mặt; ho, khò khè, khàn giọng; hắt hơi, nghẹt mũi; buồn nôn, nôn, đau bụng, tiêu chảy — có thể ngay sau ăn hoặc vài ngày sau.\n• Ghi lại món đã ăn; **đọc kỹ nhãn**, báo người nấu / người nhà, nhà trường về món bị dị ứng\n• Đừng tự cắt bỏ thực phẩm khi chưa hỏi bác sĩ\n🩺 Nghi dị ứng thức ăn (cho mình hay cho con) → đi khám.",
    src: NHS("Food allergy"),
  },
  {
    id: "H037",
    title: "Hắt hơi liên tục, ngứa mũi (viêm mũi dị ứng)",
    q: ["Sáng ngủ dậy cứ hắt hơi cả chục cái liên tục.", "Vừa mở mắt là sổ mũi và hắt hơi.", "Sáng nào cũng hắt hơi thành từng tràng, ban ngày lại bình thường.", "Vợ anh cứ dọn phòng ngủ xong là hắt hơi liên tục.", "sang som hat hoi lien tuc co phai di ung mui", "Mỗi sáng thức dậy hay hắt hơi liên tục một tràng, có thể do dị ứng bụi không?"],
    a: "🤧 **Hắt hơi, ngứa mũi, sổ mũi hoặc nghẹt mũi**, có khi ngứa đỏ chảy nước mắt — vài phút sau khi gặp chất gây dị ứng — là **viêm mũi dị ứng**. Hay do **mạt bụi nhà**, **lông / vảy da thú nuôi**, phấn hoa, nấm mốc.\n• Tránh tác nhân: giặt chăn ga ở **60°C trở lên**; lau bụi bằng khăn ẩm; máy hút bụi có lọc HEPA; tắm chải cho thú nuôi, không cho vào phòng ngủ; nhà khô ráo, thoáng\n• Hỏi dược sĩ: thuốc kháng dị ứng, xịt mũi corticoid, xịt nước muối; thuốc xịt thông mũi chỉ dùng ngắn (không quá 5 ngày, không dùng cho trẻ dưới 6 tuổi)\n🩺 Đi khám nếu nặng hơn, hen suyễn nặng thêm, ảnh hưởng giấc ngủ / sinh hoạt, không rõ nguyên nhân, hoặc thuốc ở nhà thuốc không đỡ.",
    src: NHS("Allergic rhinitis"),
  },
  {
    id: "H038",
    title: "Hụt hơi, thở dốc khi gắng sức",
    q: ["Leo hai tầng lầu là thở không ra hơi, có bình thường không?", "Trước đi cầu thang bình thường mà giờ leo một chút đã hụt hơi.", "Đi bộ nhanh là tim đập mạnh và khó thở.", "Ba anh dạo này leo cầu thang phải dừng nghỉ liên tục.", "leo cau thang bi tho doc co phai yeu tim", "Đi cầu thang lên một tầng đã thở dốc hơn trước, có phải do ít vận động không?"],
    a: "🫁 Hụt hơi hay gặp do hen, nhiễm trùng ngực, **thừa cân**, **hút thuốc**, cơn hoảng sợ; nghiêm trọng hơn là bệnh phổi tắc nghẽn, xơ phổi, **suy tim**.\n🩺 Đi khám nếu khó thở **nặng dần với việc thường ngày**, hoặc khi **nằm thẳng**; kèm **phù mắt cá chân**; ho **từ 3 tuần** trở lên.\n⚠️ Khám ngay trong ngày nếu thở gắng hơn bình thường, buồn nôn / nôn, **ho ra máu**, đau / sưng một bên chân, tim đập nhanh, loạn nhịp.\n🚨 Gọi **115** nếu **khó thở dữ dội** (thở hổn hển, nghẹt, không nói hết câu), **tức, nặng ngực**, đau lan ra tay, lưng, cổ, hàm, **môi / da tái xanh, xám**, lú lẫn đột ngột.",
    src: NHS("Shortness of breath"),
  },
  {
    id: "H040",
    title: "Đầu gối kêu lục cục",
    q: ["Ngồi xổm đứng lên đầu gối cứ kêu lục cục.", "Gập chân nghe tiếng rắc ở đầu gối nhưng không đau.", "Đầu gối kêu khi leo cầu thang có phải thoái hóa không?", "Ba anh ngồi xổm là đầu gối kêu răng rắc.", "gap goi nghe loc coc khi ngoi chom co sao khong", "Đầu gối phát ra tiếng lục cục khi ngồi xổm nhưng không đau có đáng ngại không?"],
    a: "🦵 Đầu gối **kêu lục cục mà không đau là bình thường**. Còn **kêu kèm đau** thì nên được khám sớm.\n• Đau gối: hạn chế dồn sức lên gối (tránh đứng lâu), chườm đá bọc khăn **tối đa 20 phút, mỗi 2–3 giờ**; thuốc giảm đau không kê đơn hỏi dược sĩ\n🩺 Đau gối **không đỡ sau vài tuần** → khám Cơ xương khớp.\n⚠️ Khám ngay trong ngày nếu: đau rất dữ dội; **không cử động / không đứng được** trên chân đó; sưng nhiều hoặc **gối biến dạng**; gối bị **kẹt, khuỵu**, hoặc **kêu kèm đau**; sốt, rét run, gối nóng đỏ.",
    src: NHS("Knee pain"),
  },
];

// ── tìm theo nghĩa ─────────────────────────────────────────────────────────────────────────────
type Vec = Map<string, number>;
// trọng số theo độ hiếm (IDF) trên chính các câu mẫu: cụm có ở mọi thẻ ("là sao", "có phải", "bị gì") gần như không tính,
//   cụm riêng của một thẻ ("quai hàm", "nhai đá", "ghèn") tính nhiều
let IDF: Map<string, number> | null = null;
// + độ hiếm trong CÂU NÓI THƯỜNG (lomiSymptomKbBg.json: số câu chứa mỗi mảnh chữ, trên ~3.500 câu của các bộ đo — trừ bộ giữ riêng;
//   tạo lại bằng scripts/lomi-audit/b0/kbbg.test.ts): "có nguy hiểm không", "muốn", "khi gặp" là cách hỏi chung, không phải triệu chứng
export let KB_MODE = 2;
export const _kbMode = (m: number) => { KB_MODE = m; _kbReset(); };
const bgDf = (BG as { n: number; df: Record<string, number> }).df;
const bgN = (BG as { n: number }).n;
const idf = () => {
  if (IDF) return IDF;
  const df = new Map<string, number>();
  const docs = KB.map((c) => new Set(c.q.flatMap((q) => classFeats(q.toLowerCase().replace(FRAME, " ").replace(/\s+/g, " ").trim()))));
  for (const d of docs) for (const f of d) df.set(f, (df.get(f) ?? 0) + 1);
  IDF = new Map([...df].map(([f, n]) => {
    const card = Math.log((1 + docs.length) / (1 + n));
    const bg = Math.log((1 + bgN) / (1 + (bgDf[f] ?? 0)));
    return [f, KB_MODE === 0 ? card : KB_MODE === 1 ? card * bg : card + bg];
  }));
  return IDF;
};
// khung câu hỏi chung ("có nguy hiểm không", "là bị gì", "có phải… không") bỏ ra trước khi so — giống nhau ở mọi thẻ, và ở cả câu hỏi
//   bệnh Lomi chưa có ("bệnh Marfan có nguy hiểm không" từng khớp thẻ "tai lục cục" chỉ vì chung khung hỏi)
const FRAME = /\b(có nguy hiểm không|co nguy hiem (khong|ko|k)|nguy hiểm không|có (sao|gì|đáng lo|đáng ngại|bình thường|nghiêm trọng) (không|ko|hông)|co (sao|gi) (khong|ko|k)|(có )?đáng (lo|ngại) không|là (bị )?(sao|gì)|la (bi )?(sao|gi)|bị gì( vậy| vay| thế)?|bi gi( vay)?|(là |la )?(do|vì|vi) (đâu|dau|gì|gi)|(vì|tại) sao|(nguyên nhân|nguyen nhan) (nào|gì|nao|gi)( thường gặp| thuong gap)?|có thể (do|là) (gì|đâu)|(thì |thi )?(nên|cần|nen|can) (làm|lam|lưu ý|luu y|kiểm tra|kiem tra|chăm sóc|cham soc|xử lý|xu ly) (gì|thế nào|sao|gi)|(có )?cần đi khám (ngay )?không|lúc nào (thì )?cần đi khám|có phải|co phai|phải không|thế nào|không em|vậy em|vậy|vay|em ơi|ạ)\b/giu;
const vec = (t: string): Vec => {
  const w = idf();
  const m = new Map<string, number>();
  for (const f of classFeats(t.toLowerCase().replace(FRAME, " ").replace(/\s+/g, " ").trim())) {
    const x = w.get(f);
    if (x && x > 0) m.set(f, x);
  }
  let n = 0;
  for (const v of m.values()) n += v * v;
  n = Math.sqrt(n) || 1;
  for (const [k, v] of m) m.set(k, v / n);
  return m;
};
const cos = (a: Vec, b: Vec) => {
  let s = 0;
  for (const [k, v] of a) {
    const u = b.get(k);
    if (u) s += v * u;
  }
  return s;
};
let IDX: { card: KbCard; v: Vec }[] | null = null;
export const _kbReset = () => {
  IDX = null;
  IDF = null;
};
const index = () => (IDX ??= KB.flatMap((card) => card.q.map((q) => ({ card, v: vec(q) }))));

/** Thẻ gần nhất theo nghĩa: {card, score, second} — score = độ giống với câu mẫu gần nhất, second = của thẻ khác gần nhất. */
export function kbNearest(raw: string): { card: KbCard; score: number; second: number } | null {
  const v = vec(raw);
  const best = new Map<string, number>();
  for (const it of index()) {
    const s = cos(v, it.v);
    if (s > (best.get(it.card.id) ?? 0)) best.set(it.card.id, s);
  }
  const ranked = [...best].sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  const card = KB.find((c) => c.id === ranked[0][0])!;
  return { card, score: ranked[0][1], second: ranked[1]?.[1] ?? 0 };
}

// ngưỡng chọn bằng số liệu (05/12, src/test/tmp/kb.test.ts): bỏ từng câu mẫu ra so với phần còn lại (169) — đúng thẻ 82, nhầm 7 (thường là
//   thẻ gần, vd khô mắt / mỏi mắt); 702 câu không phải sức khoẻ của 6 bộ đo — lọt 14 → chỉ dùng khi bộ phân loại nghiêng về sức khoẻ VÀ
//   Lomi đang bí / hỏi lại chung (xem AiAssistant "grp-kb", "frame-kb")
export const KB_MIN = 0.35;
export const KB_GAP = 0.08;

/** Câu đáp có nguồn cho câu này, hoặc null. */
export function symptomKbReply(raw: string): string | null {
  const r = kbNearest(raw);
  if (!r || r.score < KB_MIN || r.score - r.second < KB_GAP) return null;
  return `${r.card.a}\n\n📚 Nguồn: ${r.card.src}. Lomi đối chiếu ngày 05/12/2026. Kiến thức tham khảo chung — Lomi không chẩn đoán được qua tin nhắn; có bệnh nền, đang mang thai hay cho trẻ nhỏ thì hỏi bác sĩ nha 🩺`;
}

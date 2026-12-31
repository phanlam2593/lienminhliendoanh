import {nonSkinObject} from "./viSkinSign";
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
  // ── 05/12 tối: H041–H080 (ChatGPT đợt 2, có câu trích nguồn) — Claude tự mở từng trang; H075 (ợ hơi) bỏ vì trang healthdirect không đọc
  //   được; trang healthdirect khác thay bằng trang NHS / MedlinePlus cùng chủ đề Claude đọc được; H080 dùng trang NHS "Snoring".
  {
    id: "H041",
    title: "Tê bì, châm chích tay chân",
    q: ["Sáng ngủ dậy tay em bị tê cứng một lúc mới hết là sao?", "Nằm ngủ hay bị tê từ bàn tay xuống mấy ngón, có đáng lo không?", "Tại sao đang ngủ tự nhiên tay bị kiến bò, phải vẫy một hồi mới hết?", "Dạo này cứ thức dậy là hai bàn tay tê tê, ban ngày lại bình thường.", "tay ngu day bi te la sao", "nam ngu bi te ngon tay hoai", "Ba anh ngủ dậy thường bị tê cả bàn tay, có cần đi khám không?", "Tối qua em nằm xem điện thoại rồi ngủ quên, sáng nay tay cứ châm chích mãi nên muốn hỏi thử."],
    a: "🖐️ **Tê bì, châm chích, kiến bò** ở tay chân thường do **nằm / ngồi đè** lên chỗ đó — hết khi bỏ sức đè ra và máu lưu thông lại.\n• Nguyên nhân khác: tiểu đường, đau thần kinh toạ (tê từ lưng xuống chân), thở quá nhanh, dây thần kinh bị chèn ở lưng / cổ, uống nhiều rượu, ăn uống thiếu chất, một số thuốc, tổn thương thần kinh sau chấn thương\n🩺 Đi khám nếu **lúc nào cũng tê**, tê **cứ quay lại**, hoặc kéo dài.",
    src: NHS("Pins and needles"),
  },
  {
    id: "H042",
    title: "Ợ chua, ợ nóng, trào ngược",
    q: ["Ăn xong cứ bị ợ lên vị chua ở cổ là bệnh gì?", "Nằm xuống sau khi ăn là em thấy nóng rát từ bụng lên ngực.", "Tại sao cứ ăn no là cổ họng có vị chua chua?", "Em hay ợ nóng sau bữa tối, có phải dạ dày có vấn đề không?", "an xong hay bi o chua", "nam xuong la bi trao nguoc", "Mẹ em ăn xong thường ợ chua và nóng ngực, nên làm sao?", "Mấy hôm nay em ăn tối xong nằm nghỉ một chút là thấy dịch chua trào lên miệng, muốn hỏi nguyên nhân."],
    a: "🔥 **Ợ nóng** (nóng rát giữa ngực) và **vị chua trong miệng** là do axit dạ dày trào ngược lên. Có thể kèm ho / nấc hay lặp lại, khàn giọng, hôi miệng, đầy bụng, buồn nôn. Thường **nặng hơn sau ăn, khi nằm và khi cúi người**.\n• Hay do: cà phê, cà chua, rượu bia, sô-cô-la, đồ béo / cay; thừa cân, hút thuốc, mang thai, căng thẳng; một số thuốc (giảm đau kháng viêm như ibuprofen); thoát vị hoành\n• **Nên**: ăn bữa nhỏ, chia nhiều bữa; giảm cân nếu thừa cân; tìm cách thư giãn; kê cao đầu giường 10–20 cm (chồng thêm gối có thể làm nặng hơn)\n• **Tránh**: món làm bạn bị; ăn **trong 3–4 giờ trước khi ngủ**; quần áo bó eo; hút thuốc; rượu bia; tự ngưng thuốc bác sĩ kê\n• Hay bị: hỏi dược sĩ\n🩺 Đi khám nếu bị **gần như ngày nào**, đổi thói quen + thuốc ở nhà thuốc không đỡ, **nuốt bị vướng**, hay nôn, **sụt cân không rõ lý do**.",
    src: NHS("Heartburn and acid reflux"),
  },
  {
    id: "H043",
    title: "Phù chân, mắt cá chân",
    q: ["Đứng bán hàng cả ngày tối về hai chân sưng phù là sao?", "Ngồi làm việc lâu thấy mắt cá chân to lên, sáng ngủ dậy lại đỡ.", "Tại sao càng về chiều chân em càng sưng?", "Ấn ngón tay vào chân thấy lõm một lúc mới trở lại bình thường.", "dung lau bi phu chan", "ngoi lau mat ca chan bi sung", "Ba anh lớn tuổi, chiều nào hai bàn chân cũng sưng, có nguy hiểm không?", "Mẹ em làm việc phải đứng suốt ngày, gần đây tối về tháo dép thấy chân hằn và sưng hơn bình thường."],
    a: "🦶 **Phù** ở mắt cá, bàn chân, cẳng chân (da căng bóng, ấn vào lõm) thường tự hết.\n• Hay do: **đứng / ngồi một tư thế quá lâu**, ăn mặn, thừa cân, mang thai, một số thuốc (vài thuốc huyết áp, thuốc tránh thai, nội tiết, chống trầm cảm, corticoid), giãn tĩnh mạch, bệnh tuyến giáp; ngoài ra chấn thương, côn trùng cắn, **bệnh thận, gan, tim**, cục máu đông, nhiễm trùng\n• **Nên**: kê chân cao khi nghỉ, đi bộ nhẹ nhàng, giày rộng đế mềm; **tránh** đứng / ngồi lâu, đồ bó\n🩺 Đi khám nếu tự chăm sóc vài ngày không đỡ, nặng dần, hoặc đã có bệnh tim / thận / tĩnh mạch chân.\n⚠️ Khám **ngay trong ngày** nếu: phù **một bên** không rõ lý do; phù nhiều, đau, xuất hiện **đột ngột**; chỗ phù đỏ, nóng; sốt, rét run; phù cả mặt / bụng; bị tiểu đường mà chân phù.\n🚨 Gọi **115** nếu kèm **khó thở**, **tức / đau ngực**, ho ra máu, tim đập mạnh, choáng, lú lẫn, vã mồ hôi.",
    src: NHS("Swelling (oedema)"),
  },
  {
    id: "H044",
    title: "Chuột rút (vọp bẻ) ban đêm",
    q: ["Đang ngủ tự nhiên bắp chân co cứng đau điếng là sao?", "Đêm nào em cũng bị chuột rút chân, phải ngồi dậy mới đỡ.", "Tại sao đang ngủ chân tự nhiên co rút không duỗi ra được?", "Người lớn tuổi hay bị vọp bẻ ban đêm có phải thiếu canxi không?", "chuot rut bap chan luc ngu", "dem nao cung bi bop chan", "Ba em gần đây ngủ hay giật mình vì bắp chân co rút đau, có cần khám không?", "Ban ngày mẹ em đi làm bình thường nhưng cứ đến nửa đêm lại đau co cứng bắp chân."],
    a: "🦵 **Chuột rút ban đêm**: cơ bắp chân (đôi khi bàn chân, đùi) **co cứng đột ngột** lúc ngủ. Đa số **không rõ nguyên nhân** — có thể do cơ mỏi, vấn đề thần kinh. Dễ gặp hơn khi **lớn tuổi**, mang thai; liên quan: mất nước, ít vận động, một số thuốc, bệnh thận, tiểu đường, tuyến giáp, bệnh mạch máu chân…\n• **Đang bị**: duỗi chân, kéo bàn chân hướng lên; xoa bóp; đi lại hoặc lắc chân; tắm nước ấm\n• **Phòng**: uống đủ nước, bớt rượu bia và cà phê, giãn cơ / đạp xe nhẹ trước khi ngủ, nới chăn ở cuối giường\n🩺 Đi khám nếu chuột rút làm mất ngủ, ngày mệt; hoặc kèm **yếu cơ, teo cơ**.\n⚠️ Khám ngay nếu co rút **dữ dội không dứt**, hoặc sau khi tiếp xúc thuốc trừ sâu, hoá chất, kim loại nặng.",
    src: MAYO("Night leg cramps"),
  },
  {
    id: "H045",
    title: "Gàu, bong vảy da đầu (viêm da tiết bã)",
    q: ["Da đầu em bong từng mảng trắng, gãi ra như vảy là bị gì?", "Tóc mới gội hôm qua mà hôm nay da đầu đã có nhiều gàu.", "Da đầu vừa ngứa vừa có vảy vàng hơi nhờn thì sao?", "Gàu nhiều quanh chân tóc và sau tai có phải nấm không?", "da dau bong vay trang nhieu", "toc nhieu gau va ngua", "Chồng em bị gàu thành từng mảng lớn, đổi dầu gội vẫn không hết.", "Em cứ mặc áo đen là thấy vai đầy những vảy trắng rơi xuống, muốn biết có phải bệnh da đầu không."],
    a: "💆 Da đầu **bong vảy, gàu dai dẳng**, mảng **nhờn có vảy trắng / vàng**, ngứa — hay gặp ở **viêm da tiết bã** (không lây). Có thể ở lông mày, râu, cạnh mũi, tai, mí mắt, ngực; ở em bé gọi là cứt trâu. Hay nặng lên khi **căng thẳng, mệt mỏi, giao mùa**.\n• Nguyên nhân chưa rõ (nấm men Malassezia, da nhiều dầu, miễn dịch…)\n• Có khi tự hết; nhiều người cần dầu gội / sản phẩm đặc trị lâu dài — hỏi dược sĩ, bác sĩ da liễu\n🩺 Khám **Da liễu** nếu khó chịu làm mất ngủ / ảnh hưởng sinh hoạt, ngại ngùng lo lắng, nghi da bị nhiễm trùng, hoặc tự chăm sóc không đỡ.",
    src: MAYO("Seborrheic dermatitis"),
  },
  {
    id: "H046",
    title: "Cục mềm dưới da (u mỡ?)",
    q: ["Tự nhiên sờ thấy cục mềm dưới da ở cánh tay là sao?", "Có một cục nhỏ dưới da, ấn vào hơi di chuyển được.", "Nổi cục ở lưng nhưng không đau, có nguy hiểm không?", "Cục dưới da lớn chậm qua nhiều tháng có phải u mỡ?", "noi cuc mem duoi da", "co cuc duoi da an thay di chuyen", "Ba em có cục mềm dưới da bụng, không đau nhưng ngày càng to, có nên khám không?", "Em tắm mới để ý có một khối nhỏ dưới da vai, sờ thấy mềm nên muốn tìm hiểu."],
    a: "🫧 **U mỡ** là cục mỡ **mềm, nhũn**, nằm ngay dưới da, ấn thì **hơi di chuyển**, thường **không đau**, lớn **chậm** — hay ở vai, ngực, tay, lưng, mông, đùi. U mỡ **vô hại**, thường không cần chữa.\n• Nhưng **không tự kết luận được** — cục nào mới xuất hiện cũng nên cho bác sĩ xem\n🩺 Đi khám nếu: có **cục mới** ở bất kỳ đâu; cục **đau, đỏ, nóng**; cục **cứng, không di động**; cục **to lên** (nhất là to nhanh trong vài tuần).",
    src: `${NHS("Lipoma")}; Cleveland Clinic — Lipomas`,
  },
  {
    id: "H047",
    title: "Đi tiểu nhiều, tiểu đêm",
    q: ["Đêm nào em cũng phải dậy đi tiểu ba bốn lần, tại sao?", "Ngủ chưa được bao lâu đã buồn tiểu, có bình thường không?", "Người lớn tuổi tiểu đêm nhiều có phải do tuổi tác?", "Tại sao ban ngày bình thường mà tối cứ đi vệ sinh liên tục?", "dem nao cung di tieu nhieu lan", "ngu mot dem day di tieu may lan", "Ba anh ngoài 65 tuổi đêm nào cũng dậy đi tiểu nhiều lần.", "Em ngủ rất dễ tỉnh giấc, mỗi lần tỉnh lại đều muốn đi tiểu nên sáng dậy rất mệt."],
    a: "🚻 Đa số người ngủ được **6–8 tiếng không cần dậy đi tiểu**; phải dậy tiểu đêm nhiều gọi là **tiểu đêm**.\n• Hay do: **nhiễm trùng đường tiểu**, **phì đại tuyến tiền liệt** (nam trung niên, lớn tuổi), viêm niệu đạo, viêm âm đạo, **cà phê**; ít hơn: rượu, lo âu, tiểu đường kiểm soát kém, mang thai, bàng quang tăng hoạt, thuốc lợi tiểu, bệnh thần kinh…\n• Tiểu đêm: **bớt uống nước trước khi ngủ**, bớt rượu và cà phê\n• **Ghi nhật ký đi tiểu** (giờ, lượng) mang theo khi khám\n🩺 Đi khám nếu tiểu nhiều / gấp mà không phải do mang thai hay uống nhiều nước, nước tiểu **có máu / đục**, tiểu không tự chủ.\n⚠️ Đi khám **ngay** nếu kèm **sốt, đau lưng / hông, nôn, rét run**; hoặc khát nhiều, ăn nhiều, mệt, **sụt cân nhanh**.",
    src: MED("Frequent or urgent urination"),
  },
  {
    id: "H048",
    title: "Nghiến răng",
    q: ["Con em ngủ cứ nghiến răng ken két nghe rất rõ, sao vậy?", "Đang ngủ mà hai hàm cứ cắn chặt vào nhau có sao không?", "Sáng ngủ dậy thấy hàm mỏi, có phải ban đêm nghiến răng?", "Trẻ nhỏ nghiến răng khi ngủ có cần điều trị không?", "tre ngu hay nghien rang", "ngu nghien rang ken ket", "Con trai anh 6 tuổi ngủ thường nghiến răng, có ảnh hưởng răng không?", "Vợ em bảo đêm nào em cũng nghiến răng, sáng dậy răng hơi ê nên muốn hỏi."],
    a: "😬 **Nghiến răng** (hay xảy ra khi ngủ) có thể gây **đau hàm**, răng mòn / mẻ, ê buốt, đau đầu, đau tai, ngủ không ngon. Không phải lúc nào cũng rõ nguyên nhân; hay gặp nhất là **căng thẳng, lo âu**; ngoài ra ngáy / ngưng thở khi ngủ, một số thuốc, hút thuốc, uống nhiều rượu bia, cà phê.\n• **Nên**: tìm cách thư giãn (thở chậm, nghe nhạc, tập thể dục); ngủ đúng giờ, phòng tối yên tĩnh; đau hàm thì chườm lạnh bọc khăn 20–30 phút; khám răng định kỳ\n• **Tránh**: hút thuốc, rượu bia, cà phê; nhai kẹo cao su / đồ cứng khi đang đau hàm\n🩺 Gặp **nha sĩ** nếu răng mòn / ê buốt, đau hàm–mặt–tai, người ngủ cùng nói bạn nghiến răng, hoặc **lo con nghiến răng**. Khám bác sĩ nếu cần giúp về căng thẳng, lo âu.",
    src: NHS("Teeth grinding (bruxism)"),
  },
  {
    id: "H049",
    title: "Táo bón ở người lớn",
    q: ["Mấy ngày rồi em không đi ngoài được, bụng cứ khó chịu.", "Đi vệ sinh phải rặn rất lâu, phân cứng và khô là bị gì?", "Em đi ngoài ít hơn trước, có phải táo bón không?", "Cứ có cảm giác muốn đi nhưng ngồi mãi không ra.", "tao bon nhieu ngay", "di cau phan cung va kho", "Mẹ em lớn tuổi thường xuyên phải rặn khi đi ngoài, có cách nào an toàn không?", "Em ăn uống không thay đổi nhiều nhưng gần đây đi vệ sinh khó khăn, phân cứng thành cục."],
    a: "🚽 **Táo bón**: đi ngoài **dưới 3 lần / tuần** hoặc ít hơn thường lệ; phân khô, cứng, vón cục; phải rặn, đau, cảm giác chưa đi hết. Có thể kèm đau bụng, đầy hơi, buồn nôn.\n• Hay do: **ít chất xơ, uống ít nước, ít vận động**, nhịn đi ngoài, đổi chế độ ăn / giờ giấc, tác dụng phụ thuốc, căng thẳng; hay gặp khi mang thai, sau sinh, trên 65 tuổi\n• **Nên**: tăng chất xơ **từ từ** (rau, trái cây, yến mạch), uống nhiều nước, đi vệ sinh đúng giờ và thong thả, kê chân lên ghế thấp cho gối cao hơn hông, vận động mỗi ngày; không đỡ thì hỏi dược sĩ thuốc nhuận tràng (dùng ngắn ngày)\n• **Tránh**: rượu bia; nhịn khi buồn đi; tự móc phân; tự ngưng thuốc đang dùng\n🩺 Đi khám nếu chữa không đỡ hoặc hay bị lại, hay đầy bụng / đau bụng, **đi ngoài ra máu**, thói quen đi ngoài **đổi đột ngột**, **sụt cân không rõ lý do**, lúc nào cũng mệt.",
    src: NHS("Constipation"),
  },
  {
    id: "H050",
    title: "Táo bón ở trẻ nhỏ",
    q: ["Bé nhà em mấy ngày mới đi ị một lần, phân cứng.", "Con cứ khóc mỗi lần đi ngoài, có phải bị táo bón?", "Trẻ nhỏ rặn đỏ mặt nhưng không đi được là sao?", "Bé đi ngoài thành viên nhỏ như phân dê có bình thường không?", "be di ngoai phan cuc cung", "tre nho may ngay moi di cau", "Con gái anh 3 tuổi thường nhịn đi ngoài vì sợ đau, giờ phải làm sao?", "Mấy hôm nay bé cứ trốn vào góc nhà khi muốn đi vệ sinh rồi lại không chịu đi."],
    a: "👶 Trẻ có thể đang **táo bón** nếu: đi **dưới 3 lần / tuần**, phân to cứng hoặc **viên nhỏ như phân dê**, rặn / đau khi đi, có chút máu khi đi, biếng ăn hoặc đau bụng đỡ sau khi đi; trẻ trên 1 tuổi có thể **dây phân ra quần**.\n• Hay do: ăn ít rau trái, uống ít nước, bị ép / ngắt quãng lúc tập ngồi bô, lo lắng. Đi đau thì trẻ **nín lại**, càng nín càng táo\n• **Nên**: cho ăn đa dạng, nhiều rau trái; uống đủ nước; tập thói quen **ngồi bô / toilet đều đặn** (sau bữa ăn, trước khi ngủ) và **khen** dù có đi hay không; chân đặt phẳng trên sàn hoặc bậc kê; cho trẻ vận động\n• Đừng cáu giận khi trẻ dây bẩn — bình tĩnh, trấn an\n🩺 Nghĩ trẻ táo bón thì **đưa đi khám sớm** — để lâu càng khó chữa (bác sĩ có thể kê thuốc nhuận tràng, không tự mua cho trẻ).",
    src: NHS("Constipation in children"),
  },
  {
    id: "H051",
    title: "Ngứa hậu môn",
    q: ["Tối nằm ngủ là vùng hậu môn ngứa dữ dội, tại sao?", "Ngứa quanh hậu môn cả ngày, càng gãi càng khó chịu.", "Đi vệ sinh xong hậu môn cứ ngứa râm ran là sao?", "Bé nhà em hay gãi mông lúc nửa đêm, có phải nhiễm giun?", "ngua hau mon ban dem", "ngua quanh mong khong het", "Con em thường xuyên gãi hậu môn khi ngủ, cần kiểm tra gì?", "Ban ngày em không để ý nhưng tối nằm xuống lại thấy ngứa quanh hậu môn rất khó chịu."],
    a: "🩲 **Ngứa hậu môn** có nhiều nguyên nhân:\n• **Ngứa nhiều về đêm**, thấy con gì như sợi chỉ trong phân → **giun kim** (nhất là trẻ em)\n• Có **máu đỏ tươi** khi đi ngoài → trĩ; ngứa cả chỗ khác → bệnh da (chàm, vảy nến); lở, sưng → nấm hoặc bệnh lây qua đường tình dục; dùng lâu kem corticoid, kháng sinh…\n• **Nên**: rửa nhẹ bằng nước sau khi đi ngoài và trước khi ngủ, **thấm khô** (không chà); đồ lót cotton rộng; ăn nhiều chất xơ\n• **Tránh**: gãi (cắt móng ngắn, đeo găng cotton ban đêm); lạm dụng khăn ướt; xà phòng / phấn có mùi thơm; rặn mạnh; cà phê, rượu, đồ cay, cam chanh nếu làm nặng\n• Dược sĩ tư vấn được kem bôi và thuốc giun kim — **trẻ dưới 2 tuổi, bà bầu, đang cho bú thì hỏi bác sĩ**\n🩺 Đi khám nếu ngứa **không hết** hoặc tái lại, đau, **phân có máu (đỏ sẫm / đen)**, chảy máu / rỉ dịch, thói quen đi ngoài thay đổi, có thay đổi lạ quanh hậu môn.",
    src: NHS("Itchy bottom"),
  },
  {
    id: "H052",
    title: "Loét miệng, nhiệt miệng",
    q: ["Trong miệng tự nhiên nổi một vết loét trắng rất đau.", "Ăn đồ chua là vết loét trong má xót kinh khủng.", "Tại sao cứ vài tuần em lại bị một vết nhiệt miệng?", "Có một đốm trắng ở mặt trong môi, chạm vào đau.", "nhiet mieng lien tuc", "loet mieng an cay rat", "Mẹ em hay bị loét miệng, mỗi lần ăn uống đều đau.", "Em tưởng cắn trúng má nhưng mấy ngày rồi vết trắng vẫn còn, muốn biết có phải nhiệt miệng."],
    a: "👄 **Loét miệng** thường **tự lành trong 1–2 tuần**, ít khi nguy hiểm.\n• Hay do: **cắn trúng má**, răng giả / niềng cọ, bỏng vì đồ nóng, kem đánh răng gây kích ứng, **căng thẳng, mệt mỏi**; ngoài ra nội tiết, di truyền, thiếu vitamin, một số thuốc, mới bỏ thuốc lá\n• **Nên**: bàn chải lông mềm, uống đồ mát bằng ống hút, ăn đồ mềm, khám răng định kỳ\n• **Tránh**: đồ quá cay, mặn, chua; đồ cứng giòn; đồ uống quá nóng / chua\n• Dược sĩ tư vấn được nước súc miệng, gel giảm đau\n🩺 Khám bác sĩ / nha sĩ nếu vết loét **quá 3 tuần**, khác hẳn mọi lần (to, sát họng), chảy máu, đỏ đau hơn, hoặc có loét chỗ khác trên người / sưng đau khớp — loét lâu ngày đôi khi là dấu hiệu bệnh nặng, nên đi kiểm tra.",
    src: NHS("Mouth ulcers"),
  },
  {
    id: "H053",
    title: "Khô miệng",
    q: ["Ngủ dậy miệng khô khốc, lưỡi dính vào vòm miệng.", "Cả ngày cứ phải uống nước vì miệng khô, sao vậy?", "Nói chuyện lâu là miệng khô khó phát âm.", "Miệng khô dù em không thấy khát có phải bệnh không?", "mieng luc nao cung kho", "ngu day kho mieng", "Ba em uống nhiều loại thuốc và gần đây miệng rất khô, có liên quan không?", "Em thường phải nhấp nước liên tục khi nói chuyện vì cảm giác trong miệng không có nước bọt."],
    a: "💧 **Khô miệng** là khi miệng không tiết đủ nước bọt: môi nứt, lưỡi khô ráp, giảm vị, đau họng, rát miệng, khát liên tục, khó nói / nhai / nuốt, nước bọt đặc.\n• Hay do: **nhiều loại thuốc**, **mất nước**, xạ / hoá trị, một số bệnh (tiểu đường, Sjögren, Parkinson…), thuốc lá, rượu, căng thẳng, **thở bằng miệng**\n• **Nên**: uống nước thường xuyên, ngậm đá viên / kẹo không đường, nhai kẹo cao su không đường; thở bằng mũi, dùng máy tạo ẩm ban đêm; ăn đồ mềm, ẩm; chăm sóc răng kỹ\n• **Bớt**: đồ ngọt, cà phê, rượu, nước chua, đồ khô cứng, thuốc lá\n🩺 Đi khám nếu khô miệng **không hết**, **khó nuốt**, **rát bỏng** trong miệng, hoặc có **mảng trắng** trong miệng.",
    src: MED("Dry mouth"),
  },
  {
    id: "H054",
    title: "Nấc cụt",
    q: ["Em bị nấc cụt liên tục cả tiếng đồng hồ không hết.", "Tại sao cứ ăn xong là em bị nấc?", "Nấc liên tục làm em khó nói chuyện và khó ngủ.", "Bị nấc cả ngày có phải dấu hiệu bệnh gì không?", "nac cut lien tuc khong het", "bi nac ca tieng dong ho", "Ông em bị nấc từ sáng tới tối, ăn uống cũng khó, nên làm gì?", "Đang ăn cơm bình thường tự nhiên em nấc liên tục, đến giờ vẫn chưa dừng."],
    a: "🫢 **Nấc** là cơ hoành co thắt ngoài ý muốn; thường **tự hết sau vài phút**. Hay do đồ ăn uống nóng, cay, hít khói; đôi khi do phẫu thuật bụng, bệnh ở phổi / bụng trên, đột quỵ — thường không rõ nguyên nhân.\n• Mẹo hay dùng (không chắc hiệu quả): uống một ly nước lạnh, nín thở, ăn một muỗng đường, thở vào túi giấy\n🩺 Nấc **kéo dài hơn vài ngày** → đi khám.",
    src: MED("Hiccups"),
  },
  {
    id: "H055",
    title: "Đau gót chân",
    q: ["Đi làm đứng cả ngày về đau nhức gót chân là sao?", "Đứng trên nền cứng lâu là gót chân đau nhói.", "Đi bộ nhiều một lúc thì phần dưới gót chân bắt đầu đau.", "Gót chân đau khiến em ngại đứng lâu làm việc.", "dung lau dau got chan", "di bo nhieu bi dau got", "Ba em làm bảo vệ phải đứng lâu, gần đây đau gót chân liên tục.", "Em đổi giày mấy lần mà cứ đi làm về là vùng gót chân lại đau."],
    a: "🦶 Đau gót có nhiều nguyên nhân: **viêm cân gan chân** (đau nhói giữa vòm bàn chân và gót, đau nhất lúc mới bước, nghỉ thì đỡ), viêm gân Achilles (đau sau gót), viêm bao hoạt dịch… Dễ bị khi tập quá sức, **đứng lâu trên nền cứng**, thừa cân.\n• **Nên**: nghỉ và kê cao gót; chườm đá bọc khăn **tối đa 20 phút, mỗi 2–3 giờ**; giày rộng, gót thấp, đế mềm; lót đế / đệm gót mềm; giãn cơ nhẹ đều đặn; giảm cân nếu thừa cân; thuốc giảm đau không kê đơn hỏi dược sĩ\n• **Tránh**: đi / đứng lâu (nhất là đi chân đất), giày cao gót, giày chật mũi nhọn\n🩺 Đi khám nếu đau nhiều, nặng dần, hay bị lại, **không đỡ sau 2 tuần**, tê / châm chích bàn chân, hoặc **đang bị tiểu đường**.\n⚠️ Khám **ngay** nếu đau dữ dội sau chấn thương, nghe tiếng **\"rắc\"** lúc bị, bàn chân / cổ chân **biến dạng**, **không đi được**, choáng vì đau.",
    src: NHS("Heel pain"),
  },
  {
    id: "H056",
    title: "Giãn tĩnh mạch chân",
    q: ["Chân em nổi những đường gân xanh tím ngoằn ngoèo là sao?", "Đứng lâu thấy chân nặng và có những mạch máu nổi rõ.", "Tĩnh mạch ở bắp chân phồng lên, có phải bệnh không?", "Chân hay nhức mỏi cuối ngày và thấy gân nổi thành búi.", "chan noi gan xanh tim", "tinh mach chan noi ngoan ngo", "Mẹ em làm nghề bán hàng, hai chân nổi nhiều đường gân tím, có cần khám không?", "Ban đầu chỉ có vài đường gân nhỏ nhưng gần đây chân em thấy nặng và những đường mạch nổi rõ hơn."],
    a: "🦵 **Giãn tĩnh mạch**: gân xanh tím nổi ngoằn ngoèo ở chân, kèm **nặng, mỏi, nhức chân**, ngứa, da đổi màu / khô, **phù mắt cá** — thường nặng hơn khi đứng lâu, đỡ khi kê chân cao. Do van tĩnh mạch hoạt động kém.\n• Dễ bị hơn: nữ, lớn tuổi, thừa cân, mang thai, **đứng / ngồi lâu**, gia đình có người bị\n• **Nên**: giữ cân nặng hợp lý, **kê chân cao** khi được, đi bộ thường xuyên, dưỡng ẩm da khô; tránh va chạm vào chân\n• **Tránh**: đứng lâu, ngồi lâu mà không kê chân, hút thuốc\n🩺 Đi khám nếu đau, ngứa, phù chân; có **vết loét ở chân không lành sau 2 tuần**; gân nổi nặng dần.\n⚠️ Gân giãn **bị chảy máu** → khám ngay trong ngày.",
    src: NHS("Varicose veins"),
  },
  {
    id: "H057",
    title: "Móng chân mọc quặp (đâm vào thịt)",
    q: ["Mép móng chân đâm vào da làm ngón chân sưng đau.", "Cắt móng chân xong vài hôm lại bị đau ở khóe móng.", "Ngón chân cái đỏ và đau khi mang giày kín.", "Móng chân mọc lệch vào trong thịt có phải nhổ không?", "mong chan moc quat vao thit", "dau khoe mong chan", "Con em bị sưng đỏ cạnh móng chân cái, đi giày rất đau.", "Em thấy khóe móng chân cứ đâm vào da, mỗi lần chạm nhẹ cũng đau."],
    a: "🦶 **Móng quặp** hay ở **ngón cái**: ngón chân **đỏ, đau, sưng**, móng cong vào thịt.\n• **Nên**: ngâm chân **nước ấm pha muối** cho da mềm, giảm nguy cơ nhiễm trùng, rồi giữ chân khô; mang giày dép rộng; thuốc giảm đau không kê đơn hỏi dược sĩ\n• **Đừng**: tự cắt khoét móng (để móng mọc ra), cạy ngón / móng, mang giày chật mũi nhọn; phòng bằng cách đừng cắt móng quá sát\n🩺 Đi khám nếu tự chăm sóc không đỡ, ngón chân **sưng đau chảy mủ**, **sốt / rét run**, hoặc **đang bị tiểu đường**.",
    src: NHS("Ingrown toenail"),
  },
  {
    id: "H058",
    title: "Tê tay, ngón tay (hội chứng ống cổ tay)",
    q: ["Làm việc máy tính lâu bị tê ngón cái và ngón trỏ là sao?", "Ban đêm bàn tay tê, phải xoa bóp mới dễ chịu.", "Cầm điện thoại một lúc là các ngón tay châm chích.", "Tê tay kèm yếu lực cầm nắm có liên quan dây thần kinh không?", "te ngon cai ngon tro", "cam dien thoai bi te tay", "Mẹ em may vá nhiều năm, gần đây hay tê các ngón tay và cầm đồ dễ rơi.", "Em làm văn phòng, cứ gõ bàn phím lâu là ngón cái với ngón trỏ tê rần."],
    a: "✋ **Hội chứng ống cổ tay**: dây thần kinh ở cổ tay bị chèn → **đau, tê, châm chích** ngón tay / bàn tay / cánh tay, **yếu ngón cái, khó cầm nắm**. Thường bắt đầu từ từ, lúc có lúc không, **nặng hơn về đêm**.\n• Dễ bị khi: thừa cân, mang thai, việc / sở thích **gập cổ tay lặp lại hoặc nắm chặt** (dụng cụ rung), viêm khớp, tiểu đường, người nhà bị, từng chấn thương cổ tay\n• **Nên**: đeo **nẹp cổ tay ban đêm** (có thể mất tới 6 tuần mới đỡ); bớt việc gập cổ tay / nắm chặt; bài tập bàn tay; thuốc giảm đau chỉ đỡ tạm (hỏi dược sĩ)\n🩺 Đi khám nếu triệu chứng **nặng dần, không hết**, hoặc tự chăm sóc không đỡ.",
    src: NHS("Carpal tunnel syndrome"),
  },
  {
    id: "H059",
    title: "Ngón tay bị kẹt, bật lò xo",
    q: ["Co ngón tay lại rồi duỗi ra nghe tiếng bật cái cạch.", "Buổi sáng ngón tay bị kẹt, phải dùng tay kia kéo mới thẳng.", "Ngón tay gập vào rồi không duỗi ra trơn tru được.", "Cầm nắm nhiều khiến một ngón tay đau và bị khựng.", "ngon tay bi ket khi gap", "duoi ngon tay nghe bat", "Ba em làm thợ mộc, ngón tay giữa hay bị kẹt khi nắm đồ.", "Em thức dậy thấy ngón áp út gập lại, phải từ từ kéo mới duỗi thẳng được."],
    a: "☝️ **Ngón tay lò xo**: ngón tay / ngón cái **bị kẹt ở tư thế gập**, duỗi ra nghe **\"tách\"**; có thể đau ở ngón / lòng bàn tay, cứng, phải lấy tay kia kéo mới thẳng. Hay **nặng hơn buổi sáng**. Do gân ngón tay dày lên nên bị vướng; dễ gặp ở người **trên 40**, tiểu đường, viêm khớp dạng thấp.\n• Tạm bớt việc làm nặng triệu chứng; thuốc giảm đau không kê đơn hỏi dược sĩ; đôi khi tự hết\n🩺 Đi khám nếu nghĩ mình bị mà **không đỡ**, hoặc làm cản trở sinh hoạt hằng ngày.",
    src: NHS("Trigger finger"),
  },
  {
    id: "H060",
    title: "Đau khuỷu tay (khuỷu tay quần vợt)",
    q: ["Cầm đồ nặng là phía ngoài khuỷu tay đau nhói.", "Làm việc tay nhiều bị đau khuỷu tay, nghỉ rồi lại đau.", "Đánh cầu lông xong phần khuỷu tay đau khi xoay cổ tay.", "Cầm ly nước cũng thấy đau quanh khuỷu tay là sao?", "dau khuyu tay khi cam do", "lam viec tay nhieu bi dau khuyu", "Ba em làm thợ hồ, gần đây cầm bay xây là đau khuỷu tay.", "Em làm việc máy tính và thường xuyên dùng chuột, gần đây khuỷu tay đau âm ỉ."],
    a: "💪 **Đau mặt ngoài khuỷu tay**, đau hơn khi **cầm nắm, xoay cổ tay**, nhấc đồ, có thể sưng, đau xuống cẳng tay — hay gặp ở **viêm gân khuỷu tay** do **cầm nắm, vặn cổ tay lặp đi lặp lại** (gõ phím, dùng chuột, may vá, vặn tua vít, chơi cầu lông / quần vợt, nhạc cụ). Hay gặp tuổi 35–54.\n• **Nên**: tránh / bớt việc làm đau; chườm nóng hoặc lạnh bọc khăn **tối đa 20 phút, mỗi 2–3 giờ**; tập gập duỗi tay nhẹ; có thể dùng đai cẳng tay / nẹp (nhà thuốc); thuốc / gel giảm đau hỏi dược sĩ (gel ibuprofen dễ cháy — tránh lửa)\n• Thường đỡ khi được nghỉ, có khi kéo dài hơn một năm\n🩺 Đi khám nếu nghỉ ngơi + tự chăm sóc **ít nhất 2 tuần** mà vẫn đau.",
    src: NHS("Tennis elbow"),
  },
  {
    id: "H061",
    title: "Phồng rộp, bóng nước do cọ xát",
    q: ["Đi giày mới một buổi là gót chân nổi bóng nước.", "Làm việc cầm dụng cụ lâu bàn tay nổi bọng nước.", "Da bị phồng lên chứa dịch trong, có nên chọc ra không?", "Đi bộ nhiều bị rộp da ở ngón chân rất đau.", "di giay bi phong rop chan", "tay noi bong nuoc do ma sat", "Con em đi giày thể thao mới, ngón chân nổi bóng nước, nên xử lý thế nào?", "Hôm qua em đi bộ đường dài, tối về thấy gót chân có một bọng nước căng và đau."],
    a: "🩹 **Bóng nước** chủ yếu do **cọ xát** (giày mới, cầm dụng cụ), bỏng, dị ứng — thường **tự lành trong khoảng 1 tuần**.\n• **Nên**: giữ sạch (rửa nhẹ, thấm khô), dán băng mềm / băng đệm; bóng vỡ thì rửa tay trước khi chạm, để dịch chảy ra rồi băng lại; tránh giày / đồ gây ra cho tới khi lành\n• **Đừng**: tự chọc vỡ; bóc lớp da phủ hay cạy mép\n🩺 Đi khám / gọi hỏi ngay trong ngày nếu: bóng **rất đau hoặc hay bị lại**; ở chỗ lạ (mí mắt, miệng, bộ phận sinh dục); nổi nhiều bóng không rõ lý do; do **bỏng, cháy nắng, dị ứng**; có dấu hiệu **nhiễm trùng** (da nóng, đỏ, mủ xanh / vàng).",
    src: NHS("Blisters"),
  },
  {
    id: "H062",
    title: "U nang dưới da",
    q: ["Có cục tròn dưới da, giữa có chấm đen nhỏ là gì?", "Cục nổi trên lưng lâu ngày, sờ thấy tròn và hơi di động.", "Một khối nhỏ dưới da tự nhiên sưng đỏ và đau.", "Nặn cục dưới da ra chất trắng có nên không?", "noi cuc tron duoi da", "cuc duoi da co cham den", "Chồng em có cục nổi sau gáy nhiều tháng, gần đây bắt đầu đau.", "Em sờ thấy một cục nhỏ trên vai, không biết là mụn bọc hay nang dưới da."],
    a: "🔵 **U nang da** là cục **tròn** dưới da, thường chứa dịch hoặc mủ, có cái có **chấm đen nhỏ ở giữa**. Thường **vô hại**, nhiều khi không cần chữa.\n• **Đừng nặn** — vỡ ra dễ nhiễm trùng\n🩺 Đi khám nếu có cục trên da mà **không biết là gì**.\n⚠️ Cục **đau, đỏ** → khám ngay trong ngày.",
    src: NHS("Skin cyst"),
  },
  {
    id: "H063",
    title: "Trĩ",
    q: ["Đi ngoài xong thấy có cục thịt lòi ra ở hậu môn.", "Ngồi lâu thấy vùng hậu môn khó chịu và có cục sưng.", "Đi vệ sinh có máu đỏ tươi trên giấy, có phải trĩ?", "Hậu môn có búi lồi, lúc đi ngoài đau rát.", "di cau co cuc loi hau mon", "di ngoai co mau do tuoi", "Ba em bị lòi búi ở hậu môn và thường xuyên chảy máu khi đi ngoài.", "Mỗi lần đi vệ sinh xong em thấy có cục nhỏ lồi ra, một lúc sau lại tự co vào."],
    a: "🩸 **Trĩ** là mạch máu vùng hậu môn bị sưng: **máu đỏ tươi** sau khi đi ngoài, ngứa, cảm giác chưa đi hết, có nhầy, **cục lồi** quanh hậu môn, đau rát.\n• Dễ bị khi táo bón, **rặn mạnh**, mang vác nặng, mang thai, lớn tuổi, thừa cân\n• **Nên**: nhẹ nhàng đẩy búi trĩ vào nếu được; chườm đá bọc khăn; uống nhiều nước, ăn nhiều chất xơ cho phân mềm; ngâm nước ấm; giữ sạch khô, thấm nhẹ; bớt rượu, cà phê\n• **Tránh**: nhịn đi ngoài, rặn mạnh, ngồi toilet lâu; thuốc giảm đau có codein (gây táo bón); **ibuprofen khi trĩ đang chảy máu**\n• Dược sĩ tư vấn được kem bôi, thuốc nhuận tràng\n🩺 Đi khám nếu không đỡ / nặng dần, hay bị lại. **Khám ngay trong ngày** nếu sốt / rét run, chảy máu hậu môn mà không đau, rỉ mủ.\n🚨 Đi **cấp cứu** nếu **chảy máu không cầm**, ra **nhiều máu / cục máu đông**, đau dữ dội — đừng tự lái xe.",
    src: NHS("Piles (haemorrhoids)"),
  },
  {
    id: "H064",
    title: "Hôi miệng",
    q: ["Đánh răng rồi mà miệng vẫn có mùi khó chịu.", "Sáng ngủ dậy hơi thở có mùi rất nặng là sao?", "Người khác nói em bị hôi miệng dù em vệ sinh răng đều.", "Miệng có mùi dù không ăn đồ nặng mùi.", "hoi mieng du danh rang", "hoi tho co mui lien tuc", "Ba em bị hôi miệng lâu ngày dù đánh răng thường xuyên, nên đi khám đâu?", "Em không tự ngửi thấy nhưng người thân thường nhắc hơi thở có mùi, muốn biết nguyên nhân."],
    a: "😮‍💨 **Hôi miệng** hay do: đồ ăn uống nặng mùi / cay; **răng lợi có vấn đề** (viêm nướu, sâu răng, nhiễm trùng); nhịn ăn, ăn kiêng cấp tốc; khô miệng, viêm amidan, **trào ngược**; hút thuốc.\n• **Nên**: chải răng–nướu nhẹ nhàng **2 lần / ngày, mỗi lần 2 phút** với kem có fluor; **làm sạch lưỡi** mỗi ngày; làm sạch kẽ răng (chỉ / bàn chải kẽ) mỗi ngày; khám răng định kỳ; răng giả rửa sạch, tháo ra ban đêm; kẹo / kẹo cao su không đường sau món nặng mùi\n• **Tránh**: hút thuốc, rượu bia, nhiều đồ ngọt; súc nước ngay sau khi chải; chải quá mạnh đến chảy máu\n🩺 Gặp **nha sĩ** nếu tự chăm sóc vài tuần không hết, nướu **đau, chảy máu, sưng**, đau răng / răng lung lay.",
    src: NHS("Bad breath"),
  },
  {
    id: "H065",
    title: "Chảy máu chân răng (viêm nướu)",
    q: ["Đánh răng nhẹ thôi mà nướu vẫn chảy máu.", "Ăn táo xong thấy có vệt máu ở chân răng.", "Nướu sưng đỏ và dễ chảy máu là bị gì?", "Chân răng có vẻ tụt xuống, đánh răng là chảy máu.", "nuou rang chay mau", "danh rang bi chay mau", "Mẹ em đánh răng thường xuyên bị chảy máu nướu, có phải viêm lợi không?", "Gần đây em thấy nướu đỏ hơn trước và mỗi lần dùng bàn chải đều có chút máu."],
    a: "🦷 **Nướu chảy máu khi chải răng**, dùng chỉ hay ăn đồ cứng (táo), nướu **sưng đỏ, đau** — dấu hiệu **bệnh nướu**, do **mảng bám** tích tụ.\n• **Nên**: chải răng kem có fluor **ít nhất 2 lần / ngày** (nhổ bọt, đừng súc nước); làm sạch kẽ răng mỗi ngày; khám răng–cạo vôi định kỳ (nhất là khi mang thai, tiểu đường)\n• **Tránh**: súc nước súc miệng ngay sau khi chải; hút thuốc\n🩺 Gặp **nha sĩ** nếu nướu chảy máu, đau sưng, hôi miệng, hoặc **trẻ bị đau chảy máu nướu**.\n⚠️ Khám nha **gấp** nếu nướu **rất đau sưng**, **răng lung lay / rụng**, có **vết loét / mảng đỏ** hay **cục u** trong miệng / trên môi.",
    src: NHS("Gum disease"),
  },
  {
    id: "H066",
    title: "Són tiểu khi ho, cười, hắt hơi",
    q: ["Cứ ho mạnh là em bị són một chút nước tiểu.", "Cười lớn hoặc hắt hơi là nước tiểu tự rỉ ra.", "Sau sinh em khó kiểm soát việc đi tiểu.", "Đang đi bộ tự nhiên buồn tiểu gấp không nhịn được.", "ho manh bi son tieu", "cuoi la nuoc tieu ri ra", "Mẹ em lớn tuổi thường không kịp vào nhà vệ sinh, có cách nào cải thiện không?", "Từ sau khi sinh bé, mỗi lần chạy hoặc nhảy em lại bị rỉ nước tiểu một chút."],
    a: "🚺 **Són tiểu khi ho, hắt hơi, cười, vận động** là **tiểu không tự chủ do gắng sức**; còn **mắc tiểu gấp không kịp vào toilet** là **tiểu gấp**; có người bị cả hai.\n• Liên quan: mang thai / sinh nở, **cơ sàn chậu yếu**, táo bón nặng, nhiễm trùng tiểu, một số thuốc (lợi tiểu…), phì đại tuyến tiền liệt, tiểu đường, bệnh thần kinh\n• **Nên**: phòng táo bón, bỏ thuốc lá, bớt rượu và cà phê, giữ cân nặng hợp lý; **tập cơ sàn chậu (Kegel)** — tốt nhất có người hướng dẫn; dùng miếng lót khi cần\n🩺 Đi khám (Phụ khoa / Tiết niệu) nếu nước tiểu **đục hoặc có máu**, tiểu rỉ, tiểu nhiều / gấp, **tiểu buốt rát**, khó bắt đầu tiểu, **sốt**. Đừng ngại — có nhiều cách chữa.\n🚨 Đột ngột mất kiểm soát tiểu kèm **khó nói, khó đi, yếu / tê tay chân, mất thị lực, lú lẫn, ngất, mất kiểm soát đại tiện** → gọi **115**.",
    src: MED("Urinary incontinence"),
  },
  {
    id: "H067",
    title: "Khó nuốt, hay sặc khi ăn uống",
    q: ["Ăn cơm cứ có cảm giác mắc ở cổ, nuốt rất khó.", "Uống nước đôi khi bị sặc và ho liên tục.", "Nuốt thức ăn thấy đau hoặc phải nuốt nhiều lần mới xuống.", "Người lớn tuổi ăn uống chậm vì cảm giác nghẹn.", "nuot thuc an bi mac o co", "uong nuoc hay bi sac", "Ba em gần đây ăn cơm thường bị nghẹn, có khi phải nhổ thức ăn ra.", "Em không đau họng nhưng cứ nuốt là cảm giác thức ăn mắc lại giữa cổ và ngực."],
    a: "🥄 **Khó nuốt**: **ho / sặc khi ăn uống**, thức ăn trào lên (có khi lên mũi), cảm giác **mắc ở cổ / ngực**, giọng **khò khè ướt** sau ăn, chảy dãi, khó nhai; lâu ngày sụt cân, mất nước, **viêm phổi lặp lại**. Thường do một bệnh khác: trào ngược, đột quỵ, sa sút trí tuệ, Parkinson / bệnh thần kinh, bệnh phổi tắc nghẽn, một số thuốc, đôi khi ung thư vùng miệng / thực quản.\n🩺 Khó nuốt thì **nên đi kiểm tra** (bản thân, con, người lớn tuổi).\n⚠️ Khám **ngay trong ngày** nếu ho / sặc khi ăn uống, thấy **mắc kẹt** ở họng, hay trào thức ăn / sữa, khó thở sau ăn uống, hay viêm phổi.\n🚨 **Hóc dị vật, không thở / không nói được** → gọi **115** ngay.",
    src: NHS("Swallowing problems (dysphagia)"),
  },
  {
    id: "H068",
    title: "Run tay",
    q: ["Cầm ly nước mà tay cứ run nhẹ là sao?", "Đưa tay ra trước mặt thấy các ngón rung rung.", "Tay run khi cầm đũa nhưng để yên thì đỡ hơn.", "Người lớn tuổi bị run tay có phải Parkinson không?", "cam do thay tay run", "tay run khi cam dua", "Ba anh gần 70 tuổi, gần đây cầm muỗng ăn cơm thấy tay run rõ.", "Em uống cà phê xong thường thấy tay rung nhẹ, không biết có liên quan không."],
    a: "🤲 **Run** là rung lắc **ngoài ý muốn**, hay nhất ở tay. Không nguy hiểm tính mạng nhưng làm khó việc hằng ngày.\n• **Run vô căn** (hay gặp nhất) — run khi **cầm, làm** việc gì; **run kiểu Parkinson** — thường run khi tay **để yên**\n• Nguyên nhân khác: một số thuốc, rượu / cai rượu, cường giáp, bệnh gan / thận, **lo âu**, **quá nhiều cà phê**; nhiều loại không rõ lý do, có loại di truyền\n• Không thể biết có Parkinson hay không chỉ qua run tay\n🩺 Run kéo dài, nặng dần, ảnh hưởng ăn uống / viết → khám **Thần kinh**.",
    src: MED("Tremor"),
  },
  {
    id: "H069",
    title: "Đổ mồ hôi đêm",
    q: ["Ngủ máy lạnh mà đêm nào em cũng đổ mồ hôi ướt áo.", "Đang ngủ tự nhiên tỉnh dậy vì người ướt đẫm mồ hôi.", "Ban đêm ra mồ hôi nhiều dù phòng không nóng là sao?", "Gần đây em thường xuyên phải thay áo giữa đêm vì mồ hôi.", "dem ngu do mo hoi nhieu", "ngu may lanh van uot ao", "Mẹ em lớn tuổi thường xuyên đổ mồ hôi khi ngủ, có cần đi khám không?", "Em đã đổi chăn mỏng hơn nhưng vẫn có những đêm mồ hôi ra nhiều bất thường."],
    a: "🌙 **Đổ mồ hôi đêm** là ra mồ hôi tới **ướt đẫm áo, chăn ga** dù phòng mát. Hay do: **mãn kinh** (bốc hoả), **lo âu**, một số thuốc (chống trầm cảm, corticoid, giảm đau), hạ đường huyết, rượu / chất kích thích, bệnh tăng tiết mồ hôi (vô hại); có khi không rõ nguyên nhân.\n🩺 Đi khám nếu đổ mồ hôi đêm **thường xuyên, làm tỉnh giấc hoặc khiến bạn lo**, hoặc kèm **sốt / rét run**, ho, tiêu chảy, **sụt cân không rõ lý do**.",
    src: NHS("Night sweats"),
  },
  {
    id: "H070",
    title: "Nổi hạch ở cổ, dưới hàm",
    q: ["Sờ thấy một cục nhỏ hai bên cổ khi quay đầu.", "Dưới hàm có hạch nổi lên, ấn vào hơi đau.", "Cổ có cục sưng sau khi bị cảm cúm là sao?", "Hạch ở cổ nổi cả tuần vẫn chưa xẹp có nguy hiểm không?", "co cuc noi o co", "hach duoi ham bi sung", "Con em bị cảm xong nổi cục ở cổ, giờ vẫn còn sờ thấy.", "Em vô tình sờ thấy một cục nhỏ dưới hàm khi rửa mặt, không biết có phải hạch không."],
    a: "🔘 **Hạch sưng** (cục mềm, đau ở cổ, dưới cằm, nách, bẹn) thường là dấu hiệu cơ thể **đang chống nhiễm trùng** — cảm lạnh, viêm amidan, viêm tai / họng; ít hơn là bệnh do virus khác; **hiếm khi** là bệnh nặng. Thường **xẹp trong 1–2 tuần**. Đừng tự chẩn đoán.\n• Nghỉ ngơi, uống đủ nước; thuốc hạ sốt giảm đau hỏi dược sĩ (**không cho trẻ dưới 16 tuổi dùng aspirin**)\n🩺 Đi khám nếu hạch **to dần** hoặc không đỡ sau khoảng **1 tuần**; hạch **cứng, không di động**; kèm **đổ mồ hôi đêm / sốt cao**; hạch sưng mà **không bệnh gì khác**; hạch ngay **trên / dưới xương đòn**.\n⚠️ Hạch sưng mà **rất khó nuốt hoặc khó thở** → khám ngay trong ngày.",
    src: NHS("Swollen glands"),
  },
  {
    id: "H071",
    title: "Lẹo mắt",
    q: ["Mí mắt nổi cục đỏ đau như mụn là sao?", "Sát chân lông mi có cục sưng nhỏ, chạm vào đau.", "Sáng ngủ dậy mí mắt sưng và có một nốt đau.", "Mắt có hạt nhỏ ở mí, có nên tự nặn không?", "mi mat noi cuc do dau", "noi mun o chan long mi", "Con em bị nổi một nốt sưng ở mí mắt, cứ dụi mắt liên tục.", "Mấy hôm nay em thấy mí trên có cục nhỏ như mụn, càng chạm càng đau."],
    a: "👁️ **Lẹo** là cục **nhỏ, đau** trên / trong mí mắt, có thể sưng đỏ, có mủ vàng; thường một mắt, mắt có thể đỏ chảy nước nhưng **nhìn vẫn rõ**.\n• **Nên**: chườm khăn sạch nhúng **nước ấm 5–10 phút, 2–4 lần / ngày**; thuốc giảm đau không kê đơn hỏi dược sĩ (**không cho trẻ dưới 16 tuổi dùng aspirin**); tạm ngưng kính áp tròng và trang điểm mắt; rửa mặt, tẩy trang trước khi ngủ\n• **Đừng**: **nặn lẹo** hay nhổ lông mi; dùng chung khăn; dụi mắt khi chưa rửa tay\n• Cục **cứng, không đau** thường là chắp; mắt đỏ chảy nước mà không có cục thì hay là viêm kết mạc / viêm bờ mi\n🩺 Không đỡ sau **vài tuần** → khám Mắt.\n⚠️ Khám **ngay trong ngày** nếu lẹo **rất đau / sưng to**, **ảnh hưởng thị lực**, mắt ra mủ, nhiễm trùng lan ra mắt / cả mí.",
    src: NHS("Stye"),
  },
  {
    id: "H072",
    title: "Trẻ đái dầm",
    q: ["Con em đã đi học rồi mà đêm vẫn tè dầm.", "Bé ngủ say không biết buồn tiểu nên đái ra giường.", "Trẻ 7 tuổi thỉnh thoảng vẫn đái dầm có đáng lo không?", "Con từng hết đái dầm nhưng gần đây lại bị lại.", "tre lon van dai dam", "be ngu bi te dam", "Con trai anh 8 tuổi rất xấu hổ vì vẫn tè dầm ban đêm, bố mẹ nên làm gì?", "Ban ngày bé đi vệ sinh bình thường nhưng đêm ngủ sâu lại thường xuyên tè ra nệm."],
    a: "🛏️ **Đái dầm** là trẻ tè trong lúc ngủ. Hay do: trẻ **không cảm thấy buồn tiểu khi ngủ**, cơ thể **tạo nhiều nước tiểu ban đêm**, căng thẳng ở nhà / trường; đôi khi do bệnh (tiểu đường, táo bón).\n• **Nên**: cho trẻ uống đủ nước **ban ngày**; nhắc đi vệ sinh đều (4–7 lần / ngày, có lần **ngay trước khi ngủ**); **khen thưởng** việc trẻ làm được (đi vệ sinh trước khi ngủ); lót chống thấm nệm; để đèn ngủ\n• **Đừng**: **phạt hay trách mắng** — không phải lỗi của trẻ và có thể làm nặng hơn; cho uống đồ có caffeine; thường xuyên đánh thức / bế trẻ đi tiểu ban đêm (không giúp về lâu dài)\n🩺 Đi khám nếu đã thử các cách trên mà trẻ vẫn đái dầm, hoặc trẻ **đã khô hơn 6 tháng rồi đái dầm lại**.",
    src: NHS("Bedwetting"),
  },
  {
    id: "H073",
    title: "Mất nước",
    q: ["Môi khô, nước tiểu vàng đậm, có phải cơ thể thiếu nước?", "Đi ngoài nhiều lần xong người mệt và khát liên tục.", "Trời nóng làm việc ngoài trời, em thấy chóng mặt và khô miệng.", "Trẻ bị sốt không chịu uống nước có dễ mất nước không?", "dau hieu mat nuoc co the", "nuoc tieu vang dam va met", "Bà em lớn tuổi uống ít nước, gần đây hay mệt và khô miệng.", "Hôm qua em làm ngoài nắng lâu, tối về thấy khát nhiều và tiểu ít hơn mọi ngày."],
    a: "💧 **Dấu hiệu mất nước**: khát, đau đầu, choáng, **nước tiểu vàng đậm, nồng**, **tiểu ít hơn**, mệt, **khô miệng–môi–lưỡi**, mắt trũng. Ở em bé: **thóp lõm**, mắt trũng, **khóc ít / không có nước mắt**, ít tã ướt, lừ đừ hoặc quấy.\n• Hay do: **nôn, tiêu chảy**, nắng nóng lâu, sốt, đổ nhiều mồ hôi, uống nhiều rượu, thuốc lợi tiểu, tiểu đường, người phải nhờ người khác lấy nước uống\n• **Uống nước** ngay khi có dấu hiệu; buồn nôn thì **nhấp từng ngụm nhỏ**; tránh cà phê, rượu bia; nôn / tiêu chảy thì hỏi dược sĩ **oresol**; em bé vẫn **bú mẹ / sữa công thức** từng ít một, đừng pha loãng sữa; trẻ nhỏ tránh nước ép, nước ngọt có ga\n⚠️ Khám **ngay trong ngày** nếu mệt bất thường / trẻ lừ đừ, **đứng lên choáng không hết**, tiểu ít, thở nhanh, tim nhanh, trẻ khóc không nước mắt, **thóp lõm**.\n🚨 Gọi **115** nếu kèm **da / môi tái, xám, xanh tím, lốm đốm**, **da lạnh**, **khó thở**, **lú lẫn**, **lơ mơ khó đánh thức** — dấu hiệu sốc. Đừng tự lái xe.",
    src: NHS("Dehydration"),
  },
  {
    id: "H074",
    title: "Khó tiêu, đầy bụng sau ăn",
    q: ["Ăn xong thấy bụng trên khó chịu, nhanh no và đầy tức.", "Mới ăn một chút đã cảm giác no căng là sao?", "Sau bữa cơm hay buồn nôn và ợ hơi.", "Ăn xong cứ khó chịu vùng bụng trên, không biết bị gì.", "an it da thay no va kho tieu", "an xong buon non day bung", "Ba em ăn ít nhưng thường xuyên than đầy tức vùng trên bụng.", "Em không ăn quá nhiều nhưng bữa nào ăn xong cũng thấy khó chịu và muốn nằm nghỉ."],
    a: "🍽️ **Khó tiêu**: nóng rát ngực sau ăn, **no căng, đầy hơi**, buồn nôn, **ợ hơi**, xì hơi, ợ thức ăn / dịch đắng lên miệng. (Đau bụng hay đau lưng thường không phải khó tiêu.)\n• Hay do axit dạ dày kích thích; cà phê, cà chua, rượu, sô-cô-la, đồ béo / cay; thừa cân, hút thuốc, mang thai, căng thẳng; thuốc kháng viêm giảm đau (ibuprofen); thoát vị hoành; ít khi do loét dạ dày, hiếm khi ung thư\n• **Nên**: bớt trà, cà phê, nước ngọt có ga, rượu; **kê cao đầu–vai khi ngủ**; giảm cân nếu thừa cân\n• **Tránh**: ăn **trong 3–4 giờ trước khi ngủ**; đồ béo, cay, nhiều dầu mỡ; tự uống ibuprofen / aspirin khi không được kê; hút thuốc\n🩺 Đi khám nếu **hay bị**, **đau nhiều**, **sụt cân** không chủ ý, **khó nuốt**, **nôn hoài**, thiếu máu thiếu sắt, sờ thấy **khối trong bụng**, **nôn ra máu / đi ngoài ra máu**.",
    src: NHS("Indigestion"),
  },
  {
    id: "H076",
    title: "Chai chân, chai tay",
    q: ["Lòng bàn chân có vùng da cứng vàng, đi lại hơi đau.", "Gót chân và cạnh ngón chân da dày lên từng mảng.", "Làm việc đứng nhiều chân bị chai cứng là sao?", "Da chân dày cứng, cắt ra lại mọc lại.", "long ban chan bi chai", "da chan day cung va vang", "Mẹ em đi dép thường xuyên nên cạnh ngón chân chai cứng, có cần xử lý không?", "Em đi giày bảo hộ mỗi ngày, vùng dưới bàn chân ngày càng dày và cứng."],
    a: "🦶 **Chai** là vùng da **cứng, dày**, có thể đau — ở bàn chân, ngón chân, bàn tay; do **đè ép hoặc cọ xát** lặp lại (giày chật / sai cỡ, giày cao gót, đi không tất, mang vác nặng, chơi nhạc cụ…).\n• **Nên**: tất dày có đệm; giày rộng, vừa, gót thấp, đế mềm; lót đế / đệm gót mềm; **ngâm nước ấm** cho mềm rồi dùng **đá bọt / dũa chân** chà bớt; dưỡng ẩm\n• **Đừng**: **tự cắt** chỗ chai; đi / đứng lâu; giày cao gót, chật mũi nhọn\n• Dược sĩ tư vấn được miếng dán, đệm, lót giày\n🩺 **Đừng tự xử lý** nếu bị **tiểu đường, bệnh tuần hoàn, suy giảm miễn dịch** — đi khám. Cũng đi khám nếu chỗ chai **chảy máu / có mủ**, tự chăm sóc **3 tuần** không đỡ, đau nhiều.",
    src: NHS("Corns and calluses"),
  },
  {
    id: "H077",
    title: "Nấm kẽ chân (nấm da chân)",
    q: ["Kẽ ngón chân ngứa và bong da trắng là bị gì?", "Đi giày kín cả ngày, bàn chân có mùi và ngứa.", "Da giữa các ngón chân nứt và tróc vảy.", "Bàn chân ngứa nhiều sau khi tháo tất.", "ke ngon chan ngua bong da", "nam chan co bieu hien gi", "Chồng em làm công trình thường mang giày bảo hộ, kẽ chân bị ngứa và bong da.", "Em thấy da giữa ngón út và ngón áp út trắng mềm, đôi khi còn nứt và rát."],
    a: "🦶 **Nấm da chân**: **mảng trắng ngứa ở kẽ ngón**, bong tróc, đỏ, có khi **nứt chảy máu** hoặc bóng nước; để lâu có thể lan sang **móng**. **Lây** khi đi chân đất chỗ người bị (phòng thay đồ, nhà tắm chung), chạm da bị nấm; chân **ẩm, đổ mồ hôi** dễ bị.\n• **Nên**: lau khô chân (nhất là kẽ ngón) bằng cách **thấm**; khăn lau chân riêng, giặt thường xuyên; **tất cotton sạch mỗi ngày**\n• **Đừng**: gãi; đi chân đất ở nhà tắm / phòng thay đồ chung (mang dép); **dùng chung** khăn, tất, giày; mang một đôi giày quá 2–3 ngày liền; giày bí nóng\n• Nấm chân **khó tự hết** — hỏi dược sĩ kem / xịt / bột chống nấm (thường vài tuần mới đỡ)\n🩺 Đi khám nếu thuốc nhà thuốc không đỡ, **đau nhiều**, bàn chân / cẳng chân **nóng, đỏ, đau** (nhiễm trùng nặng hơn), lan sang tay, **đang bị tiểu đường** hoặc suy giảm miễn dịch.",
    src: NHS("Athlete's foot"),
  },
  {
    id: "H078",
    title: "Mụn rộp môi",
    q: ["Môi nổi cụm mụn nước li ti rồi rát là sao?", "Khóe môi có mụn nước, vài ngày sau đóng vảy.", "Mỗi lần sốt hoặc mệt là môi lại nổi mụn rộp.", "Mụn nước ở môi có lây cho người khác không?", "mun nuoc li ti tren moi", "mun rop moi tai phat", "Con em bị nổi mụn nước quanh môi, có nên cho đi học không?", "Ban đầu em thấy môi ngứa ran, hôm sau xuất hiện một cụm bóng nước nhỏ ở viền môi."],
    a: "👄 **Mụn rộp môi** thường bắt đầu bằng cảm giác **ngứa ran, rát** → trong 48 giờ nổi **cụm mụn nước nhỏ** quanh môi → vỡ, đóng vảy; thường **bắt đầu lành trong 10 ngày**. Hay tái phát khi **ốm, nắng gắt**, tới kỳ kinh.\n• **Lây** từ lúc bắt đầu ngứa ran cho tới khi lành hẳn: **đừng hôn ai**, rửa tay mỗi khi chạm vào; **tuyệt đối không hôn em bé** — rất nguy hiểm cho trẻ sơ sinh\n• **Nên**: son dưỡng chống nắng khi ra ngoài; uống đủ nước; thuốc giảm đau hỏi dược sĩ (**không cho trẻ dưới 16 tuổi dùng aspirin**); kem kháng virus ở nhà thuốc hiệu quả nhất khi bôi **ngay lúc mới ngứa ran** (chấm, đừng chà)\n• **Đừng**: chạm vào mụn (trừ lúc bôi thuốc); ăn đồ chua / mặn nếu làm rát hơn\n🩺 Đi khám nếu **10 ngày chưa bắt đầu lành**, mụn rất to / đau, **nướu sưng đau kèm lở miệng** (nhất là trẻ), suy giảm miễn dịch; **bà bầu, trẻ sơ sinh** bị thì hỏi bác sĩ.",
    src: NHS("Cold sores"),
  },
  {
    id: "H079",
    title: "Mất ngủ",
    q: ["Nằm mãi không ngủ được dù người rất mệt.", "Đang ngủ cứ tỉnh giấc giữa đêm rồi không ngủ lại được.", "Gần sáng mới chợp mắt, ban ngày buồn ngủ.", "Dạo này em ngủ rất chập chờn, sáng dậy không tỉnh táo.", "nam mai khong ngu duoc", "dem hay tinh giac khong ngu lai", "Ba em lớn tuổi thường thức giấc lúc 2 giờ sáng rồi nằm đến sáng.", "Em không uống cà phê buổi tối nhưng gần đây đêm nào cũng trằn trọc rất lâu."],
    a: "😴 **Mất ngủ**: khó vào giấc, **thức giấc nhiều lần**, nằm trằn trọc, **dậy quá sớm không ngủ lại được**, dậy vẫn mệt, ban ngày mệt, cáu, khó tập trung.\n• Hay do: **căng thẳng, lo âu, trầm buồn**; ồn; phòng quá nóng / lạnh; giường khó chịu; **rượu, cà phê, thuốc lá**; lệch múi giờ; làm ca\n• **Nên**: chỉ lên giường **khi buồn ngủ**; **thức dậy cùng giờ mỗi ngày**; thư giãn **1 giờ trước khi ngủ**; phòng tối, yên tĩnh; vận động ban ngày; nệm gối dễ chịu\n• **Tránh**: thuốc lá, rượu, trà, cà phê **trong 6 giờ trước khi ngủ**; ăn no muộn; tập thể dục 4 giờ trước khi ngủ; **xem điện thoại / TV ngay trước khi ngủ**; ngủ trưa; ngủ bù sau đêm mất ngủ; **lái xe khi buồn ngủ**\n🩺 Đi khám nếu đổi thói quen không đỡ, **mất ngủ hàng tháng**, ảnh hưởng nhiều tới cuộc sống.",
    src: NHS("Insomnia"),
  },
  {
    id: "H080",
    title: "Ngáy to",
    q: ["Chồng em ngáy rất to, có cách nào biết có nguy hiểm không?", "Ngủ chung phòng mà tiếng ngáy nghe rõ cả ngoài cửa.", "Có lúc đang ngáy tự nhiên im bặt rồi hít mạnh một cái.", "Người lớn tuổi ngáy to mỗi đêm có cần kiểm tra không?", "ngu ngay rat to", "dang ngay tu nhien ngung tho", "Ba anh ngáy to và đôi khi người nhà thấy như ngừng thở vài giây.", "Vợ em nói em ngáy lớn, thỉnh thoảng giật mình tỉnh dậy như bị hụt hơi."],
    a: "😪 **Ngáy** do lưỡi, miệng, họng, mũi **rung khi thở** lúc ngủ. Dễ ngáy hơn khi **thừa cân, hút thuốc, uống nhiều rượu, ngủ nằm ngửa**; cũng có thể do **ngưng thở khi ngủ**.\n• **Nên**: giảm cân nếu thừa cân; **ngủ nghiêng** (gối ôm, gối nêm); người ngủ cùng có thể dùng nút tai\n• **Tránh**: hút thuốc, rượu bia, **thuốc ngủ** (có thể gây ngáy)\n🩺 Đi khám nếu đổi thói quen không đỡ, ngáy ảnh hưởng nhiều tới bạn / người ngủ cùng, hoặc có dấu hiệu **ngưng thở khi ngủ**: **buồn ngủ ban ngày**, **thở ngưng rồi thở lại**, **thở hổn hển, khịt, nghẹn** khi ngủ — ngưng thở khi ngủ có thể nghiêm trọng nếu không chữa.",
    src: NHS("Snoring"),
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
  // Reject an incompatible best match, never promote the runner-up.
  if (card.id === "H004" && nonSkinObject(raw)) return null;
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

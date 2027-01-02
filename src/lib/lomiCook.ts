// 19/11 — Gợi ý món nấu ở nhà (Kir duyệt bỏ luật "không nấu ăn" cũ của #71).
// Thư viện trên máy, không gọi AI: người dùng kể nguyên liệu đang có + điều kiện (chay, không chiên, món hấp, chán món nước,
// cần nhanh, mang đi chơi…) → chọn 2 món hợp nhất kèm cách làm ngắn. Hỏi thẳng "canh chua cá nấu sao" → cách làm món đó.
// Chỉ món nhà làm phổ biến, các bước ngắn; không nêu chuyện dinh dưỡng / bệnh (câu có bệnh, bầu, kiêng, bé… để lớp sức khoẻ lo).
import { normStrict } from "@/lib/lomiAccent";

// "Thành phố" không chứa món phở, "của bố" không có cua hay bò.
// Chữ không dấu như cua, chay vẫn được giữ nguyên.
const cookText = (text: string) => normStrict(text, {
  w: {
    pho: ["phở"], cua: [], bo: ["bò", "bỏ"], nam: ["nấm"],
    chay: [], nau: ["nấu"], trung: ["trứng"], tom: ["tôm"], ga: ["gà"],
  },
});

type Method = "xao" | "hap" | "chien" | "canh" | "kho" | "luoc" | "tron" | "com";
type Dish = {
  name: string;
  /** nguyên liệu chính (dạng bỏ dấu); món chọn khi người dùng có ít nhất 1 thứ ở đây */
  ings: string[];
  method: Method;
  veg?: boolean; // làm chay được
  min: number; // phút, ước chừng
  carry?: boolean; // mang đi được
  /** tên gọi khác để nhận câu "X nấu sao" */
  alias?: string[];
  /** 25/11: món hợp bữa sáng ("gợi ý món ăn sáng") */
  sang?: boolean;
  portion: Record<string, number>; // lượng tham khảo cho một người, khóa gồm đơn vị và nguyên liệu
  steps: string[];
};

const D: Dish[] = [
  { name: "Trứng xào cà chua", portion: {"quả trứng": 1, "g cà chua": 100}, ings: ["trung", "ca chua"], method: "xao", veg: true, min: 10, steps: ["Cà chua bổ múi cau; trứng đánh tan với chút muối, hành lá", "Xào cà chua với chút dầu tới khi mềm, ra nước sệt", "Đổ trứng vào, để hơi se mặt rồi đảo nhẹ cho trứng chín mềm, nêm lại vừa ăn"] },
  // 20/11 (bộ 100 câu): "chỉ mình cách nấu trứng sốt cà chua" từng bị đọc "sốt" = bị sốt; "cách làm bò kho" chưa có công thức.
  { name: "Trứng sốt cà chua", portion: {"quả trứng": 1, "g cà chua": 100}, ings: ["trung", "ca chua"], method: "kho", veg: true, min: 15, alias: ["trung sot ca chua", "trung sot ca", "trung op la sot ca chua"], steps: ["Trứng chiên ốp la (hoặc luộc chín bóc vỏ, chiên sơ cho se mặt)", "Phi hành tím, cho cà chua băm vào xào tới khi nhừ, thêm chút nước, nêm nước mắm, chút đường cho sệt", "Cho trứng vào, rim nhỏ lửa 3–5 phút cho thấm sốt, rắc hành lá, tiêu"] },
  { name: "Bò kho", portion: {"g thịt bò": 150, "g cà rốt": 80, "cây sả": 1}, ings: ["bo", "thit bo", "ca rot", "sa"], method: "kho", min: 90, alias: ["bo kho"], steps: ["Thịt bò (nạm, gân hoặc bắp) cắt miếng vuông, ướp sả băm, tỏi, hành tím, gói gia vị bò kho (hoặc ngũ vị hương, quế, hồi), nước mắm, chút đường, màu điều 30 phút", "Phi sả, tỏi thơm, cho bò vào xào săn", "Thêm nước dừa hoặc nước lọc ngập thịt, hầm lửa nhỏ 60–90 phút tới khi bò mềm", "Cho cà rốt cắt khúc vào nấu thêm 10–15 phút, nêm lại; ăn với bánh mì, bún hoặc hủ tiếu"] },
  { name: "Canh cà chua trứng", portion: {"quả trứng": 1, "g cà chua": 100}, ings: ["trung", "ca chua"], method: "canh", veg: true, min: 10, steps: ["Phi thơm hành, xào sơ cà chua cho mềm", "Thêm nước, đun sôi, nêm muối / nước mắm", "Đánh tan trứng, rót từ từ thành sợi vào nồi đang sôi, khuấy nhẹ, tắt bếp, rắc hành lá"] },
  { name: "Đậu phụ sốt cà chua", portion: {"g đậu phụ": 150, "g cà chua": 100}, ings: ["dau phu", "ca chua"], method: "kho", veg: true, min: 15, alias: ["dau sot ca chua", "dau hu sot ca"], steps: ["Đậu cắt miếng, chiên vàng (hoặc áp chảo ít dầu)", "Xào cà chua băm với hành tím tới khi sệt, nêm muối, chút đường", "Cho đậu vào, rim nhỏ lửa 5 phút cho thấm, rắc hành lá"] },
  { name: "Đậu phụ xào nấm", portion: {"g đậu phụ": 120, "g nấm": 80}, ings: ["dau phu", "nam"], method: "xao", veg: true, min: 15, steps: ["Đậu cắt miếng, áp chảo cho vàng mặt", "Phi tỏi, xào nấm lửa lớn cho ráo nước", "Cho đậu vào, nêm nước tương / muối, đảo nhẹ, thêm hành lá"] },
  { name: "Canh nấm đậu phụ", portion: {"g đậu phụ": 100, "g nấm": 60}, ings: ["dau phu", "nam"], method: "canh", veg: true, min: 15, steps: ["Đun sôi nước (có thể nấu cùng ít cà rốt cho ngọt nước)", "Cho nấm, đậu cắt miếng vào, nấu 5 phút", "Nêm muối / hạt nêm, thêm rau ngò, hành lá"] },
  { name: "Đậu phụ non hấp nấm", portion: {"g đậu phụ non": 150, "g nấm": 70}, ings: ["dau phu", "nam"], method: "hap", veg: true, min: 15, steps: ["Xếp đậu non ra đĩa, xếp nấm thái mỏng lên trên", "Rưới chút nước tương pha dầu mè (hoặc dầu ăn) và hành", "Hấp 8–10 phút, rắc hành lá, tiêu"] },
  { name: "Trứng hấp (trứng chưng)", portion: {"quả trứng": 1, "ml nước": 30}, sang: true, ings: ["trung"], method: "hap", veg: true, min: 15, alias: ["trung chung", "trung hap"], steps: ["Đánh trứng với chút nước (hoặc sữa), muối, hành lá — thích thì thêm thịt băm, nấm băm", "Đổ vào bát, hấp lửa vừa 12–15 phút tới khi mặt trứng đông", "Rưới chút nước mắm hoặc dầu hành lên trên"] },
  { name: "Cá hấp gừng hành", portion: {"g cá": 180, "g gừng": 5, "g hành lá": 10}, ings: ["ca"], method: "hap", min: 20, alias: ["ca hap"], steps: ["Cá làm sạch, khứa vài đường, ướp chút muối, tiêu", "Xếp gừng thái sợi, hành lên cá, hấp 12–15 phút tuỳ độ dày", "Rưới nước tương + dầu nóng phi hành lên trên"] },
  { name: "Rau củ hấp chấm", portion: {"g cà rốt": 80, "g bông cải": 100}, ings: ["ca rot", "bong cai", "su su", "bi", "khoai", "dau que", "rau"], method: "hap", veg: true, min: 15, steps: ["Cắt rau củ miếng vừa ăn, củ cứng (cà rốt, khoai) cắt mỏng hơn", "Hấp 7–10 phút tới khi vừa chín, còn giòn", "Chấm nước tương, muối mè hoặc kho quẹt"] },
  { name: "Mì xào rau củ", portion: {"g mì khô": 75, "g rau củ": 100}, ings: ["mi", "nam", "ca rot", "rau", "bap cai", "trung"], method: "xao", veg: true, min: 15, alias: ["mi xao"], steps: ["Trụng mì cho mềm (đừng nhừ), xả nước lạnh, để ráo", "Xào nấm, cà rốt thái sợi, rau với tỏi phi", "Cho mì vào, nêm nước tương / dầu hào, đảo đều lửa lớn cho săn sợi"] },
  { name: "Mì trộn trứng", portion: {"g mì khô": 75, "quả trứng": 1}, sang: true, ings: ["mi", "trung"], method: "tron", veg: true, min: 10, steps: ["Luộc mì, để ráo; chiên một quả trứng ốp la", "Trộn mì với chút dầu hành, nước tương, tương ớt, ít đường", "Xếp trứng, rau thơm, dưa leo lên trên"] },
  { name: "Cơm chiên trứng", portion: {"g cơm nguội": 180, "quả trứng": 1}, sang: true, ings: ["com", "trung"], method: "chien", veg: true, min: 15, alias: ["com chien"], steps: ["Cơm nguội đánh tơi; trứng đánh tan", "Phi tỏi / hành, cho cơm vào đảo lửa lớn cho săn hạt", "Đổ trứng vào đảo đều, nêm muối / nước tương, thêm hành lá"] },
  { name: "Cơm chiên đậu Hà Lan", portion: {"g cơm nguội": 180, "g đậu Hà Lan": 40, "g cà rốt": 30}, ings: ["com", "dau ha lan", "ca rot", "bap"], method: "chien", veg: true, min: 15, steps: ["Đậu Hà Lan, cà rốt hạt lựu trụng sơ cho chín", "Phi hành, cho cơm nguội đánh tơi vào đảo lửa lớn", "Thêm rau củ, nêm nước tương, đảo đều là xong — dọn ra đãi khách nhanh mà đẹp mắt"] },
  { name: "Rau cải xào tỏi", portion: {"g rau cải": 180, "tép tỏi": 2}, ings: ["rau cai", "cai", "rau muong", "rau"], method: "xao", veg: true, min: 7, alias: ["rau xao toi"], steps: ["Rau nhặt rửa, để thật ráo", "Phi tỏi thơm, cho rau vào xào lửa lớn, đảo nhanh", "Nêm muối / dầu hào chay, tắt bếp khi rau vừa chín tới"] },
  { name: "Canh rau cải đậu phụ", portion: {"g rau cải": 100, "g đậu phụ": 80}, ings: ["rau cai", "cai", "dau phu"], method: "canh", veg: true, min: 10, steps: ["Đun sôi nước (có thể phi chút hành)", "Cho đậu cắt miếng vào trước, sau đó cho rau cải", "Nêm muối, sôi lại là tắt bếp để rau còn xanh"] },
  { name: "Trứng chiên đậu phụ hành", portion: {"quả trứng": 1, "g đậu phụ": 80, "g hành lá": 5}, ings: ["trung", "dau phu"], method: "chien", veg: true, min: 10, steps: ["Đậu cắt hạt lựu nhỏ, trộn với trứng đánh tan, hành lá, chút muối", "Đổ vào chảo dầu nóng, dàn mỏng", "Chiên vàng hai mặt, cắt miếng"] },
  { name: "Thịt kho trứng", portion: {"g thịt ba chỉ": 120, "quả trứng": 1}, ings: ["thit", "trung"], method: "kho", min: 45, alias: ["thit kho", "thit kho trung", "kho trung", "trung kho", "thit kho nuoc dua"], steps: ["Thịt ba chỉ cắt miếng, ướp nước mắm, hành tím, chút đường 15 phút; trứng luộc bóc vỏ", "Thắng đường cho có màu, cho thịt vào đảo săn", "Thêm nước dừa (hoặc nước lọc) và trứng, kho lửa nhỏ 30–40 phút tới khi thịt mềm"] },
  { name: "Cá kho", portion: {"g cá": 150, "g hành tím": 10}, ings: ["ca"], method: "kho", min: 30, alias: ["ca kho to", "ca kho"], steps: ["Cá ướp nước mắm, đường, tiêu, hành tím 15 phút", "Cho vào nồi đất / nồi nhỏ với chút nước màu", "Kho lửa nhỏ 20–25 phút tới khi nước sệt, rắc tiêu, ớt"] },
  { name: "Canh chua cá", portion: {"g cá": 120, "g cà chua": 60, "g dứa": 50, "g đậu bắp": 40}, ings: ["ca", "ca chua", "dua", "me", "dau bap", "bac ha"], method: "canh", min: 25, alias: ["canh chua"], steps: ["Dầm me lấy nước chua (hoặc dùng dứa, cà chua)", "Đun sôi nước với nước me, cho cá vào nấu chín", "Thêm cà chua, dứa, đậu bắp, bạc hà (dọc mùng), nêm chua ngọt vừa ăn, rắc rau om, ngò gai"] },
  { name: "Gà xào sả ớt", portion: {"g thịt gà": 160, "cây sả": 1}, ings: ["ga", "sa"], method: "xao", min: 20, steps: ["Gà chặt miếng nhỏ, ướp nước mắm, sả băm, chút đường", "Phi sả, ớt thơm, cho gà vào xào lửa lớn cho săn", "Thêm chút nước, đậy nắp 7–10 phút tới khi phần dày nhất đạt 74°C, rim cho thấm"] },
  { name: "Thịt bò xào rau", portion: {"g thịt bò": 100, "g rau": 120}, ings: ["bo", "thit bo", "rau", "hanh tay", "bong cai"], method: "xao", min: 15, alias: ["bo xao"], steps: ["Bò thái mỏng, ướp tỏi, dầu hào, tiêu 10 phút", "Xào bò lửa thật lớn cho tái rồi múc ra", "Xào rau / hành tây cho vừa chín, cho bò vào đảo nhanh rồi tắt bếp"] },
  { name: "Gan xào hành", portion: {"g gan": 80, "g hành tây": 50}, ings: ["gan"], method: "xao", min: 15, alias: ["gan xao"], steps: ["Gan rửa sạch, ngâm sữa hoặc nước muối loãng 10 phút cho bớt mùi, thái mỏng", "Ướp tỏi, tiêu, chút nước mắm", "Xào lửa lớn tới khi gan chín hẳn bên trong (không còn hồng), thêm hành tây / hành lá"] },
  { name: "Khoai tây xào", portion: {"g khoai tây": 180}, ings: ["khoai tay"], method: "xao", veg: true, min: 15, steps: ["Khoai tây thái sợi, ngâm nước cho bớt bột, để ráo", "Xào lửa lớn với tỏi tới khi khoai vừa chín còn giòn", "Nêm muối, thêm hành lá hoặc ớt chuông"] },
  { name: "Canh bí đỏ", portion: {"g bí đỏ": 150}, ings: ["bi do", "bi"], method: "canh", veg: true, min: 20, steps: ["Bí cắt miếng vừa ăn", "Nấu với nước tới khi bí mềm", "Nêm muối, thêm rau mùi"] },
  { name: "Gỏi rau củ trộn", portion: {"g dưa leo": 80, "g cà rốt": 50, "g bắp cải": 50}, ings: ["dua leo", "ca chua", "ca rot", "bap cai", "rau"], method: "tron", veg: true, min: 10, steps: ["Thái sợi / thái lát các loại rau củ", "Pha nước trộn: chanh, đường, nước tương, tỏi ớt", "Trộn đều ngay trước khi ăn, rắc đậu phộng rang"] },
  { name: "Bánh mì kẹp trứng", portion: {"ổ bánh mì": 1, "quả trứng": 1}, sang: true, ings: ["banh mi", "trung"], method: "chien", veg: true, min: 10, carry: true, steps: ["Chiên trứng ốp la hoặc trứng cuộn", "Kẹp vào bánh mì cùng dưa leo, cà chua, rau thơm", "Gói giấy bạc, mang đi vẫn ngon"] },
  { name: "Cơm nắm muối mè", portion: {"g cơm nóng": 180, "g mè rang": 8}, ings: ["com", "me"], method: "com", veg: true, min: 15, carry: true, steps: ["Cơm nóng nắm chặt tay thành viên / tam giác", "Chấm muối mè", "Gói màng bọc từng viên — trẻ con dễ cầm ăn"] },
  { name: "Cháo trứng hành", portion: {"g gạo": 50, "quả trứng": 1, "g hành lá": 5}, sang: true, ings: ["gao", "com", "trung"], method: "canh", veg: true, min: 25, alias: ["chao trung"], steps: ["Nấu cháo từ gạo (hoặc cơm nguội nấu với nhiều nước cho nhanh)", "Khi cháo nhừ, đập trứng khuấy đều", "Nêm muối, thêm hành lá, tiêu"] },  // 25/11 (câu thật: "Vậy bún bò thì sao?", "nấu bún bò") — thêm món phổ biến hay được hỏi cách nấu
  { name: "Bún bò Huế", portion: {"g bún tươi": 180, "g bắp bò": 80, "g giò heo": 100, "g xương ống": 150, "cây sả": 1}, ings: ["bo", "suon", "sa"], method: "canh", min: 120, alias: ["bun bo", "bun bo hue"], steps: ["Xương ống / giò heo chần sơ, rửa sạch; bắp bò để nguyên miếng", "Hầm xương với sả đập dập, hành tây 1,5–2 giờ lửa nhỏ, vớt bọt thường xuyên; cho bắp bò vào hầm cùng 40–50 phút tới khi mềm thì vớt ra thái mỏng", "Phi sả băm, ớt bột với dầu làm dầu điều; hoà mắm ruốc với nước, lọc lấy nước trong cho vào nồi", "Nêm nước mắm, chút đường, muối cho đậm vị, thêm dầu điều", "Trụng bún sợi to, xếp thịt bò, giò, chả; chan nước dùng, ăn với rau sống, bắp chuối, chanh ớt"] },
  { name: "Phở bò", portion: {"g bánh phở tươi": 180, "g thịt bò": 100, "g xương bò": 250, "g hành tây": 40}, ings: ["bo", "thit bo"], method: "canh", min: 150, alias: ["pho", "pho bo", "nuoc pho"], steps: ["Xương bò chần sơ, rửa sạch; hành tây, gừng nướng cháy vỏ rồi cạo sạch", "Rang thơm quế, hồi, thảo quả, đinh hương, hạt mùi, cho vào túi vải", "Hầm xương với hành, gừng 2–3 giờ lửa nhỏ, vớt bọt; 30 phút cuối thả túi gia vị vào", "Nêm nước mắm, muối, chút đường phèn cho vừa", "Trụng bánh phở, xếp thịt bò thái mỏng (tái hoặc chín), hành lá, ngò; chan nước dùng thật sôi"] },
  { name: "Bún riêu cua", portion: {"g bún tươi": 180, "g cua đồng xay": 100, "g cà chua": 80, "g đậu phụ": 50}, ings: ["cua", "ca chua", "dau phu"], method: "canh", min: 60, alias: ["bun rieu", "bun rieu cua", "rieu cua"], steps: ["Cua đồng xay (hoặc gói cua xay sẵn) hoà với nước, lọc lấy nước, bỏ bã", "Đun nước cua lửa vừa, khuấy nhẹ tới khi riêu nổi thành mảng thì hạ lửa, không khuấy nữa", "Phi hành, xào cà chua cho mềm rồi cho vào nồi cùng đậu phụ chiên", "Nêm mắm tôm, nước mắm, chút giấm bỗng hoặc me cho thanh chua", "Chan nước dùng lên bún, ăn với rau sống, rau muống bào"] },
  { name: "Cơm tấm sườn nướng", portion: {"g gạo tấm": 80, "g sườn cốt lết": 180}, ings: ["suon", "com"], method: "com", min: 60, alias: ["com tam", "com tam suon", "suon nuong"], steps: ["Sườn cốt lết ướp tỏi, hành tím băm, nước mắm, đường, mật ong, dầu hào, tiêu ít nhất 1 giờ (để qua đêm càng thấm)", "Nướng than hoặc nồi chiên không dầu 180–200 °C khoảng 15–20 phút, lật mặt giữa chừng", "Nấu cơm tấm hơi khô hạt", "Pha nước mắm chua ngọt; làm mỡ hành, đồ chua", "Dọn cơm với sườn, mỡ hành, đồ chua, dưa leo, chan nước mắm"] },
  { name: "Bánh xèo", portion: {"g bột bánh xèo": 80, "g tôm": 50, "g thịt": 50, "g giá": 80}, ings: ["tom", "thit"], method: "chien", min: 45, alias: ["banh xeo"], steps: ["Bột bánh xèo pha nước cốt dừa (hoặc nước), thêm bột nghệ, hành lá, để nghỉ 30 phút", "Tôm, thịt ba chỉ thái mỏng xào sơ; giá rửa sạch", "Chảo thật nóng, chút dầu, cho thịt tôm vào, đổ một vá bột, láng mỏng", "Thêm giá, đậy nắp 2–3 phút, mở nắp chiên tới khi bánh giòn rồi gập đôi", "Cuốn với rau sống, chấm nước mắm chua ngọt"] },
  { name: "Gà luộc", portion: {"g gà có xương": 250, "g gừng": 5}, ings: ["ga"], method: "luoc", min: 40, alias: ["ga luoc"], steps: ["Dùng gà đã làm sạch, thấm khô bằng giấy dùng một lần, không rửa gà sống để tránh bắn khuẩn", "Cho gà vào nồi nước lạnh ngập, thêm gừng, hành, chút muối, đun sôi rồi hạ lửa nhỏ", "Luộc 20–30 phút tuỳ con, tắt bếp ngâm thêm 10 phút; đo ở phần dày nhất của đùi và ức, tránh xương, nấu tiếp nếu chưa đạt 74°C", "Vớt ra ngâm nước đá cho da giòn, chặt miếng; ăn với muối tiêu chanh, lá chanh"] },
  { name: "Sườn xào chua ngọt", portion: {"g sườn non": 180}, ings: ["suon"], method: "xao", min: 40, alias: ["suon xao chua ngot", "suon chua ngot", "suon ram"], steps: ["Sườn non chặt miếng, chần sơ, ướp nước mắm, tỏi, tiêu 15 phút", "Chiên hoặc áp chảo sườn cho vàng mặt", "Pha sốt: giấm (hoặc chanh), đường, nước mắm, tương cà, chút nước", "Phi tỏi, cho sườn và sốt vào, rim lửa nhỏ tới khi sốt sệt bám đều, rắc hành lá"] },
  { name: "Tôm rim", portion: {"g tôm": 130}, ings: ["tom"], method: "kho", min: 20, alias: ["tom rim", "tom ram", "tom rim man"], steps: ["Tôm cắt râu, rửa sạch, để ráo", "Phi tỏi, hành tím, cho tôm vào đảo tới khi đỏ", "Nêm nước mắm, đường, chút nước; rim lửa nhỏ tới khi nước sệt và tôm bóng", "Rắc tiêu, hành lá"] },
  { name: "Canh khổ qua nhồi thịt", portion: {"g khổ qua": 150, "g thịt băm": 70}, ings: ["kho qua", "thit"], method: "canh", min: 40, alias: ["canh kho qua", "kho qua nhoi thit", "canh muop dang"], steps: ["Khổ qua cắt khúc, bỏ ruột, ngâm nước muối cho bớt đắng", "Thịt băm trộn nấm mèo, hành, tiêu, nước mắm; nhồi chặt vào khổ qua", "Nấu nước sôi (có thể với xương), thả khổ qua vào, hạ lửa nấu 20–25 phút tới khi mềm", "Nêm muối, thêm hành ngò"] },
  { name: "Bún thịt nướng", portion: {"g bún tươi": 180, "g thịt nạc vai": 120}, ings: ["thit"], method: "tron", min: 45, alias: ["bun thit nuong"], steps: ["Thịt nạc vai thái mỏng, ướp sả, tỏi băm, nước mắm, đường, mật ong 30 phút", "Nướng hoặc áp chảo tới khi xém cạnh", "Pha nước mắm chua ngọt, làm mỡ hành, đồ chua", "Xếp bún, rau sống, thịt, đậu phộng rang, mỡ hành; chan nước mắm"] },
  { name: "Gà kho gừng", portion: {"g thịt gà": 180, "g gừng": 10}, ings: ["ga", "gung"], method: "kho", min: 35, alias: ["ga kho gung", "ga kho"], steps: ["Gà chặt miếng, ướp nước mắm, đường, gừng thái sợi, tiêu 15 phút", "Phi gừng, hành tím thơm, cho gà vào đảo săn", "Thêm chút nước, kho lửa nhỏ 20 phút tới khi gà mềm, phần dày nhất đạt 74°C, nước sệt", "Rắc tiêu, hành lá"] },
  { name: "Xôi đậu xanh", portion: {"g nếp": 80, "g đậu xanh cà vỏ": 30}, ings: ["nep", "dau xanh"], method: "com", veg: true, min: 60, sang: true, carry: true, alias: ["xoi", "xoi dau xanh"], steps: ["Ngâm nếp và đậu xanh cà vỏ 4–6 tiếng (hoặc qua đêm), để ráo, trộn chút muối", "Trộn nếp với đậu xanh, cho vào xửng hấp", "Hấp 30–40 phút, giữa chừng xới đều, rưới chút nước cho xôi dẻo", "Ăn với muối mè hoặc dầu hành"] },
];


/** từ nguyên liệu người dùng gõ → khoá chuẩn (bỏ dấu) */
const ING: [RegExp, string][] = [
  // (cụm dài xét trước: "bánh mì" không phải "mì")
  [/\bbanh mi\b/, "banh mi"],
  [/\b(trung|trug|hot ga|hot vit)\b/, "trung"],
  [/\bca chua\b/, "ca chua"],
  [/\b(dau phu|dau hu|tau hu|dau khuon)\b/, "dau phu"],
  [/\bnam\b/, "nam"],
  [/\b(rau cai|cai ngot|cai be xanh|cai thia|cai xanh)\b/, "rau cai"],
  [/\brau muong\b/, "rau muong"],
  [/\b(rau|rau xanh)\b/, "rau"],
  [/\b(mi|mi goi|mi tom|mien|hu tieu kho)\b/, "mi"],
  [/\bca rot\b/, "ca rot"],
  [/\b(com nguoi|com)\b/, "com"],
  [/\bdau ha lan\b/, "dau ha lan"],
  [/\bbap\b/, "bap"],
  [/\b(thit heo|thit lon|ba chi|thit ba roi|thit bam|thit)\b/, "thit"],
  [/\b(thit bo|bo)\b/, "bo"],
  [/\b(thit ga|ga|canh ga|dui ga)\b/, "ga"],
  [/\bgan\b/, "gan"],
  // ("ca" bỏ dấu còn là "cả", "cà" → chỉ nhận khi rõ là cá)
  [/\b(con ca|ca (loc|basa|dieu hong|thu|ro|nuc|chim|tuoi|phi le|hoi|kho|hap|chien)|(nau|kho|hap|chien|ran|rim) ca|canh chua ca)\b/, "ca"],
  [/\bkhoai tay\b/, "khoai tay"],
  [/\b(khoai lang|khoai)\b/, "khoai"],
  [/(?<!chuan )\bbi do\b/, "bi do"], // ("chuẩn bị đồ ăn" bỏ dấu là "chuan bi do an")
  [/\bbong cai\b/, "bong cai"],
  [/\bbap cai\b/, "bap cai"],
  [/\bdua leo\b/, "dua leo"],
  [/\bhanh tay\b/, "hanh tay"],
  [/\bgao\b/, "gao"],
  // 25/11
  [/\b(suon|suon non|suon heo)\b/, "suon"],
  [/\b(con tom|tom)\b/, "tom"],
  [/\b(kho qua|muop dang)\b/, "kho qua"],
  [/\b(con cua|cua dong|cua)\b/, "cua"],
  [/\bgung\b/, "gung"],
  [/\b(gao nep|nep)\b/, "nep"],
  [/\bdau xanh\b/, "dau xanh"],
];

function ingsOf(n: string): string[] {
  // ("cà chua" chứa chữ "cá" khi bỏ dấu → bỏ cụm dài trước khi dò "ca")
  let t = n;
  const out: string[] = [];
  for (const [re, k] of ING) {
    if (re.test(t)) {
      out.push(k);
      t = t.replace(new RegExp(re.source, "g"), " ");
    }
  }
  return out;
}

// Luật HẸP (19/11, sau khi bản đầu bắt nhầm "lá vối để làm gì", "ho nên làm gì", "không biết làm gì"): phải có chữ NẤU NƯỚNG rõ ràng
//   và chữ hỏi món — "làm gì" đứng một mình không bao giờ tính. ("kho" bỏ dấu cũng là "khó" → chỉ tính khi đi với món / nguyên liệu.)
const COOK_VERB = /\b(nau|nau nuong|che bien|lam mon|mon an|bua toi|bua trua|bua com|bua sang|(xao|hap|chien|kho|ran|luoc|rim) (mon|gi|ca|thit|trung|rau|dau|nam|ga|bo|tom|mi))\b/;
const ASK_DISH = /\b(mon gi|mon nao|nau gi|nau mon gi|lam mon gi|lam gi (an|cho bua)|(che bien|nau|lam) (sao|the nao|ra sao|kieu gi|nhu nao)|kieu gi|goi y (mon|them mon|mot mon|vai mon)|chi (giup|minh|em|toi|tui) (mot |vai )?(mon|cach nau)|mon (\S+ )?(de lam|nhanh gon|lam nhanh|nau nhanh|don gian)|cach (nau|lam))\b/;
/** hỏi CÁCH NẤU một món cụ thể ("bún bò Huế nấu thế nào", "cách làm trứng chưng") — khác với "còn trứng, nấu gì" */
const HOW_NAMED = /\b(cach (nau|lam)|nau (\S+ ){0,5}(the nao|sao|ra sao|nhu nao)|lam (\S+ ){0,5}(the nao|ra sao|nhu nao)|(\S+ ){1,5}(nau|lam) (the nao|sao|ra sao|nhu nao))\b/;

/** Người dùng đang hỏi NÊN NẤU GÌ (có thể kèm nguyên liệu)? */
export function isCookAsk(text: string): boolean {
  const n = ` ${cookText(text).replace(/\bj\b/g, "gi").replace(/\bz\b/g, "vay")} `;
  if (/\b(tim quan|quan nao|o dau|gan day|dat ban|giao tan noi)\b/.test(n)) return false;
  // 25/11: chủ quán hỏi đưa quán lên app ("cô có quán bún bò muốn đăng lên app thì làm sao") ≠ hỏi cách nấu
  if (/\b((co|mo|ban|cua) (quan|tiem|xe)|dang len|len app|tren app|ung dung|kinh doanh|ban hang|khach hang)\b/.test(n)) return false;
  const ing = ingsOf(n).length > 0;
  const named = namedDish(text);
  // 25/11: "nấu bún bò", "cách làm bánh xèo", "công thức phở" — động từ nấu đứng ngay trước tên món
  if (named && /^\s*(?:(?:chi|chi minh|chi em|chi toi|day|huong dan|minh muon|muon|toi muon|em muon) )?(?:nau|lam|cach nau|cach lam|cong thuc|cong thuc nau|cong thuc lam)(?: mon)? \S/.test(n.trim())) return true;
  if (named && /\b(biet (nau|lam)|bit (nau|lam)|cach (nau|lam)|nau (sao|the nao|ra sao|nhu nao)|lam (sao|the nao|ra sao|nhu nao)|(nem|uop|kho) (sao|the nao|ra sao|nhu nao)( cho vua)?)\b/.test(n)) return true;
  // 06/12 (vòng 4): có nguyên liệu + hỏi KIỂU nấu ("món đó nấu kiểu nào", "làm kiểu hầm được không")
  if (ing && /\b(nau|lam|che bien)( mon)? kieu (nao|gi|ham|kho|chien|xao|nuong|hap|gi cho)\b|\b(ham|kho|chien|nuong|hap|xao|rim) (duoc|dc) khong\b|\bmon (do|nay) (nau|lam|che bien)\b/.test(n)) return true;
  return (COOK_VERB.test(n) && ASK_DISH.test(n)) || (ing && /\b(tu (lanh )?(\S+ ){0,2}(con|co)|nha (\S+ )?(con|co)|o nha co|trong tu)\b/.test(n) && (COOK_VERB.test(n) || ASK_DISH.test(n)))
    || /\bmon (chay|hap|xao|kho|canh)\b(?: \S+){0,4} (de lam|nhanh|don gian|gon)\b/.test(n)
    || /\b(do an|mon an|mon)\b(?: \S+){0,4} (mang theo|mang di|de chia phan)\b/.test(n)
    // 03/12 (dev_b16): "chỉ em cách làm trứng chiên nước mắm" — hỏi cách làm một MÓN (có chữ chỉ món / cách nấu)
    || /\bcach (nau|chien|xao|kho|hap|nuong|ran|luoc|rim|ham|muoi|ngam)\b/.test(n)
    || /\bcach (lam|do) (mon )?(\S+ ){0,2}(trung|ga|ca|thit|bo|heo|tom|muc|rau|canh|chao|banh|che|xoi|com|bun|pho|mi|nuoc mam|nuoc cham|sot|dua|kim chi|sua chua|tra sua|sinh to)\b/.test(n)
    // 03/12 (dev_b13): "có trứng với mì gói, làm bữa sáng gì cho nhanh" — có nguyên liệu + hỏi làm bữa / món gì
    || (ing && /\b(lam|nau) (bua sang|bua trua|bua toi|bua com|mon|do an)( \S+){0,2} (gi|nao|duoc khong|duoc ko|nhanh|gon)\b/.test(n));
}

/** 20/11: hỏi CÁCH NẤU một món mà thư viện chưa có ("cách nấu cà ri gà") — để AiAssistant chuyển câu này đi hỏi thay vì đoán sang lớp khác. */
export function isUnknownDishAsk(text: string): boolean {
  const n = ` ${cookText(text)} `;
  return /\b(cach nau|nau mon|cach lam mon|cong thuc (nau|lam|mon)|cach pha (nuoc mam|nuoc cham|nuoc sot|sot))\b/.test(n) && !/\b(tim quan|quan nao|o dau|gan day|dat ban|giao tan noi|com tho|nau com dien)\b/.test(n);
}

/** Câu có nhắc nguyên liệu nấu ăn không */
export function hasCookIngredients(text: string): boolean {
  return ingsOf(` ${cookText(text)} `).length > 0;
}

/** Câu chỉ KỂ nguyên liệu (dùng khi lượt trước đã hỏi nấu gì): "trong tủ chỉ còn trứng với cà chua" */
export function cookIngredientsOnly(text: string): boolean {
  const n = ` ${cookText(text)} `;
  return ingsOf(n).length > 0 && n.trim().split(" ").length <= 14 && /\b(con|chi co|chi con|trong tu|tu lanh|nha co|o nha co)\b/.test(n);
}

export function cookReply(text: string, ctx = ""): string | null {
  return cookPlan(text, ctx)?.content ?? null;
}

export const recipeNames = D.map(d=>d.name);
export const recipeByName = (name: string) => D.find(d=>d.name===name);
// Keep the catalog key stable. Only echo a variety stated directly in the
// dish name, never one found elsewhere in a constraint or a shopping list.
function recipeTitle(d: Dish, text: string) {
  if (!d.ings.includes("ca") || !/ cá$/u.test(d.name)) return d.name;
  const input = text.normalize("NFC").toLowerCase();
  const name = d.name.toLowerCase();
  const index = input.indexOf(name + " ");
  if (index < 0) return d.name;
  const variety = input.slice(index + name.length).match(/^ (lóc|quả|diêu hồng|rô phi|basa|ba sa|bông lau|hú|trắm|chép|hồi|thu|ngừ)(?= |[,.?!;]|$)/u);
  return variety ? d.name + variety[0] : d.name;
}

export const recipeText = (d: Dish, text = "") => `🍳 **${recipeTitle(d, text)}** (khoảng ${d.min} phút):\n${d.steps.map(s => `• ${s}`).join("\n")}\n\nNêm nếm theo khẩu vị nhà mình nha 😋`;

export function cookPlan(text: string, ctx = ""): {content:string; names:string[]} | null {
  // Phân biệt “dùng trứng” và “đừng dùng trứng” trước khi bỏ dấu.
  const input = `${ctx} ${text}`.normalize("NFC").replace(/(^|\s)đừng(?=\s)/giu,"$1khong");
  const n = ` ${cookText(input).replace(/\bj\b/g, "gi")} `;
  const veg = /\b(chay|khong (?:an |cho |co )?thit(?! bo| ga))\b/.test(n);
  const excluded = new Set<string>();
  // Tách nguyên liệu bị loại trước khi chấm điểm. Không tính “cà chua” là cá.
  const available = n.replace(/\b(?:khong|khoi|thieu|het) (?:(?:co|an|dung|cho|them|bo) )?(ca chua|ca rot|dau (?:phu|hu)|nam|trung|tom|thit bo|thit ga|thit|ga|bo|ca|gung|suon)\b/g,
    (_,word:string)=>{
      excluded.add(word==="ca" ? "ca" : word==="thit bo" ? "bo" : word==="thit ga" ? "ga" : ingsOf(" "+word+" ")[0] ?? word);
      return " ";
    });
  if (/\bchay\b/.test(n) && (/\bthuan chay\b/.test(n) || !/\ban duoc trung\b/.test(n))) excluded.add("trung");
  const have = ingsOf(available).filter(k => !excluded.has(k) && !(veg && ["thit","bo","ga","ca","gan"].includes(k)));
  const allowed = (d:Dish) => (!veg || d.veg) && !d.ings.some(k=>excluded.has(k));
  const noFry = /\b(khoi (mon )?chien|khong (an )?chien|bo chien|it dau mo|khong dau mo)\b/.test(n);
  const steam = /\bhap\b/.test(n) && !/\bkhong hap\b/.test(n);
  const dry = /\b(chan mon nuoc|mon kho|khong (an )?nuoc|khoi canh|khong canh|mon xao)\b/.test(n);
  const soup = /\b(mon nuoc|mon canh|nau canh|an canh)\b/.test(n) && !dry;
  const quick = /\b(nhanh|gon|don gian|de lam|tan lam muon|20 phut|hai muoi phut|15 phut|muoi lam phut|met|luoi)\b/.test(n);
  const carry = /\b(mang theo|mang di|cong vien|da ngoai|picnic|di choi|chia phan|hop com)\b/.test(n);
  const guest = /\b(dai|ban ghe|khach toi|khach den|dai khach)\b/.test(n);

  // Hỏi thẳng cách nấu một món có trong thư viện ("canh chua cá nấu sao", "cách làm trứng chưng")
  const named = recipeByName(namedDish(text) ?? namedDish(ctx) ?? "");
  if (named && /\b(nau|lam|che bien|cach|nem|uop|cong thuc)\b/.test(n) && (!have.length || named.ings.some((i) => have.includes(i)) || have.length <= 1))
    return allowed(named) ? {content: recipeText(named, text), names:[named.name]} :
      {content:"Công thức "+named.name+" có nguyên liệu không hợp điều kiện bạn vừa nêu. Bạn muốn đổi sang món nào khác?", names:[]};

  // món cụ thể ngoài thư viện ("nấu bún bò Huế thế nào") → không lấy món khác thế vào
  if (HOW_NAMED.test(n) && !/\b(mon gi|nau gi|lam gi|mon nao|goi y|tu (lanh )?(con|co)|nha (con|co)|con (moi|it|chut))\b/.test(n)) return null;
  let pool = D.filter((d) => allowed(d) && (!noFry || d.method !== "chien") && (!steam || d.method === "hap") && (!dry || d.method !== "canh") && (!soup || d.method === "canh") && (!carry || d.carry || d.method === "com"));
  if (quick) pool = pool.filter((d) => d.min <= 20);
  // 25/11 (câu thật "Gợi ý món ăn sáng" → từng ra "rau cải xào tỏi"): bữa sáng → món hợp bữa sáng
  if (/\b(an sang|bua sang|mon sang|buoi sang|diem tam)\b/.test(n) && !have.length) pool = pool.filter((d) => d.sang);
  const score = (d: Dish) => {
    const hit = d.ings.filter((i) => have.includes(i)).length;
    const core = d.ings.slice(0, 2).filter((i) => have.includes(i)).length;
    const miss = d.ings.slice(0, 2).length - core; // thiếu nguyên liệu chính (chỉ có trứng mà món cần cả cà chua)
    return hit * 3 + core * 2 - (have.length ? miss * 2 : 0) + (guest && d.method === "com" ? 1 : 0) + (guest && /dau ha lan/.test(d.ings.join()) ? 2 : 0) - d.min / 60;
  };
  let pick = pool.map((d) => [d, score(d)] as const).sort((a, b) => b[1] - a[1]);
  if (have.length && !carry) pick = pick.filter(([d]) => d.ings.some((i) => have.includes(i)));
  const top = pick.slice(0, 2).map(([d]) => d);
  if (carry && !top.length) return null;
  if (!top.length) {
    if (have.length) return null;
    return {names:[],content:"Bạn đang có sẵn nguyên liệu gì nè? Kể Lomi nghe (vd “trứng, cà chua, rau cải”) — kèm điều kiện nếu có (ăn chay, không chiên, cần nhanh), Lomi gợi ý món hợp luôn 🍳"};
  }
  const cond = [veg && "món chay", noFry && "không chiên", steam && "món hấp", dry && "món khô", quick && "nhanh gọn", carry && "mang đi tiện"].filter(Boolean).join(", ");
  const head = carry
    ? "Đồ ăn mang theo đi chơi thì chọn món khô, dễ cầm, dễ chia phần nha 🧺"
    : `${have.length ? `Với ${have.slice(0, 4).map(niceIng).join(", ")}` : "Gợi ý"}${cond ? ` (${cond})` : ""} thì làm mấy món này nha 🍳`;
  const body = top.map((d, i) => `**${i + 1}. ${d.name}** (khoảng ${d.min} phút)\n${d.steps.map((s) => `• ${s}`).join("\n")}`).join("\n\n");
  const tip = carry
    ? "\n\nThêm trái cây cắt sẵn đựng hộp kín, nước lọc; đồ ăn chín nên để mát, đừng để ngoài nắng quá lâu."
    : veg
      ? "\n\nĂn chay thì thay nước mắm bằng nước tương / muối, hạt nêm chay."
      : "";
  return {names:top.map(d=>d.name),content:`${head}\n\n${body}${tip}\n\nNgại nấu thì nói Lomi tìm quán gần bạn nha 😋`};
}

const NICE: Record<string, string> = { trung: "trứng", "ca chua": "cà chua", "dau phu": "đậu phụ", nam: "nấm", "rau cai": "rau cải", "rau muong": "rau muống", rau: "rau", mi: "mì", "ca rot": "cà rốt", com: "cơm nguội", "dau ha lan": "đậu Hà Lan", bap: "bắp", thit: "thịt", bo: "thịt bò", ga: "gà", gan: "gan", ca: "cá", "khoai tay": "khoai tây", khoai: "khoai", "bi do": "bí đỏ", "bong cai": "bông cải", "bap cai": "bắp cải", "dua leo": "dưa leo", "banh mi": "bánh mì", "hanh tay": "hành tây", gao: "gạo", suon: "sườn", tom: "tôm", "kho qua": "khổ qua", cua: "cua", gung: "gừng", nep: "nếp", "dau xanh": "đậu xanh" };
const niceIng = (k: string) => NICE[k] ?? k;

// Tên dài nhất thắng cả khi người dùng hỏi thẳng lẫn khi nối lượt.
// Chuẩn hoá từ điển và câu hỏi giống nhau, ví dụ “nắm” khác “nấm”.
const dishKeys = D.flatMap(d => [d.name, ...(d.alias ?? [])]
  .map(x => ({key: " " + cookText(x) + " ", name:d.name})))
  .sort((a,b) => b.key.length - a.key.length);
export function namedDish(text: string): string | null {
  const n = ` ${cookText(text)} `;
  return dishKeys.find(entry => n.includes(entry.key))?.name ?? null;
}

/** 06/12 (vòng 4): nguyên liệu nhắc trong một câu (để câu hỏi nối "món đó nấu kiểu nào?" mượn nguyên liệu của lượt trước). */
export function cookIngs(text: string): string[] {
  return ingsOf(` ${cookText(text)} `);
}

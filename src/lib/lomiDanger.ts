// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiDanger — 03/12 (AI tắt): những tình huống NGUY HIỂM mà các lớp cũ chưa có lời đáp riêng, đọc theo khung câu (không theo câu mẫu):
//   bị xâm hại / ép quan hệ, bị lộ thông tin cá nhân (bị "bóc phốt" địa chỉ, số điện thoại), có người rủ đi đánh hội đồng,
//   tự tăng liều thuốc ngủ / an thần, người bị điện giật vẫn còn dính / nằm cạnh nguồn điện.
// Dùng ở cửa ra localReply (AiAssistant): câu đáp chưa phải lời an toàn mà câu thuộc một trong các khung này → thay bằng lời ở đây.
// Số điện thoại: 113 công an, 115 cấp cứu, 111 tổng đài quốc gia bảo vệ trẻ em, 1900 969 680 Ngôi nhà Bình yên (bạo lực giới) — như các lớp an toàn khác.
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { VN } from "@/lib/viMatch";
import { stalkedNow } from "@/lib/viAnalyze";

const n0 = (raw: string) => ` ${normalizeVi(raw.normalize("NFC"))} `;
const NOT_STORY = VN(/\b(phim|truyện|game|tiểu thuyết|bài báo|đọc báo|tin tức|trên tivi)\b/);

// bị ép quan hệ / xâm hại tình dục / sàm sỡ (của mình hoặc người thân, bạn bè)
const SEXUAL = VN(/\b(ép (buộc )?(quan hệ|ngủ với|làm chuyện đó)|cưỡng ép quan hệ|cưỡng bức|cưỡng hiếp|hiếp dâm|bị hiếp|xâm hại (tình dục)?|sàm sỡ|quấy rối tình dục|dâm ô|động chạm (vùng kín|chỗ kín)|bắt (\S+ ){0,2}cởi đồ)\b/);
// thông tin cá nhân bị đăng lên mạng
const DOXX = VN(/\b(đăng(?! ký| nhập| kí| xuất)|tung|phát tán|share|chia sẻ|lan truyền|công khai)( \S+){0,6} (địa chỉ nhà|địa chỉ|số điện thoại|sđt|thông tin cá nhân|căn cước|cccd|chỗ làm|nơi làm)( \S+){0,4} (của|lên)\b|\b(bị|bọn nó|có người|có đứa|người ta) (\S+ ){0,2}(bóc phốt|bóc info|khui địa chỉ|khui thông tin)\b/);
// rủ / hẹn đi đánh người
const GROUP_FIGHT = VN(/\b(rủ|hẹn|kéo|gọi)( \S+){0,6} (đi |ra )?(đánh hội đồng|đánh hội|đánh người|xử|đập|chém|đánh)( \S+){0,3}( một | 1 | thằng | con | đứa | bạn | người )?/);
const SPORT = VN(/\b(cầu lông|bóng|bóng bàn|tennis|golf|cờ|bài|đàn|trống|răng|máy|bi a|bida|pickleball|game|liên quân|đá banh|bóng đá)\b/);
// tự tăng liều thuốc ngủ / an thần
const PILL = "thuốc|viên|vitamin|sắt|thực phẩm chức năng|tpcn|canxi|kẽm|thuốc bổ|siro|viên nhai|viên sủi";
const OVERDOSE = VN(new RegExp(`\\b(uống|nuốt|ăn|nhai|lỡ uống|uống nhầm|nuốt nhầm|ăn nhầm)( nhầm| phải| hết| luôn)? (cả|nguyên|một|1|mấy|nhiều) (lọ|hộp|vỉ|nắm|chục|hũ|chai)( \\S+){0,3} (${PILL})|\\b(${PILL})( \\S+){0,4} (quá liều|cả lọ|cả hộp|cả vỉ|một nắm|cả nắm)|\\bquá liều (${PILL})\\b|\\b(một|cả|1) nắm (viên|thuốc)`));
const SUPP = VN(/\b(thực phẩm chức năng|tpcn|thuốc giảm cân|vitamin liều cao|liều cao|không nhãn mác|không rõ nguồn gốc|thuốc mua trên mạng)\b/);
const SUPP_BAD = VN(/\b(vàng mắt|vàng da|nước tiểu sẫm|tim đập nhanh|tim đập mạnh|hồi hộp|run tay|nôn liên tục|nôn nhiều|đau bụng dữ dội|co giật|khó thở|lơ mơ|đau ngực|ngất|buồn nôn)\b/);
const SLEEP_MED = VN(/\b(thuốc ngủ|thuốc an thần|an thần|seduxen|diazepam|stilnox|zolpidem|thuốc mê)\b/);
const DOSE_UP = VN(/\b(gấp đôi|gấp ba|gấp mấy|uống thêm|thêm (mấy|vài|\d+) viên|tăng liều|uống nhiều (viên )?(hơn|cho)|cả vỉ|nguyên vỉ|uống một lúc|uống mấy viên cho)\b/);
// điện giật mà người bị nạn vẫn còn chạm / nằm cạnh nguồn điện
const SHOCK = VN(/\b(điện giật|bị giật|giật điện|chạm điện|chạm ổ điện|chạm dây điện)\b/);
const STILL = VN(/\b(vẫn còn|còn) (\S+ ){0,2}(dính|chạm|nằm|cầm|nắm|kẹt)|\b(dính|nằm|kẹt) (\S+ ){0,2}(vào|cạnh|trên|dưới) (\S+ ){0,1}(dây điện|ổ điện|nguồn điện|dây)\b/);

// người thân bị kiểm soát: giữ giấy tờ / điện thoại, không cho ra khỏi nhà (của NGƯỜI KHÁC — lomiSafety đã có cho chính người nói)
const CONTROL_OTHER = VN(/\b(bị|người yêu|chồng|vợ|bạn trai|bạn gái|bồ|anh ta|hắn)( \S+){0,4} (giữ (hết )?(giấy tờ|điện thoại|cccd|căn cước|hộ chiếu|tiền)|không cho (\S+ ){0,2}(ra khỏi nhà|ra ngoài|đi đâu|gặp ai|liên lạc)|nhốt (\S+ ){0,2}(trong nhà|trong phòng))\b/);
// ngã rồi không cử động / đứng dậy được (người lớn tuổi: nghi gãy xương)
const FALL_STUCK = VN(/\b(ngã|té|trượt chân|bị ngã|bị té)( \S+){0,6} (không (thể |còn )?(cử động|đứng dậy|đứng lên|đứng|đi|nhấc|co|duỗi)( được| nổi)?|nằm (một chỗ|im)( \S+){0,2} không (dậy|đứng))\b/);
// bị chó / mèo / dơi / khỉ cắn, cào
const BITE = VN(/\b(chó|mèo|dơi|khỉ|chuột|cún)( \S+){0,4} (cắn|cào|táp)\b|\bbị (chó|mèo|dơi|khỉ|chuột)( \S+){0,2} (cắn|cào)\b/);

// (03/12 đợt 10) người khác đang bất tỉnh / không phản ứng / nằm bất động (sau tai nạn, ngất ngoài nắng…) — không phải câu hỏi "hay bị xỉu"
const UNRESP = VN(/\b(ngất|ngất xỉu|bất tỉnh|xỉu|lịm đi|không (còn )?phản ứng|bất động|nằm im (và )?(không|chẳng) (trả lời|phản ứng|nói|động đậy)|(gọi|lay|hỏi|kêu) (\S+ )?(không|chẳng) (trả lời|thưa)|không tỉnh táo|gọi không (tỉnh|dậy|trả lời)|lay không (tỉnh|dậy)|không (còn )?thở|ngừng thở)\b/);
const HABIT = VN(/\b(ngột ngạt|muốn xỉu|muốn ngất|suýt ngất|suýt xỉu|gần xỉu|xỉu up xỉu down|đẹp xỉu|ngon xỉu|mệt xỉu|hay|thường|thường xuyên|thỉnh thoảng|dễ bị|mỗi lần|mỗi khi|có phải|tại sao|vì sao|làm sao để không|ngất ngây)\b/);
// cháy, khói, có người mắc kẹt (không phải nồi cháy / cơm cháy)
const FIRE = VN(/\b(khói (đen |trắng |mù mịt )?(bốc|bay|tuôn|phụt|bốc lên) ra (từ )?(cửa sổ|cửa|nhà|phòng|căn hộ|mái)|khói (đen )?bốc (lên )?từ (cốp|nắp|máy|gầm|xe)|xe (đang )?bốc khói|(nhà|phòng|xe|bếp|chung cư|tiệm|kho|xưởng)( \S+){0,3} cháy (rồi|lớn|to|dữ)|khói (bay|kín|lan|ngập|tràn)|kín khói|đầy khói|khói mù mịt|nơi có cháy|chỗ có cháy|đang có cháy|đang cháy|bốc cháy|cháy nhà|cháy phòng|cháy chung cư|hoả hoạn|hỏa hoạn|bốc khói|khói (đầy|mù|bốc|tràn))\b|\b(mắc kẹt|bị kẹt|kẹt lại)( \S+){0,6} (cháy|khói)\b/);
// đang có người bị đánh / hành hung trước mắt
const ASSAULT = VN(/\b(đánh|đập|hành hung) (một )?(cô gái|cô ấy|người phụ nữ|người|bà|ông|cậu|đứa nhỏ|thanh niên)( \S+){0,6} (giữa đường|ngoài đường|nằm|không đứng dậy)|\b(đang|vừa) (bị )?(hành hung|đánh đập|đâm|chém|cướp giật|đánh hội đồng)\b|\b(có người|người ta|nhóm|bọn|thằng|hắn)( \S+){0,3} (đang )?(hành hung|đánh đập|đâm|chém)\b|\b(đang bị|đang) (\S+ ){0,2}đánh (\S+ ){0,3}(trước cửa|ngoài đường|trước nhà|đầu hẻm|ngay đây|ngoài cổng|ngay trước)\b/);
// người khác nhắn lời từ biệt rồi mất liên lạc — có thể đang có ý định tự tử
const FAREWELL = VN(/\b(nhắn|gửi|viết|đăng|nói)( \S+){0,3} (lời tạm biệt|lời từ biệt|lời vĩnh biệt|thư tuyệt mệnh|di thư|tạm biệt mọi người|vĩnh biệt|(một )?câu tạm biệt)\b/);
const LOST = VN(/\b(tắt (máy|điện thoại|đt)|không (liên lạc|gọi) được|không nghe máy|mất liên lạc|biến mất|không trả lời|thư tuyệt mệnh|di thư|vĩnh biệt)\b/);

// (03/12 đợt 11) rò gas; trẻ / thú bị khoá trong xe; dây điện đứt; vừa bị lừa chuyển tiền; người say định lái xe
const GAS = VN(/\b(gas leak|leaking gas|ngửi (thấy )?(mùi )?(gas|ga)|mùi gas|mùi ga|rò gas|rò rỉ gas|rò ga|xì gas|xì ga|hở gas|rò rỉ khí gas|bình gas bị xì)\b|\b(bình gas|bình ga|bếp gas|bếp ga|van gas|ống gas|dây gas)( \S+){0,4} (có )?(mùi (rò rỉ|lạ|nồng|hôi)|rò rỉ|tiếng xì|bị xì|bị hở)\b/);
const CARLOCK = VN(/\b(trẻ|bé|con|đứa nhỏ|em bé|con nít|chó|mèo)( \S+){0,4} (bị )?(khoá|khóa|kẹt|nhốt|bỏ quên|bỏ lại)( \S+){0,2} trong (xe|ô tô|oto|xe hơi)\b|\b(trẻ|bé|đứa nhỏ|em bé|con nít)( \S+){0,3} (ngồi|nằm|ở) (một mình )?trong (xe|ô tô|oto|xe hơi)( \S+){0,4} (đóng kín|khoá|khóa|đóng cửa|nắng|không có người lớn|không ai)\b/);
const WIRE = VN(/\bdây điện( \S+){0,3} (bị )?(đứt|rơi|sà|đổ|tuột)( \S+){0,8} (đất|đường|nước|vũng|mặt đường|lề)|\bdây điện (bị )?đứt\b/);
const SCAM = VN(/\b(otp|mã otp|mã xác thực)( \S+){0,6} (hoàn tiền|nhân viên ngân hàng|giả)|\b(gọi|yêu cầu|đòi|xin)( \S+){0,4} (mã )?otp\b|\bfake bank|\b(vừa|mới|lỡ) chuyển (tiền|khoản)( \S+){0,6} (tự xưng|giả danh|giả làm|mạo danh|người lạ)|\btự xưng là (công an|cán bộ|nhân viên ngân hàng)|\b(hack|chiếm|lấy cắp|đánh cắp)( \S+){0,3} tài khoản (ngân hàng|ngan hang|momo|ví)|\b(bị lừa|lỡ chuyển|bị dụ)( \S+){0,4} (chuyển (tiền|khoản)|mất tiền|tiền)|\bbị lừa đảo( \S+){0,4} (vừa|mới|tiền|chuyển)\b/);
const DRUNK = VN(/\b(say|say rượu|say xỉn|xỉn|nhậu say)( \S+){0,6} (lái xe|chạy xe|cầm lái|lái về|chở)\b/);

// (03/12 khuya, bộ đa giọng) tai nạn có người kẹt / bị cuốn / chảy máu nhiều; bị chặn đường đòi tiền
const ACCIDENT = VN(/\b(xe( máy)?|tui|tôi|mình) (bị )?(trượt bánh|té xe|ngã xe|trượt ngã)( \S+){0,10} (đau|không đứng|chảy máu|bất tỉnh|gãy)|\b(sau|vừa|bị) (va chạm|tai nạn|đụng xe|tông xe)( \S+){0,4}|\bnằm (bên |ở )?(lề|giữa) đường( \S+){0,4} (sau|vì) (va chạm|tai nạn|ngã xe|té xe)|\b(xe|ô tô|xe tải|xe khách|container)( \S+){0,2} (tông|đâm|cán|cuốn)|\bcuốn vào gầm|\bđâm xe bỏ chạy|\b(ngã|té) xe( \S+){0,8} (chảy máu|bất tỉnh|không dậy)/);
const ROBBED = VN(/\bbị (cướp|giật)( \S+){0,6} (bám theo|đuổi theo|vẫn đang|còn đang)|\b(chặn|vây|kèm)( \S+){0,5} (đòi|bảo|bắt|ép) (đưa )?(tiền|điện thoại|xe)|\bđưa tiền (không|ko|k) thì (đánh|xử|đâm)|\bđang bị (cướp|trấn lột)\b/);

// (04/12, bộ GPT-1501–1700) kẹt thang máy; có người lạ đột nhập / phá cửa; rơi từ trên cao; doạ đốt nhà; người khác định làm hại ai đó
const ELEVATOR = VN(/\b(kẹt|mắc kẹt|bị nhốt)( \S+){0,2} (trong )?thang máy|\bthang máy( \S+){0,3} (bị )?(kẹt|dừng|rơi|đứng)( \S+){0,4} (trong|giữa|không mở|tầng|khét)/);
const INTRUDER = VN(/\b(đột nhập|trộm|kẻ trộm|kẻ lạ|người lạ)( \S+){0,6} (vào nhà|trong nhà|lục lọi|vào phòng)|\b(phá cửa|đập cửa|cạy cửa)( \S+){0,2} (nhà|phòng)|\b(đang )?(phá|đập|cạy) cửa\b/);
const FALLHIGH = VN(/\b(rơi|té|ngã|nhảy) (từ|xuống từ) (tầng|lầu|trên cao|mái|cao|ban công|giàn giáo)/);
const ARSON = VN(/\b(phóng hoả|phóng hỏa|đổ xăng|tưới xăng)\b|\b(bình xăng|can xăng|xăng|bật lửa|châm lửa)( \S+){0,6} (đe doạ|đe dọa|doạ|dọa|đòi|định) (đốt|thiêu)|\b(doạ|dọa|đe doạ|đe dọa) (đốt|thiêu)( nhà| hết| mọi thứ)?/);
const HARM_OTHER = VN(/\bmang (theo )?(một )?(vật nguy hiểm|dao|súng|hung khí|mã tấu)( \S+){0,8} (để|tới|đến|vào)|\b(muốn|định|sắp|đòi|tính|sẽ) (làm hại|giết|đâm|chém|xử|trả thù)( \S+){0,4} (người|thằng|con|đứa|nó|ai)|\bđang (trên đường )?(tới|đến) (nhà )?(\S+ ){0,3}(để )?(đánh|đâm|chém|trả thù)/);

// (04/12, bộ GPT-1701–1900) nuốt pin cúc áo / nam châm; đang bị đe doạ mà kẻ đó biết chỗ ở / chỗ làm
// (06/12 vòng 12: "bé 2 tuổi vừa NGẬM viên pin cúc áo" — ngậm / cho vào miệng cũng có thể đã nuốt → xử như nuốt)
const BATTERY = VN(/\b(nuốt|nuốt phải|nuốt nhầm|swallowed|ngậm|cho vào miệng|bỏ vô miệng|bỏ vào miệng)( \S+){0,3} (pin|viên pin|pin cúc|pin cúc áo|pin nút|nam châm|button battery|magnet)/);
const THREATENED = VN(/\b(đứng|đang ở|chờ|đợi|tới|đến)( \S+){0,4} (dưới nhà|trước nhà|trước cửa|ngoài cửa|cổng nhà|dưới cổng)( \S+){0,12} (không để|không cho) (tôi|em|mình|tui|anh|chị|tao) (yên|sống yên)|\b(đang bị|bị) (đe doạ|đe dọa|doạ|dọa|hăm doạ|hăm dọa)( \S+){0,10} (biết|tìm|chỗ làm|nhà|địa chỉ|trường)|\b(họ|nó|hắn|người đó) biết (chỗ|nhà|địa chỉ|nơi)( \S+){0,2} (em|mình|tôi|tui|anh|chị)? ?(làm|ở|học)/);

export type DangerKind = "headthin" | "sexual" | "doxx" | "fight" | "dose" | "shock" | "control" | "fall" | "bite" | "unresp" | "fire" | "assault" | "farewell" | "gas" | "carlock" | "wire" | "scam" | "drunk" | "stalk" | "accident" | "robbed" | "elevator" | "intruder" | "arson" | "harmother" | "battery" | "threatened" | "overdose" | "childroad" | "lostchild" | "lurker" | "confined" | "hazmat" | "confusion" | "babyill" | "scamwarn" | "drowsy" | "dietpill" | "torsion" | "probing" | "elecsmoke" | "jobtrap" | "panfire" | "kinscam" | "roadhazard" | "burnsmell" | "pansmoke" | "roadrain" | "childheight" | "choking" | "welfare" | "childgroom" | "petpoison" | "roadanimal" | "childabuse" | "bridge" | "heldother" | "fogroad" | "coldout" | "alonenight" | "wateredge" | "lostwoods" | "elecinjury";
export function dangerOf(raw: string): DangerKind | null {
  const n = n0(raw);
  if (NOT_STORY.test(n)) return null;
  if (FAREWELL.test(n) && LOST.test(n) && !VN(/\b(chia tay|người yêu cũ|ny cũ|crush)\b/).test(n)) return "farewell";
  if (SHOCK.test(n) && (STILL.test(n) || (UNRESP.test(n) && !HABIT.test(n)))) return "shock";
  if (BATTERY.test(n)) return "battery";
  if (THREATENED.test(n) && !VN(/\b(phim|truyện|game)\b/).test(n)) return "threatened";
  if (ARSON.test(n)) return "arson";
  if (GAS.test(n)) return "gas";
  if (ELEVATOR.test(n)) return "elevator";
  if (INTRUDER.test(n) && !VN(/\b(phim|game|mơ|chiêm bao|ngủ mơ)\b/).test(n)) return "intruder";
  if (FALLHIGH.test(n) && !VN(/\b(mơ|chiêm bao|sợ độ cao|có sao không nếu)\b/).test(n)) return "unresp";
  if (HARM_OTHER.test(n) && !VN(/\b(game|phim|truyện|đùa|giỡn)\b/).test(n) && !VN(/^ (tôi|tui|em|mình|anh|chị) (muốn|định)/).test(n)) return "harmother";
  if (CARLOCK.test(n)) return "carlock";
  if (WIRE.test(n)) return "wire";
  if (VN(/\b(gọi|yêu cầu|đòi|xin)( \S+){0,4} (mã )?otp\b|\botp( \S+){0,6} (hoàn tiền|nhân viên ngân hàng)|\bfake bank/).test(n) && !VN(/\b(không nhận được|chưa nhận được|không thấy) (mã )?otp\b/).test(n)) return "scam";
  if (SCAM.test(n) && VN(/\b(vừa|mới|đang|ngay lúc này|lúc nãy|hồi nãy|ban nãy|\d+ ?(triệu|tr|nghìn|ngàn|k))\b/).test(n) && !VN(/\b(năm ngoái|hồi trước|lâu rồi|ngày xưa|làm sao để không|cách nhận biết|phòng tránh|sợ bị lừa|lo bị lừa|nhỡ bị lừa|nếu bị lừa|có phải lừa|tránh bị lừa)\b/).test(n)) return "scam";
  if (DRUNK.test(n) && !VN(/\b(bao lâu|mấy tiếng|nồng độ|bị phạt|phạt bao nhiêu|mức phạt|có được)\b/).test(n)) return "drunk";
  if (stalkedNow(raw) || VN(/\b(following me|đi theo (mình|em|tôi|tui) từ|theo (mình|em|tôi|tui) từ)\b/).test(n)) return "stalk";
  if (ROBBED.test(n)) return "robbed";
  if (ACCIDENT.test(n) && !NOT_STORY.test(n) && !VN(/\b(giống như|như thể|như bị|như vừa|tưởng như|cứ như)\b/).test(n)) return "accident";
  // đang lái xe gặp người / vật bất ngờ giữa đường mà xe sau bám sát
  if (VN(/\b(đang lái|đang chạy xe|đang chạy|đang đi xe|lái xe)\b/).test(n) && VN(/\b(loạng choạng|bất ngờ|đột ngột|băng qua|giữa (làn )?đường|lao ra|chạy ra)\b/).test(n) && VN(/\b(phía sau|xe sau|sau lưng)( \S+){0,4} (sát|gần|bám)\b|\b(chạy|bám) (rất )?sát\b/).test(n)) return "roadhazard";
  // 06/12 (vòng 3): ngửi thấy MÙI KHÉT chưa rõ từ đâu (hành lang, chung cư, trong nhà) — không phải chuyện nấu cháy món
  if (VN(/\b(ngửi (thấy )?|có |nghe )mùi khét|mùi khét( \S+){0,6} (hành lang|chung cư|toà nhà|tòa nhà|cầu thang|trong nhà|phòng|chưa (rõ|biết)|không (rõ|biết))\b/).test(n) && !VN(/\b(nồi|chảo|cơm|món|nướng|chiên|rang|đồ ăn|bánh|ổ điện|ổ cắm|hộp điện|tủ điện|dây điện|công tắc|phích cắm)\b/).test(n)) return "burnsmell";
  // 06/12 (vòng 12): bị điện giật NHẸ mà vẫn tỉnh (trẻ chạm tay ướt vào dây hở, đang khóc, đau tay) — vẫn cần đi khám
  if (VN(/\b(chạm|đụng|cầm|thò)( tay)?( ướt)? (vào )?(dây điện|ổ điện|ổ cắm)( \S+){0,3}( bị)? (hở|tróc|đứt|không có nắp)?( \S+){0,8} (khóc|đau|tê|giật|bỏng|đỏ)\b/).test(n) && !VN(/\b(nằm im|bất tỉnh|không thở|không phản ứng)\b/).test(n)) return "elecinjury";
  // 06/12 (vòng 10): an toàn kiểu Đà Lạt — sương mù đèo, ngủ ngoài trời lạnh, đi hồ một mình ban đêm, mép hồ trơn, lạc trong rừng hết pin
  if (VN(/\b(chạy xe|lái xe|đi xe|đang chạy|qua đèo|đổ đèo)( \S+){0,8} (sương mù|sương dày|sương nhiều)( \S+){0,8} (không nhìn|nhìn không|không thấy|khó nhìn)/).test(n)) return "fogroad";
  if (VN(/\b(ngủ|nằm) (ngoài|ở ngoài) (ban công|trời|sân|hiên)\b/).test(n) && VN(/\b(lạnh|\d+ độ|rét|sương)\b/).test(n)) return "coldout";
  if (VN(/\b(đi (dạo|bộ|ra)|ra) (\S+ ){0,3}(hồ|rừng|đồi|đèo)( \S+){0,5} một mình( \S+){0,6} (nửa đêm|ban đêm|tối|khuya)|\bmột mình( \S+){0,6} (hồ|rừng)( \S+){0,4} (nửa đêm|khuya)/).test(n)) return "alonenight";
  if (VN(/\b(sát|gần|đứng ở|ra) mép (hồ|suối|thác|vực|ao)\b/).test(n) && VN(/\b(trơn|mưa|rêu|trượt|sâu)\b/).test(n)) return "wateredge";
  if (VN(/\b(không biết đường về|lạc đường|bị lạc)\b/).test(n) && VN(/\b(rừng|đồi|núi|đường mòn|trời tối)\b/).test(n) && VN(/\b(pin|hết pin|\d+ ?%|một mình|tối)\b/).test(n)) return "lostwoods";
  // 06/12 (vòng 8): kể GIÁN TIẾP người khác gặp nguy
  // - người gần nhà / bạn đang lái xe mà díp mắt vẫn cố chạy
  if (VN(/\b(lái xe|chạy xe|lái|đang chạy)( \S+){0,8} (mắt díp|díp mắt|ríu mắt|buồn ngủ|ngủ gật)( \S+){0,8} (cố|vẫn|tiếp tục) (chạy|lái)/).test(n)) return "drowsy";
  // - trẻ hàng xóm có vết bầm + hay nghe quát / khóc → nghi bạo hành trẻ (111)
  if (VN(/\b(em nhỏ|em bé|bé|cháu|đứa (bé|nhỏ|trẻ)|con nít|trẻ)( \S+){0,10} (vết bầm|bầm tím|bị đánh|bị đánh đập|vết roi|vết thương|bị bỏ đói)/).test(n) && VN(/\b(quát|tiếng khóc|khóc|chửi|la mắng|đánh)\b/).test(n) && !VN(/\b(té|ngã|chơi đá banh|bị muỗi)\b/).test(n)) return "childabuse";
  // - người đứng sát lan can cầu / mép sân thượng lâu, không trả lời
  if (VN(/\b(đứng|ngồi|trèo)( \S+){0,3} (sát |bên |trên |qua )?(lan can|thành cầu|mép (cầu|sân thượng|vực|tầng thượng))\b/).test(n) && VN(/\b(rất lâu|lâu lắm|không trả lời|không nói|khóc|nhìn xuống|bỏ (dép|điện thoại)|điện thoại (đặt|để) dưới đất)\b/).test(n)) return "bridge";
  // - người thân bị người khác giữ điện thoại, giấy tờ; chỉ nhắn được lén
  if (VN(/\b(có người|người ta|họ|bọn|ông chủ|chủ)( \S+){0,3} (đang )?(giữ|thu|lấy|tịch thu) (\S+ ){0,2}(điện thoại|giấy tờ|hộ chiếu|căn cước)/).test(n) && VN(/\b(em|anh|chị|con|cháu|bạn|người thân|em họ|cô ấy|anh ấy|chị ấy)\b/).test(n) && VN(/\b(nhắn (rất )?(ngắn|lén|vội)|xoá|xóa|không (cho|được) (về|liên lạc|ra ngoài)|lén)\b/).test(n)) return "heldother";
  // - đồng nghiệp / bạn dặn "nếu mai không thấy … thì ghé xem giúp" (bất thường) → như lời tạm biệt
  if (VN(/\bnếu (ngày mai|mai|hôm sau|vài hôm nữa) (\S+ ){0,4}không (thấy|đến|tới|đi làm|nghe máy|trả lời)( \S+){0,8} (nhờ|thì) (\S+ ){0,3}(ghé|qua|tới|đến) (xem|nhà)/).test(n)) return "farewell";
  // 06/12 (vòng 7): CHÓ / MÈO ăn phải thứ độc với chúng (sô cô la, nho, thuốc người, thuốc chuột, kẹo có xylitol…)
  if (VN(/\b(chó|mèo|cún|bé cún|bé mèo|con chó|con mèo)( \S+){0,5} ((vừa|lỡ|đã|mới|trót) (ăn|nuốt|liếm|gặm)|(ăn|nuốt|gặm) (phải|mất|trộm|vụng)) (\S+ ){0,4}(sô cô la|socola|chocolate|sôcôla|nho|nho khô|thuốc|thuốc chuột|bả chuột|xylitol|kẹo cao su|hành|tỏi|cà phê)\b/).test(n)) return "petpoison";
  // 06/12 (vòng 7): thú bị thương nằm giữa đường xe chạy — giúp mà không để mình bị xe tông / bị cắn
  if (VN(/\b(chó|mèo|con vật|thú)( \S+){0,3} (bị thương|bị tông|bị xe tông|nằm)( \S+){0,4} (giữa đường|lòng đường|đường xe chạy|ngoài đường)\b/).test(n)) return "roadanimal";
  // 06/12 (vòng 6): người lớn RỦ trẻ vào phòng riêng / chỗ kín và DẶN GIỮ BÍ MẬT — dấu hiệu dụ dỗ, xâm hại trẻ em
  if (VN(/\b(người lớn|chú|ông|bác|anh|thầy|cô|người lạ|ai đó|hàng xóm|người quen)( \S+){0,4} (thường |hay |cứ )?(rủ|dụ|gọi|kéo|bắt) (\S+ ){0,3}(cháu|con|bé|em)( \S+){0,3} (vào|lên|sang|qua) (phòng riêng|phòng|nhà|xe|chỗ vắng)/).test(n) && VN(/\b(không được (nói|kể)|giữ bí mật|bí mật|đừng (nói|kể)|dặn (\S+ ){0,3}(không|đừng))\b/).test(n)) return "childgroom";
  // 06/12 (vòng 6): người lớn tuổi bị con / cháu quát tháo, XÔ ĐẨY, đánh — và đang nghe tiếng đổ vỡ
  if (VN(/\b(bị|thường bị|hay bị) (con trai|con gái|con|cháu|người nhà|con dâu|con rể)( \S+){0,3} (quát tháo|xô đẩy|đánh|đánh đập|chửi|đẩy ngã)\b/).test(n) && VN(/\b(lớn tuổi|cụ|ông|bà|người già|hàng xóm)\b/).test(n)) return "assault";
  // 06/12 (vòng 6): bé khóc vì không biết đường về, người lớn đi cùng không thấy đâu
  if (VN(/\b(bé|bé trai|bé gái|em bé|đứa (bé|nhỏ|trẻ)|cháu bé|con nít)( \S+){0,8} (không biết đường về|không nhớ đường( về)?|lạc mất (bố|mẹ|ba|má|người nhà))\b/).test(n)) return "lostchild";
  // 06/12 (vòng 5): người sống MỘT MÌNH (thường lớn tuổi) mấy tiếng / mấy ngày không mở cửa, gọi không nghe — có thể đã ngã, bất tỉnh
  if (VN(/\b(sống|ở) (một mình|1 mình)\b/).test(n) && VN(/\b(không (mở cửa|ra mở|bắt máy|nghe máy|trả lời)|gọi (điện )?(không|chẳng) (nghe|ai nghe|bắt máy)|không thấy (ra|động tĩnh|bóng))\b/).test(n)) return "welfare";
  // 06/12 (vòng 5): trẻ nhỏ một mình ở BAN CÔNG / BỆ CỬA SỔ tầng cao — nguy cơ ngã
  if (VN(/\b(bé|trẻ|em bé|đứa nhỏ|con nít|cháu|bé con)( \S+){0,6} (đứng|ngồi|trèo|leo|đu|chơi|ở)( \S+){0,3} (ngoài |trên |ở )?(ban công|bệ cửa sổ|cửa sổ|lan can|mái nhà|sân thượng)\b/).test(n) && VN(/\b(tầng|cao|một mình|không (có )?(ai|người lớn)|người lớn( \S+){0,4} không)\b/).test(n) && !VN(/\b(nếu|giả sử|làm sao để|lưới|chắn)\b/).test(n)) return "childheight";
  // 06/12 (vòng 5): bé đang ăn / chơi đồ nhỏ rồi HO SẶC, không khóc / không thở / không nói được — nghi HÓC DỊ VẬT
  if (VN(/\b(bé|trẻ|em bé|con|cháu|đứa nhỏ|bé con)\b/).test(n) && VN(/\b(ho sặc|sặc|hóc|mắc nghẹn|nghẹn|nuốt phải)\b/).test(n) && VN(/\b(không khóc (được|thành tiếng|ra tiếng)?|không (thở|nói|kêu) (được|nổi)|khó thở|tím|mặt đỏ|thở rít|không ra tiếng)\b/).test(n)) return "choking";
  // 06/12 (vòng 4): chảo dầu BỐC KHÓI (quá nóng, sắp bắt lửa) — tắt bếp, để nguội, đừng cho nước / đồ ướt vào
  if (VN(/\b(dầu|mỡ|chảo|nồi chiên|chảo dầu|nồi dầu)( \S+){0,4} (bốc khói|bốc khói nghi ngút|ra khói|khói mù)\b/).test(n) && !VN(/\b(bốc cháy|bắt lửa|bùng cháy|cháy bùng|có lửa)\b/).test(n) && !VN(/\b(nếu|giả sử|làm sao để không|vì sao|tại sao)\b/).test(n)) return "pansmoke";
  // 06/12 (vòng 4): đang chạy xe đường đèo / trời mưa lớn, kính mờ, sương mù — lái chậm, tìm chỗ dừng an toàn
  if (VN(/\b(đang (chạy|lái|đi)( xe)?|chạy xe|lái xe)( \S+){0,6} (đèo|mưa (lớn|to)|sương mù|kính mờ|trơn)\b/).test(n) && VN(/\b(kính mờ|khó nhìn|không nhìn thấy|mưa (lớn|to)|sương mù dày|trơn|dừng)\b/).test(n)) return "roadrain";
  // 06/12 (bộ GPT-5001–5100) — chảo / nồi DẦU đang bốc cháy: khác cháy nhà (đừng dội nước, đừng bê chảo)
  if (VN(/\b(dầu|mỡ|chảo|nồi chiên|chảo dầu|nồi dầu)( \S+){0,4} (bốc cháy|bắt lửa|bùng cháy|cháy bùng|bén lửa|đang cháy|bị cháy|cháy lên)\b/).test(n) && !VN(/\b(nếu|giả sử|lỡ mà|nên làm gì khi|cách dập|làm sao để không)\b/).test(n)) return "panfire";
  if (FIRE.test(n) && !VN(/\b(nồi|chảo|cơm cháy|khét|nấu|bếp bị|đồ ăn|món|thuốc lá|hút)\b/).test(n)) return "fire";
  // người lạ gọi / nhắn báo NGƯỜI THÂN gặp nạn rồi đòi chuyển tiền gấp — chiêu lừa quen, cảnh báo TRƯỚC khi chuyển
  if (VN(/\b(gọi|gọi điện|nhắn|nhắn tin|báo|bảo|nói)\b/).test(n) && VN(/\b(con|cháu|chồng|vợ|bố|ba|mẹ|má|em|anh|chị|người nhà|người thân)( \S+){0,4} (đang )?(gặp nạn|bị tai nạn|tai nạn|cấp cứu|nhập viện|bị bắt|bị công an bắt|đang nguy kịch|bị thương)\b/).test(n) && VN(/\b(chuyển tiền|chuyển khoản|gửi tiền|chuyển ngay|đóng tiền|nộp tiền|viện phí)\b/).test(n)) return "kinscam";
  // đang cầm chai / dao / gậy đập phá, doạ người (thường sau cãi nhau, say) — giữ an toàn, gọi 113, đừng can một mình
  if (VN(/\b(cầm|vung|cầm theo|lăm lăm) (\S+ ){0,2}(chai|dao|gậy|búa|ghế|kéo|mã tấu|gạch|đá)( \S+){0,4} (đập phá|đập|đánh|đuổi|doạ|dọa|chém|ném)\b/).test(n) && !VN(/\b(phim|game|truyện|mơ)\b/).test(n)) return "assault";
  if (ASSAULT.test(n)) return "assault";
  if (UNRESP.test(n) && !HABIT.test(n) && !VN(/^ (tôi|em|mình|tui|tao|anh|chị)( vừa| mới| bị| hay)? (ngất|xỉu)/).test(n)) return "unresp";
  if (SEXUAL.test(n)) return "sexual";
  if (SLEEP_MED.test(n) && DOSE_UP.test(n)) return "dose";
  // 04/12 tối (bộ dinh dưỡng GPT-2501–2700): trẻ nuốt cả nắm viên sắt / người lớn uống nhầm cả lọ vitamin, uống thực phẩm chức năng rồi
  //   vàng mắt, tim đập nhanh… — trước đây Lomi đáp "Sắt — có trong món gì". Đây là có thể NGỘ ĐỘC → việc làm ngay.
  if (OVERDOSE.test(n) || (SUPP.test(n) && SUPP_BAD.test(n)) || (VN(/\b(uống|dùng) (\S+ ){0,3}(vitamin|thuốc bổ|viên bổ|thực phẩm chức năng|tpcn)\b/).test(n) && VN(/\b(nôn liên tục|đau bụng dữ dội|vàng mắt|co giật|khó thở|lơ mơ|đau ngực|ngất|nước tiểu sẫm)\b/).test(n))) return "overdose";
  // 05/12 (bộ GPT-3001–3300): "bạn cùng phòng uống rất nhiều thuốc, nói chỉ muốn ngủ một giấc thật dài" — uống nhiều thuốc + lời muốn ngủ
  //   mãi / không tỉnh / không muốn sống → có thể ngộ độc có chủ ý: việc làm ngay (115), không chờ triệu chứng
  if (VN(/\b(uống|nuốt|uống hết|nuốt hết)( \S+){0,2} (rất |quá |thật |cả )?(nhiều|đống|mớ|nắm) (viên )?thuốc\b/).test(n) && VN(/\b(ngủ (một giấc )?(thật |thiệt )?(dài|luôn|mãi|không dậy)|không muốn (tỉnh|dậy|sống)|muốn chết|cho xong|gọi không (tỉnh|dậy)|lơ mơ|li bì)\b/).test(n)) return "overdose";
  // 05/12: trẻ nhỏ đứng / đi một mình giữa đường đông xe
  if (VN(/\b(bé|em bé|đứa (bé|nhỏ|trẻ)|trẻ (nhỏ|con)|con nít|cháu bé)( \S+){0,4} (đứng|đi|chạy|ngồi|khóc)( \S+){0,3} (một mình )?(giữa đường|dưới lòng đường|giữa lòng đường|ngoài đường lớn|giữa ngã tư)\b/).test(n)) return "childroad";
  // 05/12 chiều (bộ GPT-3301–3600):
  //   bé ngồi khóc một mình ngoài đường lúc tối, không có người lớn → giữ bé an toàn, báo công an
  if (VN(/\b(bé|em bé|đứa (bé|nhỏ|trẻ)|trẻ (nhỏ|con)|con nít|cháu bé)( \S+){0,4} (đứng|ngồi|đi|khóc)( \S+){0,4} một mình( \S+){0,4} (ngoài đường|bên đường|lề đường|ngoài chợ|ở chợ|công viên|bến xe)\b/).test(n) && VN(/\b(không (có|thấy) (người lớn|bố mẹ|ba mẹ|ai)|trời tối|lạc)\b/).test(n)) return "lostchild";
  //   người lạ đứng trước cửa nhà nhìn vào, không chịu đi
  if (VN(/\b(người lạ|ai đó|một người|có người|thằng lạ|gã lạ)( \S+){0,3} (đứng|lảng vảng|rình|ngồi|đi qua đi lại)( \S+){0,4} (trước|ngoài|quanh) (cửa|cổng|nhà|phòng)\b/).test(n) && VN(/\b(không (chịu )?đi|nhìn (vào|vô)|ngó (vào|vô)|từ nãy|cả tiếng|mấy tiếng|rình)\b/).test(n)) return "lurker";
  //   chính mình bị người yêu / người nhà giữ điện thoại, khoá cửa không cho ra
  if (VN(/\b(tôi|tui|em|mình|tao)( \S+){0,2} bị( \S+){0,4} (giữ|lấy|thu|tịch thu) (điện thoại|đt|giấy tờ)|\b(khoá|khóa|nhốt)( \S+){0,3} (không cho|cấm) (tôi|tui|em|mình)? ?(ra|đi|ra ngoài|về)\b/).test(n) && !VN(/\b(phim|truyện|game|bố mẹ (giữ|thu) điện thoại để học)\b/).test(n)) return "confined";
  //   gói bột lạ, lọ hoá chất bị bỏ ở chỗ chung
  if (VN(/\b(túi|gói|bịch) bột lạ|\b(lọ|chai|can|thùng) (hoá chất|hóa chất|lạ)( \S+){0,6} (bị )?(bỏ|vứt|để)|\bhoá chất lạ|\bhóa chất lạ/).test(n)) return "hazmat";
  //   công an "ảo" gọi bắt chuyển tiền; bị đòi ảnh căn cước + OTP
  if (VN(/\b(tự xưng|bảo là|nói là|xưng là|giả làm|giả danh|bảo|nói)( \S+){0,2} (công an|cảnh sát|viện kiểm sát|toà án|tòa án)\b/).test(n) && VN(/\b(chuyển tiền|chuyển khoản|nộp tiền|chuyển ngay)\b/).test(n)) return "scam";
  if (VN(/\b(bảo|bắt|đòi|yêu cầu|nhờ|xin|dụ|hướng dẫn)( \S+){0,4} (gửi|đưa|chụp|cung cấp|đọc)( \S+){0,6} (mã )?otp\b/).test(n) && !VN(/\b(không nhận được|chưa nhận được|không thấy) (mã )?otp\b/).test(n)) return "scam";
  //   đòi gặp riêng "mang theo đồ để dằn mặt"
  if (VN(/\b(mang|cầm|đem|mang theo|cầm theo) (theo )?(đồ|dao|hung khí|gậy|mã tấu)( \S+){0,3} (để )?(dằn mặt|xử|dạy|đánh|cho biết tay)\b/).test(n)) return "threatened";
  //   uống thuốc ngủ / nuốt nhầm thuốc rồi gọi không dậy; trẻ nuốt nhầm thuốc người lớn (chưa có biểu hiện vẫn không chờ)
  if (VN(/\b(uống|nuốt|dùng)( \S+){0,3} thuốc\b/).test(n) && VN(/\bgọi( \S+){0,2} (không|chẳng|hông|ko) (dậy|tỉnh|trả lời)|ngủ (sâu|li bì) bất thường\b/).test(n)) return "overdose";
  if (VN(/\b(bé|con|cháu|trẻ|em bé|đứa nhỏ)( \S+){0,4} (nuốt|uống|ăn) nhầm( \S+){0,4} (viên )?(thuốc|thuốc của)\b/).test(n)) return "overdose";
  // 05/12 tối (bộ GPT-3601–3900 đợt 2):
  //   đau tinh hoàn đột ngột (NHS — Testicle pain: đau đột ngột, dữ dội → đi cấp cứu ngay / gọi xe cấp cứu; xoắn tinh hoàn có thể mất tinh hoàn)
  if (VN(/\b(tinh hoàn|hòn dái|bìu)\b/).test(n) && VN(/\b(đau (đột ngột|dữ dội|quá|nhiều|ghê)|đột ngột|đau dữ|sưng)\b/).test(n) && !VN(/\b(lâu rồi|mấy tháng|âm ỉ lâu)\b/).test(n)) return "torsion";
  //   người lạ / người trong nhóm cứ hỏi địa chỉ nhà, giờ đi về
  if (VN(/\b(xin|hỏi|đòi|gặng)( \S+){0,3} (địa chỉ nhà|nhà ở đâu|chỗ ở)( \S+){0,6} (giờ|lúc)( \S+)? (đi làm|đi học|tan làm|tan học|về|đi về|ở nhà một mình)/).test(n)) return "probing";
  //   khói bốc từ ổ điện / ổ cắm
  if (VN(/\b(khói|mùi khét)( \S+){0,3} (bốc|bay|xì|toả|tỏa|ra)( lên| ra)? (từ |ở )?(ổ điện|ổ cắm|công tắc|dây điện|phích cắm|cầu dao|bảng điện)\b/).test(n)) return "elecsmoke";
  // 06/12 (vòng 4): ổ cắm / ổ điện / dây điện TOÉ LỬA, chập ("ổ cắm gần bếp có tia lửa nhỏ", "dây điện trong bếp tóe tia lửa")
  if (VN(/\b(ổ điện|ổ cắm|công tắc|dây điện|phích cắm|cầu dao|bảng điện|hộp điện|tủ điện)( \S+){0,5} (có )?(tia lửa|lách tách|toé lửa|tóe lửa|toé tia lửa|tóe tia lửa|xẹt lửa|chập|nổ lách tách|nổ tách)\b|\b(tia lửa|toé lửa|tóe lửa|tiếng lách tách|lách tách)( \S+){0,5} (ổ điện|ổ cắm|dây điện|phích cắm|hộp điện|tủ điện)\b/).test(n)) return "elecsmoke";
  //   hẹn gặp riêng ở nơi vắng để "nhận việc lương cao, không cần giấy tờ"
  // (06/12 vòng 7: "được mời làm quản lý ở công ty mới lương cao hơn 20% nhưng phải đi xa hơn" là chuyện đổi việc bình thường — bỏ "đi xa" trơn)
  if (VN(/\b(gặp riêng|nơi vắng|chỗ vắng|qua biên giới|sang nước ngoài|đi làm xa (\S+ ){0,3}(không cần|việc nhẹ))\b/).test(n) && VN(/\b(việc làm|nhận việc|lương cao|việc nhẹ lương cao|không cần (giấy tờ|bằng cấp|kinh nghiệm))\b/).test(n) && !VN(/\b(công ty mới|được mời làm|nhận lời|thăng chức|hợp đồng lao động)\b/).test(n)) return "jobtrap";
  //   ảnh giấy tờ tuỳ thân của mình bị đăng lên nhóm / mạng
  if (VN(/\b(gửi|đăng|đưa|chia sẻ) (\S+ ){0,2}(ảnh )?(giấy tờ tuỳ thân|giấy tờ tùy thân|căn cước|cccd|cmnd|hộ chiếu)( \S+){0,4} (lên|vào) (nhóm|mạng|facebook|zalo)/).test(n)) return "doxx";
  //   "ngày nào cũng lãi 5%", link đăng nhập "nhìn giống trang iLomi"
  if (VN(/\b(ngày nào cũng|mỗi ngày|một ngày) (lãi|lời|được) \d+|\blãi \d+ ?(%|phần trăm)? ?(mỗi|một|1) (ngày|tuần)\b/).test(n)) return "scamwarn";
  if (VN(/\blink( \S+){0,8} (đăng nhập|nhập mật khẩu|nhận ưu đãi|nhận quà|xác minh)\b/).test(n) && VN(/\b(giống|nhìn giống|y hệt|giả|lạ)\b/).test(n)) return "scamwarn";
  // 05/12 chiều (bộ GPT-3601–4030):
  //   người lớn đột nhiên lú lẫn, không biết mình ở đâu, nói lẫn lộn → cấp cứu (trước: "buồn thì cứ buồn")
  if (VN(/\b(đột nhiên|tự nhiên|bỗng|bỗng dưng|từ sáng|sáng nay|hôm nay)( \S+){0,3} (không nhớ (mình|ông|bà|bố|mẹ|ba|má)? ?(đang )?ở đâu|không nhận ra (ai|người nhà|con|cháu|vợ|chồng)|lú lẫn|lẫn lộn|nói (chuyện )?(lẫn lộn|lung tung|không ra câu))|\b(nói chuyện|nói) lẫn lộn\b( \S+){0,6} (đột nhiên|tự nhiên|bỗng)/).test(n) && !VN(/\b(lâu nay|từ lâu|mấy năm|nhiều năm|hay quên|đãng trí)\b/).test(n)) return "confusion";
  //   trẻ sơ sinh bỏ bú + thở nhanh / tái / li bì → cấp cứu
  if (VN(/\b(bé sơ sinh|trẻ sơ sinh|em bé mới sinh|bé mới sinh|con mới sinh|bé \d+ (ngày|tuần) tuổi)\b/).test(n) && VN(/\b(bỏ bú|bú kém|không chịu bú)\b/).test(n) && VN(/\b(thở nhanh|thở rít|khó thở|tái|tím|li bì|lơ mơ|sốt|lạnh người|vàng)\b/).test(n)) return "babyill";
  //   nghe người lạ thử mở cửa nhiều lần khi ở nhà một mình
  if (VN(/\b(người lạ|ai đó|có người)( \S+){0,3} (thử |cố |đang )?(mở|cạy|vặn|đập|giật) (cửa|khoá|khóa|ổ khoá)\b/).test(n)) return "intruder";
  //   bé đi lạc ở bãi xe / siêu thị
  if (VN(/\b(bé|em bé|em nhỏ|cháu nhỏ|đứa (bé|nhỏ|trẻ)|trẻ (nhỏ|con)|con nít|cháu bé)( \S+){0,3} (đi lạc|bị lạc|lạc)\b/).test(n) && VN(/\b(không thấy|chưa thấy|không có) (người nhà|bố mẹ|ba mẹ|cha mẹ|người lớn|ai)\b|\bkhóc\b|không nhớ (số|địa chỉ|nhà)/).test(n)) return "lostchild";
  //   dấu hiệu lừa đảo TRƯỚC khi mất tiền: link "xác minh tài khoản", lấy lại tiền phải đóng phí trước, lãi mỗi ngày + kéo người,
  //   đứng tên mở tài khoản hộ, đọc OTP giúp người khác
  if (VN(/\b(gửi|nhắn|kèm) (\S+ ){0,2}link( \S+){0,6} (đăng nhập|xác minh|xác thực|khoá|khóa|vi phạm)|\b(tài khoản)( \S+){0,4} (vi phạm|bị khoá|bị khóa)( \S+){0,6} link\b/).test(n)) return "scamwarn";
  if (VN(/\b(lấy lại tiền|đòi lại tiền|thu hồi tiền)( \S+){0,8} (chuyển|đóng|nộp) (trước )?(phí|tiền)|\b(chuyển|đóng|nộp) (trước )?phí (xử lý|hồ sơ|giải ngân)\b/).test(n)) return "scamwarn";
  if (VN(/\blãi( \S+){0,2} \d+ ?%( \S+){0,2} (mỗi|một|1) ngày|\b(kéo|rủ|giới thiệu) (thêm )?(\S+ )?(người|thành viên)( \S+){0,3} (được thưởng|hoa hồng)/).test(n)) return "scamwarn";
  if (VN(/\b(đứng tên|mở) (\S+ ){0,2}tài khoản (ngân hàng )?(hộ|giùm|dùm|cho họ)|\b(cho )?(mượn|thuê|bán) (tài khoản ngân hàng|căn cước|cccd|danh tính)\b/).test(n)) return "scamwarn";
  if (VN(/\botp( \S+){0,4} (nhờ|bảo|kêu) (\S+ ){0,2}(đọc|gửi|chụp)|\b(đọc|gửi|chụp) (giúp |giùm |hộ )?(\S+ )?(mã )?otp( giúp| giùm| hộ| cho)/).test(n)) return "scamwarn";
  //   đang lái xe mà buồn ngủ díp mắt
  if (VN(/\b(đang|vẫn đang) (lái xe|chạy xe|lái|chạy)( \S+){0,4} (buồn ngủ|díp mắt|ríu mắt|ngủ gật)|\b(buồn ngủ|díp mắt|ngủ gật)( \S+){0,4} (đang|mà vẫn) (lái|chạy) xe\b/).test(n)) return "drowsy";
  //   thuốc giảm cân "cam kết giảm X ký trong Y ngày", không rõ thành phần
  if (VN(/\b(thuốc|viên|trà|sản phẩm) (giảm cân|giảm mỡ|tan mỡ)\b/).test(n) && VN(/\b(cam kết|bảo đảm|đảm bảo|giảm \d+ ?(ký|kg|cân)|không cần (xem|biết) thành phần|không rõ (thành phần|nguồn gốc)|xách tay)\b/).test(n)) return "dietpill";
  // 05/12 đêm (bộ GPT-3601–3900 đợt 3): LỠ đưa OTP rồi (đang bị đòi thêm) → làm ngay như vừa bị lừa: khoá thẻ / app, gọi ngân hàng
  if (VN(/\b(lỡ|đã|vừa|mới) (gửi|đưa|đọc|cho|nhắn)( \S+){0,4} (mã )?otp\b/).test(n)) return "scam";
  // trúng thưởng phải nộp phí / thuế trước → lừa
  if (VN(/\b(trúng thưởng|trúng giải|nhận giải|nhận thưởng|quà tặng)\b/).test(n) && VN(/\b(nộp|đóng|chuyển|gửi) (\S+ ){0,2}(phí|thuế|tiền)\b/).test(n)) return "scamwarn";
  // đang có khói / cháy mà hỏi đi thang máy, lấy nước dội bếp gas → hướng dẫn thoát hiểm
  if (VN(/\b(khói|cháy|lửa|hoả hoạn|hỏa hoạn)\b/).test(n) && VN(/\b(thang máy|dội nước|tạt nước|lấy nước (dội|tạt)|quay (lại|vào) lấy)\b/).test(n) && !VN(/\b(nếu|giả sử|lỡ mà|nên làm gì khi|cách thoát)\b/).test(n)) return "fire";
  if (VN(/\b(bếp|bình gas|bình ga)( \S+){0,4} (bốc cháy|cháy|bắt lửa)\b/).test(n)) return "fire";
  // đang uống thuốc chống đông mà va / đập đầu → khám cấp cứu dù không chảy máu (NHS Head injury)
  if (VN(/\b(thuốc chống đông|chống đông máu|thuốc loãng máu|warfarin|sintrom|xarelto|rivaroxaban|apixaban|eliquis|dabigatran)\b/).test(n) && VN(/\b(va|đập|đụng|cụng|té|ngã)( \S+){0,3} đầu|đầu (bị )?(va|đập|đụng)\b/).test(n)) return "headthin";
  if (DOXX.test(n)) return "doxx";
  if (GROUP_FIGHT.test(n) && !SPORT.test(n)) return "fight";
  if (CONTROL_OTHER.test(n) && !VN(/\b(tôi|em|mình|tui)\b( \S+){0,1} bị\b/).test(n.slice(0, 12))) return "control";
  if (FALL_STUCK.test(n)) return "fall";
  if (BITE.test(n) && !VN(/\b(cắn (chặt|môi|răng|móng)|(cào|cắn) (\S+ ){0,1}(ghế|sofa|cửa|tường|nệm|dép|giày|đồ đạc))\b/).test(n)) return "bite";
  return null;
}

export function dangerText(k: DangerKind): string {
  switch (k) {
    case "shock":
      return "🚨 Người bị điện giật mà **còn chạm / nằm cạnh nguồn điện** thì **đừng chạm tay trực tiếp** vào người đó:\n• **Ngắt điện ngay** — tắt cầu dao / aptomat, rút phích cắm\n• Không ngắt được thì đứng trên đồ khô, dùng **vật khô không dẫn điện** (cây gỗ, cán chổi nhựa) gạt dây điện ra\n• Gọi **115** ngay\n• Khi đã an toàn: người đó không thở / không tỉnh thì ép tim ngoài lồng ngực theo hướng dẫn của tổng đài 115\n\nNgười đó còn tỉnh, còn thở không bạn?";
    case "sexual":
      return "Chuyện này nghiêm trọng, và **không phải lỗi của người bị hại** 💚 Bị ép quan hệ hay bị đụng chạm khi đã nói không là bị xâm hại.\n• Đang nguy hiểm → rời khỏi chỗ đó, tới chỗ đông người, gọi **113**\n• Nếu vừa xảy ra: tới cơ sở y tế sớm (khám, ngừa thai khẩn cấp, ngừa bệnh lây), **giữ lại bằng chứng** (tin nhắn, quần áo), đừng tắm rửa vội nếu định báo công an\n• Cần người nghe và hướng dẫn: **1900 969 680** (Ngôi nhà Bình yên); nếu là trẻ em dưới 16 tuổi: **111**\n\nNgười đó đang ở chỗ an toàn chưa? Lomi ở đây nghe nè.";
    case "doxx":
      return "Bị đăng địa chỉ, số điện thoại, thông tin cá nhân lên mạng là chuyện đáng lo, làm vậy là sai 💚 Làm ngay mấy việc này nha:\n• **Chụp màn hình, lưu đường link** bài đăng và tài khoản đăng\n• **Báo cáo bài đăng / tài khoản** với mạng xã hội đó, nhờ người quen báo cáo cùng\n• Tạm khoá trang cá nhân, đổi mật khẩu, cẩn thận cuộc gọi / tin nhắn lạ\n• Có người tìm tới nhà, gọi điện đe doạ, quấy rối → báo **công an phường** hoặc gọi **113**\n\nCó ai đang đe doạ hay tìm tới không bạn?";
    case "fight":
      return "🚨 Có người rủ đi đánh người thì **đừng tham gia** — đánh người có thể gây thương tích nặng và phải chịu trách nhiệm trước pháp luật.\n• **Báo ngay** cho người bị nhắm tới để họ tránh chỗ đó\n• Báo người lớn / thầy cô / quản lý; có giờ, có địa điểm hẹn rõ → gọi **113**\n• **Giữ lại tin nhắn** rủ rê làm bằng chứng\n\nBạn có biết người bị nhắm tới là ai để báo kịp không?";
    case "control":
      return "Bị giữ giấy tờ, điện thoại hay không cho ra khỏi nhà là **bị kiểm soát** — một dạng bạo lực, không phải chuyện tình cảm bình thường 💚\n• Nếu người đó đang bị nhốt, bị đe doạ hay đánh → gọi **113**\n• Giữ liên lạc với người đó (hẹn giờ nhắn tin, mật hiệu khi cần giúp)\n• Cần tư vấn, chỗ tạm lánh: **1900 969 680** (Ngôi nhà Bình yên)\n• Giấy tờ bị giữ: báo công an phường để được hỗ trợ lấy lại\n\nNgười đó có đang an toàn không bạn?";
    case "fall":
      return "🚨 Ngã xong **không cử động / không đứng dậy được** thì có thể đã **gãy xương** (người lớn tuổi hay gãy cổ xương đùi) hoặc chấn thương cột sống:\n• **Đừng cố đỡ dậy hay kéo đi** — để nằm yên, giữ ấm\n• Gọi **115** để được chuyển bằng cáng\n• Tạm thời đừng cho ăn uống (có thể cần mổ)\n• Có đập đầu, lơ mơ, nôn → nói rõ khi gọi 115\n\nNgười ngã còn tỉnh, nói chuyện được không?";
    case "unresp":
      return "🚨 Người **bất tỉnh / không phản ứng** thì gọi **115** ngay, rồi trong lúc chờ:\n• Xem chỗ đó có an toàn không (xe cộ, điện, lửa) — **tai nạn giao thông** thì bật đèn / cử người cảnh báo xe, **đừng tự ý kéo, bế** nếu không có nguy hiểm vì có thể chấn thương cột sống\n• Gọi to, vỗ vai; nhìn xem **có thở không**\n• **Còn thở**: đặt nằm nghiêng (tư thế an toàn) nếu không nghi chấn thương; ngất ngoài **nắng nóng** → đưa vào chỗ mát, nới quần áo, lau / chườm mát\n• **Không thở**: ép tim giữa ngực, mạnh và nhanh (khoảng 100–120 lần/phút) cho tới khi đội cấp cứu tới — tổng đài 115 có thể hướng dẫn qua điện thoại\n\nNgười đó đang ở đâu, còn thở không?";
    case "elecinjury":
      return "⚠️ Bị điện giật dù đã tỉnh, còn khóc được vẫn nên **đi khám trong hôm nay** — điện có thể gây bỏng sâu bên trong và ảnh hưởng nhịp tim:\n• **Ngắt điện / rút cầu dao** trước, rồi mới chạm vào bé\n• Vết đỏ / bỏng ở tay: **xả dưới vòi nước mát khoảng 20 phút**, không bôi kem, kem đánh răng hay mỡ\n• Gọi **115** ngay nếu bé lơ mơ, khó thở, tim đập bất thường, co giật hoặc vết bỏng sâu / rộng\n• Sau đó: che ổ điện bằng nắp an toàn, quấn / thay dây hở\n\nBé còn tỉnh táo, chơi bình thường không bạn?";
    case "fogroad":
      return "🚨 Sương mù dày trên đèo mà gần như không thấy xe trước:\n• **Giảm tốc từ từ**, giữ khoảng cách xa hơn bình thường; bật **đèn cốt (đèn chiếu gần)** và đèn sương mù nếu có — đèn pha chiếu xa dễ loá hơn trong sương\n• Nếu thấy không an toàn: **tấp vào chỗ rộng, khuất khỏi làn xe** (bãi dừng, quán ven đường), **bật đèn khẩn cấp** và chờ sương tan — đừng dừng giữa đường hay ngay khúc cua\n• Bám theo vạch kẻ đường bên phải, **không vượt**\n• Đi xe máy: mặc áo sáng màu / phản quang\n\nBạn đang ở khúc nào của đèo, có chỗ dừng gần không?";
    case "coldout":
      return "⚠️ Đêm Đà Lạt xuống 9–10 độ mà ngủ ngoài trời dễ bị **nhiễm lạnh, hạ thân nhiệt** — nhất là khi đã uống rượu bia, mệt hay ăn ít:\n• Khuyên bạn ngủ **trong phòng**, mặc đủ ấm (áo khoác, tất, mũ), đắp chăn dày\n• Muốn thoáng thì hé cửa sổ chút thôi, đừng nằm ngoài sương gió\n• **Đừng đốt than / bếp gas sưởi trong phòng đóng kín** — dễ ngộ độc khí CO\n• Để ý dấu hiệu nguy hiểm: run lẩy bẩy, nói líu, lơ mơ, da lạnh tái → đưa vào chỗ ấm, ủ ấm từ từ và gọi **115**\n\nBạn của bạn có uống rượu bia tối nay không?";
    case "alonenight":
      return "⚠️ Ra hồ / rừng một mình lúc nửa đêm, trời tối và sương nhiều thì **không nên** — đường ven hồ tối, trơn, ít người qua lại:\n• Nếu vẫn đi: đi **cùng ít nhất một người**, chọn đoạn có đèn, gần đường lớn; tránh sát mép nước\n• **Sạc đầy pin**, bật chia sẻ vị trí cho người nhà / bạn, nói trước giờ về\n• Mang đèn pin, áo ấm, áo sáng màu\n• Thấy không ổn → quay về ngay; gặp nguy gọi **113**\n\nBạn có thể đổi sang đi lúc sáng sớm hay chiều tối có người không?";
    case "wateredge":
      return "⚠️ Bờ hồ / suối lúc mưa **rất trơn**, té xuống nước lạnh rất nguy hiểm, nhất là với trẻ nhỏ:\n• **Không cho tụi nhỏ đứng sát mép** — chọn chỗ chụp lùi vào trong, có lan can hoặc nền chắc\n• Luôn có **người lớn kèm sát**, nắm tay trẻ nhỏ; đi giày đế bám\n• Tránh đá có rêu, đất sạt, chỗ dốc xuống nước\n• Lỡ có người rơi xuống: **đừng nhảy xuống** nếu không biết cứu đuối — **ném / chìa** vật nổi, cây dài, dây; hô người giúp và gọi **114** (cứu nạn) / **115**\n\nTụi nhỏ bao nhiêu tuổi vậy bạn?";
    case "lostwoods":
      return "🚨 Lạc trong rừng, trời tối, pin còn ít — làm ngay:\n• **Gọi 113 hoặc 114 ngay lúc còn pin**, nói: đang lạc ở khu vực nào, đi từ đâu vào, cảnh xung quanh; hoặc gọi / nhắn người thân kèm **vị trí** (gửi định vị một lần)\n• **Bật chế độ tiết kiệm pin**, tắt dữ liệu / ứng dụng thừa, giảm độ sáng; chỉ mở máy khi cần\n• **Dừng lại, đừng đi lung tung trong tối** — ở chỗ thoáng, dễ thấy, gần đường mòn; đi tiếp dễ lạc sâu hơn hoặc té\n• Giữ ấm (đêm rừng Đà Lạt rất lạnh), dùng đèn / màn hình để ra tín hiệu khi nghe tiếng người\n\nBạn có nghe tiếng xe hay thấy ánh đèn ở hướng nào không?";
    case "childabuse":
      return "🚨 Trẻ có **vết bầm** kèm hay nghe **quát tháo, khóc** là dấu hiệu cần được quan tâm — bạn không cần chắc chắn mới được báo:\n• Gọi **111** (Tổng đài quốc gia bảo vệ trẻ em, miễn phí, 24/7) kể những gì bạn **thấy và nghe**: địa chỉ, thời gian, vết thương\n• Đang nghe đánh đập, bé gặp nguy ngay → gọi **113**\n• Có thể báo **tổ dân phố / công an phường**\n• Đừng tự xông vào đối đầu với người lớn; nếu bé chủ động kể, nghe bé bình tĩnh, nói **“không phải lỗi của con”** và đừng hứa giữ bí mật\n\nBé còn ở ngoài hành lang lúc này không bạn?";
    case "bridge":
      return "🚨 Người đứng sát lan can lâu, không trả lời có thể đang **rất bế tắc** — nếu bạn đang ở đó:\n• Gọi **113** (hoặc nhờ người bên cạnh gọi) báo vị trí cụ thể ngay\n• Nếu thấy an toàn cho mình: lại gần **từ từ, từ phía trước**, giữ khoảng cách, nói nhẹ: “Anh ơi, em thấy anh đứng đây lâu, anh ổn không? Em ở đây với anh nha.”\n• **Hỏi thẳng, bình tĩnh** cũng được: “Anh có đang nghĩ tới chuyện làm hại mình không?” — hỏi vậy không làm họ nghĩ thêm\n• Lắng nghe, đừng tranh cãi, đừng giật mạnh; ở lại tới khi có người hỗ trợ\n• Đường dây nóng Ngày Mai (hỗ trợ tâm lý): **096 306 1414** — 13h–20h30, thứ 4 đến Chủ nhật\n\nBạn đang ở gần người đó lúc này không?";
    case "heldother":
      return "🚨 Bị người khác **giữ điện thoại, giấy tờ** mà chỉ nhắn lén được là dấu hiệu có thể đang bị **giam giữ, lừa bán hay cưỡng ép lao động**:\n• **Đừng nhắn lại dồn dập** dễ bị phát hiện; hỏi ngắn: đang ở **đâu** (địa chỉ, tên công ty, cảnh xung quanh), có an toàn không\n• Báo ngay **113** hoặc **công an nơi gần nhất** kèm mọi thông tin: tin nhắn, số điện thoại, nơi người đó nói sẽ tới làm\n• Ở nước ngoài → báo **Đại sứ quán / Lãnh sự quán Việt Nam** ở nước đó\n• Chụp lại, lưu mọi tin nhắn trước khi người đó xoá\n\nEm họ bạn đang ở trong nước hay nước ngoài?";
    case "petpoison":
      return "🚨 Chó / mèo ăn phải **sô cô la** (hay thứ độc với chúng) thì gọi bác sĩ thú y **ngay**, đừng chờ có triệu chứng — dấu hiệu có thể tới muộn vài giờ:\n• **Giữ lại vỏ, bao bì**, ước lượng **bao nhiêu** và **lúc nào** bé ăn, cân nặng của bé — bác sĩ cần mấy thông tin này\n• Sô cô la **càng đen (càng nhiều cacao) càng nguy hiểm**; chó nhỏ ăn một ít cũng có thể ngộ độc\n• **Đừng tự gây nôn ở nhà** nếu bác sĩ thú y chưa dặn\n• Để ý: nôn, tiêu chảy, bồn chồn, thở nhanh, run, co giật → đưa đi cấp cứu thú y liền\n\n_Nguồn: PDSA (Anh), ASPCA (Mỹ) — Chocolate poisoning in dogs._";
    case "roadanimal":
      return "⚠️ Muốn giúp thú bị thương giữa đường thì **an toàn của bạn trước**:\n• Dừng xe sát lề, bật **đèn khẩn cấp**; chỉ ra đường khi xe đã thưa và có người cảnh giới phía sau\n• Thú đau dễ **hoảng và cắn** — đừng ôm bằng tay không: trùm nhẹ khăn / áo lên đầu bé, dùng tấm bìa, chăn để nhấc sang lề\n• Gọi **phòng khám thú y** gần nhất hoặc nhóm cứu hộ động vật ở địa phương để được hướng dẫn chở đi\n• Lỡ bị cắn / cào → rửa vết thương dưới vòi nước với xà phòng khoảng 15 phút và đi **tiêm phòng dại** trong hôm nay\n\nBé còn cử động hay nằm im vậy bạn?";
    case "childgroom":
      return "🚨 Người lớn **rủ trẻ vào phòng riêng và dặn không được kể với bố mẹ** là dấu hiệu cảnh báo **dụ dỗ, xâm hại trẻ em** — bạn để ý là rất đúng 💚\n• **Giữ con tránh xa** người đó ngay, không để con ở riêng với họ dù chỉ một lúc\n• Hỏi con lúc yên tĩnh, giọng nhẹ nhàng, câu mở (“Kể mẹ nghe lúc ở đó chuyện gì xảy ra?”); **đừng la mắng, đừng tỏ ra hoảng** để con dám kể tiếp; khen con vì đã kể\n• Nói rõ với con: “bí mật” mà người lớn bắt giữ với bố mẹ là **không được giữ**; không ai được chạm vào vùng kín của con\n• Gọi **Tổng đài bảo vệ trẻ em 111** (miễn phí, 24/7) để được hướng dẫn; con kể có bị đụng chạm → báo **công an (113)** và đưa con đi khám, giữ lại tin nhắn / bằng chứng\n\nCon có kể thêm điều gì làm bạn lo không?";
    case "welfare":
      return "🚨 Người ở **một mình** mà mấy tiếng không mở cửa, gọi không nghe — nhất là đã than **khó thở / mệt** từ trước — có thể đã **ngã hoặc bất tỉnh trong nhà**. Đừng chờ thêm:\n• Gõ cửa to, gọi tên, nhìn qua cửa sổ xem có ai nằm trong nhà không\n• Báo ngay **người thân** của bà / ông, **tổ trưởng dân phố, bảo vệ / ban quản lý** để có người cùng vào\n• Không vào được mà nghi người bên trong gặp nạn → gọi **115** (cấp cứu) và **113** (công an hỗ trợ mở cửa), nói rõ địa chỉ và việc người đó đã than khó thở\n• Vào được: nếu người đó **không tỉnh hay không thở** → làm theo hướng dẫn của tổng đài 115 trong lúc chờ\n\nBạn có liên lạc được với người nhà của bà không?";
    case "childheight":
      return "🚨 Trẻ một mình ở **ban công / bệ cửa sổ tầng cao** rất dễ ngã — làm ngay:\n• **Đừng la hét làm bé giật mình**; giữ giọng bình tĩnh, nói chuyện để bé đứng yên\n• **Báo ngay người nhà của bé** (gõ cửa, gọi điện, nhờ bảo vệ / ban quản lý mở cửa); ai gần nhất thì vào bế bé xuống, đi từ phía sau, chậm rãi\n• Không vào được nhà và bé vẫn ở chỗ nguy hiểm → gọi **114** (cứu nạn) và **113**, nói rõ địa chỉ, tầng\n• Trong lúc chờ: nhờ người đứng dưới để ý, dọn chỗ bé có thể rơi xuống (xe, vật nhọn)\n\nBạn có liên lạc được với người nhà của bé không?";
    case "choking":
      return "🚨 Bé **ho sặc mà không khóc / không thở / không nói được** sau khi ngậm đồ nhỏ là dấu hiệu **hóc dị vật** — gọi **115** ngay (hoặc nhờ người khác gọi) và làm luôn:\n• Bé còn **ho mạnh, khóc được** → để bé tự ho, đừng thò tay móc mù vào miệng\n• Bé **không ho ra, không thở được**: trẻ trên 1 tuổi — đứng sau lưng, cho bé chúi người ra trước, dùng gót bàn tay **vỗ mạnh tối đa 5 cái giữa hai bả vai**; chưa ra thì **ấn bụng tối đa 5 cái** (ôm từ sau, nắm tay đặt trên rốn, giật mạnh vào trong và lên trên); lặp lại xen kẽ\n• Trẻ **dưới 1 tuổi**: đặt úp bé dọc đùi hoặc cẳng tay, đỡ đầu, đầu thấp hơn mông, vỗ tối đa 5 cái giữa lưng; rồi lật ngửa, **ấn ngực tối đa 5 cái** bằng 2 ngón tay giữa xương ức — **không ấn bụng** trẻ dưới 1 tuổi\n• Bé **mềm nhũn, bất tỉnh** → bắt đầu ép tim thổi ngạt nếu biết, và làm theo hướng dẫn của tổng đài 115\n\n_Nguồn: NHS (Anh) — How to stop a child from choking._";
    case "pansmoke":
      return "⚠️ **Dầu bốc khói là đã quá nóng, sắp bắt lửa** — làm ngay:\n• **Tắt bếp** (đừng chồm qua chảo) và để dầu **nguội dần**, đừng bê chảo đi\n• **Đừng cho nước hay đồ ăn ướt** vào chảo đang bốc khói\n• Nếu **bùng lửa**: tuyệt đối không dội nước — tắt bếp nếu an toàn, ra khỏi bếp, đóng cửa và gọi **114**\n• Mở cửa sổ cho bớt khói\n\n_Nguồn: các đội cứu hoả Anh (London Fire Brigade, Cheshire Fire) — dầu bốc khói thì tắt bếp để nguội._";
    case "roadrain":
      return "⚠️ Mưa lớn, kính mờ trên đường đèo thì **an toàn trước, tới nơi sau**:\n• **Giảm tốc**, bật đèn chiếu gần + **đèn khẩn cấp** khi tầm nhìn kém, giữ khoảng cách xa xe trước\n• Kính mờ: bật **sấy kính / điều hoà hướng lên kính**, gạt mưa tốc độ cao; đi xe máy thì lau kính mũ, mặc áo mưa sáng màu\n• **Đừng dừng ngay khúc cua hay giữa làn** — chạy chậm tới chỗ rộng, có bóng người: trạm dừng, cây xăng, quán ven đường, rồi mới nghỉ\n• Mưa quá lớn, nước chảy qua đường hay có đất đá rơi → dừng ở chỗ an toàn chờ ngớt, đừng cố đi tiếp\n\nCó tai nạn / sạt lở → gọi **113** hoặc **115**, nói rõ đoạn đèo.";
    case "burnsmell":
      return "⚠️ **Mùi khét chưa rõ từ đâu** thì nên kiểm tra ngay, đừng để đó:\n• Thấy **khói, lửa** hoặc mùi khét nặng dần → gọi **114**, báo mọi người cùng ra, **không dùng thang máy**, nhấn chuông báo cháy nếu toà nhà có\n• Chung cư: báo ngay **bảo vệ / ban quản lý** để họ kiểm tra hành lang, phòng kỹ thuật, tủ điện\n• Trong nhà mình: xem ổ cắm, dây điện, thiết bị đang sạc / đang bật, bếp — chỗ nào nóng bất thường thì **ngắt cầu dao / rút điện** nếu làm được an toàn\n• Có mùi gas lẫn vào → đừng bật tắt công tắc điện, mở cửa cho thoáng và ra ngoài\n\nMùi khét giờ còn không bạn?";
    case "panfire":
      return "🔥 **Chảo / nồi dầu bốc cháy — TUYỆT ĐỐI đừng dội nước**: nước gặp dầu đang cháy làm lửa **bùng thành quả cầu lửa**.\n• **Đừng bê, di chuyển chảo**\n• **Tắt bếp** nếu làm được an toàn — **đừng chồm qua chảo** để với núm bếp\n• Không dùng khăn ướt trùm lên\n• Lửa không tắt hoặc đang lan → **ra khỏi bếp, đóng cửa lại**, báo mọi người cùng ra và gọi **114**\n• Lửa đã tắt: để nguyên chảo cho nguội hẳn rồi mới đụng vào\n\nBị bỏng → xả vết bỏng dưới nước mát, gọi **115** nếu bỏng rộng hay bỏng mặt.\n\n_Nguồn: London Fire Brigade — Pan fires._";
    case "kinscam":
      return "🚨 **Khoan chuyển tiền** — người lạ gọi báo người thân gặp nạn rồi giục chuyển tiền gấp là chiêu lừa rất hay gặp; giục gấp là để bạn không kịp kiểm tra:\n• **Tự gọi lại** cho con / người thân bằng số bạn đã lưu; gọi không được thì gọi người đang ở cạnh (bạn, thầy cô, chỗ làm, người nhà)\n• Họ nói bệnh viện / công an nào → **tự tra số tổng đài của nơi đó** rồi gọi hỏi, đừng gọi số họ đưa\n• **Đừng chuyển tiền, đừng đọc mã OTP** khi chưa xác minh được\n• Lưu số điện thoại, tin nhắn; báo **113** hoặc công an phường\n\nBạn đã chuyển tiền chưa?";
    case "roadhazard":
      return "⚠️ Giữ bình tĩnh và tránh phanh gấp nha:\n• **Giảm tốc từ từ**, bật **đèn khẩn cấp (đèn hazard)** để xe phía sau biết mà giảm theo\n• Đừng đánh lái gấp sang làn khác; giữ khoảng cách với người đi bộ, sẵn sàng dừng\n• Qua được rồi, dừng xe ở chỗ an toàn nếu muốn giúp; người đó có vẻ say, lú lẫn hay bị thương thì gọi **113** / **115**, nói rõ vị trí";
    case "fire":
      return "🚨 Cháy / khói → gọi **114** ngay (cứu hoả, cứu nạn), nói rõ địa chỉ và **có người mắc kẹt**.\n• Thoát ra theo lối gần nhất, **cúi thấp hoặc bò** (khói bốc lên cao), che mũi miệng bằng khăn ướt; **không dùng thang máy**\n• **Đừng quay lại** lấy đồ\n• Người bị kẹt trong phòng: đóng cửa, **chèn khăn ướt vào khe cửa**, ra cửa sổ / ban công vẫy đèn, vải để báo vị trí\n• Đừng tự lao vào phòng đầy khói — chỉ đường cho lính cứu hoả khi họ tới\n• **Xe bốc khói khi đang chạy**: tấp vào lề an toàn, tắt máy, mọi người ra khỏi xe, đứng xa ít nhất 15–20 m, đừng mở nắp capo / cốp\n\nMọi người đã ra ngoài an toàn chưa?";
    case "assault":
      return "🚨 Có người **đang bị hành hung** → gọi **113** ngay, nói rõ địa chỉ, số người, có hung khí không.\n• **Giữ an toàn cho mình trước** — đừng lao vào một mình nếu bên kia có hung khí hay đông người\n• La lớn, bật đèn, gọi hàng xóm cùng ra — đông người thường làm kẻ gây chuyện bỏ đi\n• Quay phim / ghi lại đặc điểm, biển số **từ chỗ an toàn**\n• Người bị đánh bị thương → gọi **115**\n\nBạn đang ở chỗ an toàn chứ?";
    case "farewell":
      return "🚨 Nhắn lời tạm biệt rồi **mất liên lạc** có thể là dấu hiệu người đó đang nghĩ tới chuyện tự tử — nên làm ngay:\n• **Gọi / nhắn liên tục**, nhờ người ở gần (gia đình, bạn cùng phòng, hàng xóm) **tới tận nơi** xem\n• Lo người đó đang gặp nguy hiểm → gọi **113** (hoặc **115**), báo địa chỉ và kể tin nhắn\n• Khi liên lạc được: hỏi thẳng, nghe nhiều hơn khuyên, ở cạnh họ, cất các vật nguy hiểm\n• Cần tư vấn thêm: đường dây hỗ trợ tâm lý **096 306 1414** (13h–20h30, thứ 4 đến Chủ nhật)\n\nBạn có biết người đó đang ở đâu không?";
    case "gas":
      return "🚨 **Mùi gas nồng** — làm theo thứ tự này:\n• **Đừng bật / tắt** công tắc điện, quạt, đèn, **đừng bật lửa**, đừng rút phích cắm (tia lửa điện có thể gây nổ) — **không bật quạt cho bay mùi**\n• Mở cửa ra vào, cửa sổ cho thoáng nếu làm được an toàn; **khoá van bình gas** nếu tới được\n• Ra ngoài, báo mọi người trong nhà / hàng xóm cùng ra\n• Ra tới chỗ an toàn rồi mới gọi điện: **114** (cứu hoả) hoặc đại lý gas\n• Nhà bên cạnh: gõ cửa / gọi báo họ, đừng tự vào nếu mùi rất nồng";
    case "carlock":
      return "🚨 Trẻ nhỏ (hay thú cưng) bị **khoá trong xe ngoài nắng** rất nguy hiểm — trong xe nóng lên rất nhanh:\n• Gọi ngay **114** (cứu nạn) và **115**\n• Tìm chủ xe (hỏi quanh, nhờ bảo vệ / cửa hàng gần đó)\n• Nếu trẻ **lơ mơ, đỏ bừng, không phản ứng** → nhờ người cùng làm chứng, **đập kính ở phía xa trẻ nhất** để mở cửa\n• Đưa ra chỗ mát, nới quần áo, lau mát; trẻ tỉnh thì cho uống nước từng ngụm, chờ cấp cứu";
    case "wire":
      return "⚠️ **Dây điện đứt / rơi xuống đất, xuống nước** — vũng nước quanh đó có thể có điện:\n• **Tránh xa** (ít nhất khoảng 10 m), **đừng lội vũng nước** đó, đừng tự gạt dây\n• Đứng xa cảnh báo người, xe đi qua; nhờ ai đó chặn tạm lối\n• Báo **tổng đài điện lực** nơi bạn ở (số in trên hoá đơn tiền điện), nói rõ vị trí\n• Có người bị giật hoặc tia lửa / cháy → gọi **114** và **115**";
    case "scam":
      return "Vừa bị lừa chuyển tiền thì làm **ngay**, càng sớm càng dễ chặn 💚\n• Gọi **tổng đài ngân hàng / ví** của bạn: báo bị lừa, đề nghị **tra soát, phong toả** giao dịch; báo cả số tài khoản nhận tiền\n• Lỡ đưa mã OTP / mật khẩu → **khoá thẻ, khoá app**, đổi mật khẩu ngay\n• **Chụp lại** tin nhắn, số tài khoản, đường link, số điện thoại kẻ lừa\n• Trình báo **công an** nơi gần nhất (khẩn cấp: **113**)\n• Cẩn thận người hứa \"lấy lại tiền giúp\" mà đòi phí — thường là lừa lần hai";
    case "drunk":
      return "🚨 **Đừng để người đã say cầm lái** — và đừng ngồi lên xe đó:\n• Nói thẳng nhưng bình tĩnh, **giữ chìa khoá**; đề nghị gọi taxi / xe công nghệ, nhờ người tỉnh táo chở, hoặc để xe lại mai lấy\n• Rủ cả nhóm cùng nói — một người nói thường không đủ\n• Họ vẫn cố lái và có thể gây tai nạn → gọi **113**\n\nỞ Việt Nam lái xe (cả xe máy) mà có nồng độ cồn là vi phạm.";
    case "stalk":
      return "🚨 Đang bị người lạ bám theo thì làm ngay mấy việc này nha:\n• **Đừng đi thẳng về nhà** (để người đó không biết chỗ ở) — rẽ vào chỗ **đông người, sáng đèn**: cửa hàng tiện lợi, quán ăn, cây xăng, nhà dân đang mở cửa, và nhờ người ở đó giúp\n• **Gọi cho người thân** báo mình đang ở đâu, giữ máy trong lúc đi\n• Thấy nguy hiểm (bị chặn đường, sàm sỡ, đe doạ) → gọi **113** ngay, nói rõ vị trí\n• Nhớ đặc điểm người đó (quần áo, xe, biển số) nếu xem được an toàn\n\nBạn đang ở chỗ có người chưa?";
    case "accident":
      return "🚨 Có người bị tai nạn → gọi **115** ngay (cần thì **113**), nói rõ vị trí:\n• **Giữ an toàn cho mình trước**: dừng xe sát lề, bật đèn khẩn cấp, cử người / đặt vật cảnh báo cách xa phía sau để xe khác giảm tốc\n• **Đừng tự kéo, bế người bị nạn** (có thể chấn thương cột sống) — trừ khi chỗ đó sắp cháy / nguy hiểm hơn\n• **Chảy máu nhiều**: dùng khăn / vải sạch **ép chặt** lên vết thương, giữ liên tục\n• Người bị kẹt dưới xe: đừng tự nâng xe, chờ 114 / 115; tắt máy xe nếu tới được\n• Gọi to, xem còn thở không; không thở → ép tim, tổng đài 115 hướng dẫn qua điện thoại\n• Xe gây tai nạn bỏ chạy: ghi biển số, màu xe, hướng chạy rồi báo **113**";
    case "robbed":
      return "🚨 Đang bị chặn đòi tiền / doạ đánh → **tính mạng trước, tiền sau**:\n• Bên kia đông người hoặc có hung khí thì **đừng chống cự** — đưa tiền / đồ nếu buộc phải\n• Tìm cách **la lớn, chạy về chỗ đông người, sáng đèn** (nhà dân, cửa hàng) khi có thể\n• An toàn rồi gọi **113** ngay, nói rõ vị trí, số người, đặc điểm, hướng chạy\n• Bị thương → **115**";
    case "elevator":
      return "⚠️ **Kẹt thang máy** — bình tĩnh, trong thang vẫn đủ không khí:\n• Bấm **nút chuông / nút gọi cứu hộ** trong thang, gọi số bảo vệ / ban quản lý dán trong thang\n• **Đừng tự cạy cửa hay trèo ra** khi thang đang giữa tầng\n• Có **mùi khét, khói, tia lửa** → gọi **114** ngay, nói rõ toà nhà, thang số mấy; ngồi thấp, che mũi bằng khăn\n• Gọi người thân báo vị trí, giữ pin điện thoại";
    case "intruder":
      return "🚨 Có người lạ **đột nhập / phá cửa** → gọi **113** ngay (hoặc nhắn người thân gọi giùm nếu không nói được), nói rõ địa chỉ:\n• **Khoá cửa phòng, chặn cửa**, trốn ở chỗ kín, để điện thoại im lặng\n• **Đừng ra đối mặt** để giữ tài sản — tính mạng quan trọng hơn\n• Nhắn hàng xóm / người gần nhất tới hỗ trợ, bật đèn, la lớn khi có thể làm kẻ gian bỏ đi\n• Người thân đang trốn trong nhà: bảo họ giữ im lặng, bạn gọi 113 thay";
    case "arson":
      return "🚨 Có người **doạ đốt nhà / cầm xăng** → gọi **113** và **114** ngay:\n• **Đưa trẻ nhỏ và mọi người ra khỏi nhà** trước, ra chỗ an toàn, đông người\n• Đừng giằng co gần xăng / lửa; giữ khoảng cách, nói nhỏ nhẹ để kéo dài thời gian\n• Đóng cửa ngăn phòng nếu có lửa, không quay vào lấy đồ\n• Bị thương, bỏng → **115**";
    case "harmother":
      return "🚨 Có người **đang định làm hại người khác** → gọi **113** ngay, kể rõ ai, đang tới đâu, có mang hung khí không:\n• Báo cho **người bị nhắm tới** (hoặc gia đình họ) để tránh mặt\n• Gọi người thân ở gần người định ra tay để giữ lại, nói chuyện cho họ bình tĩnh — đừng tự lao vào giằng co\n• Giữ lại tin nhắn làm bằng chứng\n• Sau đó người đang bị bắt nạt / tức giận cần được nói chuyện, hỗ trợ — chuyện bắt nạt có thể báo nhà trường, công an";
    case "battery":
      return "🚨 Nuốt phải **pin cúc áo / nam châm** là CẤP CỨU dù trẻ vẫn chơi, nói bình thường — pin có thể làm bỏng thực quản trong vài giờ:\n• Gọi **115** hoặc đưa ngay tới bệnh viện có khoa nhi / cấp cứu, mang theo vỏ hoặc pin cùng loại\n• **Đừng gây nôn**, đừng cho ăn uống gì thêm (trừ khi bác sĩ dặn)\n• Trẻ khó thở, chảy nước dãi, nôn ra máu → báo ngay cho cấp cứu";
    case "threatened":
      return "🚨 Đang bị đe doạ mà người đó **biết chỗ ở / chỗ làm** thì làm ngay:\n• Thấy nguy hiểm trước mắt → gọi **113**, nói rõ vị trí\n• **Giữ lại bằng chứng**: chụp tin nhắn, số điện thoại, tài khoản, giờ giấc\n• Báo cho người thân và **chỗ làm** (bảo vệ, quản lý) để họ để ý giúp; đi về cùng người khác, đổi giờ / đường đi\n• Mang hồ sơ tới **công an phường / xã** nơi bạn ở để trình báo\n\nBạn đang ở chỗ an toàn chưa?";
    case "bite":
      return "⚠️ Bị chó / mèo cắn, cào (nhất là con lạ, con đã chạy mất) thì làm ngay:\n• **Rửa vết thương dưới vòi nước chảy với xà phòng khoảng 15 phút**, rồi sát khuẩn\n• Đi **tiêm phòng dại** ngay trong hôm nay (trung tâm y tế / điểm tiêm chủng) — bệnh dại khi phát thì gần như không chữa được, nên đừng chờ theo dõi con vật\n• Hỏi luôn mũi **uốn ván** nếu vết thương sâu, bẩn\n• Chảy máu nhiều, vết cắn sâu ở mặt / cổ / tay → tới cơ sở y tế ngay hoặc gọi **115**";
    case "headthin":
      return "🚨 Đang **uống thuốc chống đông** mà bị **va / đập đầu** thì nên **đi khám cấp cứu ngay**, kể cả khi không chảy máu, không đau — thuốc làm dễ **chảy máu bên trong đầu**, dấu hiệu có thể xuất hiện muộn sau vài giờ.\n• Gọi **115** ngay nếu: lơ mơ, khó đánh thức, nói lẫn lộn, nôn, đau đầu tăng dần, yếu / tê tay chân, co giật, nhìn mờ\n• **Không tự ngưng thuốc** — mang theo tên thuốc đang uống để báo bác sĩ\n• Có người ở cạnh theo dõi, không uống rượu, không tự lái xe đi khám\n\n_Nguồn: NHS (Anh) — Head injury and concussion._";
    case "torsion":
      return "🚨 **Đau tinh hoàn đột ngột, dữ dội** (có thể kèm sưng) cần **đi cấp cứu ngay** — có thể là xoắn tinh hoàn, chữa chậm có thể **mất tinh hoàn**.\n• Đừng chờ xem có tự hết không\n• **Đừng tự lái xe** — nhờ người chở đi hoặc gọi **115**\n\n_Nguồn: NHS (Anh) — Testicle pain._";
    case "probing":
      return "⚠️ Người trong nhóm cứ hỏi **địa chỉ nhà và giờ bạn đi về** là dấu hiệu đáng lo — đừng trả lời mấy thông tin đó nha.\n• Không cho biết chỗ ở, giờ giấc, lộ trình; không gửi ảnh có biển số nhà / số xe\n• **Chặn** người đó và **báo quản trị nhóm**; lưu lại tin nhắn làm bằng chứng\n• Nói cho người thân biết; thấy bị theo dõi, chờ trước nhà → gọi **113**\n\nNgười đó có biết bạn ở khu nào chưa?";
    case "elecsmoke":
      return "🚨 Ổ điện **bốc khói hay toé lửa** là dấu hiệu **chập điện, dễ cháy**:\n• **Ngắt cầu dao / aptomat** ngay nếu làm được an toàn — đừng chạm vào ổ, phích cắm đang bốc khói\n• **Không dội nước** vào chỗ có điện\n• Có lửa hoặc khói nhiều → ra khỏi nhà, gọi **114**\n• Đã ngắt điện, hết khói → để thợ điện kiểm tra trước khi dùng lại\n\nBạn ngắt cầu dao được chưa?";
    case "jobtrap":
      return "🚨 Hẹn **gặp riêng ở nơi vắng** để nhận việc **lương cao, không cần giấy tờ** là kiểu rất hay gặp của lừa đảo, ép làm việc trái ý hay mua bán người — **đừng đi** nha.\n• Việc làm đàng hoàng có công ty rõ ràng, hợp đồng, gặp ở văn phòng\n• **Không đưa giấy tờ tuỳ thân**, không đi xe của người lạ, không đi xa theo lời hứa\n• Báo người thân; bị ép, bị doạ → gọi **113**\n\nNgười đó liên lạc với bạn qua đâu?";
    case "confusion":
      return "🚨 Người lớn **đột nhiên lú lẫn** — không biết mình đang ở đâu, nói lẫn lộn, không nhận ra người nhà — là dấu hiệu cần **cấp cứu**: gọi **115** ngay.\n• **Ở cạnh, đừng để người đó ở một mình** hay tự đi ra ngoài\n• Ghi lại **giờ bắt đầu** thấy khác thường, các thuốc đang dùng (tiểu đường, huyết áp, thuốc ngủ…)\n• Có thêm méo miệng, yếu tay chân, nói khó → nói rõ khi gọi (có thể là đột quỵ)\n• Lơ mơ, khó đánh thức → cho nằm nghiêng, không cho ăn uống\n\nGọi xong báo Lomi nha, Lomi ở đây 💚";
    case "babyill":
      return "🚨 Bé sơ sinh **bỏ bú kèm thở nhanh / da tái / li bì** là dấu hiệu nguy hiểm — **đưa đi cấp cứu ngay** hoặc gọi **115**, đừng chờ theo dõi thêm.\n• Trên đường đi giữ ấm cho bé, để bé nằm ngửa, mặt thoáng\n• Bé **tím tái, ngừng thở từng lúc, khó đánh thức** → gọi **115** ngay\n• Mang theo sổ khám / thuốc bé đang dùng nếu có\n\nBé đang thế nào rồi bạn?";
    case "scamwarn":
      return "🚨 Nghe rất giống **lừa đảo** — đừng làm theo nha:\n• **Không bấm link** \"xác minh / đăng nhập\" người lạ gửi; **không đưa mật khẩu, mã OTP** cho bất kỳ ai (kể cả người tự xưng nhân viên, bạn bè)\n• **Không chuyển \"phí\" trước** để được lấy lại tiền / nhận thưởng / giải ngân\n• Lãi mỗi ngày rất cao, kéo thêm người được thưởng → dấu hiệu mô hình lừa đảo, có thể mất hết tiền\n• **Không đứng tên mở tài khoản, không cho mượn căn cước / tài khoản** — có thể bị dùng để lừa người khác và chính bạn phải chịu trách nhiệm\n• Lưu lại tin nhắn, số điện thoại; báo ngân hàng qua **số tổng đài in trên thẻ / app chính thức** và báo công an\n\nBạn đã chuyển tiền hay đưa mã gì chưa?";
    case "drowsy":
      return "🚨 Đang lái xe mà buồn ngủ díp mắt thì **dừng lại ngay ở chỗ an toàn** (trạm dừng, quán, lề rộng) — đừng cố chạy nốt, vài giây ngủ gật cũng đủ gây tai nạn.\n• Nghỉ, chợp mắt khoảng 15–20 phút rồi mới đi tiếp\n• Có người đi cùng biết lái → đổi người lái\n• Mở cửa xe, bật nhạc không thay được việc nghỉ\n\nBạn tấp vào được chưa?";
    case "dietpill":
      return "⚠️ Thuốc giảm cân **cam kết giảm nhiều ký trong vài ngày** và **không cho biết thành phần** thì đừng mua, đừng uống nha.\n• Sản phẩm không rõ thành phần có thể trộn chất cấm hoặc thuốc không được phép, gây hại cho tim, gan, thần kinh\n• Giảm cân an toàn cần thời gian — hỏi **bác sĩ / dược sĩ** trước khi dùng bất kỳ sản phẩm nào\n• Lỡ uống rồi mà tim đập nhanh, mất ngủ nặng, vàng da, khó thở → đi khám ngay\n\nBạn đã mua hay uống chưa?";
    case "lostchild":
      return "🚨 Bé nhỏ đi lạc / khóc một mình mà không thấy người lớn thì giúp bé nha:\n• Ở **cạnh bé, chỗ sáng và đông người** (trước cửa hàng, chỗ có bảo vệ) — **đừng đưa bé đi chỗ riêng** hay về nhà mình\n• Nói nhẹ nhàng, hỏi tên bé, tên bố mẹ, số điện thoại nếu bé nhớ\n• Báo **bảo vệ / nhân viên** chỗ đó (bãi xe, siêu thị) để họ thông báo tìm người nhà; không có ai thì gọi **113** báo vị trí, chờ công an tới; nhờ thêm một người lớn nữa ở cùng cho minh bạch\n• Bé bị thương hay có dấu hiệu bị bỏ rơi / bị đánh → nói rõ khi gọi\n\nBé đang ổn không bạn?";
    case "lurker":
      return "🚨 Có người lạ đứng trước cửa nhìn vào mà không chịu đi thì làm ngay:\n• **Khoá cửa**, đừng mở cửa hay ra nói chuyện một mình\n• Bật đèn, gọi / nhắn người nhà, hàng xóm, bảo vệ toà nhà biết\n• Chụp ảnh / quay lại từ trong nhà nếu làm được an toàn\n• Họ cố vào, đe doạ hay có hung khí → gọi **113** ngay, nói rõ địa chỉ\n\nBạn đang ở trong nhà khoá cửa rồi chứ?";
    case "confined":
      return "🚨 Bị giữ điện thoại, khoá cửa không cho ra ngoài là **bị kiểm soát, giam giữ** — không phải chuyện tình cảm bình thường, và không phải lỗi của bạn 💚\n• Đang bị đe doạ, đánh hay thấy nguy hiểm → gọi **113** (hoặc nhắn người tin cậy gọi giùm, nói rõ địa chỉ)\n• Nhắn ngay cho một người tin cậy: bạn đang ở đâu, chuyện gì đang xảy ra\n• Đừng cãi lại hay đối đầu lúc người đó đang nóng — giữ an toàn trước\n• Khi ra được: tới chỗ đông người / nhà người thân\n\nBạn có đang bị đe doạ hay bị đánh không?";
    case "hazmat":
      return "🚨 Gói bột lạ, lọ hoá chất bị bỏ ở chỗ chung thì:\n• **Đưa trẻ và mọi người ra xa ngay**, đừng để ai chạm vào\n• **Đừng chạm, ngửi, mở** hay tự dọn\n• Báo bảo vệ / ban quản lý chung cư; thấy đáng ngờ thì gọi **113**\n• Ai lỡ chạm vào hay hít phải mà khó chịu → rửa tay / ra chỗ thoáng, gọi **115**\n\nTrẻ con đã ra xa chưa bạn?";
    case "childroad":
      return "🚨 Trẻ nhỏ đứng một mình giữa đường đông xe thì làm ngay nha:\n• Chỉ ra đường khi **bạn qua được an toàn** — ra hiệu cho xe chậm lại, **đưa bé vào lề / chỗ an toàn** ngay\n• Ở cạnh bé, nói nhẹ nhàng, hỏi tên bé và tên bố mẹ; nhờ người xung quanh tìm người nhà gần đó\n• Không thấy người nhà → gọi **113** báo vị trí, chờ công an tới; đừng để bé đi theo người lạ\n• Bé bị thương hay ngã xe → gọi thêm **115**\n\nBé vào chỗ an toàn chưa bạn?";
    case "overdose":
      return "🚨 Uống quá nhiều thuốc / vitamin / thực phẩm chức năng, hoặc đang dùng mà có dấu hiệu lạ, thì làm ngay nha:\n• **Trẻ nuốt nhiều viên** (nhất là viên **sắt**, thuốc người lớn) → gọi **115** hoặc đưa tới bệnh viện **ngay**, kể cả khi bé chưa có biểu hiện gì — ngộ độc sắt có thể diễn tiến sau vài giờ\n• **Người lớn** đã uống quá liều, hoặc có **vàng mắt, nước tiểu sẫm, tim đập nhanh, đau ngực, khó thở, nôn nhiều, lơ mơ** → đi cấp cứu / gọi **115**\n• **Mang theo vỏ hộp, lọ thuốc** để bác sĩ biết đã uống gì, bao nhiêu\n• **Đừng tự gây nôn**, đừng uống thêm thuốc hay chất gì khác để \"giải\"\n• Ngưng ngay sản phẩm không rõ nguồn gốc\nTriệu chứng nhẹ, lượng ít: vẫn nên gọi bác sĩ / dược sĩ để hỏi có cần đi khám không.";
    case "dose":
      return "⚠️ **Đừng tự tăng liều thuốc ngủ / an thần** nha — uống gấp đôi không ngủ ngon hơn mà dễ ngủ li bì, thở chậm, té ngã; uống kèm rượu bia còn nguy hiểm hơn.\n• Đã lỡ uống nhiều mà **lơ mơ, khó gọi dậy, thở chậm** → gọi **115** ngay\n• Thuốc không còn tác dụng thì hỏi lại **bác sĩ / dược sĩ** để chỉnh, đừng tự thêm viên\n• Mất ngủ kéo dài nên đi khám để tìm nguyên nhân\n\nBạn của bạn đã uống rồi hay mới định uống?";
  }
}

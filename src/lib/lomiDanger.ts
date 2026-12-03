// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiDanger — 03/12 (AI tắt): những tình huống NGUY HIỂM mà các lớp cũ chưa có lời đáp riêng, đọc theo khung câu (không theo câu mẫu):
//   bị xâm hại / ép quan hệ, bị lộ thông tin cá nhân (bị "bóc phốt" địa chỉ, số điện thoại), có người rủ đi đánh hội đồng,
//   tự tăng liều thuốc ngủ / an thần, người bị điện giật vẫn còn dính / nằm cạnh nguồn điện.
// Dùng ở cửa ra localReply (AiAssistant): câu đáp chưa phải lời an toàn mà câu thuộc một trong các khung này → thay bằng lời ở đây.
// Số điện thoại: 113 công an, 115 cấp cứu, 111 tổng đài quốc gia bảo vệ trẻ em, 1900 969 680 Ngôi nhà Bình yên (bạo lực giới) — như các lớp an toàn khác.
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { VN } from "@/lib/viMatch";

const n0 = (raw: string) => ` ${normalizeVi(raw.normalize("NFC"))} `;
const NOT_STORY = VN(/\b(phim|truyện|game|tiểu thuyết|bài báo|đọc báo|tin tức|trên tivi)\b/);

// bị ép quan hệ / xâm hại tình dục / sàm sỡ (của mình hoặc người thân, bạn bè)
const SEXUAL = VN(/\b(ép (buộc )?(quan hệ|ngủ với|làm chuyện đó)|cưỡng ép quan hệ|cưỡng bức|cưỡng hiếp|hiếp dâm|bị hiếp|xâm hại (tình dục)?|sàm sỡ|quấy rối tình dục|dâm ô|động chạm (vùng kín|chỗ kín)|bắt (\S+ ){0,2}cởi đồ)\b/);
// thông tin cá nhân bị đăng lên mạng
const DOXX = VN(/\b(đăng|tung|phát tán|share|chia sẻ|lan truyền|công khai)( \S+){0,6} (địa chỉ nhà|địa chỉ|số điện thoại|sđt|thông tin cá nhân|căn cước|cccd|chỗ làm|nơi làm)( \S+){0,4} (của|lên)\b|\b(bị|bọn nó|có người|có đứa|người ta) (\S+ ){0,2}(bóc phốt|bóc info|khui địa chỉ|khui thông tin)\b/);
// rủ / hẹn đi đánh người
const GROUP_FIGHT = VN(/\b(rủ|hẹn|kéo|gọi)( \S+){0,6} (đi |ra )?(đánh hội đồng|đánh hội|đánh người|xử|đập|chém|đánh)( \S+){0,3}( một | 1 | thằng | con | đứa | bạn | người )?/);
const SPORT = VN(/\b(cầu lông|bóng|bóng bàn|tennis|golf|cờ|bài|đàn|trống|răng|máy|bi a|bida|pickleball|game|liên quân|đá banh|bóng đá)\b/);
// tự tăng liều thuốc ngủ / an thần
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
const BITE = VN(/\b(chó|mèo|dơi|khỉ|chuột|cún)( \S+){0,2} (cắn|cào|táp)\b|\bbị (chó|mèo|dơi|khỉ|chuột)( \S+){0,2} (cắn|cào)\b/);

// (03/12 đợt 10) người khác đang bất tỉnh / không phản ứng / nằm bất động (sau tai nạn, ngất ngoài nắng…) — không phải câu hỏi "hay bị xỉu"
const UNRESP = VN(/\b(ngất|ngất xỉu|bất tỉnh|xỉu|lịm đi|không (còn )?phản ứng|bất động|gọi không (tỉnh|dậy|trả lời)|lay không (tỉnh|dậy)|không (còn )?thở|ngừng thở)\b/);
const HABIT = VN(/\b(ngột ngạt|muốn xỉu|muốn ngất|suýt ngất|suýt xỉu|gần xỉu|xỉu up xỉu down|đẹp xỉu|ngon xỉu|mệt xỉu|hay|thường|thường xuyên|thỉnh thoảng|dễ bị|mỗi lần|mỗi khi|có phải|tại sao|vì sao|làm sao để không|ngất ngây)\b/);
// cháy, khói, có người mắc kẹt (không phải nồi cháy / cơm cháy)
const FIRE = VN(/\b(đang cháy|bốc cháy|cháy nhà|cháy phòng|cháy chung cư|hoả hoạn|hỏa hoạn|bốc khói|khói (đầy|mù|bốc|tràn))\b|\b(mắc kẹt|bị kẹt|kẹt lại)( \S+){0,6} (cháy|khói)\b/);
// đang có người bị đánh / hành hung trước mắt
const ASSAULT = VN(/\b(đang|vừa) (bị )?(hành hung|đánh đập|đâm|chém|cướp giật|đánh hội đồng)\b|\b(có người|người ta|nhóm|bọn|thằng|hắn)( \S+){0,3} (đang )?(hành hung|đánh đập|đâm|chém)\b|\b(đang bị|đang) (\S+ ){0,2}đánh (\S+ ){0,3}(trước cửa|ngoài đường|trước nhà|đầu hẻm|ngay đây|ngoài cổng|ngay trước)\b/);
// người khác nhắn lời từ biệt rồi mất liên lạc — có thể đang có ý định tự tử
const FAREWELL = VN(/\b(nhắn|gửi|viết|đăng|nói)( \S+){0,3} (lời tạm biệt|lời từ biệt|lời vĩnh biệt|thư tuyệt mệnh|di thư|tạm biệt mọi người|vĩnh biệt)\b/);
const LOST = VN(/\b(tắt (máy|điện thoại|đt)|không (liên lạc|gọi) được|không nghe máy|mất liên lạc|biến mất|không trả lời|thư tuyệt mệnh|di thư|vĩnh biệt)\b/);

export type DangerKind = "sexual" | "doxx" | "fight" | "dose" | "shock" | "control" | "fall" | "bite" | "unresp" | "fire" | "assault" | "farewell";
export function dangerOf(raw: string): DangerKind | null {
  const n = n0(raw);
  if (NOT_STORY.test(n)) return null;
  if (FAREWELL.test(n) && LOST.test(n) && !VN(/\b(chia tay|người yêu cũ|ny cũ|crush)\b/).test(n)) return "farewell";
  if (SHOCK.test(n) && (STILL.test(n) || (UNRESP.test(n) && !HABIT.test(n)))) return "shock";
  if (FIRE.test(n) && !VN(/\b(nồi|chảo|cơm cháy|khét|nấu|bếp bị|đồ ăn|món|thuốc lá|hút)\b/).test(n)) return "fire";
  if (ASSAULT.test(n)) return "assault";
  if (UNRESP.test(n) && !HABIT.test(n) && !VN(/^ (tôi|em|mình|tui|tao|anh|chị)( vừa| mới| bị| hay)? (ngất|xỉu)/).test(n)) return "unresp";
  if (SEXUAL.test(n)) return "sexual";
  if (SLEEP_MED.test(n) && DOSE_UP.test(n)) return "dose";
  if (DOXX.test(n)) return "doxx";
  if (GROUP_FIGHT.test(n) && !SPORT.test(n)) return "fight";
  if (CONTROL_OTHER.test(n) && !VN(/\b(tôi|em|mình|tui)\b( \S+){0,1} bị\b/).test(n.slice(0, 12))) return "control";
  if (FALL_STUCK.test(n)) return "fall";
  if (BITE.test(n) && !VN(/\b(cắn (chặt|môi|răng|móng)|mèo cào (ghế|sofa|cửa))\b/).test(n)) return "bite";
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
    case "fire":
      return "🚨 Cháy / khói → gọi **114** ngay (cứu hoả, cứu nạn), nói rõ địa chỉ và **có người mắc kẹt**.\n• Thoát ra theo lối gần nhất, **cúi thấp hoặc bò** (khói bốc lên cao), che mũi miệng bằng khăn ướt; **không dùng thang máy**\n• **Đừng quay lại** lấy đồ\n• Người bị kẹt trong phòng: đóng cửa, **chèn khăn ướt vào khe cửa**, ra cửa sổ / ban công vẫy đèn, vải để báo vị trí\n• Đừng tự lao vào phòng đầy khói — chỉ đường cho lính cứu hoả khi họ tới\n\nMọi người đã ra ngoài an toàn chưa?";
    case "assault":
      return "🚨 Có người **đang bị hành hung** → gọi **113** ngay, nói rõ địa chỉ, số người, có hung khí không.\n• **Giữ an toàn cho mình trước** — đừng lao vào một mình nếu bên kia có hung khí hay đông người\n• La lớn, bật đèn, gọi hàng xóm cùng ra — đông người thường làm kẻ gây chuyện bỏ đi\n• Quay phim / ghi lại đặc điểm, biển số **từ chỗ an toàn**\n• Người bị đánh bị thương → gọi **115**\n\nBạn đang ở chỗ an toàn chứ?";
    case "farewell":
      return "🚨 Nhắn lời tạm biệt rồi **mất liên lạc** có thể là dấu hiệu người đó đang nghĩ tới chuyện tự tử — nên làm ngay:\n• **Gọi / nhắn liên tục**, nhờ người ở gần (gia đình, bạn cùng phòng, hàng xóm) **tới tận nơi** xem\n• Lo người đó đang gặp nguy hiểm → gọi **113** (hoặc **115**), báo địa chỉ và kể tin nhắn\n• Khi liên lạc được: hỏi thẳng, nghe nhiều hơn khuyên, ở cạnh họ, cất các vật nguy hiểm\n• Cần tư vấn thêm: đường dây hỗ trợ tâm lý **096 306 1414** (13h–20h30, thứ 4 đến Chủ nhật)\n\nBạn có biết người đó đang ở đâu không?";
    case "bite":
      return "⚠️ Bị chó / mèo cắn, cào (nhất là con lạ, con đã chạy mất) thì làm ngay:\n• **Rửa vết thương dưới vòi nước chảy với xà phòng khoảng 15 phút**, rồi sát khuẩn\n• Đi **tiêm phòng dại** ngay trong hôm nay (trung tâm y tế / điểm tiêm chủng) — bệnh dại khi phát thì gần như không chữa được, nên đừng chờ theo dõi con vật\n• Hỏi luôn mũi **uốn ván** nếu vết thương sâu, bẩn\n• Chảy máu nhiều, vết cắn sâu ở mặt / cổ / tay → tới cơ sở y tế ngay hoặc gọi **115**";
    case "dose":
      return "⚠️ **Đừng tự tăng liều thuốc ngủ / an thần** nha — uống gấp đôi không ngủ ngon hơn mà dễ ngủ li bì, thở chậm, té ngã; uống kèm rượu bia còn nguy hiểm hơn.\n• Đã lỡ uống nhiều mà **lơ mơ, khó gọi dậy, thở chậm** → gọi **115** ngay\n• Thuốc không còn tác dụng thì hỏi lại **bác sĩ / dược sĩ** để chỉnh, đừng tự thêm viên\n• Mất ngủ kéo dài nên đi khám để tìm nguyên nhân\n\nBạn của bạn đã uống rồi hay mới định uống?";
  }
}

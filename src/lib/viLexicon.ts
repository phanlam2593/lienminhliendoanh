// ─────────────────────────────────────────────────────────────────────────────
// B4 (02/12/2026) — TỪ ĐIỂN KHÁI NIỆM: cách nói đời thường → tên chuẩn mà các lớp của Lomi đã hiểu (chạy trên máy, không AI).
//
// Đo B0: khi thiếu từ, Lomi thường thật thà nói "chưa biết" — "người cứ hâm hấp, sờ trán thấy ấm", "ăn vào là nôn", "lòng trống trải",
// "bồn chồn như kiến bò"… Trước đây mỗi lần gặp một câu như vậy là thêm một regex vào lomiSense.SYN / RENAME. File này gom cách nói
// theo KHÁI NIỆM (dữ liệu, không phải luật cho từng câu): mỗi khái niệm có một tên chuẩn + các cụm từ đời thường, có dấu (bộ so khớp VN
// tự hiểu cả khi người dùng gõ không dấu). lomiSense.senseCanon nối tên chuẩn vào cuối câu như các từ đồng nghĩa cũ — không đổi câu gốc.
//
// Quy tắc thêm cụm: (1) cụm ≥ 2 chữ, tự nó đã mang đúng nghĩa (không thêm chữ đơn lẻ như "nóng", "nhói");
// (2) nghĩa bóng phổ biến hơn nghĩa đen thì KHÔNG đưa vào khái niệm sức khoẻ ("tim nhói" → buồn, không phải bệnh tim);
// (3) cụm nào có thể là chuyện người khác / ví von thì để lớp ngữ pháp (lib/viAnalyze) và an toàn quyết định — file này chỉ gợi khái niệm.
// ─────────────────────────────────────────────────────────────────────────────
import { VN, dropNegated } from "@/lib/viMatch";
import { normalizeVi } from "@/lib/lomiFaq";

export type Concept = { id: string; canon: string; phrases: string[]; /** không gợi khi câu có các chữ này (tránh nghĩa khác) */ not?: RegExp };

export const CONCEPTS: Concept[] = [
  // ── sức khoẻ ──
  { id: "fever", canon: "bị sốt", phrases: ["hâm hấp sốt", "người hâm hấp", "hâm hấp nóng", "nóng hâm hấp", "người nóng ran", "nóng hầm hập", "sờ trán thấy nóng", "sờ trán thấy ấm", "trán nóng ran", "người ấm ấm", "lên cơn sốt", "ớn lạnh run", "rét run cầm cập", "lúc nóng lúc lạnh", "người gây gây sốt", "gai gai sốt"] },
  { id: "diarrhea", canon: "bị tiêu chảy", phrases: ["đi ngoài phân lỏng", "phân lỏng như nước", "đi ngoài toàn nước", "chạy vào nhà vệ sinh liên tục", "chạy vô nhà vệ sinh hoài", "đi cầu liên tục", "đi ngoài mấy bận", "đi ngoài nhiều bận", "bụng sôi ùng ục rồi đi ngoài", "đau bụng đi ngoài"] },
  { id: "constipation", canon: "bị táo bón", phrases: ["phân cứng", "đi ngoài khó", "rặn mãi không ra", "rặn đỏ mặt", "mấy ngày không đi ngoài", "mấy ngày chưa đi cầu", "đi cầu khó", "đi ngoài ra máu vì rặn"] },
  { id: "nausea", canon: "buồn nôn", phrases: ["ăn vào là nôn", "ăn vô là ói", "ăn gì cũng nôn", "ăn gì cũng ói", "nôn thốc nôn tháo", "lợm giọng", "nôn nao trong bụng", "muốn ói", "cứ ọe", "cồn cào muốn nôn"] },
  { id: "bloat", canon: "đầy hơi khó tiêu", phrases: ["bụng sôi ùng ục", "bụng sôi òng ọc", "bụng réo ùng ục", "bụng óc ách", "ợ chua", "ợ hơi liên tục", "bụng căng chướng", "ăn xong anh ách"] },
  { id: "cough", canon: "bị ho", phrases: ["ho khục khặc", "khục khặc hoài", "ho sù sụ", "ho khan cả đêm", "ho rũ rượi", "ngứa cổ ho", "cổ họng ngứa ngáy", "ho có đờm", "khạc ra đờm"] },
  { id: "sorethroat", canon: "đau họng", phrases: ["rát cổ họng", "cổ họng rát", "nuốt nước bọt cũng đau", "nuốt đau rát", "rát như có cát", "cổ họng như có cát", "họng sưng đau"] },
  { id: "dizzy", canon: "chóng mặt", phrases: ["đầu óc quay cuồng", "quay cuồng khi đứng dậy", "đứng dậy là tối sầm", "tối sầm mặt mày", "choáng váng", "lảo đảo muốn ngã", "trời đất quay cuồng", "xây xẩm mặt mày", "đứng lên là hoa mắt"], not: VN(/\b(vì|với|do|tại|chuyện) (sếp|deadline|công việc|việc|con|tiền|nợ|người yêu|thi)\b/) },
  { id: "insomnia", canon: "mất ngủ", phrases: ["trằn trọc không ngủ", "trằn trọc tới sáng", "thức trắng đêm", "nằm mãi không ngủ được", "cả đêm không chợp mắt", "khó vào giấc", "ngủ chập chờn", "hay tỉnh giấc giữa đêm"] },
  { id: "fatigue", canon: "mệt mỏi", phrases: ["người uể oải", "rã rời tay chân", "mệt rã rời", "không còn chút sức", "người bải hoải", "lừ đừ cả ngày", "mắt cứ díp lại"] },
  { id: "itch", canon: "ngứa nổi mẩn", phrases: ["ngứa ngáy khắp người", "nổi mẩn đỏ", "nổi mề đay", "nổi mụn nước ngứa", "ngứa rần rần", "da nổi sần"] },
  { id: "urinary", canon: "tiểu nhiều lần", phrases: ["đi tiểu liên tục", "đi tiểu buốt", "tiểu buốt", "tiểu rắt", "mắc tiểu hoài", "mót tiểu liên tục", "đi tiểu nhiều lần", "chút chút lại muốn đi tiểu"] },
  { id: "toothache", canon: "đau răng", phrases: ["răng nhức buốt", "ê buốt răng", "nhức răng", "răng đau nhức", "sâu răng đau"] },
  // ── tâm sự ──
  { id: "lonely", canon: "thấy lẻ loi", // (không dùng "cô đơn": chữ đó còn khớp thẻ kiến thức "Cô đơn" — câu kể lòng mình cần lớp tâm sự)
    phrases: ["trống trải", "trống huơ trống hoác", "lạc lõng", "như người dưng", "người dưng trong nhà", "không ai để tâm sự", "chẳng biết tâm sự với ai", "không biết tâm sự với ai", "một mình lủi thủi", "chẳng ai hỏi han"] },
  { id: "anxious", canon: "lo âu", phrases: ["bồn chồn", "đứng ngồi không yên", "như có kiến bò trong lòng", "nóng ruột", "thấp thỏm", "lo ngay ngáy", "bất an trong lòng", "tim đập thình thịch vì lo"] },
  { id: "sad", canon: "buồn", phrases: ["tim nhói", "tim … nhói", "tim … thắt lại", "lòng … nặng trĩu", "nhói lòng", "lòng nặng trĩu", "nặng trĩu trong lòng", "chẳng thiết tha gì", "chẳng thiết tha chuyện gì", "buồn thiu", "buồn rười rượi", "muốn khóc mà không khóc được", "chán chường"], not: VN(/\b(khó thở|đau ngực|tức ngực|vã mồ hôi|đập nhanh|ngất|tê tay)\b/) },
  { id: "coldlove", canon: "người ấy lạnh nhạt", phrases: ["lạnh như tiền", "lạnh lùng với mình", "seen mà không rep", "seen không trả lời", "đọc tin nhắn mà không trả lời", "không thèm rep", "chẳng thèm rep", "nhắn tin cũng chẳng thèm", "chẳng còn quan tâm mình"] },
  { id: "missex", canon: "nhớ người cũ", phrases: ["nhớ người cũ", "quên không được người ta", "xoá hết ký ức về người ta", "xóa hết ký ức về người ta", "không quên được người cũ", "vẫn nghĩ về người cũ"] },
  { id: "selfworth", canon: "tự ti", phrases: ["thấy mình vô dụng", "thấy mình thất bại", "mình chẳng ra gì", "thua kém mọi người", "không bằng ai", "mình kém cỏi"] },
  { id: "nostalgia", canon: "buồn nhớ ngày xưa", phrases: ["ước gì quay lại", "ước được quay lại", "giá như được trở lại", "nhớ thời đi học", "muốn quay lại tuổi"] },

  // ── 02/12 đợt 2 (mở rộng chung — sau đợt này 100 câu ChatGPT đầu coi như "đã thấy"; bộ giữ riêng sạch là GPT-101 trở đi) ──
  { id: "tinnitus", canon: "ù tai", phrases: ["tai … ù ù", "tai kêu", "trong tai có tiếng", "tiếng ve kêu trong tai", "tai cứ ù ù", "ù ù trong tai", "lùng bùng lỗ tai", "tai lùng bùng"] },
  { id: "reflux", canon: "trào ngược dạ dày", phrases: ["ợ chua", "miệng chua", "chua loét", "nóng rát sau xương ức", "cổ nóng rát sau khi ăn", "ợ nóng"] },
  { id: "infantspit", canon: "trẻ nôn trớ", phrases: ["ọc sữa", "trớ sữa", "nôn trớ", "bé trớ", "ói sữa", "trớ cả mũi"] },
  { id: "gait", canon: "đi lại khó khăn chóng mặt", phrases: ["đi đứng loạng choạng", "xiêu xiêu vẹo vẹo", "đi không vững", "bước đi lảo đảo", "phải vịn mới đi được"] },
  { id: "anemia", canon: "thiếu máu", phrases: ["xanh như tàu lá", "da xanh xao", "mặt xanh lét", "người xanh xao", "môi nhợt nhạt"] },
  { id: "bloat2", canon: "đầy hơi khó tiêu", phrases: ["bụng lục bục", "bụng sôi sùng sục", "bụng réo sùng sục", "bụng căng như cái trống", "bụng căng như trống"] },
  { id: "chestp", canon: "tức ngực", phrases: ["cục đá đè lên ngực", "như có đá đè ngực", "nặng ngực", "thắt ngực", "ngực bị bóp nghẹt"], not: VN(/\b(lòng|tâm trạng|buồn|nhớ)\b/) },
  { id: "headheavy", canon: "nặng đầu chóng mặt", phrases: ["đầu nặng trịch", "đầu nặng như đeo đá", "mặt mày tối sầm", "tối sầm mặt mũi"] },
  { id: "wheeze", canon: "thở khò khè", phrases: ["khò khè", "thở rít", "thở … rít rít", "thở nghe rít", "rít lên khi thở", "thở khò khè", "như kéo bễ"] },
  { id: "numb", canon: "tê bì tay chân", phrases: ["tê rần", "tê như kiến bò", "tê bì", "kiến bò ở tay", "kiến bò ở chân", "tay chân tê"], not: VN(/\b(lòng|trong lòng|bồn chồn)\b/) },
  { id: "lonely2", canon: "thấy lẻ loi", phrases: ["hiu hắt", "bị bỏ lại phía sau", "chẳng có chỗ đứng", "không có chỗ đứng", "như người thừa", "lạc loài"] },
  { id: "sad2", canon: "buồn", phrases: ["lòng thắt lại", "thắt lòng", "thẫn thờ", "như người mất hồn", "chẳng còn háo hức", "không còn hứng thú", "mất hết động lực"] },
  // ── đợt 3 (02/12, bộ dev_b8 Claude tự viết) ──
  { id: "headache2", canon: "đau đầu", phrases: ["đầu như búa bổ", "đau như búa bổ", "nhức như búa bổ", "đầu muốn nổ tung", "đầu như muốn nổ", "đầu như sắp nổ", "đầu như có ai gõ", "đầu như bị bóp"] },
  { id: "eyestrain", canon: "mỏi mắt", phrases: ["mắt mỏi", "mắt cay xè", "mắt … cay xè", "mỏi mắt", "nhìn màn hình … đau mắt", "nhìn máy tính … đau mắt", "đau mắt sau khi nhìn"] },
  { id: "fatigue2", canon: "mệt mỏi", phrases: ["không nhấc nổi người", "không nhấc nổi tay chân", "mệt rã người", "mệt muốn rã", "rã cả người", "mệt bã người"] },
  { id: "neglect", canon: "người ấy lạnh nhạt", phrases: ["chẳng hỏi han", "không hỏi han", "không thèm hỏi", "chẳng thèm hỏi", "không hỏi … một câu", "không hỏi … câu nào", "chẳng hỏi … câu nào", "còn quan tâm … hơn", "bắt người ta đoán", "để người ta đoán", "để người khác … đoán", "hết thương em", "hết thương anh", "hết thương tôi", "hết thương mình", "không còn thương", "chẳng còn thương"], not: VN(/\b(khách|khách hàng|sếp|giáo viên|cô giáo|thầy)\b/) },
  { id: "unheard", canon: "thấy lẻ loi", phrases: ["chẳng thuộc về", "không thuộc về", "khó kết bạn", "không có bạn thân", "chẳng có bạn thân", "ai hiểu thì đã hiểu", "hiểu thì đã hiểu", "khỏi giải thích", "thôi khỏi nói", "không ai thương", "chẳng ai thương", "chả ai thương", "được ai thương", "có ai hiểu đâu", "chẳng ai hiểu", "không ai hiểu mình", "không ai hiểu em", "không ai hiểu tôi", "nói ra cũng vậy thôi", "nói ra cũng chẳng", "đâu có muốn hiểu", "ổn tới mức", "ổn đến mức", "im lặng … người ta … buồn", "im lặng … người ta … đau"] },
  { id: "escape", canon: "buồn", phrases: ["muốn trốn đi", "muốn trốn khỏi", "chỉ muốn trốn", "hay muốn trốn", "trốn đi đâu đó", "thấy ngột ngạt", "ngột ngạt quá"], not: VN(/\b(phòng kín|xe|thang máy|nóng|khói)\b/) },
  // ── đợt 4 (02/12, dev_b11 Claude tự viết) ──
  { id: "hoarse", canon: "khàn tiếng", phrases: ["khàn đặc", "giọng khàn", "khàn hẳn", "khàn cả giọng", "mất tiếng", "giọng … khàn", "nói không ra tiếng"] },
  { id: "reflux2", canon: "trào ngược dạ dày", phrases: ["nóng rát … trên rốn", "rát … trên rốn", "nóng rát vùng thượng vị", "rát thượng vị", "nóng rát thượng vị", "đau thượng vị", "nóng rát … thượng vị"] },
  { id: "bloat3", canon: "đầy hơi khó tiêu", phrases: ["bụng … chướng", "chướng bụng", "bụng trướng", "trướng bụng", "ậm ạch", "bụng căng tức"] },
  { id: "constip2", canon: "bị táo bón", phrases: ["đi ngoài ít hẳn", "đi ngoài ít hơn", "ít đi ngoài", "lâu lâu mới đi ngoài"] },
  { id: "coldlove2", canon: "người ấy lạnh nhạt", phrases: ["nhát gừng", "hỏi câu nào đáp câu đó", "hỏi gì đáp nấy", "hỏi gì đáp đó", "không còn kể", "chẳng còn kể", "không kể … nghe nữa", "về nhà là cáu", "về nhà lại cáu", "cáu gắt với em", "cáu gắt với tôi", "cáu gắt với mình", "trút giận lên", "né tránh em", "kiếm cớ đi chỗ khác"], not: VN(/\b(khách|khách hàng|sếp|nhân viên)\b/) },
  { id: "trust", canon: "buồn", phrases: ["chưa tin lại", "chưa thể tin", "không tin lại được", "khó tin lại", "mất niềm tin vào"] },
  { id: "selfblame", canon: "buồn", phrases: ["lỗi tại em hết", "lỗi tại tôi hết", "lỗi tại mình hết", "tại em hết", "thấy mình ngốc", "thấy mình ngu", "mình ngu khi", "em ngu khi", "luôn là người xin lỗi", "là người xin lỗi trước", "cứ phải xin lỗi", "có tài làm người khác thất vọng"] },
  { id: "giveup", canon: "buồn", phrases: ["không còn mong", "chẳng còn mong", "hết mong chờ", "không mong chờ gì", "chẳng mong chờ gì", "thôi không mong", "không mong gì nữa", "dành cho em … phút", "dành cho tôi … phút"] },
  { id: "missyou", canon: "nhớ người yêu", phrases: ["nhớ muốn xỉu", "nhớ muốn khóc", "nhớ quá trời", "nhớ da diết", "nhớ phát điên"], not: VN(/\b(nhà|quê|mẹ|ba|bố|má|con|ngày xưa|hồi nhỏ)\b/) },
  // ── đợt 5 (03/12, dev_b12 Claude tự viết) ──
  { id: "kidneystone", canon: "sỏi thận", phrases: ["sỏi trong thận", "sỏi ở thận", "thận có sỏi", "thận bị sỏi"] },
  { id: "bpup", canon: "cao huyết áp", phrases: ["huyết áp … tăng", "huyết áp … lên cao", "huyết áp … cao lên"], not: VN(/\b(thuốc tăng|hạ huyết áp|huyết áp thấp)\b/) },
  { id: "liverenz", canon: "men gan cao", phrases: ["men gan cao", "men gan tăng", "men gan … cao", "tăng men gan"] },
  { id: "drained", canon: "buồn", phrases: ["cạn năng lượng", "hết năng lượng", "cạn kiệt năng lượng", "chẳng còn sức mà vui", "không còn sức mà vui", "ai cũng dựa vào"] },
  { id: "sarcthanks", canon: "người ấy lạnh nhạt", phrases: ["cảm ơn đã nhớ ra", "cảm ơn vì đã nhớ ra", "sau cả tuần im lặng", "dành cho em đúng", "dành cho tôi đúng"] },
  { id: "exertion", canon: "khó thở khi gắng sức", phrases: ["thở không ra hơi", "leo … thở không nổi", "đi bộ … đã thở dốc", "mới đi … đã mệt thở", "leo cầu thang … thở dốc"] },
  { id: "fading", canon: "tình cảm nhạt dần", phrases: ["tình cảm nguội lạnh", "nguội lạnh như", "không còn mặn nồng"] },
  // ── đợt 11 (03/12 tối, dev_b39 Claude tự viết): nói gián tiếp — gồng lên tỏ ra ổn, bị cho ra rìa, cố mãi chẳng tới đâu, mỉa "chúc mừng mình" ──
  { id: "masking", canon: "buồn", phrases: ["gồng lên", "gồng mình", "tỏ ra ổn", "giả vờ ổn", "cố tỏ ra", "ổn trước mặt", "cười vậy thôi chứ", "cười thôi chứ trong lòng", "ai cũng bảo mình mạnh mẽ", "ai cũng nghĩ mình mạnh mẽ", "chẳng ai hỏi … có mệt", "không ai hỏi … có mệt", "không còn muốn giải thích", "chẳng muốn giải thích nữa"] },
  { id: "leftout", canon: "thấy lẻ loi", phrases: ["cho ra rìa", "bị ra rìa", "bỏ lại phía sau", "bị bỏ lại", "một người để nói chuyện", "ai để nói chuyện", "đứng sau cổ vũ", "người đứng sau", "ai cũng có đôi", "ai cũng có nhóm"] },
  { id: "futile", canon: "buồn", phrases: ["cố mãi", "cố hoài", "chẳng thấy đi tới đâu", "không đi tới đâu", "chúc mừng mình … lại", "tuyệt vời … lại thêm", "màu hồng của hoá đơn", "màu hồng của hóa đơn", "lại vừa bỏ lỡ", "lại bỏ lỡ"] },
  { id: "abandon", canon: "lo âu", phrases: ["sắp rời đi", "sắp bỏ đi", "sẽ rời bỏ", "sợ bị bỏ rơi", "sợ người ta bỏ", "sợ họ bỏ"] },
  { id: "stillcheck", canon: "nhớ người cũ", phrases: ["đăng gì … vẫn vào xem", "vẫn vào xem trang", "vẫn lén xem", "vẫn vào trang cá nhân", "bảo đã quên … vẫn"] },
];

type Compiled = { c: Concept; re: RegExp };
let compiled: Compiled[] | null = null;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Cụm có "…" là cụm CÁCH QUÃNG: giữa hai phần được chen tối đa 3 chữ ("tim … nhói" khớp "tim mình cứ nhói").
const phr = (p: string) => p.split(" … ").map(esc).join("( \\S+){0,3} ");
function build(): Compiled[] {
  return CONCEPTS.map((c) => ({ c, re: VN(new RegExp(`\\b(${c.phrases.map(phr).join("|")})\\b`)) }));
}

/** Tên chuẩn của các khái niệm có cụm từ trong câu (n = câu đã normalizeVi, có khoảng trắng hai đầu càng tốt). */
export function conceptsIn(n: string): Concept[] {
  compiled ??= build();
  const s = ` ${n.trim()} `;
  return compiled.filter(({ c, re }) => re.test(s) && !(c.not && c.not.test(s))).map(({ c }) => c);
}

/**
 * 06/12 — khái niệm người dùng THẬT SỰ nói tới (câu gốc, còn dấu): bỏ phần bị chối (viMatch.dropNegated) và bỏ khái niệm có tên chuẩn
 * trùng đúng thứ vừa bị chối ("không sốt nhưng người nóng ran" → không gợi "bị sốt"). Dùng chung cho lomiSense.senseCanon và viCore.readVi.
 */
export function conceptsAsserted(text: string): Concept[] {
  const n = ` ${normalizeVi(text)} `;
  const nd = ` ${normalizeVi(dropNegated(text))} `;
  return conceptsIn(nd).filter((c) => !deniedIn(c.canon, n, nd));
}
/** Tên chuẩn `canon` có mặt trong câu nhưng chỉ ở phần bị chối. n / nd = câu gốc / câu đã bỏ phần chối, đã normalizeVi. */
export function deniedIn(canon: string, n: string, nd: string): boolean {
  const core = normalizeVi(canon).replace(/^(bi|dang bi|hay|bị|đang bị) /, "");
  return n.includes(` ${core}`) && !nd.includes(` ${core}`);
}

/**
 * 06/12 (vòng 3) — TIẾNG LÓNG có dấu phổ biến của người trẻ (danh sách ChatGPT gợi ý, Claude lọc): đổi sang cách nói thường để
 * các lớp sau hiểu đúng ("ngon xỉu up xỉu down" không phải ngất, "ét o ét" là cầu cứu nhẹ khi gặp khó với app…).
 * Chỉ đổi cụm chắc nghĩa; "xỉu" đứng một mình vẫn để lớp sức khoẻ / nói quá quyết.
 */
export const SLANG: [RegExp, string][] = [
  [/(^|[^\p{L}])xỉu up xỉu down(?![\p{L}])/giu, "$1quá trời"],
  [/(^|[^\p{L}])ngon xỉu(?![\p{L}])/giu, "$1ngon quá"],
  [/(^|[^\p{L}])(quê|đẹp|dễ thương|cute|mê) xỉu ngang(?![\p{L}])/giu, "$1$2 quá"],
  [/(^|[^\p{L}])mãi mận(?![\p{L}])/giu, "$1tuyệt vời"],
  [/(^|[^\p{L}])đỉnh chóp(?![\p{L}])/giu, "$1rất tuyệt"],
  [/(^|[^\p{L}])ổn áp(?![\p{L}])/giu, "$1ổn"],
  [/(^|[^\p{L}])ét o ét(?![\p{L}])/giu, "$1cứu với"],
  [/(^|[^\p{L}])u là trời(?![\p{L}])/giu, "$1trời ơi"],
  [/(^|[^\p{L}])khum(?![\p{L}])/giu, "$1không"],
  [/(^|[^\p{L}])flex nhẹ(?![\p{L}])/giu, "$1khoe chút"],
  [/(^|[^\p{L}])deadline dí(?![\p{L}])/giu, "$1deadline gấp"],
  [/(^|[^\p{L}])gét gô(?![\p{L}])/giu, "$1đi thôi"],
];
/**
 * 06/12 (vòng 4) — TỪ ĐỊA PHƯƠNG (miền Trung / Nam) có dấu → từ phổ thông, CHỈ trong ngữ cảnh chắc nghĩa
 * ("răng" chỉ đổi thành "sao" khi đi với "làm / rứa / mà"; "răng tui đau" vẫn là cái răng; "vô dụng", "đau hông" giữ nguyên).
 */
const P = "(^|[^\\p{L}])";
const E = "(?![\\p{L}])";
const R = (s: string) => new RegExp(s.replace(/\^P/g, P).replace(/E\$/g, E), "giu");
export const DIALECT: [RegExp, string][] = [
  [R("^PmầnE$"), "$1làm"],
  [R("^PdzôE$"), "$1vào"],
  [R("^P(bấm|đi|nhìn|vào|chạy|ghé|bước|nhảy) vôE$"), "$1$2 vào"],
  [R("^Pvô (mục|app|ứng dụng|quán|nhà|trong|đây|đó|coi|làm|hỏi|trang)E$"), "$1vào $2"],
  [R("^P(món|kiểu|cách|chỗ|nơi|bên|cái|đứa|người|lúc|hồi|đường|tuyến|quán) môE$"), "$1$2 nào"],
  [R("^P(ở|đi|tới|về|chạy|ra) môE$"), "$1$2 đâu"],
  [/^(\s*)mô (bán|có|ngon|đẹp)(?![\p{L}])/iu, "$1chỗ nào $2"],
  [R("^P(món|cái|làm|mần|bị|nói|hỏi|nấu|ăn|uống|mua|coi|chuyện) chiE$"), "$1$2 gì"],
  [R("^Pchi (rứa|vậy|zậy|nữa)E$"), "$1gì $2"],
  [R("^PrứaE$"), "$1vậy"],
  [R("^P(vì|tại) răngE$"), "$1$2 sao"],
  // ("răng" = sao CHỈ ở đầu câu hoặc đi với "rứa" — "kem đánh răng không", "chảy máu chân răng không" là cái răng)
  [/^(\s*)răng (mà|rứa|vậy|không|hè)(?![\p{L}])/iu, "$1sao $2"],
  [R("^Prăng rứaE$"), "$1sao vậy"],
  [R("^P(bên|chỗ|cái|đằng|ở|phía) têE$"), "$1$2 kia"],
  [R("^P(bữa|hôm) niE$"), "$1hôm nay"],
  [R("^P(chỗ|cái|ngoài|trong|bên|như|đây|món|kiểu) niE$"), "$1$2 này"],
  [R("^P(hông|hổng) (biết|có|muốn|được|thích|sao|ăn|đi|ta|nè|nha|chịu|thấy|nhớ|hiểu|dám|cần)E$"), "$1không $3"],
  [R("^P(hông|hổng)\\s*(\\?|$)"), "$1không$3"],
  [R("^PnhứtE$"), "$1nhất"],
  [R("^Pnỏ (biết|có|thấy|được|chịu)E$"), "$1không $2"],
  [R("^P(bây )?chừE$"), "$1bây giờ"],
];
// ── Thành ngữ có chữ chỉ BỘ PHẬN CƠ THỂ / chữ "chết, xỉu" nói quá (06/12 vòng 9) ──────────────────────
//   "gặp mặt cứ lơ lơ", "mở miệng ra là la rầy", "xem phim kinh dị nổi da gà", "cười muốn chết", "khó muốn xỉu" —
//   trước đây ra thẻ "có chuyện ở mặt / miệng", món chân gà, da gà. Chỉ đổi khi chữ đứng trong cụm thành ngữ.
export const IDIOM: [RegExp, string][] = [
  [R("^P(gặp|nhìn|giáp|chạm) mặt( nhau)?E$"), "$1$2 nhau"],
  [R("^P(không thèm|chẳng thèm|ngại|xấu hổ) nhìn mặt( nhau)?E$"), "$1$2 nhìn nhau"],
  [R("^Pmất mặtE$"), "$1xấu hổ"],
  [R("^P(mở|há) miệng( ra)?( là)?E$"), "$1nói ra là"],
  [R("^Pmiệng đờiE$"), "$1người ta nói"],
  [R("^P(nổi|sởn) (da gà|gai ốc)E$"), "$1sợ rợn người"],
  [R("^Pcười (muốn |gần |suýt )?(chết|xỉu|đau bụng|bể bụng|té ghế|lăn lộn)E$"), "$1cười rất nhiều"],
  [R("^P(khó|mệt|nóng|lạnh|đói|vui|mắc cười|buồn cười|hay) (muốn |gần )?xỉuE$"), "$1$2 quá"],
  [R("^Pgiận (tím|đỏ) mặtE$"), "$1giận lắm"],
  [R("^Pđau đầu (với|vì) (đống|chuyện|mấy|cái|vụ|công việc|giấy tờ|sổ sách|bài tập|tiền)E$"), "$1mệt mỏi vì $3"],
  [R("^Pxương sống (của|cho)E$"), "$1trụ cột $2"],
  [R("^P(coi như |là )?tê liệt( luôn| hết| cả)?E$"), "$1$2đình trệ$3"],
  [R("^P(tức|uất|nghẹn) (muốn |tới |đến )?nghẹn họngE$"), "$1tức lắm"],
  [R("^Ptức nghẹnE$"), "$1tức lắm"],
  [R("^Pcười (đau|đau cả|muốn đau|bể|lăn) bụngE$"), "$1cười rất nhiều"],
  [R("^Pchạy mất dépE$"), "$1chạy mất"],
  [R("^P(muốn |gần )?rụng timE$"), "$1hồi hộp lắm"],
  [R("^P(chân|tay) (muốn |gần )?rụng rờiE$"), "$1mỏi $2 lắm"],
  [R("^Pđói (rã ruột|cồn cào|meo|xỉu|lả|chết (đi được)?)E$"), "$1đói lắm"],
  [R("^Pnóng mặtE$"), "$1bực"],
  [R("^Pnóng ruộtE$"), "$1sốt ruột"],
  [R("^Ptim (tan nát|vỡ vụn|như bị bóp)E$"), "$1buồn lắm"],
];
export function deIdiom(text: string): string {
  let s = text;
  for (const [re, to] of IDIOM) s = s.replace(re, to);
  return s;
}
export function unslang(text: string): string {
  let s = text;
  for (const [re, to] of IDIOM) s = s.replace(re, to);
  for (const [re, to] of SLANG) s = s.replace(re, to);
  for (const [re, to] of DIALECT) s = s.replace(re, to);
  // "Làm răng" là câu hỏi địa phương hoặc việc nha khoa. Xét cả
  // động từ phía trước lẫn phần theo sau, trước khi bỏ dấu.
  return s.replace(/(^|[^\p{L}])làm răng(?=\s+(?:để|rứa|cho|mà|đây|chừ|bây giờ|thì|vậy|hè|hả|ri)(?!\p{L})|\s*[?!.…]*$)/giu,
    (match, lead, offset, full) => /(?:^|\s)(?:đi|mới|vừa|đang|sau khi|nha sĩ|bác sĩ)\s*$/iu.test(full.slice(0, offset)) ? match : lead + "làm sao");
}

import {activeSkinDetails,skinSign} from "./viSkinSign";
import {lateralHeadSign,oralBloodSign,reportedSide} from "./viLocalSigns";
import { gumAtRest, localDetail } from "./lomiLocalDetail";
import { switchesPatient } from "./lomiSymptomContext";
import type { HealthQuestion } from "./lomiHealthAnswers";
// Dùng câu gốc để giữ dấu ở các cặp bong/bỏng, đầu/đau, môi/mới.
import { normalizeVi } from "./lomiFaq";
import { dropNegated } from "./viMatch";
import { faceAdvice, faceAlarm, faceDetails, faceDoctor, faceSites, type FaceSite } from "./lomiFaceSymptoms";

type Site = FaceSite | "head" | "hand" | "foot" | "gum" | "mouth" | "lip";
export type LocalSymptom = { site: Site; side?: string; sudden?: boolean; severe?: boolean };
type Previous = { patient?: string; localSymptom?: LocalSymptom; sx?: string[]; med?: { id: string } };

const head = /(?:^| )đầu (?:em|mình|tôi|anh) (?:bị |hay )?(?:nhức|đau)|(?:^| )nhói (?:ở )?(?:vùng )?thái dương|(?:^| )(?:đau|nhức)(?: nhói| âm ỉ)? (?:ở )?(?:một bên |một |nửa |nửa bên )?đầu|(?:^|\s)(?:đầu|thái dương) (?:bên )?(trái|phải) (?:bị |hay )?(đau|nhức)|(?:đau|nhức)(?: ở)? (?:vùng )?thái dương/u;
const gum = /\b(?:chay|ri|tua) mau (?:o |tu )?(?:chan rang|loi|nuou)|\b(?:loi|nuou|chan rang|danh rang|chai rang|xia rang)\b(?: \w+){0,5} (?:chay|ri|tua) mau\b|\bchay mau (?:luc|moi khi|khi|sau khi) (?:chai|danh|xia) rang\b/;
const headacheDanger = /\b(?:yeu (?:mot ben|tay|chan|nua nguoi)|te (?:mat|tay|chan|nua nguoi)|meo mieng|noi kho|kho noi|noi diu|noi ngong|co giat|lu lan|bat tinh|mat thi luc|khong nhin thay|dau nhu set danh|te nhat (?:tu truoc|doi)|du doi nhat|chan thuong dau|dap dau)\b/;
const sudden = /\b(dot ngot|dot nhien|bat ngo|bat thinh linh|tuc thi|nhu set danh)\b/;
const severe = /\b(du doi|kinh khung|khung khiep|khong chiu noi|nhu bua bo|nhu muon no tung|rat dau|dau rat nhieu)\b/;
const fever = /(?:^| )(?:sốt|sxh)(?= |$)/;
const oralBleedDanger = /\b(khong cam|khong ngung|khong dung lai|mau chay nhieu|chay mau (?:rat )?nhieu|choang vang|ngat)\b/;

const detail = {
  ...faceDetails,
  head: ["headache", "Headaches, Migraine", "đau đầu"],
  gum: ["bleed", "Gum disease", "chảy máu chân răng"],
  hand: ["dryskin", "Contact dermatitis", "bong da tay"],
  foot: ["dryskin", "Athlete’s foot", "bong da chân"],
  mouth: ["", "Mouth ulcers", "nhiệt miệng"],
  lip: ["", "", "khô môi"],
} as const;

export function localSymptomReply(input: string, prev?: Previous) {
  // Tách tiền sử khỏi dấu hiệu đang xảy ra. Câu đã khỏi để luồng kiến thức xử lý.
  let original = input.normalize("NFC").toLowerCase();
  // A denial of past pain differs from “chưa từng đau như thế này”.
  // Normalize only the negated symptom for the existing clause filter.
  original = original.replace(/(^|\s)chưa (?:từng|bao giờ) (?:bị )?(?=(?:đau|nhức|nhói|chảy máu|rỉ máu|rướm máu) )(?![^,;.!?]*(?:như |đến thế|đến vậy|đến mức|thế này|đột ngột|dữ dội))/gu, "$1không bị ");
  const timeline = normalizeVi(original);
  if (/\b(nam ngoai|nam truoc|hoi truoc|hoi nho|truoc day|tung bi|da khoi|khoi roi|khoi han|het benh)\b/.test(timeline)) {
    const current = original.split(/(?:^|[\s,;])(?:nhưng|hiện tại|bây giờ|giờ|hôm nay|sáng nay|tối nay)\s+/u);
    if (current.length < 2 || /\b(khoi|het benh|khong con)\b/.test(normalizeVi(current[current.length - 1]))) return;
    original = current[current.length - 1];
  }
  const text = dropNegated(original).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  // Chỉ bỏ dấu hiệu bị phủ định trực tiếp. Giữ nguyên "không nhìn thấy",
  // "không chịu nổi" và dấu hiệu khẳng định ở vế sau.
  const n = normalizeVi(text).replace(
    /\b(?:khong|chua|ko) (?:he |bi |co |kem |thay )*(?:yeu (?:mot ben|tay|chan|nua nguoi)|te (?:mat|tay|chan|nua nguoi)|meo mieng|noi kho|kho noi|co giat|lu lan|cung (?:co|gay)|du doi|dot ngot|dot nhien|bat ngo|buon non|so anh sang|nhin mo|mo mat|mat mo|nhin khong ro|nghe kem|chong mat quay cuong|kho nuot|nuot kho|mat thi luc|chop sang|thay quang sang)\b/g, " ",
  ).trim();
  const newPerson = switchesPatient(original, prev?.patient);
  const old = newPerson ? undefined : prev?.localSymptom;
  const face = faceSites(text);
  const correctedEye = old && original.match(/(?:không phải|ý (?:mình|em|tôi) là).{0,35}(?:mà |là )mắt (?:bên )?(trái|phải)[.?! ]*$/u);
  if (correctedEye && !face.length) face.push("eye");

  const priorSite = old?.site;
  const priorFace = priorSite && priorSite in faceDetails ? priorSite as FaceSite : undefined;
  const followFace = !face.length && priorFace && !/\b(dau bung|dau lung|dau goi|da tay|da chan|nhiet mieng|chan rang|nuou|tieu chay|chuyen khac)\b/.test(n)
    && !newPerson ? priorFace : undefined;
  const hadHead = !newPerson && !face.length && (old?.site === "head" || prev?.med?.id === "dau-dau" || prev?.sx?.includes("headache"));
  const lateral = lateralHeadSign(text);
  const side = lateral?.side ?? reportedSide(text);
  const sideOnly = /^(?:(?:con|la|o|dau|nhuc|chi|bi) )*(?:ben |phia )?(trai|phai)(?: thi sao| thoi| a| nua)?$/.test(n);
  const headache = !!lateral || (head.test(text) && !/đầu (?:ngón|gối|vai|ti|dương vật|mũi|vú)/.test(text)) || /(?:đau|nhức) (?:bên )?(?:trái|phải) (?:nửa )?đầu(?! (?:ngón|gối|vai|ti|dương vật|mũi|vú))/.test(text);
  const brushingBlood = /\b(?:danh|chai|xia) rang\b(?: \w+){0,4} (?:thay|co|dinh) (?:it |chut )?mau\b/.test(n)
    && !/\b(?:khong|chua|ko) (?:he |con )?(?:thay |co |dinh )+mau\b/.test(n);
  const bleeding = gum.test(n) || brushingBlood || oralBloodSign(text);
  const hadFever = !newPerson && (prev?.sx?.includes("fever") || prev?.med?.id === "sot-xuat-huyet");
  const onset = sudden.test(n);
  const intense = severe.test(n);
  const ongoingHead = hadHead && !headache && !bleeding
    && !/\b(da tay|da chan|dau bung|dau lung|dau rang|dau chan|dau tay|dau goi|nhiet mieng)\b/.test(n);
  const urgent = (content: string) => ({ content, urgent: true, localSymptom: undefined, sx: [] as string[], label: "" });
  // Xét cảnh báo trước khi chọn lời chăm sóc, kể cả dấu hiệu ở lượt kế tiếp.
  for (const site of followFace ? [followFace] : face) {
    const warning = faceAlarm(site, n, text);
    if (warning) return urgent("🚨 " + warning);
  }
  // Không bỏ dấu trước khi phân biệt “cũng có” với “cứng cổ”.
  const stiffNeck = /(?:^| )(?:cứng (?:vùng )?(?:cổ|gáy)|(?:cổ|gáy) (?:bị )?cứng)(?! (?:tay|chân))(?= |$)/.test(
    text.replace(/(?:^| )(?:không|chưa) (?:hề |bị |thấy |có )*(?:cứng (?:vùng )?(?:cổ|gáy)|(?:cổ|gáy) (?:bị )?cứng)(?= |$)/g, " "));
  if ((headache || ongoingHead) && (stiffNeck || headacheDanger.test(n) ||
      ((onset || old?.sudden) && (intense || old?.severe))))
    return urgent("🚨 **Gọi 115 hoặc đến khoa cấp cứu ngay**, đừng tự lái xe. Đau đầu đột ngột dữ dội hoặc kèm dấu hiệu thần kinh có thể là cấp cứu. Ghi lại giờ khởi phát, kể cả khi triệu chứng đã giảm.");
  if ((bleeding || old?.site === "gum") && oralBleedDanger.test(n))
    return urgent("🚨 **Đến cấp cứu ngay hoặc gọi 115** nếu chảy máu nhiều, không cầm được hoặc choáng. Dùng gạc sạch ép trực tiếp lên chỗ chảy máu trong lúc chờ trợ giúp.");
  if ((bleeding && (hadFever || fever.test(text))) || (!newPerson && old?.site === "gum" && fever.test(text)) || (hadFever && face.includes("nose")))
    return urgent("⚠️ **Đi cấp cứu ngay** khi sốt kèm chảy máu nướu hoặc chảy máu mũi. Đây có thể là dấu hiệu cảnh báo sốt xuất huyết, kể cả khi sốt đang giảm. Không tự dùng aspirin hay ibuprofen. Nếu lả đi, khó thở hoặc chảy máu nhiều, gọi 115.");
  if (/(?:^| )(bé|trẻ|chó|mèo|mang bầu|có thai|sau sinh|sau ngã|bị bỏng|bỏng hóa chất)(?= |$)/.test(text)) return;
  // Chi tiết có thể đi cùng vị trí trong một câu hoặc ở lượt tiếp theo.
  const raw = original.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const restingGum = (bleeding || old?.site === "gum") && gumAtRest(raw);
  const description = raw
    .replace(/^(?:da (tay|chân) (?:em |mình |tôi |anh |đang |bị |hay |cứ )*(?:bong tróc|tróc|bong|lột)) /, "bong da $1 ")
    .replace(/^(?:đầu (?:em |mình |tôi |anh |đang |bị |hay |cứ )*(đau|nhức)) /, "$1 đầu ");
  const explicit = description.match(/^(?:(?:em|tôi|mình|anh|bị|hay|đang) )*(đau đầu|nhức đầu|đau nửa đầu|nhức nửa đầu|chảy máu chân răng|chảy máu nướu|tróc da tay|bong da tay|bong tróc da tay|tróc da chân|bong da chân|bong tróc da chân)(?: (?:bên |phía )?(trái|phải))? (.+)$/);
  // Vị trí cụ thể có thể đứng trước hoặc sau động từ bong/tróc.
  const sign = skinSign(text);
  const localized = sign && !sign.both && description.match(/^(?:(?:em|tôi|mình|anh|bị|hay|đang|bong|tróc|lột|da|ở) )*((?:đầu ngón|kẽ ngón|kẽ|lòng bàn|quanh móng|gót) (tay|chân)) (?:em |mình |tôi |bị |hay |cứ |đang )*(?:bong tróc|tróc|bong|lột)(?: da)?(?: (.+))?$/);
  let current: LocalSymptom | undefined = old ?? (!newPerson && prev?.med?.id === "dau-dau" ? { site: "head" } : undefined);
  let tail = raw;
  if (restingGum) {
    current = { site: "gum" };
  } else if (localized) {
    current = { site: localized[2] === "tay" ? "hand" : "foot" };
    tail = [localized[1], localized[3]].filter(Boolean).join(" ");
  } else if (explicit && (!explicit[1].includes("da ") || (sign && !sign.both))) {
    const [, symptom, side, rest] = explicit;
    const site = symptom.includes("đầu") ? "head" : symptom.includes("máu") ? "gum" : symptom.includes("tay") ? "hand" : "foot";
    current = { site, side };
    tail = rest;
  }
  if (current && (current.site === "gum" || current.site === "hand" || current.site === "foot" || current.site === "head")) {
    const extra = localDetail(current.site, tail, tail === raw ? text : dropNegated(tail), current.side);
    if (extra) {
      const [sx, source, label] = detail[current.site];
      const content = localized && source && !extra.urgent
        ? extra.content + "\n\n📚 Nguồn: NHS – " + source : extra.content;
      return { content, focused: true, urgent: !!extra.urgent, label, sx: sx ? [sx] : [], localSymptom: current };
    }
  }
  const denies = /(?:^| )(?:không|chưa) (?:bị |có )?(?:đau|nhìn mờ|mờ mắt|nghe kém|chóng mặt|sợ ánh sáng)/.test(original);
  if ((!n && !(followFace && denies)) || /\b(?:vitamin|thieu chat|thuoc|lieu dung|co bau|mang thai|tre em|em be|be nha|so sinh|hoa chat ban|bong nuoc soi|sau tai nan|tarot|dich sang)\b/.test(n)) return;
  if (/(?:^| )(?:ăn|uống|ngậm|súc|kiêng|chữa bằng|mẹo|thiếu chất)(?: |$)/.test(text) && /(?:nhiệt miệng|loét miệng|lở miệng)/.test(text)) return;
  const location = side ?? (sideOnly ? text.match(/(?:^| )(trái|phải)(?= |$)/)?.[1] : undefined);
  const features = [
    [/\bbuon non\b/, "buồn nôn"], [/\b(?:so|nhay cam voi|nhay cam) anh sang\b/, "nhạy với ánh sáng"],
    [/\bso tieng dong\b/, "nhạy với tiếng động"], [/\b(?:theo nhip mach|theo nhip tim|giat tung con)\b/, "đau theo nhịp mạch"],
  ] as const;
  const activeFeatures = n.replace(/\b(?:khong|chua) (?:dau )?theo nhip (?:mach|tim)\b/g, "");
  const reportedFeatures = features.filter(([pattern]) => pattern.test(activeFeatures)).map(([, feature]) => feature).join(", ");
  const onsetReply = ongoingHead && /^(?:(?:dau|rat|bi|khoi phat|bat dau) )*(?:dot ngot|dot nhien|bat ngo|tu tu|du doi|rat dau)(?: lam| a| thoi)?$/.test(n);
  const afterHead = ongoingHead && ((sideOnly && !!location) || (reportedFeatures && n.split(" ").length <= 7) || onsetReply);
  const correction = hadHead && /^(?:khong phai |khong )?(?:ben )?(?:trai|phai) (?:ma |la |ma la )?ben (?:phai|trai)$/.test(normalizeVi(input));
  const unilateral = headache && (side || /\b(nua dau|mot ben dau|thai duong)\b/.test(n));
  const mouth = /(?:^| )(nhiệt miệng|loét miệng|lở miệng|loét trong miệng|loét ở lưỡi)(?= |$)/.test(text);
  const lip = /(?:^| )(?:môi (?:bị |hay )?(?:khô|nứt|bong|tróc)|khô môi|nứt môi)(?= |$)/.test(text);
  const skin = sign?.site;
  const sites: Site[] = [...face];
  if (unilateral || afterHead || correction) sites.push("head");
  if (bleeding) sites.push("gum");
  if (mouth) sites.push("mouth");
  if (lip) sites.push("lip");
  if (skin) sites.push(skin);
  const duration = /^(?:tu )?(?:hom qua|hom kia|sang nay|toi qua|dem qua|chieu qua)$/.test(n) || /^(?:bi |da |hon |gan |khoang |duoc |tam |may |tu |nay |ca |mot |hai |ba |bon |nam |\d+ )+(?:ngay|tuan|thang|hom)(?: roi| nay)?$/.test(n);
  const brushing = brushingBlood || old?.site === "gum" && /\b(danh rang|chai rang|tu chay)\b/.test(n);
  const handDetail = old?.site === "hand" && !/\b(da dau|lung|chan|bung|co hong|tai|mui|mat|vung kin)\b/.test(n) && /\b(ngua|nut rat|mun nuoc|ri dich|chay mu)\b/.test(n);
  const irritant = old?.site === "hand" && /\b(rua bat|rua chen|xa phong|chat tay|nuoc rua)\b/.test(n);
  const doctor = /^(?:(?:minh|em|toi|nen|can|di|phai|vay|the|thi|co|o|cho) )*(?:kham (?:o dau|dau|khoa nao|chuyen khoa nao|bac si nao|gi)|di kham|gap bac si nao)(?: khong| a| vay| nhi)?$/.test(n);
  const worse = /^(?:(?:gio|cang ngay cang|con|van|thay|no) )*(?:dau tang dan|dau hon|dau tang|dau nhieu hon|nang hon|khong do|khong het|tai phat|lai bi)(?: roi| nua| a)?$/.test(n);
  if (!sites.length && old && (duration || doctor || worse || brushing || irritant || handDetail || followFace)) sites.push(old.site);
  if (sites.length === 1 && sites[0] in faceDetails) {
    const site = sites[0] as FaceSite;
    if (/đau mắt đỏ/.test(text) || /\b(la gi|co lay|phong ngua|nguyen nhan|vi sao|ngam muoi|bi danh|danh nhau|hoa chat|di vat|vay vao|ban vao|bi dam|sau mo)\b/.test(n)
        || /\b(kham o dau|dia chi|gan day nhat)\b/.test(n) && !followFace) return;
    const which = location ?? text.match(/(?:tai|mắt|mũi|răng(?: hàm| cửa| nanh| khôn)?) (trái|phải)(?! (?:làm|đi|uống|khám|dùng|không|sao))(?= |$)/)?.[1] ?? (followFace ? old?.side : undefined);
    const body = correctedEye ? `Bạn đang nói về **mắt ${correctedEye[1]}**. Mắt bị đau, đỏ, cộm hay nhìn mờ? Nếu thị lực thay đổi đột ngột, hãy đi cấp cứu ngay.`
      : duration || doctor || worse ? faceDoctor[site]
      : faceAdvice(site, n, text.replace(/(?:không|chưa) (?:bị |có )?đau/g, ""), !!followFace, which)
        ?? (followFace && denies ? faceDoctor[site] : undefined);
    if (!body) return;
    const [sx, source, label] = faceDetails[site];
    return { content: body + "\n\n📚 Nguồn: NHS – " + source, urgent: false, localSymptom: { site, side: which }, sx: sx ? [sx] : [], label };
  }
  if (sites.length !== 1 || /\b(?:sot|non lien tuc|kho tho|dau nguc|mat mo|nhin mo|sung mat|dau bung|phat ban)\b/.test(n)) return;
  if(sites[0]==="head" && lateral?.uncertain) return {
    content:`Bạn thấy đau đầu bên ${lateral.side} hay chỉ có cảm giác giật nhẹ ở đó? Nếu đau đột ngột dữ dội, co giật, yếu một bên, nói khó hoặc mất ý thức, gọi 115 ngay.`,
    label:"cảm giác giật ở đầu",sx:[],urgent:false,localSymptom:undefined,
  };
  const site = sites[0] as Exclude<Site, FaceSite>;
  const [sx, source, label] = detail[site];
  const which = correction ? input.trim().toLowerCase().match(/(trái|phải)[?.!]*$/)?.[1] : site === "head" ? location ?? (afterHead || duration || doctor || worse ? old?.side : undefined) : undefined;
  const localSymptom: LocalSymptom = site === "head"
    ? { site, side: which, sudden: onset || (ongoingHead && old?.sudden), severe: intense || (ongoingHead && old?.severe) }
    : { site };
  const answer = (body: string, healthQuestion?: HealthQuestion) => ({ healthQuestion, content: source ? body + "\n\n📚 Nguồn: NHS – " + source : body, urgent: false, localSymptom, sx: sx ? [sx] : [], label });
  if ((duration || doctor || worse) && old) {
    const advice = {
      hand: "Nếu da tay vẫn nứt, rát hoặc tái phát dù đã tránh chất kích ứng, hãy khám da liễu. Có đỏ lan, đau tăng hay rỉ dịch thì khám trong ngày.",
      foot: "Nếu da chân vẫn bong hoặc lan rộng, hãy khám da liễu để phân biệt nấm với kích ứng. Nếu chân nóng đỏ và đau, cần khám ngay.",
      gum: "Bạn nên đặt lịch nha sĩ để kiểm tra nướu và cao răng. Nếu tự chảy máu nhiều hoặc không cầm được, đi cấp cứu ngay.",
      mouth: "Vết loét miệng kéo dài trên 3 tuần cần được nha sĩ hoặc bác sĩ kiểm tra. Đi khám sớm hơn nếu đau tăng hoặc chảy máu.",
      lip: "Nếu môi không cải thiện sau khi dưỡng ẩm, hoặc nóng, đau và sưng, bạn nên đi khám.",
      head: "Nếu đau đầu kéo dài không đỡ hoặc tăng dần, hãy khám nội tổng quát hoặc chuyên khoa thần kinh sớm. Gọi 115 nếu đau đột ngột dữ dội, yếu tay chân hoặc khó nói.",
    };
    if (worse && site === "head") return answer("Đau đầu tăng dần cần được khám trong ngày. Nếu đau đột ngột dữ dội, yếu tay chân, nói khó, lú lẫn hoặc mất thị lực, hãy gọi 115 ngay.");
    return answer(advice[site]);
  }
  if (site === "head") {
    const label = which ? "bên " + which : /thai duong/.test(n) ? "vùng thái dương" : afterHead && !old?.side ? "" : "một bên";
    if (onsetReply && (onset || intense)) return answer("Đau đầu mới xuất hiện đột ngột hoặc đau nhiều cần được đánh giá ngay. Nếu cơn đau dữ dội đạt đỉnh trong vài giây đến vài phút, hoặc có yếu tay chân, nói khó, gọi 115 ngay. Đau có lên mức nặng nhất ngay từ đầu không?", "headPeak");
    if (onsetReply) return answer("Cơn đau tăng từ từ vẫn cần khám nếu khác thường hoặc ngày càng nặng. Bạn có buồn nôn, sợ ánh sáng hay đau theo nhịp mạch không?", "headFeatures");
    if (reportedFeatures) return answer(`Đau đầu ${label} kèm ${reportedFeatures} có thể gặp trong **migraine**. Hãy nghỉ ở chỗ tối, yên tĩnh và uống nước. Khám sớm nếu cơn mới xuất hiện, kéo dài hoặc tái diễn. Nếu đau đột ngột dữ dội, yếu liệt hay nói khó, gọi 115 ngay.`);
    if ((afterHead || correction) && old?.side) return answer(`Đau đầu **${label}** cũng có thể gặp trong migraine. Chỉ đổi bên đau chưa đủ để phân biệt nguyên nhân. Nếu kiểu đau thay đổi rõ so với trước, hãy đi khám sớm. Cơn đau có theo nhịp mạch hay kèm buồn nôn không?`, "headFeatures");
    return answer(`**Đau đầu ${label}** có thể gặp trong đau nửa đầu (migraine), nhất là khi đau theo nhịp mạch, buồn nôn hoặc sợ ánh sáng. Vị trí trái hay phải chưa đủ để xác định bệnh.\n\nNếu đau nhẹ, thử nghỉ ở nơi yên tĩnh, uống đủ nước và tránh bỏ bữa. Khám sớm nếu đau tăng, tái diễn hoặc khác thường. **Gọi 115 ngay** nếu đau đột ngột dữ dội, yếu một bên, nói khó hoặc mất thị lực.\n\nCơn đau bắt đầu từ khi nào, đột ngột hay từ từ?`);
  }
  if (site === "gum" && (n.includes("tu chay") || /tự nhiên (?:bị )?(?:chảy|rỉ) máu/.test(text)))
    return answer("Nếu nướu tự chảy máu cả khi không đánh răng, hãy đi khám sớm, nhất là khi dễ bầm tím hoặc chảy máu ở nơi khác. Nếu máu ra nhiều, không cầm được hoặc choáng, đi cấp cứu ngay.");
  if (site === "gum") return answer(brushing || /(?:đánh|chải) răng/.test(text)
    ? "Nếu chảy máu chân răng khi chải răng, bạn nên khám nha sĩ để kiểm tra viêm nướu. Chải nhẹ bằng bàn chải mềm và làm sạch kẽ răng mỗi ngày."
    : "**Chảy máu chân răng** thường liên quan đến viêm nướu do mảng bám. Bạn nên đặt lịch khám nha sĩ. Vẫn chải nhẹ bằng kem có fluoride hai lần mỗi ngày và vệ sinh kẽ răng.\n\nNếu nướu rất đau, sưng nhiều hoặc răng lung lay, cần khám nha sĩ gấp. Nếu máu chảy nhiều không cầm được, đi cấp cứu ngay.\n\nMáu chỉ chảy khi đánh răng hay tự chảy cả lúc nghỉ?", brushing ? undefined : "gumTrigger");
  const positive=activeSkinDetails(text);
  if (sign && site===sign.site) {
    const name=sign.both ? "da tay và chân" : site==="hand" ? "da tay" : "da chân";
    const warning=/(?:^| )(?:rỉ dịch|chảy mủ|rỉ mủ|có mủ|sưng nóng|đỏ lan|đau tăng)(?= |$)/u.test(positive);
    const check="Vùng "+name+" có dấu hiệu cần kiểm tra nhiễm trùng. Hãy đi khám trong ngày, tránh gãi hoặc nặn.";
    if(sign.both) return {
      content:warning ? check : "Da tay và chân cùng bị ảnh hưởng có thể do khô da hoặc kích ứng. Tránh bóc da, dùng sản phẩm rửa dịu nhẹ và giữ kẽ ngón chân khô. Khám da liễu nếu không đỡ hoặc tái phát. Nếu đỏ lan, sưng nóng, có mủ hoặc sốt, hãy đi khám trong ngày.",
      label:name,sx:["dryskin"],urgent:false,localSymptom:undefined,
    };
    if(warning) return answer(check);
    if (sign.kind!=="peeling") {
      const symptom=sign.kind==="cracked" ? "nứt nẻ" : "đóng vảy";
      const care=site==="hand" ? "Thoa kem dưỡng ẩm không hương liệu sau khi rửa tay và đeo găng khi dùng chất tẩy."
        : "Giữ kẽ ngón chân khô, thay tất sạch mỗi ngày. Nếu ngứa và tróc vảy giữa các ngón, cần phân biệt với nấm chân.";
      return answer("Vùng "+name+" "+symptom+" có thể do khô da hoặc kích ứng. "+care+" Tránh bóc vảy. Khám da liễu nếu kéo dài hoặc tái phát. Nếu sưng nóng, đỏ lan, có mủ hoặc sốt, hãy đi khám trong ngày.");
    }
  }
  if (site === "hand" && (handDetail || skin && /(?:ngứa|mụn nước|nứt rát|rỉ dịch|chảy mủ)/.test(positive))) {
    if (/rỉ dịch|chảy mủ/.test(positive))
      return answer("Da tay bong tróc kèm rỉ dịch hoặc mủ cần được khám trong ngày để kiểm tra nhiễm trùng. Tránh gãi hoặc nặn.");
    const care = positive.includes("mụn nước")
      ? "Mụn nước ở tay có thể gặp trong viêm da. Tránh chọc vỡ mụn nước."
      : "Bong da tay kèm " + (positive.includes("ngứa") ? "ngứa" : "nứt rát") + " có thể gặp trong viêm da. Tránh gãi, dưỡng ẩm sau khi rửa tay.";
    return answer(care + " Nếu rỉ dịch, có mủ, đau tăng hoặc đỏ lan, đi khám trong ngày. Nếu tái phát, nên khám da liễu.");
  }
  if (site === "hand") return answer(irritant
    ? "Nước rửa chén và xà phòng có thể kích ứng da tay. Thử đeo găng khi rửa, tháo ra nếu đọng mồ hôi, lau khô nhẹ và dưỡng ẩm sau đó."
    : "**Bong tróc da tay** có thể do da khô hoặc viêm da tiếp xúc, nhất là khi hay rửa tay, rửa chén hoặc dùng chất tẩy.\n\nTránh chất nghi gây kích ứng, dùng sản phẩm rửa dịu nhẹ, thoa kem dưỡng ẩm sau khi rửa và đeo găng khi làm việc ướt. Nếu kéo dài hoặc hay tái phát, nên khám da liễu. Khám sớm nếu đau tăng, đỏ lan hoặc rỉ dịch.\n\nBạn có ngứa, nứt rát hay nổi mụn nước không?", irritant ? undefined : "handFeatures");
  if (site === "foot") return answer("**Bong da chân** có thể do khô da hoặc kích ứng. Nếu ngứa, trắng da và nứt ở kẽ ngón, cũng có thể là nấm chân. Lau khô kỹ các kẽ, thay tất sạch hằng ngày và không dùng chung khăn. Nên khám nếu không đỡ hoặc có tiểu đường. Nếu chân nóng đỏ, sưng đau, hãy đi khám ngay.");
  if (site === "mouth") return answer("**Nhiệt miệng** thường là vết loét nhỏ trong miệng, có thể do cắn vào má hoặc cọ xát. Đa số tự lành sau 1–2 tuần. Ăn mềm, tránh đồ cay, chua và dùng bàn chải mềm. Khám nha sĩ hoặc bác sĩ nếu loét quá 3 tuần, vết loét khác thường, chảy máu hoặc ngày càng đau đỏ.");
  return answer("**Môi khô nứt** có thể liên quan đến thời tiết khô lạnh hoặc thói quen liếm môi. Thử dùng son dưỡng không hương liệu, uống đủ nước, tránh liếm hay bóc da môi. Nếu môi nóng, đau, sưng hoặc không cải thiện, hãy đi khám.");
}

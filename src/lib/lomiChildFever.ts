import { childRole, patientRole } from "./lomiSymptomContext";
import type { PatientPart } from "./lomiMultiPatient";

type Previous = {
  patient?: string;
  patients?: PatientPart[];
  sx?: string[];
  childTemp?: number;
  pendingTemp?: number;
  med?: { id: string };
};

const child = /^(?:bé|con|cháu|trẻ|em bé)(?: |$)/;
const age = /^(?:bé |con |cháu |trẻ )?(?:nhà )?(?:em |mình |tôi |anh )?(?:mới |được |vừa tròn |tròn )?(\d{1,2}) (tháng|tuần|tuổi)(?: tuổi)?(?= |$)(?! (?:nay|qua|liền|trời|liên tục))/;
const short = /^(?:giờ |nay |vừa |đang |bị |là |thì |mới |còn |đã |lên |bé |đo được |đo |nhiệt độ |sốt |sốt cao )*/;
const emergency = "Nếu bé khó thở, tím tái, co giật hoặc khó đánh thức, gọi 115 ngay.";

// Đọc câu đo trên chữ gốc. Chuẩn hóa bỏ dấu câu trước bước này làm
// mất phần thập phân và dễ biến số đo thành số nguyên.
export function childTemperature(input: string) {
  const text = input.toLowerCase().normalize("NFC").trim().replace(/[.!?]+$/, "");
  const value = text.replace(short, "").replace(/(?: rồi| ạ| nha| nhé)+$/, "");
  const m = value.match(/^(3[5-9]|4[0-2])(?:[,.](\d{1,2})\s*(?:độ|°\s*c?|c)?|\s*(?:độ|°\s*c?|c)\s*(rưỡi|\d)?|\s+(rưỡi))$/);
  if (!m) return;
  const fraction = m[2] ?? m[3] ?? m[4];
  return Number(m[1]) + (fraction === "rưỡi" ? 0.5 : fraction ? Number("0."+fraction) : 0);
}

function ageMonths(role: string) {
  if (role === "bé sơ sinh") return 0;
  const m = role.match(age);
  if (!m) return;
  return Number(m[1]) * (m[2] === "tuổi" ? 12 : m[2] === "tuần" ? 12/52 : 1);
}

// Chỉ nối thông tin với lượt ngay trước hoặc người vừa được chọn.
// Ngưỡng khám theo thẻ NHS sot-o-tre-em trong kho kiến thức.
export function childFeverTurn(input: string, prev?: Previous, priorInput = "") {
  const t = input.normalize("NFC").toLowerCase().trim().replace(/[.!?]+$/, "");
  const prior = priorInput.normalize("NFC").toLowerCase().trim();
  const given = t.match(age);
  const explicit = given ? "bé " + given[1] + " " + given[2] : childRole(t);
  const rest = given ? t.slice(given[0].length).trim() : t;
  const reading = childTemperature(rest) ?? (explicit && !rest && prev?.patients?.some(p => p.role === explicit) ? prev.pendingTemp : undefined);
  const ageOnly = reading === undefined && !!given && /^(?:ạ|rồi|thôi)?$/.test(rest);
  const duration = t.match(/^(?:bé |bị |sốt |đã |hơn |được )*(\d+) (ngày|hôm|tuần|tháng)(?: nay| qua| liền| rồi| ạ)*$/);
  const feeding = /^(?:bé |giờ |còn |đang )*(?:bỏ bú|không chịu bú|không bú nữa)(?: rồi| nữa)?$/.test(t);
  if (reading === undefined && !ageOnly && !duration && !feeding) return;
  if (!given && !prev) return;
  const named = patientRole(t);
  if (!explicit && named && !child.test(named)) return;
  const role = explicit ?? prev?.patient ?? (prev?.patients ? undefined : childRole(prior));
  const choice = prev?.patients?.find(p => p.role === role);
  if (prev?.patients && !choice && !explicit) {
    if (reading === undefined) return;
    return { pendingTemp: reading, content: `Số đo ${format(reading)} là của ai? Nếu bé dưới 3 tháng từ 38°C hoặc bé 3–6 tháng từ 39°C, hãy đưa bé đi khám ngay. ${emergency}`, patients: prev.patients };
  }
  const same = !explicit || !prev?.patient || prev.patient === explicit || /^(bé|con|cháu|trẻ)$/.test(prev.patient);
  const sx = choice?.sx ?? (same ? prev?.sx : undefined) ?? [];
  const priorChild = role ? child.test(role) : sx.includes("kid") || prev?.med?.id === "sot-o-tre-em" || child.test(prior);
  if (!priorChild) return;
  const wasFever = sx.some(id => id === "fever" || id === "highfever")
    || (same && !prev?.patients && (prev?.med?.id === "sot-o-tre-em" || child.test(prior) && /sốt/.test(prior) && !/không (?:bị )?sốt/.test(prior)));
  const patient = role ?? "bé";
  const months = ageMonths(patient);
  // Khi chưa biết tuổi, để bộ hội thoại hiện có giữ người bệnh,
  // các triệu chứng và mạch hỏi về thuốc. Vẫn lưu số đo lúc ghi tin.
  if (reading !== undefined && months === undefined && !prev?.patients) return;
  const label = patient.replace(/^bé/, "Bé");
  const priorMeasurement = same && !prev?.patients && child.test(prior) && wasFever
    ? childTemperature(prior.replace(/^.*?sốt (?:cao )?/, "")) : undefined;
  const childTemp = reading ?? (same ? prev?.childTemp ?? priorMeasurement : undefined);
  const reply = (content: string) => ({
    content, patient, childTemp, health: {label:"sốt ở trẻ em"},
    sx: [...new Set([...sx,"kid",...(wasFever || (reading ?? 0) >= 38 ? ["fever"] : []), ...((childTemp ?? 0) >= 39 ? ["highfever"] : [])])],
  });
  if (feeding && wasFever)
    return reply("🚨 Bé sốt kèm bỏ bú cần được đánh giá ngay. Đưa bé đi cấp cứu, gọi 115 nếu bé khó đánh thức, thở bất thường hoặc không đáp ứng như thường ngày.");
  if (duration && wasFever && !/tuổi/.test(t) && !/^\d+ (tuần|tháng)$/.test(t)
      && Number(duration[1]) * (/tuần|tháng/.test(duration[2]) ? 7 : 1) >= 5)
    return reply("⚠️ Bé sốt **từ 5 ngày trở lên** cần được đưa đi khám ngay để tìm nguyên nhân. " + emergency);
  if (ageOnly && !wasFever) return;
  if (ageOnly && /^\d+ (?:tuần|tháng)$/.test(t))
    return { content: "Đó là tuổi của bé hay thời gian bé bị sốt? Nếu bé dưới 3 tháng nghi sốt hoặc đã sốt từ 5 ngày, cần đi khám ngay.", sx, patient: prev?.patient ?? "bé", childTemp };
  if (reading === undefined && !ageOnly) return;
  if (!prev && !/^(?:bé|con|cháu|trẻ) /.test(t)) return;
  const temp = childTemp === undefined ? "" : " " + format(childTemp);
  if (childTemp !== undefined && childTemp < 38)
    return reply(`${label} đo được **${format(childTemp)}**, chưa tới ngưỡng 38°C. Theo dõi tình trạng bú, uống và mức độ tỉnh táo. Nếu bạn vẫn lo về tình trạng của bé, hãy liên hệ bác sĩ ngay. ${emergency}`);
  if (months !== undefined && months <= 6 && (childTemp === undefined || childTemp >= (months < 3 ? 38 : 39))) {
    if (months < 3 && given && reading !== undefined && !ageOnly && rest)
      return reply(`⚠️ Bé **dưới 3 tháng tuổi** mà sốt${temp} thì cần đưa bé đi khám **ngay**. ${emergency}`);
    const range = months < 3 ? "**dưới 3 tháng tuổi**" : "từ **3 đến 6 tháng tuổi**";
    return reply(`⚠️ ${label} thuộc nhóm ${range}, ${childTemp === undefined ? "nghi sốt" : "sốt" + temp} cần **đưa đi khám ngay**. ${emergency}`);
  }
  if (months === undefined)
    return reply(`Bé sốt${temp}. Bé bao nhiêu tháng hoặc tuổi? Nếu bé dưới 3 tháng từ 38°C hoặc 3–6 tháng từ 39°C, hãy đưa bé đi khám ngay. ${emergency}`);
  return reply(`${label} sốt${temp}. Cho bé bú hoặc uống đủ dịch phù hợp với tuổi, mặc thoáng. Khám ngay nếu bé bỏ bú, ít tiểu, có phát ban hoặc sốt từ 5 ngày. ${emergency}`);
}

function format(t: number) {
  return String(t).replace(".",",") + "°C";
}

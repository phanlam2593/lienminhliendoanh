// Chỉ tách danh sách chủ đề trọn vẹn. “Nên chọn A hay B?” và câu có
// quan hệ nhân quả vẫn cần được đọc như một câu hỏi duy nhất.
const topics = [
  { name: "Tình cảm", aliases: ["tình yêu", "tình duyên", "chuyện tình cảm", "tình cảm"] },
  { name: "Công việc", aliases: ["sự nghiệp", "công danh", "công việc"] },
  { name: "Tài chính", aliases: ["tài lộc", "tiền bạc", "tài chính"] },
  { name: "Học tập", aliases: ["học hành", "học tập", "thi cử"] },
  { name: "Kinh doanh", aliases: ["kinh doanh", "buôn bán", "làm ăn"] },
];

export type TarotTopics = { names: string[]; period: string; periods?: Record<string, string>; shape: string };

function clean(text: string) {
  return text.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ").replace(/[.?!…]+$/u, "").trim();
}
function topic(text: string) {
  return topics.find(t => t.aliases.includes(text))?.name;
}

const period = /(?:^| )((?:tuần|tháng|năm) (?:này|tới|sau)|sắp tới|thời gian tới)(?= |$)/u;

export function tarotTopicList(text: string, waiting: boolean, shape: string): TarotTopics | undefined {
  const input = clean(text);
  const request = /^(?:lomi ơi[, ]+)?(?:(?:bói|xem|coi|trải|rút)(?: bài)?(?: tarot)?|tarot) /u;
  if (!waiting && !request.test(input)) return;
  const body = input.replace(request, "")
    .replace(/^(?:(?:giúp|cho|giùm|hộ|mình|em|anh|chị|tôi|xem|về|cả|chuyện|tarot|(?:1|3|5|10|một|ba|năm|mười) lá) )+/u, "")
    .replace(/ (?:nhé|nha|ạ|đi|với)$/u, "")
    .replace(/ (?:sẽ )?(?:như thế nào|thế nào|ra sao|có gì đáng chú ý)$/u, "");
  const parts = body.split(/\s*(?:,|&|;)\s*| (?:và|với|cùng|cũng như|rồi đến|sau đó là) /u);
  if (parts.length < 2) return;
  const entries = parts.map(part => {
    const when = part.match(period)?.[1];
    const label = part.replace(period, "").trim().replace(/^(?:và |còn |về )+/, "")
      .replace(/ của (?:mình|tôi|em|anh|chị)$/u, "");
    return { name: topic(label), when };
  });
  // “Công việc tháng này và tháng sau” lược tên ở vế sau.
  for (let i = 1; i < entries.length; i++) {
    if (parts[i] === entries[i].when && entries[i - 1].when)
      entries[i].name = entries[i - 1].name;
  }
  const dated = entries.filter(e => e.when);
  // Một mốc đứng đầu hoặc cuối cả danh sách áp dụng chung. Nếu mỗi
  // phần có mốc riêng, lưu theo tên để việc chọn khác thứ tự vẫn đúng.
  const common = dated.length === 1 && (body.startsWith(dated[0].when + " ") || dated[0] === entries[entries.length - 1])
    ? dated[0].when : undefined;
  const names: string[] = [];
  const periods: Record<string, string> = {};
  const fallback = common ?? "thời gian tới";
  const byName = new Map<string, Set<string>>();
  for (const { name, when } of entries) {
    if (!name) return;
    const dates = byName.get(name) ?? new Set<string>();
    dates.add((when ?? fallback).replace(/ tới$/, " sau"));
    byName.set(name, dates);
  }
  const seen = new Set<string>();
  for (const { name, when } of entries) {
    if (!name) return;
    const distinct = byName.get(name)!.size > 1;
    if (distinct && !when) return;
    const key = distinct ? name + " " + when : name;
    const id = key.replace(/ tới$/, " sau");
    if (seen.has(id)) continue;
    seen.add(id);
    names.push(key);
    if (when && !common && !distinct) periods[key] = when;
  }
  if (names.length < 2) return;
  return { names, period: fallback, ...(Object.keys(periods).length ? { periods } : {}), shape };
}

export function topicCaption(list: TarotTopics, name: string) {
  const when = list.periods?.[name];
  return when ? name + " " + when : name;
}

function resolveTarotTopic(text: string, pending: TarotTopics) {
  const raw = clean(text).replace(/ (?:nhé|nha|ạ)$/u, "");
  const override = raw.match(period)?.[1];
  const input = raw.replace(period, "").trim().replace(/tiếp theo$/, "tiếp")
    .replace(/^(?:(?:vậy|thế|cho|mình|em|anh|chị|tôi|chọn|xem|tiếp|còn(?! lại)|về|phần|chủ đề) )+/u, "")
    .replace(/ (?:trước|thì sao|tiếp theo|tiếp)$/u, "");
  const ordinal = ["nhất", "hai", "ba", "tư", "năm"];
  const rank = input.match(/^(?:thứ |số )?(\d+|nhất|hai|ba|tư|năm)$/u)?.[1];
  const next = input === "tiếp" || (pending.names.length === 1 && input === "còn lại");
  const requested = topic(input);
  const options = pending.names.map(key => {
    const item = datedTopic(clean(key));
    return { key, name: item?.name, when: item?.when ?? pending.periods?.[key] ?? pending.period };
  });
  const matches = options.filter(item => requested ? item.name === requested : !input && override);
  const dated = override && matches.filter(item => item.when.replace(/ tới$/, " sau") === override.replace(/ tới$/, " sau"));
  const choice = rank ? options[/^\d+$/.test(rank) ? Number(rank) - 1 : ordinal.indexOf(rank)]
    : next ? options[0] : dated && dated.length === 1 ? dated[0]
    : requested && matches.length === 1 ? matches[0] : undefined;
  if (!choice?.name) return matches.length > 1 ? "ambiguous" : undefined;
  const name = choice.name;
  const when = override ?? choice.when;
  return {
    question: name + " của mình " + when + " thế nào?",
    remaining: { ...pending, names: pending.names.filter(n => n !== choice.key) },
  };
}

export function chooseTarotTopic(text: string, pending: TarotTopics) {
  const result = resolveTarotTopic(text, pending);
  return result === "ambiguous" ? undefined : result;
}

export function ambiguousTarotTopic(text: string, pending: TarotTopics) {
  return resolveTarotTopic(text, pending) === "ambiguous";
}

export function readingPeriod(question: string) {
  return clean(question).match(period)?.[1];
}

// Phân tích hai vế độc lập để mốc của chủ đề bị bác bỏ không
// ghi đè mốc của chủ đề người dùng thực sự muốn xem.
function datedTopic(part: string) {
  const when = part.match(period)?.[1];
  const name = topic(part.replace(period, "").trim().replace(/^về /, ""));
  return name ? { name, when } : undefined;
}

export function correctTarotTopic(text: string) {
  const input = clean(text).replace(/ (?:nhé|nha|ạ|mới đúng|cơ)$/u, "");
  const instead = input.match(/^(?:(?:mình|em|anh|tôi) )?(?:muốn |xin )?(?:xem|hỏi|coi|bói)(?: về)? (.+?) thay vì (.+?)$/u);
  if (instead) return datedTopic(instead[2]) && datedTopic(instead[1]);
  const match = input.match(/^(?:ý (?:mình|em|anh|tôi) là |không phải (.+?)(?:,? mà (?:là )?|, (?:mình|em|anh|tôi) hỏi (?:về )?))(.+)$/u);
  if (!match || (match[1] && !datedTopic(match[1]))) return;
  return datedTopic(match[2]);
}

// Chỉ sửa mốc trong câu hỏi đã có. “Tháng tới” và “tháng sau” cùng
// một khoảng thời gian, không cần rút trải khác khi người dùng xác nhận.
export function correctedPeriod(text: string, question: string) {
  const old = readingPeriod(question);
  if (!old) return;
  const target = clean(text).match(/^(?:ý (?:mình|tôi|em|anh) là |(?:mình |em |tôi )?(?:ghi |nói )?nhầm,? |không phải (?:tuần|tháng|năm) (?:này|sau|tới) mà là )((?:tuần|tháng|năm) (?:này|tới|sau))(?: chứ không phải (?:tuần|tháng|năm) (?:này|sau|tới)| cơ| mới đúng)?$/u)?.[1];
  if (!target) return;
  if (old.replace("tới", "sau") === target.replace("tới", "sau")) return question;
  const source = question.normalize("NFC");
  const index = source.toLowerCase().indexOf(old);
  if (index < 0) return;
  return source.slice(0, index) + target + source.slice(index + old.length);
}

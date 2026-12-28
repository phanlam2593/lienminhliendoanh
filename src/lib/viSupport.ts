import { speechClauses, type Speech } from "./viSpeaker";
// Nhu cầu hỗ trợ thuộc về người nói trong từng vế. Không gán lời
// trích dẫn, mong muốn của người thân hay chuyện cũ cho người đang chat.
export type SupportRequest = {
  mode: "listen" | "advice" | "comfort";
  evidence: string;
  person?: string;
  explicit: boolean;
  speaker: Speech["speaker"];
  mixed?: boolean;
  recipient?: boolean;
};

const modes = /(?:^| )(lắng nghe|nghe|tâm sự|trút bầu tâm sự|chia sẻ|kể|an ủi|động viên|vỗ về|lời khuyên|khuyên|góp ý|tư vấn|gợi ý|giải pháp|hướng giải quyết|cách giải quyết|nên làm gì)(?= |$)/gu;
const desire = /(?:^| )(?:muốn|cần|xin|nhờ|hãy|đừng|giúp|cứ|mong|chỉ|thôi|nên)(?= |$)/u;
const deny = /(?:^| )(?:đừng|không|chưa|khỏi|chẳng)(?! chỉ(?: |$))(?= |$)/u;
const old = /(?:^| )(?:trước đây|lúc trước|trước kia|hồi đó|hồi trước|lúc nãy|ban đầu|đã từng)(?= |$)/u;
const otherTask = /(?:^| )(?:nghe (?:nhạc|máy|điện thoại|podcast|tên)|chia sẻ (?:vị trí|bài|ảnh|video|mã|liên kết)|kể (?:chuyện cười|truyện)|tư vấn (?:thuốc|luật)|gợi ý (?:quán|món)|nhắn tin|đăng bài)(?= |$)/u;

function inClause({text:part, speaker, person}: Speech): SupportRequest | undefined {
  if (old.test(part) || otherTask.test(part)) return;
  const hits = [...part.matchAll(modes)];
  if (!hits.length) return;
  const last = hits[hits.length - 1];
  const word = last[1];
  const mode = /an ủi|động viên|vỗ về/.test(word) ? "comfort"
    : /^(?:lắng nghe|nghe|tâm sự|trút bầu tâm sự|chia sẻ|kể)$/.test(word) ? "listen" : "advice";
  const before = part.slice(0,last.index);
  // “Không ngủ được nên muốn xin lời khuyên” phủ định tình trạng,
  // còn “chưa muốn nghe lời khuyên” phủ định chính yêu cầu.
  const scope = before.split(/ (?:nên|vì thế|do đó|rồi|và|giờ|chỉ muốn) /u).at(-1)!;
  // Phủ định kép cùng một yêu cầu không phải từ chối yêu cầu đó.
  // Không xóa phủ định triệu chứng, người khác hay phần sau yêu cầu.
  const polarity = scope.replace(/(?:^| )(?:(?:không|chẳng) phải (?:là )?(?:không|chẳng) )/gu, " ");
  const negative = deny.test(polarity);
  if (word === "nghe" && /(?:muốn|cần|xin) nghe(?: |$)/u.test(part)) return;
  if (mode === "listen" && /(?:muốn|cần|xin) (?:bạn|lomi) (?:kể|chia sẻ)(?: |$)/u.test(part)) return;
  if (!desire.test(part) && !negative) return;
  if (negative && mode !== "advice") return;
  // Từ chối được khuyên không có nghĩa người nói muốn nghe giải pháp.
  // “Muốn khuyên” là người cho, “muốn được khuyên” là người nhận.
  // Chỉ dùng bằng chứng rõ khi chuyển hướng khỏi mạch đang kể.
  const recipient = !negative && (
    /(?:^| )(?:được|muốn bạn|cần bạn|nhờ bạn|muốn lomi|cần lomi|nhờ lomi)$/u.test(before) ||
    /^(?:lời khuyên|giải pháp|hướng giải quyết|cách giải quyết|nên làm gì)$/u.test(word)
  );
  return { recipient, mode: negative ? "listen" : mode, explicit: !negative, evidence:part, person, speaker };
}

export function supportRequest(text: string, clauses = speechClauses(text)): SupportRequest | undefined {
  if (!text || text.length > 600) return;
  let current: SupportRequest | undefined;
  for (const clause of clauses) {
    if (clause.speaker !== "other" && otherTask.test(clause.text)) return;
    const request = inClause(clause);
    if (!request) continue;
    // Sau một yêu cầu có chủ ngữ “tôi”, vế tiếp “đừng khuyên” vẫn
    // là nhu cầu của tôi, không trở thành một tiếng nói vô chủ rồi
    // bị lời người khác ở phía sau thay thế. Không kế thừa từ người khác.
    if (current?.speaker === "self" && request.speaker === "unknown") request.speaker = "self";
    // Ưu tiên nhu cầu trực tiếp của người đang chat bất kể thứ tự kể.
    if (current?.speaker === "self" && request.speaker === "other") continue;
    if (current?.speaker === "other" && request.speaker === "unknown") continue;
    if (current?.speaker === request.speaker && !request.explicit &&
        current.explicit && current.mode !== "advice") continue;
    current = request;
  }
  if (current?.speaker === "self" && clauses.some(c => c.speaker === "other")) current.mixed = true;
  return current;
}

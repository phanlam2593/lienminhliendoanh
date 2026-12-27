// Nhu cầu hỗ trợ thuộc về người nói trong từng vế. Không gán lời
// trích dẫn, mong muốn của người thân hay chuyện cũ cho người đang chat.
export type SupportRequest = {
  mode: "listen" | "advice" | "comfort";
  evidence: string;
  person?: string;
  explicit: boolean;
};

const roles = /(?:^| )((?:bạn thân|bạn gái|bạn trai|người yêu|đồng nghiệp|em gái|em trai|anh trai|chị gái|chồng|vợ|mẹ|bố|ba|chị|anh|em|bạn|con)(?: của)? (?:mình|tôi|tớ|tui|em|anh|chị)|em gái|em trai|anh trai|chị gái|bạn thân|người yêu|đồng nghiệp)(?= |$)/u;
const modes = /(?:^| )(lắng nghe|nghe|tâm sự|trút bầu tâm sự|chia sẻ|kể|an ủi|động viên|vỗ về|lời khuyên|khuyên|góp ý|tư vấn|gợi ý|giải pháp|hướng giải quyết|cách giải quyết|nên làm gì)(?= |$)/gu;
const desire = /(?:^| )(?:muốn|cần|xin|nhờ|hãy|đừng|giúp|cứ|mong|chỉ|thôi|nên)(?= |$)/u;
const deny = /(?:^| )(?:đừng|không|chưa|khỏi|chẳng)(?! chỉ(?: |$))(?= |$)/u;
const old = /(?:^| )(?:trước đây|lúc trước|trước kia|hồi đó|hồi trước|lúc nãy|ban đầu|đã từng)(?= |$)/u;
const otherTask = /(?:^| )(?:nghe (?:nhạc|máy|điện thoại|podcast|tên)|chia sẻ (?:vị trí|bài|ảnh|video|mã|liên kết)|kể (?:chuyện cười|truyện)|tư vấn (?:thuốc|luật)|gợi ý (?:quán|món)|nhắn tin|đăng bài)(?= |$)/u;

function inClause(part: string): SupportRequest | undefined {
  if (old.test(part) || otherTask.test(part)) return;
  const hits = [...part.matchAll(modes)];
  if (!hits.length) return;
  const owner = part.match(roles);
  const first = hits[0].index!;
  const recipient = owner && (owner.index! < first || /(?:^| )là $/.test(part.slice(0,owner.index! + 1)))
    ? owner[1].replace(/(?: của)? (?:mình|tôi|tớ|tui|em|anh|chị)$/, "") : undefined;
  if (owner && !recipient) return;
  const last = hits[hits.length - 1];
  const word = last[1];
  const mode = /an ủi|động viên|vỗ về/.test(word) ? "comfort"
    : /^(?:lắng nghe|nghe|tâm sự|trút bầu tâm sự|chia sẻ|kể)$/.test(word) ? "listen" : "advice";
  const before = part.slice(0,last.index);
  // “Không ngủ được nên muốn xin lời khuyên” phủ định tình trạng,
  // còn “chưa muốn nghe lời khuyên” phủ định chính yêu cầu.
  const scope = before.split(/ (?:nên|vì thế|do đó|rồi|và|giờ|chỉ muốn) /u).at(-1)!;
  const negative = deny.test(scope);
  if (word === "nghe" && /(?:muốn|cần|xin) nghe(?: |$)/u.test(part)) return;
  if (mode === "listen" && /(?:muốn|cần|xin) (?:bạn|lomi) (?:kể|chia sẻ)(?: |$)/u.test(part)) return;
  if (!desire.test(part) && !negative) return;
  if (negative && mode !== "advice") return;
  // Từ chối được khuyên không có nghĩa người nói muốn nghe giải pháp.
  return { mode: negative ? "listen" : mode, explicit: !negative, evidence:part, person:recipient };
}

export function supportRequest(text: string): SupportRequest | undefined {
  const clean = text.normalize("NFC").toLowerCase().replace(/[“"][^”"]*[”"]/gu, " ");
  if (!clean || clean.length > 600 || otherTask.test(clean.replace(/[^\p{L}]+/gu, " "))) return;
  let current: SupportRequest | undefined;
  const clauses = clean.split(/[,;.!?…]+|\s+(?:nhưng|còn bây giờ|giờ thì|mà là|tuy nhiên)\s+/u);
  for (const clause of clauses) {
    const part = clause.replace(/\s+/g," ").trim();
    const request = inClause(part);
    if (!request) continue;
    // Một vế chỉ loại trừ lời khuyên không phủ định yêu cầu an ủi.
    if (!request.explicit && current?.explicit && current.mode !== "advice") continue;
    current = request;
  }
  return current;
}

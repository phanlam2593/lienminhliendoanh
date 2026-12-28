// Tách tiếng nói trực tiếp khỏi lời dẫn. Chỉ dùng cho việc xác định
// người yêu cầu, luôn kiểm tra an toàn trên nguyên văn.
export type Speech = { text: string; speaker: "self" | "other" | "unknown"; person?: string };

const roles = /(?:^| )((?:bạn thân|bạn gái|bạn trai|người yêu|đồng nghiệp|em gái|em trai|anh trai|chị gái|chồng|vợ|mẹ|bố|ba|chị|anh|em|bạn|con)(?: của)? (?:mình|tôi|tớ|tui|em|anh|chị)|em gái|em trai|anh trai|chị gái|bạn thân|người yêu|đồng nghiệp)(?= |$)/u;
const self = /^(?:thì |riêng |bản thân |còn |giờ |bây giờ )*(?:tôi|mình|tớ|tui|em|anh|chị)(?= |$)/u;
const report = /(?:^| )(?:nói|bảo|nhắn|viết|kể|tâm sự|chia sẻ)(?: với \S+)?(?: rằng| là)?[: ]*$/u;
// Liên từ chỉ mở vế mới khi phía sau có chủ ngữ rõ ràng. Không tách
// “muốn kể và chia sẻ”, hay liên từ nằm trong lời trích đã được che.
const subjectLead = "(?:(?:riêng|bản thân) )?(?:tôi|mình|tớ|tui|em|anh|chị|" +
  "(?:bạn thân|bạn gái|bạn trai|người yêu|đồng nghiệp|em gái|em trai|anh trai|chị gái|chồng|vợ|mẹ|bố|ba|con)(?: của)? (?:mình|tôi|tớ|tui|em|anh|chị))(?= |$)";
const speakerBoundary = new RegExp("\\s+(?:và|còn(?: riêng| bản thân| bên kia)?|trong khi(?: đó)?|giờ|bây giờ)\\s+(?=" + subjectLead + ")", "u");

export function speechClauses(raw: string): Speech[] {
  if (raw.length > 600) return [];
  const text = raw.normalize("NFC").toLowerCase().split("\u0000").join(" ");
  const quotes: string[] = [];
  // Dấu phẩy và liên từ trong lời trích không mở vế của người dùng.
  const masked = text.replace(/[“"][^”"]*[”"]/gu, quote => {
    quotes.push(quote.slice(1,-1));
    return " \u0000 ";
  });
  const parts = masked.split(/[,;.!?…]+|\s+(?:nhưng|còn bây giờ|giờ thì|mà là|tuy nhiên|mặc dù|dù|còn(?= (?:tôi|mình|tớ|tui|riêng|anh|chị|em|mẹ|bố|ba|bạn|đồng nghiệp|người yêu) ))\s+/u)
    .flatMap(part => part.split(speakerBoundary));
  const out: Speech[] = [];
  for (const part of parts) {
    const pieces = part.split("\u0000");
    const plain = pieces.join(" ").replace(/\s+/gu," ").trim();
    const owner = plain.match(roles);
    const person = owner?.[1].replace(/(?: của)? (?:mình|tôi|tớ|tui|em|anh|chị)$/, "");
    for (const prefix of pieces.slice(0,-1)) {
      const quote = quotes.shift();
      if (quote && person && owner && report.test(prefix.trim()) && prefix.includes(owner[1])) {
        out.push({text:quote.replace(/[^\p{L}\d]+/gu," ").trim(), speaker:"other", person});
      }
    }
    if (!plain) continue;
    if (person && owner) {
      const before = plain.slice(0,owner.index).trim();
      // “Tôi cần giúp mẹ tôi” không phải lời yêu cầu của mẹ.
      if (self.test(before) && !before.endsWith(" là")) continue;
      out.push({text:plain, speaker:"other", person});
    } else {
      out.push({text:plain, speaker:self.test(plain) ? "self" : "unknown"});
    }
  }
  return out;
}

// Khi hai người cùng xuất hiện, câu hỏi trực tiếp có thể đứng trước
// hoặc sau lời dẫn. Không đoán nếu có nhiều yêu cầu trực tiếp.
export function directQuestion(parts: Speech[]) {
  if (!parts.some(part => part.speaker === "other")) return;
  const questions = parts.flatMap(({text, speaker}) => {
    if (speaker === "other") return [];
    const ask = /^(?:riêng |còn )?(?:cho (?:mình|tôi|em|anh|chị|tớ|tui) hỏi|(?:mình|tôi|em|anh|chị|tớ|tui) (?:thì )?(?:chỉ )?(?:muốn|cần|xin) hỏi)(?: là)?[: ]+(.+)$/u.exec(text);
    return ask ? [ask[1]] : [];
  });
  if (questions.length === 1) return questions[0];
}

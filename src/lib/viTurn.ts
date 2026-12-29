import { directQuestion, speechClauses } from "./viSpeaker";
import { supportRequest } from "./viSupport";
import { resolveReference, resolveSelection } from "./viReference";
import { parseVi, type Frame } from "./lomiParse";
import type { Layer } from "./lomiRouter";
import { readVi, routeVi, type Route } from "./viCore";
import { focusOf } from "./viAnalyze";

export type TurnContext = {
  layer: Layer;
  item?: string;
  choices?: string[];
  selected?: number;
  selectedItems?: number[];
  listening?: boolean;
  heartTheme?: string;
  /** Có mạch quan hệ / câu chuyện chuyên biệt cần giữ dữ kiện riêng. */
  specialized?: boolean;
  subject?: string;
  risk?: boolean;
};

function repairOf(text: string) {
  const n = text.normalize("NFC").trim();
  const fronted = /^thay vì\s+([^,;]+)[,;]\s*(.+)/iu.exec(n);
  if (fronted) return { accepted: fronted[2], rejected: fronted[1] };
  const contrast = n.split(/\s+(?:chứ không phải|thay vì)\s+/iu);
  if (contrast.length === 2) return { accepted: contrast[0], rejected: contrast[1] };
  const denied = /(?:^|[,; ]+)(?:không|chẳng|đâu) phải\s+(.+?)[,; ]+mà(?: là)?\s+(.+)/iu.exec(n);
  if (denied) {
    const lead = speechClauses(n.slice(0,denied.index).trim());
    const owner = lead.at(-1);
    return { accepted: denied[2], rejected: denied[1],
      owner: owner?.speaker === "other" && n.toLowerCase().startsWith(owner.text) ? owner : undefined };
  }
  const correction = /^(?:à[, ]+)?(?:ý (?:tôi|mình|anh|em|chị|tớ|tui) là|(?:mình |em |tôi )?(?:nói|ghi|chọn) nhầm)[,;: ]+(.+)/iu.exec(n);
  if (correction) return { accepted: correction[1] };
}

// ViDoc được lưu theo chữ. Ngữ cảnh và cách hiểu chỉ sống trong một lượt,
// không được ghi vào cache dùng chung giữa người dùng hoặc các cuộc trò chuyện.
export function understandTurn(original: string, text: string, grammar: Frame, prior?: TurnContext, switched = false) {
  const previous = switched ? undefined : prior;
  const doc = readVi(text);
  const whole = original === text ? doc : readVi(original);
  const repair = repairOf(text);
  const focus = focusOf(text);
  const accepted = repair?.accepted ?? doc.text;
  const speech = speechClauses(accepted);
  // “Mẹ tôi không phải muốn X mà muốn Y” lược chủ ngữ ở vế Y.
  // Chủ ngữ mới nêu tường minh luôn thắng chủ ngữ thừa kế.
  if (repair?.owner && speech[0]?.speaker === "unknown" &&
      /^(?:chỉ |rất )?(?:muốn|cần|mong|xin|nhờ) /u.test(speech[0].text)) {
    speech[0] = {...repair.owner, text:speech[0].text};
  }
  const question = directQuestion(speech);
  const support = question ? supportRequest(question) : supportRequest(accepted, speech);
  // Chỉ thu hẹp khi có bằng chứng đổi người. Câu đơn vẫn giữ dữ kiện
  // và các tín hiệu thuộc lĩnh vực khác trong nguyên văn.
  const scopedRequest = support?.mixed &&
    !doc.sig.app() && !doc.sig.med() && !doc.sig.tarot() && !doc.sig.search() &&
    !doc.sig.biz() && !doc.sig.cook() && !doc.sig.bodyPart();
  const active = question ?? (scopedRequest ? support.evidence : repair?.accepted ?? focus?.text ?? text);
  const main = active === text ? doc : readVi(active);
  const scoped = main === doc ? grammar : parseVi(main.text);
  const selected = previous?.selected;
  const cursor = selected !== undefined && selected >= 0 ? selected : undefined;
  const size = previous?.choices?.length ?? 0;
  // Chỉ tách lựa chọn khi có đúng một vế của người dùng và
  // các vế còn lại đều có chủ thể khác. Giữ nguyên văn cho cổng an toàn.
  const own = speech.filter(c => c.speaker !== "other");
  const choiceText = previous?.layer === "faq" && !question && !repair &&
    speech.length > 1 && own.length === 1 && own[0].speaker === "self" &&
    /(?:^| )(?:chọn|xem|lấy|hỏi)(?= |$)/u.test(own[0].text)
    ? own[0].text : active;
  const selection = previous?.layer === "faq" ? resolveSelection(choiceText, size, cursor, previous.selectedItems) : undefined;
  const reference = selection === "ask" ? "ask" as const : selection ? undefined : resolveReference(choiceText, size, cursor);
  let scores: Route | undefined;
  const subject = scoped.subjectText ?? (scoped.subject === "none" ? previous?.subject : scoped.subject);
  return {
    original, whole, doc, main, grammar, previous, switched, repair, selection, reference, focus,
    speech, question, support, subject, subjectKind: scoped.subject, object: scoped.pred?.obj, intent: scoped.act,
    negation: { word: scoped.negWord, denied: scoped.neg, rejected: repair?.rejected ?? focus?.negated },
    facts: { time: scoped.time, predicate: scoped.pred, concepts: main.concepts },
    get item() {
      if (Array.isArray(selection)) return selection.length === 1 ? previous?.choices?.[selection[0]] : undefined;
      if (typeof reference === "number") return previous?.choices?.[reference];
      if (reference === "ask") return;
      return main.sig.faq() ?? (scoped.pred?.obj || (scoped.act === "fragment" ? previous?.item : undefined));
    },
    get emotion() {
      return { feeling: main.sig.feeling() && !main.sig.notDistress(), ironic: main.sig.ironic(),
        theme: main.sig.heart(),
        // Phủ định lời khuyên là một yêu cầu về cách trò chuyện.
        mode: !repair && focus?.why === "neg" && doc.sig.support() === "listen"
          ? "listen" : main.sig.support() };
    },
    get social() { return main.sig.social(); },
    get route() { return scores ??= routeVi(main); },
  };
}
export type ViTurn = ReturnType<typeof understandTurn>;

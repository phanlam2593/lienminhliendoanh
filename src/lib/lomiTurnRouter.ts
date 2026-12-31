import { faqNearest } from "./lomiFaqSem";
import { looksLikeQuestion } from "./lomiChat";
import { isAskLike } from "./lomiSense";
import { healthishAsk } from "./lomiTriage";
import { VN } from "./viMatch";
import { exactFaq, faqChoice, matchFaqList, specificFaq, faqNeedOk, matchFaq, numFactHit, type Faq } from "./lomiFaq";
import { selectIntent, type Candidate, type Layer } from "./lomiRouter";
import type { SupportRequest } from "./viSupport";
import type { ViTurn } from "./viTurn";

// Chỉ tạo dữ liệu. Không sinh lời đáp, ghi lịch sử hay rút bài trong lúc đề cử.
type Action =
  | { kind: "faq"; faq: Faq; choices?: string[] }
  | { kind: "menu"; entries: Faq[]; choices?: string[]; indexes?: number[] }
  | { kind: "clarify"; choices: string[] }
  | { kind: "support"; evidence: string; mode: SupportRequest["mode"]; theme: string }
  | { kind: "other-support"; person: string; mode: SupportRequest["mode"] }
  | { kind: "listen" | "phatic" | "greet" | "legacy" };

// Đồng thuận giữa bộ so khớp FAQ và bằng chứng về thao tác trong app.
// Không lấy lại vế đã bị bác bỏ hoặc chủ đề trước ranh giới.
function nearestQuestion(turn: ViTurn) {
  const {main, whole} = turn;
  const length = main.bare.split(" ").length;
  if (length < 4 || length > 30 || !(looksLikeQuestion(main.text) || isAskLike(main.text))) return;
  const ct = main.sig.classification();
  if (!ct || (ct.p >= .5 && ["health","safety","heart"].includes(ct.label)) ||
      main.sig.bodyPart() || healthishAsk(main.text)) return;
  const app = main.sig.app() || (ct.label === "faq" && ct.p >= .4);
  const best = faqNearest(main.text);
  if (best && faqNeedOk(best.f.id, main.text)) {
    const margin = best.score - best.second;
    if ((app && best.score >= .6 && margin >= .25) || (best.score >= .75 && margin >= .4))
      return matchFaq(main.text) ?? best.f;
  }
  if (!["food","biz"].includes(ct.label)) return;
  const docs = main === whole || turn.switched || turn.question || turn.repair || turn.negation.rejected ? [main] : [main, whole];
  for (const d of docs) {
    if (!d.sig.app() || numFactHit(d.text) ||
        VN(/\b(rồi|với lại|xong) (chỉ|cho|giúp|hỏi|tìm|nói)\b/).test(" " + d.bare + " ")) continue;
    const nearest = d === main ? best : faqNearest(d.text);
    if (nearest && nearest.score >= .25 && d.sig.faq() === nearest.f.id) return nearest.f;
  }
}

export function nominateTurn(turn: ViTurn, busy: boolean, opening = !turn.previous) {
  const candidates: Candidate<Action>[] = [];
  const { previous, main, doc, reference } = turn;
  const offer = (layer: Layer, intent: string, confidence: number, payload: Action, evidence = main.text) =>
    candidates.push({ layer, intent, confidence, payload, evidence, clause: "main" });

  const menu = previous?.choices;
  if (previous?.layer === "faq" && menu?.length) {
    const subset = turn.selection;
    if (Array.isArray(subset)) {
      const entries = subset.map(i=>exactFaq(menu[i]));
      if (entries.every((f): f is Faq => !!f)) {
        const payload: Action = entries.length === 1
          ? {kind:"faq", faq:entries[0], choices:menu}
          : {kind:"menu", entries, choices:menu, indexes:subset};
        offer("faq", "select-options", 1, payload);
      } else offer("askback", "unresolved-options", .99, {kind:"clarify", choices:menu});
    }
    const option = Array.isArray(subset) ? null : typeof reference === "number" ? exactFaq(turn.item!)
      : reference === "ask" ? "ask" : previous?.selected === undefined ? faqChoice(main.text, menu) : null;
    if (option === "ask") offer("askback", "clarify-option", .99, {kind:"clarify", choices:menu});
    else if (option) offer("faq", "select-option", 1, {kind:"faq", faq:option, choices:menu});
  }
  const open = !busy || previous?.layer === "faq";
  if (open) {
    const entries = matchFaqList(turn.repair || turn.question ? main.text : doc.text);
    if (entries) offer("faq", "multiple", .99, {kind:"menu", entries}, doc.text);
    const specific = specificFaq(main.text);
    if (specific) offer("faq", "specific", .98, {kind:"faq", faq:specific});
  }
  if (!busy && opening && !candidates.length) {
    const nearest = nearestQuestion(turn);
    if (nearest) offer("faq","nearest",.96,{kind:"faq",faq:nearest});
  }
  const exact = exactFaq(main.text) ?? (!turn.repair && !turn.question && !turn.switched ? exactFaq(turn.original) : undefined);
  if (exact)
    offer("faq", "exact", 1, {kind:"faq", faq:exact});

  // Các mảng còn lại giữ bộ xử lý riêng. Bằng chứng mạnh ở vế chính
  // phải chặn được phản hồi xã giao lạc đề.
  const { top, score } = turn.route;
  for (const layer of ["health", "biz", "food", "tarot"] as const) {
    if (!score[layer] || (layer === "food" && main.sig.notPlace() && !main.sig.cook())) continue;
    // Một thao tác đã xác định đáng tin hơn tên đối tượng (quán, món).
    const strong = layer === "health" || layer === "tarot" ? .94 : .87;
    const confidence = layer === top && score[layer] >= 4 ? strong : Math.min(.7, score[layer] / 10);
    offer(layer, "delegate", confidence, {kind:"legacy"});
  }

  if (open || previous?.layer === "heart") {
    const emotion = turn.emotion;
    const other = turn.subjectKind === "third" || turn.subjectKind === "pet" || main.sig.other();
    const request = turn.support;
    const theme = previous?.heartTheme;
    const personal = !main.sig.app() && !main.sig.biz() && !main.sig.med() &&
      !main.sig.bodyPart() && !main.sig.search() && !main.sig.tarot() && !main.sig.cook();
    if (personal && request?.person && request.explicit && (request.mode === "listen" || request.recipient)) {
      offer("heart", "other-" + request.mode, .97, {kind:"other-support",person:request.person, mode:request.mode}, request.evidence);
    } else if (personal && !other && !request?.person) {
      const changed = theme && emotion.theme && theme !== emotion.theme && !["sad","tired","lonely","anxiety","overthink"].includes(emotion.theme);
      // Lời xin góp ý rõ ràng là bằng chứng ở lượt này, kể cả khi
      // lượt trước chưa bật chế độ nghe. Không để lời dẫn của người khác
      // giành quyền trả lời chỉ vì trạng thái cũ thiếu cờ listening.
      if (opening && !previous && request?.direct &&
          (request.mode!=="advice" || turn.speech.every(c=>c.text===request.evidence || /^(?:lomi|bạn)(?: ơi)?$/u.test(c.text)))) {
        if(request.mode==="listen") offer("heart","listen",.97,{kind:"listen"},request.evidence);
        else offer("heart","opening-support",.97,{kind:"support",mode:request.mode,
          theme:emotion.theme || "open",evidence:request.mixed ? request.evidence : turn.main.text},request.evidence);
      } else if (request && theme && !changed && !theme.startsWith("ev:") &&
          (request.mode === "listen" ||
           (request.mode === "comfort" && request.recipient && !previous.specialized) ||
           (request.mode === "advice" && (previous.listening || (request.explicit && !previous.specialized))))) {
        offer("heart", "support-mode", .97, {kind:"support", mode:request.mode, theme, evidence:request.mixed || request.mode === "comfort" ? request.evidence : turn.main.text}, request.evidence);
      } else if (emotion.mode === "listen" && request?.mode !== "advice")
        offer("heart", "listen", .94, {kind:"listen"});
    }
    if (turn.intent === "greet" && !turn.grammar.multi && !turn.object && !busy && !top &&
        !turn.negation.denied && !emotion.mode && !previous?.listening)
      offer("chat", "greet", .82, {kind:"greet"});
    if (turn.social && !emotion.feeling && !main.sig.app() && !other)
      offer("chat", "phatic", .85, {kind:"phatic"});
  }
  return candidates;
}

export function decideTurn(turn: ViTurn, busy: boolean, danger: boolean, opening = !turn.previous) {
  // Không bỏ qua rủi ro ở vế khác khi sửa ý.
  if (danger || turn.previous?.risk) return;
  for (const {sig} of new Set([turn.whole, turn.doc, turn.main])) {
    if (sig.crisis() || sig.red() || sig.harm() || sig.violence() || sig.stalked() || sig.selfEnd()) return;
  }
  const nominations = nominateTurn(turn, busy, opening);
  const verdict = selectIntent(nominations);
  if (verdict.askBack) {
    const layers = new Set(nominations.filter(c => c.confidence >= .75).map(c => c.layer));
    if (layers.size === 2 && layers.has("faq") && layers.has("heart")) return {kind:"conflict"} as const;
    return;
  }
  return verdict.winner?.payload;
}

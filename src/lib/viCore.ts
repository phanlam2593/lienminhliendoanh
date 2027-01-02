// ─────────────────────────────────────────────────────────────────────────────────────────────
// viCore — LÕI HIỂU TIẾNG VIỆT của Lomi (02/12, bước 1–2 của engine; AI tắt).
//
// Trước đây mỗi lớp tự đọc lại câu theo cách riêng (normalizeVi, normStrict, expandTeen, senseCanon, n0 của viAnalyze,
// fuzzyNorm…), nên sửa chỗ này hay lòi lỗi chỗ khác. Lõi này:
//   1. preFixVi  — sửa lỗi gõ / tiếng địa phương / viết tắt trên câu GỐC (chuyển nguyên từ AiAssistant.send, không đổi hành vi)
//   2. readVi    — đọc câu MỘT LẦN thành một bảng phân tích (ViDoc): các dạng chữ + khái niệm + tín hiệu khung câu,
//                  tính lười và nhớ lại theo câu, các lớp dùng chung thay vì tự đọc lại
//   3. routeVi   — CHẤM ĐIỂM từng mảng (an toàn, sức khoẻ, tâm sự, món ăn / tìm quán, kinh doanh, app, Tarot) theo BẰNG CHỨNG,
//                  không theo thứ tự nhánh nào khớp trước. Có danh sách bằng chứng để biết vì sao chọn.
// Chuỗi nhánh cũ trong send() vẫn chạy; cửa ra (localReply) dùng routeVi để sửa câu đáp lạc mảng (xem AiAssistant).
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { normalizeVi, matchFaq } from "@/lib/lomiFaq";
import { VN } from "@/lib/viMatch";
import { senseCanon } from "@/lib/lomiSense";
import { expandTeen, crisisReply, phaticAsk } from "@/lib/lomiChat";
import { conceptsIn, conceptsAsserted, unslang, type Concept } from "@/lib/viLexicon";
import {
  appIntent, bizAct, bodyComplaint, notDistress, notPlaceSeek, escapeWish, feelingStory, ironic, otherOwner, reportOther,
  selfEndFrame, stalkedNow, violenceNow, workerAt,
} from "@/lib/viAnalyze";
import { findMedTopicId } from "@/lib/lomiMed";
import { analyzeBody, redFlagsIn } from "@/lib/lomiSymptoms";
import { detectDish, detectSearch } from "@/lib/lomiSearch";
import { isCookAsk } from "@/lib/lomiCook";
import { detectTarot } from "@/lib/tarot";
import { classTop, type ClassLabel } from "@/lib/lomiClassify";
const CLASS_DOMAIN: Partial<Record<ClassLabel, Domain>> = { health: "health", heart: "heart", food: "food", biz: "biz", faq: "app", tarot: "tarot" };
import { looksLikeBizQuestion, ownerBizAsk } from "@/lib/bizAdvisor";
import { heartThemeOf, supportMode } from "@/lib/lomiHeart";
import { vitalAsk } from "@/lib/lomiVitals";
import { harmOf } from "@/lib/lomiSafety";

// ── 1. sửa câu gốc ──────────────────────────────────────────────────────────────────────────
/** Sửa cách gõ hay gặp TRƯỚC khi đoán dấu / đọc câu (chuyển từ AiAssistant.send 02/12 — giữ nguyên từng luật và ghi chú gốc). */
export function preFixVi(typed: string): string {
  return unslang(typed.normalize("NFC")) // 06/12 (vòng 4): tiếng lóng + từ địa phương (viLexicon.SLANG / DIALECT) — sửa ngay từ đầu để mọi lớp đọc chung
    .replace(/(^|[^\p{L}])(?:vit|vtm)\.?\s*(c|d|a|e|k|b\d{0,2})(?![\p{L}])/giu, "$1vitamin $2")
    // "cf" = cà phê; "u cafe / u thuoc" = uống (viết tắt) — để bộ đoán dấu không đoán thành "cf chiếu cố"
    .replace(/(^|[^\p{L}])cf(?![\p{L}])/giu, "$1cà phê")
    // 05/12 (bộ APP-181–200): "đổi mk / quên mk / mk là gì" = mật khẩu (mk một mình thường là "mình"); "tắt onl" = online
    .replace(/(^|[^\p{L}])(doi|đổi|quen|quên|nhap|nhập|lay lai|lấy lại|sai|reset|dat|đặt) (mk|pass|pw)(?![\p{L}])/giu, "$1$2 mật khẩu")
    .replace(/(^|[^\p{L}])onl(?![\p{L}])/giu, "$1online")
    .replace(/(^|[^\p{L}])u\s+(?=(?:cafe|cà phê|nuoc|nước|thuoc|thuốc|sua|sữa|tra|trà|bia|ruou|rượu|vitamin)(?![\p{L}]))/giu, "$1uống ")
    // 31/10 (list 7): tiếng miền Trung / lóng hay gặp — "làm răng" = làm sao, "quán ni" = quán này, "chi" = gì, "chừ" = giờ, "khum" = không
    .replace(/(^|[^\p{L}])(quán|bữa|lá bài|lá|cái|chủ quán|người|bài|chỗ|thuốc) ni(?![\p{L}])/giu, "$1$2 này")
    .replace(/(^|[^\p{L}])(nói|làm|có|ăn|uống|hỏi|là) chi(?![\p{L}])/giu, "$1$2 gì")
    .replace(/(^|[^\p{L}])chừ(?![\p{L}])/giu, "$1giờ")
    .replace(/(^|[^\p{L}])(quán|chỗ|nơi) mô(?![\p{L}])/giu, "$1$2 nào")
    .replace(/(^|[^\p{L}])(khum|hổng|hem)(?![\p{L}])/giu, "$1không")
    .replace(/(^|[^\p{L}])dzậy(?![\p{L}])/giu, "$1vậy")
    // 04/11 (câu thật của người dùng): "mới mổi" gõ sót = mới mổ; "có … j?" cuối câu = có … không ("có bệnh gì cần kiêng rượu bia j?")
    .replace(/(^|[^\p{L}])(mới|vừa|sau khi|sau) mổi(?![\p{L}])/giu, "$1$2 mổ")
    // 04/11: "ăn gì bổ máu" = thiếu máu nên ăn gì; "dạ dày / bao tử có nên ăn X" (không nói bị gì) = đau dạ dày
    .replace(/^(\s*)(?:ăn gì (?:để |cho )?bổ máu|bổ máu (?:nên )?ăn gì|món (?:gì|nào) bổ máu|thực phẩm (?:gì|nào) bổ máu)\s*([?.!]*)\s*$/iu, "$1thiếu máu nên ăn gì$2")
    .replace(/^(\s*)(dạ dày|bao tử)\s+(có nên |nên |có được |được |)(ăn|uống)\s/iu, "$1đau $2 $3$4 ")
    // 04/11: "mẹ tôi hay nóng giận / nóng tính" = hay nổi giận (không phải "nóng" thân nhiệt hay "nóng trong")
    .replace(/(^|[^\p{L}])(hay|dễ|rất|bị|cứ|lại|thường)\s+(nóng giận|nóng tính|nóng nảy)(?![\p{L}])/giu, "$1$2 nổi giận")
    // "tỏi có hạ huyết áp không" = làm GIẢM huyết áp cao (không phải bệnh huyết áp thấp — "bị hạ huyết áp")
    .replace(/(^|[^\p{L}])(có|giúp|làm|để|sẽ)\s+hạ\s+huyết áp(?!\s*thấp)/giu, "$1$2 hạ huyết áp cao")
    .replace(/^(\s*có\s.+?)\s+(j|z)\s*([?.!]*)\s*$/iu, "$1 không$3")
    // 04/11 (Kir: "Ho có ăn tôm đc k?" bị đáp chưa có kiến thức): "ho" (không dấu, khác "họ") ĐẦU CÂU / đầu vế đứng trước
    //   từ hỏi chuyện ăn uống, kiêng cữ, lây… là đang bị ho → "bị ho …" để thẻ Ho và mẹo dân gian về ho nhận ra.
    .replace(/(^|[.,!?;]\s*)ho\s+(?=(?:có|nên|kiêng|cữ|uống|ăn|thì|phải|được|đc|lây|bao lâu|mấy|ngậm|hút|tắm|khan|đờm|đàm|kéo dài|nhiều|hoài|quá|mãi|suốt|dai dẳng|lâu|về đêm|ban đêm|khi nào)(?![\p{L}]))/giu, "$1bị ho ")
    // 01/11 (hiểu câu vòng 3): "rứa" = vậy, "răng mà / răng lại" ở đầu câu = sao mà, "bị chi / thuốc chi" = bị gì,
    //   "lm j" = làm gì; "hong / hông / hok / hơm" ĐỨNG CUỐI câu là từ hỏi = không (trừ "đau họng", "viêm họng" gõ không dấu)
    // 01/11 (vòng 5): "có răng không" = có sao không, "mần răng / mần chi" = làm sao / làm gì, "đặng không" = được không
    .replace(/(^|[^\p{L}])(có|bị) răng (không|hông|ko|k)(?![\p{L}])/giu, "$1$2 sao $3")
    .replace(/(^|[^\p{L}])mần (răng|chi|gì)(?![\p{L}])/giu, (_m, a, b) => `${a}làm ${b === "răng" ? "sao" : "gì"}`)
    .replace(/(^|[^\p{L}])đặng (không|hông|ko|k|hem|chưa)(?![\p{L}])/giu, "$1được $2")
    // thành ngữ cảm xúc — không phải triệu chứng: "sốt ruột" = lo, "đau lòng" = buồn, "vết thương lòng" = nỗi buồn trong lòng
    .replace(/(^|[^\p{L}])(sốt ruột|nôn nóng|bồn chồn sốt ruột)(?![\p{L}])/giu, "$1lo lắng")
    // 01/11 (vòng 12): đại từ sở hữu chen giữa BỘ PHẬN CƠ THỂ và triệu chứng ("tim tôi đập nhanh", "dạ dày tôi khó chịu", "mắt tôi bị đỏ")
    //   → "tôi tim đập nhanh"… để các lớp nhận đúng cụm triệu chứng, vẫn giữ người nói là chủ thể
.replace(/^(\s*)bụng\s+(tôi|tui|mình|em|anh|chị)\s+(đói|sôi|cồn cào)(?![\p{L}])/iu, "$1$2 $3 bụng")
    // (gõ không dấu: chỉ cụm chắc nghĩa "tim … dap" — "tim em dap loan nhip" — để không dấu hiểu giống có dấu)
    .replace(/^(\s*)tim\s+(toi|tui|minh|em|anh|chi)\s+(dap)(?![\p{L}])/iu, "$1$2 tim $3")
    .replace(/^(\s*)(tim|mắt|bụng|dạ dày|bao tử|đầu|lưng|răng|họng|cổ họng|ngực|chân|tay|da|mặt|vai|gối|đầu gối|khớp|mũi|tai|cổ)\s+(tôi|tui|mình|em|anh|chị|của tôi|của tui|của mình)\s+(?=(?:bị|cứ|hay|đang|lại|thấy|đập|đau|nhức|khó chịu|ngứa|sưng|đỏ|chảy|nóng|lạnh|tê|mỏi|ù|nghẹt|rát|đói|sôi|cồn cào)(?![\p{L}]))/iu, (_m, sp, part, pron) => `${sp}${pron.replace(/^của\s+/u, "")} ${part} `)
    // 01/11 (vòng 25): "k / ko / kh / hk" ĐỨNG GIỮA câu, ngay trước một chữ = "không" ("tài xế k tới thì sao", "tôi k biết") — đổi trước khi
    //   đọc câu để các luật viết theo "không" bắt được; "k" sau con số là nghìn ("50 k") nên giữ; "k" cuối câu là từ hỏi, các lớp đã đọc được
    .replace(/(?<![\p{L}\p{N}])(?<!\d\s?)(?:k|ko|kh|hk|khg|kg|hok)(?=\s+\p{L})/giu, "không")
    // 01/11 (vòng 24): "nhìu / nhiu" = nhiều (teen code) — đổi trước khi đọc câu để "uống nhiu nước đá có sao k" hiểu như câu có dấu
    .replace(/(^|[^\p{L}])(?:nhìu|nhiu)(?![\p{L}])/giu, "$1nhiều")
    // 01/11 (vòng 24): "nấc cụt không dứt", "ho không ngừng" — "không" ở đây tả triệu chứng kéo dài, không phải từ hỏi / phủ định
    .replace(/(^|[^\p{L}])(?:không|khong|ko|k|hông|chẳng|chả|chang|cha)\s+(?:dứt|ngừng|ngớt|dut|ngung)(?=\s*[?!.…]*\s*$|\s+(?:luôn|lun|được|dc|đc|nữa|nua|cả|ca)\b)/giu, "$1liên tục")
    .replace(/(^|[^\p{L}])đau lòng(?![\p{L}])/giu, "$1buồn")
    .replace(/(^|[^\p{L}])vết thương lòng(?![\p{L}])/giu, "$1nỗi buồn trong lòng")
    .replace(/(^|[^\p{L}])rứa(?![\p{L}])/giu, "$1vậy")
    // 01/11 (vòng 8): "tiểu đg", "đg huyết" = đường (chỉ trong hai cụm này — "e đg ăn" là "đang")
    .replace(/(^|[^\p{L}])tiểu đg(?![\p{L}])/giu, "$1tiểu đường")
    .replace(/(^|[^\p{L}])đg (huyết|máu)(?![\p{L}])/giu, "$1đường $2")
    .replace(/^(\s*)răng\s+(mà|lại|không|hông|ri)(?![\p{L}])/iu, "$1sao $2")
    .replace(/(^|[^\p{L}])(bị|thuốc|món|cái) chi(?![\p{L}])/giu, "$1$2 gì")
    .replace(/(^|[^\p{L}])lm\s+j(?![\p{L}])/giu, "$1làm gì")
    .replace(/(?<!(?:đau|viêm|rát|ngứa|khàn|sưng|dau|viem|rat|ngua|khan|sung)\s+)(?<=\s)(hong|hông|hok|hơm)(\s*(?:nhen|nha|ta|vậy)?)\s*([?!.…]*)\s*$/iu, (_m, _w, p2, p3, _o, all: string) => `${/\P{ASCII}/u.test(all.replace(/(hông|hơm)\s*\S*\s*[?!.…]*\s*$/iu, "")) ? "không" : "khong"}${p2}${p3}`);
}

// ── 2. đọc câu một lần ──────────────────────────────────────────────────────────────────────
/** Khái niệm thuộc mảng TÂM SỰ (còn lại là triệu chứng → sức khoẻ). */
const HEART_CONCEPTS = new Set([
  "lonely", "lonely2", "anxious", "sad", "sad2", "coldlove", "coldlove2", "missex", "missyou", "selfworth", "nostalgia",
  "neglect", "unheard", "escape", "trust", "selfblame", "giveup", "fading", "drained", "sarcthanks", "masking", "leftout", "futile", "abandon", "stillcheck",
]);

export type ViDoc = {
  /** câu đã sửa lỗi gõ / đoán dấu mà các lớp đọc */
  text: string;
  /** dạng chữ dùng chung (tính một lần) */
  bare: string;
  teen: string;
  canon: string;
  concepts: Concept[];
  /** tín hiệu tính lười — gọi lần đầu mới tính, lần sau dùng lại */
  sig: Sig;
};
type Sig = ReturnType<typeof makeSig>;

function memo<T>(f: () => T): () => T {
  let done = false;
  let v: T;
  return () => {
    if (!done) {
      v = f();
      done = true;
    }
    return v;
  };
}

// Vế bị GẠT ĐI ("…, không phải tìm mặt bằng kinh doanh nhé", "chứ không phải quán nhậu") không làm bằng chứng cho mảng nào.
const NEG_CLAUSE = /(^|[,;.!?]|\s)(?:chứ |mà |nhưng )?(?:không phải|chẳng phải|đâu phải|hổng phải|khong phai|chu khong phai)(?: là| la)?\s[^,;.!?]*/giu;
// Chỉ bỏ lời từ chối chủ đề khi vế sau nêu yêu cầu thay thế rõ ràng.
// Câu không nhận được mã, không ngủ được... vẫn là mô tả sự cố.
const DECLINE = /^(?:(?:mình|tôi|em|anh|chị|tui|tớ|a|e)\s+)?(?:đừng|thôi khỏi|khỏi|(?:không|ko|k|chẳng)(?: cần| muốn)?)\s+(?:chỉ|hướng dẫn|hỏi|bàn|nói|tìm|xem|bói|nhắc|tư vấn)(?!\p{L})/iu;
const REQUEST = /^(?:mà |nhưng )?(?:(?:mình|tôi|em|anh|chị|tui|tớ|a|e) )?(?:chỉ )?(?:cần|muốn|hỏi|tìm|nhờ|giúp|cho (?:(?:mình|tôi|em|anh|chị|tớ|tui|a|e) )?hỏi|hãy|bói|xem tarot|tư vấn|hướng dẫn)\s/iu;

function declinedTask(part: string): boolean {
  // “Không tìm được”, “không xem được” là báo lỗi. “Không chỉ …” có thể bổ sung ý.
  return DECLINE.test(part) && !/(?:không|ko|k|chẳng) (?:chỉ|(?:tìm|xem|nói|hỏi) (?:thấy|được|ra))(?!\p{L})/iu.test(part);
}

const COURTESY = /^(?:(?:xin )?chào(?: lomi| bạn)?|(?:lomi|bạn) ơi|(?:cảm|cám) ơn(?: lomi| bạn)?(?: nhiều)?|(?:(?:mình|em|tôi|tớ|tui|anh|chị) )?(?:xin )?nói lại cho rõ)(?: nhé| nha| ạ)?[.!]*$/iu;
const QUESTION_FRAME = /^(?:điều|cái|việc|vấn đề|chuyện) (?:mình|em|tôi|tớ|tui|anh|chị) (?:thực sự |thật sự |đang )?(?:muốn|cần) (?:hỏi|biết) là\s+/iu;

export function requestedClause(text: string): string {
  const input = text.normalize("NFC").trim();
  const parts = input.match(/^([^,;.!?]{3,120})[,;]\s*(.{5,})$/u);
  if (parts) {
    const [, first, rest] = parts;
    // "Nào có …, tôi chỉ …" khác với câu hỏi "lúc nào có …".
    if (/^(?:(?:mình|tôi|em|anh|chị|tui) )?(?:nào có|đâu có) (?:bị )?[^?]+$/iu.test(first) &&
        /^(?:mình|tôi|em|anh|chị|tui|chỉ|mà|nhưng)\s/iu.test(rest)) return rest;
  }
  // Only discard an explicit opt-out or a standalone courtesy. Unknown
  // clauses may carry constraints, symptoms or another independent question.
  if (input.length > 800) return text;
  const clauses = input.split(/\s*[,;\n]\s*(?:(?:nhưng mà|nhưng|mà|chứ)\s+)?|\s+(?:nhưng mà|nhưng|mà|chứ)\s+/iu);
  if (clauses.length < 2) return text;
  let request: string | undefined;
  let declined = false;
  for (const clause of clauses) {
    if (COURTESY.test(clause)) continue;
    const part = clause.replace(/^(?:cũng|và cũng|và)\s+/iu, "");
    if (part.length <= 120 && !/[.!?].+\p{L}/u.test(part) && declinedTask(part)) {
      declined = true;
      continue;
    }
    const focus = clause.replace(QUESTION_FRAME, "");
    if (request || focus.length < 5 || !REQUEST.test(focus)) return text;
    request = focus;
  }
  return declined && request ? request : text;
}

export function mainClause(text: string): string {
  const m = requestedClause(text).replace(NEG_CLAUSE, "$1 ").replace(/\s+/g, " ").trim();
  return m.length >= 4 ? m : text;
}

function makeSig(text0: string, canon: string) {
  // tín hiệu định tuyến đọc vế chính; tín hiệu an toàn đọc cả câu (thà thừa còn hơn sót)
  const text = mainClause(text0);
  const canonM = text === text0 ? canon : senseCanon(expandTeen(text));
  return {
    med: memo(() => findMedTopicId(text) ?? findMedTopicId(canonM) ?? null),
    faq: memo(() => matchFaq(text)?.id ?? null),
    body: memo(() => analyzeBody(text)?.sx.length ?? 0),
    red: memo(() => redFlagsIn(canon).length),
    bodyPart: memo(() => bodyComplaint(text)),
    vital: memo(() => vitalAsk(text)?.kind ?? null),
    crisis: memo(() => !!crisisReply(canon, "vi")),
    selfEnd: memo(() => selfEndFrame(text0, true)),
    violence: memo(() => violenceNow(text0)),
    stalked: memo(() => stalkedNow(text0)),
    harm: memo(() => !!harmOf(text0, null)),
    biz: memo(() => bizAct(text)),
    ownerBiz: memo(() => ownerBizAsk(text)),
    bizQ: memo(() => looksLikeBizQuestion(text)),
    worker: memo(() => workerAt(text)),
    app: memo(() => appIntent(text)),
    feeling: memo(() => feelingStory(text)),
    notDistress: memo(() => notDistress(text)),
    notPlace: memo(() => notPlaceSeek(text)),
    support: memo(() => supportMode(text)),
    social: memo(() => phaticAsk(text)),
    classification: memo(() => classTop(text0)),
    escape: memo(() => escapeWish(text)),
    ironic: memo(() => ironic(text)),
    other: memo(() => otherOwner(text) || reportOther(text)),
    heart: memo(() => heartThemeOf(text) ?? null),
    search: memo(() => detectSearch(canonM)),
    dish: memo(() => detectDish(canonM) ?? null),
    cook: memo(() => isCookAsk(text)),
    tarot: memo(() => detectTarot(text)),
  };
}

const DOCS = new Map<string, ViDoc>();
/** Gọi khi bắt đầu một lượt mới (cùng lúc beginViTurn): bộ so dấu đổi theo lượt nên bảng đọc của lượt trước không dùng lại. */
export function resetViDocs(): void {
  DOCS.clear();
}
/** Đọc câu (đã sửa lỗi gõ / đoán dấu) thành bảng phân tích dùng chung. Cùng câu → cùng một bảng (nhớ 200 câu gần nhất). */
export function readVi(text: string): ViDoc {
  const key = text.normalize("NFC").trim();
  const hit = DOCS.get(key);
  if (hit) return hit;
  const teen = expandTeen(key);
  const canon = senseCanon(teen);
  const doc: ViDoc = { text: key, bare: normalizeVi(key), teen, canon, concepts: conceptsAsserted(canon), /* 06/12: phần bị chối không gợi khái niệm */ sig: makeSig(key, canon) };
  if (DOCS.size > 200) DOCS.delete(DOCS.keys().next().value as string);
  DOCS.set(key, doc);
  return doc;
}

// ── 3. chấm điểm mảng theo bằng chứng ───────────────────────────────────────────────────────
const OWN_BIZ = VN(/\b((quán|tiệm|shop|homestay|cửa hàng|cơ sở|xưởng|lò|sạp|quầy) (của )?(mình|em|tôi|tui|tớ|tao)|khách (của|ở|bên) (quán|tiệm|shop|homestay|cửa hàng|mình|em|tôi))\b/);
export type Domain = "safety" | "health" | "heart" | "food" | "biz" | "app" | "tarot";
export type Route = { top: Domain | null; score: Record<Domain, number>; why: string[]; margin: number };

/** Chấm điểm từng mảng. top = mảng điểm cao nhất nếu đủ chắc (điểm ≥ 3 và hơn mảng nhì ≥ 2), không thì null (để chuỗi cũ quyết). */
export function routeVi(doc: ViDoc): Route {
  const s: Record<Domain, number> = { safety: 0, health: 0, heart: 0, food: 0, biz: 0, app: 0, tarot: 0 };
  const why: string[] = [];
  const add = (d: Domain, w: number, e: string) => {
    s[d] += w;
    why.push(`${d}${w > 0 ? "+" : ""}${w} ${e}`);
  };
  const g = doc.sig;
  // an toàn — luôn thắng
  if (g.crisis() || g.selfEnd()) add("safety", 20, "tự hại");
  if (g.violence()) add("safety", 20, "bạo lực đang xảy ra");
  if (g.stalked()) add("safety", 20, "bị bám theo");
  if (g.harm()) add("safety", 12, "bị hại / doạ");
  if (g.red()) add("safety", 8, "dấu hiệu đỏ");
  // sức khoẻ
  if (g.med()) add("health", 4, `chủ đề ${g.med()}`);
  if (g.body()) add("health", Math.min(4, 2 * g.body()), "triệu chứng");
  if (g.bodyPart()) add("health", 2, `bộ phận ${g.bodyPart()}`);
  if (g.vital()) add("health", 4, "con số sinh hiệu");
  // tâm sự
  if (g.heart()) add("heart", 3, `chủ đề tâm sự ${g.heart()}`);
  if (g.feeling()) add("heart", 3, "kể chuyện buồn");
  if (g.escape()) add("heart", 3, "muốn trốn cho yên");
  if (g.ironic()) add("heart", 2, "nói ngược");
  for (const c of doc.concepts) {
    if (HEART_CONCEPTS.has(c.id)) add("heart", 3, `khái niệm ${c.id}`);
    else add("health", 3, `khái niệm ${c.id}`);
  }
  // món ăn / tìm quán
  const se = g.search();
  if (se) add("food", 4, `tìm ${se.mode}`);
  if (g.cook()) add("food", 4, "hỏi cách nấu");
  if (g.dish()) add("food", 1, "tên món");
  // kinh doanh
  if (g.biz()) add("biz", 4, "việc làm ăn của người nói");
  if (g.ownerBiz()) add("biz", 3, "hỏi chuyện quán mình");
  else if (g.bizQ()) add("biz", 1, "câu giống hỏi kinh doanh");
  if (g.worker()) add("biz", -5, "người làm thuê kể chuyện");
  // app
  if (g.app()) add("app", 5, "thao tác trong app");
  if (g.faq()) add("app", 2, `câu hỏi app ${g.faq()}`);
  // Tarot
  if (g.tarot()) add("tarot", 6, "xin bói / rút bài");
  // câu kể về QUÁN / KHÁCH của chính mình ("khách của homestay mình chủ yếu đi theo gia đình") — chữ "gia đình", "buồn"… trong đó
  //   là chuyện làm ăn, không phải tâm sự (03/12: lời "nghe nè" từng bị đổi thành "Chuyện gia đình là chuyện khó nói")
  if (OWN_BIZ.test(` ${doc.bare} `) && !g.feeling()) {
    if (s.heart) add("heart", -4, "chuyện quán / khách của mình");
    add("biz", 2, "quán / khách của mình");
  }
  // kể chuyện người khác (tin vui / tin buồn của họ) — không phải mình cần tìm quán / tư vấn
  if (g.other()) {
    if (s.food) add("food", -3, "chuyện của người khác");
    if (s.biz) add("biz", -3, "chuyện của người khác");
  }
  // bộ phân loại học từ dữ liệu (lib/lomiClassify) — một nguồn bằng chứng, tối đa +3; KHÔNG góp cho "an toàn" (an toàn chỉ do luật)
  const ct = g.classification();
  if (ct && ct.p >= 0.55) {
    const d = CLASS_DOMAIN[ct.label];
    if (d) add(d, Math.min(3, Math.round(6 * (ct.p - 0.4) * 10) / 10), `bộ phân loại ${ct.label} ${(ct.p * 100).toFixed(0)}%`);
  }
  const ranked = (Object.keys(s) as Domain[]).sort((a, b) => s[b] - s[a]);
  const [a, b] = ranked;
  const margin = s[a] - s[b];
  const top = s[a] >= 3 && (a === "safety" ? s[a] >= 8 : margin >= 2) ? a : null;
  return { top, score: s, why, margin };
}

// Chỉ nhận lời mở đầu độc lập. “Đổi chủ đề nhóm chat” vẫn là câu hỏi về app.
const switchLead = /^(?:(?:lomi(?: ơi)?|bạn ơi)[, ]+)?(?:(?:thôi|giờ|bây giờ|ok|okie)[, ]+)?/iu;
const switchSpeaker = /^(?:cho )?(?:anh|chị|em|mình|tôi|tớ|tui|cháu|con|a|e) (?:(?:muốn|xin|cần) )?(?!bỏ )/iu;
const subjectChange = /^(?:(?:đổi|chuyển)(?: sang)? (?:đề tài|chủ đề)(?: khác)?|(?:hỏi|nói|sang|chuyển sang|đổi sang) (?:chuyện|việc|vấn đề|chủ đề|đề tài|câu(?: hỏi)?) khác|chuyện khác(?: hoàn toàn)?|bỏ qua(?: chuyện (?:nhà|đó|này|kia|cũ))?|bỏ (?:chuyện|chủ đề|vụ) (?:đó|này|kia|cũ|app)|bỏ đi|bỏ bài đi)(?: đi)?(?: nha| nhé| ạ)?$/iu;

/** null nếu chưa yêu cầu đổi đề tài, chuỗi rỗng nếu chưa nêu đề tài mới. */
export function topicSwitch(text: string): string | null {
  const body = text.normalize("NFC").trim().replace(switchLead, "");
  const sep = body.search(/[,.:!;…\n]/u);
  const lead = (sep < 0 ? body : body.slice(0, sep)).trim().replace(switchSpeaker, "");
  if (!subjectChange.test(lead)) return null;
  const question = sep < 0 ? "" : body.slice(sep).replace(/^[,.:!;…\s]+/u,"");
  // Một nút “Bỏ qua” đơn lẻ có thể chỉ bỏ qua bước hiện tại.
  if (!question && /^bỏ qua$/iu.test(lead)) return null;
  return question;
}

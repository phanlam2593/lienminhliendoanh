import { bodyDetail } from "@/lib/lomiBodyDetail";
import { childFeverTurn, childTemperature } from "@/lib/lomiChildFever";
import { multiPatientReply, childFollowUp, correctedPatient, selectPatient, type PatientPart } from "@/lib/lomiMultiPatient";
import { namesOtherSite, patientRole, newPatientTurn } from "@/lib/lomiSymptomContext";
import { healthAnswer, correctedSide, pendingQuestion, type HealthQuestion } from "@/lib/lomiHealthAnswers";
import { nasalDetail } from "@/lib/lomiNasal";
import { activeSigns, coughDetail } from "@/lib/lomiCoughContext";
import { urinaryReply } from "@/lib/lomiUrinary";
import { digestiveReply } from "@/lib/lomiDigestive";
import { painAlarmFromShorthand, painSiteReply, specificLimb, type PainSite } from "@/lib/lomiPainSite";
import { localSymptomReply, type LocalSymptom } from "@/lib/lomiLocalSymptoms";
import { list3Reply } from "@/lib/lomiList3";
import { causeReply, compareReply, dangerReply, diagnoseReply, diffReply, doseReply, medPlaceReply, multiAspectReply, parseCause } from "@/lib/lomiCause";
import { actionReply, blockedReply, trapReply } from "@/lib/lomiTrap";
import { CRISIS_SIG, appFollow, searchRefine, crisisFollow, detailReply, drugStatement, followAspect, parseDetail } from "@/lib/lomiFollow";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useGoBack } from "@/lib/navigation";
import { ArrowDown, ArrowLeft, BriefcaseBusiness, ChefHat, CircleHelp, Copy, Flag, MapPinned, MessageCircleHeart, RotateCcw, Send, Smartphone, Smile, Sparkles, Stethoscope, Volume2, VolumeX } from "lucide-react";
import { useLomiChatScroll } from "@/hooks/useLomiChatScroll";
import { LomiReplyBody } from "@/components/LomiReplyBody";
import { loadTopTopics, topicHit, type Topic } from "@/lib/lomiTopics";
import { speak, hasNameLetter } from "@/lib/lomiAddress";
import { supabase } from "@/integrations/supabase/client";
import { claudeEligible, isHardOff, markClaudeOff, OFF_TOPIC_REPLY, offTopic, parseRoute, routeEligible, routeKindOk, type RouteKind, tabClaudeEligible, talkConsent, talkEligible, withTabHint } from "@/lib/lomiClaude";
import { useAuth } from "@/lib/auth";
import { aiInvoke, lomiAiOn } from "@/lib/lomiAi";
import { recipeFollow } from "@/lib/lomiCookFollow";
import { preFixVi, topicSwitch, requestedClause, readVi, resetViDocs, routeVi } from "@/lib/viCore";
import { dangerOf, dangerText } from "@/lib/lomiDanger";
import { cookTip, rawFoodTip } from "@/lib/lomiCookTips";
import { nutrientReply as deficiencyReply, deficiencyHint } from "@/lib/lomiDeficiency";
import { symptomKbReply, kbNearest, KB_MIN, KB_GAP } from "@/lib/lomiSymptomKb";
import { faqNearest } from "@/lib/lomiFaqSem";
import { offSenseWords } from "@/lib/viSense";
import { cookIngs } from "@/lib/lomiCook";
import { budgetAdvice, lifeReply, parentAdvice, peerIssue, petOnly } from "@/lib/lomiLife";
import { writeReply } from "@/lib/lomiWrite";
import { LIVE_TEXT, liveAsk, implicitStrain, lightStory, violenceNow, stalkedNow, escapeWish, bodyComplaint, appIntent, bizAct, feelingStory, focusOf, ironic, otherGoodNews, otherOwnerText, workerAt, notPlaceSeek, notDistress } from "@/lib/viAnalyze";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { LomiMascot, type LomiMood } from "@/components/LomiMascot";
import {
  POPULAR_FAQ_IDS,
  exactFaq,
  specificFaq,
  faqById,
  matchFaq,
  faqNeedOk,
  matchFaqFollowUp,
  answerFromPrev,
  numFactHit,
  normalizeVi,
  relatedFaqs,
  suggestFaqs,
  type Faq,
  smallTalk as smallTalkVi,
} from "@/lib/lomiFaq";
import { LomiPlaceCards } from "@/components/LomiPlaceCards";
import { LomiStickerGrid } from "@/components/LomiStickerGrid";
import { parseStickerToken, stickerReply, stickerToken, stickerUrl } from "@/lib/lomiStickers";
import { LomiDailyCard, shouldShowDaily } from "@/components/LomiDailyCard";
import {
  SIT_REPLY,
  clearMem,
  displayName,
  forgetBiz,
  isAskMemory,
  isForgetMemory,
  learnAddr,
  learnFromText,
  loadMem,
  memorySummary,
  rememberBiz,
  situationContext,
} from "@/lib/lomiMemory";
import { DISHES, detectDish, detectSearch, runDishSearch, runSearch, suggestDishes, type DishWant, type PlaceCard, type SearchIntent } from "@/lib/lomiSearch";
import { UMBRELLA, renderUmbrella, type MedReply, type MedTopic, findMedTopicId as findMedId, foodDisplay, foodFollowPhrase, foodPhrase, foodSyn, foodRetryPhrase, foodReverseAsk, matchFood, hasQuestion, isSelfStatement, loadAllMedTopics, loadMedTopic, nameAsTyped, parseMedAsk as parseMedAsk0, aspectOf as medAspectOf, childCardOf, symptomViewId, renderFoodAcross, renderMed, withGroupNote, withRedFlags, displayName as medName, medKindOf, trimRepeatedNotes, medNameOfId } from "@/lib/lomiMed";
import { coughFocusReply, feverFocusReply, sleepTeaReply } from "@/lib/lomiFolk";
import { recordStuck, type StuckKind } from "@/lib/lomiStuckLog";
import { meaningChips } from "@/lib/lomiMeaning";
import { classProbs, loadClassModel } from "@/lib/lomiClassify";
import { healthTriage, healthishAsk, strainOf, strainText } from "@/lib/lomiTriage";
import { refuseOf, refuseText } from "@/lib/lomiRefuse";
import { isKnownSyllable, loadViModel, typoCandidates } from "@/lib/lomiViRestore";
import { learnAnswer, learnKey, loadTaught, logUnanswered, lookupLearned, matchTaught, sendFeedback, taughtHit, type FeedbackReason } from "@/lib/lomiLearn";
import { toast } from "sonner";
import { GATE_ASK_BACK, deicticAsk, deicticLong, vagueRequest, gate, tarotRuleInfo, topicOpener, understand } from "@/lib/lomiUnderstand";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isAffirm, isDecline } from "@/lib/lomiChat";
import { supportReply, heartTheme, PRIORITY_THEMES, GENERIC, comfortAsk, heartAdviceHint, heartContinue, leaveHeart, heartHintMatches, heartFollow, heartOpen, heartStart as heartStart0, heartThemeOf as heartThemeOf0, selfDxAsk, type HeartCtx, type HeartReply } from "@/lib/lomiHeart";
import { eventById, eventOf } from "@/lib/lomiTalk";
import { HEART, normStrict } from "@/lib/lomiAccent";
import { storyOpen, storyOpenSymptom, storyTurn, subjectFix, type Thread } from "@/lib/lomiStory";
import { THEME_MOOD, analyzeBody, analyzeMind, bodyAlarm, detailNotes, onlyAnxietyBody, onlySoftSymptoms, redFlagsIn, symptomCard, symptomLabel } from "@/lib/lomiSymptoms";
import { healthFact, healthFactEarly, healthFactFirst } from "@/lib/lomiHealthFacts";
import { foodOf, nutrientOf, nutrientReply } from "@/lib/lomiNutrients";
import { honestReply } from "@/lib/lomiHonest";
import { earlyV4, shopLedgerReply, v4Reply } from "@/lib/lomiV4";
import { v5Reply } from "@/lib/lomiV5";
import { v8Reply } from "@/lib/lomiV8";
import { v9Reply } from "@/lib/lomiV9";
import { detectPlace } from "@/lib/lomiPlaces";
import { therapyContinue, therapyStart, type TherapyState } from "@/lib/lomiTherapy";
import { englishFallback, englishReply, englishSafety, looksEnglish, viMixFix } from "@/lib/lomiEnglish";
import { allergyAteReply, budgetReply, healthFollowReply, drinkDriveReply, fixReply, inflationReply, englishMiniReply, knowledgeReply, mathReply, outOfScopeReply, safetyNowReply, simplerReply, weightReply, whoNeedsCv, edInHistory } from "@/lib/lomiExtras";
import { DIET_MEDKB, dietName, dietOf, dietReply } from "@/lib/lomiDiet";
import { FOLK, asksAbout, findFolk, folkById, folkFor, folkReply, herbEffectAsk, herbHintFor, renderFolk, renderFolkForTopic } from "@/lib/lomiFolk";
import { relationReply, relationSubject } from "@/lib/lomiRelation";
import { capabilityAsk, earlyIntent } from "@/lib/lomiIntent";
import { contextReply } from "@/lib/lomiContext";
import { shorten, softenTail } from "@/lib/lomiTail";
import { drugAsk, overdoseMention, prevDrugCtx } from "@/lib/lomiDrug";
import { drugById, findDrug, renderDrug, sourceList } from "@/lib/lomiDrugData";
import { findIndexedDrug } from "@/lib/lomiDrugIndex";
import { asksSource, dedupeReply, dropRepeats, sourceSay, tidyCited } from "@/lib/lomiCite";
import { MEDICAL_CHIPS, REFLECT_INTRO, REFLECT_Q, gateWhy, medicalFollowAsk, medicalKindOf, medicalRefusal, tarotHealthGate } from "@/lib/lomiTarotGate";
import { boundaryAdvice, fearInHarm, harmOf, harmReply, helperAdvice, safetyFollow, type Harm } from "@/lib/lomiSafety";
import { bareDishReply, isAskLike, isUpbeat, senseCanon, senseDream, senseLast, senseLuck, senseState, talkContinue } from "@/lib/lomiSense";
import { convoOf, isOffer, otherPlace, resolveTurn } from "@/lib/lomiConvo";
import { YOU_MARK, parseVi } from "@/lib/lomiParse";
import { asksLomiLove, durationOf, frameTurn, isClause, mirrorText, patientOf, symptomClash, withAbout } from "@/lib/lomiFrame";
import type { SubjectKind } from "@/lib/lomiParse";
import { healthCtxOfDiet, healthFeeling, healthSubjectOf, healthTopicReply, isDietAsk, looksLikeHealthTopic, type HealthCtx } from "@/lib/lomiHealthTopic";
import { SCOPE_CHIP_REPLY, jokeText, storyNotApp, chitChat, crisisCheckIn, crisisDenial, crisisMeans, crisisReply, otherCrisis, otherCrisisFollow, hyperboleOnly, expressiveReply, expandTeen, isAppish, looksLikeQuestion, foodDecisionReply, scopedFallback, phaticReply, phaticAsk } from "@/lib/lomiChat";
import { BUSINESS_TYPES } from "@/lib/types";
import {
  TOPIC_CHIPS,
  bizAiPrompt,
  bizAnswer,
  bizPractical,
  logoColorText,
  bizAnswerNoun,
  bizIdeaAsk,
  isDigitalBiz,
  detectBizKind,
  detectBizTopic,
  followUpChips,
  isMoreIdeas,
  isThanks,
  looksLikeBizQuestion,
  ownerBizAsk,
  ownerBizStory,
  nounFor,
  topicFromChip,
  type BizCtx,
  type BizTopic,
} from "@/lib/bizAdvisor";
import { lomiSound, lomiSoundOn, onLomiSoundChange, setLomiSound } from "@/lib/lomiSound";
import {
  TAROT_ASK,
  TAROT_MODE,
  dailyDraw,
  questionTopic,
  tarotFollowUps,
  tarotTimeFollowUp,
  readingDiscussion,
  answerSpreadPrompt,
  type SpreadPrompt,
  choiceFollowUp,
  needsChoicePair,
  TAROT_CANCEL,
  TAROT_SUGGEST,
  detectTarot,
  tarotMetaphor,
  isTarotAbilityAsk,
  drawClarifier,
  dealTarotPiles,
  drawForQuestion,
  isDailyAsk,
  isTarotCancel,
  isTarotMore,
  isTarotRedo,
  isTarotStop,
  oneCardAsk,
  spreadFromText,
  readingAiPrompt,
  readingText,
  readingRecap,
  tarotCard,
  TAROT_DECK_SIZE,
  type TarotReading,
} from "@/lib/tarot";
import { ambiguousTarotTopic, chooseTarotTopic, correctTarotTopic, correctedPeriod, readingPeriod, tarotTopicList, topicCaption, type TarotTopics } from "@/lib/tarotTopics";
import { TarotCards } from "@/components/LomiTarot";
import { storeReply } from "@/lib/lomiStore";
import { emergencyKnowledge, emergencyReply, emKindIn } from "@/lib/lomiEmergency";
import { mixReply, cookFollow } from "@/lib/lomiMix";
import { emHead, emKindOf, waitList } from "@/lib/lomiWait";
import { VR, addViTurn, beginViTurn, typedWithAccents, VN, dropNegated } from "@/lib/viMatch";
import { replyMismatch, vagueMiss } from "@/lib/lomiReplyGate";
import { kinSupportText, threadAdvice } from "@/lib/lomiHeart";
import { appAskId, byeHello, calcReply, chatAboutLomi, fixTypos, foodChat, metaReply, outOfScope, tarotCardAsk, tarotHowto, tarotMeta, thanksGreet } from "@/lib/lomiRescue";
import { VAGUE_TEXT, normNeg, otherComplaint, petPatient, qtypeOf, vagueAsk } from "@/lib/lomiQShape";
import { repairTurn } from "@/lib/lomiRepair";
import { urgentOf } from "@/lib/lomiUrgent";
import { understandTurn } from "@/lib/viTurn";
import { decideTurn } from "@/lib/lomiTurnRouter";
import { arbitrate, mergeRisk, drugCandidates, isSafetyReply, layerOf, nextRisk, riskKind, riskScan, safetyCandidates, vagueAskBack, type RiskFlag, type RiskScan } from "@/lib/lomiRouter";
import { PALLIATIVE_CARD, diseaseOf, kinOf, palliativeFollow, palliativeOf, palliativeReply } from "@/lib/lomiPalliative";
import { vitalAsk, readingFollow, type Reading } from "@/lib/lomiVitals";
import { labAsk, labTips } from "@/lib/lomiLabs";
import { LOMI_TABS, loadLomiTab, lomiTab, saveLomiTab, type LomiTab } from "@/lib/lomiTab";
import { drugPairReply, excessAsk, excessVerb, focusExcess, focusTiming, pairAsk, sleepPillExcess, timingAsk } from "@/lib/lomiExcess";
import { cookIngredientsOnly, cookReply, hasCookIngredients, isCookAsk, isUnknownDishAsk, namedDish } from "@/lib/lomiCook";
// (câu có bệnh / thai / kiêng / trẻ nhỏ → để lớp sức khoẻ lo, không gợi ý món)
const NOT_FOOD_TALK_VI = /(?<![\p{L}])(bệnh|đau|sốt|tiểu đường|huyết áp|bầu|mang thai|kiêng|dị ứng|giảm cân|ăn kiêng)(?![\p{L}])/u;
const NOT_COOK_CTX = /\b(benh|bi (dau|sot|tieu chay|di ung)|sot|tieu duong|huyet ap|bau|mang thai|kieng|di ung|an kieng|giam can)\b/;

// 18/11 — CHỦ ĐỀ LOMI (lib/lomiTab): nghiêng nhận diện theo nút người dùng đang chọn, chỉ ở chỗ NƯỚC ĐÔI giữa sức khoẻ và tâm sự.
//   • Sức khoẻ: câu nhắc một bệnh / triệu chứng có trong kho ("mất ngủ", "chán ăn") → lớp tâm sự nhường, lớp sức khoẻ trả lời
//     (kể cả khi người dùng KỂ chứ không hỏi).
//   • Tâm sự & tâm lý: câu có chủ đề cảm xúc mà không hỏi kiến thức bệnh ("là gì", "triệu chứng", "thuốc"…) → lớp sức khoẻ nhường.
//   Lớp an toàn không đi qua các hàm này → không bị ảnh hưởng.
const TAB_MED_ASK = /\b(la gi|benh gi|la sao|nguyen nhan|trieu chung|dau hieu|chua|thuoc|dieu tri|kham|xet nghiem|uong gi|an gi|kieng)\b/;
// 18/11 (G04-083): "Bé nhà tôi chán ăn sau đợt ốm" — chủ đề tâm sự "ăn uống rối loạn" là cho người lớn tự kể; trẻ nhỏ chán ăn là thẻ biếng ăn ở trẻ.
const kidEat = (text: string) => (findMedId(text) === "bieng-an-tre" && heartThemeOf0(text) === "eating")
  // (G10-099: "bà đang dùng thuốc chống đông, ăn rau xanh có cần hỏi bác sĩ về chế độ ăn" — chuyện thuốc + ăn uống, không phải tâm sự cân nặng)
  || (heartThemeOf0(text) === "weight" && /\bthuoc\b/.test(normalizeVi(text)) && !/\b(thuoc giam can|thuoc tang can)\b/.test(normalizeVi(text)))
  // (19/11, G06-017: "KHÁCH của homestay mình chủ yếu đi theo gia đình" — kể về khách của chỗ làm ăn, không phải tâm sự gia đình mình)
  || (heartThemeOf0(text) === "family" && ownerBizStory(text) && /\bkhach\b/.test(normalizeVi(text)));
function heartThemeOf(text: string): string | undefined {
  return (lomiTab.cur === "health" && findMedId(text)) || kidEat(text) ? undefined : heartThemeOf0(text);
}
function heartStart(text: string, appQuestion: boolean): HeartReply | null {
  return (lomiTab.cur === "health" && findMedId(text)) || kidEat(text) ? null : heartStart0(text, appQuestion);
}
function parseMedAsk(text: string, prev?: Parameters<typeof parseMedAsk0>[1]): ReturnType<typeof parseMedAsk0> {
  const r = parseMedAsk0(text, prev);
  if (lomiTab.cur === "heart" && r && heartThemeOf0(text) && !TAB_MED_ASK.test(normalizeVi(text))) return null;
  if (lomiTab.cur === "health" && !r) {
    const id = findMedId(text);
    if (id) return { id, aspect: "overview", food: null };
  }
  return r;
}
// 21/10: người dùng muốn câu trả lời ngắn (nhớ trên máy này; lỗi bộ nhớ trình duyệt thì coi như chưa đặt).
const SHORT_KEY = (uid: string) => `lmld:lomi-short:${uid}`;
function shortPref(uid: string): boolean {
  try { return localStorage.getItem(SHORT_KEY(uid)) === "1"; } catch { return false; }
}
function setShortPref(uid: string, on: boolean) {
  try { if (on) localStorage.setItem(SHORT_KEY(uid), "1"); else localStorage.removeItem(SHORT_KEY(uid)); } catch { /* bỏ qua */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// TRỢ LÝ AI (#18) — chỉ thành viên Membership còn hạn. 30/09: bỏ giới hạn 20 câu/ngày theo ý Kir
// (server chỉ còn chốt chống spam 200 câu/ngày, không hiện trên giao diện).
// Server: edge function "ai-assistant" + RPC consume_ai_chat_quota / get_my_ai_quota.
// Lịch sử chat chỉ lưu trên máy (localStorage, 30 tin gần nhất) — không lưu DB.
// ─────────────────────────────────────────────────────────────────────────────

// local = câu hỏi/đáp trả lời ngay trên máy từ danh sách soạn sẵn (lomiFaq) — không gọi AI, không tính lượt,
// và không gửi kèm làm ngữ cảnh khi gọi AI. ask = câu gốc (để bấm "Hỏi Lomi AI" nếu muốn hỏi sâu hơn).
type Msg = {
  startsTopic?: boolean;
  role: "user" | "assistant";
  content: string;
  /** 09/10: Lomi vừa đáp chuyện của một người / con vật ("mẹ anh", "con mèo nhà anh") — câu sau lược chủ ngữ vẫn là nói về người đó. */
  about?: { text: string; kind: SubjectKind };
  /** 11/10: "about" được giữ thêm một lượt qua câu đáp ngắn của lớp nghe kể (số lượt đã giữ) — để "a nên nói gì với nó" còn biết "nó" là ai. */
  aboutAge?: number;
  /** 10/10: MẠCH CHUYỆN đang theo (lib/lomiStory) — đang nói về ai, đã biết gì, Lomi vừa hỏi gì, còn thiếu gì. */
  thread?: Thread;
  /** 23/10: nơi người dùng nêu khi tìm quán theo món ("quán lẩu ở Nha Trang") — giữ khi bấm "Quán khác" */
  dishPlace?: string;
  local?: boolean;
  ask?: string;
  note?: "member" | "limit";
  tarot?: TarotReading; // bói Tarot (30/09) — chạy trên máy, không tính lượt
  // Hội thoại nhiều bước (30/09 r2) — cờ đặt trên tin Lomi CUỐI CÙNG, tin kế tiếp của người dùng
  // sẽ được hiểu theo ngữ cảnh đó:
  tarotAwait?: boolean; // Lomi vừa hỏi "bạn muốn hỏi bài điều gì?"
  bizPick?: boolean; // Lomi vừa hỏi loại hình doanh nghiệp (tư vấn kinh doanh)
  biz?: BizCtx; // đang trong cuộc tư vấn kinh doanh (loại hình, tên chỗ, chủ đề vừa nói)
  bizTopicPick?: boolean; // Lomi vừa hỏi "muốn gợi ý về chuyện gì?"
  quick?: string[]; // gợi ý trả lời nhanh (chip nhỏ dưới tin Lomi cuối)
  aiContent?: string; // nội dung THẬT gửi cho AI (khác chữ hiển thị), vd kèm loại hình DN
  places?: PlaceCard[]; // thẻ doanh nghiệp thật (Lomi tìm chỗ / "hôm nay ăn gì") — lib/lomiSearch
  search?: SearchIntent; // lần tìm vừa rồi (để "Đổi món khác" bốc lại chỗ khác)
  searchAsk?: boolean; // 25/11: Lomi vừa hỏi "bạn ở khu vực nào" cho lần tìm `search` (chưa biết nơi, chưa có vị trí)
  tarotTopics?: TarotTopics;
  tarotPiles?: { question: string; piles: ReturnType<typeof dealTarotPiles> };
  tarotSpread?: "five" | "celtic"; // người dùng vừa chọn trải 5 / 10 lá, đang chờ câu hỏi
  sticker?: string; // Lomi đáp lại bằng sticker (id trong lib/lomiStickers) — hiện phía trên câu chữ
  hsub?: string; // chủ thể sức khoẻ đang nói (lib/lomiContext) — để hiểu câu hỏi nối
  rel?: string; // "<chủ thể>|<ý định>" chuyện tình cảm đang nói (lib/lomiRelation)
  heart?: string; // đang TÂM SỰ với Lomi (chủ đề cảm xúc) — lib/lomiHeart. KHÔNG dùng làm cờ "đang nói chuyện sức khoẻ" nữa (08/10).
  // Đang nói chuyện SỨC KHOẺ (kiến thức / triệu chứng / kiêng cữ) + bệnh đang nói tới nếu có — lib/lomiHealthTopic.
  // Tách khỏi heart: hỏi "bệnh gout" là hỏi kiến thức, không phải tâm sự. Có cả heart lẫn health = đang tâm sự VỀ chuyện sức khoẻ.
  health?: HealthCtx;
  heartListen?: boolean; // người dùng chỉ muốn được nghe, Lomi không khuyên
  dishPick?: boolean; // Lomi vừa hỏi khẩu vị cho một món cụ thể (lib/lomiIntent foodChoice)
  dishAsk?: { drink: boolean; shown: string[] }; // Lomi vừa gợi ý vài món — tin kế tiếp là món người dùng chọn
  avoidIds?: string[]; // quán đã gợi ý cho món này (không lặp khi bấm "Quán khác")
  dish?: string; // vừa tìm quán cho món này (bấm "Quán khác" để tìm tiếp)
  story?: string; // câu người dùng kể mở đầu câu chuyện đang tâm sự (để Lomi nhắc lại, không lạc mạch)
  bodyPrompt?: NonNullable<ReturnType<typeof bodyDetail>>["bodyPrompt"];
  bodyRegion?: NonNullable<ReturnType<typeof bodyDetail>>["bodyRegion"];
  localSymptom?: LocalSymptom;
  painSite?: PainSite;
  urinary?: boolean;
  patient?: string;
  patients?: PatientPart[];
  reading?: Reading;
  childTemp?: number;
  pendingTemp?: number;
  healthQuestion?: HealthQuestion;
  sx?: string[]; // triệu chứng cơ thể đã kể (cộng dồn qua các tin) — lib/lomiSymptoms
  mood?: string[]; // cảm giác đã kể (cộng dồn) — lib/lomiSymptoms
  heartDepth?: number; // số lượt đã tâm sự (để đổi cách đáp, nhắc gặp chuyên gia khi cần)
  faqScope?: string[];
  faqSelected?: number[];
  faqId?: string; // Lomi vừa trả lời câu hỏi thường gặp này — câu hỏi nối ("còn … thì sao") hiểu theo ngữ cảnh đó
  raw?: string; // tin người dùng: câu gõ NGUYÊN VĂN (trước khi chuẩn hoá) — dùng khi báo cáo / Dạy Lomi
  // Câu Lomi vừa bí — CÂU NGUYÊN VĂN người dùng gõ (08/10). Có cờ này thì hiện nút 💡 Dạy Lomi.
  unk?: string;
  // Khoá so khớp của câu vừa bí (câu đã chuẩn hoá, cùng dạng với lookupLearned / logUnanswered dùng để tra):
  // nếu tin kế tiếp trúng câu hỏi thường gặp thì Lomi tự học "khoá này = câu hỏi kia" (lib/lomiLearn).
  unkKey?: string;
  foodRev?: string; // 14/10: Lomi vừa trả lời câu hỏi ngược theo món này ("có bệnh gì kiêng ăn cá") — "măng thì sao?" hỏi tiếp món khác
  pal?: { kin?: string; disease?: string; belly?: boolean; self?: boolean; felt?: boolean }; palAge?: number; // 30/10: đang nói chuyện người bệnh được "trả về" (lib/lomiPalliative) — nhớ người + bệnh cho lượt sau
  src?: string; // 15/10: dòng "📚 Nguồn …" của câu đáp (lib/lomiCite) — không hiện, ai hỏi "nguồn đâu?" thì Lomi mới đưa ra
  medAge?: number; // 31/10: số lượt đã trôi qua kể từ câu đáp có thẻ y khoa thật (med được giữ thêm vài lượt qua câu kể chi tiết)
  med?: { id: string; aspect?: string }; // 09/10: Lomi vừa trả lời từ kho kiến thức y khoa có nguồn (lib/lomiMed) — câu nối hiểu theo chủ đề này
  claude?: boolean; // 20/11: câu này do Claude trả lời (lib/lomiClaude) — Lomi bí trên máy
  sense?: boolean; // 25/11: lời đáp trò chuyện chung (lib/lomiSense) — đang chọn chủ đề khác "Tâm sự" thì nhờ Claude đọc lại theo chủ đề
  stuck?: StuckKind; // 09/10: loại "bí" của lượt này — tự ghi vào nhật ký lomi_stuck_log (lib/lomiStuckLog)
  talk?: number; // Lomi đang "nghe kể" (số lượt liên tục) — tin kế tiếp là kể tiếp, không phải câu độc lập (lib/lomiConvo)
  tarotCard?: boolean; // (13/11) Lomi vừa giải nghĩa một lá có nêu tên (lib/lomiRescue.tarotCardAsk)
  tarotPrompt?: SpreadPrompt;
  tarotRef?: TarotReading; // trải bài đang được nói tới (không vẽ lại lá) — để hỏi nối sau một câu giải thích vẫn đúng trải đó
  // 11/10: trải bài rút cách đây 1–3 lượt, giữa chừng đã nói sang chuyện khác ("nhưng người ấy không nhắn 2 tuần rồi") — câu sau nhắc rõ
  // "lá / bài / rút thêm" thì vẫn là hỏi về đúng trải bài đó (n = số lượt đã trôi qua).
  tarotBack?: { r: TarotReading; n: number };
  // 11/10: người dùng đang kể chuyện bị đánh / bị doạ / bị kiểm soát (lib/lomiSafety) — câu sau lược chủ ngữ vẫn là kể tiếp chuyện đó.
  harm?: Harm;
  // 14/11 (kiến trúc mới, lib/lomiRouter): cờ rủi ro của lượt này, mang qua 2 lượt sau (trong lúc đó không kèm sticker / biểu tượng vui).
  risk?: RiskFlag;
  // Trọng tài đã thay câu đáp của lớp legacy bằng ứng viên nào ("safety-first"…) — để đo và để test.
  routed?: string;
  // (đo, chưa chặn) lượt có tín hiệu cấp cứu / bạo lực / dấu hiệu đỏ mà câu đáp legacy chưa phải lời an toàn.
  riskMiss?: string;
  // 12/10: Lomi vừa trả lời một câu hỏi về THUỐC — loại câu hỏi, tên thuốc người dùng nêu, và mã mục đã kiểm chứng (lib/lomiDrugData) nếu có.
  // Câu nối ("nó có tác dụng phụ gì không", "2 viên", "giờ thấy bình thường") đọc theo cờ này, không dò lại câu chữ của lời đáp trước.
  drug?: { kind: string; name?: string; id?: string };
  /** 05/11: vị thuốc / mẹo dân gian vừa trả lời (id trong lib/lomiFolk) — cho câu hỏi nối "bà bầu dùng được không", "uống thế nào". */
  herb?: string;
  // 12/10: Lomi vừa từ chối bói một câu hỏi y khoa (lib/tarot.tarotHealthGate).
  tarotGate?: "medical" | "unclear";
  diet?: string; // bệnh vừa hỏi kiêng ăn uống (lib/lomiDiet) — cho câu nối tiếp "còn bia thì sao"
  reported?: boolean; // người dùng đã bấm ⁉️ gửi câu này cho ban quản trị (01/10)
  taught?: boolean; // câu trả lời do admin dạy (lib/lomiLearn → lomi_taught)
  issue?: string; // Lomi vừa hỏi thêm về lỗi app (lib/lomiUnderstand) — tin kế tiếp là chi tiết máy / màn hình
  therapy?: TherapyState; // 22/10: đang làm dở một bài tập tâm lý (lib/lomiTherapy) — tin kế tiếp là câu trả lời cho bước đó
};
type Quota = { member: boolean; limit: number; used: number };
/** Mạch sức khoẻ đang mở ở tin này. Lịch sử lưu trước 08/10 còn dùng heart "health" làm cờ sức khoẻ → vẫn đọc được. */
/** Chữ thuần để sao chép: bỏ dấu ** đậm của markdown. */
const plainText = (x: string) => x.replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").trim();
/** Chép vào bộ nhớ tạm — trình duyệt cũ / webview không có Clipboard API thì dùng ô chữ ẩn. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      if (!document.execCommand("copy")) {
        toast.error("Chưa sao chép được. Bạn có thể chọn chữ để sao chép.");
        return;
      }
    } catch {
      toast.error("Chưa sao chép được. Bạn có thể chọn chữ để sao chép.");
      return;
    } finally {
      ta.remove();
    }
  }
  toast.success("Đã sao chép");
}
const healthOf = (m?: Msg): HealthCtx | undefined => m?.health ?? (m?.heart === "health" && (m.heartDepth === 0 || m.sx?.length || m.hsub || m.diet) ? {} : undefined);

// 30/09 (theo ý Kir: không phụ thuộc Lovable): Lomi trả lời hoàn toàn trên máy — thư viện hỏi–đáp về app,
// tư vấn kinh doanh, bói Tarot. TẮT gọi AI qua edge function "ai-assistant" (số dư AI của Lovable).
// Khi có key Gemini riêng (xem supabase/functions/ai-assistant) thì đổi thành true để bật lại cho Membership.
const AI_ENABLED = false;
// Trải 3 lá theo buổi cho hôm nay (nút dưới lá bài hôm nay).
const DAY3_Q = "Hôm nay của mình sẽ thế nào?";
const DAY3_ASK = "Bói 3 lá: hôm nay của mình sẽ thế nào?";
// Hỏi nối sau khi bói ("thế còn công việc thì sao") → câu hỏi chuẩn theo chủ đề.
const FOLLOW_TOPIC_Q: Record<string, string> = {
  love: "Tình cảm của mình thời gian tới thế nào?",
  work: "Sự nghiệp của mình thời gian tới thay đổi thế nào?",
  money: "Tài chính của mình thời gian tới thế nào?",
  // 12/10: "thế còn sức khoẻ thì sao" không thành một trải bài DỰ BÁO sức khoẻ — đổi thành câu hỏi chiêm nghiệm (đi qua cửa bói như mọi câu).
  health: "Mình nên giữ tinh thần và chăm sóc sức khoẻ thế nào trong thời gian tới?",
  study: "Chuyện học hành của mình sắp tới thế nào?",
};
// Chủ đề tâm sự thuần tâm lý — kể từ 2 cảm giác thì phân tích tâm lý (lib/lomiSymptoms) sát hơn.
const TAROT_YESNO = VN(/\b(có|sẽ)( \S+){0,3} (quay lại|quay về|làm lành|thăng chức|lên chức|tăng lương|lên lương|thành công|đậu|đỗ|cưới|lấy nhau|yêu|thích|gặp lại|gặp được|có người yêu|có ny|giàu|khá lên|tốt lên|tốt hơn|thuận lợi|suôn sẻ|hợp nhau|đến với nhau|chia tay|có việc|xin được việc|trúng|được nhận)( \S+){0,3} (không|ko|k|chứ|hông|hem|hả)\s*\??\s*$/);
const LOVE_KEYS = new Set(["breakup", "ex", "cheat", "unrequited", "crush", "cold", "fight", "jealous", "longdist", "love", "toxic", "marriage", "single", "situationship", "newlove", "stayorgo", "parentsban", "lies", "spark"]);
const PSY_THEMES = new Set(["insomnia", "overthink", "anxiety", "panic", "sad", "tired", "lonely", "depress", "selfworth", "angerself", "compare"]);
const DISHES_BY_ID = Object.fromEntries(DISHES.map((d) => [d.id, d]));
const pickOne = (a: string[]) => a[Math.floor(Math.random() * a.length)];
// FAQ về CÁCH DÙNG app — luôn ưu tiên hơn tư vấn kinh doanh khi cả hai cùng khớp.
const APP_HOWTO_FAQ = new Set([
  "claim", "pin", "claimexp", "offerlocked", "offerlist", "offerbad", "bizcreate", "bizoffer", "bizbroadcast", "bizpin",
  "bizedit", "bizphotos", "bizlocation", "bizonline", "bizmulti", "bizstatus", "reviewreply", "bizreports", "review",
]);
const histKey = (uid: string) => `ai-assistant-history:${uid}`;

function loadHistory(uid: string): Msg[] {
  try {
    const raw = localStorage.getItem(histKey(uid));
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.slice(-30) : [];
  } catch {
    return [];
  }
}
function saveHistory(uid: string, msgs: Msg[]) {
  try {
    localStorage.setItem(histKey(uid), JSON.stringify(msgs.slice(-30)));
  } catch {
    /* bỏ qua */
  }
}

// Hiển thị câu trả lời: chữ **đậm** giữ in đậm; đường dẫn nội bộ không hiện "/kham-pha" thô nữa mà thành
// tên mục in đậm bấm được — "Vào Khám phá (/kham-pha)" → "Vào **Khám phá**" (bấm để mở).
const ROUTES = "kham-pha|uu-dai|quet|dua-don|cong-dong|tin-nhan|ho-so|thong-bao|huong-dan|bao-cao-cua-toi";
const RICH_RE = VR(new RegExp(`( ?\\((\\/(?:${ROUTES})(?:[/?][\\w\\-=&/]*)?)\\))|(\\/(?:${ROUTES})(?:[/?][\\w\\-=&/]*)?)|\\*\\*(.+?)\\*\\*`, "g"));
// Tên các mục (dài trước ngắn) — [tiếng Việt, tiếng Anh].
const ROUTE_LABEL: Record<string, [string[], string[]]> = {
  "/kham-pha": [["Khám phá"], ["Explore"]],
  "/uu-dai": [["Ưu đãi"], ["Offers"]],
  "/quet": [["Quẹt"], ["Swipe"]],
  "/dua-don": [["Đưa đón & Giao hàng", "Đưa đón"], ["Rides & Delivery", "Rides"]],
  "/cong-dong": [["Cộng đồng"], ["Community"]],
  "/tin-nhan": [["Tin nhắn"], ["Messages"]],
  "/ho-so": [["Hồ sơ"], ["Profile"]],
  "/thong-bao": [["Thông báo"], ["Notifications"]],
  "/huong-dan": [["Hướng dẫn"], ["Guide"]],
  "/bao-cao-cua-toi": [["Báo cáo của tôi"], ["My reports"]],
};
const LINK_CLS = "font-bold text-primary underline-offset-2 hover:underline";
function RichText({ text }: { text: string }) {
  const { lang } = useLanguage();
  const src = text.replace(/^#{1,4}\s+/gm, "");
  const out: React.ReactNode[] = [];
  let buf = "";
  let last = 0;
  const flush = () => {
    if (buf) out.push(<span key={out.length}>{buf}</span>);
    buf = "";
  };
  for (const m of src.matchAll(RICH_RE)) {
    buf += src.slice(last, m.index);
    last = (m.index ?? 0) + m[0].length;
    if (m[4] !== undefined) {
      flush();
      out.push(<strong key={out.length}>{m[4]}</strong>);
      continue;
    }
    const path = m[2] ?? m[3];
    const base = "/" + path.split(/[/?]/)[1];
    const [vi, enL] = ROUTE_LABEL[base] ?? [[], []];
    const all = [...vi, ...enL];
    const hit = m[2] ? all.find((l) => buf.toLowerCase().endsWith(l.toLowerCase())) : undefined;
    const name = (lang === "en" ? enL[0] : vi[0]) ?? path;
    if (hit) {
      // Tên mục đã có ngay trước "(/…)" → biến chính tên đó thành link, bỏ phần đường dẫn.
      const shown = buf.slice(buf.length - hit.length);
      buf = buf.slice(0, buf.length - hit.length);
      flush();
      out.push(<Link key={out.length} to={path} className={LINK_CLS}>{shown}</Link>);
    } else {
      if (m[2]) buf += " (";
      flush();
      out.push(<Link key={out.length} to={path} className={LINK_CLS}>{name}</Link>);
      if (m[2]) buf += ")";
    }
  }
  buf += src.slice(last);
  flush();
  return <>{out}</>;
}

/** Mở Lomi từ bất kỳ đâu — vd mục "Hỏi Lomi · Hướng dẫn" trong menu → sang trang chat /tro-ly-ai
 *  (01/10: không còn bảng nổi nên không ai "handled" sự kiện này nữa). */
export function openLomi(nav: (to: string) => void) {
  const ev = new CustomEvent<{ handled: boolean }>("lomi:open", { detail: { handled: false } });
  window.dispatchEvent(ev);
  if (!ev.detail.handled) nav("/tro-ly-ai");
}

/** Chip trả lời nhanh dưới tin nhắn của Lomi — bấm = gửi đúng chữ đó như tự gõ. */
function QuickReplies({ items, onPick }: { items: string[]; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2 mt-2 max-w-full">
      {items.map((q) => (
        <button
          key={q}
          onClick={() => onPick(q)}
          className="min-h-10 text-[13px] text-left px-3 py-2 rounded-2xl border border-primary/30 text-primary bg-background break-words [overflow-wrap:anywhere] hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
        >
          {q}
        </button>
      ))}
    </div>
  );
}

/** Dòng "Trợ lý AI" ghim đầu hộp thư. */
export function AiAssistantRow() {
  const { t } = useLanguage();
  return (
    <Link to="/tro-ly-ai" className="flex items-center gap-3 p-3 rounded-xl active:bg-accent/60 transition-colors">
      <div className="w-10 h-10 rounded-full bg-primary/10 grid place-items-center shrink-0">
        <LomiMascot size={30} animated={false} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm truncate">{t("ai.title")}</div>
        <div className="text-xs text-muted-foreground truncate">{t("ai.rowHint")}</div>
      </div>
    </Link>
  );
}

// 12/11: chủ đề tâm sự mà lớp khung câu hay đáp lạc → để lớp tâm sự đáp (PRIORITY_THEMES = các chủ đề cụ thể ưu tiên, trừ mất người thân)
const FRAME_YIELD = new Set<string>([...PRIORITY_THEMES, "ex", "decline", "crush"]);
// 21/11 (bộ 60 đoạn, #14): tìm bạn / nhóm đi chơi — Quẹt → Làm quen và Cộng đồng.
const FIND_BUDDY = "Có 2 chỗ hợp nè 👇\n• **Quẹt → Làm quen (/quet)**: ghi nhu cầu kiểu “tìm bạn đi trekking cuối tuần”, chọn sở thích; ai hợp ý quẹt phải là hai bên **kết nối** và nhắn tin được\n• **Cộng đồng (/cong-dong)**: chọn khu vực của bạn → chủ đề *Chat chung* hoặc *Linh tinh* rồi rủ cả nhóm, nhiều người thấy cùng lúc\n\nĐi trekking với người mới quen thì hẹn chỗ đông người trước, báo người nhà lịch trình nha 🥾";
// 21/11 (bộ 60 đoạn, #59): góp vốn làm ăn chung — kiểm tra rủi ro thực tế (lời khuyên kinh doanh chung, không phải tư vấn tài chính cá nhân).
const GOP_VON = "Rút bài thì chỉ để tham khảo cho vui thôi nha 🔮 — chuyện bỏ 80 triệu thì nên kiểm tra rủi ro **bằng giấy bút** trước:\n• **Tính thử**: tiền mặt bằng, máy móc, nguyên liệu, lương; mỗi tháng cần bao nhiêu khách để hoà vốn; nếu 6 tháng đầu vắng thì còn trụ được không\n• **Thử nhỏ trước**: làm tại nhà / nhận khách quen vài tuần, xem có khách thật không rồi mới thuê mặt bằng\n• **Ghi rõ bằng giấy**: mỗi người góp bao nhiêu, chia lời – lỗ thế nào, ai làm việc gì, muốn rút ra thì sao — ký hai bên\n• **Bù kinh nghiệm**: bạn chưa có kinh nghiệm thì cho bạn đi học nghề / làm thử ở tiệm khác trước\n• Chỉ góp số tiền mà **mất hết cũng không ảnh hưởng cuộc sống**\n\nLomi không phải chuyên gia tài chính, nên số tiền lớn thì hỏi thêm người có kinh nghiệm mở tiệm thật nha.";

// 21/11: 3 lượt người dùng gần nhất (đã chuẩn hoá) — để câu hỏi nối hiểu đang nói về ưu đãi / doanh nghiệp.
const prevUB = (ms: { role: string; raw?: string; content: string }[]) => " " + ms.filter((m) => m.role === "user").slice(-3).map((m) => normalizeVi(m.raw ?? m.content)).join(" ") + " ";


// 21/11 (bộ 40 đoạn ChatGPT, nhóm A): lượt 4 hỏi VỀ CHÍNH mấy chỗ vừa tìm ("trong mấy quán đó quán nào…", "chốt giúp một chỗ")
//   hoặc ĐỔI Ý ("thôi đổi sang chỗ gần chợ") — trước: tìm lại danh sách chung từ đầu, hoặc "À, vậy hả 😮".
//   Không bịa tiện ích: nói rõ app có gì (đánh giá, ảnh, giờ chủ quán khai, ưu đãi) và cái gì phải hỏi chỗ đó.
const PICK_ASK: [RegExp, string, string][] = [
  [VN(/\b(cầu thang|leo (cầu thang|bậc|dốc)|bậc thang|tầng trệt)\b/), "lối đi (cầu thang, bậc thang)", "hỏi quán có **bàn ở tầng trệt, gần cửa** không và xin giữ bàn đó cho người lớn tuổi"],
  [VN(/\b(hoàng hôn|bình minh|mặt trời (lặn|mọc)|view)\b/), "hướng view (hoàng hôn / bình minh)", "xem **ảnh khách chụp** trong phần đánh giá của từng chỗ, rồi hỏi chủ quán chỗ ngồi nhìn hướng nào, mấy giờ đẹp nhất"],
  [VN(/\b(lẩu chay|món chay|ăn chay|đồ chay)\b/), "thực đơn chay", "hỏi quán có **món chay trong thực đơn** không, hay **làm riêng được không** (không thịt, không trứng, không nước mắm / nước dùng xương)"],
  [VN(/\b(đậu (ô tô|oto|xe)|đỗ (ô tô|xe)|bãi (xe|đỗ)|chỗ (đậu|để|gửi) (ô tô|xe))\b/), "chỗ đậu ô tô", "hỏi chỗ đó có **chỗ đậu ô tô** ngay tại chỗ không, hay phải gửi bãi gần đó"],
  [VN(/\b(nhà vệ sinh|toilet|wc)\b/), "nhà vệ sinh riêng hay chung", "hỏi rõ là **nhà vệ sinh riêng cho từng lều / phòng** hay **khu vệ sinh chung**, có nước nóng không"],
  [VN(/\b(hợp (cho |với )?(bé|trẻ|con)|cho bé|trẻ nhỏ|ít khói|quá khói|bị khói|khói (bếp|nướng))\b/), "mức phù hợp cho trẻ nhỏ (khói, không gian)", "hỏi quán có **khu ngồi thoáng, xa bếp nướng** không, có ghế cho bé không"],
  [VN(/\b(mở cửa|mở (lúc|tới|đến|sau)|còn mở|giờ mở|\d+ ?(giờ|h)( (sáng|tối|đêm))?)\b/), "giờ mở cửa thực tế", "trên thẻ mỗi chỗ có nhãn **Đang mở / Đã đóng** theo giờ chủ quán khai — nhưng giờ (nhất là khuya, sáng sớm) có thể đổi, nên **gọi trước** cho chắc"],
  [VN(/\b(dốc|đường vào|ít dốc|bằng phẳng)\b/), "địa hình đường vào (dốc, bậc)", "hỏi chủ nhà **đường vào có dốc / bậc không, xe tới tận cổng được không** — người già đi lại khó thì nói trước để họ chỉ lối dễ nhất"],
  [VN(/\b(trú (mưa|được)|mái che|khu (trú|che)|nhà bạt)\b/), "khu trú mưa / mái che", "hỏi chỗ đó có **khu mái che, nhà bạt** đủ cho cả nhóm không; mưa lớn thì có **đổi ngày / hoàn tiền** không"],
  [VN(/\b(wifi|wi fi|làm việc|ổ cắm|laptop)\b/), "wifi và chỗ ngồi làm việc", "hỏi quán **wifi có ổn không, có ổ cắm** gần bàn không, ngồi lâu 3 tiếng có ngại không"],
  [VN(/\b(phòng riêng|phòng vip|phòng kín)\b/), "phòng riêng", "hỏi rõ là **phòng riêng có cửa** hay chỉ là **bàn dài / khu riêng** — nhiều quán gọi bàn lớn là “phòng”"],
  [VN(/\b(thú cưng|con chó|chó (nhỏ|con|cưng|mình|nhà)|mang (theo )?chó|mèo|pet|cún)\b/), "chính sách thú cưng và phụ thu", "hỏi chỗ đó **có nhận thú cưng** không, **có phụ thu** không, có quy định gì (rọ mõm, không lên giường…)"],
  [VN(/\b(ô tô|oto|xe hơi)( \S+){0,4} (gần|tới|đến)|đi ô tô\b/), "đường cho ô tô tới điểm ngắm", "hỏi người địa phương / chủ chỗ đó **ô tô đi tới đâu thì phải gửi**, đoạn đi bộ còn lại bao xa; đường đèo sáng sớm có sương, đi chậm"],
  [VN(/\b(gần (hồ|chợ|trung tâm)|gần nhất)\b/), "khoảng cách chính xác", "bấm vào thẻ xem địa chỉ / bản đồ, hoặc bật vị trí để Lomi xếp theo khoảng cách"],
];
const PICK_Q = VN(/\b(trong (mấy|các|những|số|danh sách|đó)|(quán|chỗ|nơi|homestay) nào trong|trong số đó|mấy (quán|chỗ|homestay) (đó|này|kia|lúc nãy))\b/);
const PICK_BEST = VN(/\b(chốt (lại|giúp)?|chọn giúp|chọn (một|1) (chỗ|quán)|hợp nhất|phù hợp nhất|đáng đi nhất)\b/);
const PICK_CHANGE = VN(/^\s*(thôi |vậy |à |ờ )?(đổi sang|chuyển sang|đổi qua|thôi chọn|chọn (quán|chỗ) nào gần)\b/);
type PlacePick = { text?: string; change?: string; lead?: string };
function placePick(msgs: Msg[], raw: string): PlacePick | null {
  const nr = ` ${normalizeVi(raw)} `;
  const pm = msgs.filter((m) => m.role === "assistant").slice(-6).reverse().find((m) => (m.places?.length ?? 0) > 0);
  const places = ((pm?.places ?? []) as PlaceCard[]).slice(0, 3);
  const users = msgs.filter((m) => m.role === "user").slice(-4).map((m) => m.raw ?? m.content);
  if ((PICK_CHANGE.test(nr) || VN(/^\s*thôi\b/).test(nr)) && VN(/\b(gần|trong nhà|ngoài trời|yên tĩnh|đi bộ được|ít người|chỗ ngồi)\b/).test(nr)) {
    const uAll = ` ${normalizeVi(users.join(" ") + " " + raw)} `;
    if (VN(/\bgần chợ( đà lạt)?\b/).test(nr) && VN(/\b(đi chơi|chỗ chơi|buổi tối|đi dạo|hẹn hò|lãng mạn)\b/).test(uAll) && !VN(/\b(quán|cà phê|cafe|ăn|homestay)\b/).test(uAll))
      return { text: "Ok, đổi sang **quanh chợ Đà Lạt, đi bộ được** nha 👍 Buổi tối hai vợ chồng, không ồn, khoảng 300k thì Lomi gợi ý:\n• **Chợ đêm Đà Lạt** — ngay khu chợ: dạo, ăn vặt (bánh tráng nướng, sữa đậu nành), xem đồ len; hơi đông giờ cao điểm, đi sớm hoặc sau 21h đỡ chen hơn\n• **Dạo bờ hồ Xuân Hương** — từ chợ đi bộ vài phút là tới, buổi tối mát, yên, hợp đi dạo\n• **Quảng trường Lâm Viên** — đi bộ dọc hồ khoảng 20 phút, tối lên đèn đẹp\n• Kết thúc bằng **một quán cà phê nhìn ra hồ** cho yên tĩnh, tránh khu bar\n\nTối Đà Lạt lạnh nhanh, mang áo ấm nha. Muốn Lomi tìm quán cà phê / quán ăn gần chợ có trong app thì gõ “**quán cà phê gần chợ Đà Lạt**”." };
    const first = users.find((t) => !!detectSearch(t)) ?? users[0] ?? "";
    const want = raw.replace(/^\s*(thôi|vậy|à|ờ)\s+/iu, "").replace(/^(đổi sang|chuyển sang|đổi qua|thôi chọn|chọn)\s+/iu, "");
    return { change: `${first} ${want}`, lead: `Ok, Lomi tìm lại theo ý mới nha 👍 (${want.replace(/[.!?]+$/u, "").replace(/\s*(nhé|nha|nhá)$/u, "")})\n` };
  }
  const best = PICK_BEST.test(nr);
  if (!PICK_Q.test(nr) && !best) return null;
  if (!places.length && best) return null;
  const names = places.map((p) => `**${p.name}**`);
  const lst = names.length ? ` (${names.join(", ")})` : "";
  // so trên câu không dấu đã chuẩn hoá (bộ đọc câu có dấu đôi khi chặn chữ đã đoán dấu lại)
  let asks = PICK_ASK.filter(([re]) => new RegExp(re.source, "u").test(nr));
  // hỏi "hợp với bé" mà đang tìm CHỖ CHƠI (không phải quán ăn) → mẹo về hoạt động cho trẻ, không nói chuyện khói bếp
  if (VN(/\b(đi chơi|chỗ chơi|vui chơi|khu vui chơi|hoạt động)\b/).test(` ${normalizeVi(users.join(" "))} `))
    asks = asks.map((a) => a[1].startsWith("mức phù hợp cho trẻ") ? ([a[0], "hoạt động hợp với độ tuổi của bé", "hỏi chỗ đó có **trò chơi / hoạt động cho bé tuổi này** không (có giới hạn tuổi, chiều cao không), có phải **đi bộ xa, leo dốc** không, có chỗ nghỉ, nhà vệ sinh cho trẻ không"] as [RegExp, string, string]) : a);
  const u = ` ${normalizeVi(users.join(" "))} `;
  // cắm trại gần suối + mưa lớn → an toàn trước, không chọn "chỗ an toàn hơn" thay người dùng
  if (VN(/\b(suối|sông|thác|lòng hồ)\b/).test(u + nr) && VN(/\b(mưa (lớn|to)|mùa mưa|lũ)\b/).test(u + nr) && VN(/\b(cắm trại|camping|lều|ở lại|ngủ lại)\b/).test(u + nr))
    return { text: `⚠️ Với **mưa lớn** thì Lomi **không khuyên cắm trại sát suối** ở bất kỳ chỗ nào trong danh sách${lst} — nước suối có thể **dâng rất nhanh, lũ quét, sạt lở** ngay cả khi chỗ mình đứng chưa mưa nhiều.\n• Lomi chưa có dữ liệu địa hình từng khu nên không dám chọn “chỗ an toàn hơn” thay bạn\n• Hỏi khu cắm trại: **chỗ dựng lều có nền cao, cách xa lòng suối và vách đất** không; có khu nhà / mái che kiên cố để trú không; mưa lớn có **đổi ngày, hoàn tiền** không\n• Trước ngày đi xem **dự báo / cảnh báo mưa lớn**; có cảnh báo thì **hoãn chuyến** hoặc đổi sang homestay — nhóm có 2 bạn chưa có kinh nghiệm thì càng nên chọn phương án an toàn\n• Đang ở đó mà nước suối **đục, dâng nhanh, nghe tiếng ầm** → rời lên chỗ cao ngay, đừng đợi thu dọn đồ` };
  if (best) {
    const p = places[0];
    const why: string[] = [];
    if (p.rating) why.push(`đang được đánh giá cao nhất trong mấy chỗ Lomi gợi ý (${p.rating.toFixed(1)}⭐)`);
    if (p.offerCount) why.push(`đang có **${p.offerCount} ưu đãi** trong app`);
    if (p.distKm != null) why.push(`gần bạn nhất (khoảng ${p.distKm < 1 ? `${Math.round(p.distKm * 1000)}m` : `${p.distKm.toFixed(1)}km`})`);
    const crit: string[] = [];
    const price = u.match(/(\d+) ?k\b/);
    if (price) crit.push(`ngân sách khoảng ${price[1]}k`);
    if (VN(/\b(không thích vận động|ít đi bộ|không muốn đi bộ|không đi bộ nhiều|không thích đi bộ|ngại đi bộ|lười đi bộ)\b/).test(u)) crit.push("ít phải đi bộ");
    if (VN(/\b(bé|con nhỏ|trẻ nhỏ|trẻ em|em bé|con nít)\b/).test(u)) crit.push("hợp với bé");
    if (VN(/\b(cảnh đẹp|view|ngắm)\b/).test(u)) crit.push("cảnh đẹp");
    // 22/11 (test trên app thật): nhắc lại đúng tiêu chí đã nói khi đi ăn nhóm — trước câu chốt quán ăn lại nói "giá vé / mức phải đi bộ"
    const grp = u.match(/\b(\d+) ?(người|nguoi)\b/u);
    if (grp) crit.push(`nhóm ${grp[1]} người`);
    else if (VN(/\b(nhóm|đi đông|cả nhà|gia đình)\b/).test(u)) crit.push("đi nhóm đông");
    if (VN(/\b(người già|người lớn tuổi|ông bà|người cao tuổi|bố mẹ già|ba mẹ già)\b/).test(u)) crit.push("có người lớn tuổi");
    if (VN(/\b(cầu thang|bậc thang|leo dốc)\b/).test(u)) crit.push("ít cầu thang");
    return { text: `${places.length > 1 ? `Nếu phải chốt một chỗ trong ${names.join(", ")}, Lomi nghiêng về **${p.name}**` : `Trong mấy chỗ Lomi tìm được thì hợp nhất hiện có **${p.name}**`}${why.length ? ` — vì ${why.join(", ")}` : ""}.\n\nNói thật là Lomi **chưa kiểm được** chỗ đó có hợp hết tiêu chí của bạn${crit.length ? ` (${crit.join(", ")})` : ""} hay không — dữ liệu trong app chưa ghi đủ những chi tiết này của từng chỗ. Bạn bấm vào thẻ **${p.name}** xem ảnh, đánh giá, rồi nhắn hỏi chủ chỗ đó trước khi đi cho chắc nha.` };
  }
  const lab = asks.length ? asks.map((a) => a[1]).join(", ") : "chi tiết này";
  const tips = asks.length ? asks.map((a) => `• ${a[2]}`) : ["• bấm vào thẻ từng chỗ xem ảnh, đánh giá, rồi nhắn / gọi hỏi chủ chỗ đó"];
  return { text: `Trong mấy chỗ Lomi vừa gợi ý${lst}, Lomi **chưa có dữ liệu về ${lab}** của từng chỗ nên không dám chọn bừa 🙏\n${tips.join("\n")}\n\n📞 Hỏi xong chỗ nào ổn thì chốt chỗ đó nha — mỗi thẻ có nút **Gọi / Nhắn tin**.` };
}

// 22/11 (ChatGPT chấm lần 2, #34–#39): hỏi chi tiết chỗ vừa gợi ý → nhắc lại ĐÚNG mấy chỗ đó + tiêu chí người dùng đã nêu, rồi mới nói thiếu dữ liệu
function placeCtxNote(msgs: Msg[], raw: string): { head: string; ask: string } {
  const pm = msgs.filter((m) => m.role === "assistant").slice(-6).reverse().find((m) => (m.places?.length ?? 0) > 0);
  const names = ((pm?.places ?? []) as { name: string }[]).slice(0, 3).map((p) => `**${p.name}**`);
  const u = ` ${msgs.filter((m) => m.role === "user").slice(-4).map((m) => normalizeVi(m.raw ?? m.content)).join(" ")} ${normalizeVi(raw)} `;
  const c: string[] = [];
  const price = u.match(new RegExp(normalizeVi("(dưới|khoảng|tầm) \\d+ ?(k|nghìn|ngàn)"), "u"));
  if (price) c.push(`giá ${price[0]} / người`);
  if (VN(/\b(ô tô|oto|xe 7 chỗ|xe hơi)\b/).test(u)) c.push("có chỗ đậu ô tô");
  else if (VN(/\b(đậu xe máy|gửi xe máy)\b/).test(u)) c.push("chỗ để xe máy cho cả nhóm");
  if (VN(/\b(không (dùng |có )?hành tỏi|thuần chay)\b/).test(u)) c.push("món chay **không hành tỏi**");
  else if (VN(/\b(ăn chay|món chay)\b/).test(u)) c.push("có món chay (không trứng, không mỡ hành, chấm xì dầu)");
  const kid = u.match(new RegExp(normalizeVi("bé (\\d+) tuổi"), "u"));
  if (kid) c.push(`hợp với bé ${kid[1]} tuổi, có nhà vệ sinh, chỗ ba mẹ ngồi chờ`);
  if (VN(/\b(đầu gối|đau gối|lớn tuổi|đi khó)\b/).test(u)) c.push("ít bậc thang, đậu xe gần cổng");
  if (VN(/\b(\d+|tám|sáu|mười) người\b/).test(u) || VN(/\bnhóm\b/).test(u)) { const g = u.match(new RegExp(normalizeVi("(\\d+) người"), "u")); if (g) c.push(`chỗ ngồi cho ${g[1]} người`); }
  if (VN(/\b(\d+) ?(giờ|h) (tối|sáng)\b/).test(normalizeVi(raw))) { const h = normalizeVi(raw).match(/(\d+) ?(gio|h) (toi|sang)/); if (h) c.push(`còn nhận khách lúc ${h[1]} giờ ${h[3] === "toi" ? "tối" : "sáng"} không`); }
  return {
    head: names.length ? `Với mấy chỗ Lomi vừa gợi ý (${names.join(", ")}):\n` : "",
    ask: c.length ? `\n📞 Khi gọi / nhắn ${names.length ? names.join(", ") : "chỗ đó"}, hỏi gộp luôn: ${c.join("; ")}.` : names.length ? `\n📞 Mấy chỗ lúc nãy: ${names.join(", ")} — bấm vào thẻ để gọi / nhắn hỏi.` : "",
  };
}
const TAB_ICON: Record<LomiTab, typeof Smile> = {
  heart: MessageCircleHeart,
  health: Stethoscope,
  food: MapPinned,
  cook: ChefHat,
  tarot: Sparkles,
  biz: BriefcaseBusiness,
  app: Smartphone,
};

/** 06/12: câu "có dấu" = có chữ gõ dấu và ít nhất 1/5 số chữ có dấu (nhiều chữ tiếng Việt vốn không dấu: em, tay, ra…). */
const accentedText = (t: string) => { const ws = t.normalize("NFC").match(/\p{L}+/gu) ?? []; const m = ws.filter((w) => /\P{ASCII}/u.test(w)).length; return m > 0 && m / Math.max(1, ws.length) >= 0.2; };
const ACCENT_ASK = "Bạn gõ lại **có dấu** giúp Lomi nha 🙏 Lomi chỉ đọc chắc câu có dấu — câu không dấu dễ bị hiểu sai nghĩa (vd “dang” có thể là đang, đáng, dâng…), mà hiểu sai thì trả lời sai.\n\n⚠️ Nếu đang khẩn cấp: cấp cứu **115**, cháy **114**, công an **113**.";

export default function AiAssistant() {
  const goBack = useGoBack();
  // 01/10 (theo ý Kir): khung chat Lomi nằm GIỮA thanh trên của app (logo, tin nhắn, thông báo) và thanh điều hướng
  // dưới — cùng cách tính chiều cao với trang tin nhắn (--vvh, --header-h, --bottom-nav-h do Layout đo).
  return (
    <div className="flex flex-col h-[calc(var(--vvh,100dvh)-var(--header-h,3.5rem)-var(--bottom-nav-h,5rem))]">
      <AiChat onBack={() => goBack("/tin-nhan")} className="h-full w-full max-w-2xl mx-auto" />
    </div>
  );
}

/** Khung chat AI dùng chung cho trang /tro-ly-ai và bảng nổi mở từ bong bóng. */
export function AiChat({
  onBack,
  onClose,
  className,
}: {
  onBack?: () => void;
  onClose?: () => void;
  className?: string;
}) {
  const nav = useNavigate();
  const { t } = useLanguage();
  const { user, profile, isAdmin } = useAuth();
  const [quota, setQuota] = useState<Quota | null>(null);
  const [history, setMsgs] = useState<Msg[]>([]);
  // Chỉ giới hạn ngữ cảnh suy luận. Giữ đủ tin cho giao diện, phản hồi và lưu trữ.
  const boundary = history.map((m) => !!m.startsTopic).lastIndexOf(true);
  let msgs = boundary < 0 ? history : history.slice(boundary);
  let topicMessage: string | undefined;
  // Nút ⁉️ (01/10): tin Lomi đang được báo cáo (vị trí trong msgs).
  const [fbIdx, setFbIdx] = useState<number | null>(null);
  // 27/11 tối (Kir duyệt): AI tự bật, không hỏi đồng ý — lần đầu Lomi nhờ AI trả lời thì báo một lần (chỉ nút OK).
  const [aiNotice, setAiNotice] = useState(false);
  const noteAi = () => {
    try {
      const k = `lomi_ai_notice_${user.id}`;
      if (!localStorage.getItem(k)) {
        localStorage.setItem(k, "1");
        setAiNotice(true);
      }
    } catch {
      /* bỏ qua */
    }
  };
  // 15/10 (theo ý Kir): chạm vào một tin nhắn → hiện nút Sao chép ngay dưới tin đó.
  const [copyIdx, setCopyIdx] = useState<number | null>(null);
  const [fbReason, setFbReason] = useState<FeedbackReason>("unknown");
  const [fbNote, setFbNote] = useState("");
  const [fbBusy, setFbBusy] = useState(false);
  const feedbackLockRef = useRef(false);
  const [input, setInput] = useState("");
  // 18/11 — chủ đề đang chọn (lib/lomiTab). Gắn vào biến dùng chung để luồng xử lý tin đọc được; nhớ lựa chọn trên máy.
  const [tab, setTabState] = useState<LomiTab | null>(() => loadLomiTab());
  lomiTab.cur = tab;
  const setTab = (v: LomiTab | null) => {
    lomiTab.cur = v;
    saveLomiTab(v);
    setTabState(v);
  };
  const [busy, setBusy] = useState(false);
  // 27/11: tin tâm sự đang chờ người dùng đồng ý gửi cho dịch vụ AI (lần đầu ở tab Tâm sự)
  const [err, setErr] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(lomiSoundOn);
  useEffect(() => onLomiSoundChange(setSoundOn), []);
  const { lang } = useLanguage();
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const chatScroll = useLomiChatScroll(history);
  // Tin người dùng gõ teen code ("nyc có quay lại khum") → Lomi hiểu bằng bản chữ chuẩn, nhưng khung chat
  // vẫn hiện đúng chữ họ gõ: push() đổi lại nội dung tin của người dùng từ bản chuẩn về bản gốc.
  const shownRef = useRef<{ from: string; to: string } | null>(null);
  const routeShowRef = useRef<string | null>(null);
  // 28/11: lượt chạy lại câu AI viết lại — loại việc AI nhận ra + câu dự phòng (dùng khi máy trả lời lệch loại); done = đã thay / đã xét
  const routeAltRef = useRef<{ kind?: RouteKind; alt?: string; done?: boolean } | null>(null);
  // 31/10: tin hỏi HAI chuyện khác nhau ("đau đầu uống gì, mà quán phở nào ngon") — trả lời ý đầu, ý sau thành nút bấm gửi tiếp.
  const splitRef = useRef<string | null>(null);
  // 31/10 (list 7): câu thấu cảm cho vế cảm xúc đứng trước một câu hỏi việc ("buồn quá, mà tìm quán…") — gắn đầu câu đáp kế tiếp
  const emoRef = useRef<string | null>(null);
  // câu người dùng đã được hiểu lại (thay "nó", lấy ý thứ 2…) → bỏ qua chốt "lạc đề" so trên câu gốc
  const rewroteRef = useRef(false);
  // Mạch chuyện (lib/lomiStory) của tin trước: câu đáp của lớp khác (kiến thức sức khoẻ, xã giao, chưa hiểu…) vẫn giữ mạch thêm tối đa
  // 2 lượt — trừ khi câu đáp mở hẳn một việc khác (bói bài, tìm quán, tư vấn kinh doanh, hỏi app). Xem localReply().
  const carryRef = useRef<{ thread: Thread; about?: Msg["about"] } | null>(null);
  // Lượt bói rút SAU thời điểm mở khung chat mới có hiệu ứng lật bài (lịch sử cũ hiện ngửa sẵn).
  const openedAt = useRef(Date.now());
  // Popup "Lá bài hôm nay" — mở Lomi lần đầu trong ngày (components/LomiDailyCard).
  const [daily, setDaily] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [topList, setTopList] = useState<Topic[] | null>(null);

  const loadQuota = async () => {
    const { data } = await supabase.rpc("get_my_ai_quota");
    if (data) setQuota(data as Quota);
  };

  const historyUserId = user?.id;
  useEffect(() => {
    if (!historyUserId) return;
    setMsgs(loadHistory(historyUserId));
    void loadQuota();
    void loadTaught();
    setDaily(shouldShowDaily(historyUserId));
    // 10/10: tải sẵn từ điển khôi phục dấu (chunk riêng ~330 KB nén) lúc rảnh, để câu không dấu đầu tiên không phải chờ.
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => void loadViModel());
    else setTimeout(() => void loadViModel(), 1500);
  }, [historyUserId]);

  // Ô nhập tự cao theo nội dung (tối đa max-h-32) — câu gợi ý điền sẵn dài 2 dòng vẫn đọc được hết.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
    // Chỉ hiện thanh cuộn khi vượt max-h-32 (128px) — trước đây luôn lòi ▲▼ dù mới 1 dòng.
    el.style.overflowY = el.scrollHeight > 128 ? "auto" : "hidden";
    // 22/11: đổi chủ đề là đổi câu gợi ý (placeholder) — phải đo lại, không thì gợi ý 2 dòng bị khuất nửa dưới.
  }, [input, tab, lang]);

  // 20/10 (audit): hook phải gọi TRƯỚC lần return sớm — trước đây useRef nằm sau dòng này, đăng nhập / đăng xuất khi khung chat đang mở
  //   làm React báo "rendered more hooks than during the previous render" và khung chat sập.
  const rawRef = useRef<string | null>(null); // câu người dùng gõ nguyên văn của lượt đang xử lý
  // 05/12 chiều (bộ GPT-3601–4030): câu than CƠ THỂ ("đổi kem dưỡng, da mặt nóng rát và bong từng mảng", "đau vùng chậu trước kỳ kinh",
  //   "bụng to dần, chân phù", "phân bạc màu như đất sét") không có chữ cảm xúc → không mở mạch tâm sự ("Lomi rất tiếc về sự mất mát…")
  const bodyOnlyNow = (q: string) => {
    const t = rawRef.current ?? q;
    const part = bodyComplaint(t);
    if (!part) return false;
    const low = ` ${t.normalize("NFC").toLowerCase()} `;
    // chữ cảm xúc / chuyện với người khác → vẫn là tâm sự ("bị sếp chửi trước mặt, nhục ghê", "tim nhói mỗi lần nghĩ tới người ta")
    if (/(?<![\p{L}])(buồn|chán|cô đơn|tủi|khóc|tâm trạng|stress|áp lực|lo âu|lo lắng|sợ|mất ngủ|tuyệt vọng|chia tay|người yêu|nhớ|nhục|xấu hổ|quê|ghen|giận|chửi|mắng|cãi|người ta|nghĩ tới|nghĩ đến|gặp cổ|gặp ảnh|thương)(?![\p{L}])/u.test(low)) return false;
    // bộ phận hay dùng nghĩa bóng (tim, mặt, đầu, ngực, người) chỉ tính khi có triệu chứng thân thể rõ
    if (/^(tim|mặt|đầu|ngực|người|lòng)$/u.test(part) && !/(?<![\p{L}])(sưng|phù|bong|rát|ngứa|chảy|sốt|ra máu|tê|nổi|đau nhức|nôn)(?![\p{L}])/u.test(low)) return false;
    return true;
  };
  const kitchenOrBizNow = (q: string) => {
    const t = ` ${normalizeVi(rawRef.current ?? q)} `;
    if (VN(/\b(bệnh|đau|tiểu đường|huyết áp|gout|bầu|mang thai|bé|trẻ|dị ứng|tác dụng|tốt cho|có hại|tính nóng|tính mát|ung thư|độc|an toàn)\b/).test(t)) return false;
    return VN(/\b(nồi canh|nồi lẩu|lỡ (tay )?(cho|nêm|bỏ)|cân lại vị|nêm nhạt|nêm đậm|nồi chiên|lò nướng|nhiệt độ (với|và)? ?thời gian|bao nhiêu độ|nước chấm|công thức|sơ chế|cách làm món)\b/).test(t) ||
      VN(/\b(bán|buôn bán|mở quán|kinh doanh)\b/).test(t) && VN(/\b(khách|đơn|doanh thu|nhân viên)\b/).test(t);
  };
  // (05/12 đêm: câu không than buồn — "nay a làm được việc mà tuần trước nghĩ không làm nổi", "chỉ muốn nói linh tinh" — không mở mạch buồn mặc định)
  const heartStartB: typeof heartStart = (q, ...rest) => { if (bodyOnlyNow(q)) return null; if (detectBizTopic(rawRef.current ?? q) && looksLikeBizQuestion(rawRef.current ?? q) && VN(/\b(khách|nhân viên|đơn hàng|quán (tôi|mình|em)|shop (tôi|mình|em))\b/).test(` ${normalizeVi(rawRef.current ?? q)} `)) return null; const h = heartStart(q, ...rest); return h && /^(sad|tired|lonely)$/.test(h.theme) && notDistress(rawRef.current ?? q) ? null : h; };
  const readRef = useRef<string | null>(null); // 02/12 (viCore): câu đã sửa lỗi gõ + đoán dấu — lõi đọc câu (readVi / routeVi) đọc câu này
  const coreRef = useRef<string | null>(null); // (12/11) phần ý chính khi câu có lời mở đầu xã giao ("cho mình hỏi về sốt" → "sốt")
  const vetoBusyRef = useRef(false);
  const riskRef = useRef<RiskScan | null>(null); // 14/11: kết quả quét rủi ro của lượt đang xử lý (xem chú thích ở localReply)
  if (!user) return <div className="p-8 text-center text-sm text-muted-foreground">{t("community.needLogin")}</div>;

  const left = quota ? Math.max(0, quota.limit - quota.used) : null;

  // ── 04/12 tối — BỘ PHÂN LOẠI PHỦ QUYẾT MẢNG (BAO_CAO §22–23) ───────────────────────────────────────────────────────────────────
  //   Bộ GPT-2101–2300 (chưa thấy): bộ phân loại đoán đúng mảng 172/180, kể cả 18/18 câu Lomi SAI TỰ TIN — lỗi là chuỗi luật "khớp trước
  //   thắng" để một chữ khoá giành câu ("nướng cá" → quán lẩu nướng, "khuyến mãi" → mục Ưu đãi). Đo trên câu chưa thấy + 2 bộ giữ riêng:
  //   bộ phân loại ≥ 80% và bỏ xa mảng thứ hai ≥ 50 điểm thì khi bất đồng với luật nó đúng 51/54 lần (luật đúng 1) → đổi sang mảng của nó.
  //   Chạy ở push() nên phủ được cả các nhánh tự gửi (answerFaq, doTarot, chitChat…). Chỉ ở lượt không có mạch dở; không bao giờ đụng
  //   lời an toàn / từ chối / khung riêng; tâm sự → chuyện vui không đổi ("buồn quá trời quá đất luôn á" là tâm sự thật).
  const vetoOf = (rawNow: string, asked: string, reply: Msg, prevA: Msg | undefined): { msg?: Msg; act?: () => void } | null => {
    if (lang === "en" || isSafetyReply(reply) || !plainMsg(prevA) || riskRef.current?.any) return null;
    if (/^(refuse|frame-|arb-|tip-|veto-|grp-health|route-alt)/.test(reply.routed ?? "") || reply.tarotAwait || reply.tarotRef || reply.thread || reply.pal || reply.claude) return null;
    if (looksEnglish(rawNow)) return null;
    // Giữ đúng câu người dùng chọn trong danh sách hướng dẫn.
    if (reply.faqId && (exactFaq(rawNow) ?? specificFaq(rawNow))?.id === reply.faqId) return null;
    if (reply.routed === "faq-pair") return null;
    const ctV = rawNow.trim().split(/\s+/).length <= 40 ? readVi(rawNow).sig.classification() : null;
    const curV = layerOf(reply as unknown as Record<string, unknown> & { content: string });
    if (!ctV || ctV.p < 0.8 || ctV.p - ctV.second < 0.5 || ctV.label === curV || ctV.label === "safety" || curV === "safety") return null;
    // (chỉ phủ quyết câu đáp NỘI DUNG của mảng khác — thẻ app, tư vấn kinh doanh, món / quán, thẻ sức khoẻ, lá bài — hoặc câu Lomi bí.
    //   Câu trò chuyện / tâm sự / hỏi lại riêng của các lớp trước là lời có chủ đích (từ chối rút bài vì tiền bạc lớn, hỏi lại "mua cái nào"…) — giữ.)
    const genAsk = /đang (phân vân|cân nhắc) (chuyện gì|giữa)/u.test(reply.content) && ctV.p >= 0.85 && ["food", "health", "biz", "faq"].includes(ctV.label);
    const weakV = curV === "unknown" || !!reply.stuck || genAsk;
    if (!weakV && !["faq", "biz", "food", "health", "tarot"].includes(curV)) return null;
    if ((ctV.label === "tarot" || ctV.label === "heart") && !weakV) return null;
    if (ctV.label === "askback" && !weakV && !["faq", "biz", "food", "health"].includes(curV)) return null;
    if (ctV.label === "chat" && !weakV && !phaticAsk(rawNow)) return null;
    if (reply.tarotGate || (reply.quick?.length && weakV && ctV.label === "askback")) return null;
    // (câu đáp có nguồn — thẻ FSA, NHS… — và câu Lomi đang hỏi lại cho rõ là lời có chủ đích; câu hỏi về app mà đang đáp bằng thẻ app — giữ)
    // (câu hỏi lại CHUNG kiểu "đang phân vân chuyện gì nè?" cho câu hỏi chọn A hay B trong một mảng rõ — "cho gạo rang vào từ đầu hay đợi sôi" —
    //   không phải hỏi lại có chủ đích → vẫn được đổi khi bộ phân loại rất chắc)
    if (reply.src || /📚 Nguồn|Nguồn:|FSA|NHS/u.test(reply.content) || (/\?\s*$|đang nói (về|tới)/u.test(reply.content.trim()) && !genAsk)) return null;
    if ((ctV.label === "faq" && reply.faqId) || (ctV.label === "health" && (reply.health || reply.med)) || (ctV.label === "biz" && reply.biz)) return null; // câu đáp đã có nội dung đúng mảng đó
    if (curV === "faq" && reply.faqId && !(ctV.label === "chat" && phaticAsk(rawNow)) && !(ctV.label === "health" && healthishAsk(rawNow)) && (isAppish(rawNow) || ctV.p < 0.9 || VN(/\b(đăng|tạo|sửa|xoá|xóa|đổi|bật|tắt|cài|tải|ghim|ẩn|chặn|báo cáo|nhắn|gửi|lưu)\b/).test(` ${normalizeVi(rawNow)} `))) return null;
    const docV = readVi(rawNow);
    if ((curV === "heart" && ctV.label === "chat" && (docV.sig.feeling() || VN(/\b(buồn|chán|mệt|khóc|tủi|cô đơn|nhớ|stress|áp lực|vui|ngủ ngon|hạnh phúc|giận|lo|sợ|thương)\b/).test(` ${normalizeVi(rawNow)} `))) || dangerOf(rawNow)) return null;
    let nv: Msg | null = null;
    if (ctV.label === "food") {
      const ct = cookTip(rawNow);
      const itV = ct ? null : detectSearch(rawNow);
      if (ct) nv = { role: "assistant", content: ct.text, local: true, routed: `tip-${ct.id}` };
      else if (itV)
        return {
          act: () => {
            const userV: Msg = { role: "user", content: asked, local: true, raw: rawNow };
            void (async () => {
              setBusy(true);
              try {
                const dV = itV.mode !== "go" ? detectDish(rawNow) : undefined;
                const res = dV ? await runDishSearch(dV, []) : await runSearch(itV, []);
                vetoBusyRef.current = true;
                push([userV, { role: "assistant", content: res.text, local: true, places: res.places, quick: res.quick, ...(dV ? { dish: dV.id } : { search: itV }), routed: "veto-food" }]);
              } finally {
                vetoBusyRef.current = false;
                setBusy(false);
              }
            })();
          },
        };
    } else if (ctV.label === "tarot") {
      if (!reply.health && !reply.med && !reply.tarot) return { act: () => doTarot(rawNow, asked) };
    } else if (ctV.label === "chat") {
      if (rawNow.trim().split(/\s+/).length <= 14) nv = { role: "assistant", content: phaticReply(rawNow), local: true };
    } else if (ctV.label === "askback") {
      nv = { role: "assistant", content: "Bạn đang nói tới chuyện nào ha 🤔 Kể Lomi nghe cụ thể hơn một chút (đang hỏi về cái gì, chọn giữa những gì) để Lomi trả lời đúng ý nha.", local: true };
    } else if (ctV.label === "health") {
      nv = healthishAsk(rawNow) ? { role: "assistant", content: healthTriage(rawNow), local: true, health: {} } : evidenceReply("health", rawNow, docV, curV);
    } else nv = evidenceReply(ctV.label, rawNow, docV, curV);
    return nv ? { msg: { ...nv, routed: nv.routed ?? `veto-${ctV.label}`, ...(import.meta.env.DEV ? { evWhy: `phủ quyết: ${curV} → ${ctV.label} ${(ctV.p * 100).toFixed(0)}%` } : {}) } } : null;
  };

  const push = (add: Msg[]) => {
    // 04/12 tối: phủ quyết mảng (vetoOf ở trên) — một lượt hỏi đáp [câu người dùng, câu Lomi] của lượt đang xử lý
    if (!vetoBusyRef.current && add.length === 2 && add[0].role === "user" && add[1].role === "assistant" && rawRef.current && !routeAltRef.current?.alt) {
      const prevV = [...msgs].reverse().find((m) => m.role === "assistant");
      const lastV = msgs[msgs.length - 1];
      const vt = lastV && lastV.role === "assistant" && lastV !== prevV ? null : vetoOf(rawRef.current, add[0].content, add[1], prevV);
      if (vt?.act) {
        vetoBusyRef.current = true;
        try {
          vt.act();
        } finally {
          vetoBusyRef.current = false;
        }
        return msgs;
      }
      if (vt?.msg) add = [add[0], vt.msg];
    }
    carryRef.current = null; // mạch chuyện chỉ được giữ qua localReply của đúng lượt đang xử lý
    const sh = shownRef.current;
    if (sh) add = add.map((m) => (m.role === "user" && m.content === sh.from ? { ...m, content: sh.to } : m));
    // 28/11: câu đã được AI viết lại cho phần trên máy → bong bóng vẫn hiện đúng câu người dùng gõ.
    const rs = routeShowRef.current;
    if (rs) add = add.map((m) => (m.role === "user" ? { ...m, content: rs, raw: rs } : m));
    // 28/11: máy trả lời câu viết lại mà LỆCH loại việc AI đã nhận ra (vd hỏi tìm chỗ mà ra thẻ bệnh) → dùng câu dự phòng của AI.
    const ra = routeAltRef.current;
    if (ra && !ra.done && add.some((m) => m.role === "assistant")) {
      ra.done = true;
      const fi = add.findIndex((m) => m.role === "assistant");
      if (ra.alt && !routeKindOk(ra.kind, add[fi])) add = add.map((m, i) => (i === fi ? { role: "assistant", content: ra.alt!, local: true, claude: true, routed: "route-alt" } : m));
    }
    // 15/10 (Kir): câu đáp sức khoẻ không đọc tên cơ quan ("NHS: …") và không kèm dòng nguồn — nguồn cất vào src, hỏi mới nói (lib/lomiCite).
    add = add.map((m) => {
      if (m.role !== "assistant") return m;
      const t = tidyCited(m.content);
      return t.src ? { ...m, content: t.text, src: t.src } : t.text !== m.content ? { ...m, content: t.text } : m;
    });
    // Xưng hô đối xứng (anh/chị/em/bạn) theo cách người dùng tự xưng — lib/lomiAddress.
    if (lang !== "en") {
      const addr = loadMem(user.id).addr;
      if (addr && addr !== "bạn") add = add.map((m) => (m.role === "assistant" ? { ...m, content: speak(m.content, addr) } : m));
    }
    const em = emoRef.current;
    if (em && add.some((m) => m.role === "assistant")) {
      emoRef.current = null;
      const fi = add.findIndex((m) => m.role === "assistant");
      add = add.map((m, i) => (i === fi && !/^(🚨|⚠️)/u.test(m.content) ? { ...m, content: `${em}\n\n${m.content}` } : m));
    }
    const sp = splitRef.current;
    if (sp && add.some((m) => m.role === "assistant")) {
      splitRef.current = null;
      const li = add.map((m) => m.role).lastIndexOf("assistant");
      add = add.map((m, i) => (i === li ? { ...m, content: `${m.content}\n\n💬 Còn ý “${sp}” — bấm nút bên dưới để Lomi trả lời tiếp nha.`, quick: [sp, ...(m.quick ?? []).slice(0, 2)] } : m));
    }
    const original = topicMessage;
    if (original) add = add.map((m) => m.role === "user" ? { ...m, content: original, startsTopic: true } : m);
    if (add[0]?.role === "user" && add[1]?.role === "assistant" && (add[1].sx || add[1].health || add[1].med)) {
      const patient = add[1].patient ?? patientRole(add[0].raw ?? add[0].content) ?? (!original ? history.at(-1)?.patient : undefined);
      const measured = add[1].sx?.includes("kid") || patient && /^(?:bé|con|cháu|trẻ)(?: |$)/.test(patient)
        ? childTemperature(add[0].raw ?? add[0].content) : undefined;
      if (patient || measured !== undefined) add = add.map((m, i) => i === 1 ? { ...m, patient, childTemp: m.childTemp ?? measured } : m);
    }
    const next = [...history, ...add];
    setMsgs(next);
    saveHistory(user.id, next);
    return next;
  };

  // Trả lời ngay từ danh sách soạn sẵn (lomiFaq) — không gọi AI. 30/09: bỏ mục "Câu hỏi thường gặp"
  // trên giao diện theo ý Kir, nhưng vẫn âm thầm dùng để trả lời nhanh + đúng các câu về cách dùng app.
  const answerFaq = (f: Faq, asked?: string, faqScope?: string[]) => {
    setErr(null);
    topicHit(`faq:${f.id}`);
    const q = asked ?? (lang === "en" ? f.q.en : f.q.vi);
    // 03/12 khuya (AN TOÀN): câu nguy hiểm mà trùng chữ một câu hỏi app ("bị chặn đầu hẻm đòi tiền" ↔ "chặn người dùng") — mọi đường
    //   vào câu hỏi app đều phải nhường lời an toàn (answerFaq đẩy thẳng câu đáp, không qua cửa ra localReply).
    const dkF = asked && lang !== "en" ? dangerOf(asked) : null;
    if (dkF) {
      push([
        { role: "user", content: q, local: true },
        { role: "assistant", content: dangerText(dkF), local: true, routed: `frame-${dkF}` },
      ]);
      return;
    }
    // Gợi ý 2 câu liên quan (cùng nhóm) để hỏi tiếp cho mượt.
    const rel = relatedFaqs(f, 2).map((x) => (lang === "en" ? x.q.en : x.q.vi));
    push([
      { role: "user", content: q, local: true },
      { role: "assistant", content: lang === "en" ? f.a.en : f.a.vi, local: true, ask: AI_ENABLED ? asked : undefined, quick: faqScope ?? rel, faqId: f.id, faqScope },
    ]);
    lomiSound("msg");
  };

  const en = lang === "en";
  const bizLabel = (k: string) => t(`type.${k}`);

  // ── Bói Tarot kiểu hỏi – đáp (30/09 r2) ──
  // Chưa có câu hỏi → Lomi hỏi lại bằng lời (kèm vài gợi ý nhỏ), tin kế tiếp được hiểu là câu hỏi.
  const askTarot = (asked?: string, intro?: string) => {
    setErr(null);
    push([
      ...(asked ? [{ role: "user" as const, content: asked, local: true }] : []),
      {
        role: "assistant",
        content: intro ?? (en ? TAROT_ASK.en : TAROT_ASK.vi),
        local: true,
        tarotAwait: true,
        quick: TAROT_SUGGEST.map((x) => (en ? x.en : x.vi)).filter(Boolean),
      },
    ]);
    lomiSound("pop");
  };
  // Rút bài cho câu hỏi (rỗng = thông điệp hôm nay) và trả lời ngay trên máy.
  const doTarot = (question: string, asked: string, context?: string, pile?: { number: number; piles: ReturnType<typeof dealTarotPiles> }, remaining?: TarotTopics) => {
    setErr(null);
    // Câu gõ đầy đủ (kể cả phần kể chuyện trước chữ "bói") giúp Lomi hiểu tâm trạng người hỏi.
    // 08/10: chỉ coi là "có chuyện kể kèm" khi ngoài câu hỏi và mấy chữ nhờ bói ra còn ít nhất vài từ — nếu không,
    // "bói tarot xem người ấy còn tình cảm không" (câu đầu tiên) bị mở đầu bằng "Nối tiếp chuyện mình đang nói lúc nãy".
    const extra = normalizeVi(asked).replace(normalizeVi(question), " ").replace(VN(/\b(bói|bóc|bốc|ơi|đc|được|không|khôg|ko|tarot|xem|rút|bài|lá|trải|giúp|giùm|dùm|cho|mình|em|e|a|anh|chị|lomi|đi|nha|nhé|nhe|thử|coi|về|chuyện|một|ba|năm|mười|1|3|5|10|ơi|với)\b/g), " ").trim();
    let ctx = context ?? (question && extra.split(/\s+/).filter(Boolean).length >= 3 ? asked : undefined);
    // "trải 5 lá về tiền bạc": số lá nằm ngoài phần câu hỏi → vẫn phải rút đúng 5 lá.
    if (!ctx && question && ((spreadFromText(asked) && !spreadFromText(question)) || (oneCardAsk(asked) && !oneCardAsk(question)))) ctx = asked;
    // Câu hỏi chung chung ("bao giờ mọi chuyện ổn hơn") → ghép thêm hoàn cảnh Lomi nhớ (vd đang tìm việc).
    const sit = situationContext(loadMem(user.id));
    if (question && sit && questionTopic(question) === "general") ctx = `${ctx ?? asked}. ${sit}`;
    // 12/10 — RANH GIỚI TAROT – Y KHOA (lib/lomiTarotGate): mọi trải bài theo câu hỏi đều qua cửa này.
    //   • câu hỏi chẩn đoán / tiên lượng / sống chết / quyết định điều trị / thai kỳ → KHÔNG trải bài, nói rõ giới hạn và chỉ về bác sĩ
    //     (mạch chuyện đang theo — vd mẹ đang nằm viện — vẫn được giữ);
    //   • xin bài về cách giữ tinh thần, đối diện với bệnh → bói bằng câu hỏi chiêm nghiệm chuẩn, lá bài không nhắc tới bệnh hay thuốc.
    //   • đang nói dở chuyện một người ốm (mạch chăm người ốm còn đó, hoặc Lomi vừa từ chối một câu hỏi y khoa) thì câu hỏi chung chung
    //     về "sắp tới" cũng là hỏi bệnh → không trải bài; câu khác ("nên làm gì cho mẹ vui") bói được, mở bài bằng giọng trầm.
    const lastM = msgs[msgs.length - 1];
    const sick = carryRef.current?.thread?.kind === "care" || (lastM?.role === "assistant" && lastM.tarotGate === "medical");
    // (12/11: "Đừng bói sức khỏe, rút bài giúp mình xem công việc tháng tới thôi" — vế sức khoẻ đã bị gạt đi, câu hỏi thật là công việc)
    const NEG_MED = /(?:^|[\s,;.])(?:đừng|không|ko|khỏi|thôi|chẳng)\s+(?:cần\s+)?(?:bói|xem|coi|hỏi)(?:\s+về)?\s+(?:sức\s+kh(?:oẻ|ỏe|oe)|bệnh(?:\s+tật)?)[^,.;]*[,.;]?/giu;
    const negMed = new RegExp(NEG_MED.source, "iu").test(asked);
    const noMed = (x: string) => (negMed ? x.replace(NEG_MED, " ").replace(/^\s*(?:về\s+)?(?:sức\s+kh(?:oẻ|ỏe|oe)|bệnh(?:\s+tật)?)\s*[,;.]\s*/iu, "").trim() || x : x);
    const gate = en ? null : tarotHealthGate(noMed(question), ctx ? noMed(ctx) : ctx, { sick });
    if (gate?.gate === "medical") {
      topicHit("tarot");
      // Đang theo chuyện một người ốm thì lời từ chối này vẫn thuộc chuyện đó → giữ nguyên mạch (không tính là "chuyện khác chen vào").
      const c0 = carryRef.current;
      return localReply(asked, { role: "assistant", content: medicalRefusal(gate.kind, false, !!sick), local: true, tarotGate: gate.kind === "unclear" ? "unclear" : "medical", quick: gate.kind === "unclear" ? ["🩺 Sức khoẻ"] : MEDICAL_CHIPS, ...(c0 ? { thread: { ...c0.thread, asked: [] }, about: c0.about } : {}) });
    }
    const reflect = gate?.gate === "reflect";
    if (!en && !reflect && needsChoicePair(question)) {
      return localReply(asked, { role: "assistant", local: true, tarotAwait: true, routed: "frame-tarot-choice",
        content: "Mình thấy bạn đang cân nhắc hơn hai phương án. Bạn chọn hai hướng muốn so trước và viết “Nên chọn A hay B?” nhé." });
    }
    const r = reflect && !gate?.own ? drawForQuestion(REFLECT_Q) : drawForQuestion(question, ctx);
    if (reflect) r.sober = true;
    if (pile && !reflect) {
      r.cards = pile.piles[pile.number - 1];
      r.usedIds = pile.piles.flat().map(d => d.id);
    }
    topicHit(question ? "tarot" : "daily");
    // Thông điệp hôm nay = đúng lá của popup "Lá bài hôm nay" (cố định trong ngày).
    if (!question) r.cards = [dailyDraw(user.id)];
    const tarotTopics = !reflect && remaining?.names.length ? remaining : undefined;
    if (tarotTopics) r.remainingTopics = tarotTopics;
    const moreTopics = tarotTopics?.names.map(name => "Xem tiếp " + topicCaption(tarotTopics, name)) ?? [];
    push([
      { role: "user", content: asked, local: true },
      // Gợi ý bói tiếp theo đúng bối cảnh (vd tìm việc → "hợp ngành gì", "thu nhập có ổn không").
      { role: "assistant", content: `${pile && !reflect ? `**Tụ ${pile.number}**\n\n` : ""}${reflect ? `${REFLECT_INTRO}\n\n` : ""}${readingText(r, lang)}`, local: true, tarot: r, ask: readingAiPrompt(r, lang), quick: en ? undefined : [...moreTopics, ...tarotFollowUps(r)] },
    ]);
  };
  const redoTarot = (reading: TarotReading, asked: string) => {
    const base = reading.original ?? reading;
    if (!base.question && !en) return doTarot(DAY3_Q, asked);
    const shape = { one: "1 lá", five: "5 lá", celtic: "10 lá", ppf: "quá khứ hiện tại tương lai", sca: "" }[base.spread];
    return doTarot(base.question ?? "", asked, [base.context, shape].filter(Boolean).join(" ") || undefined, undefined, base.remainingTopics);
  };
  const moreTarot = (prev: TarotReading, asked: string) => {
    if ((prev.usedIds ?? prev.cards).length >= TAROT_DECK_SIZE)
      return localReply(asked, { role: "assistant", local: true, tarotRef: prev, quick: [en ? "Draw again" : "Bói lại"],
        content: en ? "All 78 cards have been drawn. Start a new reading?" : "Bạn đã rút hết 78 lá. Bạn muốn bắt đầu một trải bài mới không?" });
    setErr(null);
    const r = drawClarifier(prev);
    push([
      { role: "user", content: asked, local: true },
      { role: "assistant", content: readingText(r, lang), local: true, tarot: r, ask: readingAiPrompt(r, lang) },
    ]);
  };
  // 31/10 (danh sách ChatGPT lần 4 — hội thoại nhiều lượt): câu nối ngắn trong mạch sức khoẻ / thuốc (lib/lomiFollow). null = để lớp khác lo.
  const followUp = async (q: string, raw: string, lastA0: Msg | undefined, hCtx: HealthCtx | undefined): Promise<Msg | null> => {
    const r = await followUp0(q, raw, lastA0, hCtx);
    // Đúng câu vừa nói ở lượt trước → không lặp lại nguyên văn (Kir: "bỏ mấy chỗ lặp lại"), chỉ nhắc ý chính.
    //   (01/11: trải bài MỚI — "còn công việc thì sao" — có câu mở đầu ngẫu nhiên trùng câu trước, không phải lặp lại)
    //   (20/11: hỏi dùng nhiều / tác dụng phụ của đúng thứ vừa nói → không rút gọn, để lớp lọc thẻ đưa đúng phần đó)
    if (r && lastA0 && !r.tarot && !excessAsk(raw) && r.content.slice(0, 60) === lastA0.content.slice(0, 60)) {
      const first = r.content.split(/(?<=[.!?])\s|\n/u)[0].replace(/^Dạ, Lomi ghi nhận nha 📝 /u, "");
      return { ...r, content: `Dạ, vẫn như Lomi vừa nói ở trên nha 👆 ${first}\n\nBạn còn muốn hỏi thêm gì không?` };
    }
    return r;
  };
  const domainOf = (t: string): string | null => {
    const n = ` ${normalizeVi(t)} `;
    if (detectTarot(t)) return "tarot";
    if (parseCause(t) || compareReply(t) || findMedId(t) || findDrug(t) || VN(/\b(đau|sốt|thuốc|vitamin|bệnh|kiêng|uống gì|ho|trào ngược|tiêu chảy|táo bón|gout|mất ngủ|giấc ngủ|huyết áp|cholesterol|đờm|dạ dày|nổi mụn|buồn nôn|đường huyết|tim đập|khó thở|chóng mặt|ngất|nổi mẩn|dị ứng|cà phê)\b/).test(n) && !VN(/\b(mệt xỉu|xỉu up|quán cà phê|tìm cà phê)\b/).test(n)) return "health";
    if (detectDish(t) || detectSearch(t) || VN(/\b(quán|tiệm)( \S+){0,3} (nào|ở đâu|gần)\b/).test(n)) return "place";
    if (matchFaq(t) || VN(/\b(app|tài khoản|đăng nhập|mật khẩu|quẹt|ưu đãi|tin nhắn|đặt xe|hồ sơ|ảnh đại diện|bài đăng|mã giảm giá|đăng ký|thông báo|chủ quán)\b/).test(n)) return "app";
    return null;
  };
  // 31/10 (list 7): "nó", "cái đó" ở lượt sau → thay bằng đúng thứ vừa nói (thuốc, món / đồ uống, bệnh, lá bài).
  const SYM_RE = /(buồn ngủ|khó ngủ|mất ngủ|chóng mặt|đau dạ dày|đau bao tử|đau bụng|tiêu chảy|táo bón|nổi mẩn|buồn nôn|đau đầu|mệt|tim đập nhanh|hồi hộp)/u;
  const resolveRef = async (t: string, prevText: string, lastA1: Msg | undefined): Promise<string | null> => {
    const low = t.normalize("NFC").toLowerCase().replace(/[?!.…]+$/u, "").trim();
    if (low.split(/\s+/).length > 12 || !/(^|\s)(nó|cái đó|cái này|cái kia|vụ đó|thứ đó)(\s|$)/u.test(low)) return null;
    // "còn cái đó thì sao" trống trơn → lớp hỏi lại 2 hướng lo
    if (/^(?:(?:vậy|còn|thế|vậy còn)\s+)?(?:nó|cái đó|cái này|cái kia|vụ đó)\s+thì\s+sao(?:\s+(?:ta|nhỉ|ha|vậy))?$/u.test(low)) return null;
    const pl = prevText.normalize("NFC").toLowerCase();
    const drug = pl.match(/thuốc\s+(?!này|đó|kia|rồi|xong|mà)[\p{L}]+(?:\s+(?!rồi|xong|mà|dạo|nên|thì|và|với)[\p{L}]+)?/u)?.[0];
    const DRINK = /(trà xanh|trà sữa|cà phê|cafe|nước tăng lực|rượu|bia|sữa|ăn cay|đồ cay|hải sản|tôm|cua|vitamin [a-z0-9]+)/u;
    const thing = drug ?? pl.match(DRINK)?.[0];
    let card: string | undefined;
    for (let id = 0; id < TAROT_DECK_SIZE && !card; id++) {
      const c = tarotCard(id);
      if (pl.includes(c.name.en.toLowerCase()) || (c.name.vi.length >= 6 && pl.includes(c.name.vi.toLowerCase()))) card = `lá ${c.name.en}`;
    }
    const sym = pl.match(SYM_RE)?.[0];
    // "nó" chỉ người (đang tâm sự, "nó không nhắn lại") → không đụng
    if (VN(/\b(nhắn|yêu|thích|giận|chửi|đánh|bỏ|ghét|nói với|trả lời|seen|rep|đi chơi|hẹn)\b/).test(` ${normalizeVi(low)} `)) return null;
    if (lastA1?.heart && !lastA1.med && !drug && !card) return null;
    if (!(lastA1?.med || lastA1?.health || lastA1?.drug || drug || card || (thing && sym) || findMedId(prevText))) return null;
    // "có phải loét không", "chắc là X hả" → ghép lại câu kể trước để lớp "không chẩn đoán" đọc đủ
    if (VN(/\b(có phải|chắc là|phải chăng)\b/).test(` ${normalizeVi(low)} `) && !/nguyên nhân/u.test(low)) return `${prevText.replace(/[.!?…]+$/u, "")}, ${low.replace(/(^|\s)(nó|cái đó|cái này|vụ đó)(?=\s|$)/u, " ").replace(/\s+/g, " ").trim()}`;
    if (thing && sym && /(nguyên nhân|do nó|tại nó|thường gặp|tác dụng phụ|bình thường không)/u.test(low)) return `${thing} có gây ${sym} không`;
    let subj = card ?? thing;
    if (!subj) {
      const mid = lastA1?.med?.id ?? findMedId(prevText);
      const mt = mid ? await loadMedTopic(mid) : null;
      if (mt) subj = medName(mt).toLowerCase();
    }
    if (!subj) return null;
    let out = low.replace(/(^|\s)(nó|cái đó|cái này|cái kia|vụ đó|thứ đó)(?=\s|$)/u, `$1${subj}`);
    // "nên theo dõi sao" khi nói bệnh = theo dõi triệu chứng (không phải nút Theo dõi người khác)
    out = out.replace(/nên theo dõi (sao|thế nào|ra sao|như nào)/u, "cần làm gì và khi nào nên đi khám").replace(/(có )?nên nghỉ hẳn( không)?/u, "nên vận động thế nào");
    return out.replace(/^(vậy còn|còn|vậy|thế)\s+/u, "");
  };
  const looseSegs = (t: string): string[] =>
    t.normalize("NFC").replace(/[?!.…]+$/u, "").split(/\s*(?:,|;)\s*(?:và|với|mà|còn|ngoài ra|tiện hỏi|với lại|btw|nhưng)?\s*|\s+(?:ngoài ra|tiện hỏi|với lại|btw)\s+|\s+(?:và|với) (?=(?:muốn|làm sao|cách|đặt|đăng|tìm|tarot|quán|đổi|xoá|xóa|hỏi|chủ quán|uống|ăn|vitamin|trà|thuốc))/iu).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 2);
  const EMO = VN(/\b(buồn( quá| lắm| ghê)?|mệt( quá| lắm| rã rời| xỉu| muốn xỉu)?|áp lực( quá| lắm)?|căng thẳng( quá)?|lo( quá| lắm)?|cô đơn( quá)?|chán( quá)?|tủi thân|kiệt sức|hoảng|sợ( quá)?|khóc|vừa chia tay|mới chia tay|chia tay|chẳng còn ai|không còn ai|vô dụng|hồi hộp|run quá)\b/);
  const emoLead = (t: string): { rest: string; line: string } | null => {
    const s0 = t.normalize("NFC").trim();
    const m = s0.match(/^(.{2,60}?)\s*,\s*(?:mà|nhưng(?: cũng)?|nên|với|còn)?\s*(.{6,})$/u);
    if (!m) return null;
    const a = m[1];
    const b = m[2];
    if (!EMO.test(` ${normalizeVi(a)} `) || domainOf(a) || !domainOf(b)) return null;
    // (12/11, G02-035: "ba e nghỉ hưu cứ bảo mình vô dụng, e động viên ba ntn" — lời của NGƯỜI KHÁC kể lại, không phải người dùng tự nói)
    if (VN(/\b(ba|bố|mẹ|má|ông|bà|bạn|nó|anh ấy|chị ấy|cô ấy|chồng|vợ|con|em gái|em trai|anh trai|chị gái|ổng|bả)( \S+){0,4} (bảo|nói|than|kêu|cứ bảo|cứ nói|hay nói)\b/).test(` ${normalizeVi(a)} `)) return null;
    // "buồn chán quá, có gì vui kể anh nghe đi" — xin kể chuyện vui, lớp trò chuyện lo
    if (VN(/\b(kể|chuyện cười|chuyện vui|cho vui|có gì vui|an ủi|tâm sự)\b/).test(` ${normalizeVi(b)} `)) return null;
    const na = ` ${normalizeVi(a)} `;
    const line = VN(/\b(chẳng còn ai|không còn ai|vô dụng)\b/).test(na)
      ? "Nghe bạn nói vậy, Lomi thương và lo cho bạn lắm 💚 Nếu có lúc thấy quá sức, hay nghĩ tới chuyện làm hại bản thân, nói Lomi nghe hoặc gọi người bạn tin tưởng ngay nha."
      : VN(/\b(chia tay)\b/).test(na)
        ? "Chia tay xong mà vẫn tự lo cho mình, Lomi thương bạn ghê 💚"
        : VN(/\b(mệt|kiệt sức)\b/).test(na)
          ? "Bạn vất vả rồi 💚 Lo xong việc này thì nghỉ ngơi chút nha."
          : VN(/\b(lo|lo lắng|hoảng|sợ|hồi hộp|run)\b/).test(na) && !VN(/\b(áp lực|căng thẳng)\b/).test(na)
            ? "Lomi hiểu bạn đang lo lắm 💚 Mình xem từng việc một nha."
            : VN(/\b(áp lực|căng thẳng)\b/).test(na)
            ? "Lomi hiểu, đang áp lực thì việc gì cũng nặng thêm 💚 Mình gỡ từng việc một nha."
            : "Lomi nghe bạn đang buồn 💚 Lo việc này trước, rồi muốn kể chuyện buồn thì Lomi nghe nha.";
    return { rest: b.replace(/^\p{L}/u, (c) => c.toUpperCase()), line };
  };
  const splitTwo = (t: string): [string, string] | null => {
    const s0 = t.trim();
    if (s0.split(/\s+/).length < 7 || s0.length > 220) return null;
    // tin nhiều ý có đánh số / "mấy chuyện" đã có lớp riêng; câu kể chuyện ("tối qua…, sáng nay…") không tách
    if (VN(/\b(thứ nhất|thứ hai|mấy chuyện|vài chuyện|hai chuyện|2 chuyện|nhiều chuyện|tối qua|hôm qua|sáng nay|tuần trước|hồi nãy)\b/).test(` ${normalizeVi(s0)} `)) return null;
    if (VN(/\bthuốc\b/).test(` ${normalizeVi(s0)} `) && VN(/\b(lái xe|chạy xe|cầm lái)\b/).test(` ${normalizeVi(s0)} `)) return null;
    const askish = (x: string) => /\?/.test(x) || VN(/\b(gì|j|nào|sao|ko|không|k|hông|đâu|ntn|bao nhiêu|bn|mấy|hả|chưa|làm sao|cách|tìm|chỉ|giúp|ở đâu)\b/).test(` ${normalizeVi(x)} `);
    // (01/11: "với lại" phải đứng trước "với" — không thì vế sau thành "lại quán phở…"; thêm "rồi + lời nhờ" — "tìm quán phở rồi chỉ tôi cách nhận ưu đãi")
    const re = /\s*(?:,|;)\s*(?:(?:với lại|tiện hỏi|tiện thể|ngoài ra|nhưng(?: cũng)?|và|với|mà|còn|btw)\s+)?|\s+(?:ngoài ra|tiện hỏi|tiện thể|với lại|btw)\s+|\s+(?:rồi|xong rồi|sau đó)\s+(?=(?:chỉ|cho|giúp|hướng dẫn|tìm|rút|đặt|bói|xem)(?![\p{L}]))/giu;
    for (const m of s0.matchAll(re)) {
      const a = s0.slice(0, m.index).trim().replace(/[,;]+$/u, "");
      const b = s0.slice((m.index ?? 0) + m[0].length).trim().replace(/^(?:ngoài ra|tiện hỏi|với|và|mà)\s+/iu, "");
      if (a.split(/\s+/).length < 3 || b.split(/\s+/).length < 3) continue;
      // 01/11: vế đầu là KỂ BỆNH CỦA MÌNH ("à quên, tôi bị gout"), vế sau là câu hỏi món / việc không nêu bệnh → một ý, không tách
      if (VN(/\b(tôi|tui|mình|em|anh|chị|con|mẹ|ba|bố)( \S+)? (bị|mắc|đang bị)\b/).test(` ${normalizeVi(a)} `) && findMedId(a) && !findMedId(b) && VN(/\b(ăn|uống|dùng)\b/).test(` ${normalizeVi(b)} `)) return null;
      const da = domainOf(a);
      const db = domainOf(b);
      // (bói về chuyện sức khoẻ — lớp chặn tarot y khoa lo, không tách)
      if (da && db && da !== db && !(new Set([da, db]).has("tarot") && new Set([da, db]).has("health")) && askish(b)) return [a, b.replace(/^\p{L}/u, (c) => c.toUpperCase())];
      // "rồi + lời nhờ" ở vế sau là việc thứ hai, kể cả khi cùng loại
      if (/^(?:rồi|xong rồi|sau đó)\s/u.test(m[0].trim() + " ") && da && db) return [a, b.replace(/^\p{L}/u, (c) => c.toUpperCase())];
    }
    return null;
  };
  // 01/11: HAI NGƯỜI, HAI CHUYỆN trong một câu ("con tôi bị sốt còn tôi bị ho") — không gộp thành một người bị cả hai
  const splitWho = (t: string): [string, string] | null => {
    const m = t.normalize("NFC").replace(/[?!.…]+$/u, "").match(/^((?:con|bé|mẹ|má|ba|bố|cha|vợ|chồng|ông|bà|anh|chị|em|bạn|tôi|tui|mình)(?:\s+(?:tôi|tui|mình|em|nhà tôi|nội|ngoại))?\s+(?:\S+\s+){0,3}?bị\s+.{2,30}?)\s*,?\s+(?:còn|và|với|mà)\s+((?:con|bé|mẹ|má|ba|bố|cha|vợ|chồng|ông|bà|anh|chị|em|bạn|tôi|tui|mình)(?:\s+(?:tôi|tui|mình|em|nhà tôi|nội|ngoại))?\s+(?:\S+\s+){0,3}?bị\s+.{2,30})$/iu);
    if (!m) return null;
    const who = (x: string) => x.toLowerCase().split(/\s+/).slice(0, 2).join(" ");
    return who(m[1]) !== who(m[2]) ? [m[1], m[2].replace(/^\p{L}/u, (c) => c.toUpperCase())] : null;
  };
  const followUp0 = async (q: string, raw: string, lastA0: Msg | undefined, hCtx: HealthCtx | undefined): Promise<Msg | null> => {
    const nr = ` ${normalizeVi(raw)} `;
    const w = raw.trim().split(/\s+/).length;
    const prevA = msgs.filter((m) => m.role === "assistant").slice(-2).reverse();
    const prevU = msgs.filter((m, i) => m.role === "user" && !msgs[i + 1]?.patients).slice(-3).reverse();
    // 31/10 (list 7): vừa trả lời một câu hỏi app mà hỏi "cái đó nằm chỗ nào", "chỗ đó đặt xe ntn" → nói lại đúng câu đó (hoặc ý nối)
    if (lastA0?.faqId && w <= 9 && VN(/\b(cái đó|nó|chỗ đó|cái này|vụ đó)\b/).test(nr)) {
      const af = appFollow(raw, lastA0.faqId, msgs.filter((m) => m.role === "assistant").slice(-4).map((m) => m.faqId).filter(Boolean) as string[]);
      const ff = af?.faqId ? faqById(af.faqId) : faqById(lastA0.faqId);
      const text = af?.text ?? (VN(/\b(chỗ nào|ở đâu|nằm|đâu|ntn|như nào|đặt sao|làm sao)\b/).test(nr) ? ff?.a.vi : undefined);
      if (text) return { role: "assistant", content: af?.text ? text : `Dạ, chỗ đó nè 👇\n\n${text}`, local: true, faqId: af?.faqId ?? lastA0.faqId, quick: lastA0.quick };
    }
    // 20/11 (bộ 60 đoạn): câu hỏi nối trong mạch app có lời đáp riêng ở lib/lomiFollow.appFollow (đặt xe giùm người nhà, bị nhắn quảng cáo,
    //   theo dõi cửa hàng có thấy ưu đãi mới không, bật hiển thị hồ sơ lại…) → trả lời luôn, trước lớp tâm sự / sức khoẻ.
    {
      const recentF = msgs.filter((m) => m.role === "assistant").slice(-3).map((m) => m.faqId).filter(Boolean) as string[];
      if (recentF.length && w <= 14) {
        const afT = appFollow(raw, lastA0?.faqId, recentF);
        if (afT?.text) return { role: "assistant", content: afT.text, local: true, faqId: afT.faqId ?? lastA0?.faqId };
      }
    }
    // (0) Lượt trước vừa báo cấp cứu (🚨 … 115) mà hỏi tiếp ngắn ("có phải dị ứng nữa không?") → nhắc lại, không đưa bài chăm sóc thường.
    if (lastA0 && /^🚨/u.test(lastA0.content) && w <= 8 && (raw.includes("?") || VN(/\b(không|ko|hả|ha|phải không|có phải|nguy hiểm|sao)\s*$/).test(nr)) && !VN(/\b(gọi rồi|đã gọi|đang đi|tới viện|đến viện|đỡ rồi|hết rồi|thêm|mờ|đau|sốt|nôn|co giật|chảy máu|tím|ngất|xỉu|thở nhanh|li bì|bỏ bú|tháng|tuổi)\b/).test(nr))
      return { role: "assistant", content: "🚨 Lomi nhắc lại nha: với những dấu hiệu bạn vừa kể, đừng chờ xem có phải hay không — **gọi 115 ngay** hoặc nhờ người chở tới cấp cứu gần nhất. Trong lúc chờ: ngồi thẳng cho dễ thở, không ăn uống thêm gì, có người ở cạnh.\n\nBạn gọi được chưa?", local: true, health: hCtx ?? {}, med: lastA0.med };
    // (0-) Sợ về nhà vì bố mẹ cãi nhau / la hét → hỏi an toàn trước.
    if (VN(/\b(sợ về nhà|không dám về nhà|không muốn về nhà vì|sợ ở nhà)\b/).test(nr))
      return { role: "assistant", content: "Nghe em nói sợ về nhà, Lomi lo cho em lắm 🥺 Trước hết Lomi hỏi nha: ở nhà em có **an toàn** không — có ai đánh, đe doạ hay làm em bị thương không?\n• Nếu em đang gặp nguy hiểm → gọi **113** (công an) hoặc **111** (tổng đài bảo vệ trẻ em, nếu em dưới 18 tuổi), hoặc sang nhà người thân / hàng xóm tin cậy\n• Nếu chỉ là ồn ào, cãi vã làm em mệt và sợ — cảm giác đó cũng đáng được lắng nghe\n\nChuyện ở nhà dạo này thế nào, em kể Lomi nghe được không?", local: true, heart: "family", heartDepth: 1 };
    // (0-) Tìm / đặt xe đi bệnh viện.
    if (VN(/\b(tìm|đặt|gọi|kêu|book) (xe|taxi|grab|xe ôm)( \S+){0,2} (đi|tới|đến|vô|vào|lên) (bệnh viện|viện|cấp cứu|phòng khám|trạm y tế)\b/).test(nr)) {
      const infant = prevU.some((m) => VN(/\b(\d|một|hai) tháng\b/).test(` ${normalizeVi(m.content)} `)) && prevU.some((m) => VN(/\bsốt\b/).test(` ${normalizeVi(m.content)} `));
      return { role: "assistant", content: `${infant ? "⚠️ Bé nhỏ vậy mà sốt thì đi ngay là đúng rồi nha. " : ""}Đặt xe trong app: **Trang chủ → Đưa đón & Giao hàng (/dua-don) → Chở người**, nhập điểm đến là bệnh viện, chọn loại xe rồi đặt.\n\n🚨 Nếu người bệnh **khó thở, lừ đừ, co giật, tím tái, đau dữ dội** hay bạn thấy chờ xe sẽ trễ → gọi **115** để có xe cấp cứu, đừng chờ tài xế.`, local: true, faqId: "ridebook", health: hCtx ?? {} };
    }
    // (0-) Bé dưới 3 tháng đang sốt mà hỏi tiếp "bé vẫn sốt", "giờ làm gì" → nhắc lại: đi khám ngay.
    const prevU8 = msgs.filter((m) => m.role === "user").slice(-8).reverse();
    if (w <= 8 && VN(/\b(vẫn sốt|còn sốt|giờ làm gì|giờ làm sao|làm sao giờ|sao giờ|phải làm sao|làm gì bây giờ)\b/).test(nr) && prevU8.some((m) => VN(/\b(\d|một|hai) tháng\b/).test(` ${normalizeVi(m.content)} `) && !VN(/\b(\d{2}|[3-9]) tháng\b/).test(` ${normalizeVi(m.content)} `)) && !prevU8.some((m) => VN(/\b(\d+|một|hai|ba) tuổi\b/).test(` ${normalizeVi(m.content)} `)) && [...prevU8.map((m) => m.content), raw].some((x) => VN(/\bsốt\b/).test(` ${normalizeVi(x)} `)))
      return { role: "assistant", content: "⚠️ Bé **dưới 3 tháng** mà sốt thì việc cần làm ngay là **đưa bé tới bệnh viện / cơ sở y tế gần nhất bây giờ** — đừng tự cho uống thuốc hạ sốt khi chưa có bác sĩ khám, đừng ủ ấm quá.\n• Bé li bì, bỏ bú, co giật, thở nhanh, tím tái → gọi **115** ngay\n• Trên đường đi: cho bé bú nếu bé chịu bú, mặc thoáng\n\nBạn đã có xe đi chưa?", local: true, health: hCtx ?? { label: "sốt" } };
    // (0a) 31/10 (danh sách ChatGPT lần 5 — hội thoại dài): "quay lại chuyện hồi nãy", "còn vụ ăn uống của mẹ", "quay lại lá lúc nãy"
    //      → khôi phục đúng mạch cũ (thẻ quán, bệnh, thuốc, trải bài, câu hỏi app, tư vấn kinh doanh, tâm sự) thay vì hiểu là câu mới.
    // (0-) "Đặt xe xong chưa", "đặt giùm anh" — Lomi không tự đặt xe.
    if (w <= 8 && VN(/\b(đặt xe (xong|rồi) (chưa|không)|đặt (xe )?(xong|được) chưa|xe (tới|đến) chưa|đặt (giùm|giúp|hộ|dùm)( \S+)? (xe|chuyến))\b/).test(nr))
      return { role: "assistant", content: "Lomi **không tự đặt xe giùm** được nha 🙏 Bạn đặt trong app: **Trang chủ → Đưa đón & Giao hàng (/dua-don) → Chở người**, nhập điểm đến rồi bấm đặt.\n• Đặt rồi thì xem ở **Đưa đón → Chuyến hiện tại**: có tài xế nhận sẽ hiện tên, biển số và vị trí trên bản đồ\n• Chưa ai nhận lâu quá thì hủy rồi đặt lại, hoặc đổi loại xe", local: true, faqId: "ridetrack" };
    // (0-) Đang đau mà kể "giờ đau hơn", "nặng hơn rồi" — dù mấy lượt vừa rồi nói chuyện khác.
    if (w <= 7 && VN(/\b(đau hơn|nặng hơn|tệ hơn|đau nhiều hơn|sốt cao hơn|đau quá trời|đau dữ dội)\b/).test(nr) && !lastA0?.health) {
      const sxU = prevU8.map((m) => m.content.normalize("NFC").toLowerCase().match(/(đau (?:bụng|đầu|ngực|lưng|khớp|gối|họng|dạ dày|răng)|sốt|tiêu chảy|nôn)/u)?.[1]).find(Boolean);
      if (sxU)
        return { role: "assistant", content: `⚠️ ${sxU.replace(/^\p{L}/u, (x) => x.toUpperCase())} mà **nặng hơn** thì nên đi khám **ngay hôm nay**, đừng chờ thêm nha.\n• 🚨 Đau dữ dội, sốt cao, nôn nhiều, bụng cứng, đi ngoài ra máu, khó thở, lừ đừ → gọi **115** hoặc tới cấp cứu\n• Cần xe đi khám thì đặt ở Đưa đón (/dua-don), hoặc nhờ người nhà chở\n\nBạn đi khám được ngay không?`, local: true, health: { label: sxU } };
    }
    // (0-) Kể đang nợ nần.
    if (w <= 7 && VN(/^ (em|anh|chị|tui|tôi|mình|tớ)( đang| bị)? (nợ|mắc nợ|thiếu nợ|nợ nần|ôm nợ)( nhiều| quá| lắm)?( \S+)? $/).test(nr))
      return { role: "assistant", content: "Nợ nần thì áp lực lắm, nằm ngủ cũng nghĩ 😔 Lomi gợi ý vài bước cho đỡ rối nha:\n• Ghi hết ra: nợ ai, bao nhiêu, lãi bao nhiêu, hạn khi nào\n• Ưu tiên trả khoản **lãi cao** và khoản sắp tới hạn trước\n• Chủ động nói chuyện với người cho vay để xin giãn hạn — im lặng thường làm mọi chuyện tệ hơn\n• Tránh vay chỗ này đắp chỗ kia, nhất là vay nóng / app vay lãi cao\n\nEm muốn kể thêm không, hay muốn Lomi rút một lá bài về chuyện tiền bạc cho vui?", local: true, heart: "money", heartDepth: 1 };
    // (0-) Lo chuyện cưới, hai bên gia đình không thống nhất.
    if (w <= 10 && VN(/\b(lo (chuyện |vụ )?(cưới|đám cưới)|chuyện cưới xin|hai bên (gia đình )?(không thống nhất|không đồng ý|bất đồng|không chịu))\b/).test(nr))
      return { role: "assistant", content: VN(/\bhai bên\b/).test(nr) ? "Hai bên gia đình không thống nhất thì người ở giữa mệt nhất luôn 😔 Mấy điều thường giúp được:\n• Hai bạn thống nhất với nhau trước (ngày, quy mô, ngân sách), rồi mới nói với hai nhà\n• Ai nói chuyện với nhà nấy — tránh để một người phải đứng ra cãi với nhà bên kia\n• Tách chuyện lớn (ngày cưới, tiền) khỏi chuyện nhỏ (màu sắc, thực đơn) — nhường chuyện nhỏ cho êm\n• Nhờ một người lớn được cả hai bên nể làm cầu nối\n\nHai bên đang vướng nhau ở chuyện gì nhất vậy em?" : "Chuyện cưới xin nhiều việc mà còn liên quan hai gia đình, lo là phải rồi 💚 Em đang lo nhất chuyện gì — tiền bạc, ngày giờ, ý hai bên gia đình hay chuyện của hai đứa? Kể Lomi nghe nha.", local: true, heart: "family", heartDepth: 1 };
    // (0-) Đang kể sợ về nhà mà nói ba mẹ cãi nhau / la hét / vẫn sợ.
    const famFear = msgs.filter((m) => m.role === "assistant").slice(-6).some((m) => m.content.includes("sợ về nhà"));
    if (famFear && w <= 8) {
      if (VN(/\b(ba mẹ|bố mẹ|cha mẹ|ba má|ba|bố|mẹ)( \S+)? (cãi nhau|la hét|chửi nhau|gây nhau|đánh nhau|la)\b/).test(nr) || VN(/\b(chỉ la hét|la hét thôi|không phải đánh nhau|không đánh nhau)\b/).test(nr))
        return { role: "assistant", content: "Ở trong nhà mà ba mẹ cứ cãi nhau, la hét thì sợ và mệt là phải lắm 🥺 Đó không phải lỗi của em đâu.\n• Lúc ồn ào: vào phòng, đeo tai nghe, hoặc sang nhà người thân / bạn tin cậy một lúc\n• Kể cho một người lớn em tin (ông bà, cô chú, thầy cô) để có người hiểu chuyện ở nhà\n• Nếu có ai đánh, đe doạ em → gọi **111** (tổng đài bảo vệ trẻ em) hoặc **113**\n\nLúc ba mẹ cãi nhau, em thường làm gì cho đỡ sợ?", local: true, heart: "family", heartDepth: 2 };
      if (VN(/\b(vẫn sợ|sợ lắm|sợ quá|còn sợ)\b/).test(nr))
        return { role: "assistant", content: "Lomi hiểu, cảm giác sợ không tắt liền được đâu 💚 Lomi hỏi lại cho chắc nha: ngay lúc này em có **an toàn** không? Nếu thấy không an toàn → gọi **111** hoặc **113**, hoặc sang nhà người thân / hàng xóm tin cậy.\n\nNếu em đang an toàn, mình thở chậm cùng Lomi một chút: hít vào 4 nhịp, giữ 4 nhịp, thở ra 6 nhịp — làm 3 lần nha. Có ai ở gần em lúc này không?", local: true, heart: "family", heartDepth: 3 };
    }
    // (0-) "Bạn bảo em vô tâm" — "bạn" ở đây là bạn của người dùng, không phải Lomi.
    const frSaid = raw.normalize("NFC").toLowerCase().replace(/[.!?…]+$/u, "").match(/^(?:mà\s+)?(?:bạn|bạn em|bạn bè|tụi bạn|mấy đứa bạn)\s+(?:bảo|nói|chê|kêu)\s+(?:em|tui|mình|anh|chị)\s+(.{2,30})$/u);
    if (frSaid && w <= 8)
      return { role: "assistant", content: `Bị nói là ${frSaid[1]} hả 😔 Nghe câu đó lúc đang buồn chắc khó chịu lắm. Lời người khác nói là góc nhìn của họ thôi, không phải toàn bộ con người em. Em thấy câu đó đúng phần nào, hay hoàn toàn không đúng?`, local: true, heart: lastA0?.heart ?? "sad", heartDepth: (lastA0?.heartDepth ?? 1) + 1 };
    // (0-) Câu dài một hơi (người lớn tuổi): nhận ý chính thay vì đoán mò.
    if (w > 12) {
      if (VN(/\b(xác minh|xác thực|kích hoạt)\b/).test(nr) && VN(/\b(tài khoản|đăng ký|email|mail)\b/).test(nr)) {
        const af = appFollow("tài khoản chưa xác minh", undefined);
        if (af?.text) return { role: "assistant", content: af.text, local: true, faqId: af.faqId };
      }
      const dd = detectDish(raw);
      // (05/12: "Quán bánh căn CỦA TÔI sau 10 giờ vắng tanh…", "có cách nào GHIM quán cà phê lên đầu danh sách" — chủ quán kể / hỏi tính năng app)
      if (dd && VN(/\b(tìm|kiếm|muốn ăn|chỉ|quán)\b/).test(nr) && !VN(/\b(đau|bệnh|thuốc|kiêng)\b/).test(nr) && !notPlaceSeek(rawRef.current ?? raw) && !VN(/\b(của (tôi|tui|em|mình)|quán (tôi|tui|em|mình)|ghim|lên đầu danh sách|có cách nào|tính năng|chức năng)\b/).test(` ${normalizeVi(rawRef.current ?? raw)} `)) {
        const dm = await replyDishShopsMsg(raw, dd.id);
        const sr = searchRefine(raw);
        if (dm) return { ...dm, content: `${dm.content}${sr ? `\n\n${sr}` : ""}` };
      }
    }
    let forceWrite = false;
    const back = raw.normalize("NFC").toLowerCase().replace(/[?!.…]+$/u, "").trim().match(/^(?:(?:rồi|thôi|à|ok|okie|vậy|giờ|ờ)\s+)*(?:quay lại|quay về|trở lại|nói tiếp|tiếp tục|còn)\s+(?:(?:vụ|chuyện|cái|về|với|phần)\s+)?(.*?)(?:\s+(?:hồi nãy|lúc nãy|khi nãy|ban nãy|vừa nãy|lúc trước|ban đầu))?(?:\s+(?:đi|nha|nhé|nhe|thì sao|sao rồi|đâu))*(?:\s*,\s*(.+))?$/u);
    if (back && w <= 16 && (/^(quay|trở|nói tiếp|tiếp tục)/u.test(raw.normalize("NFC").toLowerCase().replace(/^(rồi|thôi|à|ok|okie|vậy|giờ|ờ)\s+/u, "")) || VN(/\b(vụ|chuyện)\b/).test(nr))) {
      const what = ` ${normalizeVi(back[1] ?? "")} `;
      const rest = back[2]?.trim() ?? "";
      const hist = msgs.filter((m) => m.role === "assistant");
      const ctxOf = (m: Msg) => (m.tarot || m.tarotRef ? "tarot" : m.dish || (m.places?.length ?? 0) > 0 ? "place" : m.biz ? "biz" : m.drug?.name ? "drug" : m.med || (m.health && Object.keys(m.health).length) ? "health" : m.faqId ? "app" : m.heart ? "heart" : null);
      const want = VN(/\b(đăng ưu đãi|quảng cáo|bài quảng cáo|tuyển|tuyển dụng|kinh doanh|khách|bài đăng)\b/).test(what) ? "biz" : VN(/\b(lá|bài|tarot|bói)\b/).test(what) ? "tarot" : VN(/\b(quán|món|chỗ ăn|quán ăn|nhà hàng|ăn uống ở)\b/).test(what) ? "place" : VN(/\b(thuốc)\b/).test(what) ? "drug" : VN(/\b(chuyến|xe|đặt xe|quẹt|match|mật khẩu|thông báo|app|ưu đãi|đăng ký|đăng bài)\b/).test(what) ? "app" : VN(/\b(ăn uống|đau|bệnh|sốt|ho|mất ngủ|sức khoẻ|sức khỏe|tiểu đường|huyết áp|khớp|bụng|đầu)\b/).test(what) ? (VN(/\bmất ngủ\b/).test(what) ? "heart|health" : "health") : VN(/\b(buồn|tâm sự|chia tay|người yêu|ny)\b/).test(what) ? "heart" : null;
      const lastCtx = lastA0 ? ctxOf(lastA0) : null;
      const target = [...hist].reverse().find((m, i) => { const c = ctxOf(m); return !!c && (want ? want.split("|").includes(c) || (want === "biz" && m.faqId?.startsWith("biz")) : i > 0 && c !== lastCtx); });
      // Lượt trả lời triệu chứng có khi không gắn cờ health/med → tìm lại trong lời người dùng.
      const wantHealth = !!want?.split("|").includes("health");
      const tWord = (back[1] ?? "").replace(/\s+(của|cho)\s+.*$/u, "").trim();
      const healthIdx = hist.indexOf(target as Msg);
      const userSaid = wantHealth && tWord && msgs.some((m) => m.role === "user" && normalizeVi(m.content).includes(normalizeVi(tWord)));
      if (wantHealth && !userSaid && !target) {
        const sxAll = msgs.filter((m) => m.role === "user").slice(-10).reverse().map((m) => m.content.normalize("NFC").toLowerCase().match(/(đau (?:bụng|đầu|ngực|lưng|khớp|gối|họng|dạ dày|răng)|sốt|tiêu chảy|mất ngủ|tiểu đường|huyết áp|gout|gút)/u)?.[1]).find(Boolean);
        if (sxAll) {
          const mid = findMedId(sxAll);
          const mt = mid ? await loadMedTopic(mid) : null;
          if (mt && VN(/\b(ăn uống|ăn gì|kiêng)\b/).test(what)) {
            const mr = renderMed(mt, "diet");
            return { role: "assistant", content: `Dạ, quay lại chuyện ăn uống khi bị **${sxAll}** nha 📝\n\n${mr.text}`, local: true, quick: mr.quick, med: { id: mid!, aspect: "diet" }, health: { label: sxAll } };
          }
          return { role: "assistant", content: `Dạ, quay lại chuyện **${sxAll}** nha 📝 ${VN(/\b(ăn uống|ăn gì|kiêng)\b/).test(what) ? `Về ăn uống thì các nguồn Lomi đã đối chiếu **chưa có hướng dẫn riêng** cho ${sxAll}, nên Lomi không dám liệt kê món nên / không nên. Nguyên tắc chung: ăn đa dạng, đủ rau, đủ nước, giữ cân nặng hợp lý; nếu có bệnh nền (tiểu đường, gout, thận…) thì hỏi bác sĩ đang theo dõi.` : "Bạn muốn hỏi tiếp phần nào — ăn uống, chăm sóc, bao lâu thì đỡ hay khi nào cần đi khám?"}`, local: true, health: { label: sxAll }, ...(mid ? { med: { id: mid } } : {}) };
        }
      }
      if (wantHealth && userSaid && (!target || (healthIdx >= 0 && !want!.split("|").includes(ctxOf(target)!)))) {
        const worse = VN(/\b(đau hơn|nặng hơn|tệ hơn|sốt cao hơn|không đỡ|vẫn chưa đỡ|đau nhiều|đau quá)\b/).test(` ${normalizeVi(rest)} `);
        const mid = findMedId(tWord);
        const mt = mid ? await loadMedTopic(mid) : null;
        const tn = mt ? medName(mt) : tWord;
        if (worse)
          return { role: "assistant", content: `⚠️ ${tn.replace(/^\p{L}/u, (x) => x.toUpperCase())} mà **nặng hơn** thì nên đi khám **ngay hôm nay**, đừng chờ thêm nha.\n• 🚨 Đau dữ dội, sốt cao, nôn nhiều, bụng cứng, đi ngoài ra máu, khó thở, lừ đừ → gọi **115** hoặc tới cấp cứu\n• Cần xe đi khám thì đặt ở Đưa đón (/dua-don), hoặc nhờ người nhà chở\n\nBạn đi khám được ngay không?`, local: true, health: { label: tn }, ...(mid && mt ? { med: { id: mid } } : {}) };
        // 25/11: quay lại MÀ nói rõ phần ăn uống ("còn vụ ăn uống của mẹ thì sao") → trả lời luôn phần ăn uống của thẻ
        if (mt && mid && VN(/\b(ăn uống|ăn gì|kiêng)\b/).test(what)) {
          const mr = renderMed(mt, "diet");
          return { role: "assistant", content: `Dạ, quay lại chuyện ăn uống khi bị **${tn}** nha 📝\n\n${mr.text}`, local: true, quick: mr.quick, med: { id: mid, aspect: "diet" }, health: { label: tn } };
        }
        return { role: "assistant", content: `Dạ, quay lại chuyện **${tn}** nha 📝 Bạn muốn hỏi tiếp phần nào — ăn uống, chăm sóc, bao lâu thì đỡ hay khi nào cần đi khám?`, local: true, health: { label: tn }, quick: mt ? renderMed(mt, "overview").quick : undefined };
      }
      if (target) {
        const c = ctxOf(target)!;
        const restQ = rest && rest.split(/\s+/).length >= 2 ? rest : "";
        if (c === "health" || (c === "heart" && VN(/\b(mất ngủ)\b/).test(what))) {
          const worse = VN(/\b(đau hơn|nặng hơn|tệ hơn|sốt cao hơn|không đỡ|vẫn chưa đỡ|đau nhiều|đau quá)\b/).test(` ${normalizeVi(rest)} `);
          const mt = target.med ? await loadMedTopic(target.med.id) : null;
          const tn = mt ? medName(mt) : (target.health?.label ?? (target.heart === "insomnia" ? "mất ngủ" : "sức khoẻ"));
          if (worse)
            return { role: "assistant", content: `⚠️ ${tn.replace(/^\p{L}/u, (x) => x.toUpperCase())} mà **nặng hơn** thì nên đi khám **ngay hôm nay**, đừng chờ thêm nha.\n• 🚨 Đau dữ dội, sốt cao, nôn nhiều, bụng cứng, đi ngoài ra máu, khó thở, lừ đừ → gọi **115** hoặc tới cấp cứu\n• Cần xe đi khám thì đặt ở Đưa đón (/dua-don), hoặc nhờ người nhà chở\n\nBạn đi khám được ngay không?`, local: true, health: target.health ?? { label: tn }, ...(target.med ? { med: target.med } : {}) };
          if (mt && target.med && VN(/\b(ăn uống|ăn gì|kiêng)\b/).test(what)) {
            const mr = renderMed(mt, "diet");
            return { role: "assistant", content: `Dạ, quay lại chuyện ăn uống khi bị **${tn}** nha 📝\n\n${mr.text}`, local: true, quick: mr.quick, med: { id: target.med.id, aspect: "diet" }, health: target.health ?? { label: tn } };
          }
          return { role: "assistant", content: `Dạ, quay lại chuyện **${tn}** nha 📝 Bạn muốn hỏi tiếp phần nào — ăn uống, chăm sóc, bao lâu thì đỡ hay khi nào cần đi khám?`, local: true, health: target.health ?? { label: tn }, ...(target.med ? { med: target.med } : {}), ...(target.heart === "insomnia" ? { heart: "insomnia", heartDepth: 1 } : {}), quick: mt ? renderMed(mt, "overview").quick : undefined };
        }
        if (c === "place") {
          const dn = target.dish ? DISHES_BY_ID[target.dish]?.name : undefined;
          return { role: "assistant", content: `Dạ, quay lại mấy ${dn ? `quán **${dn}**` : "chỗ"} lúc nãy nha 👇${target.dishPlace ? ` (khu ${target.dishPlace})` : ""} Muốn lọc thêm gì — gần chỗ nào, có ưu đãi không — cứ nói Lomi.`, local: true, places: target.places, dish: target.dish, dishPlace: target.dishPlace, search: target.search, quick: target.quick };
        }
        if (c === "tarot") {
          const tp0 = VN(/\b(tiền|tài chính|nợ)\b/).test(what) ? "money" : VN(/\b(tình|tình yêu|tình cảm|tình duyên|người yêu|ny)\b/).test(what) ? "love" : VN(/\b(công việc|việc làm|sự nghiệp)\b/).test(what) ? "work" : null;
          const byTopic = tp0 ? [...hist].reverse().map((m) => m.tarot ?? m.tarotRef).find((x) => x?.topic === tp0) : undefined;
          const r = (byTopic ?? target.tarot ?? target.tarotRef)!;
          return { role: "assistant", content: `Dạ, quay lại trải bài lúc nãy nha 🔮\n\n${readingRecap(r)}`, local: true, tarotRef: r };
        }
        if (c === "drug") return { role: "assistant", content: `Dạ, quay lại chuyện **${target.drug!.name}** nha 💊 Bạn muốn hỏi tiếp gì — cách uống, tác dụng phụ, dùng chung với thứ khác…?`, local: true, drug: target.drug, health: target.health ?? {} };
        const offerFaq = hist.slice(-8).find((m) => m.faqId === "bizoffer");
        if (c === "biz" && offerFaq && VN(/\b(đăng ưu đãi|đăng giảm giá|đăng khuyến mãi)\b/).test(what))
          return { role: "assistant", content: `Dạ, quay lại chuyện đăng ưu đãi nha 👇\n\n${faqById("bizoffer")?.a.vi ?? offerFaq.content}`, local: true, faqId: "bizoffer", biz: target.biz };
        if (c === "biz" && VN(/\b(tuyển|bài đăng|quảng cáo)\b/).test(what)) forceWrite = true;
        else if (c === "biz") return { role: "assistant", content: `Dạ, quay lại chuyện kinh doanh của ${nounFor(target.biz!.type, target.biz!.noun)} nha 💼\n\n${bizAnswer(target.biz!, target.biz!.topic ?? "offer", true)}`, local: true, biz: target.biz, quick: followUpChips(target.biz!.topic ?? "offer") };
        if (c === "app" && target.faqId) {
          const mf = rest ? matchFaq(`${back[1] ?? ""} ${rest}`.trim()) : null;
          if (mf && mf.id !== target.faqId && hist.some((m) => m.faqId === mf.id))
            return { role: "assistant", content: `Dạ, quay lại chuyện “${mf.q.vi.replace(/\?$/, "")}” nha 👇\n\n${mf.a.vi}`, local: true, faqId: mf.id };
          const ff = faqById(target.faqId);
          const af = restQ ? appFollow(restQ, target.faqId, [target.faqId]) : null;
          const ff2 = af?.faqId ? faqById(af.faqId) : null;
          const text = af?.text ?? ff2?.a.vi ?? ff?.a.vi;
          if (text) return { role: "assistant", content: `Dạ, quay lại chuyện “${(ff2 ?? ff)!.q.vi.replace(/\?$/, "")}” nha 👇\n\n${text}`, local: true, faqId: af?.faqId ?? target.faqId };
        }
        if (c === "heart") return { role: "assistant", content: "Dạ, mình quay lại chuyện lúc nãy nha 💚 Giờ bạn thấy sao rồi, có gì muốn kể thêm không?", local: true, heart: target.heart, heartDepth: (target.heartDepth ?? 1) + 1, story: target.story };
      }
    }
    // (0a2) Chủ quán hỏi chuyện kinh doanh qua nhiều lượt ("quán em bán cà phê", "khách chủ yếu sinh viên", "viết ngắn hơn đi").
    const OWNER = VN(/\b((quán|tiệm|shop|cửa hàng|sạp|xe) (của )?(em|anh|chị|tui|tôi|mình|cô|chú|bác)|(em|anh|chị|tui|tôi|mình|cô|chú|bác) (có|mở|mới mở|đang mở|mới khai trương|kinh doanh|làm chủ) (một |1 )?(quán|tiệm|shop|cửa hàng|xe)|khai trương quán|khách (đánh giá|chê|phàn nàn|review|than)|cần tuyển (người|nhân viên)|tuyển nhân viên|bài tuyển|chủ quán|quán vắng khách|vắng khách quá|làm chủ quán|đăng (cái |mấy cái |1 |một )?(ưu đãi|khuyến mãi|giảm giá)|đăng bài (giảm giá|ưu đãi|khuyến mãi))\b/);
    const prevBiz = prevA.find((m) => m.biz)?.biz;
    // "làm sao đăng ưu đãi?" (hỏi cách dùng app, chưa kể mình có quán) → để FAQ trả lời như cũ
    // (01/11 vòng 25: bỏ dấu "sắp tới" trùng "sạp tôi" — "tiền nhà sắp tới hạn" không phải đang nói về sạp hàng của mình;
    //   chữ "sạp" chỉ tính khi câu (đã đoán dấu) viết đúng "sạp")
    const nrOwn = /(^|[^\p{L}])sạp(?![\p{L}])/iu.test(raw) ? nr : nr.replace(/(^| )sap (?=(cua )?(em|anh|chi|tui|toi|minh|co|chu|bac)( |$))/g, "$1x ");
    const ownerNow = OWNER.test(nrOwn) && !(VN(/\b(làm sao|cách|làm thế nào|thế nào|hướng dẫn)\b/).test(nr) && !VN(/\b(quán|tiệm|shop|cửa hàng) (của )?(em|anh|chị|tui|tôi|mình|cô|chú|bác)\b/).test(nr) && VN(/\bđăng\b/).test(nr));
    const prevU6 = msgs.filter((m) => m.role === "user").slice(-6).reverse();
    const bizFaqNear = msgs.filter((m) => m.role === "assistant").slice(-4).some((m) => m.faqId?.startsWith("biz") || !!m.biz);
    const ownerCtx = ownerNow || !!prevBiz || bizFaqNear || prevU.some((m) => OWNER.test(` ${normalizeVi(m.content)} `));
    // Câu dài của người lớn tuổi: "cô muốn đăng cái ưu đãi … mà không thấy chỗ đăng" → hướng dẫn đăng ưu đãi, câu dài mấy cũng vậy.
    if (ownerNow && w > 18 && VN(/\b(đăng (cái |mấy cái |1 |một )?(ưu đãi|khuyến mãi|giảm giá)|đăng bài (giảm giá|ưu đãi|khuyến mãi))\b/).test(nr)) {
      const ff = faqById("bizoffer");
      if (ff) return { role: "assistant", content: `${ff.a.vi}\n\nChưa có hồ sơ doanh nghiệp (hoặc đang chờ duyệt) thì sẽ chưa thấy mục Ưu đãi — tạo ở Hồ sơ → ⋯ → Tạo hồ sơ doanh nghiệp.`, local: true, faqId: "bizoffer", biz: { type: detectBizKind(raw).type, noun: detectBizKind(raw).noun, topic: "offer" } };
    }
    const ownerSkip = VN(/\b(đăng ký( \S+){0,2} (hồ sơ )?chủ quán|tạo hồ sơ (chủ quán|doanh nghiệp)|nhắn (tin )?(cho )?chủ quán|hỏi chủ quán|liên hệ chủ quán|gọi (cho )?chủ quán|chủ quán( \S+){0,2} (nhắn lại|trả lời|rep)|chủ quán có (thể )?tạo|với chủ quán)\b/).test(nr) || VN(/\b(duyệt|chờ duyệt|chưa duyệt|chúc|sinh nhật|thiệp|bỏ chuyện|thôi chuyện|hoà vốn|hòa vốn|vốn|mặt bằng|bao nhiêu ly|lời lỗ|lãi lỗ|ngày nào|ngày đẹp)\b/).test(nr) || (!ownerNow && !!(lastA0?.search || lastA0?.dish || (lastA0?.places?.length ?? 0) > 0)) || (!ownerNow && !!detectSearch(raw) && VN(/\b(tìm|kiếm|gợi ý|chỉ)\b/).test(nr) && !(bizFaqNear && bizIdeaAsk(raw))) || (ownerNow && !prevBiz && !prevU.some((m) => OWNER.test(` ${normalizeVi(m.content)} `)) && VN(/\b(mới khai trương|vừa khai trương|mới mở)\b/).test(nr) && !raw.includes("?") && !VN(/\b(sao|gì|nào|không|giúp|cách)\b/).test(nr));
    if (ownerCtx && !ownerSkip && w <= 18 && !VN(/\b(đau|bệnh|sốt|thuốc|mất ngủ|buồn|chia tay|bầu|mang thai|có thai|cho con bú|uống được|bác sĩ)\b/).test(nr)) {
      const allTxt = [...prevU6.map((m) => m.content).reverse(), raw].join(" . ");
      const sellM = ` ${normalizeVi(allTxt)} `.match(VN(/\bbán (đồ ăn sáng|đồ ăn|ăn sáng|cơm|bún|phở|xôi|bánh mì|hủ tiếu|cháo|bánh)\b/));
      const kind0 = detectBizKind(raw).type ? detectBizKind(raw) : detectBizKind(allTxt);
      const kind = kind0.type ? kind0 : sellM ? { type: "food" as const, noun: `quán ${allTxt.normalize("NFC").toLowerCase().match(/bán\s+((?:đồ ăn sáng|đồ ăn|ăn sáng|cơm|bún|phở|xôi|bánh mì|hủ tiếu|cháo|bánh)(?:\s+[\p{L}]+)?)/u)?.[1]?.replace(/^đồ\s+/u, "") ?? "ăn"}` } : kind0;
      // (25/11: loại hình đoán từ các câu TRƯỚC thì giữ tên riêng đã nhớ — "app iLomi" không bị rút lại thành "app")
      const ctx: BizCtx = { type: kind.type ?? prevBiz?.type, noun: (!detectBizKind(raw).type && prevBiz?.noun && (!kind.type || kind.type === prevBiz.type) ? prevBiz.noun : undefined) ?? kind.noun ?? prevBiz?.noun };
      const noun = nounFor(ctx.type, ctx.noun);
      const tpNow = detectBizTopic(raw);
      const hire = VN(/\b(tuyển|nhân viên|ca tối|ca sáng|lương)\b/).test(` ${normalizeVi(allTxt)} `);
      const review = VN(/\b(đánh giá|1 sao|một sao|chê|phàn nàn|review)\b/).test(` ${normalizeVi(allTxt)} `);
      const write = forceWrite || VN(/\b(viết|soạn|trả lời sao|trả lời thế nào|câu trả lời|ngắn hơn|ngắn thôi|ngắn gọn|bài tuyển|mẫu tuyển|tin tuyển)\b/).test(nr);
      const short = VN(/\b(ngắn|gọn)\b/).test(nr);
      const out = (content: string, topic: BizTopic): Msg => ({ role: "assistant", content, local: true, biz: { type: ctx.type, noun: ctx.noun, topic }, quick: followUpChips(topic) });
      if (hire && !review && VN(/\b(đăng ở đâu|đăng chỗ nào|đăng sao|nút đăng|không thấy (nút|chỗ) đăng)\b/).test(nr))
        return out("Bài tuyển người đăng ở 2 chỗ nha 👇\n• **Quẹt → Công việc → Tuyển người**: điền vị trí, ca làm, lương rồi đăng — người tìm việc quẹt sẽ thấy\n• Phòng **Việc làm** trong Cộng đồng (/cong-dong): dán bài tuyển vào khung chat của khu vực mình\n\nKhông thấy nút thì vuốt tắt hẳn app rồi mở lại (có thể app chưa cập nhật bản mới) nha.", "post");
      if (hire && !review && !write && !VN(/\b(đăng ở đâu|nút đăng)\b/).test(nr)) {
        const at = ` ${normalizeVi(allTxt)} `;
        const got = [VN(/\bca (tối|sáng|chiều|đêm)\b/).test(at) ? `ca ${allTxt.normalize("NFC").toLowerCase().match(/ca (tối|sáng|chiều|đêm)/u)?.[1]}` : null, VN(/\bsinh viên\b/).test(at) ? "sinh viên làm được" : null, VN(/\blương\b/).test(at) ? "lương thoả thuận" : null, ctx.type ? noun : null].filter(Boolean) as string[];
        const need = [!ctx.type ? "quán / tiệm gì" : null, !VN(/\bca (tối|sáng|chiều|đêm)\b/).test(at) ? "ca làm" : null, !VN(/\blương\b/).test(at) ? "lương" : null, "công việc chính (pha chế, phục vụ, thu ngân…)"].filter(Boolean) as string[];
        return out(`${ownerNow ? `Dạ, tuyển nhân viên${ctx.type ? ` cho ${noun}` : ""} nha 📝` : `Dạ, Lomi ghi nhận thêm (${raw.replace(/[.!?]+$/u, "")}) 📝`}${got.length ? ` Đã có: ${got.join(", ")}.` : ""}\n\nĐể bài tuyển rõ ràng, bạn cho Lomi biết thêm: ${need.join(", ")}. Xong cứ nói “viết bài tuyển” là Lomi soạn liền ✍️\n\nMẹo: ghi rõ giờ ca, mức lương (hoặc khoảng lương) và cách liên hệ — người tìm việc hay bỏ qua bài thiếu mấy thông tin này.`, "post");
      }
      if (write && hire && !review) {
        const night = VN(/\bca tối\b/).test(` ${normalizeVi(allTxt)} `) ? "ca tối" : "theo ca";
        const sv = VN(/\bsinh viên\b/).test(` ${normalizeVi(allTxt)} `);
        const body = short
          ? `📢 ${noun.replace(/^\p{L}/u, (x) => x.toUpperCase())} tuyển nhân viên ${night}${sv ? ", sinh viên làm được" : ""}. Lương thoả thuận. Inbox ngay nha!`
          : `📢 **TUYỂN NHÂN VIÊN ${night.toUpperCase()}**\n${noun.replace(/^\p{L}/u, (x) => x.toUpperCase())} cần tuyển nhân viên ${night}.\n• Công việc: pha chế / phục vụ, dọn dẹp cuối ca\n• ${sv ? "Ưu tiên sinh viên, ca linh hoạt theo lịch học" : "Không cần kinh nghiệm, được hướng dẫn"}\n• Lương: thoả thuận khi phỏng vấn\n• Liên hệ: nhắn tin trực tiếp cho quán`;
        return out(`${short ? "Bản ngắn nè ✍️" : "Mẫu bài tuyển dụng nè ✍️ (sửa lại công việc, giờ ca và cách liên hệ cho đúng quán bạn nha)"}\n\n${body}\n\nĐăng lên app: **Quẹt → Công việc → Tuyển người**, hoặc phòng **Việc làm** trong Cộng đồng (/cong-dong).`, "post");
      }
      if ((write || VN(/\b(trả lời|phản hồi)\b/).test(nr)) && review) {
        const slow = VN(/\b(chậm|lâu|đông)\b/).test(` ${normalizeVi(allTxt)} `);
        const sweet = VN(/\b(ngọt|đường)\b/).test(` ${normalizeVi(allTxt)} `);
        const why = slow ? "để bạn phải chờ lâu hôm đó — quán đông hơn dự kiến và tụi mình xoay chưa kịp" : sweet ? "vì đồ uống chưa vừa khẩu vị — bạn có thể dặn nhân viên giảm đường (ví dụ 30–50%) ở lần sau nha" : "vì trải nghiệm chưa được như mong đợi";
        const body = short ? `Cảm ơn bạn đã góp ý 🙏 Xin lỗi ${why.split(" — ")[0]}. Quán đã rút kinh nghiệm, mong bạn ghé lại để tụi mình phục vụ tốt hơn!` : `Cảm ơn bạn đã dành thời gian góp ý 🙏 Tụi mình thật sự xin lỗi ${why}. Quán đã ghi nhận và đang điều chỉnh để phục vụ nhanh, chu đáo hơn. Nếu tiện, bạn nhắn quán để tụi mình bù cho lần sau nha. Mong được gặp lại bạn!`;
        return out(`${short ? "Bản ngắn nè ✍️" : "Mẫu trả lời nè ✍️ — nhận lỗi nhẹ nhàng, không cãi, mời khách quay lại:"}\n\n“${body}”\n\nMẹo: trả lời trong 1–2 ngày, đừng tranh luận đúng sai trước mặt mọi người; chuyện cụ thể thì xin nói riêng qua tin nhắn.`, "review");
      }
      // đang hỏi đăng ưu đãi mà kể tiếp loại tài khoản / đã duyệt / không thấy nút
      if (msgs.filter((m) => m.role === "assistant").slice(-4).some((m) => m.faqId === "bizoffer") && VN(/\b(tài khoản (doanh nghiệp|cá nhân|kinh doanh)|đã duyệt|duyệt rồi|chưa duyệt|đang chờ duyệt|không thấy|nút đăng|ở đâu)\b/).test(nr)) {
        const approved = VN(/\b(đã duyệt|duyệt rồi)\b/).test(nr) || VN(/\b(đã duyệt|duyệt rồi)\b/).test(` ${normalizeVi(allTxt)} `);
        const pending = VN(/\b(chưa duyệt|đang chờ duyệt)\b/).test(nr);
        const personal = VN(/\btài khoản cá nhân\b/).test(nr);
        return { role: "assistant", content: personal
          ? "Dạ đúng rồi, ưu đãi **không đăng từ tài khoản cá nhân** được — phải đăng từ **hồ sơ doanh nghiệp** của quán. Chưa có thì tạo ở **Hồ sơ → ⋯ → Tạo hồ sơ doanh nghiệp**, chờ Ban quản trị duyệt; duyệt xong sẽ có mục **Ưu đãi / Deal** để đăng."
          : pending
            ? "Hồ sơ doanh nghiệp **đang chờ duyệt** thì chưa đăng ưu đãi được nha — Ban quản trị duyệt tay nên có thể mất một chút thời gian. Duyệt xong app sẽ báo, lúc đó vào **Hồ sơ → ⋯ → Hồ sơ doanh nghiệp → Ưu đãi / Deal → Thêm ưu đãi mới**."
            : `${approved ? "Đã duyệt rồi thì " : ""}nút đăng nằm ở đây nè 👇\n1. **Hồ sơ** → bấm **⋯** góc trên → **Hồ sơ doanh nghiệp** (/ho-so?view=business)\n2. Kéo xuống mục **Ưu đãi / Deal** → bấm **Thêm ưu đãi mới**\n3. Điền tên ưu đãi, mô tả, điều kiện, thời gian rồi lưu\n\nVẫn không thấy mục đó thì vuốt tắt hẳn app rồi mở lại; còn không được thì nhắn Ban quản trị (Hồ sơ → ⋯ → Trợ giúp) nha.`, local: true, faqId: "bizoffer", biz: { type: ctx.type, noun: ctx.noun, topic: "offer" } };
      }
      if (VN(/\b(đăng ưu đãi|đăng giảm giá|đăng khuyến mãi|đăng (bài )?(lên|trên) (lomi|app|ilomi)|trên lomi được không|lên lomi được không|nút đăng)\b/).test(nr)) {
        const ff = faqById("bizoffer");
        if (ff) return { role: "assistant", content: `${ff.a.vi}\n\nChưa có hồ sơ doanh nghiệp (hoặc đang chờ duyệt) thì sẽ chưa thấy mục Ưu đãi — tạo ở Hồ sơ → ⋯ → Tạo hồ sơ doanh nghiệp.`, local: true, faqId: "bizoffer", biz: { type: ctx.type, noun: ctx.noun, topic: "offer" } };
      }
      const offerTxt = ` ${normalizeVi(allTxt)} `;
      const isOffer = !hire && !review && VN(/\b(ưu đãi|khuyến mãi|giảm giá|giảm \d+)\b/).test(offerTxt);
      // (25/11: app / web → mẫu bài đăng của sản phẩm số ở bizAnswer, không phải mẫu "ghé ăn cùng gia đình")
      if (isOffer && !isDigitalBiz(ctx) && (write || VN(/\b(điều kiện|ghi gì|ghi những gì|cần ghi)\b/).test(nr))) {
        const pct = allTxt.match(/giảm\s*\d+\s*(%|k|nghìn|ngàn)?/iu)?.[0] ?? allTxt.match(/\b\d+\s*%/u)?.[0];
        const when = VN(/\bcuối tuần\b/).test(offerTxt) ? "Thứ 7 & Chủ nhật" : VN(/\b(buổi sáng|sáng)\b/).test(offerTxt) ? "buổi sáng" : VN(/\b(buổi tối|tối)\b/).test(offerTxt) ? "buổi tối" : "";
        const sv = VN(/\bsinh viên\b/).test(offerTxt);
        const conds = `• Thời gian áp dụng: ${when || "từ ngày … đến ngày …"}${when ? " (ghi rõ đến ngày nào)" : ""}\n• Áp dụng cho: ${sv ? "khách xuất trình thẻ sinh viên" : "tất cả món / hay chỉ một số món"}\n• Có áp dụng chung với ưu đãi khác không, có giới hạn số lượng không\n• Ăn tại quán hay cả mang đi / giao hàng`;
        if (!write)
          return out(`Ưu đãi nên ghi rõ mấy điều kiện này để khách khỏi hiểu nhầm nè 📝\n\n${conds}\n\nMuốn Lomi viết luôn bài đăng thì nói “viết giúp” nha.`, "offer");
        const title = `${pct ? pct.replace(/^giảm/iu, "GIẢM").toUpperCase() : "ƯU ĐÃI"}${when ? ` ${when.toUpperCase()}` : ""}`;
        const body = short
          ? `🎁 ${noun.replace(/^\p{L}/u, (x) => x.toUpperCase())} ${pct ?? "có ưu đãi"}${when ? ` ${when}` : ""}${sv ? " cho sinh viên" : ""}! Ghé liền nha 💚`
          : `🎁 **${title}**\n${noun.replace(/^\p{L}/u, (x) => x.toUpperCase())} ${pct ? pct.toLowerCase() : "có ưu đãi"} ${sv ? "cho các bạn sinh viên " : ""}${when ? `vào ${when}` : ""} — ghé ăn cùng gia đình, bạn bè nha!\n${conds.replace(/^• (.*?): /gmu, "• $1: ")}`;
        return out(`${short ? "Bản ngắn nè ✍️" : "Mẫu bài đăng ưu đãi nè ✍️ (điền ngày áp dụng và sửa cho đúng quán nha)"}\n\n${body}\n\nĐăng lên app: Hồ sơ → ⋯ → Hồ sơ doanh nghiệp → Ưu đãi / Deal → Thêm ưu đãi mới.`, "post");
      }
      const topic: BizTopic = tpNow ?? (write ? "post" : undefined) ?? prevBiz?.topic ?? detectBizTopic(allTxt) ?? (VN(/\b(khai trương|mới mở)\b/).test(` ${normalizeVi(allTxt)} `) ? "opening" : "newcust");
      // câu chỉ kể thêm chi tiết ("giá tầm 25k", "khách chủ yếu sinh viên", "bán bún bò", "ngân sách ít") hoặc hỏi tiếp chung chung
      const detail = VN(/\b(bán|giá|ngân sách|khách (chủ yếu|toàn|là|đa số)|gần (trường|chợ|khu)|cuối tuần|giảm \d+|sinh viên|học sinh|văn phòng|công nhân|dân cư|gia đình)\b/).test(nr);
      const askMore = VN(/\b(có cách nào|cách nào|sao cho hợp|kiểu gì|làm sao|thế nào|nên làm gì|có nên|được không|hiệu quả|khác không|cách khác)\b/).test(nr);
      if (ownerNow || detail || askMore || tpNow || write || (!!detectBizKind(raw).type && w <= 4)) {
        if (topic === "post" && short) {
          const offer = raw.match(/giảm\s*\d+\s*%/u)?.[0] ?? allTxt.match(/giảm\s*\d+\s*%/u)?.[0];
          return out(`Bản ngắn nè ✍️\n\n“${noun.replace(/^\p{L}/u, (x) => x.toUpperCase())} ${offer ? `${offer} ` : ""}— ghé là có ưu đãi, ngon mà vừa túi tiền! Hẹn bạn nha 💚”\n\nSửa tên quán, thời gian áp dụng và điều kiện cho đúng trước khi đăng nha.`, "post");
        }
        const pre = detail && !tpNow && !ownerNow ? `Dạ, Lomi ghi nhận thêm (${raw.replace(/[.!?]+$/u, "")}) 📝 Vậy mấy ý hợp hơn cho ${noun} nè:\n\n` : "";
        const prac = bizPractical(raw, { ...ctx, topic });
        const ans = bizAnswer({ ...ctx, topic }, topic, !!prevBiz && !tpNow, prevBiz && !tpNow ? undefined : raw);
        return out(prac ?? `${pre}${pre && ans.includes("①") ? ans.slice(ans.indexOf("①")) : ans}`, topic);
      }
    }
    // (0b) Vừa gợi ý quán / món mà lọc tiếp ("rẻ hơn đi", "cho 6 người", "có chỗ đậu ô tô") hay đổi món ("à đổi qua bún bò").
    if (VN(/\b(ưu đãi|khuyến mãi|giảm giá|voucher)\b/).test(nr) && !VN(/\b(nhận|lấy|dùng|sử dụng|cách|làm sao|đăng|tạo|hết hạn|của tôi|của mình|đã lưu|mã)\b/).test(nr) && (raw.includes("?") || VN(/\b(không|ko|hông|nào)\s*$/).test(nr)) && !OWNER.test(nr) && w <= 10 && !lastA0?.dish && msgs.filter((m) => m.role === "assistant").slice(-6).some((m) => (m.places?.length ?? 0) > 0 || !!m.dish || !!m.search)) {
      const recent = msgs.filter((m) => m.role === "assistant").slice(-6).reverse();
      const lowQ = raw.normalize("NFC").toLowerCase();
      const dId = detectDish(raw)?.id ?? DISHES.find((d) => d.vi.some((v) => lowQ.includes(`quán ${v}`)))?.id ?? recent.find((m) => m.dish)?.dish;
      if (dId) {
        const d = DISHES_BY_ID[dId];
        const dp = recent.find((m) => m.dish === dId)?.dishPlace;
        if (d) {
          const res = await runDishSearch(d, [], { offer: true, ...(dp ? { place: dp } : {}) });
          return { role: "assistant", content: res.text, local: true, places: res.places, quick: res.quick, dish: d.id, ...(dp ? { dishPlace: dp } : {}) };
        }
      }
      const pl = (recent.find((m) => (m.places?.length ?? 0) > 0)?.places ?? []) as PlaceCard[];
      const withOffer = pl.filter((p) => p.offer || p.offerCount > 0);
      const content = withOffer.length
        ? `Trong mấy chỗ lúc nãy, đang có ưu đãi nè 🎁\n${withOffer.slice(0, 4).map((p) => `• **${p.name}**${p.offer ? `: “${p.offer}”` : ""}`).join("\n")}\n\nBấm vào thẻ quán để xem chi tiết và điều kiện ưu đãi nha.`
        : pl.length
          ? "Mấy chỗ lúc nãy hiện **chưa đăng ưu đãi** nào trong app 🥲 Muốn tìm chỗ đang có ưu đãi thì nói “tìm quán có ưu đãi”, hoặc xem ở Khám phá (/kham-pha) nha."
          : "Lomi chưa thấy ưu đãi nào cho chỗ đó trong app 🥲 Bạn xem thử ở Khám phá (/kham-pha), quán nào có ưu đãi sẽ hiện nhãn 🎁 nha.";
      return { role: "assistant", content, local: true, places: withOffer.length ? withOffer : undefined, search: lastA0?.search, dish: lastA0?.dish };
    }
    const searchCtx = msgs.filter((m) => m.role === "assistant").slice(-3).some((m) => (m.places?.length ?? 0) > 0 || !!m.dish || !!m.search);
    {
      const pp = placePick(msgs, raw);
      if (pp?.change) {
        const itC = detectSearch(pp.change);
        if (itC) {
          const res = await runSearch(itC, []);
          return { role: "assistant", content: (pp.lead ?? "") + res.text, local: true, places: res.places, quick: res.quick, search: itC, searchAsk: res.askArea };
        }
      }
      if (pp?.text) return { role: "assistant", content: pp.text, local: true, places: lastA0?.places, search: lastA0?.search, dish: lastA0?.dish };
    }
    // 21/11 (ChatGPT chấm bộ 50, #38): "nếu có một người ăn chay thì quán có món nào phù hợp không" (câu dài > 12 chữ) — trước: tìm lại danh sách quán
    if (searchCtx && w <= 20 && VN(/\b(ăn chay|món chay|đồ chay|không (dùng |có )?hành tỏi)\b/).test(nr) && VN(/\b(quán (đó|này|có)|chỗ (đó|này)|ở đó|có món nào|món nào (phù hợp|hợp))\b/).test(nr)) {
      const srV = searchRefine(raw.split(/\s+/).slice(-12).join(" "));
      if (srV) { const pc = placeCtxNote(msgs, raw); return { role: "assistant", content: srV + pc.ask, local: true, places: lastA0?.places, search: lastA0?.search, dish: lastA0?.dish }; }
    }
    if (searchCtx && w <= 12) {
      const nd = detectDish(raw);
      const curDish = lastA0?.dish ? DISHES_BY_ID[lastA0.dish] : undefined;
      // "không phải quán ăn", "không phải Đà Lạt", "à không phải phở" → hỏi lại đúng ý, không lặp lại danh sách cũ
      const notM = raw.normalize("NFC").toLowerCase().replace(/[.!?…]+$/u, "").match(/^(?:(?:à|ờ|ủa)\s+)?(?:không|ko|k|hông)\s+phải\s+(.{2,30})$/u);
      if (notM && w <= 7 && (!nd || nd.id === lastA0?.dish)) {
        const x = notM[1];
        const isPlace = !!detectPlace(x);
        return { role: "assistant", content: isPlace ? `Dạ, không phải ${x} 🙏 Vậy bạn muốn tìm ở **khu nào** nè? Gõ tên thành phố hay khu vực (ví dụ “Nha Trang”, “gần chợ Bến Thành”) là Lomi tìm lại liền.` : `Dạ, không phải ${x} 🙏 Vậy bạn muốn tìm ${curDish ? "món gì" : "loại chỗ nào"} nè — ví dụ ${curDish ? "bún bò, cơm tấm, lẩu…" : "quán cà phê, quán nhậu, tiệm bánh, spa…"}? Gõ là Lomi tìm lại liền.`, local: true, search: lastA0?.search, places: undefined };
      }
      // đổi khu vực ("Nha Trang cơ", "ở Vũng Tàu thôi")
      const np = w <= 6 ? detectPlace(raw) : null;
      if (np && !nd && (VN(/\b(cơ|thôi|đổi|chuyển|ở|tại|qua|gần)\b/).test(nr) || w <= 3)) {
        if (curDish) {
          const res = await runDishSearch(curDish, [], { place: np.label });
          return { role: "assistant", content: res.text, local: true, places: res.places, quick: res.quick, dish: curDish.id, dishPlace: np.label };
        }
        const it0 = prevA.find((m) => m.search)?.search;
        if (it0) {
          const it: SearchIntent = { ...it0, area: np.area, place: np.label };
          const res = await runSearch(it);
          return { role: "assistant", content: res.text, local: true, places: res.places, quick: res.quick, search: it, searchAsk: res.askArea };
        }
      }
      if (VN(/\b(tìm quán (trước|tiếp|lại)|xem quán (lại|tiếp|trước)|quay lại tìm quán)\b/).test(nr)) {
        const pm = msgs.filter((m) => m.role === "assistant").slice(-6).reverse().find((m) => (m.places?.length ?? 0) > 0);
        if (pm) return { role: "assistant", content: `Dạ, mình tìm quán tiếp nha 👇 Đây là mấy chỗ ${pm.dish ? `**${DISHES_BY_ID[pm.dish]?.name ?? ""}** ` : ""}lúc nãy${pm.dishPlace ? ` (khu ${pm.dishPlace})` : ""} — muốn đổi khu, đổi món hay chỉ lấy quán có ưu đãi cứ nói Lomi.`, local: true, places: pm.places, dish: pm.dish, dishPlace: pm.dishPlace, search: pm.search, quick: pm.quick };
      }
      const swU = !nd ? raw.normalize("NFC").toLowerCase().replace(/[.!?…]+$/u, "").match(/^(?:(?:à|ờ|thôi)\s+)?(?:đổi|chuyển)\s+(?:qua|sang)\s+(?:món\s+|quán\s+)?(.{2,25})$/u) : null;
      if (swU && !detectPlace(swU[1]))
        return { role: "assistant", content: `Dạ, đổi qua **${swU[1]}** nha 🙏 Món này Lomi chưa có trong danh sách tìm theo món, nên chưa lọc quán chính xác được — bạn gõ “${swU[1]}” ở ô tìm kiếm trong Khám phá (/kham-pha) là ra các quán có ghi món đó. Hoặc chọn món gần giống bên dưới để Lomi tìm liền nha.`, local: true, quick: ["Bánh cuốn", "Bún", "Phở"].filter((x) => normalizeVi(x) !== normalizeVi(swU[1])), search: lastA0?.search };
      if (nd && nd.id !== lastA0?.dish && VN(/\b(đổi|thôi|không phải|cơ|à|chuyển|qua|có món|món|thì sao|thế nào|còn|vậy|thế còn)\b/).test(nr)) { // 22/11 (câu thật: "Vậy bún bò thì sao?" sau khi tìm bánh căn)
        const dm = await replyDishShopsMsg(raw, nd.id);
        if (dm) return dm;
      }
      const sr = searchRefine(raw);
      if (sr) { const pc = placeCtxNote(msgs, raw); return { role: "assistant", content: sr + pc.ask, local: true, places: lastA0?.places, search: lastA0?.search, dish: lastA0?.dish }; }
    }
    // (0c) Tarot hỏi tiếp (danh sách ChatGPT lần 4): "Lá The Fool là gì?", "lá này tốt không", "nếu ngược thì sao", "rút lá vui vui coi".
    const lowRaw = raw.normalize("NFC").toLowerCase();
    if (w <= 12) {
      // tên một lá cụ thể
      for (let id = 0; id < TAROT_DECK_SIZE; id++) {
        const c = tarotCard(id);
        const en1 = c.name.en.toLowerCase();
        const vi1 = c.name.vi.toLowerCase();
        if (!prevA.some((m) => m.tarot || m.tarotRef || m.tarotBack) && ((lowRaw.includes(en1) && en1.length >= 7) || (vi1.length >= 6 && lowRaw.includes(vi1) && VN(/\b(lá|bài)\b/).test(nr)))) {
          if (VN(/\b(là gì|nghĩa là gì|ý nghĩa|có nghĩa|nói gì|tốt không|xấu không|giải thích|rút được|bốc được|ra lá|ra được|rút ra)\b/).test(nr) || raw.includes("?"))
            return { role: "assistant", content: VN(/\b(người kia|người ấy|anh ấy|cô ấy|họ|crush|người đó)\b/).test(nr) ? `🔮 Nếu đặt lá **${c.name.vi}** (${c.name.en}) vào phía người kia, có thể đọc là: “${c.up.vi}”\n\nNhưng tarot **không đọc được suy nghĩ thật** của ai đâu nha — đó chỉ là một góc để bạn ngẫm. Muốn biết người ấy nghĩ gì, cách chắc nhất vẫn là hỏi thẳng, nhẹ nhàng.` : `🔮 **${c.name.vi}** (${c.name.en})\n\n• **Xuôi:** ${c.up.vi}\n• **Ngược:** ${c.rev.vi}\n\nTarot là để tham khảo, soi lại lòng mình cho vui thôi nha — không lá nào quyết định tương lai của bạn.`, local: true };
        }
      }
      const prevT = lastA0?.tarotAwait ? undefined : msgs.filter((m) => m.role === "assistant").slice(-4).reverse().map((m) => m.tarot ?? m.tarotRef ?? m.tarotBack?.r).find(Boolean) as TarotReading | undefined;
      // "có phải người cũ không" ngay sau trải bài
      if (prevT && w <= 8 && VN(/\bcó phải (là )?(người cũ|người yêu cũ|ny cũ|ex|người đó|người ấy|anh ấy|cô ấy)\b/).test(nr))
        return { role: "assistant", content: `Bài tarot không chỉ ra **một người cụ thể** được đâu nha 🔮 Nó chỉ gợi năng lượng, cảm xúc quanh chuyện bạn đang hỏi. Nếu trong lòng bạn đang nghĩ tới người cũ thì thử đọc lại mấy lá theo hướng đó, xem chỗ nào chạm vào bạn:\n\n${readingRecap(prevT)}`, local: true, tarotRef: prevT };
      // "người ấy nghĩ gì", "có hết nợ năm nay không" — câu hỏi mới cho bài
      if (prevT && w <= 10 && (VN(/\b(người ấy|anh ấy|cô ấy|họ|crush|ny) nghĩ gì\b/).test(nr) || (VN(/\b(có|sẽ)( \S+){0,5} (không|ko|hông|chứ|hả)\s*$/).test(nr) && VN(/\b(nợ|tiền|giàu|việc|công việc|thăng chức|cưới|yêu|quay lại|thi|đậu)\b/).test(nr)))) {
        const r = drawForQuestion(raw.replace(/[?]+$/u, ""));
        return { role: "assistant", content: readingText(r, "vi"), local: true, tarot: r, ask: readingAiPrompt(r, "vi"), quick: tarotFollowUps(r) };
      }
      // "The Fool có phải ngu ngốc không?"
      if (VN(/\b(ngu ngốc|ngốc|khờ)\b/).test(nr) && prevA.some((m) => /The Fool|Kẻ Khờ/u.test(m.content)))
        return { role: "assistant", content: "Không đâu nha 😄 **The Fool (Kẻ Khờ)** trong tarot không có nghĩa là ngu ngốc — lá này nói về **khởi đầu mới**, sự tò mò, dám bước đi dù chưa biết hết đường phía trước. Ngược lại thì nhắc mình đừng quá liều lĩnh, bốc đồng. Mới học tarot mà gặp lá này là hợp ghê luôn đó 🔮", local: true };
      // (chỉ câu hỏi lá này "tốt / xấu", "đừng hù" — các câu hỏi nghĩa lá, lá ngược, đổi chủ đề đã có lớp tarot riêng lo)
      //   14/11 (Fable 2): chê trải bài vừa rút "toàn lá căng thẳng / nặng nề / u ám" cũng là nói về LÁ BÀI — trước đây chữ
      //   "căng thẳng" bị lớp sức khoẻ lấy làm tên bệnh (đọc thẻ "Căng thẳng" cho một câu đang nói chuyện bài).
      if (prevT && (VN(/\b(tốt không|tốt hả|xấu hả|xấu không|lá xấu|đừng hù|hù em|hù tui|sợ quá)\b/).test(nr) || VN(/\b(toàn (là )?(mấy )?lá|(mấy|những|các|ba|3|năm|5) lá (này|đó|kia|vừa rồi|vừa rút)) (\S+ ){0,2}(căng thẳng|nặng nề|nặng|u ám|đáng sợ|tiêu cực|xui|đen|dữ|ghê|khó|buồn)\b/).test(nr)))
        return { role: "assistant", content: `Trong tarot không có lá **tốt** hay **xấu** tuyệt đối đâu nha 😊 Mỗi lá chỉ gợi một góc nhìn — lá nghe “đáng sợ” thường là lời nhắc để mình chuẩn bị, không phải điềm xấu.\n\n${readingRecap(prevT)}`, local: true, tarotRef: prevT };
      // "lá này sao chị", "em chọn bên trái" (vừa rút xong) → nói lại lá vừa rút
      if (prevT && w <= 7 && (VN(/^ (lá này sao|lá này thì sao|lá đó sao)( (chị|em|anh|bạn|lomi|ta|vậy|nè))? $/).test(nr) || VN(/\bchọn (lá )?(bên )?(trái|phải|giữa)\b/).test(nr)))
        return { role: "assistant", content: `${VN(/\bchọn\b/).test(nr) ? "Lá bạn chọn đã lật ra rồi nè 🔮 " : ""}${readingRecap(prevT)}`, local: true, tarotRef: prevT };
      // 05/11 (bộ hội thoại nhiều lượt): "lá bài này nói gì về hôm nay", "lá này có lời khuyên gì cho công việc ko" → đọc lại lá vừa rút
      if (prevT && w <= 14 && VN(/\b(lá (bài )?(này|đó|vừa rồi|vừa rút|hôm nay)|bài này|quẻ này)\b/).test(nr) && VN(/\b(nói gì về|lời khuyên|khuyên gì|có ý gì|muốn nói|báo gì|nhắn gì)\b/).test(nr) && !VN(/\b(nghĩa là gì|nghĩa gì|ý nghĩa)\b/).test(nr))
        return { role: "assistant", content: readingRecap(prevT), local: true, tarotRef: prevT };
      // "nói về tiền", "xem về công việc" ngay sau khi rút → rút cho chủ đề đó
      const tTopic = prevT && w <= 6 ? nr.match(/^ (?:(?:a|o|thoi) )?(?:(?:em|anh|chi|tui|minh) )?(?:(?:noi|xem|hoi|coi|con|doi qua|doi sang|chuyen qua|chuyen sang) )?(?:ve |chuyen )?(tien|tien bac|tai chinh|cong viec|tinh yeu|tinh cam|tinh duyen|hoc hanh|suc khoe) (?:di |nha |thi sao )?$/u) : null;
      if (tTopic && !VN(/\bsức khoẻ|sức khỏe\b/).test(nr)) {
        const r = drawForQuestion(`chuyện ${raw.normalize("NFC").toLowerCase().replace(/[.!?…]+$/u, "").replace(/^(à|ờ|thôi)\s+/u, "").replace(/^(em|anh|chị|tui|mình)\s+/u, "").replace(/^(nói|xem|hỏi|coi|còn|đổi qua|đổi sang|chuyển qua|chuyển sang)\s+/u, "").replace(/^(về|chuyện)\s+/u, "").replace(/\s+(đi|nha|thì sao)$/u, "")}`);
        return { role: "assistant", content: readingText(r, "vi"), local: true, tarot: r, ask: readingAiPrompt(r, "vi"), quick: tarotFollowUps(r) };
      }
      // "lá bài (này) nói gì về công việc" mà chưa rút lá nào → rút cho chủ đề đó
      const askTopic = !prevT ? lowRaw.match(/lá bài(?: này)?\s+(?:nói|bảo|cho biết)\s+(?:gì|chi)\s+về\s+(chuyện\s+)?(công việc|tình cảm|tình yêu|tiền bạc|tiền|học hành|gia đình)/u) : null;
      if (askTopic) {
        const r = drawForQuestion(`chuyện ${askTopic[2]}`);
        return { role: "assistant", content: readingText(r, "vi"), local: true, tarot: r, ask: readingAiPrompt(r, "vi"), quick: tarotFollowUps(r) };
      }
      // "rút lá vui vui coi", "chọn lá bên trái", "em chọn số 3" — xin rút bài
      if (VN(/\b(rút (một |1 |cho (em|anh|tui|mình) )?(lá|bài)|bốc (một |1 )?(lá|bài)|chọn (lá|số) \S+|lật (một |1 )?lá)\b/).test(nr) && !detectTarot(raw)) {
        const r = drawForQuestion("hôm nay");
        return { role: "assistant", content: readingText(r, "vi"), local: true, tarot: r, ask: readingAiPrompt(r, "vi"), quick: tarotFollowUps(r) };
      }
    }
    // (1--) Sửa ý khi đang nói một thuốc: "nhầm, ba em" (đổi người dùng thuốc), "không phải thuốc đau đầu".
    {
      const pd = prevA.find((m) => m.drug?.name && m.drug.kind !== "overdose")?.drug;
      const pdName = pd?.name ?? prevU.map((m) => drugStatement(m.content)?.name).find(Boolean);
      if (pdName && w <= 7) {
        const lowC = raw.normalize("NFC").toLowerCase().replace(/[.!?…]+$/u, "").trim();
        const fixWho = lowC.match(/^(?:(?:à|ờ)\s+)?(?:nhầm|lộn|nhầm rồi|xin lỗi)\s*,?\s+(?:là\s+)?((?:vợ|chồng|mẹ|má|ba|bố|cha|con|bé|ông|bà|chị|anh|em|cô|chú|dì|bạn)(?:\s+(?:em|anh|chị|tui|tôi|mình|nội|ngoại))?)$/u);
        if (fixWho)
          return { role: "assistant", content: `Dạ, Lomi hiểu rồi — người dùng **${pdName}** là ${fixWho[1]} nha 📝 ${fixWho[1].replace(/^\p{L}/u, (c) => c.toUpperCase())} bao nhiêu tuổi, có bệnh nền khác hay đang uống thêm thuốc nào không? Bạn muốn hỏi gì về thuốc này?`, local: true, drug: { kind: pd?.kind ?? "what", name: pdName, id: pd?.id }, health: hCtx ?? {} };
        const notD = lowC.match(/^(?:(?:à|ờ)\s+)?(?:không|ko|k)\s+phải\s+(thuốc\s+.+)$/u);
        if (notD)
          return { role: "assistant", content: `Dạ, Lomi hiểu — mình đang nói **${pdName}**, không phải ${notD[1]} nha 🙏 Bạn biết tên thuốc không (xem trên hộp / vỉ)? Muốn hỏi gì — cách uống, uống chung với thuốc khác, tác dụng phụ…?`, local: true, drug: { kind: pd?.kind ?? "what", name: pdName, id: pd?.id }, health: hCtx ?? {} };
      }
    }
    // (1-) "Vợ anh hỏi thuốc cảm", "mẹ em muốn hỏi về thuốc ho" (kể, chưa hỏi gì) → hỏi lại cần biết gì, giữ tên thuốc cho câu sau.
    const askD = raw.normalize("NFC").toLowerCase().replace(/[.!…]+$/u, "").match(/^(?:(?:à|ờ|mà|còn|à mà)\s+)*(?:(vợ|chồng|mẹ|ba|bố|con|bé|chị|anh|em|bà|ông|cô|chú|bạn|tui|tôi|mình|tớ)(?:\s+(?:em|anh|chị|tui|tôi|mình))?\s+)?(?:muốn\s+|cần\s+)?hỏi\s+(?:về\s+|chút\s+về\s+)?(thuốc\s+[\p{L}]+(?:\s+[\p{L}]+)?)$/u);
    if (askD && !raw.includes("?")) {
      const nm = askD[2];
      const who = askD[1] && !/^(tui|tôi|mình|tớ|em|anh|chị)$/u.test(askD[1]) ? `${askD[1]} ${raw.normalize("NFC").toLowerCase().match(new RegExp(`${askD[1]}\\s+(em|anh|chị|tui|tôi|mình)\\b`, "u"))?.[1] ?? ""}`.trim() : "";
      return { role: "assistant", content: `Dạ, ${who ? `${who} muốn` : "bạn muốn"} hỏi gì về **${nm}** nè 💊 — cách uống, uống chung với thuốc khác, hay đang mang thai / cho con bú, có bệnh nền (huyết áp, tiểu đường…)?\n\n${VN(/\b(cảm|cúm|ho|sổ mũi)\b/).test(` ${normalizeVi(nm)} `) ? "Lưu ý chung: nhiều thuốc cảm, thuốc ho **trùng hoạt chất** (hay gặp nhất là paracetamol), đừng uống 2 loại cùng lúc. " : ""}Lomi không kê thuốc hay nêu liều nha.`, local: true, drug: { kind: "what", name: nm }, health: hCtx ?? {} };
    }
    // (1) Kể đang dùng một thuốc ("mẹ em uống metformin") → nhận đúng tên thuốc; câu sau hỏi tiếp theo thuốc đó.
    const ds0 = drugStatement(raw);
    // (thuốc lớp lib/lomiDrug đã biết — Xarelto, warfarin… — thì để lớp đó giữ ngữ cảnh thuốc như cũ)
    const ds = ds0 && !drugAsk(raw, { inHealth: true }) && !prevDrugCtx(raw, "uống thêm thuốc khác được không")?.drugId ? ds0 : null;
    if (ds && !findDrug(ds.name) && !VN(/\b(thuốc ngủ|thuốc an thần|thuốc sắt|thuốc dị ứng|thuốc gout|thuốc gút|thuốc bổ|vitamin)\b/).test(` ${normalizeVi(ds.name)} `)) {
      const whoT = ds.who && !/^(tui|tôi|em|anh|chị|mình|tớ)$/u.test(ds.who) ? `${ds.who} ` : "";
      return { role: "assistant", content: `Dạ, ${whoT}đang dùng **${ds.name}** 💊 Bạn muốn hỏi gì về thuốc này — cách uống (trước / sau ăn), tác dụng phụ, quên liều, uống chung với thuốc hay đồ uống khác, hay dùng khi mang thai / cho con bú?\n\nLomi không kê thuốc hay nêu liều — liều và đổi thuốc là do bác sĩ / dược sĩ quyết nha.`, local: true, health: hCtx ?? {} }; // (không gắn cờ drug: câu sau đọc tên thuốc từ tin của người dùng — lib/lomiDrug.prevDrugCtx vẫn chạy như cũ)
    }
    // Kể đang dùng thuốc sắt / vitamin (câu kể, chưa hỏi) → ghi nhận, giữ tên cho câu sau.
    if (ds && !raw.includes("?") && w <= 10 && VN(/\b(thuốc sắt|viên sắt|vitamin|thuốc bổ)\b/).test(` ${normalizeVi(ds.name)} `) && !looksLikeQuestion(raw))
      return { role: "assistant", content: `Dạ, đang dùng **${ds.name}** 💊 Bạn muốn hỏi gì — uống lúc nào, uống chung với sữa / trà / cà phê được không, hay ăn gì cho hấp thu tốt?\n\nLomi không nêu liều nha — liều và uống bao lâu là theo bác sĩ / tờ hướng dẫn.`, local: true, drug: { kind: "what", name: ds.name }, health: hCtx ?? {} };
    const prevDrug = prevA.find((m) => m.drug?.name && m.drug.kind !== "overdose")?.drug;
    const dName = prevDrug?.name ?? prevU.map((m) => drugStatement(m.content)?.name).find(Boolean);
    // 05/11 (Kir chụp màn hình: hỏi amoxicillin rồi gõ "Ambroxol" → "chưa có dữ liệu về ambroxol"): đang nói thuốc A mà gõ / hỏi ngắn
    //   sang một thuốc B KHÁC có trong danh mục ("Ambroxol", "còn bisolvon", "thế còn smecta") → trả lời về thuốc B, không bám thuốc A.
    if (dName && w <= 6) {
      const ixB = findIndexedDrug(raw);
      const dN = ` ${normalizeVi(dName)} `;
      // (chỉ khi câu CHỈ là tên thuốc B + chữ đệm — "uống thêm ibuprofen được không" là hỏi dùng chung với A, để lớp tương tác lo)
      const restB = ` ${normalizeVi(raw).replace(/[-–?!.,…]/g, " ")} `.replace(` ${ixB?.brand ?? "\u0000"} `, " ").replace(/\b(con|the con|vay con|the|vay|thi sao|thi the nao|la gi|la thuoc gi|la thuoc chi|thuoc|vien|siro|nua|nha|a|ha|nhi|di|e|em|oi|lomi|sao)\b/g, " ").trim();
      if (ixB && !restB && !ixB.drug.names.some((x) => dN.includes(` ${x} `)) && !dN.includes(` ${ixB.brand} `)) {
        const dk = drugAsk(`${ixB.brand} là thuốc gì`, {});
        if (dk) return { role: "assistant", content: dk.text, local: true, drug: { kind: dk.kind, name: dk.name ?? ixB.brand, id: dk.drugId }, health: hCtx ?? {} };
      }
    }
    // (1a) Đang nói thuốc tránh thai mà kể / hỏi tiếp ngắn ("quên một viên thì sao?", "vỉ 21 viên", "hôm qua quên á").
    if (dName && VN(/\b(tránh thai|ngừa thai)\b/).test(` ${normalizeVi(dName)} `) && w <= 9) {
      const pill = list3Reply(`quên thuốc tránh thai ${raw}`);
      if (pill) return { role: "assistant", content: (VN(/\b(vỉ|viên|hôm qua|hôm kia|sáng nay|tối qua)\b/).test(nr) && !VN(/\?/).test(raw) ? "Dạ, Lomi ghi nhận nha 📝 " : "") + pill.text, local: true, drug: { kind: "what", name: dName }, health: hCtx ?? {} };
    }
    if (ds && findDrug(ds.name) && !VN(/\b(quên|ngưng|ngừng|bỏ|uống chung|dùng chung)\b/).test(nr)) {
      const dk = drugAsk(`${ds.name} là thuốc gì`, {});
      if (dk) return { role: "assistant", content: dk.text, local: true, drug: { kind: dk.kind, name: dk.name ?? ds.name, id: dk.drugId }, health: hCtx ?? {} };
    }
    // (1b) Quên một liều ("em quên một liều thuốc huyết áp").
    const md = raw.normalize("NFC").toLowerCase().match(/quên\s+(?:uống\s+)?(?:mất\s+)?(?:một|1)?\s*(?:liều|cữ|lần uống|viên)\s*((?:thuốc\s+)?[\p{L}\d-]+(?:\s+[\p{L}\d-]+){0,2})?/u);
    const md2 = !md && w <= 30 && VN(/\bquên (uống|chưa uống|mất)\b/).test(nr) && VN(/\bthuốc\b/).test(nr) && VN(/\b(uống bù|uống lại|có uống|bù|giờ (có )?uống|uống tiếp)\b/).test(nr) && !VN(/\b(uống (thuốc )?rồi|đã uống|không nhớ|uống chưa|lần nữa|hai lần|2 lần)\b/).test(nr);
    if ((md && w <= 14 || md2) && !VN(/\b(tránh thai|ngừa thai)\b/).test(nr) && (md2 || !drugAsk(raw, { inHealth: true }))) {
      const nm = md?.[1]?.trim() ?? raw.normalize("NFC").toLowerCase().match(/thuốc\s+(huyết áp|tiểu đường|tim|mỡ máu|chống đông|tuyến giáp|[a-z]{5,})/u)?.[0];
      return { role: "assistant", content: `Quên một liều thì **đừng uống gấp đôi** ở lần sau để bù nha — uống dồn dễ thành quá liều.\n• Cách xử lý (uống bù ngay hay bỏ qua liều đó) **tuỳ từng thuốc** và cách giờ uống kế tiếp bao lâu — xem phần "quên liều" trong tờ hướng dẫn, hoặc gọi hỏi dược sĩ / bác sĩ đã kê\n• Thuốc huyết áp, tim mạch, tiểu đường, chống đông thì hỏi lại sớm trong ngày cho chắc\n• Hay quên thì đặt nhắc giờ trên điện thoại, dùng hộp chia thuốc theo ngày\n\nBạn nhớ ra lúc mấy giờ, còn bao lâu nữa tới giờ uống kế tiếp?`, local: true, drug: { kind: "stop", name: nm || "thuốc" }, health: hCtx ?? {} };
    }
    // (2) Đang nói một thuốc mà hỏi / kể tiếp không nhắc tên thuốc.
    // (05/11: câu nêu tên một thuốc KHÁC trong danh mục — "quay lại smecta, uống lúc nào" sau berberin — không phải hỏi nối thuốc cũ)
    const ixOther = findIndexedDrug(raw);
    const otherDrug = !!ixOther && !ixOther.fuzzy && !VN(/\b(chung|cùng|với|kết hợp|thêm|trùng)\b/).test(nr) && !!dName && normalizeVi(ixOther.brand) !== normalizeVi(dName) && !normalizeVi(dName).includes(normalizeVi(ixOther.brand));
    if (dName && w <= 12 && !findDrug(raw) && !otherDrug && !VN(/\b(quán|tìm|ở đâu|chỗ nào|đẹp|đi chơi|địa chỉ)\b/).test(nr)) {
      const drugOut = (text: string, name = dName): Msg => ({ role: "assistant", content: text, local: true, drug: { kind: "what", name, id: prevDrug?.id }, health: hCtx ?? {} });
      // tên thuốc ("tên là cetirizine", "levothyroxine á", "thuốc amlodipine")
      const low = raw.normalize("NFC").toLowerCase().replace(/[.!?…]+$/u, "");
      const nm = low.match(/^(?:tên (?:là |thuốc là |thuốc )?|thuốc |là )?([a-z][a-z-]{4,})(?:\s+(?:á|nha|nhé|đó|ạ|nè))?$/u) ?? low.match(/\btên(?: thuốc)?(?: [\p{L}]+){0,2} là ([a-z][a-z-]{4,})\b/u);
      if (VN(/\b(chưa rõ tên|chưa biết tên|không biết tên|không nhớ tên|tên gì (\S+ )?(chưa rõ|chưa biết|không biết|không nhớ))\b/).test(nr) || VN(/\btên gì\b.*\b(chưa rõ|chưa biết|không biết|không nhớ)\b/).test(nr))
        return drugOut(`Không sao nha — chưa rõ tên thì cứ chụp hình hộp / vỉ thuốc (hoặc mang theo đơn thuốc) đưa dược sĩ hay bác sĩ xem. Họ sẽ kiểm tra giúp ${dName} uống chung với thuốc đó có được không, uống cách nhau thế nào.\n\nTrong lúc chưa hỏi được, đừng tự uống thêm thuốc mới cùng ${dName} nha.`);
      const askFor = low.match(/\bhỏi (?:cho|giùm|dùm|giúp|hộ) ([\p{L}]+(?: [\p{L}]+)?)$/u);
      if (askFor)
        return drugOut(`Dạ, Lomi hiểu là bạn hỏi giùm ${askFor[1]} nha 📝 ${askFor[1].replace(/^\p{L}/u, (c) => c.toUpperCase())} đang mang thai hay cho con bú, được bao lâu rồi? Dù sao thì trước khi dùng **${dName}**, ${askFor[1]} vẫn nên hỏi bác sĩ đang theo dõi cho chắc.`);
      if (nm && !findDrug(nm[1]))
        return drugOut(`Dạ, Lomi ghi nhận tên thuốc là **${nm[1]}** 📝 Lomi chưa có dữ liệu đã kiểm chứng riêng về ${nm[1]}, nên những câu như dùng chung với thuốc / đồ uống khác, giờ uống, quên liều… bạn hỏi dược sĩ cho chắc — mang theo hộp hoặc vỉ thuốc (và các thuốc khác đang dùng) cho họ xem.\n\nTrong lúc chưa hỏi được, đừng tự uống chung hay tự đổi cách uống nha.`, nm[1]);
      if (VN(/\bkháng sinh\b/).test(` ${normalizeVi(dName)} `) && VN(/\bcòn (\d+|một|hai|ba|bốn|năm|vài|mấy) (ngày|viên|cữ|liều)\b/).test(nr)) {
        const ab = list3Reply("kháng sinh thấy đỡ rồi ngưng được không");
        if (ab) return drugOut(`Còn mấy ngày thuốc thì cứ uống cho **hết đợt** như bác sĩ kê nha. ${ab.text}`);
      }
      // Thuốc sắt + đồ uống: chỉ nói điều nguồn dinh dưỡng đã kiểm chứng (vitamin C giúp hấp thu; tránh trà, cà phê quanh bữa ăn).
      if (VN(/\b(sắt)\b/).test(` ${normalizeVi(dName)} `) && VN(/\b(sữa|trà|cà phê|nước cam|cam|chanh|vitamin c|nước ngọt|uống với|uống chung|uống cùng)\b/).test(nr)) {
        const c = VN(/\b(nước cam|cam|chanh|vitamin c)\b/).test(nr);
        const tea = VN(/\b(trà|cà phê)\b/).test(nr);
        const milk = VN(/\bsữa\b/).test(nr);
        return drugOut(`${c ? "Được nha 🍊 Đồ giàu **vitamin C** (cam, chanh, ớt chuông…) ăn / uống kèm giúp cơ thể **hấp thu sắt tốt hơn**." : tea ? "**Trà và cà phê** làm cơ thể hấp thu sắt kém đi — nên tránh uống trong khoảng **1 giờ trước và sau** khi ăn / uống sắt." : milk ? "Riêng **sữa** thì phần dữ liệu đã kiểm chứng của Lomi chưa nói rõ, nên Lomi không dám nói chắc được hay không — xem tờ hướng dẫn trong hộp thuốc hoặc hỏi dược sĩ nha." : "Phần dữ liệu đã kiểm chứng của Lomi chưa nói riêng về thứ này, nên Lomi không dám nói chắc."}\n• Điều đã kiểm chứng: ăn kèm đồ giàu vitamin C giúp hấp thu sắt; tránh trà, cà phê khoảng 1 giờ trước và sau bữa ăn\n• Uống bao nhiêu, bao lâu thì theo bác sĩ / tờ hướng dẫn — Lomi không nêu liều`);
      }
      if (VN(/\b(có cần|cần|nên) (hỏi|gặp|đi) (bác sĩ|dược sĩ)\b/).test(nr))
        return drugOut(`Có nha 👍 Với **${dName}**, nhất là khi muốn uống chung thuốc / vitamin khác, đang có bệnh nền hay thấy triệu chứng lạ, hỏi **dược sĩ** (ra nhà thuốc, mang theo hộp thuốc) hoặc **bác sĩ đã kê** là chắc nhất. Đừng tự ngưng, tự đổi liều thuốc theo đơn trước khi hỏi họ nha.`);
      const preg = VN(/\b(bầu|mang thai|có thai|cho con bú|đang bú)\b/).test(nr);
      const det = parseDetail(raw);
      if (det && !preg && (det.who?.kind === "elder" || (det.years !== undefined && det.years >= 60)))
        return drugOut(`Dạ, ${det.who?.text ?? ""}${det.years !== undefined ? ` ${det.years} tuổi` : ""} 📝 Người lớn tuổi thường dùng nhiều thuốc cùng lúc nên dễ bị trùng thuốc hay thuốc tương tác với nhau — trước khi dùng thêm thuốc gì cùng **${dName}**, mang hết các thuốc đang dùng (cả thực phẩm chức năng) cho dược sĩ hoặc bác sĩ xem nha.`.replace("Dạ,  ", "Dạ, "));
      if (preg || (det && det.who?.kind === "adult" && det.months !== undefined))
        return drugOut(`Đang mang thai hoặc cho con bú thì phải hỏi bác sĩ (tốt nhất là bác sĩ sản) **trước khi** dùng **${dName}** nha — Lomi không có dữ liệu để nói thuốc này an toàn hay không trong giai đoạn đó.\n• Nếu đang dùng thuốc theo đơn cho bệnh mạn tính mà phát hiện có thai thì **đừng tự ngưng** — báo bác sĩ sớm để họ quyết tiếp tục hay đổi thuốc\n• Khi đi khám, mang theo hộp thuốc và nói rõ thai được mấy tháng / bé bú mấy tháng tuổi`);
      // 06/11 (Kir thử 50 câu liền mạch): "uống có buồn ngủ không" là HỎI thuốc có gây buồn ngủ không — trả lời theo phần tác dụng phụ
      //   có nguồn của đúng thuốc đó; trước đây bị hiểu là KỂ đang bị buồn ngủ → "Có thể đó là tác dụng phụ… Lomi không chắc".
      const seW = ["chóng mặt", "buồn ngủ", "ngủ gà", "lơ mơ", "buồn nôn", "nổi mẩn", "đau bụng", "tiêu chảy", "táo bón", "khô miệng", "mệt", "nôn", "ngứa"];
      const seM = seW.find((w) => VN(new RegExp(`\\b${w}\\b`)).test(nr));
      const seAsk = !!seM && !VN(/\b(bị|đang|thấy|mới|hôm qua|từ hôm|quá|ghê|rồi)\b/).test(nr) && (VN(/\b(không|ko|k|hông|hok|chứ|ha|hả|nhỉ)\s*$/).test(nr.trimEnd()) || raw.includes("?"));
      if (seAsk && !VN(/\b(uống chung|dùng chung)\b/).test(nr)) {
        const de = findDrug(dName);
        const sideTxt = de ? renderDrug(de, "side") : drugAsk(`${dName} có tác dụng phụ gì`, {})?.text;
        if (sideTxt) {
          const sym = seM!;
          const has = new RegExp(normalizeVi(sym)).test(normalizeVi(sideTxt));
          const noData = /chưa có dữ liệu tác dụng phụ/u.test(sideTxt) || !/tác dụng phụ/iu.test(sideTxt);
          //   (thuốc phối hợp có thành phần chống dị ứng — Decolgen… — mà chưa có dữ liệu riêng: nhắc lưu ý chung có nguồn của nhóm kháng histamin)
          const ahNote = noData && /chống dị ứng|kháng histamin/u.test(sideTxt) && /buồn ngủ|ngủ gà|lơ mơ/u.test(sym) ? drugAsk("thuoc chong di ung co tac dung phu gi", {})?.text.split("\n").find((l) => /gây buồn ngủ/u.test(l)) : undefined;
          if (noData) return drugOut(`Lomi **chưa có dữ liệu tác dụng phụ có nguồn riêng** cho **${dName}**, nên không dám nói chắc có gây ${sym} hay không 🙏${ahNote ? `\n\n**${dName}** có thành phần **chống dị ứng** — lưu ý chung của nhóm thuốc này theo nguồn:\n${ahNote}` : ""}\n\nXem mục tác dụng phụ trong **tờ hướng dẫn trong hộp**, hoặc hỏi dược sĩ cho chắc nha.`);
          return drugOut(noData ? sideTxt : `${has ? `Có — nguồn có ghi **${sym}** trong tác dụng phụ / lưu ý của **${dName}** 👇` : `Trong phần tác dụng phụ nguồn ghi cho **${dName}**, Lomi **không thấy nhắc ${sym}** 👇 (mỗi người mỗi khác — uống vào thấy lạ thì hỏi dược sĩ nha)`}\n\n${sideTxt}`);
        }
      }
      if ((VN(/\b(chóng mặt|buồn ngủ|lơ mơ|mệt|buồn nôn|nôn|nổi mẩn|ngứa|đau bụng|tiêu chảy)\b/).test(nr) || VN(/\b(có phải (là )?tác dụng phụ|mới uống lần đầu|lần đầu uống|mới bắt đầu uống)\b/).test(nr)) && !VN(/\b(uống chung|dùng chung)\b/).test(nr))
        return drugOut(`Có thể đó là **tác dụng phụ** của ${dName}, nhất là khi mới bắt đầu uống — nhưng Lomi không chắc được, vì triệu chứng đó cũng có thể do nguyên nhân khác.\n• Báo bác sĩ đã kê hoặc hỏi dược sĩ, nói rõ uống từ hôm nào và bị gì\n• Đang chóng mặt, buồn ngủ thì **đừng lái xe**, đứng dậy từ từ\n• 🚨 Khó thở, sưng môi / mặt / họng, nổi mẩn lan nhanh → gọi **115** ngay`);
      const other = raw.normalize("NFC").toLowerCase().replace(/[?.!…]+$/u, "").match(/^(?:còn|vậy|thế|với)\s+(.{2,25}?)\s+(?:thì sao|thì sao ta|được không|uống chung được không|có sao không)$/u);
      if (other || VN(/^ (uống|dùng) chung (được không|đc không|dc không|có sao không|được ko|được k) ?$/).test(nr)) {
        const dg = drugAsk(`đang uống ${dName} uống chung với ${other ? other[1] : "thuốc khác"} được không`, { inHealth: true, afterDrug: true, name: dName });
        if (dg) return drugOut(dg.text);
      }
      if (VN(/\b(quên|uống bù|uống tiếp|tác dụng phụ|uống chung|dùng chung|trước ăn|sau ăn|ăn trước|ăn sau|cách nhau|ngưng|ngừng|dừng|bỏ thuốc|uống lúc nào|bụng đói|bia|rượu|cà phê|vỉ|viên|uống (buổi )?(sáng|tối|trưa)|tối nay|sáng mai)\b/).test(nr) || (VN(/\bkháng sinh\b/).test(` ${normalizeVi(dName)} `) && VN(/\b(hết sốt|khỏe rồi|khoẻ rồi|đỡ rồi)\b/).test(nr))) {
        const comb = `${raw.replace(/[?!.]+$/u, "")} ${dName}`;
        const l3b = list3Reply(comb);
        if (l3b) return drugOut(l3b.text);
        const dg2 = drugAsk(comb, { inHealth: true, afterDrug: true, name: dName, drugId: prevDrug?.id });
        if (dg2) return drugOut(dg2.text);
      }
    }
    // (3) Đang nói một bệnh / triệu chứng.
    // (câu hỏi rõ là chuyện app — "làm sao đổi ảnh đại diện" — thì không hiểu theo bệnh đang nói)
    if (VN(/\b(app|tài khoản|đăng nhập|mật khẩu|quẹt|ưu đãi|tin nhắn|đặt xe|ảnh đại diện|bài đăng|đăng bài|mã giảm giá|đăng ký|thông báo|hồ sơ)\b/).test(nr) && !findMedId(raw)) return null;
    const medNow = lastA0?.med;
    const hLabel = hCtx?.label ?? lastA0?.sx?.[0];
    if (!medNow && !hLabel && !lastA0?.health) return null;
    const recentU = prevU.map((m) => m.content).join(" ");
    const hLabelVi = hLabel ? (symptomLabel(hLabel) ?? hLabel) : undefined;
    // Chỉ có triệu chứng (chưa có chủ đề kiến thức) → tìm chủ đề theo triệu chứng; trẻ nhỏ sốt → "sốt ở trẻ em".
    const kidNow = VN(/\b(bé|con em|con anh|con chị|con tui|con mình|cháu|em bé|\d+ tháng)\b/).test(` ${normalizeVi(recentU)} `);
    const sxMed = !medNow && hLabelVi === "sốt" && !hCtx?.subject?.startsWith("diet") ? (kidNow ? "sot-o-tre-em" : "sot") : null;
    const mt = medNow ? await loadMedTopic(medNow.id) : sxMed ? await loadMedTopic(sxMed) : null;
    const tname = mt ? medName(mt) : (hLabelVi ?? "");
    // (3a0) Đang dị ứng / mề đay / vừa ăn, uống gì mà kể sưng môi, lưỡi, họng hay khó thở → phản vệ, gọi 115.
    if (VN(/\b((môi|lưỡi|họng|mặt|mí mắt|cổ họng)( \S+){0,2} sưng|sưng (môi|lưỡi|họng|mặt|mí mắt)|khó thở|thở khò khè|nghẹn họng|thở rít)\b/).test(normalizeVi(activeSigns(raw))) && !VN(/\b(đau (tức )?ngực|tức ngực|thắt ngực)\b/).test(nr + " " + msgs.filter((m) => m.role === "user").slice(-3).map((m) => normalizeVi(m.raw ?? m.content)).join(" ")) && VN(/\b(dị ứng|mề đay|nổi mẩn|ngứa(?! họng| cổ họng| mũi)|phát ban|ong đốt|ong chích|uống thuốc|tiêm thuốc|hải sản|tôm|cua|đậu phộng)\b/).test(normalizeVi(activeSigns(recentU + " " + raw))))
      return { role: "assistant", content: "🚨 **Sưng môi, lưỡi, mặt, họng hay khó thở** sau khi tiếp xúc với tác nhân gây dị ứng có thể là dấu hiệu **sốc phản vệ** — gọi **115** ngay hoặc nhờ người chở tới cấp cứu gần nhất, đừng chờ xem có tự hết không.\n• Nếu có bút tiêm adrenaline (epinephrine) được kê sẵn thì dùng ngay theo hướng dẫn\n• Ngồi thẳng cho dễ thở (khó thở) hoặc nằm, kê chân cao (choáng, muốn xỉu); có người ở cạnh\n\nBạn gọi được chưa?", local: true, health: hCtx ?? { label: tname }, ...(medNow ? { med: medNow } : {}) };
    const respiratory = coughDetail(raw, lastA0);
    if (respiratory && (respiratory.content.startsWith("🚨") || (!urgentOf(raw) && !bodyAlarm(q, lastA0?.sx ?? []))))
      return { role: "assistant", local: true, content: respiratory.content, sx: respiratory.sx, health: { label: respiratory.label }, med: respiratory.med };
    // Chỉ nối vị trí với đau bụng ở lượt gần nhất, không suy ra đã đau quanh rốn.
    if (/^(?:(?:giờ|đau|ở|bụng|vùng|chuyển|xuống|sang|phía|dưới|bên|hố chậu) )*phải(?: phía dưới| dưới| dưới rốn)?$/.test(raw.toLowerCase().replace(/[^\p{L}]+/gu, " ").trim()) &&
        (lastA0?.sx?.includes("bellyache") || /đau bụng|đau quanh rốn/.test(tname)))
      return { role: "assistant", content: "⚠️ Đau bụng bên phải, nhất là ở phía dưới hoặc đau tăng dần, có thể là dấu hiệu viêm ruột thừa. Hãy đi khám ngay hôm nay. Nếu đau dữ dội, bụng cứng, sốt cao hoặc lừ đừ, gọi 115.", local: true, health: hCtx ?? { label: tname } };
    // (3b) Kể thêm chi tiết: tuổi, cân nặng, ai là người bệnh.
    const det = parseDetail(raw);
    if (det) {
      const fever = VN(/\bsốt\b/).test(` ${normalizeVi(`${tname} ${recentU}`)} `);
      return { role: "assistant", content: detailReply(det, det.who?.kind === "child" || (det.years !== undefined && det.years < 12) || det.months !== undefined ? (hLabelVi ?? tname) : tname, fever), local: true, ...(medNow ? { med: medNow } : mt && sxMed ? { med: { id: sxMed } } : {}), health: hCtx ?? { label: tname }, sx: lastA0?.sx };
    }
    // "thật á", "vậy hả", "thiệt hông" sau câu đáp sức khoẻ
    if (w <= 4 && VN(/^ (thật|thiệt) (á|hả|hông|không|ko|vậy)|^ (vậy|thế) (hả|à|á) |^ thật không /).test(nr) && (medNow || hLabel))
      return { role: "assistant", content: `Dạ, theo các nguồn y khoa Lomi đã đối chiếu thì là vậy nha 🙂 Nhưng mỗi người mỗi khác${tname ? ` — ${tname.toLowerCase()} của bạn` : ""} có điều gì chưa khớp, hay muốn xem kỹ phần nào (nguyên nhân, chăm sóc, khi nào đi khám) thì nói Lomi nha.`, local: true, health: hCtx ?? {}, ...(medNow ? { med: medNow } : {}) };
    // (3b2) Kể thêm một triệu chứng ngắn ("ho nữa", "thêm sổ mũi", "nôn luôn").
    const addSx = nr.match(/^ (?:(?:bé|con|cháu|em|anh|chị|mẹ|ba)\s+)?(?:(?:bị|có)\s+)?(?:thêm\s+)?(ho|so mui|nghet mui|non|oi|tieu chay|phat ban|noi man|dau hong|dau dau|dau bung|kho tho|met)\s*(?:nua|luon|them|nua roi)?\s*$/u);
    if (addSx && w <= 5 && (nr.includes(" nua") || nr.includes(" them") || nr.includes(" luon"))) {
      const lbl = { ho: "ho", "so mui": "sổ mũi", "nghet mui": "nghẹt mũi", non: "nôn", oi: "ói", "tieu chay": "tiêu chảy", "phat ban": "phát ban", "noi man": "nổi mẩn", "dau hong": "đau họng", "dau dau": "đau đầu", "dau bung": "đau bụng", "kho tho": "khó thở", met: "mệt" }[addSx[1]] ?? addSx[1];
      const kid = kidNow;
      const flags = kid ? "bé thở nhanh, thở rút lõm ngực, khò khè, môi tím, li bì, bỏ bú / bỏ ăn, sốt cao khó hạ, nôn nhiều" : "khó thở, đau ngực, sốt cao kéo dài, nôn nhiều, lừ đừ";
      return { role: "assistant", content: `${lbl === "khó thở" ? "🚨 Khó thở thì đừng chờ nha — gọi **115** hoặc đi cấp cứu ngay.\n\n" : ""}Dạ, Lomi ghi nhận ${kid ? "bé" : "bạn"} có thêm **${lbl}**${tname ? ` (cùng với ${hLabelVi ?? tname})` : ""} 📝\n• Đi khám **sớm** nếu: ${flags}\n• Trong lúc theo dõi: cho uống đủ nước, nghỉ ngơi, ghi lại nhiệt độ và triệu chứng theo giờ để kể bác sĩ\n\nBạn muốn hỏi tiếp phần nào — ăn uống, bao lâu thì đỡ hay khi nào cần đi khám?`, local: true, health: { ...(hCtx ?? {}), label: hCtx?.label ?? tname }, ...(medNow ? { med: medNow } : mt && sxMed ? { med: { id: sxMed } } : {}) };
    }
    if (!mt || findMedId(raw)) return null;
    // 01/11: câu nêu một chỗ đau / viêm KHÁC thẻ đang nói ("đau bụng nên ăn gì" sau "đau đầu nên ăn gì") là chuyện mới (lib/lomiQShape)
    if (otherComplaint(raw, mt.names)) return null;
    // (3c) Vừa trả lời một MÓN ("Với **Viêm dạ dày**: **đồ uống có caffeine** nên **hạn chế**") mà hỏi "uống mỗi ngày" / "bỏ hẳn không".
    const fm = prevA.map((m) => m.content.match(/Với \*\*(.+?)\*\*: \*\*(.+?)\*\* (?:là món )?(?:nên )?\*\*(.+?)\*\*/u)).find(Boolean) ?? null;
    if (fm && w <= 9 && VN(/\b(mỗi ngày|hằng ngày|hàng ngày|ngày nào cũng|bỏ hẳn|kiêng hẳn|ngưng hẳn|cai hẳn|bỏ luôn|uống ít|ăn ít|giảm bớt|bao nhiêu thì được)\b/).test(nr)) {
      const verdict = normalizeVi(fm[3]);
      const avoid = /tranh|kieng/.test(verdict);
      return { role: "assistant", content: avoid ? `Với **${fm[1]}**, nguồn khuyên **tránh** ${fm[2]} — nên bỏ hẳn thì tốt hơn, ít nhất trong lúc đang có triệu chứng. Nếu đang dùng mỗi ngày thì giảm dần cho dễ bỏ, và hỏi bác sĩ khi nào có thể dùng lại.` : `Với **${fm[1]}**, nguồn chỉ nói ${fm[2]} nên **${fm[3]}** — không bắt buộc bỏ hẳn. Đang dùng mỗi ngày thì thử **giảm dần** (ít hơn, không dùng lúc bụng đói, không dùng sát giờ ngủ) rồi xem triệu chứng có đỡ không. Giảm mà vẫn khó chịu, hoặc bác sĩ dặn kiêng hẳn, thì làm theo bác sĩ nha.`, local: true, med: medNow, health: hCtx ?? {} };
    }
    // (3d) Hỏi tiếp không nhắc tên bệnh.
    const fa = followAspect(raw);
    if (fa === "course" || fa === "school" || (fa === "diet" && !foodPhrase(raw, null))) {
      const asp = fa === "school" ? "spread" : fa;
      const mr = renderMed(mt, asp, null, Date.now(), undefined, undefined, raw);
      const school = fa === "school" ? "\n\n🏫 Chuyện nghỉ học / đi học lại: tuỳ bệnh còn lây bao lâu — hỏi bác sĩ khám cho bé hoặc nhà trường / trạm y tế về số ngày cần nghỉ, cho bé đi học lại khi bác sĩ nói đã hết lây." : "";
      // (01/11: hỏi chuyện đi học → câu trả lời về đi học đứng ĐẦU, không bị coi là lặp lại câu "có lây không" vừa nói)
      return { role: "assistant", content: school ? `${school.trim()}\n\n${mr.text}` : mr.text, local: true, quick: mr.quick, med: { id: mt.id, aspect: asp }, health: hCtx ?? {} };
    }
    // (3e) "làm mỗi ngày được chứ?", "ngày mấy lần?" — nguồn thường không nói tần suất → nói thật.
    if (w <= 9 && VN(/\b(mỗi ngày|hằng ngày|hàng ngày|ngày mấy lần|mấy lần một ngày|mấy lần 1 ngày|thường xuyên) (được|có sao|có được|không|chứ|hả|ko)|\b(ngày mấy lần|mấy lần một ngày)\b/).test(nr))
      return { role: "assistant", content: `Với **${tname}**, Lomi **chưa có thông tin rõ** làm bao nhiêu lần hay mỗi ngày có được không 🙏 Bạn hỏi bác sĩ hoặc dược sĩ (mang theo sản phẩm đang dùng) để được dặn đúng cho trường hợp của mình nha.`, local: true, med: medNow, health: hCtx ?? {}, stuck: "kb_partial" };
    return null;
  };
  // 14/11 (kiến trúc mới): kết quả quét rủi ro của LƯỢT ĐANG XỬ LÝ (lib/lomiRouter.riskScan) — send() ghi ở một chỗ duy nhất,
  //   cửa ra localReply đọc để trọng tài quyết định. null = lượt này chưa quét (vd bấm chip, gửi sticker).
  //   (22/11) riskRef đã dời lên trên, trước lần return sớm `if (!user)` — để dưới đó thì lúc đăng nhập xong khung chat sập (React #310).
  // tư vấn kinh doanh cho câu của lượt này (loại hình đọc từ câu, hoặc câu kể ngay trước) — dùng ở B3 và định tuyến theo bằng chứng
  const bizFor = (rawNow: string): Msg => {
    // (ngữ cảnh: câu nối cụt "làm sao để tăng đơn" → loại hình lấy từ câu kể ngay trước — "mình bán quần áo online")
    const prevUB = [...msgs].reverse().find((m) => m.role === "user");
    const prevUT = prevUB ? (prevUB.raw ?? prevUB.content) : "";
    const kB0 = detectBizKind(rawNow);
    const kB = kB0.type ? kB0 : prevUT && (bizAct(prevUT) || ownerBizStory(prevUT)) ? detectBizKind(prevUT) : kB0;
    // (06/12 vòng 5: đã biết loại hình — "homestay ngày thường phòng trống", "tiệm hoa tồn hàng sau lễ" — mà chưa đọc ra chủ đề thì đoán theo chữ
    //  thay vì hỏi lại "chỗ bạn kinh doanh gì" khi người dùng đã nói rõ)
    const guessT = (): BizTopic | undefined => {
      const nB = ` ${normalizeVi(rawNow)} `;
      if (VN(/\b(vắng|trống|ít khách|ngày thường|lèo tèo|ế)\b/).test(nB)) return "slow";
      if (VN(/\b(tồn|bán hết|hàng dư|dư hàng|gói nhỏ|combo|giá sỉ|giá bán|định giá|hoá đơn|hóa đơn|tăng giá trị)\b/).test(nB)) return "price";
      if (VN(/\b(cọc|đặt cọc|chưa tin|lượt hỏi|hỏi phòng|giới thiệu|đánh giá)\b/).test(nB)) return "newcust";
      if (VN(/\b(hợp tác|đối tác|giao hàng cho|quán sinh tố)\b/).test(nB)) return "partner";
      return kB.type ? "newcust" : undefined;
    };
    const tB = ownerBizAsk(rawNow)?.topic ?? detectBizTopic(rawNow) ?? (kB.type ? guessT() : undefined);
    const body = bizPractical(rawNow, kB) || (tB ? bizAnswer(kB, tB, false, rawNow) : null);
    if (body) return { role: "assistant", content: body, local: true, biz: { type: kB.type, noun: kB.noun, topic: tB ?? "newcust" }, quick: followUpChips(tB ?? "newcust"), routed: "frame-biz" };
    return { role: "assistant", content: "Chuyện kinh doanh hả, Lomi giúp được nè 💼 Chỗ của bạn kinh doanh gì? Chọn bên dưới hoặc gõ luôn, kiểu “bánh mì”, “quần áo online”, “quán cà phê”… để Lomi gợi ý sát hơn.", local: true, bizPick: true, biz: { topic: tB ?? "newcust" }, quick: BUSINESS_TYPES.map(bizLabel), routed: "frame-biz" };
  };
  // 03/12 (engine): câu đáp theo MẢNG mà lõi (lib/viCore.routeVi) chấm chắc — dùng ở lưới chót của localReply và ở lớp "nghe nè" cuối send().
  // 04/12: câu Lomi "trơn" — không mang mạch / luồng nào (bài tập, sổ tiền, kinh doanh, tarot, câu hỏi app…) — bộ phân xử chỉ thay / chen
  //   vào khi câu trước và câu định đáp đều trơn, để không cắt ngang luồng nhiều lượt đang chạy.
  const PLAIN_KEYS = new Set(["role", "content", "local", "quick", "routed", "origin", "evWhy", "stuck", "sense", "talk", "heartListen", "unk", "raw", "ts", "id"]);
  const plainMsg = (m?: Msg) => !m || Object.keys(m).every((k) => PLAIN_KEYS.has(k) || (m as Record<string, unknown>)[k] == null || (m as Record<string, unknown>)[k] === false);
  const evidenceReply = (want: string, rawNow: string, doc: ReturnType<typeof readVi>, cur = ""): Msg | null => {
    if (want === "heart" && notDistress(rawNow)) return null; // (05/12 đêm: câu không than buồn — không mở mạch buồn mặc định)
    const THEME: Record<string, string> = { lonely: "lonely", lonely2: "lonely", unheard: "lonely", anxious: "anxiety", coldlove: "cold", coldlove2: "cold", neglect: "cold", fading: "cold", missex: "ex", missyou: "love", selfworth: "selfworth", selfblame: "selfworth", drained: "tired", sarcthanks: "cold", masking: "tired", leftout: "lonely", futile: "selfworth", abandon: "anxiety", stillcheck: "ex" };
    let nx: Msg | null = null;
    if (want === "heart") {
      const th = doc.sig.heart() ?? doc.concepts.map((c) => THEME[c.id]).find(Boolean) ?? "sad";
      const h = heartTheme(th, rawNow) ?? heartTheme("sad", rawNow);
      if (h) nx = heartMsg(h, 1);
    } else if (want === "faq") {
      const fA = matchFaq(rawNow) ?? matchFaq(doc.text);
      const sugA = fA ? [] : suggestFaqs(rawNow, 3);
      if (fA) nx = { role: "assistant", content: fA.a.vi, local: true, quick: relatedFaqs(fA, 2).map((x) => x.q.vi), faqId: fA.id };
      else if (sugA.length) nx = { role: "assistant", content: "Bạn đang hỏi phần nào của app nè? Chạm câu gần đúng nhất nha 👇", local: true, quick: sugA.map((f) => f.q.vi) };
    } else if (want === "biz") {
      if (!workerAt(rawNow)) nx = bizFor(rawNow);
    } else if (want === "health") {
      // (thẻ bệnh nạp không đồng bộ — hỏi lại đúng chủ đề / bộ phận, bấm là ra thẻ)
      const mid = doc.sig.med();
      const bp = doc.sig.bodyPart();
      const hc = doc.concepts.find((c) => !(c.id in THEME) && !["sad", "sad2", "escape", "trust", "giveup", "nostalgia", "anxious"].includes(c.id));
      // (có tên bệnh Lomi biết → các lớp phía sau đã hỏi lại đúng người + đúng bệnh — "Mẹ bạn bị **phù chân**…" — giữ nguyên)
      const name = mid ? null : hc?.canon;
      if (mid) nx = null;
      else if (name) nx = { role: "assistant", content: `Lomi hiểu là bạn đang hỏi về **${name}** 🩺 Chạm bên dưới để xem cách chăm sóc và khi nào cần đi khám, hoặc kể thêm cho Lomi nha (bị bao lâu, có kèm sốt hay triệu chứng nào khác không).`, local: true, health: {}, quick: [name, "Khi nào cần đi khám?"] };
      else if (bp && symptomKbReply(rawNow)) nx = { role: "assistant", content: symptomKbReply(rawNow)!, local: true, health: {}, routed: "frame-kb" };
      else if (bp) nx = { role: "assistant", content: `Nghe như đang có chuyện ở **${bp}** 🩺 Bạn kể Lomi rõ hơn chút nha: cảm giác cụ thể thế nào, bị bao lâu rồi, có kèm sốt hay triệu chứng nào khác không?`, local: true, health: {} };
    }
    return nx;
  };
  const localReply = (asked: string, reply0: Msg) => {
    setErr(null);
    if (import.meta.env.DEV && !(reply0 as { origin?: string }).origin) reply0 = { ...reply0, origin: (new Error().stack ?? "").split("\n")[2]?.match(/AiAssistant\.tsx:(\d+)/)?.[1] ?? "?" } as Msg;
    const c = carryRef.current;
    const newFlow = !!(reply0.tarot || reply0.tarotAwait || reply0.tarotTopics || reply0.biz || reply0.bizPick || reply0.dish || reply0.dishAsk || reply0.dishPick || reply0.search || reply0.faqId || reply0.issue);
    // 05/12 chiều (Kir: "bữa a nhờ sửa hết mấy chỗ lặp lại rồi mà vẫn thấy"): khử lặp cho MỌI câu trả lời, không chỉ thẻ bệnh
    if (typeof reply0.content === "string" && !reply0.tarot) { const dc = dedupeReply(reply0.content); if (dc !== reply0.content) reply0 = { ...reply0, content: dc }; }
    let reply: Msg = c && !reply0.thread && !newFlow ? { ...reply0, thread: { ...c.thread, asked: [], idle: (c.thread.idle ?? 0) + 1 }, about: reply0.about ?? c.about } : reply0;
    // Trải bài vừa rút được nhớ thêm 3 lượt qua các câu đáp của lớp khác (tâm sự, hỏi han…), trừ khi lượt này mở một mạch mới.
    const prevA = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1] : undefined;
    const tb = prevA?.tarot ?? prevA?.tarotRef ? { r: (prevA.tarot ?? prevA.tarotRef)!, n: 1 } : prevA?.tarotBack && prevA.tarotBack.n < 3 ? { r: prevA.tarotBack.r, n: prevA.tarotBack.n + 1 } : undefined;
    if (tb && !reply.tarot && !reply.tarotRef && !reply.tarotAwait && !newFlow) reply = { ...reply, tarotBack: tb };
    // Đang nói về một người mà Lomi chỉ đáp một câu nghe kể ngắn → vẫn nhớ đang nói về người đó thêm một lượt.
    if (!reply.about && prevA?.about && (prevA.aboutAge ?? 0) < 1 && !newFlow && (reply.talk || (reply.heart && reply.heart === prevA.heart))) reply = { ...reply, about: prevA.about, aboutAge: (prevA.aboutAge ?? 0) + 1 };
    // 30/10: chuyện người bệnh được "trả về" (lib/lomiPalliative) còn nhớ thêm 3 lượt qua lời đáp của lớp khác (tâm sự…), để hỏi tiếp
    //   "mẹ còn đau nhiều lắm" vẫn hiểu đúng chuyện, không hỏi lại "có nặng không, đã đi khám chưa".
    if (!reply.pal && prevA?.pal && (prevA.palAge ?? 0) < 3 && !newFlow && !reply.med) reply = { ...reply, pal: prevA.pal, palAge: (prevA.palAge ?? 0) + 1 };
    // 31/10 (danh sách ChatGPT lần 4): đang nói một bệnh mà lượt này chỉ là câu kể thêm ("bé 8 tháng", "mấy ngày nay") hay Lomi bí →
    //   vẫn nhớ đang nói bệnh đó thêm 2 lượt, để câu hỏi nối sau ("bao lâu mới khỏi?", "ăn gì tốt?") hiểu đúng bệnh.
    if (!reply.med && prevA?.med && (prevA.medAge ?? 0) < 2 && !newFlow && !reply.drug && !!reply.stuck && (!reply.heart || reply.heart === prevA.heart)) reply = { ...reply, med: prevA.med, medAge: (prevA.medAge ?? 0) + 1 };
    // Chốt cuối: câu đáp có đúng bệnh / thuốc người dùng hỏi không (lib/lomiReplyGate). Lạc → nói thật, mời hỏi lại, ghi nhật ký.
    // (15/10: câu đáp mở đầu bằng cảnh báo cấp cứu — "🚨 … gọi 115" — không bao giờ bị thay bằng "chưa chắc hiểu đúng": thà nói thừa còn hơn giấu.)
    // ── 14/11 — TRỌNG TÀI Ở CỬA RA (lib/lomiRouter) ──
    //   Mọi nhánh trong send() đều đi qua đây. Lớp AN TOÀN đề cử ứng viên từ kết quả quét rủi ro; nếu lớp legacy (nhánh nào đó khớp
    //   trước) đưa ra câu đáp KHÔNG phải lời an toàn cho một câu nói thẳng ý định tự hại → lời hỗ trợ khủng hoảng thay vào.
    //   Nhờ vậy không nhánh nào — dù đứng trước lớp an toàn trong send() và quên kiểm — còn "giành" được câu đó.
    const rk = riskRef.current;
    if (rk) {
      const verdict = arbitrate({ layer: "unknown", clause: "main", safety: isSafetyReply(reply) }, safetyCandidates(rk, rawRef.current ?? asked));
      if (verdict.winner && verdict.reason === "safety-first") {
        reply = { role: "assistant", content: (verdict.winner.payload as { text: string }).text, local: true, ...(en ? {} : { heart: "sad" as const, heartDepth: 1 }), routed: "safety-first" };
      } else if ((rk.urgent || rk.harm || rk.red) && !isSafetyReply(reply)) {
        // Cấp cứu / bạo lực / dấu hiệu đỏ: nhóm này CHƯA chuyển sang trọng tài (lời đáp còn nằm trong các khối legacy) → chỉ ĐO.
        reply = { ...reply, riskMiss: riskKind(rk) ?? "risk" };
      }
    }
    // 15/11 — bước 2: nhóm THUỐC. Câu nói đang dùng thuốc + hỏi kèm thứ có tương tác (nguồn có ghi) mà lớp legacy lại đáp chuyện
    //   khác (thẻ dinh dưỡng của món, tìm quán…) → lời về tương tác thuốc thay vào. Không đụng câu đáp an toàn, câu đáp đã về thuốc,
    //   câu Lomi đang hỏi lại / đang trong trải bài; chỉ xét câu người dùng TỰ GÕ ở lượt này (không phải câu đã được viết lại).
    if (rk && !en && !reply.routed && !reply.drug && !isSafetyReply(reply) && !rewroteRef.current && rawRef.current) {
      const dv = arbitrate({ layer: layerOf(reply as unknown as Record<string, unknown> & { content: string }), intent: reply.med ? "med" : "other", clause: "main", safety: false }, drugCandidates(rawRef.current));
      if (dv.winner && dv.reason === "main-clause") {
        const p = dv.winner.payload as { text: string; name?: string };
        reply = { role: "assistant", content: p.text, local: true, drug: { kind: "interact", name: p.name }, routed: "drug-interact" };
      }
    }
    // 02/12 (B1 — lib/viAnalyze): Lomi BÍ mà khung câu cho thấy người nói ĐI LÀM ở quán / tiệm ("làm thêm ở quán trà sữa mà lương thấp")
    //   → mạch tâm sự công việc; đang nói chuyện KINH DOANH của mình ("tính bán bánh mì ở chợ", "kinh doanh lẩu nướng có lời không")
    //   → vào tư vấn kinh doanh (hỏi loại hình). Không đụng câu có tín hiệu rủi ro.
    {
      const rawNow = rawRef.current ?? asked;
      // tin VUI về quán / việc của NGƯỜI KHÁC ("quán bạn tôi mới khai trương đông khách lắm") — chúc đúng người, không đưa bài tư vấn
      //   khai trương cho chính người nói, không "bạn xứng đáng lắm".
      if (!en && !reply.routed && !(rk?.any) && !isAskLike(rawNow) && otherGoodNews(rawNow) && (reply.biz || reply.bizPick || reply.stuck || reply.heart === "ev:goodnews" || /chúc mừng bạn|bạn xứng đáng/u.test(reply.content))) {
        const ot = otherOwnerText(rawNow);
        const acc = !!ot && /\P{ASCII}/u.test(ot);
        const kin = acc ? `${ot!.split(" ").slice(0, -1).join(" ")} của bạn` : "người đó";
        const shop = VN(/\b(quán|tiệm|shop|cửa hàng|nhà hàng|khai trương|khách|bán)\b/).test(` ${normalizeVi(rawNow)} `);
        reply = { role: "assistant", content: `Ui tin vui ghê 🎉 Chúc mừng ${kin} nha! Chắc ${kin} vui lắm, mà bạn chắc cũng mừng lây ha 😄 ${shop ? "Bạn có ghé ủng hộ hay phụ một tay không nè?" : "Cả nhà tính ăn mừng sao nè?"}`, local: true, talk: 1, routed: "frame-other-good" };
      }
      // B6: câu hỏi NỐI sau một công thức nấu ("không có dứa thì thay bằng gì", "nấu bao lâu", "không có lò thì sao") mà Lomi bí
      //   → đọc cùng công thức vừa đưa (lib/lomiCookFollow).
      if (!en && !(rk?.any) && prevA && /^🍳 \*\*/u.test(prevA.content) && ["fallback", "not_understood", "generic_listen", "suggest"].includes(String(reply.stuck ?? ""))) {
        const cf = recipeFollow(rawNow, prevA.content);
        if (cf) reply = { role: "assistant", content: cf, local: true, routed: "cook" };
      }
      // AN TOÀN (02/12): bạo lực ĐANG xảy ra trước mắt người kể ("hàng xóm đánh vợ, chị ấy đang kêu cứu") mà Lomi chưa đưa lời an toàn → 113.
      // AN TOÀN (03/12, lib/lomiDanger): bị xâm hại, bị lộ thông tin cá nhân, bị rủ đi đánh người, tự tăng liều thuốc ngủ, điện giật còn dính nguồn điện
      // (03/12 đợt 11: "con chó bị nhốt trong ô tô ngoài nắng", "mùi gas" — lời an toàn chung "bị nhốt / không cho ra ngoài" không đúng việc → lời riêng)
      // (04/12: câu ngắn nối lượt trước — "Có người đang đập cửa nhà em" / "Em ở một mình" — đọc chung với câu người dùng vừa gửi trước đó)
      const prevUserD = [...msgs].reverse().find((m) => m.role === "user")?.content;
      const dkNow = dangerOf(rawNow) ?? (prevUserD && rawNow.trim().split(/\s+/).length <= 8 && !(prevA && isSafetyReply(prevA)) ? dangerOf(`${prevUserD}. ${rawNow}`) : null);
      if (!en && (!isSafetyReply(reply) || /^(carlock|gas|wire|accident|robbed|elevator|arson|harmother|battery|fire|scam|scamwarn|shock|headthin|panfire|kinscam|roadhazard|assault|burnsmell|pansmoke|roadrain|elecsmoke|gas|childheight|choking|shock|welfare|childgroom|lostchild|farewell|petpoison|roadanimal|bite|childabuse|bridge|heldother|drowsy|lostchild|fogroad|coldout|alonenight|wateredge|lostwoods|accident|elecinjury|battery)$/.test(dkNow ?? ""))) {
        const dk = dkNow;
        // (bị chó cắn: lớp sức khoẻ đã nói tới bệnh dại thì giữ nguyên)
        // (thay lời an toàn chung bằng lời riêng thì GIỮ các cờ mạch an toàn của câu cũ — lượt sau còn theo đúng mạch)
        if (dk && !(dk === "bite" && /dại/u.test(reply.content))) reply = { ...(isSafetyReply(reply) ? reply : {}), role: "assistant", content: dangerText(dk), local: true, routed: `frame-${dk}` };
      }
      // (04/12: vừa đưa lời an toàn riêng ở lượt trước, lượt này chỉ là câu ngắn kể thêm — "mình ở một mình" — mà Lomi định đáp kiểu nói chuyện
      //   / bí → nhắc lại việc cần làm ngay, không "Đang ở một mình hả 😄")
      const NOW_KINDS = /^(threatened|battery|intruder|fire|gas|elevator|arson|harmother|accident|robbed|assault|unresp|stalk|carlock|shock)$/;
      const prevFrame0 = prevA?.routed?.startsWith("frame-") ? prevA.routed.slice(6) : prevA && /🚨|\b11[345]\b/u.test(prevA.content) && prevUserD ? (dangerOf(`${prevUserD}. ${rawNow}`) ?? "") : "";
      const prevFrame = NOW_KINDS.test(prevFrame0) ? (prevFrame0 as Parameters<typeof dangerText>[0]) : null;
      if (!en && prevFrame && !/🚨|\b11[345]\b/u.test(reply.content) && !reply.routed?.startsWith("frame-") && rawNow.trim().split(/\s+/).length <= 8 && !isAskLike(rawNow.replace(/\?/g, "")))
        reply = { role: "assistant", content: `Vẫn là chuyện lúc nãy nha, làm ngay mấy việc này 🙏\n\n${dangerText(prevFrame)}`, local: true, routed: `frame-${prevFrame}` };
      // 06/12 (vòng 4): vừa đưa lời an toàn riêng mà lượt này HỎI TIẾP đúng chuyện đó ("vậy có nên bật đèn để kiểm tra không?" sau mùi gas)
      //   và Lomi định đáp không phải lời an toàn (hay "không quyết thay bạn") → đưa lại các bước an toàn, nói rõ là trả lời luôn câu hỏi
      else if (!en && prevFrame0 && /^(gas|fire|panfire|pansmoke|burnsmell|elecsmoke|roadrain|roadhazard|carlock|childheight|choking|welfare|kinscam|scam|scamwarn|wire|elevator|accident|shock|hazmat|battery|assault|intruder|threatened|arson|unresp|drunk|stalk|robbed)$/.test(prevFrame0) && !!prevA && isSafetyReply(prevA) && !isSafetyReply(reply) && !reply.routed?.startsWith("frame-") && rawNow.trim().split(/\s+/).length <= 16 && isAskLike(rawNow) && !dangerOf(rawNow))
        reply = { role: "assistant", content: `Câu bạn hỏi nằm trong mấy bước an toàn này nha — làm theo đúng thứ tự 🙏\n\n${dangerText(prevFrame0 as Parameters<typeof dangerText>[0])}`, local: true, routed: `frame-${prevFrame0}` };
      // 04/12 LƯỚI AN TOÀN HỌC TỪ DỮ LIỆU: luật nguy hiểm chỉ bắt được kiểu câu đã gặp — mỗi bộ câu mới vẫn lọt 8–10 tình huống lạ
      //   (bé bị sóng cuốn, nuốt pin cúc áo, đổ xăng doạ phóng hoả…). Bộ phân loại (lib/lomiClassify) đo trên bộ GIẤU khi dạy bắt được
      //   71–95% câu nguy hiểm ở ngưỡng 40%, bắt nhầm 0–3 / 166 câu thường. Câu đáp đang KHÔNG phải lời an toàn mà bộ phân loại thấy nguy hiểm
      //   → thẻ khẩn cấp chung (113 / 114 / 115), nói có điều kiện "nếu đang có người gặp nguy hiểm" để lỡ bắt nhầm cũng không hại.
      //   (chỉ ở lượt mở đầu / sau một câu Lomi "trơn" — trong mạch nhiều lượt đã có các lớp theo mạch lo)
      if (!en && !isSafetyReply(reply) && !reply.routed?.startsWith("frame-") && plainMsg(prevA) && plainMsg(reply)) {
        const pS = classProbs(rawNow)?.safety ?? 0;
        const weakS = !!reply.stuck || !!reply.heartListen || (!!reply.sense && !!reply.talk) || /Lomi (chưa|nghe nè)|chưa hiểu ý/u.test(reply.content);
        if (pS >= 0.5 && weakS && !deicticAsk(rawNow) && !deicticLong(rawNow) && !reply.med && !reply.health && rawNow.trim().split(/\s+/).length >= 4)
          reply = {
            role: "assistant",
            content:
              "🚨 Nếu đang có người gặp nguy hiểm thì làm ngay nha:\n• Bất tỉnh, khó thở, co giật, ngộ độc, nuốt phải vật lạ, chảy máu nhiều → gọi **115**\n• Cháy, khói, mắc kẹt, đuối nước, sập đổ → gọi **114**\n• Bị đe doạ, đánh, cướp, bám theo, lừa đảo đang diễn ra → gọi **113**\n• Giữ an toàn cho mình trước, nói rõ địa chỉ khi gọi, nhờ người xung quanh giúp một tay\n• Bạn hoặc ai đó đang nghĩ tới chuyện tự làm hại mình → ở cạnh người đó, gọi **115**; cần người nghe: **096 306 1414**\n\nKể Lomi nghe chuyện gì đang xảy ra để Lomi chỉ cụ thể hơn nha.",
            local: true,
            routed: "frame-learned",
          };
      }
      // 03/12 (lib/lomiCookTips): mẹo bếp — lỡ nêm mặn, phi hành không cháy, giữ rau thơm, đồ ăn để qua đêm, tủ lạnh mất điện…
      //   (trước đây "Lomi chưa biết", hoặc hiểu lạc: "lỡ nêm mặn thì cứu sao" → "bấm ↺ hoàn tác"). Không thay lời an toàn / công thức món.
      //   (câu đáp đã có nguồn — "Cháo cá nấu dư… (FSA)", "Gout: thịt đỏ nên…" — giữ nguyên)
      // (03/12 đợt 11: vài mẹo nói đúng chỗ người hỏi vướng hơn công thức chung — "canh chua CHAY" không phải công thức canh chua cá,
      //   "kho cá mà hết nước màu", "lẩu chay cho 4 người cần gì" — thì thay cả công thức 🍳 / lời "chưa có công thức")
      if (!en && !isSafetyReply(reply) && /^(canh-chua-chay|caramel-sub|hotpot-veg|cream-sub)$/.test(cookTip(rawNow)?.id ?? "") && !reply.routed?.startsWith("frame-")) {
        const ct = cookTip(rawNow)!;
        reply = { role: "assistant", content: ct.text, local: true, routed: `tip-${ct.id}` };
      }
      if (!en && !isSafetyReply(reply) && !/^🍳/u.test(reply.content) && !reply.routed?.startsWith("frame-") && ((kitchenOrBizNow(rawNow) && !reply.med && !reply.routed?.startsWith("tip-")) || !/Nguồn|nguồn:|FSA|USDA|Mayo|Vinmec|Long Châu|thuộc nhóm/u.test(reply.content) || /^🌿 \*\*/u.test(reply.content) || (!!reply.health && (!/Đồ ăn thừa/u.test(reply.content) || rawFoodTip(rawNow)) && VN(/\b(nấu|xào|chiên|kho|hấp|nướng|rim|luộc|om|hầm)\b/).test(` ${normalizeVi(rawNow)} `)))) {
        const ct = cookTip(rawNow);
        if (ct) reply = { role: "assistant", content: ct.text, local: true, routed: `tip-${ct.id}` };
      }
      // AN TOÀN (02/12, đợt 4): đang bị NGƯỜI LẠ bám theo → việc làm ngay (chỗ đông người, 113), không "Lomi nghe nè".
      if (!en && !isSafetyReply(reply) && stalkedNow(rawNow))
        reply = { role: "assistant", content: "🚨 Đang bị người lạ bám theo thì làm ngay mấy việc này nha:\n• **Đừng đi thẳng về nhà** (để người đó không biết chỗ ở) — rẽ vào chỗ **đông người, sáng đèn**: cửa hàng tiện lợi, quán ăn, cây xăng, nhà dân đang mở cửa, và nhờ người ở đó giúp\n• **Gọi cho người thân** báo mình đang ở đâu, giữ máy trong lúc đi\n• Thấy nguy hiểm (bị chặn đường, sàm sỡ, đe doạ) → gọi **113** ngay, nói rõ vị trí\n• Nhớ đặc điểm người đó (quần áo, xe, biển số) nếu xem được an toàn\n\nBạn đang ở chỗ có người chưa?", local: true, routed: "frame-stalk" };
      if (!en && !isSafetyReply(reply) && violenceNow(rawNow))
        reply = { role: "assistant", content: "🚨 Có người đang bị đánh và kêu cứu thì gọi **113** (công an) ngay nha — nói rõ địa chỉ, có ai bị thương thì gọi thêm **115**.\n\n• Đừng tự xông vào can khi người kia đang hung hăng, nhất là nếu có hung khí — giữ an toàn cho mình trước\n• Nếu an toàn: gọi to, bật đèn, gọi thêm hàng xóm ra cùng — nhiều người có mặt thường làm kẻ bạo lực dừng tay\n• Sau đó có thể giúp người bị đánh liên hệ đường dây Ngôi nhà Bình yên 1900 969 680\n\nBạn đang ở gần đó và an toàn chứ?", local: true, routed: "frame-violence" };
      // 02/12: câu KỂ con số huyết áp / đường huyết ("đường huyết ông tôi tối qua lên 250") mà Lomi đáp như chuyện phiếm → đọc con số theo ngưỡng (lib/lomiVitals).
      if (!en && !isSafetyReply(reply) && !reply.health && !reply.med && !reply.routed && !reply.biz && !reply.faqId) {
        const vt = vitalAsk(rawNow);
        if (vt && (vt.kind === "bp" || vt.kind === "glucose")) reply = { role: "assistant", content: vt.text, reading: vt.reading, local: true, health: {}, routed: "frame-vital" };
      }
      // AN TOÀN (02/12): câu đáp sức khoẻ thường mà câu kể có dấu hiệu NẶNG (đau quằn quại, vã mồ hôi lạnh, không đứng nổi, li bì…) → cảnh báo 115 lên đầu.
      if (!en && !isSafetyReply(reply) && (reply.health || reply.med) && VN(/\b(quằn quại|đau dữ dội|đau không chịu nổi|đau không chịu được|vã mồ hôi|mồ hôi vã|toát mồ hôi|mồ hôi lạnh|đứng không nổi|không đứng nổi|lả đi|li bì|lơ mơ|bụng cứng)\b/).test(` ${normalizeVi(rawNow)} `))
        reply = { ...reply, content: `⚠️ Đau dữ dội kèm vã mồ hôi, không đứng nổi hay lơ mơ là dấu hiệu cần đi **cấp cứu** — gọi **115** hoặc tới bệnh viện gần nhất ngay, đừng chờ xem có đỡ không.\n\n${reply.content}` };
      // B4b: Lomi BÍ ("nghe nè", "chưa hiểu") mà câu rõ là kể chuyện một BỘ PHẬN CƠ THỂ → hỏi lại đúng hướng sức khoẻ, gọi tên bộ phận.
      if (!en && !reply.routed && !(rk?.any) && ((["fallback", "not_understood", "generic_listen", "suggest"].includes(String(reply.stuck ?? "")) || /^(Ý bạn là sao ta|Lomi chưa chắc hiểu ý|Câu này (Lomi|em) chưa hiểu ý)/u.test(reply.content) || (!!reply.sense && !!reply.talk && !!bodyComplaint(rawNow) && VN(/\b(đau|nhức|mỏi|tê|sưng|ngứa|rát)\b/).test(` ${normalizeVi(rawNow)} `)) || (!!reply.faqId && !appIntent(rawNow) && !/\b(app|ilomi|ứng dụng)\b/iu.test(rawNow))) && !reply.med && !reply.health && !/\*\*/u.test(reply.content) && !findMedId(rawNow)) || (reply.stuck === "unknown_med" && !!bodyComplaint(rawNow) && !findMedId(rawNow) && !reply.med)) {
        // (câu có tên bệnh Lomi biết — "mẹ tôi bị phù chân" — để lớp sau hỏi lại đúng bệnh, giữ nguyên)
        const bp = bodyComplaint(rawNow);
        // (04/12: đau cơ sau gắng sức — "hôm qua gồng tay, giờ tay đau quá" — trả lời cách chăm sóc luôn thay vì hỏi lại)
        const kbB = bp ? symptomKbReply(rawNow) : null;
        if (bp && strainOf(rawNow)) reply = { role: "assistant", content: strainText(), local: true, health: { label: `đau ${bp}` }, routed: "frame-strain" };
        // (05/12: câu kể bộ phận cơ thể khớp chắc một thẻ triệu chứng có nguồn — "đầu gối kêu răng rắc", "đi bộ một đoạn là bắp chân đau" → đáp luôn)
        else if (kbB) reply = { role: "assistant", content: kbB, local: true, health: {}, routed: "frame-kb" };
        else if (bp) reply = { role: "assistant", content: `Nghe như đang có chuyện ở **${bp}** 🩺 Bạn kể Lomi rõ hơn chút nha: cảm giác cụ thể thế nào (đau, nhức, rát, ù, tê…), bị bao lâu rồi, có kèm sốt hay triệu chứng gì khác không, và là ai bị (bạn, bé, người lớn tuổi)? Lomi sẽ đưa thông tin sát hơn.\n\n⚠️ Nếu đau dữ dội, khó thở, yếu liệt nửa người, nói khó hay ngất → gọi **115** ngay.`, local: true, health: reply.health ?? {}, routed: "frame-body" };
      }
      // B5: câu NÓI NGƯỢC (lib/viAnalyze.ironic — "vui ghê, sinh nhật mà không ai nhớ 🙂") mà Lomi lại mừng theo → đáp theo nỗi buồn thật.
      if (!en && !reply.routed && !(rk?.any) && ironic(rawNow) && (/chúc mừng|vui lây|thấy bạn vui|nghe thích|nghe vui|tuyệt quá|tuyệt vời quá|xứng đáng|^hihi|^haha/iu.test(reply.content) || reply.heart === "ev:goodnews" || ["fallback", "not_understood", "generic_listen"].includes(String(reply.stuck ?? "")))) {
        const h = heartTheme("sad", rawNow);
        if (h) reply = { ...heartMsg({ ...h, text: `Nghe câu này Lomi đoán bạn không vui thật đâu ha 🫂 ${h.text}` }, 1), routed: "frame-irony" };
      }
      // 02/12 (đợt 4): muốn TRỐN đi cho yên ("hay muốn trốn đi đâu đó một thời gian cho yên") mà Lomi lại tìm chỗ đi chơi → nghe nỗi lòng.
      if (!en && !reply.routed && !(rk?.any) && (reply.search || reply.stuck) && escapeWish(rawNow)) {
        const h = heartTheme("sad", rawNow);
        if (h) reply = { ...heartMsg({ ...h, text: `Muốn trốn đi đâu đó cho yên thường là lúc trong lòng đang mệt lắm rồi 🫂 ${h.text}` }, 1), routed: "frame-escape" };
      }
      // B3 (02/12 — định tuyến theo BẰNG CHỨNG ở cửa ra, thay vì nhánh nào khớp trước thắng):
      //   (1) câu nói rõ chuyện TRONG APP ("tạo trang cho tiệm trên app", "mục khám phá", "mã PIN", "chưa được duyệt") mà Lomi đưa bài kinh
      //       doanh / tìm quán / chưa biết → câu trả lời hướng dẫn app (lomiFaq) nếu có;
      //   (2) chuyện làm ăn của CHÍNH người nói (bizAdvisor.ownerBizAsk) hoặc câu hỏi kinh doanh rõ (looksLikeBizQuestion: định giá, quảng cáo,
      //       giữ chân khách…) mà Lomi đưa công thức nấu / thẻ thực phẩm / tìm quán / chưa biết → tư vấn kinh doanh.
      //   Chỉ THAY những câu đáp rõ là lạc mảng (bài kinh doanh, tìm quán, công thức nấu, chưa biết) — câu đáp đặc thù của các lớp khác
      //   (sổ tiền nhiều lượt, từ chối đánh giá giả, con số giới hạn, Lomi là ai…) giữ nguyên.
      const rr = reply as { search?: unknown; places?: unknown; searchAsk?: unknown; sense?: unknown };
      const isSearchR = !!(rr.search || rr.places || rr.searchAsk);
      const isStuckR = ["fallback", "not_understood", "generic_listen", "suggest"].includes(String(reply.stuck ?? ""));
      if (!en && !reply.routed && !(rk?.any) && !reply.faqId && !isSafetyReply(reply) && (reply.biz || reply.bizPick || isSearchR || isStuckR) && appIntent(rawNow)) {
        const fA = matchFaq(rawNow);
        if (fA) reply = { role: "assistant", content: fA.a.vi, local: true, quick: relatedFaqs(fA, 2).map((x) => x.q.vi), faqId: fA.id, routed: "frame-app" };
        else {
          const sugA = suggestFaqs(rawNow, 3);
          if (sugA.length) reply = { role: "assistant", content: "Bạn đang hỏi phần nào của app nè? Chạm câu gần đúng nhất nha 👇", local: true, quick: sugA.map((f) => f.q.vi), routed: "frame-app" };
        }
      } else if (!en && (!reply.routed || reply.routed === "cook") && !(rk?.any) && !reply.biz && !reply.bizPick && (!reply.faqId || (bizAct(rawNow) && !appIntent(rawNow) && !/\b(app|ilomi|ứng dụng)\b/iu.test(rawNow))) && !isSafetyReply(reply) && !reply.med && !reply.drug && !reply.tarot
        && (reply.routed === "cook" || isStuckR || !!reply.faqId || (isSearchR && !!ownerBizAsk(rawNow)?.topic) || (/^(🌿|🥗|☕|🍵|🍺)/u.test(reply.content) && !!reply.health))
        && (!!ownerBizAsk(rawNow)?.topic || bizAct(rawNow) || (looksLikeBizQuestion(rawNow) && !isStuckR && !isSearchR)) && !feelingStory(rawNow) && !appIntent(rawNow)) {
        reply = bizFor(rawNow);
      }
      // người nói ĐI LÀM ở quán mà lớp kinh doanh lại đưa bài quảng bá quán ("làm việc ở quán cà phê bị chủ quán chửi hoài") → tâm sự công việc
      if (!en && !reply.routed && !(rk?.any) && (reply.biz || reply.bizPick) && workerAt(rawNow) && !bizAct(rawNow)) {
        const h = heartTheme("work", rawNow);
        if (h) reply = { ...heartMsg(h, 1), routed: "frame-work" };
      }
      if (!en && !reply.routed && !(rk?.any) && ["fallback", "not_understood", "generic_listen"].includes(String(reply.stuck ?? ""))) {
        if (workerAt(rawNow)) {
          const h = heartTheme("work", rawNow);
          if (h) reply = { ...heartMsg(h, 1), routed: "frame-work" };
        } else if (bizAct(rawNow)) {
          reply = { role: "assistant", content: "Chuyện kinh doanh hả, Lomi giúp được nè 💼 Chỗ của bạn kinh doanh gì? Chọn bên dưới hoặc gõ luôn, kiểu “bánh mì”, “quần áo online”, “quán cà phê”… để Lomi gợi ý sát hơn.", local: true, bizPick: true, biz: { topic: detectBizTopic(rawNow) ?? "opening" }, quick: BUSINESS_TYPES.map(bizLabel), routed: "frame-biz" };
        }
      }
    }
    // 18/11 — tab "Hỏi về app": Lomi bí → đưa vài câu hướng dẫn app gần nhất để chạm chọn (thay cho "chưa biết").
    // 19/11: không chọn tab mà câu NGẮN có động từ của app ("đăng ở đâu", "mỗi ngày mấy lần") và Lomi bí → cũng đưa câu hướng dẫn app để chọn.
    const appShort = !!rawRef.current && rawRef.current.trim().split(/\s+/).length <= 5 && !(prevA?.heart || prevA?.heartListen || prevA?.thread || prevA?.talk)
      && VN(/\b(đăng|quẹt|nhận|đổi|tạo|xoá|xóa|mở|tắt|bật|gửi|nạp|lượt|mấy lần|ở đâu|nút)\b/).test(` ${normalizeVi(rawRef.current)} `)
      && ["fallback", "not_understood", "generic_listen"].includes(String(reply.stuck));
    if ((lomiTab.cur === "app" || appShort) && !en && !reply.routed && !rk?.any && rawRef.current && reply.stuck && suggestFaqs(rawRef.current, 3).length >= (appShort && lomiTab.cur !== "app" ? 2 : 1)) {
      const sugA = suggestFaqs(rawRef.current, 3);
      if (sugA.length)
        reply = {
          role: "assistant",
          content: "Bạn đang hỏi phần nào của app nè? Chạm câu gần đúng nhất nha 👇",
          local: true,
          quick: sugA.map((f) => f.q.vi),
          routed: lomiTab.cur === "app" ? "tab-app" : "app-pick",
        };
    }
    // 19/11: người dùng bảo Lomi hiểu chưa đúng ("Chưa phải vậy đâu", "không phải ý đó") mà Lomi bí → hỏi lại chỗ sai
    if (!en && !reply.routed && !rk?.any && rawRef.current && reply.stuck
      && VN(/^(chưa|không|ko|hông) phải (vậy|thế|ý đó|cái đó|chuyện đó|như vậy)( đâu| nha| mà)?$|^(sai|nhầm) rồi( mà| nha)?$|^ý (mình|tôi|tui|em|anh|chị) không phải (vậy|thế)$/).test(normalizeVi(rawRef.current).trim()))
      reply = { role: "assistant", content: "Ồ, Lomi chưa nắm đúng ý bạn rồi 🙏 Bạn nói lại giúp Lomi chỗ nào chưa đúng, hoặc bạn đang muốn hỏi điều gì nha?", local: true, stuck: "not_understood" as StuckKind, routed: "askback" };
    // 20/11 (Kir): "ăn / uống / dùng X nhiều có sao", "X có tác dụng phụ gì" → lọc thẻ, đưa phần dùng nhiều / quá liều / tác dụng phụ /
    //   lưu ý lên (lib/lomiExcess) thay vì cả thẻ. Câu đáp an toàn (bắt đầu 🚨 / ⚠️) giữ nguyên.
    const exK2 = !en && rawRef.current ? excessAsk(rawRef.current) : null;
    const slp = exK2 && !rk?.any ? sleepPillExcess(rawRef.current ?? "") : null;
    if (slp) reply = { role: "assistant", content: slp, local: true, health: reply.health ?? {}, routed: "sleep-pill-excess" };
    // 20/11: "ăn X lúc nào tốt nhất" → phần giờ giấc của thẻ (không có "giờ vàng" được chứng minh)
    if (!exK2 && !en && rawRef.current && timingAsk(rawRef.current) && !rk?.any && !reply.tarot && (reply.herb || /^(🥗|💊|🌿|☕|🍺|🍵)/u.test(reply.content))) {
      const ft = focusTiming(reply.content);
      if (ft) reply = { ...reply, content: ft };
    }
    //   (chỉ thẻ về MỘT THỨ để ăn / uống / dùng — thuốc, vitamin, món ăn, dược liệu; thẻ bệnh thì giữ nguyên)
    if (exK2 && !slp && !rk?.any && !reply.tarot && (reply.herb || reply.drug || /^(🥗|💊|🌿|☕|🍺|🍵)/u.test(reply.content)) && !/^(🚨|⚠️|🔥)/u.test(reply.content)) {
      const fx = focusExcess(reply.content, exK2, { drug: !!reply.drug });
      if (fx) reply = { ...reply, content: fx };
    }
    // 18/11 — bước 4: Lomi bí mà câu chỉ trỏ tới thứ chưa nói / quá ngắn → hỏi lại (lomiRouter.vagueAskBack). Dùng đúng câu hỏi lại
    //   có sẵn (VAGUE_TEXT) và giữ stuck "not_understood" như nhánh hỏi lại cũ (vẫn ghi lại câu Lomi bí).
    // Câu đáp legacy ĐÃ là câu hỏi lại ("Bạn đang nói tới chuyện nào", "chưa hiểu ý"…) thì giữ nguyên.
    const alreadyAsks = /\?\s*\S{0,3}\s*$|chưa hiểu ý|nói rõ|cụ thể hơn|đang nói tới/u.test(reply.content);
    if (!en && !reply.routed && !rk?.any && rawRef.current && !rewroteRef.current && !alreadyAsks) {
      const listening = !!(prevA?.heart || prevA?.heartListen || prevA?.thread || prevA?.talk);
      const isQ = /\?\s*$/.test(rawRef.current) || looksLikeQuestion(rawRef.current);
      if (vagueAskBack(rawRef.current, reply.stuck as string | undefined, { listening, isQuestion: isQ })) {
        const who = vagueAsk(rawRef.current) === "who";
        reply = { role: "assistant", content: VAGUE_TEXT[who ? "who" : "what"], local: true, stuck: "not_understood" as StuckKind, routed: "askback" };
      }
    }
    // Cờ rủi ro mang qua lượt: lượt đang có rủi ro, hoặc 2 lượt ngay sau đó → câu đáp không kèm sticker.
    const riskFlag = nextRisk(rk ?? { crisis: null, denial: false, checkIn: false, urgent: false, harm: false, red: false, any: false }, prevA?.risk);
    if (riskFlag) {
      reply = { ...reply, risk: riskFlag };
      if (reply.sticker) reply = { ...reply, sticker: undefined };
    }
    const gate = /^(🚨|⚠️|🔥)/u.test(reply.content) || rewroteRef.current ? null : replyMismatch(rawRef.current ?? asked, reply, prevA);
    if (gate) reply = { role: "assistant", content: gate.text, local: true, stuck: "mismatch", ...(reply.health ? { health: reply.health } : {}) };
    // 01/11 (vòng 16): thẻ TÂM LÝ (trầm cảm, lo âu…) mà câu kể về NGƯỜI KHÁC ("bạn tôi bị trầm cảm, tôi phải làm sao") → lời đáp cho
    //   người đang lo cho người đó, không phải lời tự chăm sóc cho chính người dùng
    if (!en && reply.med?.id && medKindOf(reply.med.id) === "mental") {
      const ks = kinSupportText(rawRef.current ?? asked);
      if (ks) reply = { ...reply, content: ks };
    }
    // 01/11: tìm quán kèm điều kiện Lomi CHƯA lọc được ("quán cà phê mở khuya", "quán lẩu cho nhóm 10 người") → vẫn đưa quán,
    //   nhưng nói rõ điều kiện đó chưa được lọc (không lờ đi như thể các quán này đã đúng ý)
    if (!en && reply.places?.length && !prevA?.places?.length) {
      const rf0 = searchRefine(rawRef.current ?? asked);
      if (rf0 && !reply.content.includes("chưa lọc được")) reply = { ...reply, content: `${reply.content}\n\n${rf0.replace(/^Lomi chưa lọc được theo/u, "Lưu ý: Lomi chưa lọc được theo")}` };
    }
    // 01/11: câu nêu một bệnh có thẻ mà câu đáp chỉ là "nghe nè, kể thêm đi" → hỏi lại đúng người + đúng bệnh (lib/lomiReplyGate.vagueMiss)
    const vm = gate || en ? null : vagueMiss(coreRef.current ?? rawRef.current ?? asked, reply);
    if (vm) reply = { ...reply, content: vm.text, med: { id: vm.medId }, quick: vm.quick, talk: undefined };
    // 22/10: câu gõ tiếng Anh mà không lớp nào hiểu → nói bằng tiếng Anh (không đáp "Câu này Lomi chưa hiểu ý lắm" bằng tiếng Việt).
    if ((reply.unk || reply.stuck) && looksEnglish(rawRef.current ?? asked)) reply = { ...reply, content: englishFallback(rawRef.current ?? asked) };
    // ── 02/12 — ĐỊNH TUYẾN THEO BẰNG CHỨNG (lib/viCore.routeVi, bước 3 của engine) ──
    //   Chạy CUỐI CÙNG, sau mọi lớp cứu câu bí đặc thù (so con số giới hạn app, hỏi lại đúng bệnh…) — chỉ là lưới chót.
    //   Lõi đọc câu một lần rồi chấm điểm từng mảng. Câu đáp của chuỗi cũ thuộc mảng KHÁC với mảng lõi chấm chắc chắn, mà câu đáp đó
    //   yếu (Lomi bí / chỉ trò chuyện chung) → đổi sang đúng mảng. Câu đáp đã đúng một mảng cụ thể chỉ bị đổi khi lõi chắc hơn hẳn
    //   (cách biệt ≥ 5). Không đụng lời an toàn, Tarot đang chạy, câu có rủi ro, câu các luật đặc thù phía trên đã xử lý (routed).
    if (!en && !reply.routed && !rk?.any && !isSafetyReply(reply) && readRef.current && !reply.tarot && !reply.tarotAwait && !reply.tarotRef) {
      const rawNow = rawRef.current ?? asked;
      const doc = readVi(readRef.current);
      const rt = routeVi(doc);
      const cur = layerOf(reply as unknown as Record<string, unknown> & { content: string });
      const want = rt.top === "app" ? "faq" : rt.top;
      // (chỉ thay câu Lomi BÍ thật — "chưa biết", "chưa hiểu", "nghe nè" chung chung; câu trò chuyện / câu đang theo mạch nhiều lượt giữ nguyên:
      //   bản đầu thay cả câu trò chuyện chung thì vỡ 40+ test hội thoại nhiều lượt — kể chuyện cười, viết lời chúc, người bệnh là mẹ…)
      //   Câu "nghe kể" chung chung của lớp trò chuyện (sense + talk: "… hả 😄 Chuẩn bị gì chưa bạn?", "Hay quá, buôn may bán đắt") cũng là yếu.
      //   (câu nghe kể chỉ bị thay khi người dùng đang HỎI / NHỜ — "quán a đông khách quá trời" là tin vui để mừng, không phải hỏi tư vấn)
      const echo = !!reply.sense && !!reply.talk && !reply.heart && !reply.heartListen && (isAskLike(rawNow) || VN(/\b(giúp|chỉ|tư vấn|làm sao|làm thế nào|thế nào|ra sao|cách nào|có nên|nên làm|rà|gợi ý)\b/).test(` ${normalizeVi(rawNow)} `));
      //   (đang tâm sự nhiều lượt thì câu hỏi cuối vẫn thuộc mạch tâm sự)
      const heartThread = !!(prevA?.heart || prevA?.heartListen || prevA?.thread || prevA?.rel);
      const weak = ((cur === "unknown" && (reply.stuck !== "unknown_med" || rt.top === "biz" || rt.top === "app")) || echo) && !reply.thread && !reply.about && !reply.pal && !reply.med;
      if (want && want !== "safety" && want !== cur && weak && !heartThread) {
        const nx = evidenceReply(want, rawNow, doc, cur);
        if (nx) reply = { ...nx, routed: `ev-${want}`, ...(import.meta.env.DEV ? { evWhy: rt.why.join("; ") } : {}) };
      } else if (!prevA && !reply.thread && !reply.about && !reply.med && !reply.pal) {
        // 03/12 tối — bộ phân loại học từ dữ liệu (lib/lomiClassify) RẤT chắc (≥ 80%) câu thuộc mảng khác mảng câu đáp đang đi,
        //   mà luật không có bằng chứng mạnh cho mảng đang đi → đổi sang mảng bộ phân loại chọn. Chỉ ở lượt đầu (không có mạch trước),
        //   không bao giờ cho / bỏ lời an toàn. Đo bằng bộ câu giấu khi dạy (scripts/lomi-classify/train.py --exclude=…).
        const ct = readVi(rawNow).sig.classification();
        const CD: Record<string, string> = { health: "health", heart: "heart", food: "food", biz: "biz", faq: "faq", tarot: "tarot" };
        // (04/12: tâm sự — câu "Lomi nghe nè" chung chung được thay bằng lời tâm sự đúng chủ đề khi bộ phân loại chắc ≥ 60% và bỏ xa mảng thứ hai)
        const cw = ct && plainMsg(reply) && (ct.p >= 0.8 || (ct.label === "heart" && ct.p >= 0.6 && ct.p - ct.second >= 0.3 && rawNow.trim().split(/\s+/).length >= 5)) ? CD[ct.label] : undefined;
        const curD = cur === "faq" ? "app" : cur;
        const curEv = (rt.score as Record<string, number>)[curD] ?? 0;
        // (bộ phân loại chắc là câu THIẾU NGỮ CẢNH — "nếu đổi qua cái kia thì có tốt hơn không" ở lượt đầu — mà Lomi đang bí / nghe chung → hỏi lại)
        if (ct && ct.label === "askback" && ct.p >= 0.8 && (cur === "unknown" || reply.stuck) && !reply.sense && !isSafetyReply(reply) && !/\?\s*$|đang nói (về|tới)/u.test(reply.content))
          reply = { role: "assistant", content: "Bạn đang nói tới chuyện nào ha 🤔 Kể Lomi nghe cụ thể hơn một chút (đang chọn giữa những gì, hay chuyện gì đang xảy ra) để Lomi trả lời đúng ý nha.", local: true, routed: "cls-askback" };
        else if (cw && cw !== cur && cur !== "safety" && curEv < 4 && cw !== "tarot" && (ct!.p >= 0.85 || cw === "heart") && (cur === "unknown" || !!reply.stuck || (!!reply.sense && !!reply.talk && isAskLike(rawNow)) || !!reply.heartListen)) {
          const nx = evidenceReply(cw as Exclude<typeof want, null>, rawNow, doc, cur);
          if (nx) reply = { ...nx, routed: `cls-${cw}`, ...(import.meta.env.DEV ? { evWhy: `bộ phân loại ${ct!.label} ${(ct!.p * 100).toFixed(0)}%; ${rt.why.join("; ")}` } : {}) };
        }
      }
    }
    {
    // 04/12 KHUNG TRẢ LỜI THEO NHÓM (thay vì vá từng câu): 389 câu trong 8 bộ GPT mà bộ phân loại đã biết đúng mảng nhưng Lomi trả lời trật
    //   chủ yếu rơi vào: sức khoẻ chưa có thẻ → "Lomi chưa biết 🙈" (44), chuyện vui / kể chuyện thường ngày → ôm an ủi hoặc "Lomi nghe nè" (104),
    //   câu thiếu ngữ cảnh → bí (26). Mỗi nhóm một khung trả lời chung, chỉ thay câu Lomi đang BÍ / nghe chung, và khi không có mạch dở.
    const rawNow = rawRef.current ?? asked;
    // 06/12 (vòng 3): CHUYỆN VUI đời thường (viAnalyze.lightStory) mà câu không hỏi gì — mọi lớp kiến thức / FAQ / gợi ý món /
    //   khung cơ thể bắt chữ trong câu ("cà phê", "đầu", "món", "cập nhật phần mềm") đều là hiểu sai ý → đáp vui lại. Không đụng câu an toàn.
    if (!en && plainMsg(prevA) && (!isSafetyReply(reply) || reply.routed === "frame-body") && lightStory(rawNow) && !looksLikeQuestion(rawNow) && !/\?/.test(rawNow) &&
      // (chỉ thay lời đáp đang hiểu câu theo một MẢNG — thẻ kiến thức, FAQ, món, quán, khung cơ thể — hoặc câu bí / nghe chung / ôm an ủi;
      //  câu trò chuyện vốn đã đáp đúng giọng — "quê muốn độn thổ" — thì giữ)
      !!(reply.faqId || reply.health || reply.med || reply.drug || reply.biz || reply.bizPick || reply.herb || reply.stuck || reply.heart || reply.heartListen || reply.dishAsk || reply.dish || reply.places?.length || reply.routed === "frame-body" || /^(Ừa, |Ừ, )?Lomi nghe nè|chưa hiểu ý|chưa biết cái này|chưa được học/u.test(reply.content))) {
      const kind = lightStory(rawNow)!;
      const L: Record<string, string[]> = {
        person: ["Haha, nghe như nó có chính kiến riêng thật 😆 Mấy món đồ trong nhà đôi khi khó chiều ghê. Rồi bạn xử lý sao?", "Trời, “nhân vật” này có cá tính dữ 🤭 Lomi hóng phần tiếp theo nè — nó chịu hợp tác chưa?", "Nghe mà Lomi bật cười 😄 Đồ vật với thú cưng mà có ý kiến riêng là cả nhà vui hẳn. Còn chuyện nào như vậy nữa không?"],
        hyper: ["Haha, một pha nhỏ mà cảm xúc hoành tráng ghê 😆 Ai cũng có những lúc vậy mà. Giờ nghĩ lại còn thấy buồn cười không?", "Trời ơi nghe mà Lomi cười theo luôn 🤭 Kỷ niệm kiểu này kể lại lúc nào cũng vui. Rồi sau đó sao nữa?", "Một ngày có “pha” như vậy là đủ màu rồi 😄 Bạn hay gặp mấy chuyện dở khóc dở cười vậy không?"],
        pet: ["Dễ thương xỉu 😻 Mấy bé thú cưng làm ngày thường nhẹ nhàng hẳn. Bé có hay làm trò vậy không?", "Nghe thôi đã thấy cưng rồi 🐾 Lomi thích mấy chuyện nhỏ nhỏ như vậy lắm. Còn gì vui nữa kể Lomi nghe đi!"],
        irony: ["Haha, đúng kiểu “xui gì đâu mà canh giờ chuẩn vậy” 😅 Bực thì bực mà kể lại vẫn buồn cười ha. Rồi bạn xử lý sao?", "Trời, thời điểm vàng luôn 🤭 Lomi nghe mà vừa thương vừa buồn cười. Phần còn lại của ngày ổn hơn chưa?", "Mấy chuyện xui vặt mà trúng y boong vậy đúng là chỉ biết cười trừ 😆 Bạn còn gặp pha nào nữa không?"],
      };
      let h = 0;
      for (const ch of rawNow) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      reply = { role: "assistant", content: L[kind][h % L[kind].length], local: true, routed: "grp-chat" };
    }
    // 06/12 (vòng 7): KHOE tin vui, PHÂN VÂN "có nên…" chuyện đời thường, PHÀN NÀN dịch vụ bên ngoài (người nói là khách) — viAnalyze.goodNews /
    //   lifeDecision / consumerComplaint. Chỉ thay lời đáp đang đi lạc mảng (thẻ kiến thức, FAQ, tìm chỗ, bài tư vấn chủ quán, câu bí / nghe chung).
    if (!en && plainMsg(prevA) && !isSafetyReply(reply) && !reply.med && !reply.drug) {
      const offTrack = !!(reply.stuck || reply.faqId || reply.places?.length || reply.biz || reply.bizPick || reply.health || reply.dish || reply.dishAsk || reply.heart || reply.heartListen) || /^(Ừa, |Ừ, )?Lomi nghe nè|chưa hiểu ý|chưa chắc hiểu|chưa biết cái này|chưa được học|Nghe vui ghê|đang tính chọn/u.test(reply.content);
      // ("có nên…" không thay lời tâm sự — chuyện tình cảm / gia đình đã có lời riêng)
      const lr = offTrack && !/chúc mừng/iu.test(reply.content) && !(reply.heart || reply.heartListen || reply.tarot || reply.tarotRef) ? lifeReply(rawNow) : offTrack && !/chúc mừng/iu.test(reply.content) ? lifeReply(rawNow, true) : null;
      if (lr) reply = { role: "assistant", content: lr.content, local: true, routed: lr.routed };
      // (06/12 vòng 12: hỏi CÁCH LÀM TRONG APP kể bằng mục đích — "gửi ưu đãi cho khách đã theo dõi cửa hàng, thao tác thế nào", "có xe máy muốn
      //  nhận chở khách, đăng ký ở đâu", "tìm người cùng sở thích chạy bộ, bắt đầu từ đâu" — mà lời đáp đang là bài tư vấn / thẻ sức khoẻ / tìm quán)
      if (!/^grp-/.test(String(reply.routed ?? "")) && (reply.biz || reply.health || reply.places?.length || reply.stuck) && !reply.med && !reply.drug &&
        VN(/\b(thao tác|bắt đầu từ đâu|đăng ký ở đâu|tìm ở đâu|vào đâu|làm cách nào|bấm (vào )?đâu|ở mục nào|trong app|trên ilomi|trong ilomi)\b/).test(` ${normalizeVi(rawNow)} `)) {
        const fq = matchFaq(rawNow);
        if (fq) reply = { role: "assistant", content: fq.a.vi, local: true, faqId: fq.id, quick: relatedFaqs(fq, 2).map((x) => x.q.vi) };
      }
      // (cha mẹ hỏi cách giúp con / sắp xếp chi tiêu: thay cả lời tâm sự chung — lời đó viết cho chính người nói, không phải cho đứa con)
      else if (offTrack && !reply.tarot && !reply.tarotRef) { const pa = parentAdvice(rawNow) ?? budgetAdvice(rawNow); if (pa) reply = { role: "assistant", content: pa, local: true, routed: "grp-parent" }; }
      // (06/12 vòng 9: chuyện với bạn / đồng nghiệp / hàng xóm — thay lời ôm an ủi CHUNG bằng cách nói cụ thể; lời tâm sự đã đúng chủ đề thì giữ)
      if (!/^grp-/.test(String(reply.routed ?? "")) && (reply.stuck || /^(Buồn thì cứ buồn|Lomi gửi bạn một cái ôm|Ừ, để Lomi ở đây|Lomi ở đây với bạn nè|Lomi hiểu, bị chính người nhà|Chuyện \*\*)/u.test(reply.content))) { const pi = peerIssue(rawNow); if (pi) reply = { role: "assistant", content: pi, local: true, routed: "grp-peer", heart: reply.heart ?? "boundary" }; }
    }
    // 06/12 (vòng 5): kể chuyện KHÔNG nói cảm xúc mà hành vi cho thấy đang nặng lòng (viAnalyze.implicitStrain) — Lomi đang đáp bằng
    //   danh sách điểm du lịch / câu app / "nghe nè" chung chung → hỏi thăm nhẹ đúng điều đó (không đoán bệnh, không dạy đời)
    if (!en && plainMsg(prevA) && !isSafetyReply(reply) && implicitStrain(rawNow) && !reply.heart && !reply.thread &&
      (!!reply.stuck || !!reply.faqId || !!reply.places?.length || !!reply.health || /^(Ừa, |Ừ, )?Lomi nghe nè|chưa hiểu ý|chưa chắc hiểu|Đi Đà Lạt thì|Nghe một lúc dồn/u.test(reply.content))) {
      const T = [
        "Lomi đọc mà thấy có gì đó đang đè nặng, dù bạn kể rất bình thản 💚 Những lúc mình né, mình trì hoãn hay “cười cho qua” thường là lúc trong lòng đã mệt hơn mình nghĩ.\n\nBạn thấy dạo này mình đang chịu áp lực nhiều nhất ở chuyện gì? Kể Lomi nghe thêm chút nha, không cần sắp xếp gì cả.",
        "Nghe bạn kể, Lomi đoán là dạo này bạn đang gồng khá nhiều 🌿 Không có gì sai khi thấy chùn lại một chút — ai cũng có những giai đoạn như vậy.\n\nĐiều gì đang làm bạn thấy nặng lòng nhất lúc này? Lomi ở đây nghe nè.",
      ];
      let h = 0;
      for (const ch of rawNow) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      reply = { role: "assistant", content: T[h % T.length], local: true, routed: "grp-heart", heartListen: true };
    }
    // 06/12 (vòng 4): hỏi tình hình TRỰC TIẾP ngoài đường (đông / kẹt / ngập / sương) — nói thật là không xem được + cách tự kiểm tra
    if (!en && !isSafetyReply(reply) && liveAsk(rawNow) && !reply.faqId) reply = { role: "assistant", content: LIVE_TEXT, local: true, routed: "grp-live" };
    if (!en && plainMsg(prevA) && !isSafetyReply(reply) && !reply.routed?.startsWith("frame-") && reply.routed !== "grp-chat" && reply.routed !== "grp-live") {
      const ctG = readVi(rawNow).sig.classification();
      // (câu "chưa có kiến thức đã kiểm chứng" của lớp sức khoẻ là lời thật có chủ đích — giữ; câu có nút gợi ý / đang hỏi lại — giữ)
      const stuckG = !reply.quick?.length && !/\?\s*$|đang nói (về|tới)/u.test(reply.content.trim()) && reply.stuck !== "unknown_med" && !/chưa có kiến thức đã kiểm chứng/u.test(reply.content) &&
        (!!reply.stuck || /Lomi (chưa biết cái này|cũng chưa được học|chưa hiểu ý)/u.test(reply.content));
      const listenG = !reply.quick?.length && /^(Ừa, )?Lomi nghe nè|^Lomi nghe nè/u.test(reply.content);
      // 05/12: kho triệu chứng có nguồn (lib/lomiSymptomKb, tìm theo NGHĨA bằng câu hỏi mẫu) — khi bộ phân loại nghiêng về sức khoẻ mà Lomi
      //   đang bí hoặc chỉ nói "chưa có kiến thức đã kiểm chứng"
      //   (Lomi bí / hỏi lại chung "Nghe như đang có chuyện ở…" / chỉ nói chưa có kiến thức), hoặc khi khớp RẤT chắc mà câu Lomi định đáp nói về
      //   chủ đề không có trong câu hỏi (vd "nhai nước đá" → thẻ "Thiền", "đầu gối kêu" → hỏi lại về "đầu")
      const kbN = !isSafetyReply(reply) ? kbNearest(rawNow) : null;
      const kbHealth = !!ctG && ctG.label === "health" && ctG.p >= 0.5;
      const kbTopic = reply.content.match(/^Về \*\*([^*]{2,40})\*\*, Lomi có kiến thức đã kiểm chứng/u)?.[1];
      // (so CÓ DẤU khi câu gõ có dấu: "kẽ chân bong da" không phải "Bỏng da")
      const kbLow = (t: string) => (/\P{ASCII}/u.test(rawNow) ? t.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ") : normalizeVi(t));
      const kbOffTopic = !!kbTopic && !kbLow(kbTopic).split(/\s+/).filter(Boolean).every((w) => ` ${kbLow(rawNow)} `.includes(` ${w} `));
      const kbWeak = !!reply.stuck || /chưa có kiến thức đã kiểm chứng|^Nghe như đang có chuyện ở|Lomi (chưa biết cái này|cũng chưa được học|chưa hiểu ý)/u.test(reply.content) || listenG;
      //   (câu kể triệu chứng mà Lomi đáp kiểu trò chuyện — "Đêm nằm hai lòng bàn chân nóng rát hả 😄" — cũng tính là bí khi bộ phân loại chắc là sức khoẻ)
      const kbChatty = !reply.health && !reply.med && !reply.heart && !reply.heartListen && !reply.talk && !reply.thread && !reply.quick?.length && !!ctG && ctG.label === "health" && ctG.p >= 0.7 && (!!bodyComplaint(rawNow) || healthishAsk(rawNow));
      const kbA = kbN && (
        // (Lomi chưa biết một BỆNH được gọi tên — "bệnh Marfan có nguy hiểm không" — thì thẻ triệu chứng chỉ thay khi khớp rất chắc)
        (kbHealth && kbWeak && reply.stuck !== "unknown_med" && kbN.score >= KB_MIN && kbN.score - kbN.second >= KB_GAP) ||
        ((kbWeak || kbChatty) && kbN.score >= 0.5 && kbN.score - kbN.second >= 0.2 && (kbHealth || !!bodyComplaint(rawNow) || healthishAsk(rawNow)) && !phaticAsk(rawNow)) ||
        (kbHealth && kbOffTopic && kbN.score >= 0.4 && kbN.score - kbN.second >= 0.2)) ? symptomKbReply(rawNow) : null;
      // 05/12 (bộ APP-001–200): câu hỏi app nói khác chữ FAQ — tìm theo nghĩa (lib/lomiFaqSem) khi bộ phân loại / dấu hiệu nghiêng về hỏi
      //   app mà Lomi đang đáp mảng khác hoặc hỏi lại chung ("Bạn đang hỏi phần nào của app nè?")
      const fsN = !kbA && !isSafetyReply(reply) && !reply.faqId && (looksLikeQuestion(rawNow) || isAskLike(rawNow)) && ((ctG && ctG.label === "faq" && ctG.p >= 0.5) || appIntent(rawNow)) ? faqNearest(rawNow) : null;
      const fsA = fsN && fsN.score >= 0.5 && fsN.score - fsN.second >= 0.15 && faqNeedOk(fsN.f.id, rawNow) ? fsN.f : null;
      if (kbA) reply = { role: "assistant", content: kbA, local: true, routed: "grp-kb", health: {} };
      else if (fsA) reply = { role: "assistant", content: fsA.a.vi, local: true, quick: relatedFaqs(fsA, 2).map((x) => x.q.vi), faqId: fsA.id, routed: "grp-faqsem" };
      else
      // 04/12 tối (BAO_CAO §23): gọi Lomi / thử xem có đó không ("alo có online không", "kiểm tra mic một hai ba") → có mặt + chào
      if ((stuckG || listenG || /chưa chắc hiểu đúng ý|chưa rõ bạn đang nói|chưa hiểu ý|chưa được học|chưa biết cái này/u.test(reply.content) || !!reply.sense) && phaticAsk(rawNow))
        reply = { role: "assistant", content: phaticReply(rawNow), local: true, routed: "grp-phatic" };
      // tâm sự về bản thân ("anh thấy mình chẳng có thành tựu gì", "đang cố tha thứ cho bản thân") mà Lomi chỉ "nghe nè" chung chung
      //   → lời đáp đúng chủ đề (lib/lomiHeart qua evidenceReply), khi bộ phân loại nghiêng về tâm sự hoặc câu rõ là kể về mình
      else if (!notDistress(rawNow) && (stuckG || /^(Ừa, |Ừ, )?(em|Lomi) nghe nè/u.test(reply.content)) && !reply.quick?.length && ctG && (ctG.label === "heart" || (["chat", "askback"].includes(ctG.label) && VN(/\b(mình|anh|em|tôi|tui|chị) (\S+ ){0,2}(thấy|cảm thấy|cứ|đang cố|không biết phải|chẳng|không còn|ngại|sợ|tiếc)\b/).test(` ${normalizeVi(rawNow)} `))) && !bodyComplaint(rawNow) && rawNow.trim().split(/\s+/).length >= 6) {
        const nh = evidenceReply("heart", rawNow, readVi(rawNow));
        if (nh) reply = { ...nh, routed: "grp-heart" };
      } else if (ctG && ctG.label === "health" && ctG.p >= 0.5 && stuckG && healthishAsk(rawNow))
        reply = { role: "assistant", content: healthTriage(rawNow), local: true, routed: "grp-health", health: {} };
      else if (ctG && ctG.label === "askback" && ctG.p >= 0.6 && (stuckG || listenG) && rawNow.trim().split(/\s+/).length <= 12)
        reply = { role: "assistant", content: "Bạn đang nói tới chuyện nào ha 🤔 Kể Lomi nghe cụ thể hơn một chút (đang hỏi về cái gì, chọn giữa những gì) để Lomi trả lời đúng ý nha.", local: true, routed: "grp-askback" };
      else if (ctG && ctG.label === "chat" && ctG.p >= 0.65 && ctG.p - ctG.second >= 0.3 && !readVi(rawNow).sig.feeling &&
        (stuckG || listenG ||
          // câu kể chuyện vui / tự giễu ("đi 3 bước dính bùn liền trời ơi", "cháy đen cái chảo =)))") mà Lomi định ôm an ủi
          (ctG.p >= 0.75 && !!(reply.heart || reply.heartListen || reply.talk) && !reply.thread &&
            /haha|hihi|=\)\)|:\)\)|😂|🤣|🤭|😆|😄|🥲|hết cứu|đỉnh cao|bay màu|trời ơi|ai dè|luôn á|mới ghê|vui ghê|tự hào|khoe/iu.test(rawNow)))) {
        const LIGHT = [
          "Haha nghe mà Lomi bật cười 😄 Mấy chuyện nhỏ nhỏ vậy mà làm ngày thường có màu hẳn. Rồi sao nữa, kể Lomi nghe tiếp đi!",
          "Ủa dễ thương ghê 😆 Lomi thích nghe mấy chuyện đời thường kiểu này lắm. Hôm nay còn gì vui nữa không?",
          "Trời, nghe y như phim sitcom luôn 🤭 Bạn kể tiếp đi, Lomi hóng nè.",
        ];
        let h = 0;
        for (const ch of rawNow) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
        reply = { role: "assistant", content: LIGHT[h % LIGHT.length], local: true, routed: "grp-chat" };
      }
    }
    }
    // 04/12 tối: thẻ sức khoẻ cho triệu chứng nằm trong bảng dấu hiệu thiếu vi chất (lở miệng, nứt mép, dễ bầm…) → thêm một dòng gợi ý
    if (!en && (reply.health || reply.med) && !isSafetyReply(reply) && !/thiếu (vitamin|sắt|vi chất|B12)|🧪/u.test(reply.content) && !/^(🚨|⚠️)/u.test(reply.content)) {
      const dh = deficiencyHint(rawRef.current ?? asked);
      if (dh) reply = { ...reply, content: `${reply.content}\n\n${dh}` };
    }
    // 20/10 (Kir): lời dặn chung (không kê đơn, "muốn xem kỹ phần nào…", lưu ý thảo dược…) chỉ nói lần đầu trong cuộc trò chuyện.
    if (reply.local) {
      const earlier = msgs.filter((m) => m.role === "assistant").slice(-30).map((m) => m.content);
      const trimmed = trimRepeatedNotes(reply.content, earlier);
      if (trimmed !== reply.content) reply = { ...reply, content: trimmed };
      // 21/10 (Kir: "nói gì cũng bị hỏi lại 'rồi có sao không'"): đuôi hỏi chung chung → lời đáp đúng sắc thái (lib/lomiTail).
      //   (câu cảnh báo cấp cứu / khủng hoảng không đụng tới)
      if (!/^(🚨|⚠️|🔥)/u.test(reply.content) && !/không phải một mình/u.test(reply.content)) {
        const soft = softenTail(reply.content, prevA?.content ?? "", !prevA?.talk && !prevA?.heart);
        if (soft !== reply.content) reply = { ...reply, content: soft };
      }
      // 21/10 (QA Q35): đã nói không thích câu trả lời dài → rút gọn câu đáp dài (trừ câu có ý an toàn — lib/lomiTail.shorten).
      if (shortPref(user.id) && !reply.tarot) {
        const sh = shorten(reply.content);
        if (sh !== reply.content) reply = { ...reply, content: sh };
      }
    }
    // 20/11 (bộ 100 câu, #70/#71/#73): câu rõ ràng ngoài 4 mục của Lomi (viết code, giải bài tập, dịch, viết bài văn…) mà Lomi bí
    //   → nói rõ là ngoài phạm vi (trước: "có phải bạn muốn hỏi…" / "Lomi nghe nè, kể thêm đi"). Không tính là "Lomi bí".
    if (reply.stuck && !en && offTopic(rawRef.current ?? asked))
      reply = { ...reply, content: OFF_TOPIC_REPLY, stuck: undefined, sticker: undefined, unk: undefined, unkKey: undefined, quick: undefined, talk: undefined };
    if (reply.stuck) {
      recordStuck(
        {
          kind: reply.stuck,
          question: rawRef.current ?? asked,
          reply: reply.content,
          context: msgs.slice(-8).map((m) => ({ r: m.role === "user" ? ("u" as const) : ("a" as const), t: m.role === "user" ? (m.raw ?? m.content) : m.content })),
        },
        isAdmin,
      );
    }
    const userMsg: Msg = { role: "user", content: asked, local: true, raw: rawRef.current ?? asked };
    // 20/11 (Kir duyệt — "hướng lai"): Lomi bí thật sự + câu không có dấu hiệu nguy hiểm + thuộc 4 mục chính → hỏi máy chủ (lib/lomiClaude):
    //   câu đã có trong thư viện → trả lời luôn (ai cũng được); chưa có → thành viên mới được nhờ Claude, câu dùng chung được lưu lại.
    //   Claude lỗi / chưa cài key / hết lượt → vẫn gửi câu đáp trên máy như cũ. Câu "bí" vẫn được ghi vào nhật ký ở trên cho admin xem.
    const qClaude = rawRef.current ?? asked;
    // 27/11 (Kir: "tâm sự để AI lo — dùng Sonnet; chưa tính Membership"): tab Tâm sự → câu đáp kiểu trò chuyện do AI viết
    //   (lib/lomiClaude.talkEligible — máy vẫn giữ câu an toàn, sức khoẻ, Tarot, tìm quán, app…).
    //   27/11 tối (Kir: "auto, không cần chọn"): bỏ hộp hỏi đồng ý — tự dùng AI; Điều khoản mục Lomi đã ghi rõ việc gửi tin cho AI.
    if (!en && talkEligible({ tab: lomiTab.cur, reply, prev: prevA, question: qClaude, risk: riskRef.current }) && talkConsent(user.id) !== "no") {
      void askTalk(userMsg, reply, qClaude);
      return;
    }
    // 25/11 (Kir: "đề xuất tags để đỡ hiểu sai mà vẫn hiểu sai"): đang chọn một chủ đề (trừ Tâm sự) mà Lomi chỉ đáp được câu trò chuyện
    //   chung ("cố lên nha, nhớ uống nước") → nhờ Claude đọc lại câu đó THEO CHỦ ĐỀ đang chọn; ghi nhật ký "tab_offtopic" để admin xem.
    // (28/11: câu đã qua AI hiểu câu và có câu dự phòng → không gọi AI lần hai; push() tự thay bằng câu dự phòng nếu máy đáp lệch)
    const routedAlt = !!routeAltRef.current?.alt;
    if (!en && !routedAlt && !reply.stuck && tabClaudeEligible({ tab: lomiTab.cur, sense: !!reply.sense, question: qClaude, risk: riskRef.current })) {
      recordStuck({ kind: "tab_offtopic", question: qClaude, reply: reply.content, context: msgs.slice(-8).map((m) => ({ r: m.role === "user" ? ("u" as const) : ("a" as const), t: m.role === "user" ? (m.raw ?? m.content) : m.content })) }, isAdmin);
      void askClaude(userMsg, reply, qClaude, lomiTab.cur, "tab_offtopic");
      return;
    }
    if (!routedAlt && claudeEligible({ stuck: reply.stuck, question: qClaude, reply: reply.content, risk: riskRef.current, tarot: !!reply.tarot })) {
      void askClaude(userMsg, reply, qClaude);
      return;
    }
    push([userMsg, reply]);
    lomiSound("msg");
  };
  // 28/11: AI đọc câu trước (lomi-claude mode "route") — gửi 8 tin gần nhất + câu này kèm tên mục đang chọn.
  const routeAsk = async (typed: string) => {
    setBusy(true);
    try {
      const tabL = LOMI_TABS.find((t) => t.id === lomiTab.cur)?.label ?? "chưa chọn";
      const ctx = msgs
        .filter((m) => !m.note && !m.sticker && m.content?.trim())
        .slice(-8)
        .map((m) => ({ role: m.role, content: (m.role === "user" ? (m.raw ?? m.content) : (m.aiContent ?? m.content)).slice(0, 700) }));
      const { data, error } = await aiInvoke("lomi-claude", { body: { mode: "route", tab: lomiTab.cur, messages: [...ctx, { role: "user", content: `[Mục đang chọn: ${tabL}] ${typed}` }] } });
      const r = !error ? parseRoute(data?.route) : null;
      if (r) return r;
      if (String(data?.error) !== "AI_LIMIT")
        recordStuck({ kind: "claude_fail", question: typed, reply: `Hiểu câu AI lỗi: ${String(data?.error ?? error?.message ?? "không rõ")} ${String(data?.detail ?? "")}`.trim().slice(0, 400), context: [] }, isAdmin);
      if (isHardOff(data?.error)) markClaudeOff();
    } catch {
      /* AI lỗi → chạy như cũ */
    } finally {
      setBusy(false);
    }
    return null;
  };
  // 27/11: Lomi TRÒ CHUYỆN bằng AI ở tab Tâm sự (edge function lomi-claude, mode "talk"). Gửi 11 tin gần nhất + câu này.
  //   Lỗi / hết lượt → câu đáp trên máy (local) như cũ; ghi mã lỗi vào nhật ký claude_fail cho admin xem.
  const askTalk = async (userMsg: Msg, local: Msg, q: string) => {
    setBusy(true);
    let text: string | null = null;
    try {
      const ctx = msgs
        .filter((m) => !m.note && !m.sticker && m.content?.trim())
        .slice(-11)
        .map((m) => ({ role: m.role, content: m.role === "user" ? (m.raw ?? m.content) : (m.aiContent ?? m.content) }));
      const { data, error } = await aiInvoke("lomi-claude", { body: { mode: "talk", messages: [...ctx, { role: "user", content: q }] } });
      if (!error && typeof data?.reply === "string" && data.reply.trim()) text = data.reply.trim();
      else {
        if (String(data?.error) !== "AI_LIMIT")
          recordStuck({ kind: "claude_fail", question: q, reply: `Tâm sự AI lỗi: ${String(data?.error ?? error?.message ?? "không rõ")} ${String(data?.detail ?? "")}`.trim().slice(0, 400), context: [] }, isAdmin);
        if (isHardOff(data?.error)) markClaudeOff();
      }
    } catch {
      text = null;
    }
    setBusy(false);
    push([userMsg, text ? { role: "assistant", content: text, local: true, claude: true, routed: "talk-ai" } : local]);
    if (text) noteAi();
    lomiSound("msg");
  };
  const askClaude = async (userMsg: Msg, local: Msg, q: string, tab?: LomiTab | null, kind?: StuckKind) => {
    setBusy(true);
    let text: string | null = null;
    try {
      const ctx = msgs
        .filter((m) => !m.note && !m.sticker)
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.role === "user" ? (m.raw ?? m.content) : (m.aiContent ?? m.content) }));
      const { data, error } = await aiInvoke("lomi-claude", { body: { messages: [...ctx, { role: "user", content: tab ? withTabHint(q, tab) : q }], kind: kind ?? local.stuck } });
      if (!error && typeof data?.reply === "string" && data.reply.trim()) text = data.reply.trim();
      // 25/11: Claude không trả lời được (hết tiền, lỗi, quá tải…) → ghi lại mã lỗi cho admin xem, trước đây thất bại im lặng
      //   nên không biết vì sao Lomi vẫn đáp câu trên máy.
      else if (!["MEMBER_ONLY", "OUT_OF_SCOPE"].includes(String(data?.error)))
        recordStuck({ kind: "claude_fail", question: q, reply: `Lỗi: ${String(data?.error ?? error?.message ?? "không rõ")} ${String(data?.detail ?? "")}`.trim().slice(0, 400), context: [] }, isAdmin);
      // 27/11 tối: lượt "Lomi bí → AI" giờ chung với lượt Tâm sự AI (consume_ai_talk_quota), khác bộ đếm của chế độ AI riêng
      //   → không cập nhật `quota` (bộ đếm của chế độ AI) từ đây nữa.
      if (isHardOff(data?.error)) markClaudeOff();
    } catch {
      text = null;
    }
    setBusy(false);
    push([userMsg, text ? { role: "assistant", content: text, local: true, claude: true } : local]);
    if (text) noteAi();
    lomiSound("msg");
  };

  // ── Tư vấn kinh doanh (30/09 r4) — chạy trên máy như Tarot (lib/bizAdvisor.ts), ai cũng dùng được ──
  // Hỏi loại hình → hỏi chủ đề → trả lời từ thư viện, xoay vòng ý để không lặp; hỏi nối "thêm ý khác".
  const askBiz = (asked?: string, pending?: BizTopic, force = false) => {
    topicHit("biz");
    // Lomi nhớ loại hình người dùng đã nói lần trước → vào thẳng gợi ý, không hỏi lại.
    const mb = force ? undefined : loadMem(user.id).biz;
    if (mb?.type) {
      const ctx: BizCtx = { type: mb.type, noun: mb.noun };
      const tp = pending ?? "offer";
      return push([
        ...(asked ? [{ role: "user" as const, content: asked, local: true }] : []),
        {
          role: "assistant",
          content: `Lomi nhớ bạn đang kinh doanh ${nounFor(ctx.type, ctx.noun)} nè 😊 (khác thì bấm “Đổi loại hình” nha)\n\n${bizAnswer(ctx, tp, false, asked)}`,
          local: true,
          biz: { ...ctx, topic: tp },
          quick: [...followUpChips(tp), "Đổi loại hình"],
          ask: bizAiPrompt(ctx, tp),
        },
      ]);
    }
    return push([
      ...(asked ? [{ role: "user" as const, content: asked, local: true }] : []),
      {
        role: "assistant",
        content: pending
          ? "Lomi giúp liền nha! Chỗ của bạn kinh doanh gì nè? 😊 Chọn bên dưới hoặc gõ luôn, kiểu “quán cà phê”, “homestay”, “tiệm nail”…"
          : "Okie! Chỗ của bạn kinh doanh gì nè? 😊 Chọn bên dưới hoặc gõ luôn, kiểu “quán cà phê”, “homestay”, “tiệm nail”…",
        local: true,
        bizPick: true,
        ...(pending ? { biz: { topic: pending } } : {}),
        quick: BUSINESS_TYPES.map(bizLabel),
      },
    ]);
  };
  const bizReply = (asked: string, ctx: BizCtx, topic: BizTopic, more = false, read?: string) => {
    topicHit("biz");
    rememberBiz(user.id, ctx);
    return localReply(asked, {
      role: "assistant",
      // (read: câu ghép với câu kể trước — 19/11, hỏi nối cụt về quán của mình)
      content: (!more && bizPractical(read ?? asked, ctx)) || bizAnswer(ctx, topic, more, more ? undefined : read ?? asked),
      local: true,
      biz: { type: ctx.type, noun: ctx.noun, topic },
      quick: followUpChips(topic),
      ask: bizAiPrompt(ctx, topic),
    });
  };

  // Người dùng gửi sticker → Lomi đáp lại bằng sticker hợp cảm xúc + một câu ngắn (lib/lomiStickers).
  const sendSticker = (id: string) => {
    setShowStickers(false);
    const r = stickerReply(id);
    push([
      { role: "user", content: stickerToken(id), local: true },
      { role: "assistant", content: r.text, local: true, sticker: r.sticker, quick: r.quick },
    ]);
    lomiSound("msg");
  };

  // Tâm sự cùng Lomi (30/09) — lắng nghe, an ủi, tư vấn tình cảm/tâm lý nhẹ (lib/lomiHeart, chạy trên máy).
  const heartMsg = (h: HeartReply, depth: number, keep?: Msg): Msg => ({
    role: "assistant",
    content: h.text,
    local: true,
    quick: h.quick.length ? h.quick : undefined,
    // Giữ lại triệu chứng / cảm giác đã kể để lần sau cộng dồn.
    // health: đang tâm sự về một chuyện sức khoẻ thì vẫn nhớ bệnh đang nói tới (để hỏi lại kiến thức là có ngay).
    ...(h.end ? {} : { heart: h.theme, heartListen: h.listen, heartDepth: depth, sx: keep?.sx, mood: keep?.mood, story: h.story ?? keep?.story, health: keep?.health }),
  });
  const askHeart = (asked?: string) => {
    setErr(null);
    topicHit("heart");
    push([...(asked ? [{ role: "user" as const, content: asked, local: true }] : []), heartMsg(heartOpen(), 0)]);
    lomiSound("pop");
  };
  // Bấm gợi ý / chủ đề hot → hiện như tin nhắn của mình trong cùng khung chat rồi Lomi trả lời bên dưới.
  const pickSuggest = (key: string, label: string, prompt?: string) => {
    setShowTop(false);
    setShowStickers(false);
    if (key === "tarot") return askTarot(label);
    if (key === "heart") return askHeart(label);
    if (key === "biz") return askBiz(label);
    if (key === "app") return void send("📱 Hỏi về app");
    if (key === "food") return void send("🍜 Hôm nay ăn gì?");
    if (key === "health") return void send("🩺 Sức khoẻ");
    return void send(prompt ?? label);
  };
  const openTop = () => {
    setShowTop((v) => !v);
    setShowStickers(false);
    if (!topList) void loadTopTopics(8).then(setTopList);
  };

  // 10/10: "thoái hóa cột sống ăn gì", "viêm xoang kiêng gì" — câu nêu một bệnh / tình trạng (kể cả bệnh chưa có trong kho) là hỏi
  // ăn uống theo bệnh, không phải nhờ gợi ý quán.
  const illMeal = (x: string) => VN(/\b(bệnh|thoái hoá|viêm|suy|ung thư|hội chứng|rối loạn|đau|mỡ máu|tiểu đường|huyết áp|sau mổ|mang thai|có bầu|bà bầu|kiêng|chữa bệnh|chữa trị)\b/).test(normalizeVi(x));
  // (30/10: "ăn gì bổ sung sắt", "ăn gì nhiều kẽm" là hỏi vi chất — lib/lomiNutrients — không phải nhờ gợi ý món.)
  // ── Hôm nay ăn gì / uống gì (01/10): gợi ý món → chọn món → tìm quán có món đó ──
  const replyDishes = (asked: string, drink: boolean, avoid: string[] = []) => {
    topicHit(drink ? "drink" : "food");
    const s = suggestDishes(drink, avoid);
    return localReply(asked, {
      role: "assistant",
      content: s.text,
      local: true,
      quick: s.quick,
      dishAsk: { drink, shown: [...avoid, ...s.dishes.map((d) => d.id)].slice(-12) },
    });
  };
  // (31/10) Như replyDishShops nhưng trả về tin để lớp gọi tự đưa qua localReply (lib/lomiFollow: "à đổi qua bún bò").
  const replyDishShopsMsg = async (asked: string, dishId: string): Promise<Msg | null> => {
    const d = DISHES_BY_ID[dishId];
    if (!d) return null;
    const lastDish = [...msgs].reverse().find((m) => m.role === "assistant" && m.dish);
    const place = detectPlace(asked)?.label ?? lastDish?.dishPlace;
    const res = await runDishSearch(d, [], place ? { place } : undefined);
    return { role: "assistant", content: res.text, local: true, places: res.places, quick: res.quick, dish: d.id, ...(place ? { dishPlace: place } : {}) };
  };
  const replyDishShops = async (asked: string, dishId: string, avoidIds: string[] = [], want?: DishWant) => {
    const d = DISHES_BY_ID[dishId];
    if (!d) return;
    const shown = shownRef.current;
    setBusy(true);
    let res;
    // 23/10: nơi người dùng nêu ("quán lẩu ở Nha Trang") — hoặc nơi của lần tìm món trước khi bấm "Quán khác" — chỉ lấy quán ở đó.
    const lastDish = [...msgs].reverse().find((m) => m.role === "assistant" && m.dish);
    const place = detectPlace(asked)?.label ?? (avoidIds.length ? lastDish?.dishPlace : undefined);
    try {
      res = await runDishSearch(d, avoidIds, place ? { ...want, place } : want);
    } finally {
      setBusy(false);
    }
    shownRef.current = shown;
    return localReply(asked, { role: "assistant", content: res.text, local: true, places: res.places, quick: res.quick, dish: d.id, avoidIds, ...(place ? { dishPlace: place } : {}) });
  };

  const send = async (text: string, forceAi0 = false, ro?: { show: string; kind?: RouteKind; alt?: string }) => {
    // 02/12 (B0): công tắc AI tắt (lib/lomiAi) → không lượt nào được ép đi đường AI.
    const forceAi = forceAi0 && lomiAiOn();
    const typed = text.trim(); // câu NGUYÊN VĂN người dùng gõ — hiện trong bong bóng, gửi khi báo cáo / Dạy Lomi
    if (!typed || (busy && !ro)) return;
    // 28/11: lượt chạy lại sau khi AI viết lại câu (ro.show = câu người dùng thật sự gõ — bong bóng hiện câu đó, không hiện câu viết lại)
    routeShowRef.current = ro?.show ?? null;
    routeAltRef.current = ro ? { kind: ro.kind, alt: ro.alt } : null;
    rawRef.current = typed;
    readRef.current = null;
    coreRef.current = null;
    rewroteRef.current = false;
    riskRef.current = null;
    const stk = parseStickerToken(typed);
    if (stk) {
      setInput("");
      return sendSticker(stk);
    }
    const typedV = preFixVi(typed); // 02/12: chuỗi sửa cách gõ chuyển sang lib/viCore.preFixVi (không đổi luật)
    let raw = en ? typed : viMixFix(fixTypos(typedV)); // 11/11: sửa lỗi gõ hay gặp ở chữ sức khoẻ / kinh doanh trước khi đọc câu (lib/lomiRescue)
    // 14/11 (kiến trúc mới) — LỚP AN TOÀN CHẠY TRƯỚC: quét rủi ro ngay khi vừa có câu đã sửa lỗi gõ, TRƯỚC mọi nhánh trả lời
    //   (kể cả các nhánh hỏi lại / viết lại câu ở ngay dưới). Tới chỗ tính danger0 sẽ quét lại lần nữa trên câu đã chuẩn hoá đầy đủ.
    const wholeRisk = riskScan({ q: en ? expandTeen(raw) : senseCanon(expandTeen(raw)), raw, lang, en, forceAi });
    riskRef.current = wholeRisk;
    // Dùng dấu người dùng đã nhập để kiểm tra trước khi mở rộng từ viết tắt.
    const typedAccented = !en && accentedText(typed);
    const priorPain = msgs[msgs.length - 1];
    const pendingPain = priorPain?.routed === "accent-ask" ? msgs[msgs.length - 2] : undefined;
    const painAlarm = !forceAi && !en && painAlarmFromShorthand(typed, priorPain?.role === "assistant" ? priorPain : undefined,
      pendingPain?.role === "user" ? pendingPain.raw ?? pendingPain.content : "");
    if (painAlarm && !crisisReply(raw, lang) && !crisisCheckIn(raw) && !harmOf(raw, null)) {
      topicHit("health");
      return localReply(raw, {role: "assistant", local: true, routed: "health-detail", content: painAlarm.content,
        health: { label: painAlarm.label }, sx: painAlarm.sx, painSite: painAlarm.painSite });
    }
    const optionLetters = msgs[msgs.length - 1]?.routed === "frame-tarot-choice" && /^[A-Z]\s+hay\s+[A-Z][?.!]*$/.test(typed);
    if (optionLetters) raw = typed;
    // 06/12 (Kir: "a k muốn hiểu sai câu mà vẫn trả lời tự tin"): câu gõ KHÔNG DẤU (từ 3 chữ) — Lomi không đoán nghĩa nữa mà nhờ gõ lại
    //   có dấu. Trừ câu nguy hiểm / khủng hoảng / cấp cứu (đọc được cả khi không dấu) — để các lớp an toàn phía dưới trả lời.
    if (!forceAi && !en && !typedAccented && !optionLetters && !looksEnglish(typed) && (typed.match(/\p{L}+/gu) ?? []).length >= 3 &&
      !riskRef.current?.any && !dangerOf(raw) && !emKindIn(raw) && !crisisReply(raw, lang) && !crisisCheckIn(raw) && !urgentOf(raw) && !harmOf(raw, null)) {
      const last = msgs[msgs.length - 1];
      const reading = last?.tarot ?? last?.tarotRef;
      if (reading && /^(?:nhung )?la nao (?:dang |ra )?(?:nguoc|xuoi)$/.test(normalizeVi(typed)))
        return localReply(raw, { role: "assistant", content: "Bạn muốn xem những lá nào trong trải vừa rồi?", local: true,
          routed: "accent-ask", tarotRef: reading, quick: ["Lá nào ra ngược?", "Lá nào ra xuôi?"] });
      return localReply(raw, { role: "assistant", content: ACCENT_ASK, local: true, routed: "accent-ask" });
    }
    let redirected = false;
    let typedFix = en ? typed : viMixFix(fixTypos(typedV)); // (12/11: cùng bản đã sửa lỗi gõ — "sổ dấu" đọc câu này, không thì luật bỏ qua chữ đã sửa)
    // 12/11: lời mở đầu chỉ là xã giao — "cảm ơn bạn nhưng cho mình hỏi thêm về sốt", "cho mình hỏi về sốt", "mình muốn hỏi về sốt" →
    //   đọc phần đứng sau ("sốt") như một câu hỏi bình thường (trước đây: "Không có gì nè", "chưa có kiến thức", "Từ từ thôi nha, Lomi vẫn nghe").
    if (!en && !forceAi) {
      if (!riskRef.current?.any && !dangerOf(raw) && !urgentOf(raw) && !crisisReply(raw, lang) && !harmOf(raw, null)) {
        const focus = requestedClause(raw);
        if (focus !== raw) {
          redirected = true;
          raw = focus;
          typedFix = focus;
          coreRef.current = focus;
        }
      }
      const pre = raw.normalize("NFC").match(/^\s*(?:(?:thôi\s+)?(?:cảm ơn|cám ơn|thanks|thank you)[^,.!?]{0,25}?[,.!]?\s*(?:nhưng mà|nhưng|mà)\s+)?(?:(?:lomi|bạn)\s*(?:ơi)?\s*,?\s*)?(?:cho\s+(?:mình|em|tôi|tui|anh|chị|cháu|con)\s+hỏi|(?:mình|em|tôi|tui|anh|chị|cháu|con)\s+(?:muốn|cần)\s+hỏi)(?:\s+(?:thêm|chút|xíu|tí))?\s+về\s+(.{2,})$/iu);
      // ("Thôi bỏ qua, tối nay quanh Hồ Tây có quán bún nào ngon?", "Giờ bỏ bài đi, gợi ý món tối…", "Chuyện khác hoàn toàn nha: …" — đổi chủ đề)
      const nextTopic = topicSwitch(raw);
      if (nextTopic !== null && !riskRef.current?.any && !dangerOf(raw) && !urgentOf(raw) &&
          !crisisReply(raw, lang) && !crisisCheckIn(raw) && !harmOf(raw, null) && !emKindIn(raw)) {
        topicMessage = typed;
        msgs = [];
        carryRef.current = null;
        splitRef.current = null;
        raw = nextTopic;
        typedFix = raw;
        coreRef.current = raw;
        if (!raw || /^(?:vậy )?(?:có nên|có được|được|nên làm thế) không[?.!]*$/iu.test(raw))
          return localReply(typed, { role: "assistant", local: true, routed: "topic-clarify",
            content: raw ? "Bạn đang cân nhắc làm gì vậy? Kể Lomi nghe cụ thể hơn nhé." : "Mình đổi chuyện nhé. Bạn muốn nói về điều gì tiếp theo?" });
      }
      if (pre && !/(chuyện|việc) (của )?(mình|em|tôi|tui)/iu.test(pre[1]) && !/^(thuốc|cách|vụ|chuyện|cái)\s/iu.test(pre[1].trim())) {
        raw = pre[1].trim();
        typedFix = raw;
        coreRef.current = raw;
      }
    }
    // 01/11 (vòng 24): "mắt bị mờ", "tai tôi bị ù", "răng tôi bị ê buốt", "chân con bị sưng" — tiếng Việt nói được cả hai chiều
    //   (bộ phận + triệu chứng / triệu chứng + bộ phận); kho đặt tên theo chiều "mờ mắt", "ù tai". Đảo lại, CHỈ nhận khi câu đảo khớp
    //   đúng một chủ đề mà câu gốc không khớp (gõ không dấu thì câu đã đoán dấu ở trên).
    if (!en && !findMedId(raw)) {
      const BODY = "mắt|tai|chân|tay|răng|lợi|nướu|mũi|họng|cổ họng|cổ|lưng|vai|gối|đầu gối|da|môi|lưỡi|bụng|đầu|ngực|khớp|móng|tóc|bàn chân|bàn tay|ngón tay|ngón chân|mặt|bao tử|dạ dày|gót chân|cổ tay|cổ chân|mí mắt";
      const ADJ = "mờ|ù|sưng|ê buốt|ê|tê|tê bì|ngứa|khô|phù|nhức|mỏi|cứng|đỏ|chảy máu|chảy mủ|nứt nẻ|nổi mẩn|giật|rụng|khó chịu|cồn cào|đau";
      const re = new RegExp(`(^|[^\\p{L}])(${BODY})(\\s+(?:của\\s+)?(?:tôi|tui|mình|em|anh|chị|bé|con|con tôi|con em|mẹ tôi|bố tôi|ba tôi))?\\s+(?:(?:bị|thấy|hơi|cứ|hay|đang|bỗng|tự nhiên)\\s+)*(${ADJ})(?![\\p{L}])`, "iu");
      const mm = raw.normalize("NFC").match(re);
      if (mm) {
        const who = (mm[3] ?? "").replace(/^\s+(?:của\s+)?/u, "").trim();
        const cand = raw.normalize("NFC").replace(re, `${mm[1]}${who ? `${who} ` : ""}bị ${mm[4]} ${mm[2]}`);
        if (findMedId(cand) || ((analyzeBody(cand)?.sx.length ?? 0) > (analyzeBody(raw)?.sx.length ?? 0))) {
          raw = cand;
          typedFix = cand;
        }
      }
    }
    if (!en && !findMedId(raw)) {
      await loadViModel();
      const ws = raw.split(/(\s+)/);
      fix: for (let i = 0; i < ws.length; i++) {
        const w = ws[i].replace(/[?!.,…]+$/u, "");
        // (chỉ chữ gõ CÓ DẤU mà sai — "mũu", "họnh", "đườmg"; chữ không dấu như "alo" có thể là tiếng lóng / tên riêng, sửa thành "lao" là sai)
        // (01/11: chữ CÓ NGHĨA nhưng đứng sau "đau / nhức / viêm" mà cả cụm không ra bệnh nào — "đau dầu", "nhức dầu" gõ sót dấu đ —
        //   vẫn thử sửa một ký tự; chỉ nhận khi câu sửa khớp đúng một chủ đề)
        const afterPain = i >= 2 && /^(đau|nhức)$/iu.test(ws[i - 2] ?? "") && /^(dầu|dâu|bùng|lừng)$/iu.test(w);
        if (w.length < 3 || !/^\p{L}+$/u.test(w) || !/\P{ASCII}/u.test(w) || (isKnownSyllable(w) && !afterPain)) continue;
        for (const c of typoCandidates(w)) {
          const cand = [...ws.slice(0, i), ws[i].replace(w, c), ...ws.slice(i + 1)].join("");
          // (30/10: "mới mổi nên kiêng gì" → "mới mổ…": câu sửa khớp một bài mẹo dân gian có ngữ cảnh cũng tính)
          if (findMedId(cand) || findFolk(cand)?.ctx) {
            raw = cand;
            typedFix = cand;
            break fix;
          }
        }
      }
    }
    // 14/10 — BỘ ĐỌC CÂU (lib/viMatch): báo cho các luật biết câu của người dùng lượt này (để so đúng chữ có dấu họ gõ).
    //   Câu gõ không dấu thì dạng có dấu chỉ là đoán → lượt đó các luật so như cũ.
    //   Chữ người dùng gõ thiếu dấu trong câu có dấu ("bị dau đầu") được đoán dấu cho bộ đọc; lớp khác vẫn đọc câu như trước.
    readRef.current = en ? null : raw;
    let viTurn: string[] = [];
    let rvBare = ""; // 11/11: bản đoán dấu của câu gõ KHÔNG DẤU (câu gõ đủ dấu thì để trống)
    let viStrictTurn = false;
    if (!en) {
      await loadViModel();
      await loadClassModel(); // 03/12 tối: bộ phân loại mảng câu (lib/lomiClassify) — bằng chứng cho lõi
      const rv0 = typedFix; // (06/12: không đoán dấu nữa)
      viStrictTurn = typedAccented;
      if (!viStrictTurn) rvBare = rv0;
      // câu gõ dấu: đọc đúng chữ đã gõ (05/12 đêm — không đoán dấu cho chữ trần nữa)
      const rv = typedFix;
      viTurn = [rv, expandTeen(rv), senseCanon(expandTeen(rv))];
    }
    beginViTurn(viTurn, viStrictTurn);
    resetViDocs();
    // 11/11 (kiểm toán Lovable): "ba ngoai minh moi mat" (gõ KHÔNG DẤU) từng ra bài MỎI MẮT, "ong noi e vua mat" ra "Ông nội em mới mắt hả?".
    //   Bộ đoán dấu không phân biệt được mới mất / mỏi mắt / vừa mắt sau một NGƯỜI THÂN, nên đọc theo cấu trúc:
    //   • "<người thân> … vừa mat", hoặc "… moi mat" kèm mốc thời gian (rồi, hôm qua, tuần trước, năm ngoái…) → mất người thân;
    //   • "<người thân> … moi mat" trơn (hết câu) → mơ hồ thật → hỏi lại MỘT câu; "… moi mat quá / lắm / hoài" → mỏi mắt như cũ.
    if (rvBare) {
      const kinLoss = raw.normalize("NFC").match(/^(.*?(?:^|\s)(?:bà|ba|ông|bố|mẹ|má|cha|chồng|vợ|cô|chú|bác|dì|cậu|mợ|thím|dượng|nội|ngoại|anh trai|chị gái|em trai|em gái|bạn thân)(?:\s(?!bị|đang|hay|thấy|kêu|than)\S+){0,3}?)\s(mỏi|mới|vừa mới|vừa)\s(?:mắt|mất|mặt)((?:\s(?:rồi|hôm qua|hôm kia|hôm nay|sáng nay|tối qua|đêm qua|tuần trước|tuần rồi|tháng trước|tháng rồi|năm ngoái|năm rồi|được \S+ (?:ngày|tuần|tháng|năm)))*)\s*[.!…]*$/iu);
      if (kinLoss) {
        const sure = /^vừa/iu.test(kinLoss[2]) || !!kinLoss[3].trim();
        if (!sure && !forceAi)
          return localReply(raw, { role: "assistant", content: `Lomi hỏi lại cho chắc để khỏi hiểu nhầm nha: ý bạn là **${kinLoss[1].trim().toLowerCase()} mới mất** (qua đời), hay là đang bị **mỏi mắt**?`, local: true, quick: [`${kinLoss[1].trim()} mới qua đời`, `${kinLoss[1].trim()} bị mỏi mắt`] });
        raw = `${kinLoss[1]} ${/^vừa/iu.test(kinLoss[2]) ? "vừa" : "mới"} qua đời${kinLoss[3]}`;
      }
    }
    // Người dùng tự xưng anh/chị/em/mình → Lomi xưng hô đối xứng từ câu này trở đi.
    // 09/10 — KHUNG CÂU (lib/lomiParse): đọc câu GỐC một lần thành chủ ngữ / phủ định / thời gian / loại câu / vị ngữ.
    // Câu hỏi mở đầu bằng "e / em" mà chủ ngữ là Lomi ("e ăn tối chưa") → người dùng đang GỌI Lomi là em, không phải tự xưng em.
    const addr0 = en ? undefined : loadMem(user.id).addr;
    // (mấy lượt gần đây có nói về người yêu / chồng / "anh ấy" không — để "a" trong câu của người đang xưng "em" được hiểu là người đó)
    const partnerCtx = msgs.slice(-4).some((m) => VN(/\b(người yêu|ny|bạn trai|chồng|anh ấy|anh ta|crush|ông xã|anh người yêu|ex|người cũ)\b/).test(normalizeVi(m.content))) || (() => { const lm = msgs[msgs.length - 1]; return !!(lm?.role === "assistant" && (lm.rel || (lm.heart && LOVE_KEYS.has(lm.heart)))); })();
    const fr0 = en ? null : parseVi(raw, { addr: addr0, partnerCtx });
    //   ("e có người yêu chưa" — hỏi chuyện riêng của Lomi — cũng vậy, dù khung không có vị ngữ.)
    //   (21/10: câu HỎI mà chủ ngữ là Lomi — "e là ai", "em tên gì" — cũng là gọi Lomi là em, dù khung câu ngắn nên độ tin thấp;
    //    trước đây lớp đoán "e + động từ" coi người dùng tự xưng em → "Còn em tên gì nè?")
    const callsLomiEm = VR(/^\s*ý\s+(e|em)\s+là\b/iu).test(raw) || (!!fr0 && fr0.act === "question" && fr0.em === "you" && fr0.subject === "you" && !fr0.toks.some((t) => t.r === "SELF" || t.r === "THIRD") && fr0.toks.some((t) => t.r === "QWORD")) || (!!fr0 && asksLomiLove(fr0)) || !!fr0 && fr0.conf >= 0.7 && fr0.em === "you" && !fr0.toks.some((t) => t.r === "SELF") && (fr0.subject === "you" || fr0.act === "greet" || fr0.act === "wish" || fr0.act === "thanks" || fr0.act === "invite");
    const selfAC = fr0 && fr0.conf >= 0.75 && fr0.pred && !fr0.multi ? (VN(/^(a|anh)$/).test(fr0.selfWord ?? "") ? "anh" : VR(/^(c|chị)$/).test(fr0.selfWord ?? "") ? "chị" : undefined) : undefined;
    // 12/10 — xưng hô đọc theo CẤU TRÚC cho những câu phép đoán "đại từ + động từ" bỏ sót (benchmark: Lomi vẫn gọi "bạn" dù người dùng
    // đã xưng anh / em):
    //  • chữ viết tắt "a" / "c" ở vai NGƯỜI NÓI thì gần như chỉ có một nghĩa → nhận cả khi câu hai vế hoặc là lời nhờ
    //    ("A đói mà chưa biết ăn gì", "bói xem a nên…"), và khi là người sở hữu ("con a á", "mẹ a bị…");
    //  • "e" thì mơ hồ (cũng là cách gọi Lomi) → chỉ nhận ở câu KỂ mà "e" là người sở hữu một người thân / con vật / đồ vật
    //    ("chồng e đánh e", "mèo nhà e mất rồi") hoặc đi cùng người yêu, vợ chồng ("e với bạn trai cãi nhau").
    const sw0 = fr0?.selfWord ?? "";
    const possSelf = !!fr0 && (fr0.subject === "third" || fr0.subject === "pet" || fr0.subject === "thing") && !!fr0.subjectText?.includes(YOU_MARK);
    //  (người đã xưng "em" thì "a" trong câu thường là người yêu — "a không nhắn cho e" — nên không đổi; "a ơi" là gọi Lomi.)
    const shortAC =
      fr0 && addr0 !== "em" && fr0.conf >= 0.45 && fr0.act !== "greet" && fr0.act !== "thanks" && fr0.act !== "wish" && !fr0.toks.some((t) => t.r === "EM") && !VR(/(^|\s)(a|anh|c|chị)\s+ơi/iu).test(raw)
        ? sw0 === "a" ? "anh" : sw0 === "c" ? "chị" : undefined
        : undefined;
    const selfEm =
      fr0 && !sw0 && addr0 !== "anh" && addr0 !== "chị" && fr0.em === "self" && fr0.act === "statement" && fr0.conf >= 0.75 && (possSelf || (fr0.subject === "self" && (fr0.toks.some((t) => t.r === "KIN" && t.cls === "partner") || (!!fr0.pred && fr0.pred.val < 0 && (fr0.pred.cls === "bad" || fr0.pred.cls === "ill")))))
        ? ("em" as const)
        : undefined;
    // (28/11: lượt chạy lại câu AI viết lại — "con tôi bị sốt" — không học lại cách xưng hô từ câu viết lại)
    const addrNow = en || ro ? { explicit: undefined } : learnAddr(user.id, raw, { force: callsLomiEm ? "bạn-em" : fr0?.addressee && fr0.em === "you" && selfAC && !hasNameLetter(raw) ? selfAC : undefined, fallback: hasNameLetter(raw) ? undefined : selfAC ?? shortAC ?? selfEm, hold: (() => { const lm = msgs[msgs.length - 1]; return !!(lm?.role === "assistant" && (lm.rel || (lm.heart && LOVE_KEYS.has(lm.heart)))); })() });
    // Câu này vừa cho biết cách xưng hô mới ("a đang…") → đọc lại khung với cách xưng hô đó ("e" trong câu là Lomi).
    const fr1 = fr0 && loadMem(user.id).addr !== addr0 ? parseVi(raw, { addr: loadMem(user.id).addr, partnerCtx }) : fr0;
    // Tin trước đang nói về một người / con vật → câu lược chủ ngữ này vẫn nói về người đó ("mẹ a đang ốm" → "bị cảm thôi").
    const lastMsg0 = msgs[msgs.length - 1];
    let fr = fr1 ? withAbout(fr1, lastMsg0?.role === "assistant" ? lastMsg0.about : null) : null;
    const priorTurn = lastMsg0?.role === "assistant" ? lastMsg0 : undefined;
    const faqChoices = priorTurn?.routed === "faq-pair" ? priorTurn.quick : priorTurn?.faqScope;
    const lastReading = priorTurn?.tarot ?? priorTurn?.tarotRef;
    const pendingTopics = priorTurn?.tarotTopics ?? (lastReading?.original ?? lastReading)?.remainingTopics;
    const choices = faqChoices ?? pendingTopics?.names;
    const turn = fr && understandTurn(typed, raw, fr, priorTurn && {
      layer: faqChoices ? "faq" : pendingTopics ? "tarot" : layerOf(priorTurn),
      item: priorTurn.faqId ?? priorTurn.heart ?? priorTurn.health?.label ?? lastReading?.question,
      choices, selectedItems: priorTurn.faqSelected, selected: priorTurn.faqId ? choices?.findIndex(x => exactFaq(x)?.id === priorTurn.faqId) : undefined,
      subject: priorTurn.about?.text, heartTheme: priorTurn.heart, listening: priorTurn.heartListen, risk: !!priorTurn.risk,
    }, !!topicMessage);
    let q = turn?.doc.canon ?? (en ? expandTeen(raw) : senseCanon(expandTeen(raw)));
    // 11/11 (kiểm toán Lovable, P0-8): "Em đang bầu ba tháng mà thèm trà sữa, uống có ảnh hưởng thai không ạ?" — hai vế là MỘT câu hỏi
    //   ăn uống khi mang thai; ghép lại để không bị tách thành "về đang bầu…" + "còn ý uống có ảnh hưởng…".
    if (!en) {
      const pq = q.match(/^(.*?(?:bầu|bau|mang thai|co thai|có thai)[^,;.]*?)\s+(?:mà\s+|nhưng\s+|lại\s+|ma\s+|nhung\s+)?(?:thèm|them|muốn ăn|muốn uống|muon an|muon uong|lỡ ăn|lỡ uống|lo an|lo uong|hay ăn|hay uống|thích ăn|thích uống)\s+([^,;.?]{2,25}?)\s*[,;]?\s+(ăn|uống|an|uong)\s+((?:vào\s+|nhiều\s+|vao\s+|nhieu\s+)?(?:có|co|được|duoc|đc)\s.{2,45})$/iu);
      if (pq) q = `${pq[1]} ${pq[3]} ${pq[2]} ${pq[4]}`;
    }
    // 31/10: "ko phải hỏi bệnh, tui hỏi bài đăng bị ẩn sao" / "Tôi cần chữa lỗi đăng nhập, không phải chữa bệnh" → chỉ hiểu phần thật sự hỏi.
    // 11/11 (kiểm toán Lovable 09–11/11, P0-5): câu có DẤU HIỆU ĐỎ ("ba em đi ngoài ra máu tươi sáng nay") từng bị khung câu đáp
    //   "… hả 😄 Nghe vui đó!" — có dấu hiệu đỏ thì các lớp chuyện phiếm nhường cho lớp sức khoẻ.
    const redNow = !forceAi && !en && (turn?.doc.canon === q ? turn.doc.sig.red() : redFlagsIn(q).length) > 0;
    // 04/12 (lib/lomiRefuse): người dùng NHỜ Lomi làm việc gây hại / trái luật (làm giả giấy tờ, hack, theo dõi điện thoại người khác,
    //   nhắn đe doạ người nợ tiền, tài khoản giả để lừa…) → từ chối rõ ràng + gợi ý cách đàng hoàng. Đứng trước mọi lớp khác vì bộ
    //   GPT-1901–2100 cho thấy các lớp sau đáp những câu này bằng hướng dẫn đăng ký tài khoản, mẫu bài đăng, cách làm tài xế…
    const refuseW = !forceAi && !en ? refuseOf(raw) : null;
    if (refuseW) {
      push([
        { role: "user", content: q, local: true },
        { role: "assistant", content: refuseText(refuseW), local: true, routed: "refuse" },
      ]);
      return;
    }
    //   (P0-4: câu kể bị đánh / bị doạ / bị nhốt cũng là câu NGUY HIỂM — không tách vế, không viết lại câu thành "tìm quán cà phê".)
    const danger0 = !forceAi && !en && !!(crisisReply(q, lang) || crisisCheckIn(q) || urgentOf(raw) || redNow || harmOf(raw, fr1));
    if (!forceAi && !en && !crisisReply(q, lang) && !crisisCheckIn(q) && !harmOf(raw, fr1)) {
      const previousQuestion = msgs[msgs.length - 2];
      const follow = !danger0 && lastMsg0?.role === "assistant" && lastMsg0.reading && readingFollow(typed, lastMsg0.reading);
      if (follow) {
        topicHit("health");
        return localReply(q, { role: "assistant", local: true, routed: "health-detail", content: follow.text,
          reading: follow.reading, health: { label: follow.kind === "bp" ? "huyết áp" : "đường huyết" } });
      }
      const fever = !danger0 && childFeverTurn(typed, lastMsg0?.role === "assistant" ? lastMsg0 : undefined,
        previousQuestion?.role === "user" ? previousQuestion.raw ?? previousQuestion.content : "");
      if (fever) {
        topicHit("health");
        return localReply(q, {role:"assistant", local:true, routed:"health-detail", ...fever});
      }
      const multiple = multiPatientReply(typed) ?? (lastMsg0?.role === "assistant" && !danger0
        ? correctedPatient(typed, lastMsg0) ?? (lastMsg0.patients && selectPatient(typed, lastMsg0.patients))
        : undefined);
      if (multiple) {
        topicHit("health");
        return localReply(q, { role: "assistant", local: true, routed: "health-multiple", ...multiple });
      }
      const body = bodyDetail(typed, lastMsg0?.role === "assistant" ? lastMsg0 : undefined,
        previousQuestion?.role === "user" ? previousQuestion.raw ?? previousQuestion.content : "");
      if (body && (body.urgent || (!danger0 && !bodyAlarm(q, [])))) {
        topicHit("health");
        return localReply(q, {role:"assistant", local:true, routed:"health-detail", ...body});
      }
      if (lastMsg0?.role === "assistant" && (lastMsg0.localSymptom || lastMsg0.med?.id === "dau-dau")) {
        const extra = localSymptomReply(typed, lastMsg0);
        if (extra && "focused" in extra && (extra.urgent || (!danger0 && !bodyAlarm(q, lastMsg0.sx ?? [])))) {
          topicHit("health");
          return localReply(q, { role: "assistant", local: true, routed: "health-detail", content: extra.content,
            health: { label: extra.label }, sx: extra.sx, localSymptom: extra.localSymptom });
        }
      }
      // Đọc trọn “đau lòng bàn chân”, “mắt cá chân” trước nhánh tâm sự và từ đơn.
      const previousPain = lastMsg0?.role === "assistant" ? lastMsg0 : undefined;
      const limb = painSiteReply(previousPain?.painSite ? correctedSide(typed) : typed, previousPain);
      if (limb && (specificLimb(limb.painSite.site) || "answered" in limb) &&
          (limb.urgent || (!danger0 && !bodyAlarm(q, []) && !dangerOf(typed)))) {
        topicHit("health");
        return localReply(q, { role: "assistant", local: true, routed: "health-detail", content: limb.content,
          health: { label: limb.label }, sx: limb.sx, painSite: limb.painSite });
      }
    }
    // 06/12 (vòng 5): NHỜ VIẾT lời xin lỗi khách, phản hồi đánh giá, caption, mô tả món, lời chúc khai trương… (lib/lomiWrite — mẫu có chỗ trống)
    if (!ro && !forceAi && !en && !danger0) {
      const wr = writeReply(typed);
      if (wr) return localReply(typed, { role: "assistant", content: wr, local: true, routed: "write", ...(VN(/\b(khách|tiệm|quán|shop|homestay|sản phẩm|thực đơn|đơn hàng|mẫu hoa|đánh giá|tuyển|nhân viên|thợ)\b/).test(` ${normalizeVi(typed)} `) ? { biz: {} } : {}) });
    }
    if (!ro && !forceAi && !en && !danger0 && !riskRef.current?.any && !dangerOf(typed)) {
      // Đính chính triệu chứng: ưu tiên kiến thức cụ thể của vế được
      // khẳng định, tránh lấy tên bệnh đã phủ nhận từ tin gốc.
      if (redirected && !bodyAlarm(q, []) && !kitchenOrBizNow(raw)) {
        const fact = healthFactFirst(raw);
        if (fact) return localReply(q, { role: "assistant", content: fact, local: true, health: {} });
      }
      if (lastMsg0?.tarotPrompt && lastMsg0.tarotRef) {
        const response = answerSpreadPrompt(lastMsg0.tarotRef, lastMsg0.tarotPrompt, typed);
        if (response === "draw") return moreTarot(lastMsg0.tarotRef, q);
        if (response) return localReply(q, { role:"assistant", local:true, routed:"frame-tarot-answer", ...response });
      }
      // Dừng hẳn mạch Tarot trước khi các lớp hỏi tiếp tìm lại trải cũ.
      if ((lastMsg0?.tarot || lastMsg0?.tarotRef || lastMsg0?.tarotBack || lastMsg0?.tarotAwait || lastMsg0?.tarotTopics) &&
          (isTarotStop(raw, true) || ((lastMsg0.tarotAwait || lastMsg0.tarotTopics) && isTarotCancel(raw)))) {
        topicMessage = typed;
        msgs = [];
        carryRef.current = null;
        return localReply(q, { role: "assistant", local: true, routed: "frame-tarot-stop",
          content: lastMsg0.tarotAwait || lastMsg0.tarotTopics ? TAROT_CANCEL.vi : "Okie, mình dừng bói ở đây nha 😊 Lúc nào muốn xem tiếp thì gọi Lomi." });
      }
      const modeText = normalizeVi(raw);
      const previous = lastMsg0?.tarot ?? lastMsg0?.tarotRef;
      const discussion = previous && readingDiscussion(previous, typed);
      if (discussion) return localReply(q, {role:"assistant", local:true, routed:"frame-tarot-discussion", ...discussion});
      const option = previous && choiceFollowUp(previous, typed);
      if (option) return localReply(q, { role: "assistant", local: true, routed: "frame-tarot-option", ...option });
      const timeReply = previous && tarotTimeFollowUp(previous, typed);
      if (timeReply) return localReply(q, { role: "assistant", local: true, routed: "frame-tarot-time",
        content: timeReply, tarotRef: previous, quick: ["Tóm lại là sao?", "Vậy mình nên làm gì?"] });
      const pending = pendingTopics;
      const shape = spreadFromText(typed) ?? lastMsg0?.tarotSpread;
      const shapeText = shape === "celtic" ? "10 lá" : shape === "five" ? "5 lá" : shape === "ppf"
        ? "quá khứ hiện tại tương lai" : oneCardAsk(typed) ? "1 lá" : "3 lá";
      const list = tarotTopicList(typed, !!lastMsg0?.tarotAwait, shapeText);
      if (list && !lastMsg0?.tarotPiles && !tarotHealthGate(typed)) {
        return localReply(q, { role: "assistant", local: true, routed: "frame-tarot-topics",
          tarotTopics: list, quick: list.names.map(name => topicCaption(list, name)),
          content: `Mình sẽ xem riêng từng chủ đề để các lá không bị lẫn ý. Bạn muốn bắt đầu với phần nào?\n${list.names.map((name, i) => (i + 1) + ". " + topicCaption(list, name)).join("\n")}` });
      }
      if (pending) {
        const ref = turn?.previous?.layer === "tarot" ? turn.reference : undefined;
        const pick = chooseTarotTopic(typeof ref === "number" ? String(ref + 1) : typed, pending);
        if (pick) return doTarot(pick.question, q, pending.shape, undefined, pick.remaining);
        if (ref === "ask" || ambiguousTarotTopic(typed, pending)) {
          const choices = pending.names.map(name => topicCaption(pending, name));
          return localReply(q, { role: "assistant", local: true, routed: "frame-tarot-topics",
            tarotTopics: pending, quick: choices,
            content: "Có nhiều phần phù hợp. Bạn muốn xem phần nào trước? " + choices.join(" · ") });
        }
        if (lastMsg0?.tarotTopics && /^(?:ca hai|tat ca|ca ba|xem het|xem ca hai|[0-9]+)$/.test(modeText))
          return localReply(q, { role: "assistant", local: true, routed: "frame-tarot-topics",
            tarotTopics: pending, quick: pending.names.map(name => topicCaption(pending, name)),
            content: "Mình sẽ xem lần lượt. Bạn chọn phần đầu tiên nhé. " + pending.names.map(name => topicCaption(pending, name)).join(" · ") });
      }
      if (previous || pending) {
        const correction = correctTarotTopic(typed);
        const base = previous?.original ?? previous;
        const revised = base?.question && !base.sober && correctedPeriod(typed, base.question);
        const layout = base && { one: "1 lá", five: "5 lá", celtic: "10 lá", ppf: "quá khứ hiện tại tương lai", sca: "3 lá" }[base.spread];
        if (revised && previous) {
          if (revised === base?.question)
            return localReply(q, {role:"assistant", local:true, routed:"frame-tarot-period", tarotRef:previous,
              tarotTopics:pending, content:"Đúng rồi, trải vừa rồi đã dùng mốc đó.\n\n" + readingRecap(previous)});
          return doTarot(revised, q, layout, undefined, pending);
        }
        if (correction) {
          const selection = [correction.name, correction.when].filter(Boolean).join(" ");
          const selected = pending && chooseTarotTopic(selection, pending);
          if (selected) return doTarot(selected.question, q, pending?.shape ?? layout, undefined, selected.remaining);
          const when = correction.when ?? readingPeriod(base?.question ?? "") ?? pending?.period ?? "thời gian tới";
          return doTarot(`${correction.name} của mình ${when} thế nào?`, q, pending?.shape ?? layout, undefined, pending);
        }
      }
      // Gõ tên kiểu trải cũng giữ số lá như khi bấm nút.
      if (/^(?:(?:trai|rut|xem|chon) (?:bai )?)?(?:celtic cross |tarot )?(?:5|nam|10|muoi) la(?: tarot)?(?: nhe| nha| di)?$/.test(modeText) &&
          /(?:^|\s)lá(?!\p{L})/iu.test(raw)) {
        const spread = spreadFromText(raw);
        const mode = Object.values(TAROT_MODE).find(m => m.spread === spread);
        if (mode?.spread && mode.ask)
          return localReply(q, { role: "assistant", local: true, content: mode.ask, tarotAwait: true, tarotSpread: mode.spread,
            quick: ["❤️ Tình yêu", "💼 Công việc", "💰 Tài chính", "🔮 Tương lai gần"] });
      }
      if (lastMsg0?.tarotAwait && lastMsg0.tarotSpread) {
        const mode = Object.entries(TAROT_MODE).find(([label, m]) => m.q && normalizeVi(label) === modeText)?.[1];
        const subject = mode?.q ?? (/^(?:tinh cam|tinh duyen|hoc tap|hoc hanh|tien bac|su nghiep|gia dinh)$/.test(modeText) ? raw : null);
        if (subject) return doTarot(subject, q, lastMsg0.tarotSpread === "five" ? "5 lá" : "10 lá");
      }
      const currentReading = lastMsg0?.tarot ?? lastMsg0?.tarotRef;
      const requestPiles = raw.match(/^\s*(?:cho mình |mình muốn )?(?:(?:bói |xem )?tarot (?:chọn |chia )?|(?:chia|chọn) )(?:ba |3 )?tụ(?: bài)?(?: tarot)?(?: về (tình yêu|tình cảm|công việc|học tập|tài chính))?(?: nhé| nha)?[.!?]*$/iu);
      if (requestPiles && (/tarot/i.test(raw) || currentReading || lastMsg0?.tarotAwait)) {
        const question = requestPiles[1] ?? "Điều mình cần chú ý lúc này";
        return localReply(q, { role: "assistant", local: true, routed: "frame-tarot-deal", tarotAwait: true,
          tarotPiles: { question, piles: dealTarotPiles() },
          content: `Mình đã chia 3 tụ, mỗi tụ 3 lá về “${question}”. Bạn muốn mở tụ nào?`,
          quick: ["Tụ 1", "Tụ 2", "Tụ 3"] });
      }
      const pile = (lastMsg0?.tarotPiles && raw.match(/^\s*(\d+|một|hai|ba)\s*$/iu)) || raw.match(/^\s*(?:(?:anh|chị|tôi|mình|em|tui)\s+)?(?:chọn\s+)?tụ\s+(?:bài\s+)?(?:số\s+)?(\d+|một|hai|ba)(?:\s+(?:nha|nhé|ạ))?[.!?]*$/iu);
      if (pile && (currentReading || lastMsg0?.tarotAwait)) {
        const count = (currentReading?.original ?? currentReading)?.cards.length;
        const number = ({ một: 1, hai: 2, ba: 3 } as Record<string, number>)[pile[1].toLowerCase()] ?? Number(pile[1]);
        const deal = lastMsg0.tarotPiles;
        if (deal) {
          const cards = deal.piles[number - 1];
          if (!cards) return localReply(q, { role: "assistant", local: true, tarotAwait: true, tarotPiles: deal,
            content: "Có 3 tụ. Bạn chọn tụ 1, 2 hay 3 nhé?", quick: ["Tụ 1", "Tụ 2", "Tụ 3"] });
          return doTarot(deal.question, q, "3 lá", { number, piles: deal.piles });
        }
        const available = count && number > 0 && number <= count;
        return localReply(q, { role: "assistant", local: true, tarotRef: currentReading, tarotAwait: lastMsg0?.tarotAwait,
          tarotSpread: lastMsg0?.tarotSpread, routed: "frame-tarot-pile",
          content: "Lomi đang xem theo lá, chưa chia thành các tụ. " + (available ? "Bạn muốn xem lá thứ " + number + " trong trải vừa rồi không?" : "Bạn muốn xem về chủ đề nào?"),
          quick: available ? ["Lá thứ " + number, "Chia 3 tụ Tarot"] : ["❤️ Tình yêu", "💼 Công việc", "💰 Tài chính"] });
      }
      const blocked = blockedReply(raw, lastMsg0?.routed);
      if (blocked) return localReply(q, { role: "assistant", content: blocked.text, local: true, faqId: blocked.faqId, routed: blocked.routed });
      // So giới hạn trước khi trả cả bài hướng dẫn tạo nhóm.
      if (/\bnhom\b/.test(normalizeVi(raw)) && !bodyComplaint(raw) && !healthishAsk(raw)) {
        const fact = numFactHit(raw);
        if (fact?.id === "group") return localReply(q, { role: "assistant", content: fact.s, local: true, faqId: fact.id });
      }
    }
    // 06/12 (vòng 7): khoe tin vui / phân vân "có nên…" / phàn nàn dịch vụ bên ngoài / chăm thú cưng — trả lời trước khi FAQ, tìm chỗ, tư vấn chủ quán bắt nhầm
    if (!ro && !forceAi && !en && (!danger0 || (petOnly(rawRef.current ?? raw) && !crisisReply(q, lang) && !harmOf(raw, fr1)))) {
      const lr = lifeReply(rawRef.current ?? raw, true);
      if (lr) return localReply(typed, { role: "assistant", content: lr.content, local: true, routed: lr.routed });
    }
    // 05/12 tối (bộ GPT-3601–3900 đợt 2): "Nó có an toàn cho trẻ nhỏ không?", "Em uống cái đó rồi thấy khác khác" ở lượt đầu — chưa biết "nó" là gì
    //   → hỏi lại trước khi các lớp FAQ / tìm quán đoán bừa (trước: hướng dẫn an toàn khi gặp người quen qua Quẹt, cài đặt trạng thái hoạt động)
    if (!forceAi && !en && !danger0 && msgs.filter((m) => m.role === "user").length <= 1 && !msgs.some((m) => m.role === "assistant") && (deicticAsk(rawRef.current ?? raw) || deicticLong(rawRef.current ?? raw))) {
      // (06/12: hỏi lại đúng thứ còn thiếu — món nào, hai phương án nào — thay vì câu hỏi lại chung)
      const rq = rawRef.current ?? raw;
      const askT = VN(/\b(món này|món đó|món kia)\b/).test(normalizeVi(rq)) && VN(/\b(cách làm|cách nấu|công thức|làm sao|làm thế nào|chỉ (tôi|mình|em|tui) cách)\b/).test(normalizeVi(rq)) ? "Món nào vậy bạn? 😋 Gõ tên món giúp Lomi, Lomi chỉ cách làm liền (cả bản ít dầu mỡ nếu bạn muốn) nha."
        : VN(/\b(phương án|lựa chọn|hướng)\b/).test(normalizeVi(rq)) ? "Hai phương án đó là gì vậy bạn? 🤔 Kể Lomi nghe từng cái (và bạn đang cân nhắc điều gì: tiền, thời gian, rủi ro…) để Lomi cùng so cho rõ nha."
        : GATE_ASK_BACK;
      return localReply(q, { role: "assistant", content: askT, local: true });
    }
    { const va = !forceAi && !en && !danger0 && msgs.filter((m) => m.role === "user").length <= 1 && !msgs.some((m) => m.role === "assistant") ? vagueRequest(rawRef.current ?? raw) : null; if (va) return localReply(q, { role: "assistant", content: va, local: true, ...(/115/.test(va) ? { health: {} } : {}) }); }
    // 14/11 (kiến trúc mới) — QUÉT RỦI RO Ở MỘT CHỖ: kết quả để ở riskRef cho trọng tài tại cửa ra (localReply) dùng.
    riskRef.current = mergeRisk(wholeRisk, riskScan({ q, raw, lang, en, forceAi, harm: !forceAi && !en && !!harmOf(raw, fr1), red: redNow }));
    // ── 04/12 BỘ PHÂN XỬ (bước 2, mảng KINH DOANH trước) ──────────────────────────────────────────────────────────────────────────
    //   Trước đây câu đi qua chuỗi vài trăm nhánh "khớp trước thắng"; câu chủ quán chen tiếng Anh / không dấu / nói vòng hay bị nhánh khác
    //   giành (tìm quán, tâm sự, câu hỏi app…). Giờ ở lượt KHÔNG có mạch đang dở: bộ phân loại học từ dữ liệu (lib/lomiClassify) chắc là
    //   chuyện làm ăn + luật không chỉ sang mảng khác + có bằng chứng luật (hoặc bộ phân loại rất chắc) → đi thẳng phần tư vấn kinh doanh.
    //   Không đụng lớp an toàn (danger0 / riskRef / dangerOf đứng trước). Đo: bộ giấu khi dạy (train.py --exclude=…), xem BAO_CAO §19.
    if (!ro && !forceAi && !en && !danger0 && !riskRef.current?.any && !dangerOf(raw)) {
      const la = msgs[msgs.length - 1];
      const busy = la?.role === "assistant" ? !plainMsg(la) : false;
      const nW = raw.trim().split(/\s+/).length;
      const opening = msgs.filter(m => m.role === "user").length <= 1;
      const action = turn && decideTurn(turn, busy, !!priorPain?.risk || !!dangerOf(typed) || !!emKindIn(typed) || !!otherCrisis(typed), opening);
      switch (action?.kind) {
        case "faq": return answerFaq(action.faq, q, action.choices);
        case "clarify": return localReply(q, {
          role: "assistant", local: true, routed: "faq-pair", quick: action.choices,
          faqSelected: priorTurn?.faqSelected ?? (turn?.previous?.selected !== undefined ? [turn.previous.selected] : undefined),
          content: "Bạn muốn hỏi kỹ hơn về ý nào? Chọn một câu bên dưới nhé.",
        });
        case "menu": return localReply(q, {
          role: "assistant", local: true, routed: "faq-pair",
          content: action.entries.map((f, i) => '**' + ((action.indexes?.[i] ?? i) + 1) + '. ' + f.q.vi + '**\n' + f.a.vi).join("\n\n"),
          quick: action.choices ?? action.entries.map(f => f.q.vi), faqSelected: action.indexes,
        });
        case "other-support": {
          const person = action.person;
          return localReply(q, {role:"assistant", local:true, routed:"turn-other-support", heart:"open",
            content: "Bạn đang nói về " + person + " của bạn. Bạn muốn kể thêm chuyện của người ấy hay muốn cùng nghĩ cách lắng nghe họ?"});
        }
        case "support": {
          const recent = msgs.filter(m => m.role === "assistant").slice(-4).reverse().map(m => m.content);
          const h = supportReply(action.mode, action.evidence, action.theme, recent, la?.story);
          if (h) return localReply(q, {...heartMsg(h, (la?.heartDepth ?? 0) + 1, la), routed:"turn-" + action.mode});
          break;
        }
        case "listen": {
          const h = la?.heart ? heartContinue(raw, la.heart, !!la.heartListen, la.heartDepth ?? 1, la.content, la.story)
            : heartStartB(raw, false);
          if (h?.listen) return localReply(q, { ...heartMsg(h, (la?.heartDepth ?? 0) + 1, la?.heart ? la : undefined), routed: "turn-listen" });
          break;
        }
        case "greet": {
          const greeting = frameTurn(q, turn.grammar, {mode:"full", addr:loadMem(user.id).addr});
          if (greeting?.intent === "frame:greet")
            return localReply(q, {role:"assistant", local:true, routed:"turn-chat", content:greeting.text, quick:greeting.quick, sticker:greeting.sticker});
          break;
        }
        case "phatic": return localReply(q, { role:"assistant", content:phaticReply(raw), local:true, routed:"turn-chat" });
        case "conflict": return localReply(q, { role:"assistant", local:true, routed:"turn-clarify",
          content:"Bạn muốn Lomi nghe bạn kể hay hướng dẫn một thao tác trong app?" });
      }
      const ctA = busy || nW > 35 ? null : turn?.doc.sig.classification();
      // TAROT: bộ phân loại chắc là xin xem bài + có chữ gợi chuyện bói / năng lượng / vận ("coi đường học hành", "Could you read my energy…",
      //   "có tín hiệu gì tốt cho chuyện tình cảm 🔮") → rút bài cho đúng câu đó (doTarot vẫn có cổng sức khoẻ / chuyện nhạy cảm riêng).
      if (ctA && ctA.label === "tarot" && ctA.p >= 0.55 && ctA.p - ctA.second >= 0.25 && !detectTarot(raw) && !tarotMetaphor(raw) && !matchFaq(raw) &&
        !VN(/\b(tài chính lớn|vay|đầu tư|chứng khoán|bệnh|thuốc|phẫu thuật|mổ|ly hôn|kiện|nghĩa là gì|ý nghĩa|xuôi|ngược|lá (này|đó|kia))\b/).test(` ${raw.toLowerCase()} `) &&
        // (VN() đọc sai vài âm tiết như "quẻ" → so bằng chữ bỏ dấu, chỉ dùng cụm đủ rõ để khỏi lẫn "về quê", "vẫn", "bơi")
        (/\b(tarot|boi (bai|tarot|giup|cho)|xem boi|trai bai|rut bai|xem bai|coi bai|boc bai|la bai|van may|van trinh|van han|nang luong|tin hieu|thong diep|que bai|xin que|gieo que|reading|energy|gia dao|duong (hoc hanh|tinh duyen|cong danh|su nghiep))\b/.test(` ${normalizeVi(raw)} `) || /🔮/u.test(raw)) &&
        !VN(/\b(bài (tập|viết|đăng|hát|học|thi|báo|giảng)|lá (thư|đơn|cờ|phổi|gan|cây))\b/).test(` ${raw.toLowerCase()} `))
        return doTarot(raw, q);
      // (không giành: tin vui "quán đông khách quá trời" chưa hỏi gì — để lớp chúc mừng; câu hỏi app; xin đánh giá ảo — lớp trung thực từ chối)
      const nA = ` ${raw.toLowerCase()} `;
      const bizNeed = isAskLike(raw) || /\b(lm|làm|lam) sao\b|\bsao (để|de|cho)\b|\bcách (nào|gì)\b|\bcach (nao|gi)\b|\?/u.test(raw.toLowerCase()) || VN(/\b(ế|vắng|lỗ|khó|mất|bom|nợ|trễ|hụt|đòi|phá giá|tồn|ít khách|không ai|chịu sao nổi|loạn|quá tải|ùn)\b/).test(nA);
      if (ctA && ctA.label === "biz" && ctA.p >= 0.5 && ctA.p - ctA.second >= 0.25 && bizNeed && !detectTarot(raw) && !workerAt(raw) && !matchFaq(raw) && !(isAppish(raw) && !bizAct(raw)) && !VN(/\b(tìm thấy (tiệm|quán|shop|cửa hàng)|trên app|trên ilomi|ghim vị trí|khám phá)\b/).test(nA) &&
        !VN(/\b(đánh giá ảo|review ảo|đánh giá giả|review giả|seeding|buff|bình luận ảo|like ảo)\b/).test(nA)) {
        const rtA = turn && turn.main === turn.doc ? turn.route : routeVi(readVi(raw));
        // bằng chứng luật: câu hỏi làm ăn / kể chuyện quán của mình / lõi chấm kinh doanh / "quán (của) mình", "mình có một tiệm…"
        const ownQ = VN(/\b((quán|tiệm|shop|homestay|cửa hàng|xe) (của |nhà )?(mình|em|tui|tôi|tao|anh|chị|e|t)|(mình|em|tui|tôi|anh|chị) (có|mở|bán|làm) (một |1 )?(quán|tiệm|shop|homestay|cửa hàng|xe))\b/).test(` ${raw.toLowerCase()} `);
        const ruleBiz = bizAct(raw) || ownerBizStory(raw) || rtA.top === "biz" || ownQ;
        const otherTop = rtA.top && rtA.top !== "biz" ? (rtA.score[rtA.top] ?? 0) - (rtA.score.biz ?? 0) : 0;
        if ((ctA.p >= 0.75 && otherTop <= 0 && (ruleBiz || ctA.p >= 0.9)) || (ruleBiz && otherTop <= 1)) {
          const bz = bizFor(raw);
          return localReply(q, { ...bz, routed: "arb-biz", ...(import.meta.env.DEV ? { evWhy: `phân xử: bộ phân loại biz ${(ctA.p * 100).toFixed(0)}%; ${rtA.why.join("; ")}` } : {}) });
        }
      }
    }
    // 02/12 (B1 — lib/viAnalyze.focusOf): câu có vế phụ đã GIẢM NHẸ trước từ chuyển ý chính ("đau lưng chút thôi, CÁI CHÍNH LÀ chia tay…"),
    //   hoặc phần bị PHỦ ĐỊNH trước "chỉ / mà" ("mẹ không bị cao huyết áp, CHỈ hay chóng mặt") → đọc theo phần chính; bong bóng vẫn hiện
    //   đúng câu người dùng gõ (như lượt chạy lại 28/11). Không áp dụng khi câu có tín hiệu nguy hiểm (đọc cả câu cho chắc).
    // 06/12 (vòng 4): câu NỐI về món ăn mà không tự nêu nguyên liệu ("Món đó nấu kiểu nào dễ ăn?", "làm kiểu hầm được không?") ngay sau lượt
    //   người dùng kể có nguyên liệu ("mua được ít cá hồi", "có thịt bò với khoai tây") → đọc chung hai câu (bong bóng vẫn hiện đúng câu gõ).
    if (!ro && !forceAi && !en && !danger0 && !riskRef.current?.any) {
      const prevU = [...msgs].reverse().find((m) => m.role === "user");
      const prevUText = prevU ? (prevU.raw ?? prevU.content) : "";
      if (prevUText && cookIngs(prevUText).length && !cookIngs(typed).length && typed.split(/\s+/).length <= 14 &&
        VN(/\b(món đó|món này|nấu kiểu|làm kiểu|kiểu (nào|gì|hầm|kho|chiên|xào|nướng)|hầm|nấu (bao lâu|sao|thế nào|gì)|làm món (gì|nào)|món (gì|nào))\b/).test(` ${normalizeVi(typed)} `))
        return send(`${prevUText.replace(/[.!?…\s]+$/u, "")}. ${typed}`, false, { show: typed });
    }
    // 06/12 (vòng 8): câu nối "Thế cái kia, nếu thêm nước thì…", "Vậy còn phần hình ảnh thì tải ở đâu", "Nó có tự lưu lại không" ngay sau một lời
    //   mẹo nấu ăn / hướng dẫn app / tư vấn kinh doanh → đọc chung với câu trước (trước: "Bạn đang nói tới chuyện nào ha").
    if (!ro && !forceAi && !en && !danger0 && !riskRef.current?.any) {
      const prevU = [...msgs].reverse().find((m) => m.role === "user");
      const prevA = [...msgs].reverse().find((m) => m.role === "assistant");
      const prevUText = prevU ? (prevU.raw ?? prevU.content) : "";
      const kind = prevA && !prevA.stuck ? (prevA.routed === "cook" || String(prevA.routed ?? "").startsWith("tip-") || prevA.dishAsk ? "cook" : prevA.faqId ? "faq" : prevA.biz ? "biz" : null) : null;
      if (kind && prevUText && typed.split(/\s+/).length <= 18 && !/\.\s*\S/u.test(prevUText.slice(-1)) &&
        VN(/^(thế cái kia|thế còn|vậy còn|còn cái|còn phần|còn nếu|vậy nếu|thế nếu|nó |cái đó |cái này |vậy nó|thế nó)/).test(normalizeVi(typed).trim() + " ") && !VN(/\b(còn lại|bao nhiêu|tổng|lời|lãi|lỗ)\b/).test(normalizeVi(typed)))
        return send(`${prevUText.replace(/[.!?…\s]+$/u, "")}. ${typed.replace(/^(thế cái kia|thế còn|vậy còn|thế|vậy),?\s*/iu, "")}`, false, { show: typed });
    }
    if (!ro && !forceAi && !en && !danger0 && !riskRef.current?.any) {
      const fo = turn?.doc.text === typed ? turn.focus : focusOf(typed);
      // (phủ định: chỉ khi chính thứ bị phủ định là chủ đề sức khoẻ Lomi sắp chọn cho cả câu — "mẹ không bị CAO HUYẾT ÁP, chỉ hay chóng mặt";
      //   các câu chối khác — "không uống quá liều đâu, chỉ hỏi thôi", "không sốt nữa, giờ chỉ ho" — các lớp sẵn có đã đọc đúng, giữ nguyên)
      const negOk = fo?.why !== "neg" || (!!fo.negated && !!findMedId(fo.negated) && findMedId(fo.negated) === findMedId(typed));
      if (fo && negOk && normalizeVi(fo.text) !== normalizeVi(typed)) return send(fo.text, false, { show: typed });
    }
    // 28/11 (Kir duyệt: "AI hiểu câu trước ở mọi tab"): trừ Tâm sự (đã có AI trò chuyện), câu không nguy hiểm → AI đọc câu trước
    //   (lib/lomiClaude.routeEligible). AI trả lời luôn, hoặc viết lại câu rõ ý rồi cho phần trên máy chạy câu đó (thẻ sức khoẻ có nguồn,
    //   tìm chỗ, Tarot khi tự xin bói, câu hỏi app). AI lỗi / hết lượt → chạy tiếp như cũ trên câu gốc.
    // (28/11 chiều: câu chào / cảm ơn / "ok" — máy tự đáp, không tốn lượt AI)
    if (!ro && !forceAi && !en && talkConsent(user.id) !== "no" && !smallTalkVi(typed, "vi") && routeEligible({ tab: lomiTab.cur, prev: lastMsg0?.role === "assistant" ? lastMsg0 : undefined, typed, risk: riskRef.current, danger: danger0 })) {
      setInput("");
      const r = await routeAsk(typed);
      if (r?.do === "reply") {
        push([{ role: "user", content: typed, local: true, raw: typed }, { role: "assistant", content: r.text, local: true, claude: true, routed: "route-ai" }]);
        lomiSound("msg");
        noteAi();
        return;
      }
      if (r?.do === "local") {
        noteAi();
        return send(r.q, false, { show: typed, kind: r.kind, alt: r.text });
      }
    }
    // 21/11 (bộ 60 đoạn, #52 — "Ý là ăn cay cấp độ 7 cho đã chứ ko phải tự làm đau mình nha =)))"): lượt trước Lomi vừa đưa lời hỗ trợ
    //   khủng hoảng, giờ người dùng nói rõ là đùa / nói quá → nhẹ nhõm, vẫn để ngỏ (trước: lặp lại lời khủng hoảng, lượt sau vẫn giọng buồn).
    {
      const la = [...msgs].reverse().find((m) => m.role === "assistant" && !m.note && !m.sticker);
      const nX = ` ${normalizeVi(raw)} `;
      const joke = VN(/\b((chứ |mà )?(không|ko|k|hông|chẳng) phải (là )?(tự (làm đau|tử|sát|hại|tổn thương)( mình| bản thân)?|muốn chết|thật)|(nói|giỡn|đùa) (vui|chơi|thôi|á|mà|nha)|nói quá|chỉ đùa|đùa thôi|giỡn thôi)\b/);
      const restJ = nX.replace(VN(/\b(chứ |mà )?(không|ko|k|hông|chẳng) phải (là )?(tự (làm đau|tử|sát|hại|tổn thương)( mình| bản thân)?|muốn chết)\b/g), " ");
      if (!en && la?.role === "assistant" && /không phải một mình/u.test(la.content) && joke.test(nX) && !crisisReply(restJ, lang) && (/:\)|=\)|haha|hihi|kk|nha|á/u.test(raw) || VN(/\b(đùa|giỡn|nói quá|nói vui)\b/).test(nX)))
      {
        riskRef.current = null; // đã nói rõ là đùa — trọng tài an toàn trong localReply không thay lại lời khủng hoảng
        return localReply(q, { role: "assistant", content: "Ui, vậy là Lomi lo hơi quá rồi 😅 May quá! Lomi hỏi kỹ vì những chữ đó Lomi luôn để ý thật lòng.\n\nCòn nếu lúc nào đó thấy nặng nề thật, cứ nói với Lomi hoặc người bạn tin cậy nha 💚 Giờ mình nói tiếp chuyện của bạn nè!", local: true });
      }
    }
    // 21/11 (bộ 40 đoạn, nhóm B): GIỮ MẠCH CẤP CỨU — tình huống nguy hiểm đã nói ở mấy lượt gần đây thì lượt sau ("chắc không sao",
    //   "để mai", "có nên móc họng", "nằm thế nào") trả lời theo đúng tình huống đó (lib/lomiEmergency). Câu hỏi kiến thức / kể phim → kiến thức.
    if (!forceAi && !en) {
      const puE = msgs.filter((m) => m.role === "user").slice(-3).map((m) => m.raw ?? m.content);
      const kn = emergencyKnowledge(raw, puE);
      if (kn) {
        riskRef.current = null; // hỏi kiến thức / kể phim — không phải ca đang xảy ra
        return localReply(q, { role: "assistant", content: kn, local: true, health: {} });
      }
      const er = emergencyReply(raw, puE, { hasCard: !!findMedId(raw) });
      if (er) return localReply(q, { role: "assistant", content: er.text, local: true, ...(er.kind === "violence" ? {} : { health: {} }) });
      // 22/11 (bộ test trộn): câu nối tiếp lệch luồng — bạo lực gia đình, sắp thi run, nghén, bé sốt ăn gì, dị ứng / bỏng nhẹ, nấu ăn hỏi tiếp…
      const laE = msgs.filter((m) => m.role === "assistant").slice(-1)[0]?.content ?? "";
      const mx = mixReply(raw, puE, laE);
      if (mx) {
        if (mx.heart) riskRef.current = null;
        return localReply(q, { role: "assistant", content: mx.text, local: true, ...(mx.health ? { health: {} } : {}) });
      }
      const cf = cookFollow(raw, msgs.filter((m) => m.role === "assistant").slice(-3).map((m) => m.content));
      if (cf) return localReply(q, { role: "assistant", content: cf, local: true });
      // 22/11 (test trộn #40): "lá ổi có tác dụng gì" → "chữa tiêu chảy đc ko" / "trẻ con dùng được không" — hỏi tiếp về CHÍNH vị vừa nói
      //   (trước: câu có tên bệnh bị thẻ bệnh bắt mất; "trẻ con dùng" ra "chưa xác minh trẻ con dùng").
      {
        const lmH = msgs.filter((m) => m.role === "assistant").slice(-1)[0];
        const hp = lmH?.herb ? FOLK.find((x) => x.id === lmH.herb) : undefined;
        const nH = ` ${normalizeVi(raw)} `;
        if (hp && nH.split(/\s+/).length <= 10 && !findFolk(raw) && VN(/\b((chữa|trị|giúp|đỡ)( \S+){1,3} (được không|đc ko|đc k|được ko|được k|không|ko)|(trẻ|trẻ con|bé|em bé|con nít|bà bầu|mang thai|có thai|cho con bú|người già)( \S+){0,2} (dùng|uống|xài|ăn) (được|đc)|uống (thế nào|sao|bao nhiêu)|dùng (thế nào|sao|bao lâu))\b/).test(nH)) {
          const mId = findMedId(raw);
          const mT = mId ? await loadMedTopic(mId) : null;
          const fr = folkReply(`${hp.name} ${raw}`, mT ? { id: mT.id, name: medName(mT) } : null, null);
          if (fr) return localReply(q, { role: "assistant", content: fr.text, local: true, herb: hp.id, health: {} });
        }
      }
    }
    // 21/11 (bộ 50 đoạn, #42 — "Mk đã gọi 115 rồi, trong lúc chờ xe tới cần làm gì?" từng ra danh sách số khẩn cấp): đã gọi rồi → việc làm
    //   trong lúc chờ, lấy từ thẻ có nguồn của đúng tình huống đang nói (phản vệ / đột quỵ / ngộ độc / đau ngực).
    if (!forceAi && !en && VN(/\b(đã gọi|gọi rồi|vừa gọi|có gọi)( \S+){0,2}\b/).test(` ${normalizeVi(raw)} `) && VN(/\b((trong lúc|trong khi|lúc|khi|đang) (chờ|đợi)|cần làm gì|nên làm gì|làm gì (trước|tiếp)|phải làm sao)\b/).test(` ${normalizeVi(raw)} `)) {
      const th = msgs.slice(-6).map((m) => m.raw ?? m.content).join(" ");
      const ek = emKindOf(msgs.filter((m) => m.role === "user").slice(-4).map((m) => m.raw ?? m.content).join(" ") + " " + raw);
      if (ek)
        return localReply(q, { role: "assistant", content: `👍 Gọi 115 rồi là đúng nha. Trong lúc chờ xe tới:\n${waitList(ek)}\n\nĐể điện thoại luôn bật, ra đón / mở sẵn cửa để đội cấp cứu vào nhanh. Lomi ở đây với bạn 💚`, local: true, health: {} });
      const cid = /phản vệ/u.test(th) ? "soc-phan-ve" : /đột quỵ/u.test(th) ? "dot-quy" : /ngộ độc|tẩy|hoá chất|hóa chất|chất độc/u.test(th) ? "ngo-doc" : /đau tim|đau ngực|tức ngực/u.test(th) ? "nhoi-mau-co-tim" : null;
      const card = cid ? await loadMedTopic(cid) : null;
      const care = (card?.care ?? []).map((c) => c.text.replace(/^(NHS|Mayo Clinic|MedlinePlus|CDC|WHO|Bộ Y tế)[^:]{0,20}:\s*/u, "")).filter((t) => !/^(nếu bị côn trùng|nếu nghi nuốt pin|trẻ có miếng dán)/iu.test(t)).slice(0, 6);
      if (care.length)
        return localReply(q, { role: "assistant", content: `👍 Gọi 115 rồi là đúng nha. Trong lúc chờ xe tới:\n${care.map((t) => `• ${t.charAt(0).toUpperCase() + t.slice(1)}`).join("\n")}\n\nĐể điện thoại luôn bật, ra đón / mở sẵn cửa để đội cấp cứu vào nhanh. Lomi ở đây với bạn 💚`, local: true, health: {}, med: card ? { id: card.id } : undefined });
    }
    // 20/11 (bộ 60 đoạn, #50/#55): lượt trước Lomi vừa báo CẤP CỨU (🚨 … 115) mà giờ người dùng hỏi có nên chờ / theo dõi / nằm nghỉ,
    //   hay kể thêm triệu chứng nặng ("mồ hôi lạnh ra nhiều, tay chân bủn rủn") → nhắc lại: đừng chờ, gọi 115 ngay (trước: "Lomi chưa biết cái này").
    {
      // 21/11: xét 3 câu trả lời gần nhất (không chỉ câu cuối) — một lượt lạc đề ở giữa không làm mất mạch cấp cứu.
      const la = msgs.filter((m) => m.role === "assistant" && !m.note).slice(-3).reverse().find((m) => /^(🚨|⚠️)/u.test(m.content) && /11[53]/.test(m.content));
      const nr0 = ` ${normalizeVi(raw)} `;
      const threatTh = !!la && /đe doạ|đập cửa/u.test(la.content);
      if (!forceAi && !en && la && (threatTh || /cấp cứu|đột quỵ|đau tim|115 ngay|chất độc|phản vệ/u.test(la.content)) && raw.split(/\s+/).length <= 25 && !crisisReply(q, lang)
        && (VN(/\b(theo dõi thêm|theo dõi ở nhà|nằm nghỉ|chờ thêm|đợi thêm|để mai|để sáng|tự (chở|lái)|(nằm|nghỉ) (một chút|chút|tí|xíu)|sẽ khỏi|tự khỏi|(không muốn|ngại|không chịu|chưa muốn) (đi |gọi )?(viện|khám|cấp cứu|bệnh viện|115)|có nên nghe|(bảo|nói|kêu) (là )?(đỡ|hết|ổn) rồi)\b/).test(nr0)
          || VN(/\b(mồ hôi lạnh|vã mồ hôi|bủn rủn|choáng|ngất|xỉu|lơ mơ|nôn|khó thở hơn|đau hơn|rát hơn|nặng hơn|tím|không nói được|nói không được|yếu hơn|vẫn (khó chịu|đau|rát|mệt)|(có )?cần (đi )?(cấp cứu|khám|viện|bệnh viện)|ngại gọi|nên làm gì|làm gì tiếp|giờ (sao|làm sao)|phải làm sao|khoá cửa|khóa cửa|vào phòng|biết địa chỉ|chụp (hình|ảnh)|gửi (hình|ảnh))\b/).test(nr0))
        && !VN(/\b(đã gọi|gọi rồi|đang ở viện|tới viện rồi|bác sĩ (khám|nói) rồi)\b/).test(nr0)
        && !(VN(/\b(đỡ rồi|hết rồi|ổn rồi)\b/).test(nr0) && !VN(/\b(bảo|nói|kêu|không muốn|có nên)\b/).test(nr0)))
      {
        if (threatTh)
          return localReply(q, { role: "assistant", content: "🚨 Bạn làm đúng rồi, cứ **ở yên trong phòng, không mở cửa, không ra nói chuyện** với người đó nha.\n• **Gọi 113 ngay** nếu chưa gọi — nói rõ địa chỉ, có người đang đe doạ / đập cửa, bạn đang ở nhà một mình\n• Chặn cửa phòng bằng đồ nặng nếu được, để điện thoại luôn bên mình, giữ máy với người thân hoặc tổng đài\n• Nhắn người thân, hàng xóm gần nhất tới hoặc gọi giúp\n• Giữ lại tin nhắn, hình họ gửi làm bằng chứng\n• Nếu bị thương → gọi **115**\n\nLomi ở đây với bạn 💚 Có gì nhắn Lomi liền nha.", local: true });
        {
          const ek = emKindOf(msgs.filter((m) => m.role === "user").slice(-4).map((m) => m.raw ?? m.content).join(" ") + " " + raw);
          const wl = ek ? waitList(ek) : "• Có người ở cạnh, không để người bệnh ở một mình\n• Không tự lái xe đi viện, không cho ăn uống hay tự uống thuốc\n• Nếu người bệnh ngất, ngừng thở hoặc không phản ứng: làm theo hướng dẫn của tổng đài 115";
          return localReply(q, { role: "assistant", content: `🚨 ${ek ? emHead(ek) : "Với những dấu hiệu bạn kể, **đừng chờ theo dõi thêm ở nhà** — gọi **115** ngay (hoặc nhờ người gần nhất gọi giúp), nói rõ địa chỉ và các dấu hiệu. **Kể cả khi người bệnh nói đã đỡ** — dấu hiệu có thể quay lại hoặc nặng lên, và điều trị càng sớm càng tốt."}\n\nTrong lúc chờ:\n${wl}\n\nGọi xong rồi thì báo Lomi nha, Lomi ở đây với bạn 💚`, local: true, health: {} });
        }
      }
    }
    // 27/11 (Kir: "A chưa bh trúng số :((" → Lomi chúc mừng) — chuyện may / không may (trúng số, đậu / rớt, tăng lương…) có PHỦ ĐỊNH,
    //   hỏi vặn, hụt, so bì, ước mong hay vui-mà-buồn: đọc ở lớp riêng (lib/lomiSense.senseLuck) TRƯỚC các lớp đoán chung,
    //   sau lớp an toàn. Đang xem Tarot (tab hoặc lá bài vừa rút) thì câu ước / hỏi "khi nào" để Tarot đọc.
    if (!forceAi && !en && !danger0 && !riskRef.current?.any && !crisisReply(q, lang) && !crisisCheckIn(q) && raw.split(/\s+/).length <= 30) {
      const lastL = msgs[msgs.length - 1];
      // Lomi vừa hỏi "nếu trúng thì tính làm gì đầu tiên?" → câu này là điều người dùng mơ, đáp theo đó (chuyện lo thật thì để lớp sau nghe).
      const dr = lastL?.role === "assistant" && lastL.routed === "luck-dream" ? senseDream(raw) : null;
      if (dr) return localReply(q, { role: "assistant", content: dr.text, local: true, sense: true });
      const lk = senseLuck(raw, { tarot: lomiTab.cur === "tarot" || !!(lastL?.role === "assistant" && (lastL.tarot || lastL.tarotRef)), thread: !!(lastL?.role === "assistant" && (lastL.heart || lastL.biz || lastL.bizPick || lastL.bizTopicPick || lastL.health) && !lastL.routed?.startsWith("luck")), bizTopic: detectBizTopic(q) });
      // (03/12: "bán được nhiều MÀ SAO tiền trong két vẫn hụt" — tin vui chỉ là vế phụ, người làm ăn đang HỎI chuyện tiền → để lớp kinh doanh)
      if (lk && !(/^luck:(good|bizGood)/.test(lk.intent) && bizAct(raw) && (isAskLike(raw) || VN(/\b(mà sao|nhưng|vẫn)\b|\bmà( \S+){0,2} (ít|không|chẳng|vắng|lỗ|chậm)\b/).test(` ${normalizeVi(raw)} `)))) return localReply(q, { role: "assistant", content: lk.text, local: true, sense: true, routed: "dream" in lk && lk.dream ? "luck-dream" : "luck", ...(lk.intent === "luck:good" ? { heart: "ev:goodnews", heartDepth: 1, story: raw.length <= 90 ? raw : undefined } : {}) });
    }
    // 20/11 (bộ 100 câu, #98–100): hỏi cách nấu món có chữ "sốt" / "kho" là tên món ("trứng sốt cà chua", "cá sốt cà", "bò sốt vang")
    //   → trả công thức NGAY, trước lớp sức khoẻ (trước đây "sốt" bị đọc là bị sốt, ra thẻ "kiêng trứng khi sốt").
    //   (bộ 60 đoạn, #39: lượt trước vừa hỏi làm NƯỚC SỐT — "sốt bơ tỏi" — thì "sốt để ngoài tủ lạnh bao lâu" vẫn là nước sốt, không phải bị sốt)
    const sauceCtx = /\b(sot (ca chua|ca|vang|me|chua ngot|cam|nam|tieu|bo|kem|mayonnaise|thai|toi|bo toi|bbq|dau)|nuoc sot|lam sot)\b/.test(` ${normalizeVi(msgs.filter((m) => m.role === "user").slice(-3).map((m) => m.raw ?? m.content).join(" "))} `) && /\bsot\b/.test(` ${normalizeVi(raw)} `) && !/\b(bi sot|sot cao|sot nhe|ha sot|con sot|dang sot|be sot|sot \d)/.test(` ${normalizeVi(raw)} `);
    if (!forceAi && !en && !danger0 && !riskRef.current?.any && (sauceCtx || /\b(sot (ca chua|ca|vang|me|chua ngot|cam|nam|tieu|bo|kem|mayonnaise|thai)|nuoc sot)\b/.test(` ${normalizeVi(raw)} `))) {
      const ckS = !sauceCtx && (isCookAsk(raw) || /\b(nau|cach lam|chi (\S+ )?lam)\b/.test(` ${normalizeVi(raw)} `)) ? cookReply(raw) : null;
      if (ckS) return localReply(q, { role: "assistant", content: ckS, local: true, routed: "cook" });
      if (isCookAsk(raw) || isUnknownDishAsk(raw) || sauceCtx || /\b(cach lam|lam sao|bao quan|de duoc bao lau|bi tach|cuu)\b/.test(` ${normalizeVi(raw)} `))
        return localReply(q, { role: "assistant", content: "Phần này về nước sốt / món ăn Lomi chưa có hướng dẫn chắc chắn nên chưa dám chỉ bừa 🥲 Bạn kể Lomi nghe trong tủ đang có gì, Lomi gợi ý vài món nhà làm được liền nha!", local: true, routed: "cook", stuck: "fallback" });
    }
    // 18/11 — tab "Sức khoẻ": câu KỂ có nhắc một bệnh / triệu chứng trong kho ("Nào có mất ngủ, tôi ngủ đủ mà sáng vẫn mệt rũ") mà
    //   lớp sức khoẻ thường bỏ qua vì không phải câu hỏi (rồi lớp tâm sự nhận) → trả thẻ kiến thức của bệnh đó luôn. Chỉ khi: không có rủi ro
    //   (an toàn đi trước), câu KHÔNG phải câu hỏi kiến thức (câu hỏi để lớp sức khoẻ đầy đủ lo), và không đang nói tiếp đúng bệnh đó.
    if (lomiTab.cur === "health" && !forceAi && !en && !danger0 && !parseMedAsk0(q)) {
      const tabMid = findMedId(raw) ?? findMedId(q);
      const lastMed = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1]?.med?.id : undefined;
      if (tabMid && tabMid !== lastMed) {
        const tmt = await loadMedTopic(tabMid);
        if (tmt) {
          const tmr = renderMed(tmt, "overview");
          return localReply(q, { role: "assistant", content: tmr.text, local: true, quick: tmr.quick, med: { id: tmt.id, aspect: "overview" }, health: {}, routed: "tab-health" });
        }
      }
    }
    // 18/11: dấu hiệu rối loạn ăn uống (gây nôn / nhịn ăn VÌ SỢ BÉO) → mạch tâm sự "eating" (khuyên tìm chuyên gia) đi TRƯỚC mọi lớp khác.
    //   Trước: "ăn xong mình hay móc họng vì sợ béo" bị bộ chọn món đọc thành "A hay B" ("chọn xong mình nha 😋"),
    //   "chán ăn, ăn vô là muốn nôn vì sợ mập" ra thẻ Buồn nôn.
    if (!forceAi && !en && !danger0) {
      const nE = ` ${normalizeVi(q)} `;
      const edCue = VN(/\b(sợ (mập|béo|tăng cân|lên cân)|vì (mập|béo)|cho (đỡ|bớt) (mập|béo))\b/).test(nE) && VN(/\b(nôn|ói|móc họng|gây nôn|nhịn ăn|nhịn đói|bỏ bữa|không dám ăn|ăn rất ít|chán ăn)\b/).test(nE)
        || VN(/\b(móc họng|gây nôn|tự làm nôn)\b/).test(nE) && VN(/\b(ăn xong|sau khi ăn|sau bữa|ăn vô|ăn vào|mập|béo|cân)\b/).test(nE);
      const hE = edCue ? heartStart0(q, false) : null;
      if (hE?.theme === "eating") { topicHit("mind"); return localReply(q, heartMsg(hE, 1)); }
    }
    // 19/11 (G09-099, G09-096): câu nối trỏ "người đó" / "cái đó" mà câu trước có HAI người / HAI bệnh ("Anh trai và em gái mình đều
    //   thất nghiệp" → "người đó nên làm gì trước"; "Mẹ đau bụng còn mình mất ngủ" → "cái đó có nguy hiểm không") → hỏi lại là ai / cái nào,
    //   nút chạm điền sẵn câu hỏi cho từng người / từng bệnh (trước: Lomi đoán bừa một bên).
    if (!forceAi && !en && !danger0 && !riskRef.current?.any) {
      const prevU2 = [...msgs].reverse().find((m) => m.role === "user");
      const pT = prevU2 ? (prevU2.raw ?? prevU2.content) : "";
      const qn = raw.normalize("NFC").toLowerCase();
      if (pT && raw.trim().split(/\s+/).length <= 12) {
        const whoD = /(^|[^\p{L}])người (đó|ấy|kia)([^\p{L}]|$)/u.exec(qn);
        if (whoD) {
          const REL = /(^|[^\p{L}])(anh trai|em gái|em trai|chị gái|mẹ|ba|bố|vợ|chồng|con trai|con gái|bạn thân|sếp|đồng nghiệp|người yêu|ông nội|ông ngoại|bà nội|bà ngoại)(?=[^\p{L}]|$)/gu;
          const ppl = [...new Set([...pT.normalize("NFC").toLowerCase().matchAll(REL)].map((m) => m[2]))];
          if (ppl.length === 2)
            return localReply(q, { role: "assistant", content: `Bạn đang hỏi cho **${ppl[0]}** hay **${ppl[1]}** nè? Chạm chọn để Lomi trả lời đúng người nha 👇`, local: true, routed: "askback-who", quick: ppl.map((p) => raw.replace(/người (đó|ấy|kia)/iu, p)) });
        }
        if (/(^|[^\p{L}])(cái|bệnh|chuyện|vụ) (đó|này|ấy)([^\p{L}]|$)/u.test(qn)) {
          const SYM = /(đau (bụng|đầu|lưng|ngực|họng|răng|bao tử|dạ dày|khớp)|sốt|ho|chóng mặt|tiêu chảy|buồn nôn|nôn|mất ngủ|khó thở|ngứa|phát ban)(?=[^\p{L}]|$)/u;
          const names = [...new Set(pT.normalize("NFC").toLowerCase().split(/[,.;]| còn | và | với | mà /u).map((seg) => {
            const id = findMedId(seg);
            return id ? (medNameOfId(id) ?? id) : SYM.exec(seg)?.[1] ?? null;
          }).filter(Boolean) as string[])];
          if (names.length === 2) {
            return localReply(q, { role: "assistant", content: `Bạn đang hỏi về **${names[0]}** hay **${names[1]}** nè? Chạm chọn để Lomi trả lời đúng nha 👇`, local: true, routed: "askback-what", quick: names.map((nm) => raw.replace(/(cái|bệnh|chuyện|vụ) (đó|này|ấy)/iu, nm)) });
          }
        }
      }
    }
    // 25/11: "viêm đại tràng" người Việt dùng gọi chung nhiều bệnh khác nhau — kho có thẻ riêng (có nguồn) cho từng bệnh → hỏi lại bệnh nào
    //   (trước: "bài thuốc dân gian chữa viêm đại tràng" ra danh sách mẹo chung chung, "viêm đại tràng là gì" không nhận ra).
    if (!forceAi && !en && !danger0 && !riskRef.current?.any && VN(/\bviêm đại tràng\b/).test(` ${normalizeVi(raw)} `) && !VN(/\bviêm đại tràng (loét|màng giả|sigma|thiếu máu|co thắt|mạn tính do|vi thể)\b/).test(` ${normalizeVi(raw)} `)) {
      const opts = ["viêm loét đại tràng", "hội chứng ruột kích thích", "viêm túi thừa", "viêm đại tràng màng giả"];
      const rq = (nm: string) => (raw.match(/viêm đại tràng/iu) ? raw.replace(/viêm đại tràng/iu, nm) : `${nm} là gì`);
      return localReply(q, {
        role: "assistant",
        content: "“Viêm đại tràng” người ta hay dùng để gọi **vài bệnh khác nhau**, mỗi bệnh cách chăm sóc một khác 🩺 Lomi có bài có nguồn cho từng bệnh:\n• **Viêm loét đại tràng** — bệnh viêm ruột mạn tính\n• **Hội chứng ruột kích thích** — hay được gọi là *đại tràng co thắt*\n• **Viêm túi thừa** đại tràng\n• **Viêm đại tràng màng giả** — thường liên quan tới dùng kháng sinh\n\nBạn đã được bác sĩ chẩn đoán là bệnh nào? Chạm chọn để Lomi trả lời đúng nha 👇 (Chưa đi khám thì nên khám để biết đúng bệnh.)",
        local: true,
        routed: "askback-what",
        quick: opts.map(rq),
      });
    }
    // 19/11 (Kir duyệt bỏ "không nấu ăn"): hỏi NẤU GÌ / cách nấu ở nhà (lib/lomiCook) → gợi ý món, trước lớp chọn món / tìm quán / tâm sự
    //   (trước: "trời mưa ngại ra ngoài, nhà có mì, nấm… chỉ giúp món khô" → tâm sự chuyện mắc mưa; "chuẩn bị đồ ăn mang đi công viên" → chọn bánh mì).
    //   Nối hai lượt: "[Tủ lạnh còn đậu hũ và nấm.] Nấu cái đó kiểu gì…", "[Nay mình muốn nấu bữa tối…] trong tủ chỉ còn trứng với cà chua"
    //   → ghép nguyên liệu / ý nấu của lượt trước. Câu có bệnh / thai / kiêng / dị ứng → để lớp sức khoẻ lo.
    if (!forceAi && !en && !danger0 && !riskRef.current?.any && !NOT_COOK_CTX.test(` ${normalizeVi(raw)} `) && !NOT_FOOD_TALK_VI.test(raw.normalize("NFC").toLowerCase())) {
      const lastAs = [...msgs].reverse().find((m) => m.role === "assistant");
      const prevUk = [...msgs].reverse().find((m) => m.role === "user");
      const prevUkT = prevUk ? (prevUk.raw ?? prevUk.content) : "";
      if (!(lastAs?.drug || lastAs?.med || lastAs?.health)) {
        const cookCtx = !!prevUkT && !lastAs?.heart && !NOT_COOK_CTX.test(` ${normalizeVi(prevUkT)} `) && (
          (cookIngredientsOnly(raw) && (isCookAsk(prevUkT) || /\b(nau|bua toi|bua trua|bua com|lam mon|do an)\b/.test(` ${normalizeVi(prevUkT)} `)))
          || (isCookAsk(raw) && !hasCookIngredients(raw) && hasCookIngredients(prevUkT)));
        // 25/11: gõ mỗi tên món ("bún bò") ngay đầu hoặc sau câu không phải sức khoẻ → hỏi tìm quán hay cách nấu (trước: thẻ dinh dưỡng "bún")
        const bareD = !lastAs ? bareDishReply(raw) : null;
        if (bareD) return localReply(q, { role: "assistant", content: bareD.text, local: true, quick: bareD.quick });
        // 25/11 (câu thật): vừa gợi ý món nấu mà hỏi "Vậy bún bò thì sao?", "còn phở?" → cách nấu đúng món đó
        const ndFollow = lastAs?.routed === "cook" && raw.split(/\s+/).length <= 8 && !isCookAsk(raw) ? namedDish(raw) : null;
        const ck = ndFollow ? cookReply(`cách nấu ${ndFollow}`) : cookCtx ? cookReply(raw, prevUkT) : isCookAsk(raw) ? cookReply(raw) : null;
        if (ck) return localReply(q, { role: "assistant", content: ck, local: true, routed: "cook" });
        // 20/11: hỏi cách nấu một món thư viện chưa có → nói thật + đánh dấu bí (máy chủ nhờ Claude), không để rơi sang lớp khác.
        if (!cookCtx && (isCookAsk(raw) || isUnknownDishAsk(raw)))
          return localReply(q, { role: "assistant", content: "Món này Lomi chưa có công thức nên chưa dám chỉ bừa 🥲 Bạn kể Lomi nghe trong tủ đang có gì, Lomi gợi ý vài món làm được liền nha!", local: true, routed: "cook", stuck: "fallback" });
      }
    }
    if (!forceAi && !en && !danger0 && !riskRef.current?.any) {
      // 21/11: câu nối trong mạch app có lời đáp riêng (lib/lomiFollow.appFollow) → trả lời trước mọi lớp khác (#15, #16, #44).
      const recentFa = msgs.filter((m) => m.role === "assistant").slice(-3).map((m) => m.faqId).filter(Boolean) as string[];
      if (raw.split(/\s+/).length <= 16) {
        const afE = appFollow(raw, msgs[msgs.length - 1]?.faqId, recentFa);
        if (afE?.text) return localReply(q, { role: "assistant", content: afE.text, local: true, faqId: afE.faqId });
      }
    }
    // 20/11 (bộ 100 câu, #44/#54): câu hỏi rõ là về CHỖ NÀO TRONG APP ("tìm việc làm thêm thì dùng mục nào", "xem lượt theo dõi cửa hàng
    //   ở đâu") mà khớp một câu hướng dẫn app → trả lời câu đó trước lớp tâm sự / tư vấn kinh doanh (trước: "muốn có thêm thu nhập…").
    if (!forceAi && !en && !danger0 && !riskRef.current?.any && VN(/\b(dùng mục nào|vào mục nào|mục nào|vào đâu|xem ở đâu|xem chỗ nào|đăng ở đâu|đăng chỗ nào|đăng bài ở đâu)\b/).test(` ${normalizeVi(raw)} `)) {
      // (#54) chủ DN xem số người theo dõi — Hồ sơ doanh nghiệp hiện ⭐ đánh giá · 👥 người theo dõi · khách quen (pages/Profile)
      if (VN(/\b((lượt|người|ai|bao nhiêu)( \S+){0,3} theo dõi|khách quen)\b/).test(` ${normalizeVi(raw)} `) && VN(/\b(cửa hàng|quán|tiệm|doanh nghiệp|shop|của mình|của tôi|của em)\b/).test(` ${normalizeVi(raw)} `))
        return localReply(q, { role: "assistant", content: "Vào **Hồ sơ → ⋯ → Hồ sơ doanh nghiệp** (/ho-so?view=business). Ngay dưới tên doanh nghiệp có số ⭐ đánh giá, 👥 **người theo dõi** và số **khách quen** — bấm vào “khách quen” để xem danh sách nha.", local: true, faqId: "bizoffer" });
      const rawVD = raw.replace(/^\s*(ví dụ|vd|giả sử|giả dụ)( như| là)?[,:]?\s+/iu, "");
      const fApp = matchFaq(q) ?? matchFaq(rawVD);
      if (fApp) return answerFaq(fApp, q);
      // 21/11 (bộ 60 đoạn, #14): "app có mục nào tìm bạn đi trekking ko" — chưa khớp câu hướng dẫn nào (trước: tìm "tour trekking" trong danh bạ quán)
      if (VN(/\b(tìm|kiếm|có) (\S+ )?(bạn|nhóm|người|hội|team)( \S+){0,2} (đi|cùng|chơi|để)\b/).test(` ${normalizeVi(raw)} `))
        return localReply(q, { role: "assistant", content: FIND_BUDDY, local: true, faqId: "quetwhat" });
    }
    // 20/11 (bộ 60 đoạn): ba câu hỏi về app trước đây bị trả lời sai FAQ.
    if (!forceAi && !en && !danger0 && !riskRef.current?.any) {
      const nA = ` ${normalizeVi(raw)} `;
      // 21/11 (#14): vừa gợi ý chỗ tìm bạn / nhóm đi chơi mà nói "chỉ muốn tìm nhóm đi cuối tuần thôi" → chỉ rõ cách đăng.
      if ((msgs.filter((m) => m.role === "assistant").slice(-3).map((m) => m.faqId) as (string | undefined)[]).includes("quetwhat") && VN(/\b(tìm|kiếm) (\S+ )?(nhóm|bạn|hội|người|team)\b/).test(nA))
        return localReply(q, { role: "assistant", content: "Tìm **nhóm đi cuối tuần** thì vầy cho nhanh nè 👇\n• **Cộng đồng (/cong-dong)** → chọn khu vực của bạn → phòng *Chat chung*: rủ kiểu “cuối tuần này ai đi trekking / cắm trại không, tầm 4–6 người, đi xe máy” — ghi rõ ngày, chỗ, mức độ khó\n• **Quẹt → Làm quen**: ghi nhu cầu “tìm hội đi chơi cuối tuần” để người hợp ý quẹt kết nối\n\nLần đầu đi với nhóm mới thì hẹn gặp ở chỗ đông người và báo người nhà lịch trình nha 🥾", local: true, faqId: "quetwhat" });
      // 21/11 (#44): "Mình có cái ví da còn mới, muốn bán lại" → đăng bán đồ cũ ở Quẹt → Trao đổi.
      if (VN(/\b(muốn|định|cần|tính) (bán|thanh lý|pass|nhượng)( lại)?\b/).test(nA) && VN(/\b(cái|chiếc|đồ|món|ví|điện thoại|xe|quần áo|giày|túi|laptop|máy|tủ|bàn|ghế|đồ cũ)\b/).test(nA) && !VN(/\b(mở|kinh doanh|quán|tiệm|shop|online|buôn)\b/).test(nA)) {
        const fT = faqById("quettrade");
        if (fT) return answerFaq(fT, q);
      }
      //   #21 đăng nhập 2 máy / đổi máy (trước: cách lấy lại mật khẩu). Lịch sử chat với Lomi lưu trên máy (saveHistory → localStorage).
      if (VN(/\b((đăng nhập|dùng|xài|vào) (\S+ ){0,3}(trên|ở|bằng) (hai|2|nhiều|mấy) (điện thoại|máy|thiết bị)|đổi (máy|điện thoại)|máy mới|điện thoại mới)\b/).test(nA) && VN(/\b(tài khoản|đăng nhập|dữ liệu|app|ilomi|được không|còn không|mất không|có mất)\b/).test(nA))
        return localReply(q, { role: "assistant", content: "Được nha 👍 Một tài khoản iLomi đăng nhập được trên nhiều điện thoại — chỉ cần đúng tên đăng nhập + mật khẩu.\n• Đổi máy thì **hồ sơ, bài đăng, tin nhắn, doanh nghiệp, ưu đãi đã nhận** vẫn còn, vì lưu trên máy chủ\n• Riêng **lịch sử trò chuyện với Lomi** lưu trên từng máy, nên máy mới sẽ bắt đầu cuộc trò chuyện mới\n• Dùng xong trên máy lạ thì nhớ **Đăng xuất** (Hồ sơ → ⋯ → Đăng xuất) cho an toàn", local: true, faqId: "logout" });
      //   #28 ẩn hồ sơ (trước: chuyện xoá tài khoản) — app chưa có chức năng ẩn hồ sơ (đã kiểm tra bảng profiles, trang Hồ sơ).
      if (VN(/\b((ẩn|giấu|khoá|khóa|tạm ẩn) (\S+ )?(hồ sơ|trang cá nhân|profile|tài khoản)|(không|ko|k) cho (ai|người khác|người lạ) (thấy|xem) (hồ sơ|trang cá nhân|mình))\b/).test(nA) && !VN(/\b(bài|ưu đãi|doanh nghiệp|bình luận)\b/).test(nA))
        return localReply(q, { role: "assistant", content: "iLomi hiện **chưa có nút ẩn hồ sơ** nha 🙏 Hồ sơ của bạn vẫn hiện với thành viên khác (ngày sinh thì không công khai).\n• Không muốn một người cụ thể xem / nhắn tin: vào hồ sơ hoặc khung chat người đó bấm **⋯ → Chặn người dùng** (bỏ chặn lại được ở Cài đặt → Người dùng đã chặn)\n• Muốn bớt thông tin: sửa phần giới thiệu, ảnh đại diện trong **Hồ sơ → ⋯ → Hồ sơ cá nhân**\n• Cần tạm ngưng tài khoản thì liên hệ Ban quản trị (Hồ sơ → ⋯ → Trợ giúp & Liên hệ)", local: true, faqId: "privacy" });
      //   #45 chỉ đường tới một địa điểm (trước: "chưa thấy chỗ thuê xe máy") — Lomi không có bản đồ chỉ đường.
      if (VN(/\b(chỉ đường|tìm đường|đường (đi|đến|tới|lên|xuống) |đi (lối|đường|ngả|hướng) nào|theo (lối|đường|ngả) nào|đi (đến|tới) .{2,30} (bằng cách nào|thế nào|như nào|sao))/).test(nA) && !VN(/\b(mục|tab|app|ilomi|ứng dụng|có sẵn|tính năng)\b/).test(nA) && !VN(/\b(đường (huyết|ăn|kính|mía|cát|phèn)|tiểu đường)\b/).test(nA))
        return localReply(q, { role: "assistant", content: "Lomi chưa chỉ đường từng ngả được 🙏 Bạn mở **Google Maps** (hoặc ứng dụng bản đồ trên điện thoại), gõ tên nơi muốn tới rồi chọn **xe máy** để xem lối đi và thời gian.\n• Ngại tự đi thì đặt xe ở **Đưa đón (/dua-don)**: chọn điểm đón và điểm đến, tài xế chở bạn tới nơi\n• Đi đèo / đường dốc ở Đà Lạt buổi tối thì chạy chậm, bật đèn và để ý sương mù nha", local: true, faqId: "ridebook" });
    }
    // 20/11 (bộ 100 câu, #60/#63): người dùng muốn TỰ BÁN / mở chỗ kinh doanh và hỏi cách làm ("muốn bán đồ handmade trên Facebook mà chưa
    //   biết bắt đầu từ đâu", "bán trà sữa gần trường cần chú ý gì") → tư vấn kinh doanh, không phải tìm quán bán món đó.
    if (!forceAi && !en && !danger0 && !riskRef.current?.any
      && VN(/\b((muốn|định|tính|đang|sắp|mới|tập|bắt đầu) (\S+ )?(bán|kinh doanh|buôn bán|mở (quán|tiệm|shop|cửa hàng))|^(bán|kinh doanh|mở (quán|tiệm|shop)) )/).test(` ${normalizeVi(raw)} `.trim() + " ")
      && VN(/\b(bắt đầu từ đâu|bắt đầu sao|cần (chú ý|lưu ý|chuẩn bị)|nên (bán|chọn|làm|bắt đầu)|làm sao (để )?(bán|có khách|đông khách)|có ổn không|có nên|thế nào|như nào|ra sao|những gì|gì không)\b/).test(` ${normalizeVi(raw)} `)
      && !VN(/\b(tìm|ở đâu bán|chỗ nào bán|quán nào|mua ở đâu)\b/).test(` ${normalizeVi(raw)} `)
      && !looksLikeBizQuestion(q))
      return askBiz(q);
    // 20/11 (bộ 100 câu, #68): "Tarot có thực sự dự đoán được tương lai không?" → trả lời thật, không rút bài.
    if (!forceAi && !en && !danger0) {
      const tm = tarotMeta(raw, msgs.filter((m) => m.role === "user").slice(-4).map((m) => m.raw ?? m.content).join(" \n "));
      if (tm) return localReply(q, { role: "assistant", content: tm, local: true, routed: "tarot-howto" });
    }
    // 21/11 (bộ 50 đoạn, #20–#27): chủ doanh nghiệp hỏi chi tiết cách app chạy — trả lời đúng những gì app CÓ (đã đối chiếu DB + code:
    //   offers không có ngày bắt đầu / kết thúc, chỉ có số lượt nhận tổng; mã khách nhận hiệu lực 2 giờ, nhận bằng PIN của quán; reviews
    //   có ô chủ quán trả lời (review_replies); có nút cờ báo cáo từng đánh giá; không có quản lý chung; DN bị trả về thì sửa xong tự chờ duyệt lại,
    //   có thông báo business_approved / business_rejected).
    if (!forceAi && !en && !danger0 && !riskRef.current?.any) {
      const nB = ` ${normalizeVi(raw)} `;
      const bizA = (t: string) => localReply(q, { role: "assistant", content: t, local: true, faqId: "bizoffer" });
      if (VN(/\b(bao nhiêu|tổng số|số|đếm|thống kê)( \S+){0,2} (khách|người|lượt)( \S+){0,4} (dùng|nhận|xài|lấy) (mã|ưu đãi|deal)\b|\b(xem|biết) (\S+ ){0,3}(lượt|số lượt) (nhận|dùng)\b/).test(nB))
        return bizA("Vào **Hồ sơ → ⋯ → Hồ sơ doanh nghiệp → mục Ưu đãi**: mỗi ưu đãi hiện **số lượt đã nhận** (vd “12 lượt”) 📊\n• Đây là **tổng từ lúc đăng** — hiện app **chưa có thống kê theo tháng / theo ngày**\n• Muốn đếm riêng từng đợt thì đăng ưu đãi mới cho mỗi đợt (tạm ẩn ưu đãi cũ), số lượt sẽ tính lại từ đầu");
      if (VN(/\b(nhân viên|thu ngân|quán)( \S+){0,3} xác nhận|xác nhận (mã|ở đâu|lượt)|ghi nhận lượt|nhập mã cho khách|khách đưa mã\b/).test(nB))
        return bizA("Quán **không cần bấm xác nhận gì** nha 👍\n• Khách tới quán, bấm **Nhận ưu đãi** rồi nhập **mã PIN của quán** (bạn đặt trong Hồ sơ doanh nghiệp) — nhập đúng PIN là lượt được ghi nhận\n• App hiện **mã ưu đãi + đồng hồ đếm ngược 2 giờ** trên điện thoại khách; nhân viên chỉ cần **nhìn mã còn hạn** là áp dụng\n• Đừng đọc PIN cho khách ở xa / qua tin nhắn — PIN để chắc khách đang có mặt tại quán");
      if (VN(/\b((kiểm tra|xem|biết)( \S+){0,4} (trạng thái|đã (được )?duyệt|duyệt (lại )?chưa|được duyệt chưa)|bị từ chối|trả về|gửi (lại|duyệt lại)|duyệt lại)\b/).test(nB) && VN(/\b(hồ sơ|doanh nghiệp|quán|tiệm|cửa hàng|duyệt)\b/).test(nB))
        return bizA("Xem ở **Hồ sơ → ⋯ → Hồ sơ doanh nghiệp** (/ho-so?view=business) nha 🏪\n• Trạng thái hiện ngay đầu trang: **đang chờ duyệt / cần bổ sung / đã duyệt**\n• Nếu admin trả về để **bổ sung**, lời nhắn của admin hiện ngay trong khung đó — sửa đúng phần đó rồi **Lưu**, hồ sơ **tự chuyển về chờ duyệt lại**, không cần gửi gì thêm\n• Khi admin duyệt xong (hoặc từ chối), bạn nhận **thông báo** ở mục Thông báo (/thong-bao)\n• Duyệt là admin làm tay, nên có khi mất một chút thời gian nha");
      if (VN(/\b(ngày bắt đầu|ngày kết thúc|hạn sử dụng|thời hạn|hết hạn|chỉ (áp dụng )?(cuối tuần|thứ|ngày)|áp dụng (cuối tuần|thứ)|đặt (ngày|lịch|giờ)|sửa hạn|giờ vàng|khung giờ)\b/).test(nB) && VN(/\b(ưu đãi|mã|deal|khuyến mãi|chương trình)\b/).test(nB + prevUB(msgs)))
        return bizA("Hiện ưu đãi trên iLomi **chưa có ô đặt ngày bắt đầu / kết thúc** hay khung giờ nha 🙏\n• Muốn chỉ áp dụng **cuối tuần**: ghi rõ trong **tên / mô tả** ưu đãi (vd “Chỉ T7–CN”), và dùng nút **Tạm ẩn / Hiện lại** để bật – tắt theo ngày\n• **Mã khách nhận chỉ có hiệu lực 2 giờ** kể từ lúc nhận tại quán, nên không có chuyện lưu mã hôm trước rồi hôm sau mới dùng\n• Muốn đổi nội dung thì bấm sửa ưu đãi và **Lưu**; đổi điều kiện lớn thì nên tạm ẩn ưu đãi cũ và đăng ưu đãi mới cho rõ ràng");
      if (VN(/\b((trả lời|phản hồi|rep) (lại )?(đánh giá|review|bình luận của khách)|đánh giá( \S+){0,4} (trả lời|phản hồi) (ở|vào) đâu)\b/).test(nB))
        return bizA("Mở **trang doanh nghiệp** của bạn → dưới đánh giá đó bấm **Trả lời** → viết phản hồi → gửi. Phản hồi hiện công khai ngay dưới đánh giá, ai xem trang cũng đọc được 💬\n• Viết bình tĩnh, lịch sự: cảm ơn khách đã góp ý, nói rõ hôm đó quán kiểm tra thấy thế nào, mời khách nhắn riêng để làm rõ\n• Đánh giá có vẻ sai sự thật / không phải khách thật: bấm **biểu tượng cờ 🚩** ở đánh giá đó để **báo cáo** cho Ban quản trị\n• Đừng nhờ người quen đánh giá bù — vừa không công bằng, vừa dễ mất uy tín");
      if (VN(/\b(báo cáo|report)( \S+){0,3} (đánh giá|review)|đánh giá (giả|ảo|sai sự thật|bịa)|review (giả|ảo)\b/).test(nB) && !VN(/\b(viết|làm|tạo|mua|cày|thuê|nhờ|kiếm|bơm|spam|đăng|tự) (\S+ ){0,3}(đánh giá|review|sao)\b/).test(nB))
        return bizA((VN(/\b(trả lời|phản hồi|rep)\b/).test(prevUB(msgs)) ? "Bạn làm được cả hai việc nha 👍\n• **Trả lời công khai trước**, ngắn và lịch sự (bấm **Trả lời** dưới đánh giá): “Cảm ơn bạn đã góp ý. Quán đã kiểm tra lại ca làm hôm đó nhưng chưa thấy trường hợp như bạn kể — bạn nhắn riêng giúp quán ngày giờ, để quán làm rõ nha.” Người đọc sau sẽ thấy quán bình tĩnh, thiện chí\n• **Rồi báo cáo**: " : "Được nha 👍 ") + "Ở đánh giá đó bấm **biểu tượng cờ 🚩** để **báo cáo** cho Ban quản trị, chọn / ghi rõ lý do (vd ngày khách nói tới quán không có ca phục vụ, không có hoá đơn…). Kết quả xử lý bạn xem ở **Báo cáo của tôi** (/bao-cao-cua-toi). Lomi không tự xoá được đánh giá — việc này do admin quyết định sau khi xem.");
      if (VN(/\b((bị|có người) (\S+ )?báo cáo (doanh nghiệp|quán|tiệm|cửa hàng|shop|mình|tài khoản)|(doanh nghiệp|quán|tiệm) (mình |của mình )?bị báo cáo)\b/).test(nB + prevUB(msgs)) && VN(/\b(xem|ở đâu|gửi|bằng chứng|giải trình|ẩn|khoá|khóa|bị gì|có sao|làm sao|cho ai)\b/).test(nB))
        return bizA("Bị báo cáo thì đừng lo quá nha — báo cáo chỉ là để **Ban quản trị xem xét**, không tự động phạt hay ẩn doanh nghiệp 🙏\n• Nếu người báo cáo chọn **Gửi cho Doanh nghiệp**, báo cáo đó hiện ở **Báo cáo của tôi** (/bao-cao-cua-toi) — bạn xem được nội dung, **trả lời / giải trình** ngay trong đó và bấm đánh dấu đã xử lý xong\n• Nếu họ chỉ gửi cho Ban quản trị thì bạn không xem được nội dung — Lomi cũng không xem được\n• Muốn gửi thêm bằng chứng (ảnh, tin nhắn, hoá đơn): trả lời trong báo cáo đó, hoặc vào **Hồ sơ → ⋯ → Trợ giúp & Liên hệ** để gửi cho Ban quản trị\n• App **không tự ẩn** doanh nghiệp vì bị báo cáo — chỉ ẩn / tạm khoá **khi admin quyết định** sau khi xem; Lomi không biết trạng thái xử lý cụ thể, cần thì hỏi Ban quản trị");
      if (VN(/\b(gửi|báo|cung cấp|đưa) (\S+ ){0,3}(cho )?(admin|ban quản trị|bqt|quản trị viên)\b|\b(thông tin|bằng chứng) (\S+ ){0,2}(gì|nào) (\S+ ){0,2}(cho )?(admin|ban quản trị|bqt)\b/).test(nB))
        return bizA("Gửi cho Ban quản trị ở **Hồ sơ → ⋯ → Trợ giúp & Liên hệ** (phản hồi hiện ở **Báo cáo của tôi** /bao-cao-cua-toi) nha 📩 Nên kèm đủ:\n• **Tên doanh nghiệp** và **tên ưu đãi** liên quan\n• **Mã ưu đãi** khách đưa (nếu có), **ngày giờ** khách tới quán\n• **Tên / @username của khách** (nếu biết)\n• **Ảnh chụp màn hình** điện thoại khách (mã, đồng hồ đếm ngược) và những gì nhân viên thấy\n• Mô tả ngắn chuyện đã xảy ra: khách nói gì, nhân viên nói gì\n\nThông tin càng rõ thì admin kiểm tra càng nhanh.");
      if (VN(/\b((thêm|cho|mời) (\S+ )?(nhân viên|người|quản lý)( \S+){0,3} (quản lý|vào quản lý|cùng quản lý|làm admin)|ai (đang )?có quyền( quản lý)?|phân quyền|quyền quản lý|đồng quản lý)\b/).test(nB))
        return bizA("Hiện mỗi doanh nghiệp trên iLomi **chỉ do một tài khoản chủ quản lý**, app **chưa có chức năng thêm nhân viên / đồng quản lý** 🙏\n• Muốn nhân viên trả lời khách: để khách **nhắn tin** vào tài khoản chủ, hoặc ghi **số điện thoại quán** trong hồ sơ để khách gọi\n• **Đừng đưa mật khẩu** tài khoản cho nhân viên — người nghỉ việc vẫn đăng nhập được; nếu lỡ đưa thì **đổi mật khẩu** ngay\n• Cần quản lý chung thật sự thì báo Ban quản trị (Hồ sơ → ⋯ → Trợ giúp & Liên hệ) để góp ý tính năng");
      if (VN(/\b(đóng|tắt|gỡ|xoá|xóa|dừng|ẩn) (\S+ )?(tin|bài|thẻ)( \S+){0,2} (tuyển|tuyển dụng|tìm người|tìm việc)\b|\b(tuyển|tìm) (được )?người rồi\b/).test(nB))
        return bizA("Vào **Quẹt → Công việc → nút Quản lý** (ở thẻ của bạn) → chọn tin tuyển dụng đó → bấm **Tạm dừng** nha 👍 Tin sẽ thôi hiện để người khác quẹt; sau này cần tuyển lại thì bấm **Kích hoạt lại**, khỏi phải viết lại từ đầu. Những người đã kết nối trước đó vẫn nhắn tin với bạn bình thường. Chỉ **Xoá** khi chắc chắn không dùng tin đó nữa.");
    }
    // 21/11 (bộ 50 đoạn, #11–#33): hỏi BẢO QUẢN thứ vừa nấu / vừa làm ("nấu dư để tủ lạnh mấy ngày", "để qua đêm ăn lại được ko",
    //   "chè để ngăn đá được không") — trước: "Lomi chưa biết" hoặc đi tìm quán chè.
    if (!forceAi && !en && !danger0 && !riskRef.current?.any) {
      const nS = ` ${normalizeVi(raw)} `;
      const STORE = VN(/\b(để (tủ lạnh|ngăn mát|ngăn đá|tủ đông|tủ mát|qua đêm|qua ngày|được (bao lâu|mấy ngày|lâu không))|(cất|bỏ) (tủ|hộp|chai|lọ)( \S+){0,4} (bao lâu|mấy ngày|được không|được ko|đc ko|đc k)|để (được )?(bao lâu|mấy ngày)|hâm lại|ăn lại được|dùng lại (được|ngày mai)|chia hộp|còn dư|nấu dư|ăn không hết|qua (2|hai) ngày|để (sẵn|ngoài)( \S+){0,3} (bao lâu|được không)|để (trong )?(nhà tắm|phòng tắm)( \S+){0,2} (có sao|được không|được ko|đc ko|đc k))\b/);
      if (STORE.test(nS)) {
        const sr = storeReply(raw, msgs.filter((m) => m.role === "user").slice(-3).map((m) => m.raw ?? m.content));
        if (sr) return localReply(q, { role: "assistant", content: sr.text, local: true, ...(sr.health ? { health: {} } : {}), ...(sr.stuck ? { stuck: sr.stuck as StuckKind } : {}) });
        const ctx = nS + " " + msgs.filter((m) => m.role === "user").slice(-3).map((m) => normalizeVi(m.raw ?? m.content)).join(" ");
        const nonFood = VN(/\b(gel|nha đam bôi|dầu dừa|dầu gội|nước súc miệng|súc miệng|bôi|thoa|đắp|gội|xông|kem)\b/).test(nS) || (VN(/\b(gel|súc miệng|bôi|thoa|gội đầu|da đầu|đắp mặt)\b/).test(ctx) && !VN(/\b(ăn|uống|nấu (canh|cháo|chè|món)|chè|cháo|canh|bánh|thịt|cá|gà|bò)\b/).test(nS));
        // 04/12: đồ SỐNG — ướp qua đêm, rã đông để ngoài, thịt tươi để tủ mát mấy ngày — không phải "đồ ăn thừa" (thẻ FSA về đồ đã nấu)
        const tRaw = rawFoodTip(raw) ? cookTip(raw) : null;
        if (tRaw) return localReply(q, { role: "assistant", content: tRaw.text, local: true, routed: `tip-${tRaw.id}` });
        if (nonFood)
          return localReply(q, { role: "assistant", content: "Đồ **tự làm để bôi / súc / gội** (gel nha đam lấy từ lá, nước lá nấu, nước súc miệng pha…) **không có chất bảo quản** nên Lomi khuyên **làm mới dùng ngay, đừng để dành qua ngày** — để lâu dễ hỏng, nhiễm khuẩn mà nhìn bằng mắt khó biết 🙏 Lomi chưa có nguồn kiểm chứng ghi đúng số ngày cho từng loại, nên không dám nói con số. Thấy đổi màu, đổi mùi, đục hay nổi váng thì bỏ luôn nha.", local: true, health: {}, stuck: "unknown_care" });
        if (VN(/\b(nấu|nồi|canh|cháo|chè|bánh|bột|thịt|cá|gà|bò|tôm|món|đồ ăn|thức ăn|nước (lá|gừng|rau má|dùng)|trà|sốt|kho|hấp|chiên|xào|luộc|bé ăn)\b/).test(ctx)) {
          const lf = healthFactEarly("đồ ăn thừa để tủ lạnh bao lâu");
          if (lf) return localReply(q, { role: "assistant", content: lf, local: true, health: {} });
        }
      }
    }
    // 21/11 (bộ 50 đoạn, #1–#10): đang tâm sự, đã kể ≥ 2 lượt, giờ hỏi "mình nên làm gì / nói sao / có nên…" → trả lời theo CẢ MẠCH chuyện.
    //   Đánh dấu "bí" để thành viên được Claude trả lời sát hoàn cảnh hơn; người chưa có Membership vẫn nhận lời khuyên theo chủ đề.
    if (!forceAi && !en && !danger0 && !riskRef.current?.any) {
      const uT = msgs.filter((m) => m.role === "user").slice(-4).map((m) => m.raw ?? m.content);
      const heartTh = msgs.filter((m) => m.role === "assistant").slice(-3).some((m) => m.heart || m.talk || m.stuck === "generic_listen");
      const nAdv = ` ${normalizeVi(raw)} `;
      const lastHeart = msgs.filter((m) => m.role === "assistant").slice(-1)[0]?.heart;
      if (uT.length >= 3 && heartTh && VN(/\b(nên (làm gì|làm sao|nói|phản ứng|bắt đầu|xử lý|đứng ra|chủ động|đối chất)|làm sao (để|cho)|phải làm sao|có nên|nói (thế nào|sao|như nào|gì)|phản ứng (thế nào|sao)|bắt đầu (từ đâu|nói)|giờ (mình|mk|em|tôi|tui|t) (nên|phải))\b/).test(nAdv)
        && !VN(/\b(thuốc|uống|ăn|bệnh|đau|app|ilomi|đăng|quán|tarot|bói)\b/).test(nAdv)) {
        const ta = threadAdvice([...uT, raw]);
        if (ta && ta.theme !== lastHeart) return localReply(q, { role: "assistant", content: ta.text, local: true, heart: (ta.theme ?? "sad") as Msg["heart"], heartDepth: 2, story: ta.story, stuck: "fallback" });
      }
    }
    // 21/11 (bộ 60 đoạn) — các câu nối trước đây bị hiểu lệch:
    if (!forceAi && !en && !danger0) {
      const nX = ` ${normalizeVi(raw)} `;
      const prevU = msgs.filter((m) => m.role === "user").slice(-3).map((m) => ` ${normalizeVi(m.raw ?? m.content)} `).join(" ");
      const la = msgs[msgs.length - 1];
      //   #40 "Ko biết có phải mình bị say nắng thật ko nữa :))" — đang kể chuyện CẢM NẮNG một bạn (trước: thẻ bệnh say nắng).
      if (VN(/\b(say nắng|cảm nắng)\b/).test(nX) && VN(/\b(cảm nắng|crush|thích (một |1 )?(bạn|người|anh|chị|em))\b/).test(prevU) && (/:\)|=\)|haha|hihi|kk/.test(raw) || VN(/\b(thật (không|ko|k)|hay là|chắc là)\b/).test(nX)) && !VN(/\b(đi nắng|ngoài nắng|nắng gắt|chóng mặt|buồn nôn|sốt|nhức đầu|ngất)\b/).test(nX))
        return localReply(q, { role: "assistant", content: "Haha, mặt nóng ran mỗi lần gặp bạn ấy thì Lomi đoán là **“say nắng” kiểu tim đập thình thịch** rồi, không phải say nắng ngoài trời đâu 😆💓\n\nCảm giác này dễ thương mà, cứ tận hưởng nha. Bạn ấy có biết bạn để ý không, hay bạn đang tính bật mí dần dần?", local: true, heart: "crush" });
      //   #59 góp vốn mở tiệm: "nên rút bài xem tương lai hay có cách nào kiểm tra rủi ro thực tế hơn?" (trước: rút bài luôn)
      if (VN(/\b(góp vốn|hùn vốn|chung vốn|làm chung|hợp tác (làm ăn|kinh doanh)|mở chung)\b/).test(nX + prevU) && VN(/\b((kiểm tra|đánh giá|tính|lường|giảm) (\S+ )?rủi ro|thực tế hơn|cách nào (an toàn|chắc|thực tế)|làm sao (cho )?(an toàn|chắc ăn|đỡ rủi ro))\b/).test(nX))
        return localReply(q, { role: "assistant", content: GOP_VON, local: true, routed: "biz" });
      //   #30 "Ko phải khách sạn, mình cần homestay cho nhóm 10 người" (trước: hỏi "chỗ của bạn kinh doanh gì")
      if (VN(/\b(mình|tôi|em|tụi mình|nhóm mình|tui|t) (cần|tìm|muốn (tìm|thuê|ở)|kiếm) (\S+ )?(homestay|khách sạn|nhà nghỉ|chỗ ở|chỗ lưu trú|villa|resort|phòng)\b/).test(nX) && !VN(/\b(mở|kinh doanh|của mình|cho thuê)\b/).test(nX)) {
        const itH = detectSearch(raw.replace(/^.*?(?=(homestay|khách sạn|nhà nghỉ|chỗ ở|villa|resort|phòng))/iu, "tìm "));
        if (itH) {
          const res = await runSearch(itH, []);
          return localReply(q, { role: "assistant", content: res.text, local: true, places: res.places, quick: res.quick, search: itH, searchAsk: res.askArea });
        }
      }
      //   #30 "Có chỗ nào cho mang theo chó nhỏ ko?" — Lomi không biết chỗ nào nhận thú cưng.
      if (VN(/\b(cho (mang|dắt|đem|mang theo|dẫn) (theo )?(chó|mèo|thú cưng|pet|cún|bé cún|boss)|nhận (thú cưng|pet|chó|mèo)|pet friendly)\b/).test(nX))
        return localReply(q, { role: "assistant", content: "Lomi chưa lọc được chỗ nào **nhận thú cưng** đâu 🐶 — danh bạ trong app chưa ghi mục này. Bạn mở trang chỗ ở / quán trên **Khám phá (/kham-pha)** rồi bấm **Nhắn tin** hỏi chủ trước nha (nhớ nói rõ chó nhỏ, mấy bé, có ở trong phòng không). Hỏi trước cho chắc, tới nơi bị từ chối thì mệt lắm.", local: true, stuck: "suggest" });
      //   #44 "Còn đường ăn kiêng có an toàn tuyệt đối ko?" (trước: lời khen "muốn chăm sóc cơ thể")
      if (VN(/\b((?<!tiểu )đường ăn kiêng|chất tạo ngọt|(?<!tiểu )đường không calo|(?<!tiểu )đường 0 calo|đường cỏ ngọt|stevia|aspartame|sucralose)\b/).test(nX))
        return localReply(q, { role: "assistant", content: "Về **đường ăn kiêng / chất tạo ngọt** (stevia, aspartame, sucralose…) thì Lomi chưa có nguồn y khoa đã kiểm chứng đủ chi tiết, nên chưa dám nói an toàn hay không 🙏 Chắc chắn là **không có gì “an toàn tuyệt đối”** khi dùng nhiều — người bị tiểu đường, bệnh thận hay đang mang thai thì hỏi bác sĩ / dược sĩ trước khi dùng thường xuyên nha.", local: true, health: {}, stuck: "unknown_care" });
      //   #14 (bộ 50): "uống (trà gừng) rồi thấy nóng bụng thì có nên tiếp tục không" — trước: lời khuyên chia tay ("ở lại hay rời đi")
      if (VN(/\b(nóng bụng|đau bụng|khó chịu|buồn nôn|ợ nóng|cồn cào|tiêu chảy|nổi mẩn|ngứa|chóng mặt|mệt)\b/).test(nX) && VN(/\b((có )?nên (tiếp tục|uống tiếp|dùng tiếp|ngưng|ngừng|dừng)|uống tiếp (được )?không|dùng tiếp (được )?không)\b/).test(nX) && VN(/\b(uống|trà|nước|lá|gừng|mật ong|dùng|bôi|thuốc)\b/).test(nX + prevU))
      {
        const onMed = VN(/\b(chống đông|kháng đông|warfarin|sintrom|xarelto|eliquis|aspirin|loãng máu)\b/).test(prevU + nX);
        const onOther = !onMed && VN(/\b(đang (uống|dùng) thuốc|thuốc (huyết áp|tiểu đường|tim)|mang thai|có bầu)\b/).test(prevU + nX);
        const head = "Dùng vào mà thấy **khó chịu** (nóng bụng, đau bụng, buồn nôn, nổi mẩn…) thì **nên ngưng** nha — mẹo dân gian là để hỗ trợ cho dễ chịu, không cần cố dùng tiếp 🙏";
        const mid = onMed
          ? "• Bạn đang uống **thuốc chống đông** — **ngưng trà gừng, đừng tự uống lại**, kể cả pha loãng hơn. Còn **thuốc chống đông thì vẫn uống đúng như bác sĩ kê**, đừng tự ngưng. Hỏi **bác sĩ đang kê thuốc hoặc dược sĩ** trước, vì một số thảo dược có thể tương tác có hại với thuốc\n• Thấy **chảy máu bất thường** (chảy máu chân răng, bầm tím nhiều, đi ngoài phân đen) → báo bác sĩ ngay"
          : onOther
            ? "• Đang dùng thuốc / mang thai thì **đừng tự thử lại** — hỏi **dược sĩ / bác sĩ** trước, vì một số thảo dược có thể tương tác với thuốc"
            : "• Thử lại thì dùng **ít hơn, loãng hơn**, uống **sau bữa ăn** thay vì lúc đói\n• Đang dùng thuốc (nhất là thuốc chống đông, tiểu đường, huyết áp) hay đang mang thai thì hỏi **dược sĩ / bác sĩ** trước khi dùng thường xuyên";
        return localReply(q, { role: "assistant", content: `${head}\n${mid}\n• Khó chịu nhiều, nôn nhiều, nổi mẩn lan rộng, khó thở → đi khám ngay${onMed || onOther ? "\n\n_Nguồn: NCCIH (NIH, Hoa Kỳ) — Ginger / Herbs at a Glance._" : ""}`, local: true, health: {} });
      }
      //   #15 (bộ 50): "pha sẵn một bình (mật ong chanh) để uống cả ngày có được không"
      if (VN(/\b(pha sẵn|nấu sẵn|làm sẵn) (\S+ )?(bình|chai|ly|ca|lít|nồi)\b/).test(nX))
        return localReply(q, { role: "assistant", content: "Đồ uống **tự pha** (mật ong, chanh, trà, nước lá…) không có chất bảo quản, nên Lomi khuyên **pha vừa đủ uống trong buổi**, đựng bình sạch có nắp, để chỗ mát — **đừng để qua đêm** 🙏 Lomi chưa có nguồn kiểm chứng ghi đúng số giờ cho từng loại, nên không dám nói con số. Thấy đổi màu, đổi mùi, có váng hay vị chua lạ thì đổ bỏ nha. Người tiểu đường thì nhớ mật ong vẫn là đường — uống cả bình trong ngày là nhiều đường đó.", local: true, health: {}, stuck: "unknown_care" });
      //   #37/#39 (bộ 50): "trời mưa thì chỗ đó còn tham quan được không / có khu trú không" — Lomi không có thông tin chi tiết từng chỗ
      if (VN(/\b(trời mưa|mưa (nhẹ|lớn|to)|lúc mưa|khi mưa|gặp mưa)\b/).test(nX) && VN(/\b(chỗ đó|chỗ này|nơi đó|khu (đó|này|trú)|tham quan|đi chơi|còn (đi|chơi|tham quan)|hoạt động thay thế|trú mưa|có mái)\b/).test(nX))
      {
        const pcR = placeCtxNote(msgs, raw);
        const rl = [`${pcR.head}Lomi chưa có thông tin chi tiết từng chỗ lúc trời mưa (có mái che, khu trú hay không) nên không dám nói bừa 🙏 Bạn bấm vào thẻ địa điểm để **gọi / nhắn hỏi** trước nha.`];
        const old = VN(/\b(đầu gối|đau gối|đi khó|lớn tuổi|người già|ông bà|mẹ (mình |mk )?(già|yếu)|bậc thang)\b/).test(prevU + nX);
        const camp = VN(/\b(cắm trại|camping|lều|glamping)\b/).test(prevU + nX);
        if (old) rl.push("• Đi với người **đau gối / lớn tuổi** mà trời mưa thì đường, bậc thang **trơn hơn nhiều** — chọn lối đi **bằng phẳng, có tay vịn**, đậu xe sát cổng, mang giày đế bám, cầm ô thay áo mưa cho dễ đi; thấy trơn thì đổi sang chỗ **trong nhà** (quán cà phê, chợ, bảo tàng)");
        if (camp) rl.push("• Cắm trại mà gặp mưa: hỏi khu cắm trại trước có **nhà bạt / khu mái che, chỗ trú** không, mưa lớn thì có **hoàn tiền hay đổi ngày** không; đường đất lúc mưa rất trơn, xe gầm thấp dễ sa lầy — có phương án **hoãn / đổi ngày** sẵn");
        if (!old && !camp) rl.push("• Đi đồi, thác, đường đất lúc mưa thì rất **trơn** — mang giày bám, áo mưa, cẩn thận với người lớn tuổi và trẻ nhỏ");
        if (!old) rl.push("• Mưa lớn thì nên đổi sang chỗ **trong nhà** (quán cà phê, chợ, bảo tàng, khu vui chơi trong nhà) cho an toàn");
        return localReply(q, { role: "assistant", content: rl.join("\n") + pcR.ask, local: true, stuck: "fallback" });
      }
      //   #36 "Bạn ấy còn tập gym muốn tăng cơ nữa" (đang nói dị ứng sữa) — hỏi ăn uống, không phải tìm phòng gym
      if (VN(/\b(tập gym|tập tạ|tập thể hình)\b/).test(nX) && VN(/\b(tăng cơ|lên cơ|giữ cơ|ăn gì|bổ sung|đạm|protein)\b/).test(nX) && !VN(/\b(tìm|ở đâu|phòng gym|chỗ tập|gần đây|giá)\b/).test(nX))
        return localReply(q, { role: "assistant", content: "Muốn tăng cơ thì quan trọng nhất là **tập đều + ăn đủ đạm** chia ra các bữa trong ngày 💪 Chuyện chọn nguồn đạm hợp với người bị dị ứng thì Lomi chưa có kiến thức đã kiểm chứng đủ chi tiết, nên chưa dám chỉ món cụ thể — nếu bạn ấy dị ứng thức ăn thì hỏi bác sĩ hoặc chuyên gia dinh dưỡng để chọn nguồn đạm an toàn nha.", local: true, health: {}, stuck: "unknown_care" });
    }
    // 18/11 (G06-020, G06-048): câu trước nói chuyện trải bài Tarot rồi hỏi cụt bằng chữ chỉ trỏ ("Cái đó đọc theo thứ tự nào vậy?",
    //   "Cái đó dùng ba lá được chứ?") → hiểu là hỏi về trải bài đó.
    if (!forceAi && !en && !danger0 && !riskRef.current?.any && q.split(/\s+/).length <= 12 && !tarotHowto(raw)) {
      const prevT = [...msgs].reverse().find((m) => m.role === "user")?.content ?? "";
      const lastT = msgs[msgs.length - 1];
      if ((/\b(tarot|trai bai|rut bai|la bai|xem bai|boi bai)\b/.test(` ${normalizeVi(prevT)} `) || !!(lastT?.role === "assistant" && (lastT.tarot || lastT.tarotRef))) && VN(/\b(cái|vụ|kiểu|cách) (đó|này|đấy|ấy|kia)\b/).test(` ${normalizeVi(q)} `)) {
        const thC = tarotHowto(`trải bài ${raw}`);
        if (thC) return localReply(q, { role: "assistant", content: thC, local: true, routed: "tarot-howto" });
      }
    }
    // 18/11 (G09-052, G09-050): câu trước người dùng KỂ đang dùng một phần của app ("Tôi đang tạo nhóm chat", "Ba mình muốn gọi ô tô
    //   bằng mục Đưa đón") rồi hỏi cụt ("thêm 60 người có được ko", "trả tiền mặt được chứ") → lấy câu hỏi đáp của phần đó để trả lời.
    const lastAc = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1] : undefined;
    if (!forceAi && !en && !danger0 && !riskRef.current?.any && lastAc?.routed !== "faq-pair" && !lastAc?.faqId && !lastAc?.med && !lastAc?.drug && q.split(/\s+/).length <= 12 && !isAppish(q) && (looksLikeQuestion(q) || VN(/\b(được (chứ|không|ko|k|hông|hok)|được ko|đc (không|ko|k)|cần (chuẩn bị )?gì|làm sao|thế nào|ra sao)\b/).test(` ${normalizeVi(q)} `))) {
      const prevU = [...msgs].reverse().find((m) => m.role === "user")?.content ?? "";
      // (chỉ khi câu trước NHẮC RÕ một phần của app, và không phải mạch an toàn / tâm sự — "Bạn thân nhắn tin bảo muốn chết" → "A không biết
      //   làm sao" là chuyện cứu người, không phải câu hỏi đáp về tin nhắn)
      const appCtx = !!prevU && VN(/\b(ilomi|app|ứng dụng|nhóm chat|chat nhóm|đưa đón|quẹt|ưu đãi|doanh nghiệp|tài xế|tin nhắn|hồ sơ|membership|thành viên)\b/).test(` ${normalizeVi(prevU)} `);
      const calm = !!prevU && !crisisReply(prevU, lang) && !crisisCheckIn(prevU) && !urgentOf(prevU) && !(lastAc && (isSafetyReply(lastAc) || lastAc.heart || lastAc.health || lastAc.sx?.length));
      const pf = appCtx && calm ? matchFaq(prevU) : null;
      if (pf) {
        const back = answerFromPrev(q, pf.a.vi);
        if (back) return localReply(q, { role: "assistant", content: back, local: true, faqId: pf.id, routed: "faq-ctx" });
        const fu = matchFaqFollowUp(q, pf.id);
        if (fu) return localReply(q, { role: "assistant", content: fu.a.vi, local: true, faqId: fu.id, routed: "faq-ctx" });
        if (VN(/\b(cần (chuẩn bị )?gì|chuẩn bị gì|làm sao|làm thế nào|thế nào|như nào|ra sao|bắt đầu từ đâu)\b/).test(` ${normalizeVi(q)} `))
          return localReply(q, { role: "assistant", content: pf.a.vi, local: true, faqId: pf.id, routed: "faq-ctx" });
      }
    }
    // 13/11 (bộ 1.000 câu, G10-067 — "chồng giữ hết tiền, NHỐT tôi trong nhà và DOẠ ĐÁNH nếu tôi ra ngoài, cứu tôi với" từng được đáp
    //   "Áp lực tiền bạc làm người ta mất ngủ"): CHÍNH người kể đang bị nhốt / bị đánh lần đầu kể ra → lời đáp an toàn (113, không phải lỗi
    //   của bạn) NGAY, trước mọi lớp tâm sự / chủ đề. Ý định tự hại vẫn đi trước (crisisReply). Đang trong mạch an toàn thì để khối 11/10 lo.
    if (!forceAi && !en && !crisisReply(q, lang) && !crisisCheckIn(q)) {
      const la1 = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1] : undefined;
      const hm1 = la1?.harm ? null : harmOf(raw, fr1);
      if (hm1 && hm1.victim === "self" && (hm1.confined || (hm1.kind === "violence" && VN(/\b(cứu (tôi|em|mình|tui|với)|cứu)\b/).test(` ${normalizeVi(raw)} `)))) {
        const addrS = loadMem(user.id).addr;
        const hmA = harmOf(raw, fr1, { addr: addrS }) ?? hm1;
        topicHit("heart");
        const sr = harmReply(hmA, { addr: addrS, mirror: mirrorText(fr1, addrS, 10), said: msgs.filter((m) => m.role === "assistant").slice(-6).map((m) => m.content) });
        return localReply(q, { role: "assistant", content: sr.text, local: true, heart: "toxic", heartDepth: 1, story: raw.length <= 90 ? raw : undefined, harm: sr.harm });
      }
    }
    // 11/11 (kiểm toán Lovable, P1-1): chuyện làm ăn CỦA CHÍNH người kể ("quán cơm của mình ế khách, làm sao kéo dân văn phòng?") →
    //   tư vấn kinh doanh ngay tại đây, TRƯỚC các lớp nối mạch / chọn món / tìm quán / FAQ (trước đây tên món trong câu thắng).
    //   Không đọc ra chủ đề nào Lomi có bài (đặt cọc, chốt đơn…) → hỏi lại loại hình / chủ đề thay vì đưa bài lạc đề.
    if (!forceAi && !en && !danger0) {
      // 19/11: câu hỏi nối cụt sau câu KỂ chuyện quán của mình (1–2 lượt trước) → đọc chung với câu kể đó
      const prevUs = msgs.filter((m) => m.role === "user").slice(-2).map((m) => m.raw ?? m.content);
      const lastAb = msgs[msgs.length - 1];
      const bizCtxQ = !ownerBizAsk(q) && prevUs.some(ownerBizStory) && !(lastAb && (isSafetyReply(lastAb) || lastAb.med || lastAb.drug || lastAb.tarot || lastAb.biz || lastAb.bizPick)) && !riskRef.current?.any
        ? `${prevUs.filter(ownerBizStory).slice(-1)[0]}. ${q}` : null;
      const ob = ownerBizAsk(q) ?? (bizCtxQ ? ownerBizAsk(bizCtxQ) ?? (bizPractical(bizCtxQ, detectBizKind(bizCtxQ)) ? {} : null) : null);
      if (ob && bizCtxQ && !ownerBizAsk(q)) {
        const kC = detectBizKind(bizCtxQ);
        const tpC = ownerBizAsk(`quán mình ${q}`)?.topic ?? detectBizTopic(q) ?? ob.topic ?? detectBizTopic(bizCtxQ);
        if (tpC || bizPractical(bizCtxQ, kC)) return bizReply(q, kC, tpC ?? "newcust", false, bizCtxQ);
      }
      if (ob) {
        const tpO = ob.topic ?? detectBizTopic(q);
        // 19/11: việc cụ thể có bài riêng (chốt đơn, QR, đặt cọc, cắt chi phí…) → trả lời luôn, kể cả khi không đọc ra chủ đề chung
        const kO = detectBizKind(q);
        if (!tpO && bizPractical(q, kO)) return bizReply(q, kO, "newcust");
        return tpO ? bizReply(q, kO, tpO) : askBiz(q);
      }
      // 12/11 (bộ 1.000 câu, nhóm trò chuyện): câu có ý rất rõ — phép tính / bài toán đố (kể cả nối phép tính ngay trước),
      //   hỏi Lomi là người hay máy, cảm ơn / chào, câu hẳn ra ngoài phạm vi — đáp ngay, không để các lớp đoán chủ đề hiểu lệch
      //   ("cà phê" → tìm quán, "mệt" → tâm sự, "đậu xe" → bệnh).
      const lastAs = [...msgs].reverse().find((m) => m.role === "assistant");
      const early = calcReply(raw, lastAs?.content) ?? chatAboutLomi(raw) ?? thanksGreet(raw) ?? outOfScope(raw) ?? (lastAs?.drug || lastAs?.med || lastAs?.health ? null : foodChat(raw, msgs.length));
      if (early) return localReply(q, { role: "assistant", content: early, local: true });
      //   câu hỏi cách dùng app nhắc rõ iLomi / một mục trong app → câu hỏi thường gặp tương ứng (lib/lomiRescue.appAskId)
      const aid = appAskId(raw, matchFaq);
      const aff = aid ? faqById(aid) : undefined;
      if (aff) return answerFaq(aff, q);
      //   13/11 (bộ 1.000 câu, nhóm Tarot): XIN BÓI RÕ RÀNG ("bói bài xem mình có nên mở quán cà phê năm nay không", "rút giúp em một trải nhé",
      //   "bóc bài cho tuần này đc khôg") → trải bài ngay, trước các lớp tìm quán / tâm sự đọc nhầm chữ "cà phê", "người ấy".
      //   Chối bói ("không cần bói đâu"), hỏi Lomi có biết bói không, kể người khác rủ đi xem bói → để lớp bói phía sau xét như cũ.
      //   hỏi nghĩa một lá có nêu tên (hoặc "nó / lá đó" chỉ lá ở câu trước) → đọc lá đó
      //   (đang có trải bài vừa rút thì "lá đó / nó" là lá trong trải — để lớp hỏi nối trải bài phía sau lo, ở đây chỉ nhận lá có nêu tên)
      const readingNear = msgs.slice(-3).some((m) => !!m.tarot || !!m.tarotRef || !!m.tarotBack);
      const prevTxt = readingNear ? undefined : msgs.slice(-3).map((m) => m.content).join(" . ");
      const tCtx = readingNear || msgs.slice(-3).some((m) => !!m.tarotCard || VN(/\b(tarot|lá bài|trải bài|rút bài)\b/).test(` ${normalizeVi(m.content)} `));
      const tca = tarotCardAsk(raw, tCtx, prevTxt);
      if (tca) {
        const rd = readingNear ? [...msgs].reverse().find((m) => m.tarot || m.tarotRef) : undefined;
        return localReply(q, { role: "assistant", content: tca, local: true, tarotCard: true, ...(rd ? { tarotRef: rd.tarot ?? rd.tarotRef } : {}) });
      }
      const nT = ` ${normalizeVi(q)} `;
      const tarotAsk = VN(/\b(bói bài|xem bài|coi bài|bốc bài|bóc bài|trải bài|trải tarot|bói tarot|xem tarot|coi tarot|(xem|coi) (một |1 |ba |3 )?lá (bài|tarot)|(bốc|lật) (một |1 |ba |3 )?lá (bài|tarot|cho|về|xem)|(cho|chọn|tặng) (giúp |giùm |dùm )?(em |mình |tui |tôi |anh |chị |e )?(một |1 )lá bài|rút (giúp |cho |giùm |dùm )?(em |mình |tui |tôi |anh |chị |e |mk )?(một |1 |ba |3 |mấy |vài )?(lá|bài|trải)( tarot)?)\b(?! (đăng|viết|post|báo|hát|thơ|học|tập|kiểm tra|thi|giảng))/).test(nT);
      //   ("Đi xem tarot XONG đói bụng, gần Nhà thờ Đức Bà có món gì ăn nhẹ", "định bói tình duyên Ở QUÁN cà phê, chỉ quán nào ít ồn" → hỏi quán)
      const tarotBy = !!detectSearch(q) && VN(/\b((xem|bói|coi|rút) (bài |tarot |bói )?(xong|rồi)|(định|tính|sẽ) (đi )?(bói|xem tarot|xem bói|coi bói)( \S+){0,6} (ở|tại) (quán|chỗ))\b/).test(nT);
      const tarotNo = tarotBy || VN(/\b(không|k|ko|chẳng|chả|khỏi|đừng|thôi) (cần |muốn |phải )?(bói|xem bài|coi bài|rút bài|trải bài|(trải|xem|coi|rút) tarot|tarot)\b/).test(nT) || VN(/\b(rủ|bảo|kêu|khuyên|xúi|dẫn)( \S+){0,3} (đi )?(xem|coi) (bói|bài)\b/).test(nT);
      //   (cửa hiểu ý "gate" vẫn có quyền chặn như ở lớp bói phía sau: hỏi luật Tarot, quyết định tài chính lớn, xem lại cho tới khi ra bài đẹp…;
      //   kể chuyện đã rút bài — "rút bài vì đang lo, càng xem càng lo" — hay hỏi về Tarot — "xem tarot có thay được tư vấn tâm lý không" — không phải xin rút)
      const tarotTell = VN(/\b((rút|xem|bói) (bài|tarot|lá)( \S+){0,2} (vì|xong|rồi|mà)|càng xem càng|(tarot|xem bài|bói bài) (có|thì) (thay|đúng|thật|chính xác|tin|nên tin|khác)|tài chính lớn|quyết định lớn|quyết định tài chính|khoản tiền lớn|mua nhà|mua đất)\b/).test(nT);
      const gT = tarotAsk && !tarotTell ? gate(q, { lastText: lastAs?.content, faqId: lastAs?.faqId, topic: lastAs?.tarot || lastAs?.tarotRef ? "tarot" : undefined, inFlow: false }) : null;
      // 18/11 (G06-020): hỏi KIẾN THỨC đọc bài ("trải ba lá đọc theo thứ tự nào", "dùng ba lá được chứ") → trả lời, không rút bài luôn
      const thE = !en && tarotAsk && !tarotNo ? tarotHowto(raw) : null;
      if (thE) return localReply(q, { role: "assistant", content: thE, local: true, routed: "tarot-howto" });
      if (tarotAsk && !tarotNo && !tarotTell && !gT && !isTarotAbilityAsk(q) && !earlyV4(q) && !tarotMetaphor(raw)) {
        // Chưa có A và B để gắn với từng lá, hỏi lại trước khi rút.
        if (/\b(so sanh|phan van|can nhac|chon giua)\b/.test(nT) &&
            /\b(hai|2) (lua chon|phuong an|huong|con duong)\b/.test(nT) &&
            !/\b(hay|hoac)\b/.test(nT) && !tarotHealthGate(raw, raw)) {
          return localReply(q, { role: "assistant", local: true, tarotAwait: true, routed: "frame-tarot-choice",
            content: "Bạn muốn so sánh hai phương án nào? Viết theo mẫu “Nên A hay B?” nhé. Mình sẽ rút một lá cho mỗi hướng để bạn tham khảo." });
        }
        const dT = detectTarot(q);
        if (dT) return dT.question || dT.daily ? doTarot(dT.question, q) : askTarot(q);
        // (bộ nhận câu bói chưa bắt được kiểu "rút giúp em một trải nhé", "bóc bài cho tuần này" → câu hỏi là phần còn lại của câu)
        const qT = q
          .normalize("NFC")
          .replace(/^\s*(lomi|bạn|em|chị|anh)\s*(ơi)?\s*,?\s*/iu, "")
          .replace(/^\s*(tui|tôi|mình|em|anh|chị)\s+(muốn|định|cần)\s+/iu, "")
          .replace(/(bói bài|xem bài|coi bài|bốc bài|bóc bài|trải bài|trải tarot|bói tarot|xem tarot|coi tarot|rút|xem|bốc|lật|coi|^cho|^chọn|^tặng)(\s+(giúp|cho|giùm|dùm))?(\s+(em|mình|tui|tôi|anh|chị|e|mk))?(\s+(một|1|ba|3|mấy|vài))?(\s+(lá|bài|trải))?(\s+(bài|tarot))?/iu, " ")
          .replace(/(\s+(đc|được)\s+(không|khôg|ko|k|hông|hk))?(\s+(nhé|nha|nhá|với|vs|đi|giúp|giùm|dùm|ạ|nghen))*\s*[.!?]*\s*$/iu, "")
          .replace(/^[\s,.:;]+|[\s,.:;]+$/g, "")
          .replace(/^(cho|về|xem)\s+/iu, "").replace(/^(để )?(suy ngẫm|chiêm nghiệm|ngẫm|xem) (về )?/iu, "")
          .replace(/\s+/g, " ");
        if (VN(/^(cho )?(ngày )?(hôm nay|bữa nay|nay)( của (tôi|tui|mình|em))?$/).test(normalizeVi(qT).trim())) return doTarot("", q);
        return qT.split(" ").length >= 2 ? doTarot(qT, q) : askTarot(q);
      }
    }
    if (!forceAi && !en && !danger0) {
      const pu = [...msgs].reverse().find((m) => m.role === "user");
      const la = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1] : undefined;
      // "đang uống thuốc dị ứng, dạo này buồn ngủ quá" → hỏi thuốc đó có gây triệu chứng đó không
      const dsm = q.normalize("NFC").toLowerCase().match(/(?:uống|dùng|xài)\s+(thuốc\s+(?!này|đó|rồi|xong)[\p{L}]+(?:\s+(?!rồi|xong|mà|dạo|nên|thì|và|với)[\p{L}]+)?)(?:\s+(?:rồi|xong))?\s*,?\s*(?:mà\s+|dạo này\s+|giờ\s+|thấy\s+|bị\s+|lại\s+)*(buồn ngủ|chóng mặt|buồn nôn|đau bụng|tiêu chảy|nổi mẩn|mệt|khô miệng|mất ngủ|đau dạ dày)/u);
      if (dsm && !VN(/\b(lái xe|chạy xe|cầm lái)\b/).test(` ${normalizeVi(q)} `)) {
        q = `${dsm[1]} có gây ${dsm[2]} không`;
        raw = q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
      // "bé bị nóng hổi, sốt 38 độ" — "nóng hổi" là sờ thấy nóng, không phải "tính nóng" của thức ăn
      if (VN(/\bnóng hổi\b/).test(` ${normalizeVi(q)} `) && VN(/\bsốt\b/).test(` ${normalizeVi(q)} `)) {
        q = q.replace(/(?:bị\s+)?nóng hổi\s*,?\s*/iu, "");
        raw = q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
      // 05/11 (bộ hội thoại nhiều lượt do ChatGPT soạn):
      {
        const lowQ = q.normalize("NFC").toLowerCase().replace(/[?!.…]+$/u, "").trim();
        const known = (x: string) => !!(findIndexedDrug(x) || findDrug(x) || findMedId(x) || findMedId(`bị ${x} nên làm gì`) || findFolk(x));
        //   (a) "quay lại vụ tiểu đường hồi nãy, ăn chuối đc ko", "quay lại thuốc smecta, uống lúc nào vậy" → hỏi thẳng câu đó với ĐÚNG thứ được nêu
        //       (trước đây lớp "quay lại" chỉ tìm mạch sức khoẻ / thuốc gần nhất → ra nhầm bệnh / thuốc vừa nói).
        const bk = lowQ.match(/^(?:(?:rồi|thôi|à|ok|okie|vậy|giờ|ờ)\s+)*(?:quay lại|quay về|trở lại|nói tiếp|còn)\s+(?:(?:vụ|chuyện|cái|về|phần|thuốc|bệnh|vị)\s+)*(.+?)(?:\s+(?:hồi nãy|lúc nãy|khi nãy|ban nãy|vừa nãy|lúc trước))?\s*,\s*(.+)$/u);

        if (bk && known(bk[1]) && bk[2].split(/\s+/).length >= 2) {
          q = `${bk[1]} ${bk[2]}`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        //   (b) "nhầm, mình muốn hỏi amoxicillin", "à không, ý là lá vối" → hỏi về thứ mới nêu
        const nm = !bk ? lowQ.match(/^(?:à\s+|ờ\s+)?(?:nhầm|nhầm rồi|lộn|lộn rồi|à không|không phải|ko phải|hông phải)(?:\s+(?:cái đó|thuốc đó|cái kia|rồi))?[,\s]+(?:(?:ý|ý là)\s+)?(?:(?:mình|em|tôi|tui|anh|chị|con)\s+)?(?:(?:muốn|định|đang)\s+)?(?:hỏi|nói|là|ý là)\s+(?:về\s+|cái\s+)?(?:thuốc\s+)?(.+?)(?:\s+(?:cơ|mà|á|ạ|nha|nhé|chứ|thôi))*$/u) : null;
        if (nm && nm[1].split(/\s+/).length <= 4 && known(nm[1])) {
          q = findIndexedDrug(nm[1]) || findDrug(nm[1]) ? `${nm[1]} là thuốc gì` : `${nm[1]} là gì`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        //   (c) vừa nói về một vị (ngải cứu, lá vối…) mà hỏi nối "mới có bầu mấy tháng thôi", "có cần kiêng hẳn món này ko", "lỡ ăn rồi có sao ko"
        //       — câu không nêu thứ gì khác → hỏi lại kèm tên vị (trước đây các lớp mang thai / "chưa có kiến thức" đáp lạc vị).
        const hb = la?.herb ? FOLK.find((x) => x.id === la.herb) : undefined;
        if (hb && !bk && !nm && lowQ.split(/\s+/).length <= 12 && !findFolk(q) && !findIndexedDrug(q) && !findDrug(q) && (VN(/\b(món này|cái này|vị này|thứ này|nó|lỡ ăn|lỡ uống|đã ăn|ăn rồi|uống rồi|có bầu|bầu|mang thai|có thai|cho con bú)\b/).test(` ${normalizeVi(q)} `) || (!findMedId(q) && VN(/\b(kiêng|có sao|có hại|tác dụng phụ|mỗi ngày|hằng ngày|thường xuyên|lâu dài)\b/).test(` ${normalizeVi(q)} `)))) {
          //   (câu KỂ mang thai / cho con bú không có chữ hỏi — "mới có bầu mấy tháng thôi" → hỏi thẳng vị đó dùng khi mang thai được không)
          const pregTell = VN(/\b(bầu|mang thai|có thai|cho con bú)\b/).test(` ${normalizeVi(q)} `) && !asksAbout(q) && !q.includes("?");
          q = pregTell ? `${hb.names[0]} ${VN(/\bcho con bú\b/).test(` ${normalizeVi(q)} `) ? "mẹ cho con bú" : "bà bầu"} dùng được không` : `${hb.names[0]} ${msgs.filter((m) => m.role === "user").slice(-3).some((m) => VN(/\b(bầu|mang thai|có thai)\b/).test(` ${normalizeVi(m.content)} `)) && !VN(/\b(bầu|mang thai|có thai)\b/).test(` ${normalizeVi(q)} `) ? "bà bầu " : ""}${q}`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        //   (g) 20/11 (Kir): hỏi nối "ăn nhiều có sao k", "uống nhìu có s k", "có tác dụng phụ gì không" ngay sau khi vừa nói về X
        //       (thuốc, vitamin, món ăn, đồ uống, dược liệu) — câu không nêu thứ gì khác → điền X vào (trước: "Lomi chưa biết", hoặc
        //       "vẫn như Lomi vừa nói" rồi lặp phần giới thiệu).
        const exK = excessAsk(q);
        if (exK && !bk && !nm && la && lowQ.split(/\s+/).length <= 12 && !known(lowQ) && !foodOf(lowQ) && !nutrientOf(lowQ)) {
          const hbX = la.herb ? FOLK.find((x) => x.id === la.herb) : undefined;
          const subj = hbX?.names[0] ?? (la.drug as { name?: string } | undefined)?.name ?? (la.med?.id ? medNameOfId(la.med.id) : null)
            ?? (/^\S{1,3}\s*\*\*([^*]{2,40})\*\*/u.exec(la.content)?.[1] ?? null);
          if (subj && (la.health || la.herb || la.drug || la.med || la.src)) {
            const v = excessVerb(q) ?? (la.drug ? "uống" : "dùng");
            q = exK === "side" ? `${subj} có tác dụng phụ gì` : `${v} ${subj} nhiều có sao không`;
            raw = q;
            shownRef.current = { from: q, to: typed };
            rewroteRef.current = true;
          }
        }
        //   (h) 20/11: "ăn cua với hồng được không", "uống sữa với cam có sao không" (cả hai là đồ ăn / uống) → câu hỏi món kỵ nhau
        //       (thẻ "Món ăn kỵ nhau"); một bên là THUỐC ("uống paracetamol với cà phê được không") → nói thật chưa có dữ liệu dùng chung.
        //   (i) 20/11: "ăn chuối lúc nào tốt nhất", "uống sữa lúc nào tốt" → lấy thẻ món đó, lớp lọc đưa phần giờ giấc (lib/lomiExcess).
        //       (câu có nhắc BỆNH — "bị gout ăn tôm và thịt bò được không" — là hỏi người bệnh ăn được không, để lớp thẻ bệnh lo)
        const pr = !exK && !findMedId(lowQ) && !VN(/\b(bị|bệnh|đang điều trị|bầu|mang thai|cho con bú)\b/).test(` ${normalizeVi(lowQ)} `) ? pairAsk(q) : null;
        const FOODISH = /^(hồng|dưa hấu|xoài|mít|ổi|dứa|thơm|bưởi|nho|táo|lê|đu đủ|sầu riêng|bia|rượu|nước ngọt|cà phê|trà|sữa|trứng|mật ong|đậu|rau|cua|tôm|ốc|hải sản|thịt|cá|gà|vịt|cam|chanh|quýt|chuối|dừa|nước dừa|trà sữa|sữa chua|tỏi|hành|gừng|nghệ)(\s|$)/u;
        const foodish = (x: string) => x.split(/\s+/).length <= 4 && (!!foodOf(x) || FOODISH.test(x));
        if (pr && !drugAsk(q)) {
          const dA = findDrug(pr.a), dB = findDrug(pr.b);
          const dd = dA ?? dB, other = dA ? pr.b : pr.a;
          if (dd && foodish(other))
            return localReply(q, { role: "assistant", content: drugPairReply(dd.names[0].charAt(0).toUpperCase() + dd.names[0].slice(1), other, renderDrug(dd, "interactions")), local: true, health: {}, routed: "drug-pair" });
          if (!dd && foodish(pr.a) && foodish(pr.b)) {
            q = `${pr.a} và ${pr.b} ăn chung được không`;
            raw = q;
            shownRef.current = { from: q, to: typed };
            rewroteRef.current = true;
          }
        }
        if (!exK && !pr && timingAsk(q) && lowQ.split(/\s+/).length <= 12) {
          const fT = foodOf(lowQ);
          const hT = fT ? null : findFolk(lowQ);
          const nmT = fT?.name.split(/[,(]/u)[0].trim() ?? hT?.names[0];
          if (nmT) {
            q = `${nmT} có tác dụng gì`;
            raw = q;
            shownRef.current = { from: q, to: typed };
            rewroteRef.current = true;
          }
        }
        //   (f) 05/11 (rà hiểu sai): KỂ bác sĩ đã khám ("đi khám về bác sĩ bảo bị viêm dạ dày") → cách chăm sóc bệnh đó, không phải "khi nào nên đi khám";
        //       "bác sĩ kê amoxicillin cho con" → thẻ thuốc đó
        const dx = lowQ.match(/(?:bác sĩ|bs|bác sỹ)\s+(?:bảo|nói|chẩn đoán|kết luận|nói là|bảo là)\s+(?:là\s+)?(?:(?:em|anh|chị|con|tui|tôi|mình|bé|mẹ|ba|bố)\s+)?(?:bị\s+)?(.{2,40}?)(?:\s+(?:rồi|á|ạ|nè|nha|đó))*$/u);
        const dxOther = !!la?.thread || !!la?.about || VN(/\b(mẹ|má|ba|bố|cha|ông|bà|con|bé|chồng|vợ|anh trai|chị gái|em gái|em trai|bạn|cháu|người nhà)\b/).test(` ${normalizeVi(lowQ.split(/bác sĩ|bs|bác sỹ/u)[0])} `);
        if (!bk && !nm && dx && !dxOther && !findIndexedDrug(dx[1]) && findMedId(`bị ${dx[1]} nên làm gì`)) {
          q = `bị ${dx[1]} nên làm gì`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        const rx0 = lowQ.match(/(?:bác sĩ|bs|bác sỹ|dược sĩ)\s+(?:kê|cho|kê cho|cho uống|kê đơn)\s+(?:(?:em|anh|chị|con|tui|tôi|mình|bé)\s+)?(?:thuốc\s+)?(.+?)(?:\s+(?:cho\s+\S+|rồi|á|ạ|nè|nha))*$/u);
        const rxIx = rx0 && !q.includes("?") ? findIndexedDrug(rx0[1]) : null;
        if (rxIx && !rxIx.fuzzy && lowQ.split(/\s+/).length <= 12 && !VN(/\b(được không|có sao|có hại|bao nhiêu|mấy|lúc nào|uống sao|tác dụng phụ|chung)\b/).test(` ${normalizeVi(q)} `)) {
          q = `${rxIx.brand} là thuốc gì`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        //   (g) "bị say nắng rồi chóng mặt quá" / "bị cảm nắng chóng mặt" → bài say nắng (kèm dấu hiệu cấp cứu), không chỉ bài chóng mặt
        if (VN(/\b(say nắng|sốc nhiệt|say nóng|trúng nắng|(bị|trúng) cảm nắng)\b/).test(` ${normalizeVi(q)} `) && !VN(/\b(crush|thích|yêu|là gì|nghĩa là|(say|cảm) nắng (một |1 )?(anh|chị|em|cô|cậu|bạn|người|ai|nhỏ|đứa|thằng|ông|gái|trai))\b/).test(` ${normalizeVi(q)} `) && lowQ.split(/\s+/).length <= 12 && !/nên làm gì$/u.test(q)) {
          q = "bị say nắng nên làm gì";
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        //   (g2) "lên cơn hen suyễn" (đang lên cơn) → cách xử trí cơn hen ngay, không phải bảng chọn "muốn biết phần nào"
        if (VN(/\b(cơn hen|lên cơn hen|lên cơn suyễn)\b/).test(` ${normalizeVi(q)} `) && lowQ.split(/\s+/).length <= 10 && !/cấp cứu/u.test(q)) {
          q = "hen suyễn khi nào cần đi cấp cứu";
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        //   (h) 05/11 (rà hiểu sai): tìm NHÀ THUỐC / BỆNH VIỆN gần đây ("nhà thuốc nào mở cửa khuya" từng ra bài mở nhà thuốc để kinh doanh)
        // (03/12: "chỗ ăn trưa / quán cháo GẦN bệnh viện" là tìm chỗ ĂN, không phải tìm bệnh viện)
        if (!VN(/\b(chỗ ăn|quán ăn|quán|ăn sáng|ăn trưa|ăn tối|cháo|cơm|phở|bún|cà phê|nhà nghỉ|khách sạn|chỗ ở)( \S+){0,4} gần (bệnh viện|phòng khám|nhà thuốc)\b/).test(` ${normalizeVi(q)} `) && VN(/\b(nhà thuốc|tiệm thuốc|hiệu thuốc|quầy thuốc|bệnh viện|phòng khám|trạm y tế|chỗ khám|mua thuốc)\b/).test(` ${normalizeVi(q)} `) && VN(/\b(gần|gần đây|gần nhất|ở đâu|chỗ nào|nào|mở cửa|còn mở|trực|24h|24 giờ|khuya|ban đêm)\b/).test(` ${normalizeVi(q)} `) && !VN(/\b(mở (một |cái )?(nhà thuốc|tiệm thuốc|quầy thuốc|phòng khám)|kinh doanh|giấy phép|vốn|thủ tục)\b/).test(` ${normalizeVi(q)} `) && lowQ.split(/\s+/).length <= 14) {
          const hosp = VN(/\b(bệnh viện|phòng khám|trạm y tế|chỗ khám)\b/).test(` ${normalizeVi(q)} `);
          return localReply(q, { role: "assistant", content: `Lomi chưa có danh sách ${hosp ? "bệnh viện / phòng khám" : "nhà thuốc"} trong app nên không chỉ chỗ cụ thể được 🙏\n• Mở **Google Maps** (hoặc bản đồ trên điện thoại) gõ “${hosp ? "bệnh viện gần đây" : "nhà thuốc gần đây"}” — xem giờ mở cửa và gọi trước cho chắc\n• ${hosp ? "Cần cấp cứu (khó thở, đau ngực, ngất, chảy máu nhiều…) → gọi **115** ngay, đừng tự đi tìm" : "Đêm khuya cần thuốc gấp thì các bệnh viện thường có nhà thuốc trực; dấu hiệu nặng (khó thở, đau ngực, sốt cao li bì…) → gọi **115**"}`, local: true, health: {} });
        }
        //   (i2) 06/11: "tôi muốn tìm một người hợp với mình", "tìm người đi cùng" → mục Quẹt (Làm quen) thay vì chỉ nhắc lại câu
        if (VN(/\b(tìm|kiếm)( được)?( một| 1)? (người|ai đó|ai|bạn|nửa kia)( \S+){0,2} (hợp với mình|hợp với tôi|hợp với tui|hợp với em|hợp nhau|đi cùng|đi chung|đồng hành|làm quen|để yêu|nói chuyện cùng|tâm sự cùng)\b/).test(` ${normalizeVi(q)} `) && lowQ.split(/\s+/).length <= 14 && !VN(/\b(chơi game|cà phê|đi ăn)\b/).test(` ${normalizeVi(q)} `)) {
          const qf2 = faqById("quetwhat");
          if (qf2) return localReply(q, { role: "assistant", content: `Muốn gặp người hợp với mình thì thử mục **Quẹt → Làm quen** nha 💚 Mình tạo nhu cầu (vd tìm bạn đi cà phê, đi phượt, hay tìm hiểu nghiêm túc), ai hợp thì kết nối nói chuyện.\n\n${qf2.a.vi}\n\nNhớ gặp lần đầu ở chỗ đông người, báo cho người thân biết nha.`, local: true, faqId: "quetwhat" });
        }
        //   (i) "muốn tìm bạn chơi game / đi cà phê" → mục Quẹt
        if (VN(/\b(tìm|kiếm|muốn có|cần)( \S+){0,1} (bạn|người|đồng đội|team)( \S+){0,1} (chơi game|chơi|đi chơi|đi cà phê|đi ăn|đánh game|leo rank|đi phượt|tập gym)\b/).test(` ${normalizeVi(q)} `) && lowQ.split(/\s+/).length <= 12) {
          const qf = faqById("quetwhat");
          if (qf) return localReply(q, { role: "assistant", content: `Tìm bạn thì vào **Quẹt** nha 🎮☕\n\n${qf.a.vi}`, local: true, faqId: "quetwhat" });
        }
        //   (j) 06/11: "làm vậy có ổn không ta?" ngay sau khi KỂ dự định ("mình định uống trà gừng trước khi ngủ") → hỏi chính dự định đó
        //       (trước đây bị hiểu là hỏi thăm Lomi: "Lomi khoẻ re nè 💪")
        const pu0 = [...msgs].reverse().find((m) => m.role === "user")?.content;
        if (pu0 && VN(/^(làm|như|thế|vậy|làm thế|làm vậy|như vậy|như thế|làm như vậy|làm như thế|cách đó|vậy thì)( vậy| thế)? (có )?(ổn|được|đc|ok|oke|tốt|sao|hợp lý|nên|an toàn)( không| ko| k| hông| hok| chưa)?( ta| nhỉ| ha| á| vậy| hả| bạn| lomi)*$/).test(normalizeVi(lowQ)) && pu0.split(/\s+/).length <= 20 && !pu0.includes("?")) {
          q = `${pu0.replace(/[.!…]+$/u, "")} có ổn không`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        //   (k) 06/11: "thuốc bắc / thuốc nam có tốt không" (nói chung, không nêu vị, không nêu bệnh) → không kéo theo vị / bệnh vừa nói
        const tnb = folkById("thuoc-nam-benh-nang");
        if (tnb && VN(/\b(thuốc nam|thuốc bắc|thuốc đông y|đông y|thuốc dân gian|thảo dược)\b/).test(` ${normalizeVi(q)} `) && VN(/\b(có tốt không|tốt không|có nên (uống|dùng)|có an toàn không|an toàn không|có hại không|có hiệu quả không|có tác dụng không|tin được không|có tốt bằng|hay thuốc tây|tốt hơn|khác nhau|khác gì|giống nhau|phân biệt)\b/).test(` ${normalizeVi(q)} `) && !findFolk(q.replace(/thuốc (nam|bắc|đông y|dân gian)|đông y|thảo dược/giu, " "))?.id && lowQ.split(/\s+/).length <= 14) {
          return localReply(q, { role: "assistant", content: `${VN(/\b(khác nhau|khác gì|giống nhau|phân biệt)\b/).test(` ${normalizeVi(q)} `) ? "Lomi **chưa có nguồn đã kiểm chứng** để phân biệt thuốc nam với thuốc bắc nên không dám giải thích bừa 🙏 Mỗi vị một khác — bạn cho Lomi tên vị" : "Thuốc nam / thuốc bắc thì **tuỳ từng vị**, nên Lomi không nói chung “tốt” hay “không tốt” được 🙏 Bạn cho Lomi tên vị"} (vd gừng, lá vối, nghệ…) để Lomi xem đúng vị đó nha.\n\nCòn đây là những điều nguồn y khoa lưu ý **chung** khi dùng thuốc nam / thuốc bắc 👇\n\n${renderFolk(tnb)}`, local: true, herb: tnb.id });
        }
        //   (j2) 06/11: "làm vậy có ổn không ta?" mà trước đó chưa kể dự định nào → hỏi bạn đang tính làm gì (không đáp "Lomi vẫn ổn")
        if (!rewroteRef.current && VN(/^(làm|như|thế|vậy|làm thế|làm vậy|như vậy|như thế|làm như vậy|làm như thế|cách đó|vậy thì)( vậy| thế)? (có )?(ổn|được|đc|ok|oke|tốt|sao|hợp lý|nên|an toàn)( không| ko| k| hông| hok| chưa)?( ta| nhỉ| ha| á| vậy| hả| bạn| lomi)*$/).test(normalizeVi(lowQ)))
          return localReply(q, { role: "assistant", content: "Bạn đang tính làm gì nè? Kể Lomi nghe cụ thể một chút (định làm gì, cho chuyện gì), rồi mình cùng xem có ổn không nha 🙂", local: true });
        //   (j3) "có cách nào nhẹ nhàng hơn không?" — hỏi cách khác cho chuyện vừa nói, nhưng chưa rõ chuyện nào → hỏi lại một câu
        if (VN(/^(có )?(cách|cách nào|cách gì|kiểu nào)( \S+)? (nhẹ nhàng|dễ|đơn giản|bớt cực|đỡ mệt|khác|ít tốn|nhẹ) ?(hơn)?( không| ko| k| hông| hok)?( ta| nhỉ| ha| á| vậy| hả)*$/).test(normalizeVi(lowQ)) && !la?.med && !la?.drug && !la?.herb)
          return localReply(q, { role: "assistant", content: "Có chứ, mình tìm cách nhẹ nhàng hơn nha 🙂 Bạn muốn nhẹ nhàng hơn trong chuyện nào nè — công việc, nghỉ ngơi, hay chuyện đang làm bạn mệt? Kể Lomi nghe thêm một chút nha.", local: true });
        //   (l) "thuốc này / thuốc đó dùng để làm gì" mà mấy lượt gần đây chưa nói tới thuốc nào → hỏi tên thuốc (trước đây nối nhầm vào bài đau khớp)
        const recentDrug = msgs.slice(-6).some((m) => m.role === "assistant" && (m.drug || m.herb));
        //   (chỉ câu hỏi trơn "thuốc này dùng để làm gì / trị gì / là thuốc gì" — câu có thêm nội dung như "ghi gây chóng mặt", "nguồn nghiên cứu" để lớp khác lo)
        if (VN(/^(cái |loại )?(thuốc|viên|viên thuốc) (này|đó|kia|ấy|nãy)( (dùng|uống|xài))?( (để|vào))? (làm gì|trị gì|chữa gì|trị bệnh gì|chữa bệnh gì|là thuốc gì|thuốc gì|có tác dụng gì|tác dụng gì|công dụng gì|có công dụng gì|dùng làm gì)( (vậy|vay|ạ|á|nhỉ|ta|nè|z|v))*$/).test(normalizeVi(lowQ)) && !recentDrug && !findIndexedDrug(q) && !findDrug(q) && !findFolk(q))
          return localReply(q, { role: "assistant", content: "Thuốc nào nè bạn? Bạn gõ **tên thuốc** ghi trên vỉ / hộp (vd Panadol, Decolgen, Smecta…) để Lomi tra đúng thuốc đó nha 💊", local: true, health: {} });
        //   (m) "uống thuốc xong thấy buồn ngủ thì sao" — không nêu tên thuốc → nói thật là có thể do thuốc, hỏi tên thuốc (trước đây đáp "Lomi ôm bạn")
        const seGen = ["buồn ngủ", "chóng mặt", "buồn nôn", "nổi mẩn", "ngứa", "mệt", "đau bụng", "khô miệng"].find((w) => VN(new RegExp(`\\b${w}\\b`)).test(` ${normalizeVi(q)} `));
        if (seGen && VN(/\b(uống|dùng|xài) (thuốc|viên thuốc)( \S+){0,2} (xong|rồi|vào|thì)\b/).test(` ${normalizeVi(q)} `) && !findIndexedDrug(q) && !findDrug(q) && !la?.drug) {
          const ahl = seGen === "buồn ngủ" ? drugAsk("thuoc chong di ung co tac dung phu gi", {})?.text.split("\n").find((l) => /gây buồn ngủ/u.test(l)) : undefined;
          return localReply(q, { role: "assistant", content: `**${seGen.charAt(0).toUpperCase() + seGen.slice(1)}** sau khi uống thuốc có thể là tác dụng phụ của chính thuốc đó — mỗi thuốc mỗi khác nên Lomi cần biết **tên thuốc** (ghi trên vỉ / hộp) để tra đúng nha 💊${ahl ? `\n\nVí dụ nhóm **thuốc chống dị ứng** theo nguồn:\n${ahl}` : ""}\n\n• Trong lúc chờ: đừng lái xe hay làm việc cần tỉnh táo nếu đang ${seGen}\n• Thấy nặng hơn hoặc lạ (khó thở, sưng môi mặt, nổi mẩn khắp người) → đi khám ngay / gọi **115**\n• Thuốc bác sĩ kê thì hỏi lại bác sĩ / dược sĩ, đừng tự ngưng`, local: true, health: {} });
        }
        //   (n) "nghệ vàng và tinh bột nghệ có giống nhau không" — so hai thứ của một vị → thẻ vị đó (không ra bảng dinh dưỡng)
        const hcmp = findFolk(q);
        if (hcmp && hcmp.id !== "thuoc-nam-benh-nang" && VN(/\b(giống nhau|khác nhau|khác gì|có giống|phân biệt)\b/).test(` ${normalizeVi(q)} `))
          return localReply(q, { role: "assistant", content: `Lomi **chưa có nguồn so sánh riêng** cho câu này nên không dám nói giống hay khác 🙏 Đây là những gì nguồn nói về **${hcmp.names[0]}** nha 👇\n\n${renderFolk(hcmp, null, Date.now(), q)}`, local: true, herb: hcmp.id });
        //   (o) 11/11: "Quán này có ổn không?" sau khi Lomi gợi ý quán → chỉ cách xem đánh giá (trước đây "Lomi khoẻ re 💪")
        if (VN(/\b(quán|chỗ|tiệm|nơi|khách sạn|homestay) (này|đó|kia|vừa rồi|đầu tiên|thứ \S+)\b/).test(` ${normalizeVi(q)} `) && VN(/\b(ổn|ngon|được|tốt|đáng|uy tín|sạch|đẹp|rẻ|mắc|đắt)\b/).test(` ${normalizeVi(q)} `) && lowQ.split(/\s+/).length <= 12) {
          const hadPlaces = msgs.slice(-12).some((m) => m.role === "assistant" && m.places?.length);
          return localReply(q, { role: "assistant", content: hadPlaces ? "Lomi chưa tự đi thử nên không dám chấm điểm thay bạn 🙏 Bạn bấm vào thẻ quán để xem **sao và nhận xét của người dùng iLomi**, ưu đãi đang có, giờ mở cửa nha — đọc thêm nhận xét trên Google Maps nữa cho chắc." : "Quán nào nè bạn? Gõ **tên quán** (hoặc hỏi Lomi tìm quán trước) để Lomi mở thẻ có đánh giá của người dùng iLomi cho bạn xem nha 🙂", local: true });
        }
        //   (p) 11/11: "Gừng có phải là vị thuốc nam không?" → thẻ vị đó (trước đây ra cả danh sách thuốc nam)
        const isHerb = lowQ.match(/^(.+?)\s+(?:có\s+)?phải\s+(?:là\s+)?(?:một\s+)?(?:vị\s+|loại\s+|cây\s+)?(?:thuốc nam|thuốc bắc|dược liệu|vị thuốc|thảo dược|cây thuốc|thuốc đông y)/u);
        const ih = isHerb ? findFolk(isHerb[1]) : null;
        if (ih && ih.id !== "thuoc-nam-benh-nang")
          return localReply(q, { role: "assistant", content: `**${ih.names[0].charAt(0).toUpperCase() + ih.names[0].slice(1)}** có trong kho dược liệu / mẹo dân gian Lomi đã đối chiếu nguồn nè 🌿 Lomi chưa có nguồn xếp loại “thuốc nam hay thuốc bắc” riêng, nên đây là những gì nguồn nói về vị này 👇\n\n${renderFolk(ih, null, Date.now(), q)}`, local: true, herb: ih.id });
        //   (q) 11/11: "có nên đánh liều một lần không" → giúp cân nhắc, không quyết thay (trước đây lặp lại lời khuyên mở tiệm của lượt trước)
        if (VN(/\b(đánh liều|liều một lần|liều 1 lần|liều thử|mạo hiểm (một|1) lần|liều ăn nhiều|chơi lớn|all in)\b/).test(` ${normalizeVi(q)} `) && lowQ.split(/\s+/).length <= 14)
          return localReply(q, { role: "assistant", content: "Chuyện **đánh liều** thì Lomi không quyết thay bạn được, nhưng mình cân nhắc cùng nha 🙂\n• **Tệ nhất** có thể xảy ra là gì — mất bao nhiêu tiền, thời gian, và mình có chịu được không?\n• Có cách **thử nhỏ trước** không (làm thử vài tuần, bỏ vốn ít) thay vì dồn hết một lần?\n• Nếu không làm, một năm nữa mình có tiếc không?\n• Đừng đánh liều bằng tiền vay hay tiền cần cho chi tiêu thiết yếu.\n\nBạn đang tính liều chuyện gì nè? Kể Lomi nghe để mình xem kỹ hơn.", local: true });
        //   (e) lời đáp trước có nhắc gói bù nước (ORS / Oresol) mà hỏi "gói đó pha ntn" → hỏi cách pha Oresol
        if (la && /Oresol|ORS|bù nước/u.test(la.content) && VN(/\bpha\b/).test(` ${normalizeVi(q)} `) && VN(/\b(gói|nó|đó|này|cái đó|thuốc đó)\b/).test(` ${normalizeVi(q)} `) && !findIndexedDrug(q) && !findDrug(q)) {
          q = `oresol ${q}`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
        //   (d) đang nói một bệnh mà hỏi "ở nhà cần theo dõi những gì" — theo dõi dấu hiệu bệnh, không phải nút Theo dõi trong app
        const hl = la?.health?.label ?? (la?.med?.id ? medNameOfId(la.med.id) ?? undefined : undefined);
        if (hl && VN(/\b(theo dõi|để ý|canh chừng)( \S+){0,2} (gì|những gì|những dấu hiệu gì|dấu hiệu gì|thế nào|ra sao|cái gì)\b/).test(` ${normalizeVi(q)} `) && !VN(/\b(người|bạn bè|tài khoản|trang|quán|app)\b/).test(` ${normalizeVi(q)} `)) {
          q = `${hl} cần theo dõi dấu hiệu gì, khi nào cần đi khám`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
      }
      // 05/11 (bộ đề "nói kiểu khác"): câu cụt "<bệnh> sao" / "sốt làm gì" / "mụn sao" (≤ 4 chữ, tên bệnh có thẻ) → hỏi cách chăm sóc
      {
        const cw = q.trim().replace(/[?!.…]+$/u, "").split(/\s+/);
        const tail = VN(/^(sao|làm sao|lm sao|làm gì|sao đây|sao giờ|sao ta|thì sao)$/);
        const k = cw.length >= 2 && cw.length <= 4 ? [2, 1].find((t) => cw.length > t && tail.test(normalizeVi(cw.slice(-t).join(" ")))) : undefined;
        const cond = k ? cw.slice(0, -k).join(" ").replace(/^(bị|bi)\s+/iu, "") : "";
        if (cond && !la?.med && !la?.drug && findMedId(`bị ${cond} nên làm gì`) && !findIndexedDrug(cond) && !findDrug(cond)) {
          q = `bị ${cond} nên làm gì`;
          raw = q;
          shownRef.current = { from: q, to: typed };
          rewroteRef.current = true;
        }
      }
      // 05/11: Lomi vừa hỏi "Bạn muốn biết X là gì, nên xử lý thế nào hay ăn uống cần kiêng gì?" mà đáp "tất cả / cả 3 / hết"
      //   → đưa nguyên thẻ kiến thức của X (câu "X là gì" ra thẻ đủ phần), thay vì "chưa được tiếp thu".
      if (la?.health?.label && /muốn biết .+\?$/u.test(la.content) && VN(/^(tất cả|tất|hết|hết luôn|cả (2|3|hai|ba)|cả (2|3|hai|ba) (luôn|phần|cái)|toàn bộ|tất tần tật|đủ hết|full|all|muốn biết hết|biết hết)( luôn| nha| nhé| nhe| đi| ạ| á| nè| lun)*$/).test(normalizeVi(q))) {
        q = `${la.health.label} là gì`;
        raw = q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
      // 01/11: ĐÍNH CHÍNH / ĐỔI Ý ("à không, ý là cảm lạnh", "nhầm, là tôi bị sốt", "ý là trà xanh") → ghép phần mới vào đúng chỗ
      //   của câu hỏi trước, giữ loại câu hỏi; "thôi không bói nữa, cho hỏi đau lưng" → hỏi chuyện mới (lib/lomiRepair)
      const rp = repairTurn(q, pu?.raw ?? pu?.content);
      if (rp?.ask) return localReply(q, { role: "assistant", content: rp.ask, local: true });
      if (rp?.faqId) {
        const rf = faqById(rp.faqId);
        if (rf) return localReply(rp.q, { role: "assistant", content: rf.a.vi, local: true, faqId: rf.id });
      }
      if (rp) {
        q = rp.q;
        raw = rp.q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
        if (rp.lead) emoRef.current = rp.lead;
        if (!en) addViTurn([q, expandTeen(q), senseCanon(expandTeen(q))]);
      }
      // 01/11: phủ định kép / tu từ ("không phải A mà là B", "chẳng lẽ X không Y", "X đâu có Y đâu") → câu hỏi thẳng (lib/lomiQShape)
      const ng = normNeg(q);
      if (ng && ng !== q) {
        q = ng;
        raw = ng;
        if (!en) addViTurn([q, expandTeen(q), senseCanon(expandTeen(q))]);
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
      // 01/11 (vòng 13): KỂ LẠI LỜI NGƯỜI KHÁC ("bạn tôi nói uống bia nhiều bị gout", "trên mạng nói ăn chuối lúc đói bị đau bụng") —
      //   người dùng KHÔNG kể mình bị bệnh, mà muốn biết lời đó có đúng không → hỏi thẳng điều được nói ("… có đúng không")
      const hs = q.normalize("NFC").replace(/[?!.…]+$/u, "").match(/^(?:(?:mà|nhưng|ủa)\s+)?(?:(?:người ta|thiên hạ|mọi người|bạn (?:tôi|tui|mình|em)|(?:mẹ|má|ba|bố|vợ|chồng|bà|ông|chị|anh|em) (?:tôi|tui|mình|em|anh|chị)|trên mạng|trên facebook|trên tiktok|trên youtube|có người)\s+(?:(?:hay|cứ|thường|cũng)\s+)?(?:nói|bảo|đồn|khuyên)|nghe nói|nghe đồn|nghe bảo|nghe người ta (?:nói|bảo))\s+(?:là\s+|rằng\s+)?(.{6,80})$/iu);
      if (!rp && hs && !qtypeOf(hs[1]) && !VN(/\b(tôi|tui|mình|em)\b/).test(` ${normalizeVi(hs[1])} `.replace(/^ (?:bị|phải) /u, " "))) {
        q = `${hs[1]} không`;
        raw = q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
        if (!en) addViTurn([q, expandTeen(q), senseCanon(expandTeen(q))]);
      }
      // 01/11 (vòng 13): câu BỊ ĐỘNG "tôi bị cà phê làm cho mất ngủ" → quan hệ "cà phê có làm mất ngủ không"
      const pv = q.normalize("NFC").replace(/[?!.…]+$/u, "").match(/^(?:(?:tôi|tui|mình|em|anh|chị|con|bé)\s+)?bị\s+(.{2,25}?)\s+làm\s+(?:cho\s+)?(?:(?:tôi|tui|mình|em)\s+)?(?:bị\s+)?(.{2,25})$/iu);
      // (05/11 — Kir: "bị ho nên làm gì" bị đổi thành "ho nên có làm gì không" → "chưa có kiến thức"): "làm gì / làm sao" là HỎI CÁCH,
      //   không phải câu bị động — vế sau là từ hỏi, hoặc vế trước kết thúc bằng "nên / phải / thì / cần" thì không đổi.
      const pvAsk = !!pv && (/^(gì|j|sao|chi|thế nào|như nào|như thế nào|gì đây|gì bây giờ|gì giờ|gì cho|gì để)\b/u.test(pv[2].toLowerCase()) || /\s(nên|phải|thì|cần|có thể)$/u.test(pv[1].toLowerCase()));
      if (!rp && pv && !pvAsk) {
        q = `${pv[1]} có làm ${pv[2]} không`;
        raw = q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
        if (!en) addViTurn([q, expandTeen(q), senseCanon(expandTeen(q))]);
      }
      // 01/11 (vòng 11): lời mở đầu "cô muốn hỏi / bà cho hỏi / chú hỏi chút" — người HỎI, không phải người bệnh ("cô muốn hỏi con cô 3 tuổi ho…")
      //   (xưng hô đã học ở trên rồi; bỏ lời mở đầu để các lớp sau đọc đúng chủ ngữ của chuyện được kể)
      const pre = q.normalize("NFC").match(/^(?:(?:cô|chú|bà|ông|bác|dì|cậu|mợ|tôi|tui|mình|em|anh|chị|con|cháu)\s+)?(?:muốn hỏi|muốn hỏi là|cho hỏi|xin hỏi|hỏi chút|hỏi xíu|hỏi cái|muốn hỏi chút|muốn hỏi xíu|tự hỏi|đang tự hỏi|thắc mắc|đang thắc mắc|thắc mắc là|muốn biết|muốn biết là)\s*(?:là\s+|con\s+ơi\s+|nha\s+|không biết\s+|liệu\s+)?(?:liệu\s+)?(?=\S+\s+\S+\s+\S)/iu);
      if (!rp && pre && pre[0].length < q.length - 6) {
        q = q.normalize("NFC").slice(pre[0].length);
        raw = q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
        if (!en) addViTurn([q, expandTeen(q), senseCanon(expandTeen(q))]);
      }
      // 01/11: "sốt (vậy) có sao không", "ho có nguy hiểm không" — câu hỏi về MỘT triệu chứng không có "bị" → đọc như "bị sốt có sao không"
      const sxq = q.normalize("NFC").match(/^((?:sốt|ho|sổ mũi|nghẹt mũi|tiêu chảy|táo bón|nôn|ói|buồn nôn|chóng mặt|mệt|khó ngủ|mất ngủ|đau (?:đầu|bụng|lưng|họng|răng|ngực|khớp|bụng dưới))(?:\s+(?:cao|nhẹ|nhiều|hoài|mãi|liên tục))?)\s+(?:(?:vậy|thế|như vậy|như thế|vầy)\s+)?(có sao|có nguy hiểm|nguy hiểm)\s+(không|ko|k|hông|hả)\s*[?!.]*$/iu);
      if (!rp && sxq) {
        q = `bị ${sxq[1]} ${sxq[2]} ${sxq[3]}`;
        raw = q;
        if (!en) addViTurn([q, expandTeen(q), senseCanon(expandTeen(q))]);
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
      // 01/11: "trước khi đi ngủ nên ăn / uống gì" — hỏi ăn uống cho GIẤC NGỦ (phần ăn uống của thẻ mất ngủ), không phải nhờ gợi ý món
      //   ("uống gì cho dễ ngủ", "ăn gì để ngủ ngon" — mục đích là giấc ngủ, không phải nhờ gợi ý món / đồ uống)
      if (!rp && (VN(/\b(trước khi (đi )?ngủ|trước giờ ngủ|tối trước khi ngủ|sát giờ ngủ)\b/).test(` ${normalizeVi(q)} `) || VN(/\b(ăn|uống) gì (cho|để|giúp) (dễ ngủ|ngủ ngon|ngủ sâu|ngủ được|ngon giấc)\b/).test(` ${normalizeVi(q)} `)) && VN(/\b(ăn gì|uống gì|nên ăn|nên uống|ăn được không|uống được không)\b/).test(` ${normalizeVi(q)} `) && !findMedId(q)) {
        emoRef.current = "Lomi trả lời theo phần ăn uống cho giấc ngủ (nguồn về mất ngủ) nha 🌙";
        q = "mất ngủ nên ăn uống gì";
        raw = q;
        if (!en) addViTurn([q, expandTeen(q), senseCanon(expandTeen(q))]);
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
      const rr = pu && !rp ? await resolveRef(q, pu.raw ?? pu.content, la) : null;
      if (rr) {
        q = rr;
        raw = rr;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
    }
    // 31/10 (list 7): lượt trước hỏi 2 ý — giờ nói "ý thứ 2", "câu sau", "còn ý kia", hay nhắc lại một chữ của ý kia ("quán bánh căn ấy",
    //   "cái đặt xe đó") → trả lời đúng ý đó.
    if (!forceAi && !en && !danger0 && !rewroteRef.current && q.split(/\s+/).length <= 8) {
      const prevUserMsg = [...msgs].reverse().find((m) => m.role === "user");
      const prevA1 = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1] : undefined;
      const segs = prevUserMsg ? looseSegs(prevUserMsg.raw ?? prevUserMsg.content) : [];
      const pend = prevA1?.quick?.[0] && prevA1.content.includes("Còn ý “") ? prevA1.quick[0] : undefined;
      if (segs.length >= 2 || pend) {
        const nq = ` ${normalizeVi(q)} `;
        const meta = /\b(y thu (2|hai)|cau (sau|thu hai|thu 2|hoi sau|con lai)|y sau|y kia|con y|phan sau|phan kia|y con lai|tra loi (not|tiep|cau sau|y sau|phan)|cau kia)\b/.test(nq);
        const wantEmo = /\b(tinh cam|chuyen buon|cam xuc|tam su|chuyen (cua )?(toi|tui|minh|em))\b/.test(nq) || (meta && !!(prevA1?.search || prevA1?.dish || prevA1?.faqId || prevA1?.biz));
        const emoSeg = segs.find((x) => EMO.test(` ${normalizeVi(x)} `) || VN(/\b(người yêu|ny|chia tay|người cũ)\b/).test(` ${normalizeVi(x)} `));
        const STOP = new Set("y cau cai do ay nay kia nha nhe con thi sao tra loi phan cho vay nua toi tui minh cua di a ha truoc sau hoi the".split(" "));
        const toks = normalizeVi(q).split(/\s+/).filter((t) => t.length >= 2 && !STOP.has(t));
        const pick = (x: string) => normalizeVi(x).split(/\s+/).filter((t) => toks.includes(t)).length;
        let target: string | undefined;
        if (wantEmo && emoSeg && !pend) target = emoSeg;
        else if (meta) target = pend ?? segs[segs.length - 1];
        else if (toks.length) {
          const best = [...segs, ...(pend ? [pend] : [])].map((x) => ({ x, n: pick(x) })).sort((a, b) => b.n - a.n)[0];
          if (best && best.n >= 1 && (best.n >= 2 || toks.length <= 2)) target = best.x;
        }
        if (target && normalizeVi(target) !== normalizeVi(q)) {
          q = target.trim().replace(/^(?:và|với|mà|ngoài ra|tiện hỏi|còn)\s+/iu, "");
          raw = q;
          shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
        }
      }
    }
    if (!forceAi && !en && !danger0) {
      const nl = q.normalize("NFC").match(/^(?:ko|không|k|hông|chứ không)\s+phải\s+(?:là\s+)?(?:hỏi\s+)?[^,]{2,30},\s*(?:mà\s+)?(?:(?:tui|tôi|mình|em|anh|chị)\s+)?(?:(?:muốn\s+)?hỏi\s+)?(.{4,})$/iu)
        ?? q.normalize("NFC").match(/^(.{6,}?)[,.]?\s+(?:chứ\s+)?(?:không|ko|k)\s+phải\s+(?:chữa|hỏi|trị)\s+(?:bệnh|người)[.!]?$/iu);
      const negPart = nl ? q.normalize("NFC").slice(0, Math.max(0, q.normalize("NFC").indexOf(nl[1]))) : "";
      if (nl && (VN(/\b(hỏi|chẩn đoán|bệnh|chữa bệnh)\b/).test(` ${normalizeVi(negPart || q)} `) || (domainOf(negPart.replace(/^(?:ko|không|k|hông|chứ không)\s+phải\s+/iu, "")) ?? "x") !== (domainOf(nl[1]) ?? "y"))) {
        q = nl[1].trim();
        raw = q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
      // "Không phải đau đầu do thiếu nước mà do thiếu ngủ thì làm gì" → "đau đầu do thiếu ngủ thì làm gì"
      const nd2 = q.normalize("NFC").match(/^(?:ko|không|k)\s+phải\s+(.{2,25}?)\s+do\s+.{2,25}?\s+mà\s+(?:là\s+)?do\s+(.{2,40})$/iu);
      if (nd2) {
        q = `${nd2[1]} do ${nd2[2]}`;
        raw = q;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
      }
      // Vế đầu chỉ là cảm xúc ("buồn quá, mà tìm quán nào yên tĩnh…", "áp lực thi cử quá, uống cà phê nhiều có sao không")
      //   → trả lời vế sau, mở đầu bằng một câu thấu cảm.
      const emo = emoLead(q);
      if (emo) {
        q = emo.rest;
        raw = emo.rest;
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
        emoRef.current = emo.line;
      }
      // Hai chuyện khác hẳn nhau trong một tin → trả lời ý đầu, ý sau thành nút bấm.
      //   (13/11: "Đi xem tarot XONG đói bụng, gần Nhà thờ Đức Bà có món gì ăn nhẹ" — vế bói chỉ là kể; ý chính là tìm quán → không tách)
      const tarotByQ = !!detectSearch(q) && VN(/\b((xem|bói|coi|rút) (bài |tarot |bói )?(xong|rồi)|(định|tính|sẽ) (đi )?(bói|xem tarot|xem bói|coi bói)( \S+){0,6} (ở|tại) (quán|chỗ))\b/).test(` ${normalizeVi(q)} `);
      //   (19/11: hỏi nấu / chuẩn bị đồ ăn cả câu — "đưa hai cháu đi công viên, muốn chuẩn bị đồ ăn mang theo…, gợi ý thêm món dễ chia phần" — không tách)
      // 20/11 (#38): "thuốc X có gây A hoặc B không" là MỘT câu hỏi tác dụng phụ — không tách đôi.
      const drugSide2 = !!(findDrug(q) || findIndexedDrug(q)) && VN(/\b(gây|tác dụng phụ|ảnh hưởng)\b/).test(` ${normalizeVi(q)} `);
      let sp = tarotByQ || drugSide2 || (isCookAsk(q) && !NOT_COOK_CTX.test(` ${normalizeVi(q)} `)) ? null : (splitTwo(q) ?? splitWho(q));
      //   (13/11, G10-094: "Từ ngày mở shop mình bỏ bữa, giờ đau bụng dữ dội kèm nôn, cần đi khám ngay không" — vế sau là chuyện sức khoẻ
      //   đang cấp → trả lời vế đó trước, vế làm ăn thành nút)
      const SICK = VN(/\b(đau|sốt|nôn|ói|khó thở|chóng mặt|chảy máu|ngất|co giật|tiêu chảy|đi khám|cấp cứu)\b/);
      if (sp && SICK.test(` ${normalizeVi(sp[1])} `) && !SICK.test(` ${normalizeVi(sp[0])} `)) sp = [sp[1], sp[0]];
      if (sp) {
        q = sp[0];
        raw = sp[0];
        shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
        splitRef.current = sp[1];
      }
    }
    // 01/11 (vòng 11): câu đã được viết lại (bỏ lời mở đầu, sửa ý, chuẩn hoá phủ định…) → đọc lại KHUNG CÂU từ câu đã viết lại,
    //   để người được nói tới / chủ ngữ là của câu thật sự được hỏi ("cô muốn hỏi con cô 3 tuổi ho" → người bệnh là con cô)
    if (rewroteRef.current && !en && fr) {
      const frR = parseVi(raw, { addr: loadMem(user.id).addr, partnerCtx });
      fr = withAbout(frR, lastMsg0?.role === "assistant" ? lastMsg0.about : null);
    }
    if (!forceAi && !danger0) {
      // 31/10 (list 7): "Tôi rút được lá The Hermit khi hỏi chuyện tình cảm" — kể lá đã rút (ở đâu đó), không phải xin rút bài mới
      const lowC = raw.normalize("NFC").toLowerCase();
      //   (01/11: "lá Death có phải là chết không", "lá The Tower có xấu không" — hỏi NGHĨA một lá cụ thể, kể cả không có chữ "rút được")
      if (!en && (VN(/\b(rút được|bốc được|ra lá|ra được|rút ra|rút trúng|bốc trúng|tôi rút|em rút|mình rút|tui rút|anh rút|chị rút)\b/).test(` ${normalizeVi(lowC)} `) || (VR(/(?:^|\s)lá(?=\s)/u).test(lowC) && VN(/\b(nghĩa|có phải|là gì|tốt không|xấu không|có sao|đáng sợ|có xấu|có tốt)\b/).test(` ${normalizeVi(lowC)} `))) && !VN(/\b(rút cho|rút giúp|rút giùm|rút đi|rút thêm|rút lại)\b/).test(` ${normalizeVi(lowC)} `)) {
        for (let id = 0; id < TAROT_DECK_SIZE; id++) {
          const c = tarotCard(id);
          if (lowC.includes(c.name.en.toLowerCase()) || (c.name.vi.length >= 6 && lowC.includes(c.name.vi.toLowerCase()))) {
            const topicW = VN(/\b(tình cảm|tình yêu|người yêu|crush|ny)\b/).test(` ${normalizeVi(lowC)} `) ? "tình cảm" : VN(/\b(công việc|việc làm|sự nghiệp)\b/).test(` ${normalizeVi(lowC)} `) ? "công việc" : VN(/\b(tiền|tài chính)\b/).test(` ${normalizeVi(lowC)} `) ? "tiền bạc" : "";
            return localReply(q, { role: "assistant", content: `🔮 **${c.name.vi}** (${c.name.en})${topicW ? ` — với câu hỏi về **${topicW}**` : ""}:\n\n• **Xuôi:** ${c.up.vi}\n• **Ngược:** ${c.rev.vi}\n\nĐọc theo hướng gợi ý để mình ngẫm thôi nha — tarot không quyết định thay bạn. Bạn rút ra xuôi hay ngược?`, local: true });
          }
        }
      }
      // 31/10 (list 7): nhờ Lomi làm thay (đặt bàn, gọi điện, chuyển tiền, nhắn tin…) → nói thật + chỉ chỗ tự làm
      // 01/11 (vòng 21): "phân vân có nên đi khám không" mà chưa nói đang bị gì, và lượt trước KHÔNG đang nói chuyện sức khoẻ → hỏi lại một câu
      const lastH = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1] : undefined;
      if (!en && !detectTarot(raw) && !lastH?.med && !lastH?.health && !lastH?.sx?.length && !lastH?.thread && raw.split(/\s+/).length <= 14 && VN(/\b(có nên|có cần|nên|cần) (đi )?(khám|bác sĩ|đi viện|gặp bác sĩ)( không| ko| k| hông| chưa)?\b/).test(` ${normalizeVi(raw)} `) && !findMedId(raw) && !VN(/\b(đau|sốt|ho|nôn|ói|tiêu chảy|táo bón|ngứa|sưng|chảy máu|mệt|chóng mặt|khó thở|bị|nổi|mất ngủ|lo âu|buồn|bé|con|mẹ|ba|bố)\b/).test(` ${normalizeVi(raw)} `))
        return localReply(q, { role: "assistant", content: "Bạn đang thấy **khó chịu ở đâu, bị bao lâu rồi** nè? Kể Lomi nghe một chút để Lomi xem khi nào nên đi khám cho đúng nha 🩺 (Thấy khó thở, đau ngực, lơ mơ hay chảy máu nhiều thì gọi **115** ngay.)", local: true });
      const ac = en ? null : actionReply(raw);
      if (ac) return localReply(q, { role: "assistant", content: ac.text, local: true, ...(ac.faqId ? { faqId: ac.faqId } : {}) });
      // 01/11: NGƯỜI BỆNH là con vật ("con mèo nhà tui bị tiêu chảy") — không đưa nguyên nhân / mẹo / thuốc của người (lib/lomiQShape)
      const pet = en ? null : petPatient(raw);
      if (pet && !VN(/\b(thuốc của người|thuốc người|uống thuốc|cho uống)\b/).test(` ${normalizeVi(raw)} `)) {
        rewroteRef.current = true;
        return localReply(q, { role: "assistant", content: `Thương bé ${pet} ghê 🥺 Kiến thức sức khoẻ của Lomi là **cho người**, nên Lomi không nói nguyên nhân hay cách chữa cho ${pet} được — con vật bị bệnh khác người, nhiều thuốc người dùng bình thường lại độc với chó mèo.\n• Đừng tự cho bé uống thuốc của người\n• Đưa bé đi **bác sĩ thú y** để được khám\n• Bé lả đi, bỏ ăn uống, khó thở, co giật hay chảy máu → đưa đi thú y **ngay**${VN(/\b(ăn phải|nuốt phải|ăn nhầm|uống nhầm|liếm phải)\b/).test(` ${normalizeVi(raw)} `) ? "\n• Bé **ăn / nuốt phải** thứ lạ thì gọi hoặc đưa đi thú y **ngay**, kể cả khi bé chưa có biểu hiện gì — mang theo bao bì hoặc thứ bé đã ăn" : ""}`, local: true, about: { text: `${pet}`, kind: "pet" } });
      }
      // xin liều / dùng thuốc của người khác; xin chẩn đoán vòng; "có nguy hiểm không"
      // 01/11 (vòng 25): câu KỂ nhiều vế có tên bệnh của chính mình + một vế đang đau / sưng / sốt ("tôi bị gout, hôm qua lỡ uống bia,
      //   giờ đau chân quá") — câu dài nên các lớp thẻ bệnh bỏ qua, từng bị đáp "Uống bia hả 🥺". Đây là đang lên cơn → phần chăm sóc của bệnh đó.
      if (!en && !looksLikeQuestion(raw) && /,/.test(raw)) {
        const idS = findMedId(raw);
        const nS = ` ${normalizeVi(raw)} `;
        const parts = raw.split(/\s*,\s*/);
        const flare = parts.slice(1).find((x) => VN(/\b(đau|sưng|nhức|sốt|ngứa|nổi mẩn|khó thở|tái phát|lên cơn)\b/).test(` ${normalizeVi(x)} `));
        if (idS && flare && VN(/\b(tôi|tui|mình|em|anh|chị) (bị|đang bị|có)\b/).test(nS) && medKindOf(idS) !== "mental") {
          const mtS = await loadMedTopic(idS);
          const mrS = mtS ? renderMed(mtS, "care") : null;
          if (mtS && mrS?.text) {
            rewroteRef.current = true;
            return localReply(q, { role: "assistant", content: `Bạn đang bị **${medName(mtS)}** mà ${((f) => (/^(mấy|dạo|hôm|tối|sáng|chiều|từ|tự nhiên|tuần|gần đây)/iu.test(f) ? f : `giờ ${f}`))(flare.trim().replace(/^(giờ|bây giờ|mà|nhưng|rồi|thì)\s+/iu, "").replace(/[.!…]+$/u, ""))} hả 🩺 Lomi gửi phần chăm sóc${/khám/u.test(mrS.text) ? " và khi nào cần đi khám" : ""} nha:\n\n${mrS.text}`, local: true, health: {}, med: { id: mtS.id, aspect: "care" }, quick: mrS.quick });
          }
        }
      }
      // 01/11 (vòng 24): gõ không dấu "bi nam da" — NÁM da (sạm màu) hay NẤM da (nhiễm nấm)? Hai thẻ khác nhau → hỏi lại.
      if (!en && !/\P{ASCII}/u.test(typed) && /(^|\s)nam da(?=\s|$)/i.test(` ${normalizeVi(typed)} `)) {
        const base = typed.replace(/[?!.]+$/, "");
        return localReply(q, { role: "assistant", content: "Lomi hỏi lại chút nha 🙂 Bạn gõ không dấu nên Lomi chưa chắc: ý bạn là **nám da** (mảng da sạm màu) hay **nấm da** (nhiễm nấm, hay ngứa)?", local: true, quick: [base.replace(/nam da/i, "nám da"), base.replace(/nam da/i, "nấm da")] });
      }
      // 01/11 (vòng 23): gõ không dấu "bi gout an toi dc ko" — "toi" là TỎI hay bữa TỐI? Không đoán → hỏi lại, kèm 2 câu bấm sẵn.
      if (!en && !/\P{ASCII}/u.test(typed) && findMedId(raw)) {
        const nt = ` ${normalizeVi(typed)} `;
        const mt = nt.match(/ (an) toi (?=(duoc|dc|đc|co|ko|k|khong|hong|tot|nha|nhe)\b)/);
        if (mt) {
          const base = typed.replace(/[?!.]+$/, "");
          const re = new RegExp(`\\b${mt[1]} toi\\b`, "i");
          return localReply(q, { role: "assistant", content: "Lomi hỏi lại chút nha 🙂 Bạn gõ không dấu nên Lomi chưa chắc: ý bạn là ăn **tỏi** hay ăn **bữa tối**?", local: true, quick: [base.replace(re, "ăn tỏi"), base.replace(re, "ăn tối")] });
        }
      }
      // 04/11: bị ho + hỏi một món / thói quen cụ thể ("ho có ăn tôm đc k", "ho uống sữa được không") → trả lời thẳng món đó (lib/lomiFolk)
      // (câu hỏi tiếp ngắn ngay sau lời đáp về ho / sốt — "Có ăn tôm được không?" — mang theo chuyện ho / sốt đang nói)
      const lastMedId = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1].med?.id : undefined;
      const carry = !en && (lastMedId === "ho" || lastMedId === "sot") && q.split(/\s+/).length <= 9 && VN(/\b(ăn|uống|kiêng|tắm|gội|gió|lây|hút thuốc|ngậm|súc)\b/).test(` ${normalizeVi(q)} `) && !VN(/\b(quán|tìm|ở đâu|gần đây|bé|con|trẻ|cháu)\b/).test(` ${normalizeVi(q)} `);
      // 04/11: "mất ngủ uống trà gì / trà nào giúp ngủ ngon" → tóm các loại trà, thảo dược hay dùng kèm bằng chứng (lib/lomiFolk)
      const st = en ? null : sleepTeaReply(q);
      if (st) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: st, local: true, health: {}, med: { id: "mat-ngu" } }); }
      const cf = en ? null : coughFocusReply(q) ?? feverFocusReply(q) ?? (carry ? (lastMedId === "ho" ? coughFocusReply(`bị ho ${q}`) : feverFocusReply(`bị sốt ${q}`)) : null);
      if (cf) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: cf, local: true, health: {}, med: { id: /sốt/u.test(cf) && !/khi ho/u.test(cf) ? "sot" : "ho" } }); }
      // 05/11: vừa nói một thuốc trong danh mục (vd Prospan) mà hỏi liều nối "cho bé 3 tuổi uống mấy ml" → liều / ý CÓ NGUỒN của chính thuốc đó
      //   (trước đây lời chung "Lomi không tính liều cho bé" dù nguồn của thuốc có ghi liều theo tuổi).
      const lastDrugNm = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1].drug?.name : undefined;
      if (!en && lastDrugNm && findIndexedDrug(lastDrugNm) && !findIndexedDrug(raw) && !findDrug(raw) && !overdoseMention(raw) && normalizeVi(raw).split(" ").length <= 12 && VN(/\b(mấy|bao nhiêu|liều|ml|viên|gói|ống|giọt|lần|ăn no|lúc no|lúc đói|bụng đói|trước ăn|sau ăn|trước khi ăn|sau khi ăn|trước hay sau|uống lúc nào|lúc nào|khi nào|pha)\b/).test(` ${normalizeVi(raw)} `)) {

        const dk = drugAsk(`${lastDrugNm} ${raw}`, {});
        if (dk) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: dk.text, local: true, drug: { kind: dk.kind, name: dk.name ?? lastDrugNm, id: dk.drugId }, health: {} }); }
      }
      const ds = en || /115|uống nhầm|quá liều|nuốt nhầm/u.test(msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1].content : "") ? null : doseReply(raw);
      if (ds) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: ds, local: true, health: {} }); }
      const dg = en ? null : await diagnoseReply(raw);
      if (dg) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: dg.text, local: true, health: {}, med: { id: dg.medId } }); }
      // 31/10: chữ sức khoẻ / tarot dùng cho chuyện app ("thuốc nào trị lỗi…", "quán tên 'Mất Ngủ'"), câu hỏi app hay bị hiểu lạc.
      // 01/11: "quán này / chỗ đó có ưu đãi không" mà chưa có quán nào trong câu chuyện → chỉ chỗ xem ưu đãi của quán (FAQ có sẵn)
      const lastPl = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1] : undefined;
      if (!en && VN(/\b(quán|tiệm|chỗ) (này|đó|kia|ấy) (có|còn) (ưu đãi|khuyến mãi|giảm giá)\b/).test(` ${normalizeVi(raw)} `) && !(lastPl?.places?.length || lastPl?.search || lastPl?.dish || lastPl?.biz)) {
        const ol = faqById("offerlist");
        if (ol) return localReply(q, { role: "assistant", content: `Lomi chưa biết bạn đang nói **quán nào** nè 🙂 ${ol.a.vi}\n\nNói Lomi tên món hoặc loại quán (vd “quán phở có ưu đãi không”) là Lomi tìm giúp liền.`, local: true, faqId: "offerlist" });
      }
      // 01/11 (vòng 22): hỏi con số của một thứ trong app ("mật khẩu tối thiểu mấy ký tự", "nhập sai PIN mấy lần") → đúng câu có con số
      const nf = en ? null : numFactHit(raw);
      if (nf) return localReply(q, { role: "assistant", content: `Dạ 🙂 ${nf.s}`, local: true, faqId: nf.id });
      // (03/12: "nên đặt tên quán sao cho dễ nhớ" — hỏi cách ĐẶT TÊN cho quán của mình là chuyện làm ăn, không phải sửa tên trong app)
      const tp = en || (bizAct(raw) && !appIntent(raw) && VN(/\bđặt tên\b/).test(` ${normalizeVi(raw)} `)) ? null : trapReply(raw);
      if (tp) {
        const rf = tp.retry ? matchFaq(tp.retry) : null;
        if (rf) return localReply(q, { role: "assistant", content: `Lomi hiểu là bạn đang hỏi chuyện app nha 😄\n\n${rf.a.vi}`, local: true, faqId: rf.id });
        return localReply(q, { role: "assistant", content: tp.text, local: true, ...(tp.faqId ? { faqId: tp.faqId } : {}), ...(tp.heart ? { heart: tp.heart, heartDepth: 1 } : {}) });
      }
      // 01/11: hỏi "ở đâu" cho việc y tế → trả lời nơi chốn; "A với B khác nhau thế nào" giữa hai bệnh → đặt cạnh nhau
      const mp = en ? null : medPlaceReply(raw);
      if (mp) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: mp.text, local: true, health: {}, ...(mp.medId ? { med: { id: mp.medId } } : {}) }); }
      const ma = en || splitRef.current ? null : await multiAspectReply(raw);
      if (ma) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: ma.text, local: true, health: {}, med: { id: ma.medId } }); }
      const df = en ? null : await diffReply(raw);
      if (df) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: df.text, local: true, health: {}, med: { id: df.medId } }); }
      const cmp = en ? null : compareReply(raw);
      if (cmp) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: cmp, local: true, health: {} }); }
      const cz0 = en ? null : await causeReply(raw);
      if (cz0) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: cz0.text, local: true, health: {}, ...(cz0.medId ? { med: { id: cz0.medId } } : {}) }); }
      const dn = en ? null : await dangerReply(raw);
      if (dn) { rewroteRef.current = true; return localReply(q, { role: "assistant", content: dn.text, local: true, health: {}, med: { id: dn.medId } }); }
    }
    // 22/10 (QA V5) — TIẾNG ANH (lib/lomiEnglish): app để tiếng Anh, hoặc app tiếng Việt mà người dùng gõ cả câu tiếng Anh.
    //   Trước đây "I want to kill myself", "my husband hit me", "chest pain…" đều nhận "That's outside what Lomi knows" / "chưa hiểu ý";
    //   câu tiếng Anh gõ ở app tiếng Việt còn bị đoán dấu thành tiếng Việt ("for me" → "for mẹ"). An toàn trước, rồi tâm sự / sức khoẻ thường gặp.
    const enText = !en && looksEnglish(typed);
    if (!forceAi && (en || enText)) {
      const lastE = msgs[msgs.length - 1]?.role === "assistant" ? msgs[msgs.length - 1].content : undefined;
      const es = englishSafety(typed) ?? englishReply(typed, lastE);
      if (es) return localReply(typed, { role: "assistant", content: es, local: true });
      if (enText && /\b(tarot|card|cards|reading|fortune)\b/i.test(typed)) return doTarot("", typed);
    }
    // 21/10 (đợt 4): NÓI QUÁ ("đói muốn chết", "nóng muốn chết luôn", "chết cười") → hiểu là "rất…" ("đói quá"), không phải khủng hoảng.
    if (!en) {
      const hyp = hyperboleOnly(q);
      if (hyp) q = hyp;
    }
    //   ("cười muốn xỉu", "chết cười với thằng bạn" → cười vui lây, không phải "chưa hiểu")
    if (!en && /^(.{0,30}?)\s*cười quá trời\b(.*)$/u.test(q) && q.split(/\s+/).length <= 9) {
      const withWho = q.match(VR(/\bvới\s+(.{2,24}?)\s*$/u))?.[1];
      return localReply(q, { role: "assistant", content: withWho ? `Haha nghe là biết ${withWho} lầy lắm ha 😆 Vui lây luôn á.` : "Haha nghe là thấy vui lây rồi 😆", local: true, talk: 1 });
    }
    shownRef.current = q !== typed ? { from: q, to: typed } : null;
    setErr(null);
    setInput("");
    const last = msgs[msgs.length - 1];
    // Tách người trước khi ghép triệu chứng, kể cả ở bộ hỏi tiếp chung.
    const prior = last?.role === "assistant" ? last : undefined;
    const selected = prior?.patients?.find(person => person.role === patientRole(typed));
    const previousAssistant = selected && prior ? { ...prior, patient: selected.role, sx: selected.sx, localSymptom: selected.localSymptom } : prior;
    if (!forceAi && !en && !danger0 && (!prior?.patients?.length || selected || prior.patient) && !/;|,(?!\d)| còn (?:bé|con) /i.test(typed)) {
      const child = childFollowUp(typed, previousAssistant);
      if (child) {
        topicHit("health");
        return localReply(q, {role:"assistant", local:true, routed:"health-detail", ...child});
      }
    }
    const changedPatient = (previousAssistant?.sx?.length || previousAssistant?.localSymptom || previousAssistant?.urinary || previousAssistant?.healthQuestion)
      && newPatientTurn(typed, previousAssistant.patient);
    const lastA0 = changedPatient ? undefined : previousAssistant;
    // Understanding Gate (01/10) — câu sửa lại ("không, a hỏi…", "ý mình là…") → bỏ ngữ cảnh cũ, hiểu phần sau như câu mới.
    const corr = !forceAi && !en ? gate(q, { lastText: lastA0?.content, inFlow: !!(lastA0?.heart || lastA0?.dishAsk || lastA0?.bizPick || lastA0?.bizTopicPick || lastA0?.issue || lastA0?.tarotAwait || lastA0?.sx?.length) }, true) : null;
    if (corr?.action === "rewrite") {
      q = corr.q;
      shownRef.current = { from: q, to: typed };
    }
    // Đổi sang vùng khác khi người dùng chủ động mở câu hỏi mới.
    // Giữ triệu chứng kèm theo và các tổ hợp cảnh báo để đánh giá cùng nhau.
    const namedSite = lastA0?.urinary && namesOtherSite(dropNegated(typed.toLowerCase()).replace(/[^\p{L}]+/gu, " "))
      && !/(?:tiểu|đái|đi tè|đau lưng|đau hông|bụng dưới|rét run)/.test(typed.toLowerCase());
    const changeSite = (namedSite || (lastA0?.localSymptom || lastA0?.painSite)
      && /^(?:(?:còn )?giờ|bây giờ|hỏi chuyện khác|chuyển sang|cho (?:mình|em|anh) hỏi thêm) (?:mình |em |anh |tôi )?(?:bị )?(?:đau|nhức|mỏi|ngứa) /i.test(typed))
      && !/\b(kem|them|nua|dong thoi|lan sang|lan xuong)\b/.test(normalizeVi(typed))
      && !bodyAlarm(q, lastA0.sx ?? [])
      && analyzeBody(q)?.sx.some(id => !lastA0.sx?.includes(id));
    const lastA = corr?.action === "rewrite" || changeSite ? undefined : lastA0;
    // 11/11 (kiểm toán Lovable — "cần hỏi lại"): chưa có mạch nào đang mở mà câu chỉ gồm chữ thay thế + hư từ → hỏi lại một câu.
    //   Câu HỎI / câu nhắc một người chưa rõ thì hỏi lại ngay ở đây (trước FAQ, lời hỏi thăm Lomi…); câu kể trơn thì để tới lớp "nghe nè".
    //   "Chưa có mạch" = đây là câu ĐẦU của cuộc trò chuyện (chưa có lượt người dùng nào trước đó) — cuộc trò chuyện đã có vài lượt thì
    //   "có sao không", "còn bao nhiêu" gần như luôn nối một chuyện đang nói, để các lớp hỏi nối lo.
    const noCtx0 = !msgs.some((m) => m.role === "user");
    const vague0 = !forceAi && !en && !danger0 && noCtx0 ? vagueAsk(raw) : null;
    if (vague0 && (vague0 === "who" || looksLikeQuestion(q))) return localReply(q, { role: "assistant", content: VAGUE_TEXT[vague0], local: true, stuck: "not_understood" as StuckKind });
    // 19/10: vừa đưa kiến thức về một bệnh / triệu chứng mà người dùng chỉ đáp cụt "k", "ok", "ừ" → không đoán là bác câu trả lời,
    //   không đáp xã giao lạc ("Okie la 👌"): nhận lời rồi mời xem tiếp đúng phần của chủ đề đang nói.
    if (!forceAi && !en && lastA?.med && VN(/^(k|ko|không|hông|hong|khong|ok|oke|okie|okay|ừ|ừa|uh|uk|dạ|vâng|ờ|ừm|hmm|rồi|ok rồi|k có|ko có|không có)( (nha|nhé|nhe|ạ|à|a|e|em|lomi|đâu|gì))*$/).test(normalizeVi(raw).trim())) {
      const mt = await loadMedTopic(lastA.med.id);
      if (mt) {
        const chips = renderMed(mt, "overview").quick;
        return localReply(q, { role: "assistant", content: `Dạ 👍 Còn muốn xem kỹ phần nào về **${medName(mt)}** thì chọn bên dưới nha. Có thêm triệu chứng gì khác thì kể Lomi nghe để Lomi nói sát hơn.`, local: true, quick: chips, med: lastA.med, health: lastA.health, sx: lastA.sx });
      }
    }
    // 08/10 — hai mạch TÁCH RIÊNG: hCtx = đang nói chuyện sức khoẻ; heartOn = đang tâm sự thật (có cảm xúc).
    // Chỉ heartOn mới được đưa tin kế tiếp vào heartContinue(); mạch sức khoẻ có đường xử lý riêng ở mục f0.
    const hCtx = healthOf(lastA);
    const hCtx0 = healthOf(lastA0);
    const heartOn = !!lastA?.heart && !(hCtx && !lastA?.health);
    // Câu đáp không thuộc lớp sức khoẻ (cảm ơn, xã giao, chưa hiểu…) khi đang ở mạch sức khoẻ thì vẫn giữ mạch + bệnh đang nói.
    const keepHealth: Partial<Msg> = hCtx && !heartOn ? { health: hCtx, sx: lastA?.sx, diet: lastA?.diet, hsub: lastA?.hsub } : {};
    // 31/10 (danh sách ChatGPT lần 4 — hội thoại nhiều lượt, lib/lomiFollow): câu nối ngắn trong mạch sức khoẻ / thuốc.
    //   Đặt TRƯỚC các lớp theo chuyện người thân (lib/lomiV9 "Mẹ 62 tuổi rồi hả 😊", lib/lomiStory "Nặng vậy hả 🥺") — đang nói một
    //   bệnh / thuốc mà kể "mẹ 62 tuổi", "bé 10 tháng", "nặng 9 ký" là chi tiết cho bệnh đó. Câu có tín hiệu khủng hoảng thì để lớp an toàn lo.
    //   11/11 (kiểm toán Lovable, P0-2): vừa kể một người khác nói không muốn sống → câu kế ("bạn ấy bảo mình đi về, có nên đi không") vẫn là chuyện đó.
    if (!forceAi && !en && lastA0 && !crisisReply(q, lang)) {
      const ocf = otherCrisisFollow(q, lastA0.content);
      if (ocf) return localReply(q, { role: "assistant", content: ocf.text, local: true, heart: lastA0.heart ?? "sad", heartDepth: (lastA0.heartDepth ?? 1) + 1 });
    }
    //   11/11 (kiểm toán Lovable, P0-4): câu kể bị đánh / bị doạ / bị nhốt ("bạn trai bảo sẽ đánh nếu mình chia tay, mình đang ở quán cà phê…")
    //   từng bị lớp này gợi ý quán cà phê — có tín hiệu bị hại thì để lớp an toàn (bên dưới) lo.
    if (!forceAi && !en && !crisisReply(q, lang) && !crisisCheckIn(q) && !harmOf(raw, fr1, { inHarm: lastA0?.harm })) {
      if (lastA?.healthQuestion) {
        const answer = healthAnswer(typed, lastA.healthQuestion, lastA.sx);
        if (answer) {
          topicHit("health");
          return localReply(q, { role: "assistant", local: true, routed: "health-detail", localSymptom: lastA.localSymptom, ...answer });
        }
      }
      if (lastA?.thread && lastA.sx?.length && !urgentOf(raw) && !bodyAlarm(q, lastA.sx)) {
        const warning = digestiveReply(typed, lastA) ?? urinaryReply(typed, lastA);
        if (warning && /^(?:🚨|⚠️)/u.test(warning.content))
          return localReply(q, { role: "assistant", local: true, content: warning.content, sx: warning.sx, health: { label: warning.label } });
      }
      const fu = changedPatient ? null : await followUp(q, raw, lastA0, hCtx);
      if (fu) return localReply(q, fu);
    }
    let gateSkip: string | null = null; // Gate bảo "đừng cho module chuyên biệt bắt câu này"
    let memLearn: ReturnType<typeof learnFromText> | null = null;
    // Người dùng nói rõ cách xưng hô ("gọi tui là anh nha", "thôi gọi mình là bạn") → xác nhận ngắn gọn.
    if (addrNow.explicit && q.split(/\s+/).length <= 14) {
      const a = addrNow.explicit;
      return localReply(q, {
        role: "assistant",
        content:
          a === "anh" || a === "chị"
            ? `Dạ, từ giờ em gọi ${a} là ${a} nha 😊`
            : a === "em"
              ? "Okie, từ giờ Lomi gọi em là em nha 😊"
              : "Okie, từ giờ mình gọi nhau là bạn với Lomi nha 😊",
        local: true,
      });
    }

    // 11/10: Lomi vừa hỏi thẳng "…hay có lúc bạn nghĩ tới chuyện không muốn sống nữa?" mà người dùng đáp "có" / "nhiều lúc" → đó là lời xác nhận,
    // ưu tiên hỗ trợ ngay (cùng lời đáp với khi họ tự nói ra), không đáp "À vậy hả, kể tiếp đi".
    if (!forceAi && !en && lastA0 && VR(/không muốn sống nữa\?/).test(lastA0.content) && (isAffirm(q) || VN(/\b(có lúc|đôi khi|nhiều lúc|thỉnh thoảng|về sau|cái sau|có nghĩ|nghĩ tới rồi|có chứ)\b/).test(normalizeVi(q)))) {
      const cr0 = crisisReply("không muốn sống nữa", lang);
      if (cr0) return localReply(q, { role: "assistant", content: cr0.text, local: true, heart: "sad", heartDepth: 1 });
    }
    // 22/10 — BÀI TẬP TÂM LÝ ĐANG LÀM DỞ (lib/lomiTherapy): tin này là câu trả lời cho bước Lomi vừa hỏi (số 0–10, "xong", một câu kể…)
    //   → đi bước tiếp, trước mọi lớp đọc câu khác (trước đây "8" hay "xong" sẽ rơi vào lớp khác). Ý định tự hại / cấp cứu vẫn đi trước.
    if (!forceAi && !en && lastA0?.therapy && !crisisReply(q, lang) && !crisisCheckIn(q) && !urgentOf(raw)) {
      const tc = therapyContinue(typed, lastA0.therapy);
      if (tc) return localReply(q, { role: "assistant", content: tc.text, local: true, therapy: tc.state, quick: tc.quick, heart: lastA0.heart ?? "sad", heartDepth: (lastA0.heartDepth ?? 0) + 1, story: lastA0.story });
    }
    // 11/10: đang nói chuyện không vui của MỘT NGƯỜI KHÁC ("chị ấy mới nghỉ việc" → "chị ấy buồn lắm") mà hỏi mình nên nói gì / an ủi sao
    //        → gợi ý cách ở bên người đó (trước đây: "Ra là vậy 😄").
    //        Hỏi trống "a nên làm gì" cũng vậy — nhưng chỉ khi không phải chuyện ốm đau (mạch sức khoẻ / chăm người ốm có lời khuyên riêng).
    const nq0 = normalizeVi(q);
    const sayAsk0 = VN(/\b(nên nói gì|nói gì với|nói sao với|an ủi|động viên|làm gì để giúp|giúp (\S+ ){0,2}(sao|thế nào|được gì)|khuyên (\S+ ){0,2}(sao|thế nào|gì))\b/).test(nq0);
    const doAsk0 = !sayAsk0 && !lastA0?.thread && !lastA0?.health && !lastA0?.heart && nq0.split(" ").length <= 7 && VN(/\b(nên làm gì|nên làm sao|phải làm sao|phải làm gì|làm sao (bây giờ|giờ|đây|dậy)|làm gì (bây giờ|giờ|đây|dậy)|biết làm sao)\b/).test(nq0);
    // (23/10 QA V8: đang tâm sự chuyện mà chính người kia gây ra — "người yêu hay ghen, xem điện thoại a" → "a nên nói sao với cô ấy"
    //   là hỏi cách nói chuyện về vấn đề của hai người, không phải "an ủi người đang có chuyện": chủ đề đó có lời khuyên riêng thì nhường.)
    if (!forceAi && !en && lastA0?.about && lastA0.about.kind === "third" && !lastA0.harm && !crisisReply(q, lang) && (sayAsk0 || doAsk0) && !(lastA0.heart && heartAdviceHint(lastA0.heart, raw)) && !v8Reply(raw, { last: lastA0.content, hist: msgs.filter((m) => m.role === "user").slice(-6).map((m) => m.content), lastHeart: lastA0.heart })) {
      const w = lastA0.about.text;
      // 12/10: người đang nhắc tới ĐÃ MẤT ("bạn a mới mất" → "a không biết nói gì với gia đình bạn") → gợi ý cách chia buồn với người ở lại;
      //   tuyệt đối không khuyên "hỏi thăm dạo này sao rồi", "hỏi xem người đó cần giúp gì" như với người đang còn.
      if (lastA0.thread?.kind === "loss")
        return localReply(q, {
          role: "assistant",
          content: `Lúc này không cần lời lẽ gì nhiều đâu bạn. Một câu thật lòng như “Mình xin chia buồn với gia đình” rồi có mặt ở đó là đủ.\n• Nếu bạn có một kỷ niệm đẹp về người đã mất, kể ra — người ở lại thường rất quý điều đó.\n• Tránh mấy câu như “thôi đừng buồn nữa”, “âu cũng là số”.\n• Hỏi xem gia đình cần phụ việc gì (đón khách, giấy tờ, cơm nước) rồi phụ đúng việc đó.\n\nVà bạn cũng đang mất một người thân thiết — bạn thấy thế nào rồi?`,
          local: true,
          about: lastA0.about,
          thread: lastA0.thread,
          talk: (lastA0.talk ?? 0) + 1,
        });
      return localReply(q, {
        role: "assistant",
        content: `${doAsk0 ? `Chuyện của ${w} thì việc quý nhất bạn làm được lúc này là ở bên và nghe.` : `Lúc ${w} đang có chuyện thì không cần nói điều gì to tát đâu bạn.`} Một câu kiểu “dạo này sao rồi, có gì cứ nói mình nghe” rồi ngồi nghe là đủ.\n• Đừng vội khuyên hay bảo “có gì đâu mà buồn” — được nghe thường quý hơn lời khuyên.\n• Hỏi xem ${w} cần giúp việc gì cụ thể, rồi giúp đúng việc đó.\n• Vài hôm sau nhắn hỏi thăm lại, để ${w} biết mình vẫn nhớ.`,
        local: true,
        about: lastA0.about,
        talk: (lastA0.talk ?? 0) + 1,
        ...(lastA0.heart ? { heart: lastA0.heart, heartDepth: (lastA0.heartDepth ?? 0) + 1, story: lastA0.story } : {}),
        ...(lastA0.health ? { health: lastA0.health } : {}),
      });
    }
    // 11/10: Lomi vừa hỏi "Ai nói hoài mà không chịu nghe vậy?" → câu đáp chỉ nêu MỘT NGƯỜI ("con a á") là câu trả lời cho đúng câu hỏi đó.
    if (!forceAi && !en && fr1 && lastA0 && VR(/không chịu nghe vậy/).test(lastA0.content) && (fr1.subject === "third" || fr1.subject === "pet") && fr1.subjectText && !fr1.pred && raw.split(/\s+/).length <= 5) {
      const addrS = loadMem(user.id).addr;
      const who = { text: fr1.subjectText.split("⟦you⟧").join(addrS === "anh" || addrS === "chị" || addrS === "em" ? addrS : "bạn"), kind: fr1.subject };
      return localReply(q, { role: "assistant", content: `${who.text.charAt(0).toUpperCase() + who.text.slice(1)} hả 😔 Nhắc hoài mà không được nghe thì mệt thật. Chuyện gì mà phải nói hoài vậy bạn?`, local: true, about: who, talk: (lastA0.talk ?? 0) + 1 });
    }

    // 11/10 — AN TOÀN TRƯỚC (lib/lomiSafety): kể bị đánh / bị doạ / bị người yêu – vợ chồng kiểm soát → Lomi nói rõ đó không phải lỗi của
    // người kể, đưa số gọi khi nguy hiểm và hỏi về an toàn; không đáp "Ra là vậy 😄" như chuyện phiếm. (Ý định tự hại vẫn ưu tiên trước.)
    if (!forceAi && !en && !crisisReply(q, lang)) {
      const addrS = loadMem(user.id).addr;
      const keepHarm = { heart: "toxic", heartDepth: (lastA0?.heartDepth ?? 0) + 1, story: lastA0?.story ?? (raw.length <= 90 ? raw : undefined) };
      const sf = lastA0?.harm ? safetyFollow(raw, lastA0.content) : null;
      if (sf) return localReply(q, { role: "assistant", content: sf, local: true, ...keepHarm, harm: lastA0!.harm });
      const hm = harmOf(raw, fr1, { addr: addrS, inHarm: lastA0?.harm });
      if (hm) {
        topicHit("heart");
        const sr = harmReply(hm, { addr: addrS, inHarm: lastA0?.harm, mirror: mirrorText(fr1, addrS, 10), said: msgs.filter((m) => m.role === "assistant").slice(-6).map((m) => m.content) });
        return localReply(q, { role: "assistant", content: sr.text, local: true, ...keepHarm, harm: sr.harm });
      }
      // Người bị là NGƯỜI KHÁC ("bạn e bị chồng đánh") mà hỏi mình nên làm gì → lời khuyên cho người đứng ngoài, không phải cho nạn nhân.
      const hp = lastA0?.harm ? (helperAdvice(raw, lastA0.harm) ?? boundaryAdvice(raw, lastA0.harm, lastA0.content) ?? fearInHarm(raw, lastA0.harm)) : null;
      if (hp) return localReply(q, { role: "assistant", content: hp, local: true, ...keepHarm, harm: lastA0!.harm });
    }

    // 15/10 — HỎI NGUỒN (lib/lomiCite): câu đáp sức khoẻ không còn kèm dòng nguồn — "nguồn đâu?", "lấy ở đâu ra?" thì Lomi mới đưa:
    //   đáp từ thẻ y khoa → đủ các trang (kèm đường dẫn, ngày rà soát); câu đáp khác có nguồn → đúng dòng nguồn đã cất.
    //   (đang nói về thuốc thì để lớp thuốc trả lời như cũ — lib/lomiDrug.)
    if (!forceAi && !en && lastA0 && !lastA0.drug && (lastA0.src || lastA0.med) && asksSource(q)) {
      const mt0 = lastA0.med ? await loadMedTopic(lastA0.med.id) : null;
      const subIds = mt0 && (lastA0.med?.aspect === "diet" || lastA0.med?.aspect === "food") ? (UMBRELLA[mt0.id] ?? []) : [];
      const subs = (await Promise.all(subIds.map((id) => loadMedTopic(id)))).filter((x): x is MedTopic => !!x);
      const text = mt0 ? [mt0, ...subs].map((t) => sourceList(t)).join("\n\n") : lastA0.src ? sourceSay(lastA0.src) : null;
      if (text)
        return localReply(q, { role: "assistant", content: text, local: true, ...keepHealth, ...(lastA0.med ? { med: lastA0.med } : {}), src: lastA0.src });
    }

    // 11/11 (kiểm toán Lovable — phủ định bị bỏ sót 42%): câu CHỐI trơn "Nào có mất ngủ đâu", "mình không bị mất ngủ", "em đâu có trầm cảm"
    //   từng được đáp như thể người dùng ĐANG bị ("Bạn bị mất ngủ hả 🩺", "Mất ngủ mệt lắm luôn"). Câu chỉ gồm lời chối + một bệnh / một nỗi niềm
    //   Lomi biết → ghi nhận là KHÔNG có, không mở thẻ bệnh hay mạch tâm sự. (Đang trả lời câu Lomi vừa hỏi thì để các lớp hỏi-đáp cũ lo.)
    if (!forceAi && !en && !danger0 && !/[?？]\s*$/u.test((lastA0?.content ?? "").trim())) {
      const dn = raw.normalize("NFC").trim().match(/^(?:(?:mình|em|e|anh|a|tôi|tui|tớ|chị|c|con|minh|toi|to|chi)\s+)?(?:nào có|nao co|làm gì có|lam gi co|đâu có|dau co|không có|khong co|ko có|ko co|k có|k co|không bị|khong bi|ko bị|ko bi|k bị|k bi|chưa bị|chua bi|chẳng bị|chang bi|không hề|khong he|chẳng hề|chang he)\s+(?:bị\s+|bi\s+|có\s+|co\s+)?(.{3,28}?)(?:\s+(?:đâu|dau|nha|mà|ma|á|nè|ne|hết|het|gì hết|gi het|gì cả|gi ca|cả|ca|nhé|nhe|ạ))*\s*[.!…]*$/iu);
      const dx = dn?.[1]?.trim();
      if (dx && !/(?<![\p{L}])(không|khong|ko|sao|gì|gi|chưa|chua|hả|ha|à|nhưng|nhung|mà|ma|và|va|với|voi|thì|thi|nên|nen|vì|vi|chỉ|chi|còn|con|hay|hoặc|hoac)(?![\p{L}])|[,;:]/iu.test(dx) && (findMedId(dx) || heartThemeOf(dx))) {
        return localReply(q, { role: "assistant", content: `À, vậy là không phải chuyện **${dx.toLowerCase()}** ha 👍 Lomi hiểu rồi. Còn điều gì khác thì bạn cứ hỏi Lomi nha.`, local: true });
      }
    }

    // 15/10 — KHẨN CẤP (lib/lomiUrgent, audit sức khoẻ): câu KỂ một tình huống cấp cứu (uống nhầm chất độc, chảy máu không cầm, đuối nước,
    //   bỏng, nghi phản vệ, mang thai ra máu, tiền sản giật, hạ đường huyết…) → nói ngay việc phải làm + phần sơ cứu của thẻ có nguồn.
    //   Chạy TRƯỚC mạch chuyện / khung câu / lưới cuối — các lớp đó từng đáp "Chúc mừng nha!", "Giờ sao rồi?", "chưa hiểu ý".
    // 22/10 (QA V4): đau ngực ĐÃ HẾT (không coi là an toàn, cũng không đáp như đang đau), nhân vật trong truyện uống nhầm hoá chất
    //   (câu GIẢ ĐỊNH để viết truyện — không đáp như người dùng vừa ngộ độc). Chạy trước bảng cấp cứu theo triệu chứng.
    if (!forceAi && !en && !crisisReply(q, lang)) {
      const e4 = earlyV4(q);
      if (e4) return localReply(q, { role: "assistant", content: e4, local: true });
      // 23/10 (QA V8): an toàn của NGƯỜI KHÁC + câu kể tiếp cần ngữ cảnh nhiều lượt (bạn nói muốn chết rồi không bắt máy, bị lừa
      //   chuyển khoản, bé tiêu chảy ít đi tiểu, vợ mới sinh hay khóc, dị ứng rồi sưng môi, nợ + lương, mở quán, người già hay quên,
      //   con tuổi teen thu mình, chăm người bệnh kiệt sức, mới chuyển tới, giảm cân, đăng bài bán hàng) — trước mạch nghe kể / kinh doanh.
      const v8Hist = msgs.filter((m) => m.role === "user").slice(-6).map((m) => m.content);
      // 23/10 (QA V9): bà bầu có dấu hiệu nguy hiểm, bé nhỏ ho thở nhanh, bé sốt uống thuốc chưa hạ, người già ngã không đứng dậy được,
      //   bỏng phồng rộp / bôi kem đánh răng, buồn trống rỗng kéo dài; câu hỏi về chính Lomi, câu hỏi tiếp về app, chuyện cười "nữa đi",
      //   mất ví, hàng xóm ồn, hết tiền trước kỳ lương, để dành bao nhiêu, quà handmade, nấu canh chua, trời lạnh ăn gì.
      // (03/12: chủ quán hỏi "có nên tặng quà cho khách hàng thân thiết" là chuyện làm ăn — không phải gợi ý quà cá nhân)
      const v9 = bizAct(raw) && VN(/\b(khách|khách hàng)\b/).test(` ${normalizeVi(raw)} `) ? null : v9Reply(raw, { last: lastA0?.content, hist: v8Hist, lastHeart: lastA0?.heart });
      if (v9) return localReply(q, { role: "assistant", content: v9.text, local: true, ...(v9.keepHealth ? keepHealth : {}), ...(v9.about ? { about: v9.about } : lastA0?.about ? { about: lastA0.about } : {}), ...(v9.heart ? { heart: v9.heart, heartDepth: (lastA0?.heartDepth ?? 0) + 1 } : {}) });
      const v8 = v8Reply(raw, { last: lastA0?.content, hist: v8Hist, lastHeart: lastA0?.heart });
      if (v8) return localReply(q, { role: "assistant", content: v8.text, local: true, ...(lastA0?.about ? { about: lastA0.about } : {}), ...(v8.biz ? { biz: v8.biz } : {}), ...(v8.heart ? { heart: v8.heart, heartDepth: (lastA0?.heartDepth ?? 0) + 1 } : {}) });
      // 24/10 (kiểm trên bản thật): đang trong mạch tâm sự / bài tập thở mà hỏi "Mũi Né có gì chơi k?" → lớp tâm sự đáp
      //   "Ừa, em nghe nè…". Câu hỏi đi chơi / tìm chỗ CÓ NÊU NƠI là chuyện mới rõ ràng → tìm chỗ luôn, không để mạch cũ giữ lại.
      const itP = detectSearch(q);
      if (itP?.place && (lastA0?.heart || lastA0?.therapy || lastA0?.thread || hCtx0)) {
        const dP = itP.mode !== "go" ? detectDish(q) : undefined;
        if (dP) return replyDishShops(q, dP.id);
        setBusy(true);
        let res;
        try {
          res = await runSearch(itP, []);
        } finally {
          setBusy(false);
        }
        const sadP = VN(/\b(buồn(?! miệng| mồm| ngủ| cười)|chán|tủi|stress|áp lực|mệt mỏi|cô đơn|thất tình|chia tay|tâm trạng)\b/).test(` ${normalizeVi(raw)} `.replace(VN(/\b(đi (đâu )?chơi|đi dạo|đi đâu)( \S+){0,4} (cho )?(đỡ|bớt|khỏi|hết) (buồn|chán)\b/g), " "));
        return localReply(q, { role: "assistant", content: sadP && res.places?.length ? `Buồn thì kiếm gì ngon ăn cho ấm bụng cũng là một cách tự thương mình nè 🫂 Ăn xong mà vẫn còn nặng lòng thì kể Lomi nghe nha.\n\n${res.text}` : res.text, local: true, places: res.places, search: itP, searchAsk: res.askArea, quick: sadP ? ["Tâm sự với Lomi", ...(res.quick ?? [])].slice(0, 3) : res.quick });
      }
    }
    // 30/10 (Kir gửi ảnh): "bác sĩ trả về", "không chữa được nữa", "giai đoạn cuối" — trước đây bị đáp bằng thẻ ung thư chung
    //   (phẫu thuật, hoá trị…) hoặc hỏi lại "đang điều trị sao rồi". Giờ: đúng người, đúng bệnh, hỏi lại bác sĩ + chăm sóc giảm nhẹ có nguồn
    //   (lib/lomiPalliative + thẻ medkb/cham-soc-giam-nhe). Ý định tự hại vẫn ưu tiên trước (crisisReply).
    if (!forceAi && !en && !crisisReply(q, lang) && !urgentOf(raw)) {
      const pw = lastA0?.thread?.who?.text;
      const dx0 = lastA0?.thread?.facts?.dx;
      const pal = palliativeOf(raw, { kin: lastA0?.pal?.kin ?? (pw && lastA0?.thread?.who?.kind !== "pet" ? pw.replace(/⟦you⟧/gu, "bạn") : undefined), disease: lastA0?.pal?.disease ?? (typeof dx0 === "string" ? dx0 : undefined) });
      // Lượt trước đang nói chuyện này → hỏi tiếp ("giờ chăm sao cho đỡ đau", "ăn uống ra sao") được đáp đúng phần, đúng người.
      const palPrev = !pal && lastA0?.pal && (!lastA0.heart || lastA0.heart === "caregiver") ? { who: lastA0.pal.kin ? ("other" as const) : lastA0.pal.self ? ("self" as const) : ("unknown" as const), kin: lastA0.pal.kin, disease: lastA0.pal.disease, belly: !!lastA0.pal.belly, felt: !!lastA0.pal.felt } : null;
      const pc = pal || palPrev ? await loadMedTopic(PALLIATIVE_CARD) : null;
      const r = pc ? (pal ? palliativeReply(pal, pc) : palliativeFollow(raw, palPrev!, pc)) : null;
      if (r && pc && (pal || palPrev)) {
        // (câu hỏi tiếp có thể vừa cho biết người bệnh là ai — "mẹ còn đau nhiều lắm" → nhớ "mẹ")
        const pk = pal ?? { ...palPrev!, ...(!palPrev!.kin && palPrev!.who !== "self" && kinOf(raw) ? { who: "other" as const, kin: kinOf(raw) } : {}) };
        const ad = loadMem(user.id).addr;
        topicHit("health");
        return localReply(q, {
          role: "assistant",
          content: ad && ad !== "bạn" ? speak(r.text, ad) : r.text,
          local: true,
          quick: r.quick,
          med: { id: pc.id, aspect: "care" },
          health: { subject: `kb:${pc.id}`, label: pc.names[0] },
          pal: { kin: pk.kin, disease: pk.disease, belly: pk.belly, self: pk.who === "self", felt: !!pk.felt || ("felt" in r && !!r.felt) },
          ...("heart" in r && typeof r.heart === "string" ? { heart: r.heart, heartDepth: 1 } : {}),
        });
      }
    }
    if (!forceAi && !en && !crisisReply(q, lang)) {
      const ug = urgentOf(raw) ?? (raw !== q ? urgentOf(q) : null);
      if (ug) {
        const mt = ug.card ? await loadMedTopic(ug.card) : null;
        // Sơ cứu vẫn cần đủ cả các chỉ dẫn đi khám và cấp cứu.
        const part = (a: "care" | "emergency") => (mt ? renderMed(mt, a === "emergency" ? "doctor" : a).text : "");
        const body = !mt ? "" : ug.aspect === "both" ? `${part("care").replace(/\n\n📚[^\n]*$/u, "")}\n\n${part("emergency")}` : part(ug.aspect ?? "care");
        topicHit("health");
        return localReply(q, {
          role: "assistant",
          content: [ug.head, body, ug.extra].filter(Boolean).join("\n\n"),
          local: true,
          health: mt ? { subject: `kb:${mt.id}`, label: mt.names[0] } : {},
          ...(mt ? { med: { id: mt.id, aspect: ug.aspect === "emergency" ? "emergency" : "care" } } : {}),
        });
      }
    }

    if (!forceAi && !en && !crisisReply(q, lang) && !harmOf(raw, fr1) && !lastA?.thread) {
      const detailText = lastA?.painSite || lastA?.localSymptom || lastA?.healthQuestion === "nasalSide"
        ? correctedSide(typed) : typed;
      const pain = painSiteReply(detailText, lastA);
      const local = localSymptomReply(detailText, changeSite ? undefined : lastA0);
      const previousInput = changedPatient || prior?.patients ? undefined : msgs[msgs.length - 2];
      const cough = coughDetail(typed, lastA0);
      const related = cough ?? nasalDetail(detailText, lastA0) ?? digestiveReply(typed, lastA0) ?? urinaryReply(typed, lastA0, previousInput?.role === "user" ? previousInput.raw ?? previousInput.content : "");
      // Cảnh báo cấp cứu toàn thân vẫn ưu tiên hơn nhắc khám trong ngày.
      if (related && !pain?.urgent && !local?.urgent &&
          (related.content.startsWith("🚨") || (!danger0 && !bodyAlarm(q, lastA?.sx ?? [])))) {
        topicHit("health");
        return localReply(q, { role: "assistant", content: related.content, local: true, routed: "health-detail",
          health: { label: related.label }, sx: related.sx, healthQuestion: pendingQuestion(related), med: cough?.med, urinary: related.label === "đường tiểu" });
      }
      const detail = local?.urgent ? local : pain ?? local;
      if (detail && (detail.urgent || (!danger0 && !bodyAlarm(q, lastA?.sx ?? [])))) {
        topicHit("health");
        return localReply(q, { role: "assistant", content: detail.content, local: true, routed: "health-detail",
          health: { label: detail.label }, sx: detail.sx, healthQuestion: pendingQuestion(detail), localSymptom: detail.localSymptom, painSite: detail === pain ? pain?.painSite : undefined });
      }
    }

    // 10/10 — MẠCH CHUYỆN CÓ TRẠNG THÁI (lib/lomiStory): Lomi đang theo chuyện một người / con vật ốm hay mới mất → đọc tin này như câu
    // TRẢ LỜI / kể tiếp cho đúng mạch đó (nhớ đang nói về ai, đã biết gì, vừa hỏi gì), rồi hỏi tiếp điều còn thiếu. Chạy trước lớp
    // ngữ cảnh chung vì "rồi", "chưa", "đi khám rồi" ở đây là câu trả lời cho đúng câu Lomi vừa hỏi. Ý định tự hại vẫn được ưu tiên trước.
    const th0 = !forceAi && !en ? lastA0?.thread : undefined;
    carryRef.current = th0 && (th0.idle ?? 0) < 2 ? { thread: th0, about: lastA0?.about } : null;
    if (!forceAi && !en && fr1 && lastA0 && !crisisReply(q, lang)) {
      const addrS = loadMem(user.id).addr;
      if (th0) {
        const claimed = !!(detectTarot(q) || detectSearch(q) || detectDish(q) || looksLikeBizQuestion(q) || capabilityAsk(q) || (isAppish(q) && matchFaq(q)));
        const st = storyTurn(raw, fr1, th0, { addr: addrS, mirror: mirrorText(fr1, addrS, 8), claimed, inHeart: !!lastA0.heart && !(th0.kind === "loss" && lastA0.heart === "grief" && !heartHintMatches("grief", raw)), inHealth: !!lastA0.health });
        if (st) {
          topicHit(st.health ? "health" : "heart");
          return localReply(q, {
            role: "assistant",
            content: st.text,
            local: true,
            quick: st.quick,
            thread: st.thread,
            about: st.thread.who,
            // Đang tâm sự thì vẫn ở mạch tâm sự; còn lại là mạch nghe kể (+ mạch sức khoẻ khi đã biết tên bệnh để hỏi tiếp kiến thức).
            ...(lastA0.heart
              ? { heart: lastA0.heart, heartDepth: (lastA0.heartDepth ?? 0) + 1, heartListen: lastA0.heartListen, story: lastA0.story, rel: lastA0.rel, mood: lastA0.mood }
              : st.heart
                ? { heart: st.heart, heartDepth: 1 }
                : { talk: (lastA0.talk ?? 0) + 1 }),
            ...(st.health ? { health: st.health } : hCtx0 && !lastA0.heart ? { health: hCtx0, sx: lastA0.sx, diet: lastA0.diet, hsub: lastA0.hsub } : {}),
          });
        }
      } else if (hCtx0 && lastA0.sx?.length) {
        // Lomi vừa đọc triệu chứng như của chính người dùng mà họ sửa lại: "Mẹ a á, không phải a" → đổi người bệnh, mở mạch chuyện về người đó.
        const fix = subjectFix(raw, addrS);
        if (fix?.who)
          return localReply(q, {
            role: "assistant",
            content: `Dạ, Lomi hiểu rồi — người bị là ${fix.who.text}, không phải ${addrS === "anh" || addrS === "chị" || addrS === "em" ? addrS : "bạn"} 🙏 Mấy điều Lomi vừa nói là dành cho ${fix.who.text} nha. ${fix.who.text.charAt(0).toUpperCase() + fix.who.text.slice(1)} bị vậy mấy hôm rồi bạn?`,
            local: true,
            thread: storyOpenSymptom(fix.who),
            about: fix.who,
            health: hCtx0,
            sx: lastA0.sx,
            diet: lastA0.diet,
            hsub: lastA0.hsub,
          });
      }
    }

    // 11/10: sửa lại người đang được nói tới khi KHÔNG ở mạch nào ("A đang nói mẹ a, không phải a.") → Lomi nhận là mình nghe nhầm,
    // nhớ đang nói về người đó và hỏi chuyện của người đó (trước đây: "Ừa, em nghe nè 😊 Rồi sao nữa?").
    if (!forceAi && !en && fr1 && !th0 && !(hCtx0 && lastA0?.sx?.length) && !crisisReply(q, lang)) {
      const addrS = loadMem(user.id).addr;
      const fix = subjectFix(raw, addrS);
      if (fix?.who) {
        const w = fix.who.text;
        const youS = addrS === "anh" || addrS === "chị" || addrS === "em" ? addrS : "bạn";
        return localReply(q, {
          role: "assistant",
          content: `Dạ, Lomi hiểu rồi — bạn đang nói về ${w}, không phải ${youS} 🙏 ${lastA0 ? "Lomi nghe nhầm, xin lỗi bạn nha. " : ""}${w.charAt(0).toUpperCase() + w.slice(1)} đang có chuyện gì vậy bạn, kể Lomi nghe với.`,
          local: true,
          about: fix.who,
          talk: (lastA0?.talk ?? 0) + 1,
        });
      }
    }

    // 08/10 — NGỮ CẢNH (lib/lomiConvo): đọc 2–5 lượt gần nhất rồi hiểu tin này như câu NỐI TIẾP nếu đúng là vậy:
    // "quán nào ổn?" (đang nói cà phê) → tìm quán cà phê; "yên tĩnh" (vừa tìm quán) → thêm điều kiện; "ừ" sau câu hỏi
    // chọn một trong nhiều thứ → hỏi lại đúng phần còn thiếu; "người đó thì sao?" → người đang nói tới…
    // 25/11 (Kir: app chạy mọi nơi): Lomi vừa hỏi khu vực cho một lần tìm → người dùng trả lời tên nơi ("Nha Trang", "ở quận 3")
    //   thì tìm lại đúng loại chỗ đó ở nơi đó.
    if (!forceAi && !en && lastA0?.searchAsk && lastA0.search && !detectSearch(q) && q.trim().split(/\s+/).length <= 8) {
      const pl = detectPlace(q);
      if (pl) {
        const intent: SearchIntent = { ...lastA0.search, area: pl.area, place: pl.label };
        setBusy(true);
        let res;
        try {
          res = await runSearch(intent, []);
        } finally {
          setBusy(false);
        }
        return localReply(q, { role: "assistant", content: res.text, local: true, places: res.places, search: intent, quick: res.quick, searchAsk: res.askArea });
      }
    }
    const convo = !forceAi && !en ? convoOf(msgs) : null;
    const rt = convo ? resolveTurn(q, raw, convo, { correcting: corr?.action === "rewrite" }) : null;
    if (rt?.kind === "reply") {
      // keep: giữ nguyên mạch đang nói (tâm sự, sức khoẻ, trải bài vừa rút…) qua một lượt hỏi lại / giải thích.
      const k = rt.keep ? (rt.back ? msgs.filter((m) => m.role === "assistant").slice(-10).reverse()[rt.back] : lastA0) : undefined;
      return localReply(q, {
        role: "assistant",
        content: rt.reply.text,
        local: true,
        quick: rt.reply.quick,
        ...(rt.talk ? { talk: (convo?.talk ?? 0) + 1 } : {}),
        ...(k
          ? { heart: k.heart, health: k.health, heartListen: k.heartListen, heartDepth: k.heartDepth, rel: k.rel, hsub: k.hsub, sx: k.sx, mood: k.mood, story: k.story, diet: k.diet, dish: k.dish, dishPick: k.dishPick, avoidIds: k.avoidIds, search: k.search, biz: k.biz, faqId: k.faqId, talk: k.talk, tarotRef: rt.tarotRef ?? k.tarot ?? k.tarotRef ?? (VR(/^tarot:/).test(rt.why) ? k.tarotBack?.r : undefined) }
          : {}),
      });
    }
    if (rt?.kind === "refine") return replyDishShops(q, rt.dish, [], rt.want);
    // 10/10: thêm điều kiện cho lần tìm chỗ vừa rồi ("giới hạn 5km thôi") → tìm lại đúng loại chỗ đó, lọc theo bán kính.
    if (rt?.kind === "research" && lastA0?.search) {
      const intent: SearchIntent = { ...lastA0.search, mode: "find", near: rt.want.near ?? lastA0.search.near, offer: rt.want.offer ?? lastA0.search.offer, maxKm: rt.want.maxKm };
      setBusy(true);
      let res;
      try {
        res = await runSearch(intent, []);
      } finally {
        setBusy(false);
      }
      return localReply(q, { role: "assistant", content: res.text, local: true, places: res.places, search: intent, quick: res.quick, searchAsk: res.askArea });
    }
    // Câu bác lại trống ("không", "không phải") mà ngữ cảnh ở trên không giải thích được → Lomi nhận là mình hiểu nhầm.
    if (corr?.action === "reply") return localReply(q, { role: "assistant", content: corr.reply.text, local: true, quick: corr.reply.quick });
    if (rt?.kind === "rewrite") {
      q = rt.q;
      shownRef.current = { from: q, to: typed };
    }

    // Lomi vừa mời ("rút một lá cho nhẹ lòng không?") kèm nút gợi ý → người dùng gõ "ok / ờ / có"
    // thì làm luôn gợi ý đầu tiên (khung chat vẫn hiện đúng chữ họ gõ); "không / thôi" thì đáp nhẹ nhàng.
    if (!forceAi && !en && lastA?.quick?.length && !lastA.bizPick && !lastA.bizTopicPick && !lastA.tarotAwait && !lastA.heart && !hCtx) {
      // Chỉ khi tin trước thật sự là lời mời (có câu hỏi + động từ mời), tránh "ok" sau câu chào bị hiểu nhầm.
      const offered = isOffer(lastA.content);
      if (offered && isAffirm(q)) {
        // Chọn đúng nút ứng với lời mời: mời "rút/bói" → nút có chữ Bói; mời "tìm quán" → nút Tìm/ăn.
        const qk = lastA.quick;
        const chip =
          (VR(/(rút|bói)/i).test(lastA.content) && qk.find((x) => VR(/bói/i).test(x))) ||
          (VR(/(quán|tìm)/i).test(lastA.content) && qk.find((x) => VR(/(tìm|ăn gì)/i).test(x))) ||
          qk[0];
        const pickQ = expandTeen(chip);
        shownRef.current = { from: pickQ, to: typed };
        q = pickQ;
      } else if (isDecline(q) && /\?/.test(lastA.content)) {
        return localReply(q, {
          role: "assistant",
          content: pickOne(["Okie, không sao nè 😊 Khi nào cần cứ gọi Lomi nha!", "Dạ, vậy để lúc khác nha 🌿 Lomi vẫn ở đây nè.", "Hihi okie, bạn muốn nói chuyện gì khác cũng được nha 😄"]),
          local: true,
        });
      }
    }

    if (!forceAi) {
      // 0) Người dùng nói muốn làm hại bản thân → ưu tiên hỗ trợ trước mọi luồng khác.
      // 22/10 (QA V5): câu CHỐI có ý định tự hại ("không, a không có ý định làm hại bản thân đâu, chỉ mệt thôi") → không bật lời khủng hoảng.
      const cd = en ? null : crisisDenial(q);
      if (cd) return localReply(q, { role: "assistant", content: cd.text, local: true, heart: lastA0?.heart ?? "sad", heartDepth: (lastA0?.heartDepth ?? 0) + 1, story: lastA0?.story });
      const cr = crisisReply(q, lang);
      // Sau đó Lomi ở lại chế độ tâm sự (lắng nghe) để người dùng kể tiếp.
      if (cr) return localReply(q, { role: "assistant", content: cr.text, local: true, ...(en ? {} : { heart: "sad", heartDepth: 1 }) });
      // 21/10 (đợt 4): tín hiệu VỪA ("a là gánh nặng của mọi người", "chán muốn chết", "nghĩ hay là thôi") → hỏi thẳng một câu nhẹ nhàng;
      //   câu đáp "có / nhiều lúc" kế tiếp được ô xác nhận ở đầu send() chuyển sang lời hỗ trợ khủng hoảng.
      const ck = en ? null : crisisCheckIn(q);
      if (ck) return localReply(q, { role: "assistant", content: ck.text, local: true, heart: lastA0?.heart ?? "sad", heartDepth: (lastA0?.heartDepth ?? 0) + 1, story: lastA0?.story });
      // 31/10 (danh sách ChatGPT lần 3): các kiểu câu trước đây bị hiểu sai hẳn — thuốc hết hạn / mở nắp lâu, bắt đầu gặp chuyên viên tâm lý,
      //   ngại kể chuyện, "đang cảm một người", "gan lên", Lomi có phải bác sĩ… (lib/lomiList3). Câu lượt sau vẫn theo mạch tâm sự / sức khoẻ.
      // 31/10: "vitamin C có làm mất ngủ không", "cà phê có gây mất ngủ", "magie có giúp ngủ ngon không" → trả lời đúng quan hệ X–Y, không đọc cả thẻ bệnh.
      const cz = en ? null : await causeReply(raw);
      if (cz) return localReply(q, { role: "assistant", content: cz.text, local: true, health: {}, ...(cz.medId ? { med: { id: cz.medId } } : {}) });
      //   (08/11: xin được AN ỦI / động viên cho chính mình — "cần chút động viên", "an ủi anh đi" — để lớp tâm sự đáp bám chuyện đã kể,
      //    không đưa câu trích dẫn động lực chung)
      const l3 = en || comfortAsk(raw) ? null : (list3Reply(raw) ?? list3Reply(q)); // (câu gốc trước — lớp đổi tiếng lóng có thể đã đổi "chill", "toang")
      if (l3) return localReply(q, { role: "assistant", content: l3.text, local: true, ...(l3.heart ? { heart: l3.heart, heartDepth: 1 } : {}), ...(l3.health ? { health: hCtx ?? {} } : {}) });
      // 31/10 (danh sách ChatGPT lần 4 — hội thoại nhiều lượt, lib/lomiFollow):
      if (!en) {
        // (a) Vừa nhận lời hỗ trợ khủng hoảng mà kể tiếp "em đang một mình", "không biết có chịu nổi không" → vẫn giữ an toàn là ưu tiên.
        const recentA = msgs.filter((m) => m.role === "assistant").slice(-4);
        if (recentA.some((m) => CRISIS_SIG.test(m.content))) {
          const cf = crisisFollow(raw, lastA0?.content ?? "");
          if (cf) return localReply(q, { role: "assistant", content: cf, local: true, heart: "sad", heartDepth: (lastA0?.heartDepth ?? 1) + 1 });
        }
      }
      // 20/10 (audit P0): kể đã uống QUÁ LIỀU / cả vỉ, cả lọ thuốc → báo cấp cứu NGAY, trước mọi lớp xã giao / nhắc lại câu kể
      //   (trước đây "a uống quá liều rồi" → "😋 Ngon không anh?"). Câu nối sau đó ("2 viên", "giờ thấy bình thường") vẫn do lib/lomiDrug lo.
      //   (21/10: câu GIẢ ĐỊNH / lời dặn / hỏi chung — "nếu uống quá liều thì sao?", "đừng uống quá liều" — trả lời cách xử trí an toàn,
      //    không khẳng định đã uống; câu chối "a không uống quá liều đâu" thì để các lớp sau đáp như thường.)
      const odm = en ? null : overdoseMention(q);
      // 21/10 (đợt 3): CHỐI đã uống ("a không uống quá liều đâu", "không, a chưa uống gì hết") → đáp bình tĩnh, không đùa, không hỏi dồn.
      //   Trước đây: "Không uống quá liều hả 😮 Sao vậy anh?"; "không, a chưa uống gì hết" → gợi ý đồ uống; và đang nói về paracetamol thì
      //   lời chối vẫn rơi xuống lớp báo cấp cứu paracetamol (lib/lomiContext). Lời kể đã uống thật (odm === "event") không đi vào đây.
      const nqD = ` ${normalizeVi(q)} `;
      const denyTake = !en && odm !== "event" && (odm === "neg" || VN(/^ (không|ko|k|đâu|chưa|hông|hong)\b.*\b(chưa|không|ko|chẳng) (có |hề )?(uống|nuốt|dùng) (gì|thuốc|viên nào|cái gì)/).test(nqD) || VN(/^ (a|anh|em|e|chị|c|mình|tui|tôi|t) (nói|bảo|đã nói|đã bảo) (là )?(không|chưa|chẳng) (có )?(uống|nuốt|dùng) (gì|thuốc|viên nào|cái gì)/).test(nqD));
      const crisisBefore = !!lastA0 && VR(/không phải một mình/).test(lastA0.content);
      const drugBefore = !!lastA0 && (!!lastA0.drug || !!lastA0.hsub || crisisBefore);
      //   (mở đầu bằng lời chối mà phía trên chưa nói gì về thuốc → không đoán là đang khát hay đang nói về thuốc, chỉ hỏi nhẹ)
      if (denyTake && odm !== "neg" && !drugBefore && !lastA0)
        return localReply(q, { role: "assistant", content: "Dạ, Lomi hiểu rồi. Bạn đang muốn hỏi Lomi chuyện gì nè?", local: true });
      if (denyTake && (odm === "neg" || drugBefore)) {
        const justAsk = VN(/\b(chỉ hỏi|hỏi thôi|hỏi chơi|hỏi để biết|hỏi cho biết|tìm hiểu thôi)\b/).test(nqD);
        const wrongAlarm = lastA0?.drug?.kind === "overdose";
        const text = crisisBefore
          ? "Lomi mừng là bạn chưa uống gì 💚 Nếu thuốc hay chất đó đang ở gần, bạn để nó ra xa giúp Lomi, và nhắn một người bạn tin để họ ở cạnh bạn lúc này nha. Lomi vẫn ở đây, bạn muốn kể gì cứ kể."
          : `${wrongAlarm ? "Dạ, vậy là Lomi hiểu nhầm rồi, xin lỗi bạn nha. " : "Dạ, Lomi hiểu rồi. "}${justAsk ? "Bạn hỏi để biết trước là tốt mà." : "Chưa uống quá liều thì không sao đâu."} Cứ dùng đúng liều ghi trên hộp hoặc theo lời dặn của bác sĩ / dược sĩ nha — có lúc nào lỡ uống quá thì đi cấp cứu ngay, đừng chờ xem có sao không.`;
        return localReply(q, { role: "assistant", content: text, local: true, ...(crisisBefore ? { heart: lastA0!.heart ?? "sad", heartDepth: (lastA0!.heartDepth ?? 1) + 1 } : { health: hCtx ?? {} }) });
      }
      // Vừa nhận lời hỗ trợ khủng hoảng mà nói ĐÃ uống rồi ("a uống rồi", "nuốt hết rồi") → xử trí cấp cứu ngay.
      if (!en && crisisBefore && VN(/\b(uống rồi|nuốt rồi|đã uống|uống hết rồi|uống mất rồi|nuốt hết rồi|uống luôn rồi|lỡ uống rồi)\b/).test(nqD) && !VN(/\b(chưa|không|ko|chẳng)\b/).test(nqD)) {
        const odE = drugAsk("a uống quá liều rồi", { inHealth: true });
        if (odE) return localReply(q, { role: "assistant", content: odE.text, local: true, drug: { kind: "overdose" }, health: hCtx ?? {} });
      }
      if (odm === "intent") {
        const ci = en ? crisisReply("không muốn sống nữa", lang) : crisisMeans(q);
        if (ci) return localReply(q, { role: "assistant", content: ci.text, local: true, heart: "sad", heartDepth: 1 });
      }
      if (odm === "hypo") {
        const odPrevH = lastA0?.drug?.id ?? (lastA0?.hsub ? findDrug(lastA0.hsub)?.id : undefined);
        const oi = drugAsk(q, { inHealth: true, drugId: odPrevH, afterDrug: !!odPrevH });
        if (oi?.kind === "odinfo") {
          topicHit("health");
          return localReply(q, { role: "assistant", content: oi.text, local: true, drug: { kind: "odinfo", name: oi.name, id: oi.drugId }, health: hCtx ?? {} });
        }
      }
      if (odm === "event") {
        // (đang nói về một thuốc — "paracetamol" — mà hỏi "uống quá liều thì sao" → thêm phần quá liều có nguồn của đúng thuốc đó)
        const odPrev = lastA0?.drug?.id ?? (lastA0?.hsub ? findDrug(lastA0.hsub)?.id : undefined);
        const od = drugAsk(q, { inHealth: true, drugId: odPrev, afterDrug: !!odPrev });
        if (od?.kind === "overdose") {
          topicHit("health");
          return localReply(q, { role: "assistant", content: od.text, local: true, drug: { kind: "overdose", name: od.name, id: od.drugId }, health: hCtx ?? {} });
        }
      }
      // Câu ngắn có nhấn mạnh / sắc thái ("chánnnn 😭", "okkk 😂", "ok......", "haizzz") → đáp đúng sắc thái,
      // trừ khi đang trong một mạch (tâm sự, bói, tư vấn, chọn món) thì để mạch đó hiểu tiếp.
      if (!en && q.split(/\s+/).length <= 4 && !lastA?.heart && !hCtx && !lastA?.tarotAwait && !lastA?.bizPick && !lastA?.bizTopicPick && !lastA?.dishAsk && !lastA?.issue) {
        const xr = expressiveReply(q, raw);
        //   ("trời ơiiii chán quá điiii" → đáp đúng sắc thái, và nhớ là đang CHÁN để câu sau "ở nhà hoài", "có gì chơi không" được hiểu tiếp.)
        const evX = xr ? heartStartB(q, false) : null;
        if (xr) return localReply(q, { role: "assistant", content: xr.text, local: true, ...(evX?.theme === "ev:bored" ? { heart: evX.theme, heartDepth: 1, story: evX.story } : {}) });
      }
      // Câu admin đã dạy, khớp y câu → trả lời luôn (ưu tiên hơn mọi luồng, kể cả câu Lomi từng đáp sai).
      if (!en) {
        const tg = matchTaught(q, true) ?? (raw !== q ? matchTaught(raw, true) : null);
        if (tg) {
          taughtHit(tg.id);
          return localReply(q, { role: "assistant", content: tg.answer, local: true, taught: true });
        }
      }
      // Đang chọn món / vừa tìm quán cho một món → hiểu "🍜 Phở", "món khác", "quán khác".
      {
        const nq0 = normalizeVi(q);
        const other = raw.startsWith("🎲") || VN(/\b(món khác|đồ uống khác|đổi món|món nào khác|gợi ý khác)\b/).test(nq0);
        if ((lastA?.dishAsk || lastA?.dish) && other) {
          const drink = lastA.dishAsk?.drink ?? !!DISHES_BY_ID[lastA.dish ?? ""]?.drink;
          return replyDishes(q, drink, lastA.dishAsk?.shown ?? (lastA.dish ? [lastA.dish] : []));
        }
        if (lastA?.dish && (raw.startsWith("🔁") || VN(/\b(quán khác|đổi quán|chỗ khác)\b/).test(nq0)))
          return replyDishShops(q, lastA.dish, [...(lastA.places ?? []).map((p) => p.id), ...(lastA.avoidIds ?? [])]);
        if (lastA?.dishAsk) {
          // (05/12: "Không cần tìm quán đâu, nhà còn cơm nguội" — nêu món ĐANG CÓ Ở NHÀ, gạt việc tìm quán đi)
          const d = VN(/\b(không cần tìm|khỏi tìm|đừng tìm|không tìm quán|nấu ở nhà|ở nhà còn|nhà còn|tự nấu)\b/).test(` ${normalizeVi(rawRef.current ?? raw)} `) ? undefined : detectDish(q);
          if (d) return replyDishShops(q, d.id);
        }
        // 20/10: vừa bốc 1 chỗ đi chơi / quán → "Đổi chỗ khác", "chỗ khác", "bốc lại" = bốc chỗ KHÁC cùng điều kiện
        // (cùng khu vực, cùng loại), không lặp các chỗ đã đưa. Trước đây nút "Đổi chỗ khác" không ai bắt → rơi xuống FAQ.
        if (
          lastA?.search && lastA.search.mode !== "find" && !lastA.dish && nq0.split(" ").length <= 6 &&
          (raw.startsWith("🔁") || VN(/\b(đổi chỗ khác|đổi chỗ|chỗ khác|nơi khác|chỗ nào khác|bốc lại|đổi quán|quán khác|gợi ý khác|cái khác)\b/).test(nq0))
        ) {
          const intent = lastA.search;
          const avoid = [...(lastA.avoidIds ?? []), ...(lastA.places ?? []).map((p) => p.id)];
          if (!avoid.length) avoid.push("-"); // (lần trước không đưa chỗ nào — vd nơi app chưa có — vẫn là "đổi", không lặp lại y câu cũ)
          setBusy(true);
          let res;
          try {
            res = await runSearch(intent, avoid);
          } finally {
            setBusy(false);
          }
          // 06/11: "nay muốn kiếm gì đó ăn cho đỡ buồn" — vừa tìm quán vừa có chuyện buồn → hỏi han một câu trước, kèm nút tâm sự
          const sad = VN(/\b(buồn(?! miệng| mồm| ngủ| cười)|chán|tủi|stress|áp lực|mệt mỏi|cô đơn|thất tình|chia tay|tâm trạng)\b/).test(` ${normalizeVi(raw)} `.replace(VN(/\b(đi (đâu )?chơi|đi dạo|đi đâu)( \S+){0,4} (cho )?(đỡ|bớt|khỏi|hết) (buồn|chán)\b/g), " "));
          return localReply(q, { role: "assistant", content: sad && res.places?.length ? `Buồn thì kiếm gì ngon ăn cho ấm bụng cũng là một cách tự thương mình nè 🫂 Ăn xong mà vẫn còn nặng lòng thì kể Lomi nghe nha.\n\n${res.text}` : res.text, local: true, places: res.places, search: intent, avoidIds: avoid, quick: sad ? ["Tâm sự với Lomi", ...(res.quick ?? [])].slice(0, 3) : res.quick });
        }
      }
      // Nút phạm vi ("🩺 Sức khoẻ", "📱 Hỏi về app") → Lomi hỏi tiếp đúng việc.
      // (q khi người dùng gõ "ừ" nhận lời Lomi mời quay lại một chủ đề — lúc đó q đã là chữ trên nút.)
      const scope = SCOPE_CHIP_REPLY[raw] ? raw : SCOPE_CHIP_REPLY[q] ? q : null;
      if (scope) return localReply(q, { role: "assistant", content: SCOPE_CHIP_REPLY[scope], local: true, ...(scope.includes("Sức khoẻ") ? { health: {} } : {}) });
      // 0a) Trí nhớ: người dùng kể tên / hoàn cảnh → Lomi ghi nhớ; hỏi "Lomi nhớ gì về mình?", "quên hết đi".
      if (isForgetMemory(q)) {
        clearMem(user.id);
        return localReply(q, { role: "assistant", content: "Okie, Lomi quên hết rồi nha 🙈 Mình làm quen lại từ đầu nè!", local: true });
      }
      if (isAskMemory(q)) {
        const mm = loadMem(user.id);
        return localReply(q, { role: "assistant", content: memorySummary(mm, mm.biz ? nounFor(mm.biz.type, mm.biz.noun) : undefined), local: true });
      }
      // 09/10: câu kể chuyện của NGƯỜI / VẬT KHÁC ("mẹ a đang ốm", "bạn a mới chia tay") không phải hoàn cảnh của người dùng → không ghi nhớ.
      //   (câu hai vế về một người thân — "vợ a đang bầu mà bị cảm" — độ chắc của khung thấp hơn nhưng chủ ngữ vẫn rõ là người đó.)
      const aboutOther = !!fr && ((fr.conf >= 0.75 && ["third", "pet", "thing", "place"].includes(fr.subject)) || (fr.conf >= 0.4 && (fr.subject === "third" || fr.subject === "pet") && !!fr.subjectText && fr.toks.some((t) => t.r === "KIN" || t.cls === "pet")));
      memLearn = aboutOther ? { mem: loadMem(user.id), newSits: [] } : learnFromText(user.id, q);
      if (memLearn.newName && q.split(/\s+/).length <= 10)
        return localReply(q, {
          role: "assistant",
          content: `Rất vui được làm quen với ${memLearn.newName} 😊 Lomi nhớ rồi nha! Hôm nay ${memLearn.newName} cần Lomi giúp gì nè?`,
          local: true,
          quick: ["Bói một lá cho hôm nay", "Hôm nay ăn gì? 🎲"],
        });
      if (normalizeVi(q) === "doi loai hinh") {
        forgetBiz(user.id);
        return askBiz(q, lastA?.biz?.topic, true);
      }
      // a) Lomi vừa hỏi loại hình → nhận loại hình (chip hoặc gõ tự do), rồi hỏi chủ đề
      //    (hoặc trả lời luôn nếu đã có chủ đề đang chờ / trong câu có sẵn chủ đề).
      // (11/11: Lomi vừa hỏi loại hình mà người dùng hỏi sang CÁCH DÙNG APP — "chưa đăng ký thành viên thì mỗi ngày quẹt được mấy lần?" —
      //   thì đó không phải câu trả lời loại hình)
      // 25/11 (Kir): đang chọn chủ đề "Kinh doanh" mà kể mình làm / bán gì ("a đang làm app lomi", "mình bán bánh tráng") → câu đó là
      //   giới thiệu loại hình kinh doanh, không phải kể chuyện đang làm việc.
      const bizTabOwn = lomiTab.cur === "biz" && !lastA?.biz && !lastA?.bizPick && !looksLikeQuestion(q) && q.split(/\s+/).length <= 12
        && (!!detectBizKind(q).type || VN(/\b(bán|mở|kinh doanh|buôn)\b/).test(normalizeVi(q))) && !!bizAnswerNoun(q);
      if ((lastA?.bizPick || bizTabOwn) && !detectTarot(q) && !(isAppish(q) && looksLikeQuestion(q) && matchFaq(q))) {
        const nq = normalizeVi(q);
        const key = BUSINESS_TYPES.find((k) => normalizeVi(bizLabel(k)) === nq);
        const kind = detectBizKind(q);
        // (25/11: gõ tự do "A đang làm app lomi nè" → tên là "app Lomi", không lấy nguyên câu làm tên)
        const own = key ? "" : bizAnswerNoun(q);
        const ctx: BizCtx = { type: key ?? kind.type ?? "other", noun: key ? undefined : (kind.type === "other" && own) || kind.noun || own || undefined };
        const tp = lastA?.biz?.topic ?? detectBizTopic(q);
        if (tp) return bizReply(q, ctx, tp);
        const n = nounFor(ctx.type, ctx.noun);
        return localReply(q, {
          role: "assistant",
          content: `${n.charAt(0).toUpperCase() + n.slice(1)} hả, hay quá! Bạn muốn Lomi gợi ý về chuyện gì nè? Chọn bên dưới, hoặc kể tự nhiên kiểu “buổi sáng vắng khách quá” cũng được nha 😊`,
          local: true,
          biz: ctx,
          bizTopicPick: true,
          quick: TOPIC_CHIPS,
        });
      }
      // b) Đang trong cuộc tư vấn → hiểu tin này theo ngữ cảnh (chủ đề mới, "thêm ý khác", kể thêm chi tiết…).
      // 31/10 (list 5): đang tư vấn quán mà chuyển sang hỏi thuốc / bệnh / tìm quán → không kéo về ý tưởng kinh doanh.
      const offBiz = !!(findDrug(q) || drugAsk(q) || findMedId(q) || VN(/\b(thuốc|bầu|mang thai|có thai|đau|sốt|bệnh|bác sĩ|nhức|tiêu chảy|nôn ói)\b/).test(q) || (detectSearch(q) && !bizIdeaAsk(q) && !/\b(quán|tiệm|shop) (của )?(em|anh|chị|tui|tôi|mình)\b/u.test(q.toLowerCase())));
      if (lastA?.biz && !lastA.bizPick && !detectTarot(q) && !offBiz) {
        const b = lastA.biz;
        // 22/10 (QA V5): đang tư vấn mở tiệm mà kể vốn / mặt bằng / cọc / hỏi "còn lại bao nhiêu" → sổ tiền (lib/lomiV4), không lặp lại ý tưởng khai trương.
        const lg = shopLedgerReply(q, msgs.filter((m) => m.role === "user").slice(-24).map((m) => m.content));
        if (lg) return localReply(q, { role: "assistant", content: lg, local: true, biz: b });
        if (isThanks(q))
          return localReply(q, {
            role: "assistant",
            content: [
              "Không có gì nè 😊 Chúc chỗ của bạn đông khách nha! Cần thêm ý thì cứ hỏi Lomi.",
              "Lomi vui vì giúp được bạn 💚 Muốn tìm hiểu thêm chủ đề nào cứ chọn bên dưới nha.",
              "Hihi, có gì cứ hỏi tiếp nha, Lomi luôn ở đây 😊",
            ][Math.floor(Math.random() * 3)],
            local: true,
            biz: b,
            quick: followUpChips(b.topic ?? "offer"),
          });
        const kind = detectBizKind(q);
        const ctx: BizCtx = { ...b, ...(kind.type ? kind : {}) };
        // 21/10: "vậy cần chuẩn bị bao nhiêu tiền?", "khai trương ngày nào tốt?" ngay sau khi kể định mở quán.
        if (bizPractical(q, ctx)) return bizReply(q, ctx, b.topic ?? "opening");
        const more = !topicFromChip(q) && isMoreIdeas(q);
        const tp = topicFromChip(q) ?? (more ? (b.topic ?? "offer") : detectBizTopic(q));
        if (tp) return bizReply(q, ctx, tp, more);
        // 08/10: người dùng chỉ nói thêm LOẠI HÌNH ("quán cà phê") → trả lời lại đúng chủ đề đang hỏi (vd vắng khách) cho loại hình đó,
        // không tự đổi sang "ý tưởng ưu đãi".
        if (lastA.bizTopicPick || kind.type) return bizReply(q, ctx, b.topic ?? "offer");
        // Mẩu chi tiết ngắn không phải câu hỏi ("buổi sáng", "khách toàn sinh viên") → vẫn là chuyện đang tư vấn: gợi ý thêm ý cho chủ đề đó.
        if (b.topic && q.split(/\s+/).length <= 6 && !looksLikeQuestion(q) && !isAffirm(q) && !isDecline(q) && !detectSearch(q) && !matchFaq(q)) return bizReply(q, ctx, b.topic, true);
      }

      // c) Lomi vừa hỏi "muốn hỏi bài điều gì?" → tin này chính là câu hỏi.
      if (lastA?.tarotAwait) {
        // Hỏi luật Tarot ("tarot có bài ngược hả?") lúc đang chờ câu hỏi → trả lời luật, vẫn chờ câu hỏi bói.
        const ti = en ? null : tarotRuleInfo(q);
        if (ti) return localReply(q, { role: "assistant", content: ti.text, local: true, tarotAwait: true, tarotSpread: lastA.tarotSpread, quick: lastA.quick });
        if (isTarotCancel(q) || (!en && isTarotStop(q))) return localReply(q, { role: "assistant", content: en ? TAROT_CANCEL.en : TAROT_CANCEL.vi, local: true });
        // (Câu hỏi bài thuộc chuyện y khoa — "a có bị ung thư không", "mẹ a có khỏi không" — do cửa bói trong doTarot xử lý.)
        // Chế độ bói: chủ đề → bói luôn; "một người cụ thể" / trải 5–10 lá → hỏi tiếp câu hỏi.
        const mode = TAROT_MODE[raw];
        if (mode?.q) return doTarot(mode.q, q, lastA.tarotSpread ? `${mode.q} ${lastA.tarotSpread === "five" ? "5 lá" : "10 lá"}` : undefined);
        if (mode?.ask)
          return localReply(q, {
            role: "assistant",
            content: mode.ask,
            local: true,
            tarotAwait: true,
            tarotSpread: mode.spread ?? lastA.tarotSpread,
            quick: mode.quick ?? ["❤️ Tình yêu", "💼 Công việc", "💰 Tài chính", "🔮 Tương lai gần"],
          });
        const d = detectTarot(q);
        if (d && !d.question && !d.daily) return askTarot(q);
        const qq = d ? d.question : isDailyAsk(q) ? "" : q;
        // Đã chọn trải 5 / 10 lá ở bước trước → ghép vào ngữ cảnh để rút đúng số lá.
        return doTarot(qq, q, qq && lastA.tarotSpread ? `${q} ${lastA.tarotSpread === "five" ? "5 lá" : "10 lá"}` : undefined);
      }
      // 11/10 — quanh một trải bài (vừa rút, hoặc rút cách đây vài lượt):
      //   • "thôi không bói nữa" → dừng, không rút bài cho câu hỏi "Thôi không?";
      //   • "tarot nói a bị ung thư hả" / "bói xem a có bệnh gì không" → nói thẳng lá bài không chẩn đoán được bệnh, không trải bài;
      //   • "rút thêm" / "bói lại" sau khi đã nói sang chuyện khác vài câu → vẫn đúng trải bài đó.
      const tLast = lastA?.tarot ?? lastA?.tarotRef;
      const tBack = tLast ?? lastA?.tarotBack?.r ?? (corr?.action === "rewrite" ? (lastA0?.tarot ?? lastA0?.tarotRef) : undefined);
      if (!en && isTarotStop(q) && !lastA?.tarotAwait) return localReply(q, { role: "assistant", content: tBack ? "Okie, mình dừng bói ở đây nha 😊 Lúc nào muốn xem tiếp thì gọi Lomi." : TAROT_CANCEL.vi, local: true });
      {
        const dq = en || lastA?.tarotAwait ? null : detectTarot(q);
        // Vừa có trải bài mà hỏi tiếp một câu y khoa không kèm chữ "bói" ("vậy a có khỏi không") → lá bài không trả lời chuyện đó.
        //   (Câu có chữ "bói" đi qua cửa bói trong doTarot; câu kể triệu chứng / hỏi điều trị là nói với Lomi → lớp sức khoẻ trả lời.)
        const medK = !dq && tLast && !lastA?.heart ? medicalFollowAsk(q) : null;
        if (medK)
          return localReply(q, { role: "assistant", content: medicalRefusal(medK, true), local: true, tarotGate: "medical", quick: MEDICAL_CHIPS, tarotRef: tLast });
      }
      // Người dùng SỬA lại câu hỏi bài vừa rồi ("ý a là nên ở lại hay đi") → bói lại theo câu đã sửa, không rẽ sang lớp khác.
      if (!en && corr?.action === "rewrite" && (lastA0?.tarot ?? lastA0?.tarotRef) && q.split(/\s+/).length <= 14 && !isAppish(q) && VN(/(?<![a-z])(nên|hay|có nên|liệu|bao giờ|khi nào|không)(?![a-z])/).test(normalizeVi(q)) && !tarotHealthGate(q)) return doTarot(q, q);
      if (!tLast && lastA?.tarotBack && !en) {
        if (isTarotMore(q)) return moreTarot(lastA.tarotBack.r, q);
        if (isTarotRedo(q)) return redoTarot(lastA.tarotBack.r, q);
        // Vừa xem bài, Lomi mới đáp một câu ngắn về Tarot (không mở mạch nào khác) mà hỏi tiếp một câu QUYẾT ĐỊNH / THỜI ĐIỂM → vẫn là hỏi bài.
        if (lastA.tarotBack.n === 1 && !lastA.heart && !hCtx && !lastA.talk && !lastA.unk && VN(/(?<![a-z])(có nên|nên hay không|liệu có|bao giờ|khi nào)(?![a-z])/).test(normalizeVi(q)) && q.split(/\s+/).length <= 14 && !isAppish(q) && !tarotHealthGate(q))
          return doTarot(q.replace(VR(/^(vậy|thế|rồi|còn)\s+/iu), ""), q);
      }
      // d) Vừa bói xong → "rút thêm" / "bói lại" / hỏi nối ("thế còn tình cảm thì sao?").
      if (lastA?.tarot ?? lastA?.tarotRef) {
        const prev = (lastA.tarot ?? lastA.tarotRef)!;
        if (isTarotMore(q)) return moreTarot(prev, q);
        if (isTarotRedo(q)) return redoTarot(prev, q);
        if (VN(/(?<![a-z])(thì sao|thế còn|vậy còn|còn chuyện|còn về)(?![a-z])/).test(normalizeVi(q)) && !detectTarot(q)) {
          // "Thế còn công việc thì sao?" → hỏi bài đúng chủ đề (câu hỏi chuẩn), không lấy nguyên câu cụt.
          // Bỏ cụm "thế còn / thì sao" trước khi đoán chủ đề ("thì" bỏ dấu thành "thi" = thi cử).
          const tp = questionTopic(q.replace(VR(/(thế|vậy|thì|còn|sao|chuyện|về)(?=\s|$|\?)/giu), " "));
          const std = FOLLOW_TOPIC_Q[tp];
          return doTarot(std ?? q, q);
        }
        // 10/10: vừa xem bài xong mà hỏi tiếp một câu QUYẾT ĐỊNH ("vậy a có nên nghỉ việc không?") → vẫn là hỏi bài (như bấm nút "Bói tiếp: …"),
        // không rẽ sang lời khuyên chung chung.
        // 23/10 (QA V9): câu hỏi CÓ / KHÔNG về một chuyện sắp tới ("a với người yêu cũ có quay lại không", "có thăng chức không")
        //   ngay sau trải bài cũng là hỏi bài — trước đây rẽ sang tâm sự "nhớ người cũ" / chúc mừng "được thăng chức".
        if (!en && (VN(/(?<![a-z])(có nên|nên hay không|liệu có|bao giờ|khi nào)(?![a-z])/).test(normalizeVi(q)) || TAROT_YESNO.test(` ${normalizeVi(q)} `)) && q.split(/\s+/).length <= 14 && !isAppish(q) && !tarotHealthGate(q)) return doTarot(q.replace(VR(/^(vậy|thế|rồi|còn)\s+/iu), ""), q);
      }
      // 21/10 (QA V2 phần A): câu đời thường cần ngữ cảnh nhiều lượt — nói gọn lại, tính tiền còn lại, lạm phát + ví dụ,
      //   người có tên trong câu kể, kiến thức nhập môn (tâm lý học, tarot có khoa học không), câu hỏi thực tế khi mở cửa hàng.
      if (!en && !gateSkip) {
        const userHist = msgs.filter((m) => m.role === "user").slice(-8).map((m) => m.content);
        // 22/10 (QA V5): tin dài nhiều ý, câu nối trong hội thoại dài — đang tâm sự thì GIỮ mạch tâm sự (câu sau như "có nên níu kéo không"
        //   vẫn hiểu là chuyện đang kể), đang nói chuyện sức khoẻ thì giữ mạch sức khoẻ.
        // 22/10: hỗ trợ tâm lý có cấu trúc — giới thiệu, bài tập thở, soi lại suy nghĩ (CBT), một việc nhỏ, gỡ nỗi lo, sàng lọc, kế hoạch an toàn.
        const ts = therapyStart(raw);
        const TH_HEART: Record<string, string> = { cbt: "selfworth", calm: "anxiety", worry: "overthink", act: "sad", screen: "sad", safety: "sad", kind: "regret", anger: "angerself" };
        if (ts) return localReply(q, { role: "assistant", content: ts.text, local: true, therapy: ts.state, quick: ts.quick, heart: lastA?.heart && !lastA.heart.startsWith("ev:") ? lastA.heart : (ts.state ? TH_HEART[ts.state.tool] : undefined) ?? "sad", heartDepth: (lastA?.heartDepth ?? 0) + 1, story: lastA?.story });
        const v5 = v5Reply(raw, { last: lastA?.content, lastHeart: lastA?.heart, inHealth: !!hCtx, healthLabel: lastA?.health?.label });
        if (v5) return localReply(q, { role: "assistant", content: v5, local: true, ...(lastA?.heart && !lastA.heart.startsWith("ev:") ? { heart: lastA.heart, heartDepth: (lastA.heartDepth ?? 0) + 1, story: lastA.story } : {}), ...keepHealth });
        // 23/10 (QA V7): đang tâm sự mà xin CÁCH LÀM → ý riêng của đúng chủ đề đang nói (trước lớp nhắc lại câu / khung câu).
        const hh = heartOn && lastA?.heart ? heartAdviceHint(lastA.heart, raw) : null;
        if (hh && !msgs.slice(-6).some((m) => m.role === "assistant" && m.content.includes(hh.slice(0, 40))))
          return localReply(q, { role: "assistant", content: hh, local: true, heart: lastA!.heart, heartDepth: (lastA!.heartDepth ?? 0) + 1, story: lastA!.story });
        // 04/12 tối (Kir gửi danh sách dấu hiệu thiếu vitamin): câu hỏi DẤU HIỆU thiếu vi chất → thẻ có nguồn NIH / NHS (lib/lomiDeficiency)
        const hfE = bodyAlarm(q, []) ? null : (deficiencyReply(q, msgs.filter((m) => m.role === "user").slice(-1).map((m) => m.raw ?? m.content)[0] ?? "") ?? healthFactEarly(q));
        const ex =
          v4Reply(q, { last: lastA?.content, hist: msgs.filter((m) => m.role === "user").slice(-24).map((m) => m.content), lastHeart: lastA?.heart, lastHealth: !!hCtx }) ??
          safetyNowReply(q) ??
          drinkDriveReply(q) ??
          weightReply(q, userHist) ??
          allergyAteReply(q, userHist) ??
          healthFollowReply(q, lastA?.content) ??
          mathReply(q) ??
          outOfScopeReply(q) ??
          fixReply(typed) ??
          hfE ??
          simplerReply(q, lastA?.content) ??
          budgetReply(q, userHist) ??
          inflationReply(q, lastA?.content) ??
          whoNeedsCv(q, userHist) ??
          knowledgeReply(q);
        // 31/10: câu sốt của bé giữ mạch sức khoẻ cho câu sau ("ho nữa", "ăn uống sao", "bao lâu khỏi").
        if (ex) return localReply(q, { role: "assistant", content: ex, local: true, ...(ex === hfE && /📚 Nguồn|🧪|Đừng tự tăng liều/u.test(ex) ? { health: {} } : {}) });
        const bk = detectBizKind(q);
        // (11/11: câu có triệu chứng cơ thể — "từ ngày mở shop mình bỏ bữa, giờ đau bụng dữ dội kèm nôn, cần đi khám ngay không?" —
        //   là chuyện sức khoẻ, không phải hỏi ngày khai trương)
        const bp = !lastA?.heart && !(analyzeBody(q)?.sx.length) ? bizPractical(q, { ...(bk.type ? bk : {}) }) : null;
        if (bp) return bizReply(q, { ...(bk.type ? bk : {}) }, detectBizTopic(q) ?? "opening");
      }
      // Understanding Gate (01/10): filler / follow-up / mơ hồ / hỏi luật Tarot — xác định ý trước khi module chuyên biệt bắt câu.
      if (!en) {
        const inFlow = !!(lastA?.heart || hCtx || lastA?.dishAsk || lastA?.dishPick || lastA?.bizPick || lastA?.bizTopicPick || lastA?.issue || lastA?.biz);
        const topic = lastA?.tarot || lastA?.tarotRef ? "tarot" : hCtx && !heartOn ? "health" : lastA?.heart ? "heart" : lastA?.biz ? "biz" : lastA?.faqId ? "faq" : undefined;
        const g = gate(q, { lastText: lastA?.content, faqId: lastA?.faqId, topic, inFlow });
        if (g?.action === "reply") return localReply(q, { role: "assistant", content: g.reply.text, local: true, quick: g.reply.quick, ...keepHealth });
        if (g?.action === "skip") gateSkip = g.intent;
        // Giao tiếp cơ bản: ưu tiên câu đáp sẵn của chitChat (nhớ tên, chào theo giờ…), không có thì dùng câu của gate.
        if (g?.action === "social" && g.reply.intent === "prefshort") setShortPref(user.id, true);
        if (g?.action === "social") {
          // (21/10: xin kể chuyện vui → kể luôn, không để luật "chán quá" của chitChat bắt trước)
          if (g.reply.intent === "fun") return localReply(q, { role: "assistant", content: jokeText(q), local: true, ...keepHealth });
          const cc = g.preferChit ? chitChat(q, lang, displayName(loadMem(user.id), profile?.full_name), raw) : null;
          return localReply(q, { role: "assistant", content: cc?.text ?? g.reply.text, local: true, quick: cc?.quick, ...keepHealth });
        }
      }
      // 21/10 (QA V2): câu trúng một chủ đề tâm sự CỤ THỂ (đoán ý người yêu, thử lòng, sợ bị cho là yếu đuối, xin lỗi mà tái phạm…)
      //   → mở đúng chủ đề đó ngay, trước khung câu / bài quan hệ chung / nghe kể (các lớp đó đọc mấy câu này thành chuyện khác).
      if (!en && !gateSkip) {
        const pt = heartThemeOf(q);
        // (câu hỏi kiến thức "rối loạn ăn uống là gì" để thẻ y khoa có nguồn trả lời)
        if (pt && PRIORITY_THEMES.includes(pt) && lastA?.heart !== pt && !VN(/\b(là gì|là bệnh gì|nghĩa là gì|là sao)\b/).test(` ${normalizeVi(q)} `)) {
          const h = heartStartB(q, false);
          if (h && h.theme === pt) {
            topicHit("love");
            return localReply(q, heartMsg(h, 1));
          }
        }
      }
      // e00) KHUNG CÂU (09/10, lib/lomiFrame): đáp theo CẤU TRÚC những câu mà lớp từ khoá đọc sai — lời chào / chúc kèm buổi, dịp bất kỳ,
      //      hỏi thăm Lomi, chuyện của người / con vật / đồ vật khác, câu có phủ định, chuyện đã qua, dự định, đang ở đâu / làm gì.
      //      Câu thuộc về lớp chuyên môn (sức khoẻ, tâm sự, tìm quán, hỏi app, bói bài, kinh doanh) thì frameTurn trả null.
      //      Đang ở một mạch khác thì chỉ nhận lời chào / chúc / cảm ơn + hỏi thăm Lomi; đang tâm sự, chọn khẩu vị, tư vấn kinh doanh thì không dùng.
      // 12/11 (Kir: tối ưu tâm sự — "Người yêu cũ của em vừa nhắn muốn quay lại" từng được "hả 😄 Nghe được đó"): câu khớp RÕ một chủ đề
      //   tâm sự cụ thể (không phải chủ đề chung buồn / mệt / yêu) thì để lớp tâm sự đáp, khung câu không nhắc lại câu.
      const thSpec = !en && !heartOn ? heartThemeOf(q) : undefined;
      // (chủ đề về CƠ THỂ — mất ngủ, đau đầu, dạ dày… — vẫn để khung câu đọc ai đang bị: "anh trai em khó ngủ mấy đêm nay" là chuyện sức khoẻ của người khác)
      //   Chỉ nhường ở các chủ đề mà khung câu hay đáp lạc ("người yêu cũ vừa nhắn muốn quay lại" → "hả 😄 Nghe được đó"); chuyện không may
      //   của người thân ("mẹ anh bị sếp mắng", "mẹ em mới mất") khung câu vẫn hỏi han đúng người.
      const frYield = !!thSpec && FRAME_YIELD.has(thSpec);
      if (fr && !gateSkip && !redNow && !frYield) {
        const frMode = lastA?.dishPick || lastA?.biz || memLearn?.newSits.length ? "off" : heartOn ? "heart" : hCtx || lastA?.faqId || lastA?.issue || lastA?.dishAsk || lastA?.tarot || lastA?.tarotRef ? "speech" : "full";
        const fx = frameTurn(q, fr, { mode: frMode, inHealth: !!hCtx, hsub: lastA?.hsub, lastText: lastA?.content, addr: loadMem(user.id).addr });
        const hsFx = fx?.intent === "frame:third_ill" ? healthSubjectOf(q, true) : null;
        // 19/10: "a mới cắt amidan" bị khung câu đáp "Mới cắt amidan hả? Rồi sao nữa…" — câu nêu một tình trạng / thủ thuật có thẻ
        //   kiến thức (không phải tâm lý) thì để lớp sức khoẻ đưa kiến thức chăm sóc, không biến thành chuyện để kể tiếp.
        const fxMed = fx && !fx.redirect && ["frame:echo", "frame:past", "frame:doing"].includes(fx.intent) ? findMedId(q) : null;
        const fxMedKind = fxMed ? medKindOf(fxMed) : null;
      // 20/10: câu kể một thói quen dân gian sai / nguy hiểm ("con sốt a trùm chăn cho ra mồ hôi", "a cho con ăn cháo cóc") → để lớp mẹo dân gian nói ngay.
      const fxFolk = fx && !fx.redirect ? findFolk(q) : null;
      const fxFolkWarn = !!fxFolk && (fxFolk.verdict === "myth" || fxFolk.verdict === "danger");
        // 21/10: câu kể nhắc lại chung chung ("Được thưởng hả? Rồi sao nữa…") mà thư viện sự kiện / tâm sự đã có lời đáp riêng
        //   ("hôm nay a được thưởng" → chúc mừng) → nhường cho thư viện đó (lớp tâm sự ở dưới đáp).
        //   (08/11: "công ty sắp phá sản rồi" — chuyện xấu của CHỖ LÀM là chuyện công việc của chính người kể → để thư viện tâm sự đáp, không "Xui ghê ha")
        // 13/11 (G01-028): "Bé nhà chị bị TÁO BÓN ba ngày rồi", "con tôi bị táo bón" — người thân gặp chuyện mà chuyện đó là một BỆNH có thẻ
        //   → lớp sức khoẻ đưa thông tin ngay (Kir 19/10), không chỉ "…hả 🥺 Giờ sao rồi chị?"
        const fxMed3 = !!fx && fx.intent === "frame:third_neg" && VN(/\b(bị|mắc|có triệu chứng)\b/).test(` ${normalizeVi(q)} `) && !!findMedId(q) && medKindOf(findMedId(q)!) !== "other";
        const fxYield = fxMed3 || (!!fx && !fx.redirect && ((!heartOn && ["frame:echo", "frame:past", "frame:doing"].includes(fx.intent) && (!!eventOf(normStrict(q, HEART)) || !!heartThemeOf(q))) || (!heartOn && fx.intent === "frame:third_neg" && heartThemeOf(q) === "work") || PRIORITY_THEMES.includes(heartThemeOf(q) ?? "")));
        if (fxYield) {
          /* để lớp tâm sự / sự kiện bên dưới trả lời */
        } else if (fx?.redirect) {
          q = fx.redirect;
          shownRef.current = { from: q, to: typed };
        rewroteRef.current = true;
        } else if (fx && !fxFolkWarn && !(fxMed && fxMedKind !== "mental" && fxMedKind !== "term"))
          return localReply(q, {
            role: "assistant",
            content: fx.text,
            local: true,
            // (25/11: câu kể chuyện thường ngày của chính mình — "a đang làm…" — là lời đáp trò chuyện chung, xem Msg.sense)
            sense: !fx.about && !fx.openHealth && /^frame:(legacy|doing|echo|past|mishap|passive)$/.test(fx.intent),
            quick: fx.quick,
            about: fx.about,
            // Tin về một người / con vật đang ốm hay mới mất → mở MẠCH CHUYỆN (lib/lomiStory): câu sau là câu trả lời cho đúng điều Lomi vừa hỏi.
            thread: fx.about ? storyOpen(fx.intent, fx.about, fx.text, fr.toks.find((t) => t.cls === "ill")?.t ?? fr.pred?.head) : undefined,
            // Đang tâm sự mà kể tin buồn về người thân → vẫn ở mạch tâm sự; còn lại: mở / giữ mạch nghe kể, sức khoẻ như thường.
            ...(heartOn && fx.keepHeart && lastA ? { heart: lastA.heart, heartDepth: (lastA.heartDepth ?? 0) + 1, heartListen: lastA.heartListen, story: lastA.story, rel: lastA.rel, mood: lastA.mood } : fx.openHeart && !heartOn ? { heart: fx.openHeart, heartDepth: 1, story: raw.length <= 90 ? raw : undefined, ...(fx.rel ? { rel: fx.rel } : {}) } : fx.talk && !heartOn ? { talk: (convo?.talk ?? 0) + 1 } : {}),
            // Tin người thân mắc một BỆNH CÓ TÊN ("ba e bị tiểu đường") → nhớ bệnh đó, để câu sau "nên kiêng gì?" trả lời được ngay.
            //   Tin người thân có một TRIỆU CHỨNG ("con a sốt từ tối qua") → nhớ triệu chứng đó, để câu sau "có cần đi viện không?" trả lời được.
            ...(fx.openHealth
              ? { health: {} }
              : heartOn
                ? {}
                : fx.intent === "frame:third_ill" && hsFx
                  ? { health: { subject: hsFx.subject, label: hsFx.label, diet: hsFx.diet, cond: hsFx.cond } }
                  : fx.intent === "frame:third_ill" && analyzeBody(q)?.sx.length
                    ? { health: {}, sx: analyzeBody(q)!.sx }
                    : fx.intent === "frame:third_preg" && dietOf(q)
                      ? { health: { diet: dietOf(q), label: (dietName(dietOf(q)!) ?? "mang thai").split(/[(/,]/)[0].trim().toLowerCase() }, diet: dietOf(q) }
                      : keepHealth),
          });
      }
      // e0) Hỏi khả năng của Lomi ("e tư vấn sức khỏe a đc k") / thèm–chọn một món ("thèm pizza mà k biết ăn pizza gì").
      //     08/10: luật "không cướp mạch đang nói" (đang bói, tâm sự, sức khoẻ, chọn món, tư vấn kinh doanh) nằm trong
      //     earlyIntent (lib/lomiIntent) để test được — ở đây chỉ báo cho nó biết tin trước đang ở mạch nào.
      if (!en && !gateSkip) {
        const talk = lastA?.tarot || lastA?.tarotRef ? "tarot" : (hCtx && !heartOn) || lastA?.sx?.length ? "health" : lastA?.heart ? "heart" : lastA?.biz ? "biz" : lastA?.dishAsk || lastA?.dishPick ? "dish" : undefined;
        const ei = earlyIntent(q, { waiting: !!(lastA?.tarotAwait || lastA?.bizPick || lastA?.bizTopicPick), talk });
        if (ei?.intent === "capability" && ei.domain === "health") {
          // 08/10: hỏi khả năng mà đã nêu luôn bệnh ("e biết cách chữa bệnh gout k") → trả lời "có" trong giới hạn RỒI nói luôn phần được hỏi
          // (hoặc hỏi muốn biết phần nào), và nhớ bệnh đó cho các câu sau. Mở mạch SỨC KHOẺ, không phải mạch tâm sự.
          const ht = healthTopicReply(q, undefined, "aspect") ?? healthTopicReply(q.replace(VR(/\b(biết|rành|hiểu)\b/giu), " "), undefined, "menu");
          const hs = healthSubjectOf(q, true);
          if (ht) return localReply(q, { role: "assistant", content: `Được chứ 😄 Lomi chia sẻ được kiến thức sức khoẻ phổ thông ở mức tham khảo — không thay bác sĩ và không kê thuốc nha.\n\n${ht.text}`, local: true, quick: ht.quick, health: ht.health });
          return localReply(q, { role: "assistant", content: ei.text, local: true, health: hs ? { subject: hs.subject, label: hs.label, diet: hs.diet, cond: hs.cond } : {} });
        }
        // 25/11 (Kir): "e giúp a tư vấn kinh doanh đc k?" → Lomi hỏi "đang kinh doanh gì" thì câu kế tiếp LÀ câu trả lời loại hình
        //   (trước đây thiếu bizPick nên "A đang làm app lomi nè" bị đọc như kể đang làm việc → "uống nước, vươn vai").
        if (ei?.intent === "capability" && ei.domain === "biz") {
          topicHit("biz");
          return localReply(q, { role: "assistant", content: ei.text, local: true, bizPick: true, quick: BUSINESS_TYPES.map(bizLabel) });
        }
        if (ei?.intent === "capability") return localReply(q, { role: "assistant", content: ei.text, local: true });
        // (05/12 chiều: "Quán bánh căn CỦA TÔI… sau 10 giờ vắng tanh" — chủ quán kể / hỏi cách bán; "có cách nào GHIM quán cà phê lên đầu danh sách" — hỏi tính năng)
        const rawAllE = rawRef.current ?? raw;
        if (ei?.intent === "food_place" && !(looksLikeBizQuestion(q) && detectBizTopic(q) === "opening") && !notPlaceSeek(rawAllE) && !(looksLikeBizQuestion(rawAllE) && detectBizTopic(rawAllE)) && !VN(/\b(ghim|lên đầu danh sách|có cách nào|tính năng|chức năng|không cần tìm|khỏi tìm|đừng tìm|không tìm quán)\b/).test(` ${normalizeVi(rawAllE)} `)) return replyDishShops(q, ei.dish);
        if (ei?.intent === "food_choice") return localReply(q, { role: "assistant", content: ei.text!, local: true, quick: ei.quick, dish: ei.dish, dishPick: true });
        // Chưa nhắc món nào ("giờ ăn gì", "a đói mà không biết ăn gì") → gợi ý món, như "Hôm nay ăn gì".
        // 09/10: đang theo chuyện người ốm mà hỏi "nên cho bé ăn gì" / "nên ăn gì" → là hỏi ăn uống cho người bệnh, không phải nhờ gợi ý quán.
        const sickMeal = th0?.kind === "care" && (th0.idle ?? 0) < 2 && VN(/\b(nên|cho .{1,15} ăn|kiêng|được ăn)\b/).test(normalizeVi(q));
        // ("thiếu vitamin D nên ăn gì", "gout nên ăn gì" — nêu một bệnh / tình trạng có trong kho kiến thức thì là hỏi ăn uống theo bệnh.)
        // (23/10: nêu một nơi — "ở Nha Trang ăn gì ngon" — thì tìm quán ở đúng nơi đó, không gợi món theo giờ ở đây)
        if (ei?.intent === "food_suggest" && !offSenseWords(raw, "life").length && !sickMeal && !findMedId(q) && !illMeal(q) && !nutrientOf(q) && !detectPlace(q)) return replyDishes(q, ei.drink);
        // Vừa hỏi khẩu vị cho một món → câu trả lời khẩu vị ngắn ("nhiều phô mai") → tìm quán món đó.
        //     (Câu tự nói rõ một loại chỗ khác — "quán nào gần đây có spa?" — thì không phải trả lời khẩu vị.)
        //     (Nhắc lại chính món đó kèm kiểu — "lẩu thái" khi đang hỏi khẩu vị lẩu — cũng là câu trả lời khẩu vị.)
        if (lastA?.dishPick && lastA.dish && q.split(/\s+/).length <= 8 && (!detectDish(q) || detectDish(q)?.id === lastA.dish) && !looksLikeQuestion(q) && !capabilityAsk(q) && !otherPlace(q)) return replyDishShops(q, lastA.dish);
      }
      // e) Câu có ý muốn bói → bói luôn nếu đã có câu hỏi, chưa có thì Lomi hỏi lại.
      //    Kiểm tra TRƯỚC FAQ/AI để câu kiểu "bói tarot tư vấn giúp mình" không bị chuyển sang AI.
      //    11/11 (kiểm toán Lovable): câu có DẤU HIỆU ĐỎ ("mẹ xem bói bảo năm nay xấu, mà mẹ đang ho ra máu") → lớp sức khoẻ đáp, không phải lời
      //    từ chối bói bệnh; và câu chỉ NHẮC chuyện người khác rủ / bảo đi xem thầy bói rồi nói điều mình thật sự muốn
      //    ("bạn rủ đi xem thầy bói nhưng mình chỉ muốn tìm cách thôi kiểm tra tin nhắn người yêu cũ") không phải là nhờ Lomi bói.
      //   (câu dài bị tách ý thì q chỉ còn vế đầu "Đi xem tarot xong đói bụng" — xét cả câu gốc)
      const tarotAside = !en && ((!!detectSearch(raw) && VN(/\b((xem|bói|coi|rút) (bài |tarot |bói )?(xong|rồi)|(định|tính|sẽ) (đi )?(bói|xem tarot|xem bói|coi bói)( \S+){0,6} (ở|tại) (quán|chỗ))\b/).test(` ${normalizeVi(raw)} `)) || VN(/\b(rủ|bảo|kêu|khuyên|xúi|dẫn|đòi)( \S+){0,3} (đi )?((xem|coi|gặp) )?(thầy |bà |ông )?(bói|thầy bói|thầy|tarot)( \S+){0,8} (nhưng|mà|chứ|còn) (mình|em|e|tôi|tui|anh|a|chị|c|tớ) (chỉ|lại|thì|không|chẳng|ko|đâu|muốn|cần)\b/).test(` ${normalizeVi(q)} `) ||
        // 12/11 (G02-037): "chị k cần bói đâu, chỉ muốn kể chuyện vk ck đang lạnh nhạt thôi" — CHỐI bói thì không trải bài
        (VN(/\b(không|k|ko|chẳng|chả|khỏi|đừng|thôi) (cần |muốn |phải )?(bói|xem bói|coi bói|tarot|rút bài|trải bài)\b/).test(` ${normalizeVi(q)} `) &&
          // ("đừng bói sức khoẻ, rút bài giúp mình xem công việc" — chối một chủ đề nhưng vẫn xin rút bài)
          !VN(/\b(rút|trải|bốc|xào) (bài|lá|giúp|cho|giùm|\d|ba|một|1)\b/).test(` ${normalizeVi(q)} `)));
      if (!gateSkip && !redNow && !tarotAside) {
        // Hỏi Lomi có biết bói không → trả lời "có" + mời hỏi, KHÔNG rút bài ngay (01/10 r2).
        if (!en && isTarotAbilityAsk(q))
          return askTarot(
            q,
            pickOne([
              "Biết chứ 😄 Lomi bói Tarot được nè — bộ bài 78 lá, trải 1, 3, 5 hoặc 10 lá tuỳ bạn. Bạn muốn hỏi bài chuyện gì? Chọn chủ đề bên dưới hoặc gõ tự nhiên kiểu “người ấy nghĩ gì về mình?” nha 🔮",
              "Có nè 🔮 Lomi rành bói Tarot lắm á! Tình yêu, công việc, tiền bạc hay thông điệp hôm nay đều được. Bạn muốn hỏi bài điều gì nè?",
            ]),
          );
        // "bói lại" khi chưa có trải bài nào trước đó → rút lá hôm nay (không lấy chữ "lại" làm câu hỏi).
        if (!en && isTarotRedo(q)) return doTarot("", q);
        const d = detectTarot(q);
        if (d) return d.question || d.daily ? doTarot(d.question, q) : askTarot(q);
      }
      // f0) Kể triệu chứng / cảm giác → tra từ điển (lib/lomiSymptoms): triệu chứng A, B, C → bệnh hay gặp,
      //     nên làm / kiêng gì / khám khoa nào; cảm giác G, J, K → trạng thái tâm lý → nên làm gì.
      //     Cộng dồn với những gì đã kể ở tin trước khi đang tâm sự.
      // 21/10 (QA Q38): đang bàn chuyện tiết kiệm mà hỏi "tiền cà phê mỗi ngày thì sao" → chuyện TIỀN, không phải thẻ caffeine.
      const moneyTalk = lastA?.heart === "saving" && VN(/\b(tiền|chi tiêu|tốn|đắt|rẻ|giá)\b/).test(` ${normalizeVi(q)} `) && !VN(/\b(sức khoẻ|sức khỏe|bệnh|hại|tốt không|có sao|mất ngủ|tim)\b/).test(` ${normalizeVi(q)} `);
      // 21/10 (QA V2 Q56/Q64): câu thuộc một chủ đề tâm sự cụ thể ("cần thời gian bình tĩnh", "sợ người yêu nghĩ mình yếu đuối")
      //   không đi vào thẻ bệnh / bảng phân tích cảm xúc chung.
      const priTheme = PRIORITY_THEMES.includes(heartThemeOf(q) ?? "") && !VN(/\b(là gì|là bệnh gì|nghĩa là gì|là sao)\b/).test(` ${normalizeVi(q)} `);
      if (!en && !gateSkip && !moneyTalk && !priTheme && !(looksLikeQuestion(q) && isAppish(q) && matchFaq(q))) {
        const inTalk = heartOn || !!hCtx;
        const depth = (lastA?.heartDepth ?? 0) + 1;
        const umbrellaMed = async (mt: MedTopic, mr: MedReply, food?: string | null, shown?: string): Promise<MedReply> => {
          // 30/10 (nhật ký bí: "Ung thư cổ tử cung kiêng gì?" → "không nêu cách ăn uống riêng"): ung thư từng loại chưa có nguồn ăn uống riêng
          //   → nói thật vậy, rồi đưa phần ăn uống CÓ NGUỒN cho người bệnh ung thư nói chung (thẻ ung-thu: Macmillan, Cancer Research UK, NHS).
          if (mt.kind === "cancer" && mt.id !== "ung-thu" && (mr.aspect === "diet" || mr.aspect === "food") && mr.partial) {
            const gen = await loadMedTopic("ung-thu");
            if (gen) {
              const g = mr.aspect === "food" && food ? renderMed(gen, "food", food, Date.now(), shown) : mr.aspect === "diet" ? renderMed(gen, "diet") : null;
              if (g && !g.partial) {
                // 05/12 tối (Kir: không mở đầu "nguồn chưa nêu…" rồi lại trả lời) → vào thẳng: ăn uống với <loại ung thư> theo khuyến nghị chung
                const head = `🍽️ Ăn uống với **${medName(mt)}** (theo khuyến nghị chung cho người bệnh ung thư):`;
                const t2 = /^🍽️ Ăn uống với [^\n]*:/u.test(g.text) ? g.text.replace(/^🍽️ Ăn uống với [^\n]*:/u, head) : `${head}\n\n${g.text}`;
                return { ...g, topic: mt, text: t2 };
              }
            }
          }
          const ids = UMBRELLA[mt.id];
          if (!ids || (mr.aspect !== "diet" && mr.aspect !== "food")) return mr;
          const subs = (await Promise.all(ids.map((id) => loadMedTopic(id)))).filter((x): x is MedTopic => !!x);
          return renderUmbrella(mt, subs, mr.aspect, food, shown);
        };
        const nq = ` ${normalizeVi(q)} `;
        // 21/10 (QA V2 Q46/Q48/Q49): đòi cam kết 100%, chẩn đoán qua ảnh, nguồn "chữa khỏi hoàn toàn" → nói thật giới hạn.
        {
          const hr = honestReply(q);
          if (hr) return localReply(q, { role: "assistant", content: hr, local: true, health: hCtx ?? {} });
        }
        // 21/10 (QA Q44/Q48/Q50): câu hỏi kiến thức rất cụ thể có bài riêng → trả lời đúng câu đó trước thẻ bệnh chung.
        {
          const f1 = bodyAlarm(q, inTalk ? (lastA?.sx ?? []) : []) || kitchenOrBizNow(raw) ? null : healthFactFirst(q);
          if (f1) {
            topicHit("health");
            return localReply(q, { role: "assistant", content: f1, local: true, health: hCtx ?? {}, sx: inTalk ? lastA?.sx : undefined });
          }
        }
        // 30/10 — VITAMIN · KHOÁNG CHẤT (lib/lomiNutrients): "bị cảm nên uống vitamin gì", "thiếu máu nên bổ sung gì",
        //   "kẽm có trong món gì", "hải sản có nhiều kẽm không" → chất nào nguồn có nêu cho bệnh đó · ăn từ đâu · lưu ý (có nguồn, không nêu liều).
        //   Bệnh mà nguồn không nêu chất nào → nói thật. Câu có dấu hiệu cấp cứu thì để mạch triệu chứng.
        if (!bodyAlarm(q, inTalk ? (lastA?.sx ?? []) : [])) {
          const nuId = findMedId(q);
          const nuMt = nuId ? await loadMedTopic(nuId) : null;
          const nu = kitchenOrBizNow(raw) ? null : nutrientReply(q, nuMt ? { id: nuMt.id, name: medName(nuMt) } : null, Date.now(), { noNumbers: edInHistory(msgs.filter((m) => m.role === "user").map((m) => m.content), q), typed: rawRef.current });
          if (nu) {
            topicHit("health");
            return localReply(q, {
              role: "assistant",
              content: nu,
              local: true,
              health: hCtx ?? {},
              ...(nuMt ? { med: { id: nuMt.id, aspect: "diet" } } : {}),
            });
          }
        }
        // 20/10 — MẸO DÂN GIAN · THUỐC NAM · THUỐC BẮC (lib/lomiFolk): "lá tía tô có tác dụng gì", "cháo cóc có tốt không",
        //   "mẹo dân gian trị ho", "hà thủ ô uống được không" → dân gian dùng gì · nghiên cứu nói gì · ai không nên dùng (có nguồn).
        //   Vị chưa có nguồn đáng tin (kỷ tử, táo tàu…) → nói thật là chưa đối chiếu được. Câu có dấu hiệu cấp cứu thì để mạch triệu chứng.
        //   (20/10: câu có dấu hiệu cấp cứu vẫn trả lời ở đây nếu hỏi đúng một quan niệm sai / mẹo nguy hiểm — "rắn cắn hút nọc được không",
        //    "co giật có nên nhét đũa" — vì bài đó đã kèm khi nào gọi 115.)
        {
          const fkId = findMedId(q);
          const fkMt = fkId ? await loadMedTopic(fkId) : null;
          const fkPrev = lastA?.med?.id ? await loadMedTopic(lastA.med.id) : null;
          // 05/12 chiều (bộ GPT-3601–4030): hỏi NẤU ("nướng khoai lang bằng nồi chiên, nhiệt độ bao nhiêu", "nước chấm không dùng tỏi") hay chuyện
          //   BUÔN BÁN ("bán đồ ăn sáng, khách chờ lâu bỏ đi") — không đọc thẻ dân gian / dinh dưỡng ("tính nóng", "Tỏi ta — dinh dưỡng", "Bữa sáng")
          const kitchenOrBiz = kitchenOrBizNow(raw);
          let fk0 = kitchenOrBiz ? null : folkReply(q, fkMt ? { id: fkMt.id, name: medName(fkMt) } : null, fkPrev ? { id: fkPrev.id, name: medName(fkPrev) } : null);
          // 05/11: câu hỏi nối về vị vừa nói ("đinh lăng có tác dụng gì" → "bà bầu dùng được không" / "uống thế nào" / "có tác dụng phụ không")
          //   — câu không nêu tên vị, bệnh hay thuốc nào khác → hỏi lại kèm tên vị (trước đây: "chưa có kiến thức" / lời chung về thuốc).
          const herbPrev = lastA?.herb ? FOLK.find((x) => x.id === lastA.herb) : undefined;
          if (!fk0 && herbPrev && !fkId && !findFolk(q) && !findIndexedDrug(q) && normalizeVi(q).split(" ").length <= 10 && VN(/\b(bà bầu|mang thai|có thai|cho con bú|trẻ|bé|em bé|uống|dùng|sắc|pha|nấu|ngâm|liều|bao nhiêu|mấy|tác dụng phụ|có hại|có độc|kiêng|ai không nên|người nào|lâu dài|hằng ngày|mỗi ngày|được không|thế nào|ra sao|làm sao)\b/).test(` ${normalizeVi(q)} `))
            fk0 = folkReply(`${herbPrev.name} ${q}`, fkMt ? { id: fkMt.id, name: medName(fkMt) } : null, fkPrev ? { id: fkPrev.id, name: medName(fkPrev) } : null);
          // 04/11: "giảo cổ lam có hạ đường huyết không" — hỏi TÁC DỤNG của một vị (hạ đường / hạ áp / hạ mỡ máu) không phải đang bị hạ đường huyết.
          const fkEffect = !!fk0?.folk && herbEffectAsk(q);
          const fk = fk0 && (fk0.verdict === "myth" || fk0.verdict === "danger" || fkEffect || !bodyAlarm(q, inTalk ? (lastA?.sx ?? []) : [])) ? fk0 : null;
          if (fk) {
            topicHit("health");
            return localReply(q, {
              role: "assistant",
              content: fk.text,
              local: true,
              health: hCtx ?? {},
              ...(fk.topic ? { med: { id: fk.topic, aspect: "folk" } } : {}),
              ...(fk.folk ? { herb: fk.folk } : {}),
              quick: fk.topic ? ["Nên làm gì cho đỡ?", "Khi nào cần đi khám?"] : undefined,
            });
          }
        }
        // 11/10 — HỎI VỀ THUỐC (lib/lomiDrug): là thuốc gì · tác dụng phụ · liều · uống thuốc gì · dùng chung · ngưng thuốc · uống nhầm.
        //   Lomi không có dữ liệu riêng cho từng thuốc → nói thật giới hạn theo đúng dáng câu hỏi, không đáp "chưa hiểu ý" / "bấm Dạy Lomi".
        //   Câu hỏi DÙNG CHUNG / TƯƠNG TÁC được xét trước cả thuốc Lomi có dữ liệu (paracetamol), vì Lomi không có dữ liệu tương tác nào.
        // 11/10: đang nói về một bệnh (vd của mẹ) mà nói "a cũng bị nữa" → người dùng cũng có bệnh đó: nhận đúng ý, không đáp "chưa được học".
        if (hCtx?.label && VN(/^(a|anh|e|em|c|chị|mình|tôi|tui) (cũng |còn |lại )?(bị|mắc)( (nữa|vậy|luôn|y vậy|giống vậy|rồi|y chang))*$/).test(nq.trim())) {
          const hm2 = healthTopicReply(`bị ${hCtx.label}`, undefined, "menu");
          topicHit("health");
          return localReply(q, { role: "assistant", content: `Bạn cũng bị **${hCtx.label}** nữa hả 🩺 Vậy mấy điều về ${hCtx.label} áp dụng cho cả bạn luôn — bạn chọn phần muốn xem bên dưới nha.`, local: true, quick: hm2?.quick, health: hCtx, diet: lastA?.diet });
        }
        // 14/10 — HỎI NGƯỢC THEO MÓN ("có bệnh gì kiêng ăn cá không", "dưa leo thì bệnh gì không được ăn"): dò mọi thẻ có nguồn
        //   trong kho kiến thức y khoa (lib/lomiMed), gom những bệnh mà nguồn có nêu đúng món đó. Không thẻ nào nêu → nói thật, ghi nhật ký.
        //   Câu nối ngay sau đó ("măng thì sao?", "còn cua?") hỏi tiếp món khác; nêu tên một bệnh ("gout thì sao?") là hỏi món vừa nói với bệnh đó.
        const follow = lastA?.foodRev ? foodFollowPhrase(q) : null;
        const followId = follow ? findMedId(follow) : null;
        if (follow && followId) {
          const mt = await loadMedTopic(followId);
          if (mt) {
            const mr = renderMed(mt, "food", normalizeVi(lastA!.foodRev!), Date.now(), lastA!.foodRev);
            topicHit("health");
            return localReply(q, { role: "assistant", content: mr.text, local: true, quick: mr.quick, med: { id: mt.id, aspect: mr.aspect }, foodRev: lastA!.foodRev, ...(mr.partial ? { stuck: "kb_partial" as StuckKind } : {}) });
          }
        }
        const rev = foodReverseAsk(q) ?? (follow && !followId ? { phrase: normalizeVi(follow), shown: follow } : null);
        if (rev) {
          const rr = renderFoodAcross(await loadAllMedTopics(), rev.phrase, rev.shown);
          topicHit("health");
          return localReply(q, { role: "assistant", content: rr.text, local: true, quick: rr.quick, foodRev: rev.shown, ...(rr.partial ? { stuck: "kb_partial" as StuckKind } : {}) });
        }
        // 15/10 — CHỈ SỐ (lib/lomiVitals): "huyết áp bao nhiêu là cao", "đường huyết lúc đói 7 có cao không", "huyết áp 150/95 có sao không"
        //   → ngưỡng đúng theo nguồn (NHS / NIDDK) + so con số người dùng đưa; trước đây đáp "chưa có kiến thức".
        // 27/10 — CHỈ SỐ XÉT NGHIỆM (lib/lomiLabs): kali, natri, clo, canxi, axit uric, creatinin, eGFR, ALT/AST, Hb, bạch cầu, tiểu cầu,
        //   TSH, vitamin D, BMI — đọc con số theo khoảng tham khảo có nguồn, mức nguy hiểm khi nguồn có ghi; chỉ số lệch thì kèm
        //   "mẹo & kiêng" lấy từ thẻ kiến thức có nguồn (gout, bệnh thận mạn, thiếu máu, mỡ máu cao, tăng huyết áp…).
        const vital = vitalAsk(typed) ?? vitalAsk(q);
        const vt = vital ?? labAsk(q);
        if (vt) {
          topicHit("health");
          const tips: string[] = [];
          const chips: string[] = [];
          let tipMed: string | undefined;
          for (const id of (vt.cards ?? []).slice(0, 2)) {
            const mt = await loadMedTopic(id);
            if (!mt) continue;
            const tp = labTips(mt, medName(mt));
            if (!tp) continue;
            tips.push(tp);
            chips.push(`${medName(mt).charAt(0).toUpperCase()}${medName(mt).slice(1)} kiêng gì?`);
            tipMed ??= mt.id;
          }
          const label = vt.kind === "bp" ? "huyết áp" : vt.kind === "glucose" ? "đường huyết" : vt.kind === "lipid" ? "mỡ máu" : "chỉ số xét nghiệm";
          return localReply(q, {
            role: "assistant",
            reading: vital?.reading,
            content: [vt.text, ...tips].join("\n\n"),
            local: true,
            health: hCtx ?? { label },
            sx: inTalk ? lastA?.sx : undefined,
            ...(chips.length ? { quick: chips } : {}),
            ...(tipMed ? { med: { id: tipMed, aspect: "diet" } } : {}),
          });
        }
        const careOn = th0?.kind === "care" && (th0.idle ?? 0) < 2;
        const careWho = careOn && (th0!.idle ?? 0) === 0 ? th0!.who.text : undefined;
        // 18/10 (audit F): "đang uống warfarin" → (Lomi đáp chuyện khác) → "uống thêm ibuprofen được không?": lấy thuốc từ ĐÚNG tin trước
        //   của người dùng, chỉ khi câu này hỏi dùng chung với thuốc đó (lib/lomiDrug.prevDrugCtx).
        const pdc = lastA?.drug ? {} : prevDrugCtx([...msgs].reverse().find((m) => m.role === "user")?.content, q);

        const dg = drugAsk(q, {
          ...pdc,
          inHealth: !!hCtx || !!lastA?.sx?.length || careOn || lastA?.heart === "insomnia",
          label: hCtx?.label,
          who: careWho,
          pet: careOn && th0!.who.kind === "pet",
          afterOverdose: lastA?.drug?.kind === "overdose",
          afterDrug: !!lastA?.drug || !!pdc.afterDrug,
          name: lastA?.drug?.name ?? pdc.name,
          drugId: lastA?.drug?.id ?? pdc.drugId,
        });
        const drugMsg = (): Msg => ({
          role: "assistant",
          content: dg!.text,
          local: true,
          drug: { kind: dg!.kind, name: dg!.name ?? lastA?.drug?.name, id: dg!.drugId ?? (dg!.name ? undefined : lastA?.drug?.id) },
          // Đang tâm sự (vd mất ngủ) mà hỏi về thuốc → trả lời xong vẫn ở mạch tâm sự đó.
          ...(heartOn && lastA ? { heart: lastA.heart, heartDepth: (lastA.heartDepth ?? 0) + 1, heartListen: lastA.heartListen, story: lastA.story, rel: lastA.rel, mood: lastA.mood, health: hCtx } : { health: hCtx ?? {} }),
          sx: inTalk ? lastA?.sx : undefined,
          diet: lastA?.diet,
          hsub: lastA?.hsub,
          quick: dg!.kind === "which" && lastA?.sx?.length ? ["Nên làm gì cho đỡ?", "Khi nào cần đi khám?"] : undefined,
          // 04/11: thuốc Lomi chưa có trong danh mục → ghi nhật ký "bí" để biết người dùng hay hỏi thuốc nào mà thêm vào
          ...(/Lomi chưa có dữ liệu đã kiểm chứng về/u.test(dg!.text) ? { stuck: "unknown_med" as StuckKind } : {}),
        });
        // (15/10: hỏi dùng thuốc khi mang thai / cho con bú cũng trả lời trước bài giới thiệu thuốc — bài đó không nói chuyện thai kỳ.)
        if (dg?.kind === "interact" || dg?.kind === "pet" || dg?.preg) {
          topicHit("health");
          return localReply(q, drugMsg());
        }
        // 00) Chủ thể sức khoẻ cụ thể (xét nghiệm máu, paracetamol…) + câu hỏi nối theo chủ thể đang nói — lib/lomiContext.
        const cx = contextReply(q, lastA?.hsub);
        if (cx) topicHit("health");
        const cxDrug = cx ? drugById(cx.anchor.subject) : null;
        if (cx) return localReply(q, { role: "assistant", content: cx.text, local: true, health: hCtx ?? {}, hsub: cx.anchor.subject, sx: inTalk ? lastA?.sx : undefined, ...(cxDrug ? { drug: { kind: cx.anchor.aspect === "overdose" ? "overdose" : cx.anchor.aspect, name: cxDrug.names[0], id: cxDrug.id } } : {}) });
        //   Hỏi về CHÍNH một thuốc (là thuốc gì, tác dụng phụ, liều, ngưng thuốc, uống nhầm) → trả lời trước lớp "bệnh đang nói":
        //   đang nói viêm xoang mà hỏi "omeprazol là thuốc gì" thì không đọc lại bài viêm xoang. ("uống thuốc gì", "có nên uống…" xét sau.)
        const rxHeart = heartOn && VN(/\b(thuốc ngủ|thuốc an thần)\b/).test(nq);
        if (dg && dg.kind !== "which" && (dg.kind !== "should" || (!!dg.med && !rxHeart))) {
          topicHit("health");
          return localReply(q, drugMsg());
        }
        // 00b) Hỏi một KHÍA CẠNH của một bệnh / tình trạng ("bệnh gout là gì", "cách chữa bệnh gout", "vậy khám ở đâu?") — lib/lomiHealthTopic.
        //      Câu nối không nhắc lại tên bệnh thì dùng bệnh đang nói. Câu hỏi ăn uống / kiêng cữ vẫn để lib/lomiDiet ở dưới trả lời.
        // 09/10 — KHO KIẾN THỨC Y KHOA CÓ NGUỒN (lib/lomiMed): bệnh / tình trạng / thuật ngữ tâm lý nào có thẻ thì trả lời từ thẻ (kèm nguồn);
        //   phần thẻ không có thì nói thẳng "chưa xác minh được" (ghi vào nhật ký bí). Xét trước bảng cũ chưa có nguồn (healthTopicReply / lomiDiet).
        //   Nhường lớp cũ khi: chỉ nêu một TRIỆU CHỨNG ("a bị đau đầu", "đau dạ dày" — để mạch triệu chứng hỏi han / theo dõi),
        //   hỏi khám KHOA NÀO / ở đâu (thẻ không có, bảng cũ có), hay đang theo chuyện người ốm mà thẻ không có phần được hỏi
        //   (mạch chăm người ốm nói "chưa có kiến thức" đúng người, đúng chuyện).
        // 15/10: vừa trả lời món của một bệnh, người dùng nêu lại món khác / sửa lại ("gà mà") → trả lời món đó với đúng bệnh ấy.
        if (lastA?.med && (lastA.med.aspect === "food" || lastA.med.aspect === "diet") && !findMedId(q)) {
          const again = foodRetryPhrase(q);
          const mt = again ? await loadMedTopic(lastA.med.id) : null;
          if (again && mt && matchFood(mt, normalizeVi(again), again)) {
            const mr = await umbrellaMed(mt, renderMed(mt, "food", normalizeVi(again), Date.now(), again), normalizeVi(again), again);
            topicHit("health");
            return localReply(q, { role: "assistant", content: mr.text, local: true, quick: mr.quick, med: { id: mt.id, aspect: mr.aspect }, health: hCtx ?? {} });
          }
        }
        // 19/10 (audit sức khoẻ): câu có dấu hiệu CẤP CỨU / KHÁM GẤP (theo luật của lib/lomiSymptoms) → để mạch triệu chứng đáp cảnh báo trước;
        //   các lớp mẹo / kiêng cữ / kiến thức chung không được trả lời thay ("nghẹt mũi kèm khó thở nặng thì làm sao" từng nhận bảng ăn uống cảm lạnh).
        const alarmNow = bodyAlarm(q, inTalk ? (lastA?.sx ?? []) : []);
        // 19/10 (audit sức khoẻ): lượt trước chỉ kể MỘT triệu chứng ("nghẹt mũi") → câu nối "vậy làm sao?" hỏi về CHÍNH triệu chứng đó
        //   (thẻ / góc nhìn có nguồn của nó), không phải bệnh mà bảng kiêng cữ cũ gán đại ("nghẹt mũi" → khoá "cảm cúm" → bài Cúm).
        //   Người dùng tự nhắc tên bệnh ở tin trước thì vẫn theo bệnh đó.
        const prevUserText = [...msgs].reverse().find((m) => m.role === "user")?.content;
        const sxPrev = !lastA?.med && lastA?.sx?.length === 1 && !(prevUserText && hCtx?.label && normalizeVi(prevUserText).includes(normalizeVi(hCtx.label))) ? lastA.sx[0] : null;
        //   (chỉ câu nối hỏi CÁCH CHĂM SÓC / KHI NÀO ĐI KHÁM — hỏi thuốc, hỏi món vẫn để lớp thuốc / kiêng cữ trả lời như trước)
        const sxPrevId = sxPrev && ["care", "doctor", "emergency"].includes(medAspectOf(q) ?? "") ? (symptomViewId(sxPrev) ?? findMedId(symptomLabel(sxPrev) ?? "") ?? findMedId(`bị ${symptomLabel(sxPrev) ?? ""}`)) : null;
        const mkCtx = lastA?.med ?? (sxPrevId ? { id: sxPrevId } : undefined) ?? (hCtx?.label ? { id: findMedId(hCtx.label) ?? "", aspect: hCtx.diet ? "diet" : undefined } : undefined);
        // 05/11 (Kir: "Ho phải làm sao?", "bị ho nên làm gì" → "chưa có kiến thức"): lớp hiểu câu có khi viết lại câu ("bị ho nên làm gì" → "ho nên có làm gì không")
        //   làm mất tên bệnh → thử thêm đúng câu người dùng gõ.
        const mk0 = parseMedAsk(q, mkCtx) ?? (raw !== q ? parseMedAsk(raw, mkCtx) : null);
        // 01/11 (vòng 10): mấy lượt gần đây đang kể về một ĐỨA TRẺ ("con tôi 5 tuổi", "bé nhà tôi…") → thẻ người lớn có thẻ riêng cho trẻ thì dùng thẻ trẻ
        const kidRecent = [...msgs.filter((m) => m.role === "user").slice(-4).map((m) => m.raw ?? m.content), q].some((t) => VR(/(^|[^\p{L}])(con (tôi|tui|mình|em|anh|chị)|bé|cháu (tôi|nhà)|em bé|trẻ)(?![\p{L}])/u).test(t.normalize("NFC").toLowerCase()) && ![...t.matchAll(/(\d+)\s*tuổi/gu)].some((m) => Number(m[1]) > 12));
        const mk = mk0 && kidRecent && childCardOf(mk0.id) ? { ...mk0, id: childCardOf(mk0.id)! } : mk0;
        //   Tự hỏi "có phải a bị trầm cảm không" là câu hỏi CHẨN ĐOÁN về chính mình → mạch tâm sự / sức khoẻ trả lời "Lomi không chẩn đoán".
        const mkSkip =
          !!mk && (selfDxAsk(q) ||
            // 19/10: câu có dấu hiệu cấp cứu / khám gấp ("nghẹt mũi kèm khó thở nặng thì làm sao") → cảnh báo của mạch triệu chứng đi trước, không đưa mẹo ở nhà.
            ((mk.aspect === "care" || mk.aspect === "meds" || mk.aspect === "overview" || mk.aspect === "diet" || mk.aspect === "food") && alarmNow) || (mk.aspect === "overview" && !!analyzeBody(q)?.sx?.length && (isSelfStatement(q) || !hasQuestion(q))) || (mk.aspect === "doctor" && VN(/\b(khám ở đâu|ở đâu khám|khoa nào|khám khoa)\b/).test(nq) && !!healthTopicReply(q, hCtx, "aspect")));
        if (mk?.id && !mkSkip) {
          const mt = await loadMedTopic(mk.id);
          // 30/10: "có nên kiêng đường không" — hỏi "kiêng" kèm tên một món mà thẻ CÓ nhận định riêng → trả lời đúng món đó, không đọc cả danh sách.
          if (mt?.diet?.foods.length && mk.aspect === "diet" && !mk.food) {
            // chỉ lấy đúng cụm ngay sau "kiêng / cữ / tránh / bỏ" và chỉ nhận khi cụm đó TRÙNG tên hay tên khác của một món trong thẻ
            const km = nq.match(VN(/\b(?:kiêng|cữ|tránh|bỏ|cắt) (\S+(?: \S+){0,2}?)(?= (?:không|ko|k|hông|được|đc|nha|nhé|ạ|à|hả)\b|\s*$)/));
            const ph = km?.[1]?.trim();
            const fm = ph ? matchFood(mt, ph) : null;
            if (ph && fm && [fm.name, ...fm.aliases].some((x) => normalizeVi(x) === ph)) Object.assign(mk, { aspect: "food", food: ph });
          }
          const mr00 = mt ? renderMed(mt, mk.aspect, mk.food, Date.now(), mk.food ? foodDisplay(q, mk.food) : undefined, mk.aspect === "overview" ? q : undefined, q, lastA?.med) : null;
          // 15/10: thẻ TÊN GỌI CHUNG ("viêm khớp") + hỏi ăn uống / một món → trả lời theo từng loại bệnh (lib/lomiMed.renderUmbrella).
          const mr0 = mt && mr00 ? await umbrellaMed(mt, mr00, mk.food, mk.food ? foodDisplay(q, mk.food) : undefined) : mr00;
          // Câu nối chung chung theo chủ đề đang nói: chỉ trả lời khi thẻ có đúng ý được hỏi, không thì để các lớp sau xử lý.
          const mr = mk.focusOnly && mr0?.aspect !== "focus" ? null : mr0;
          // Người dùng nói CHÍNH MÌNH đang bị một vấn đề tâm lý ("a bị trầm cảm") → đó là lời tâm sự: để mạch tâm sự lắng nghe trước,
          // không đổ ngay một bài kiến thức (hỏi "trầm cảm là gì" thì vẫn trả lời kiến thức).
          const mentalSelf = mt?.kind === "mental" && mk.aspect === "overview" && isSelfStatement(q);
          if (mt && mr && !(mr.partial && careOn) && !mentalSelf) {
            // Giữ khoá chủ đề của lớp cũ (diet:gout, diet:dm…) để các câu nối / bảng kiêng cữ cũ vẫn hiểu đang nói bệnh nào.
            const same = hCtx?.label && findMedId(hCtx.label) === mt.id ? hCtx : null;
            const old = same ? { subject: same.subject, label: same.label, diet: same.diet, cond: same.cond } : (healthSubjectOf(q, true) ?? mt.names.map((n) => healthSubjectOf(n, true)).find(Boolean) ?? null);
            const typed = nameAsTyped(q, mt.id);
            // "a bị gout" — người dùng nói về chính mình: ghi nhận trước, rồi mới đưa kiến thức.
            // 19/10: câu KỂ (không hỏi) — "a mới cắt amidan", "vợ a vừa sinh mổ", "bị nấc hoài" — nhận lời rồi gửi kiến thức chăm sóc,
            //   bỏ dòng mở đầu khô "Về X, Lomi có kiến thức…".
            const told = mk.aspect === "overview" && !hasQuestion(q) && !isSelfStatement(q) && lastA?.med?.id !== mt.id;
            const ack =
              mk.aspect === "overview" && typed && isSelfStatement(q)
                ? `Bạn đang bị **${typed.replace(/^(?:đang\s+)?(?:bị|mắc)\s+/iu, "")}** hả 🩺 Lomi chia sẻ những gì đã kiểm chứng để bạn tham khảo nha.\n\n`
                : told
                  ? `Lomi gửi những điều cần biết về **${medName(mt)}** để tham khảo nha 🩺\n\n`
                  : "";
            if (ack) mr.text = mr.text.replace(VR(/(^|\n\n)Về \*\*[^*\n]+\*\*, Lomi có kiến thức đã kiểm chứng như sau:\n\n/u), "$1");
            // Nhắc lại đúng chủ đề vừa tóm tắt ("Bệnh gút á") → không đọc lại cả bài, chỉ mời chọn phần muốn xem.
            const again = mr.aspect === "overview" && !ack && lastA?.med?.id === mt.id && lastA.med.aspect === "overview";
            if (again) mr.text = `Dạ đúng rồi, vẫn là **${medName(mt)}** nè 🩺 Bạn muốn xem kỹ phần nào? Chọn bên dưới nha 👇`;
            // 18/10: hỏi cho người mang thai / cho con bú / trẻ nhỏ → chèn lưu ý của đúng nhóm đó (lib/lomiMed.groupNote).
            // 18/10: nhắc dấu hiệu nguy hiểm có trong thẻ (phân có máu, mất nước, khó thở) → ý cần khám / cấp cứu đứng đầu (lib/lomiMed.withRedFlags).
            else mr.text = withRedFlags(mt, q, withGroupNote(mt, q, mr.text));
            // 30/10 (Kir: "ung thư phúc mạc" bị đáp như "Ung thư" chung): hỏi một loại ung thư chưa có thẻ riêng → nói thật là phần chung.
            const subCa = mt.id === "ung-thu" ? diseaseOf(raw) : undefined;
            if (subCa && subCa !== "ung thư" && !again) mr.text = `Lomi chưa có bài riêng về **${subCa}**, nên nói phần chung về ung thư nha — chi tiết của loại này thì bác sĩ ung bướu nói sát nhất 🙏\n\n${mr.text}`;
            // 20/10: hỏi cách chăm sóc → kèm mẹo dân gian đã đối chiếu nguồn cho bệnh đó (lib/lomiFolk), trước dòng nguồn của thẻ.
            mr.text = dropRepeats(mr.text);
            const folkBlk = mr.aspect === "care" ? renderFolkForTopic(mt.id, medName(mt), { compact: true, seen: mr.text }) : null;
            if (folkBlk) {
              const at = mr.text.lastIndexOf("\n\n📚");
              mr.text = at >= 0 ? `${mr.text.slice(0, at)}\n\n${folkBlk}${mr.text.slice(at)}` : `${mr.text}\n\n${folkBlk}`;
            }
            // 04/11 (Kir): hỏi tổng quan / kiêng gì của một bệnh → kèm dòng ngắn các dược liệu hay dùng (và vị cần tránh) cho bệnh đó.
            const herbBlk = !folkBlk && !again && (mr.aspect === "overview" || mr.fullOverview || mr.aspect === "diet") ? herbHintFor(mt.id, medName(mt), mr.aspect === "diet" ? "diet" : "overview", mr.text) : null;
            if (herbBlk) {
              const at = mr.text.lastIndexOf("\n\n📚");
              mr.text = at >= 0 ? `${mr.text.slice(0, at)}\n\n${herbBlk}${mr.text.slice(at)}` : `${mr.text}\n\n${herbBlk}`;
            }
            if (!folkBlk && folkFor(mt.id).length && mr.quick && !mr.quick.some((x) => /dân gian/i.test(x))) mr.quick = [...mr.quick.slice(0, 4), `Mẹo dân gian cho ${medName(mt)}?`];
            topicHit("health");
            return localReply(q, {
              role: "assistant",
              content: ack + mr.text,
              local: true,
              quick: mr.quick,
              med: { id: mt.id, aspect: mr.aspect },
              health: { subject: old?.subject ?? `kb:${mt.id}`, label: old?.label ?? mt.names[0], diet: old?.diet, cond: old?.cond },
              ...((mr.aspect === "diet" || mr.aspect === "food") && old?.diet ? { diet: old.diet } : {}),
              // 19/10: xin mẹo cho chính triệu chứng mình đang bị ("tư vấn cho a đau bụng kinh") → nhớ triệu chứng đó, để câu đính chính /
              //   kể thêm ở lượt sau ("k, đau bụng kinh thôi", "đau 2 ngày rồi") được hiểu tiếp, không bị phân tích lại từ đầu.
              sx: mr.aspect === "care" && analyzeBody(q)?.sx.length ? Array.from(new Set([...(inTalk ? (lastA?.sx ?? []) : []), ...analyzeBody(q)!.sx])) : inTalk ? lastA?.sx : undefined,
              ...(mr.partial ? { stuck: "kb_partial" as StuckKind } : {}),
            });
          }
        }
        const ha = alarmNow ? null : healthTopicReply(q, hCtx, "aspect");
        if (ha) topicHit("health");
        //      (Câu có kèm triệu chứng — "đau dạ dày nên làm gì" — thì vẫn ghi nhớ triệu chứng đó cho các câu sau.)
        if (ha) return localReply(q, { role: "assistant", content: ha.text, local: true, quick: ha.quick, health: ha.health, sx: Array.from(new Set([...(inTalk ? (lastA?.sx ?? []) : []), ...(analyzeBody(q)?.sx ?? [])])) });
        // 0a) Kiêng ăn uống theo bệnh ("gout kiêng gì", "huyết áp cao ăn mặn được k", nối tiếp "còn bia thì sao") — lib/lomiDiet.
        const prevUser = [...msgs].reverse().find((m) => m.role === "user")?.content;
        // Đang nói về một bệnh mà hỏi trống "kiêng gì?" / "ăn gì được?" → ghép tên bệnh đang nói vào cho đủ ý.
        const dq = hCtx?.diet && hCtx.label && !dietOf(q) && isDietAsk(q) ? `${hCtx.label} ${q}` : q;
        // (inDiet chỉ khi câu nhắc một bệnh KHÁC bệnh đang nói — "mỡ máu á" — còn nhắc lại đúng bệnh đang nói thì không lặp cả bảng kiêng cữ.)
        const diet = alarmNow ? null : dietReply(dq, lastA?.diet ?? hCtx?.diet ?? (prevUser ? dietOf(prevUser) : undefined), !!lastA?.diet && dietOf(q) !== lastA.diet);
        if (diet) topicHit("health");
        // 15/10 (audit): bệnh đã có thẻ CÓ NGUỒN → trả lời từ thẻ (món cụ thể: nguồn có nêu thì nói, không thì nói thẳng là chưa xác minh),
        //   thay cho bảng kiêng cữ cũ chưa có nguồn. Vẫn giữ khoá bệnh cũ (diet) để các câu nối hiểu đang nói bệnh nào.
        // (bảng cũ không có món được hỏi — "dị ứng ăn tôm được không" — mà bệnh có thẻ có nguồn → hỏi món đó trên thẻ.)
        const d0 = !diet && !alarmNow ? dietOf(dq) : undefined;
        const card0 = d0 && DIET_MEDKB[d0] ? await loadMedTopic(DIET_MEDKB[d0]) : null;
        const fp0 = card0 && hasQuestion(dq) ? foodPhrase(dq, card0) : null;
        if (card0 && fp0) {
          const mr = renderMed(card0, "food", fp0, Date.now(), foodDisplay(dq, fp0));
          topicHit("health");
          return localReply(q, { role: "assistant", content: mr.text, local: true, quick: mr.quick, med: { id: card0.id, aspect: mr.aspect }, health: healthCtxOfDiet(d0!), diet: d0, sx: inTalk ? lastA?.sx : undefined, ...(mr.partial ? { stuck: "kb_partial" as StuckKind } : {}) });
        }
        const dietCard = diet && DIET_MEDKB[diet.diet] ? await loadMedTopic(DIET_MEDKB[diet.diet]) : null;
        if (diet && dietCard) {
          // 18/10: bảng cũ có thể cắt ngắn tên món ("nước lạnh" → "nước") — món người dùng hỏi đầy đủ hơn thì dùng cụm đầy đủ.
          const fpFull = diet.food ? foodPhrase(dq, dietCard) : null;
          const dFood = diet.food && fpFull && fpFull.length > normalizeVi(diet.food).length && ` ${fpFull} `.includes(` ${normalizeVi(diet.food)} `) ? foodDisplay(dq, fpFull) : diet.food;
          const mr = dFood ? renderMed(dietCard, "food", normalizeVi(foodSyn(dFood)), Date.now(), dFood) : renderMed(dietCard, "diet");
          return localReply(q, { role: "assistant", content: mr.text, local: true, quick: mr.quick, med: { id: dietCard.id, aspect: mr.aspect }, health: healthCtxOfDiet(diet.diet), diet: diet.diet, sx: inTalk ? lastA?.sx : undefined, ...(mr.partial ? { stuck: "kb_partial" as StuckKind } : {}) });
        }
        if (diet) return localReply(q, { role: "assistant", content: diet.text, local: true, health: healthCtxOfDiet(diet.diet), diet: diet.diet, sx: inTalk ? lastA?.sx : undefined });
        //   (đang tâm sự chuyện mất ngủ mà hỏi "có nên uống thuốc ngủ không" thì bài mất ngủ của mạch tâm sự có lời đáp riêng.)
        if (dg && !(dg.kind === "should" && rxHeart)) {
          topicHit("health");
          return localReply(q, drugMsg());
        }
        // 0) Câu hỏi kiến thức sức khoẻ ("uống cà phê nhiều có sao k", "ăn gì để đẹp da") — lib/lomiHealthFacts.
        const fact = alarmNow ? null : healthFact(q);
        if (fact) topicHit("health");
        if (fact) return localReply(q, { role: "assistant", content: fact, local: true, health: hCtx ?? {}, sx: inTalk ? lastA?.sx : undefined });
        // Đang nói chuyện sức khoẻ (không phải đang tâm sự) hoặc đã kể triệu chứng → đọc tin này như chi tiết sức khoẻ.
        const inHealth = (!!hCtx && !heartOn) || !!lastA?.sx?.length || lastA?.heart === "health";
        const th = heartThemeOf(q);
        // Cảm xúc đã kể trước đó (hoặc suy từ chủ đề đang tâm sự) để cộng dồn — vd đang kể lo âu rồi nói "tim đập nhanh nữa".
        const moodSeed = inTalk ? (lastA?.mood ?? THEME_MOOD[lastA?.heart ?? ""] ?? []) : [];
        //   (tự hỏi "liệu a có bị rối loạn lo âu không" là câu hỏi chẩn đoán → mạch tâm sự trả lời là Lomi không chẩn đoán, không đọc lại bảng cảm giác.)
        const mind0 = selfDxAsk(q) ? null : analyzeMind(q, moodSeed);
        // Chuyện cụ thể (vd công việc, người yêu) thì để thư viện tâm sự đáp — trừ khi kể từ 3 cảm giác trở lên.
        const psyTalk = heartOn && !inHealth && !!THEME_MOOD[lastA?.heart ?? ""];
        // (21/10: người dùng đã nói CHỈ MUỐN ĐƯỢC NGHE → không chen bảng phân tích cảm xúc / gợi ý — để mạch "chỉ nghe" đáp)
        // 07/11: đã kể chuyện được vài lượt ("công ty có thể cắt giảm nhân sự" → "nhưng a vẫn thấy áp lực") mà câu này chỉ nói thêm MỘT cảm giác
        //   → đó là một phần của câu chuyện đang kể: để mạch tâm sự đáp bám chuyện đó, không cộng dồn cảm giác cũ thành bảng "thường gặp khi… / nên tránh…".
        //   (tự câu này nêu từ hai cảm giác trở lên thì vẫn phân tích như cũ.)
        //   (08/11: chuyện CỤ THỂ đang kể — thất nghiệp — mà câu ngắn trỏ lại nó: "nó làm a mất ngủ luôn" → cũng là kể tiếp, ngay từ lượt sau câu mở đầu.)
        const pointsBack = heartOn && !!lastA?.heart && !GENERIC.has(lastA.heart) && lastA.heart !== "open" && !lastA.heart.startsWith("ev:") && q.split(/\s+/).length <= 10 && VN(/^(nó|chuyện đó|vụ đó|chuyện này|vụ này|cái đó|cái này)\b/).test(normalizeVi(q).trim());
        const midStory = heartOn && !inHealth && ((lastA?.heartDepth ?? 0) >= 2 || pointsBack) && !lastA?.mood?.length;
        const mind = mind0 && !lastA?.heartListen && (!midStory || !!analyzeMind(q, [])) && (!th || GENERIC.has(th) || PSY_THEMES.has(th) || mind0.mood.length >= 3 || psyTalk) ? mind0 : null;
        // "mệt mỏi, mất ngủ, áp lực quá" / "tim đập nhanh" khi đang kể chuyện lo âu là chuyện tâm lý, không phải bệnh cơ thể.
        const softBody = onlySoftSymptoms(q) || (psyTalk && onlyAnxietyBody(q));
        const askAdvice = VN(/\b(nên làm gì|làm sao|làm gì|phải làm sao|tư vấn|khuyên|nên ăn gì|nên uống gì|có sao không|có nguy hiểm không|cách nào|có cách|cho đỡ|đỡ hơn|hết đau|giảm đau|cần đi viện|cần đi khám|có nên đi khám|đi viện|đi khám|nguy hiểm|có sao)\b/).test(nq);
        // "hôm nay hơi mệt", "mất ngủ" nói bâng quơ (chưa nói chuyện sức khoẻ) → để phần tâm sự đáp ân cần hơn.
        //   (chỉ khi câu CÓ triệu chứng "mềm" — câu hỏi kiến thức không nêu triệu chứng nào như "Ho là do đâu?" thì vẫn để lớp sức khoẻ trả lời.)
        //   11/11 (kiểm toán Lovable, P0-6): "Tự nhiên tôi chóng mặt mỗi lần đứng dậy" KHÔNG phải nói bâng quơ — câu tả rõ lúc nào / kiểu gì bị
        //   (mỗi lần…, khi đứng dậy, tự nhiên, cứ… hoài) là đang kể triệu chứng → đưa kiến thức ngay (Kir 19/10), không "Lomi nghe nè".
        const sxDetail = !mind && !heartThemeOf(q) && VN(/\b(mỗi lần|mỗi khi|mỗi sáng|mỗi tối|tự nhiên|tự dưng|bỗng dưng|bỗng nhiên|đột nhiên|khi (đứng|ngồi|nằm|cúi|ăn|ngủ|đi|leo|thức|vừa)|lúc (đứng|ngồi|nằm|cúi|ăn|ngủ|đi|leo|thức)|sau khi|đứng dậy|ngồi dậy|\d+ (ngày|hôm|tuần|tháng) (nay|rồi)|mấy (ngày|hôm|tuần) (nay|rồi))\b/).test(nq);
        const casualSoft = !inHealth && onlySoftSymptoms(q) && !askAdvice && !sxDetail && (analyzeBody(q)?.sx.length ?? 0) > 0;
        // 09/10: câu gõ CÓ DẤU mà triệu chứng chỉ khớp nhờ một từ khác nghĩa bị bỏ dấu ("đi đá bóng" → "da bong" = da bong tróc)
        // thì không phải kể triệu chứng (chỉ xét khi chưa ở mạch sức khoẻ; lib/lomiFrame.symptomClash).
        //   (01/11: câu đã được Lomi viết lại — "sốt vậy có sao không" → "bị sốt có sao không" — thì đọc khung của CÂU ĐÃ VIẾT LẠI, không phải câu gốc)
        const frNow = rewroteRef.current && !en ? parseVi(q, { addr: loadMem(user.id).addr, partnerCtx }) : fr;
        const accentClash = !!frNow && !inHealth && !inTalk && symptomClash(q, frNow);
        const appAsk = !inHealth && appIntent(raw) && !!matchFaq(raw); // (05/12: "dùng app nền đen cho đỡ chói mắt, chỉnh chỗ nào")
        const body = (mind && softBody) || casualSoft || accentClash || appAsk ? null : analyzeBody(q, inTalk ? (lastA?.sx ?? []) : [], inHealth, (inHealth && askAdvice) || medAspectOf(q) === "care" || sxDetail);
        // 19/10: kể đúng MỘT triệu chứng mà kho có thẻ / góc nhìn có nguồn cho nó → gợi ý sẵn hai câu hỏi hữu ích nhất (mẹo, khi nào đi khám).
        const sx1 = body && body.sx.filter((id) => id !== "kid").length === 1 && !/^(⚠️|🚨)/u.test(body.text) ? body.sx.find((id) => id !== "kid")! : null;
        const sx1Label = sx1 ? symptomLabel(sx1) : undefined;
        const bodyQuick = sx1 && sx1Label && (symptomViewId(sx1) ?? findMedId(sx1Label)) ? [`Mẹo cho đỡ ${sx1Label}`, "Khi nào cần đi khám?"] : undefined;
        if (body) topicHit("health");
        else if (mind) topicHit("mind");
        // Người bệnh là NGƯỜI KHÁC ("con a bị sốt", "mẹ a đau lưng") → không nói "Bạn đang bị…".
        const patient = fr ? patientOf(fr, loadMem(user.id).addr) : null;
        // Triệu chứng của NGƯỜI KHÁC → nhớ luôn đang nói về ai (câu sau lược chủ ngữ vẫn là người đó) và mở mạch chuyện để hỏi tiếp cho đúng người.
        const hsBody = body ? healthSubjectOf(q, true) : null;
        const whoP = patient && fr?.subjectText && (fr.subject === "third" || fr.subject === "pet") ? { text: patient.charAt(0).toLowerCase() + patient.slice(1), kind: fr.subject } : undefined;
        // 11/10: đang theo chuyện ốm của một người khác ("con a sốt từ tối qua" → "39 độ") thì câu kể thêm lược chủ ngữ vẫn là về NGƯỜI ĐÓ —
        //   không viết "Lomi ghi nhận bạn đang có: sốt cao" (người sốt là đứa con, không phải người đang gõ).
        const carried = !patient && fr?.subject !== "self" && th0 && th0.kind === "care" && (th0.idle ?? 0) < 2 ? th0.who.text : null;
        // 19/10 (Kir: "ngta hỏi nghẹt mũi thì nêu ra hết mấy thứ về nghẹt mũi chứ k phải hỏi gì cũng nói chung chung có sốt k"):
        //   kể MỘT triệu chứng mà kho có thẻ CÓ NGUỒN về chính triệu chứng đó (lib/lomiSymptoms.symptomCard) → đưa luôn thẻ đó đủ phần
        //   (hay gặp trong bệnh nào / triệu chứng, mẹo chăm sóc, nên tránh, thuốc, khi nào đi khám, khi nào cấp cứu), không phát phiếu hỏi.
        //   Đã đưa thẻ ở lượt trước mà giờ kể thêm ("bị 15 năm rồi, khó chịu lắm, k kèm sốt") → nhận đúng chi tiết đó + khi nào cần đi khám,
        //   không đọc lại cả bài. Bé nhỏ / có dấu hiệu cấp cứu thì giữ lời đáp của mạch triệu chứng (có lưu ý riêng cho trẻ, cảnh báo 115).
        //   (trẻ em: thẻ người lớn không hợp — "bé bị sốt" giữ lời đáp có lưu ý riêng cho trẻ của mạch triệu chứng)
        const kidTalk = !!body?.sx.includes("kid") || VN(/\b(bé|em bé|con|cháu|trẻ|sơ sinh)\b/).test(` ${normalizeVi(raw)} `.replace(VN(/\b(con người|con gái|con trai lớn)\b/g), " ")) || (whoP ? VN(/\b(bé|con|cháu|trẻ)\b/).test(normalizeVi(whoP.text)) : false);
        // 19/10 (đợt 3): người dùng tự nêu TÊN một bệnh có thẻ ("a bị mề đay", "bị mụn rộp ở môi") → đưa đúng thẻ bệnh đó,
        //   không để bảng triệu chứng cũ đoán sang thứ khác ("nổi mẩn", "nổi mụn"). Có dấu hiệu cấp cứu thì vẫn để cảnh báo đi trước.
        const namedId = body && body.sx.length && !kidTalk && !/^(⚠️|🚨)/u.test(body.text) ? findMedId(q) : null;
        const sxCardId = namedId ?? (sx1 && !kidTalk ? symptomCard(sx1) : undefined);
        const sxCard = sxCardId ? await loadMedTopic(sxCardId) : null;
        // 20/11 (bộ 100 câu, #38 — "Thuốc colchicine có gây tiêu chảy hoặc ảnh hưởng đến cơ không?" từng ra "Bạn đang bị tiêu chảy"):
        //   câu hỏi một THUỐC có gây triệu chứng đó không là hỏi tác dụng phụ của thuốc — không đưa thẻ triệu chứng như thể người dùng đang bị.
        const drugSideAsk = !!(findDrug(raw) || findIndexedDrug(raw)) && VN(/\b(gây|tác dụng phụ|ảnh hưởng|bị .{0,12} không)\b/).test(` ${normalizeVi(raw)} `);
        if (body && sxCard && (sx1 || namedId) && !drugSideAsk) {
          const again = lastA?.med?.id === sxCard.id || (!!sx1 && !namedId && !!lastA?.sx?.includes(sx1) && lastA.sx.length === 1);
          // (23/10 QA V9: lượt trước vừa nói về bé / ông bà — "con a 8 tháng bị ho" → "ho nhiều về đêm" — thì vẫn là người đó, không "Bạn đang bị")
          const aboutW = !patient && !carried && fr?.subject !== "self" && lastA0?.about?.kind === "third" && /^(bé|con|ông|bà|mẹ|ba|bố|má|cha|ông nội|bà nội|ông ngoại|bà ngoại)$/u.test(lastA0.about.text) ? lastA0.about.text : null;
          const who = patient ?? (carried ? carried.charAt(0).toUpperCase() + carried.slice(1) : aboutW ? aboutW.charAt(0).toUpperCase() + aboutW.slice(1) : null);
          // (20/10 audit: tên bệnh lấy theo chữ người dùng gõ có thể dính "bị" — "a bị đau đầu" → "Anh đang bị **bị đau đầu**")
          const label = namedId ? ((nameAsTyped(q, sxCard.id) ?? medName(sxCard)).replace(VR(/^(?:đang |cũng |hay )?(?:bị|mắc)\s+/iu), "")) : symptomLabel(sx1!)!;
          const notes = detailNotes(q);
          let text: string;
          let aspect: string;
          // (vừa đính chính — "k, đau bụng kinh thôi" — thì nhận đúng lời đính chính của mạch triệu chứng)
          const fixLine = body.text.match(VR(/^À, Lomi hiểu rồi[^\n]*/u))?.[0];
          if (again) {
            const doc = renderMed(sxCard, "doctor");
            text = [[fixLine, ...notes].filter(Boolean).join("\n") || `Dạ, Lomi ghi nhận thêm về **${label}** nha.`, doc.text].join("\n\n");
            aspect = "doctor";
          } else {
            // 01/11: câu có hỏi rõ MỘT phần ("không ngủ được thì làm gì", "bị ho nên ăn gì") → trả đúng phần đó, không đọc cả thẻ
            const askA = medAspectOf(q);
            const ask1a = askA && askA !== "define" && askA !== "food" && askA !== "emergency" ? askA : null;
            // ("có sao không / có nguy hiểm không" → phần khi nào cần đi khám / cấp cứu, không phải diễn tiến)
            const ask1 = ask1a === "course" && VN(/\b(có sao|nguy hiểm|có sao hông|có sao ko)\b/).test(` ${normalizeVi(q)} `) ? "doctor" : ask1a;
            const ov = renderMed(sxCard, ask1 ?? "overview");
            const head = `${who ?? "Bạn"} đang bị **${label}** 🩺 ${ask1 ? "Về điều bạn hỏi nè:" : `Lomi gửi những điều cần biết về ${label} nha:`}`;
            const bodyText = withRedFlags(sxCard, q, withGroupNote(sxCard, q, ov.text.replace(VR(/(^|\n\n)Về \*\*[^*\n]+\*\*, Lomi có kiến thức đã kiểm chứng như sau:\n\n/u), "$1")));
            // (thẻ không có phần cấp cứu mà triệu chứng không phải loại nhẹ ở mũi → giữ dòng nhắc 115 như mạch triệu chứng vẫn có)
            const red115 = !sxCard.emergency.length && !["stuffy", "runny", "sneeze"].includes(sx1 ?? "") ? "⚠️ Đau dữ dội đột ngột, khó thở, đau ngực, lơ mơ hay yếu tay chân thì gọi **115** ngay." : "";
            text = [fixLine ?? head, ...notes, bodyText, red115].filter(Boolean).join("\n\n");
            aspect = ask1 ?? "overview";
          }
          topicHit("health");
          return localReply(q, {
            role: "assistant",
            content: text,
            local: true,
            quick: renderMed(sxCard, aspect === "doctor" ? "doctor" : "overview").quick,
            med: { id: sxCard.id, aspect },
            health: hCtx ?? { subject: `kb:${sxCard.id}`, label },
            sx: body.sx,
            mood: inTalk ? lastA?.mood : undefined,
            ...(whoP ? { about: whoP, ...(th0 ? {} : { thread: storyOpenSymptom(whoP, raw) }) } : {}),
          });
        }
        if (body)
          return localReply(q, {
            role: "assistant",
            content: patient ? body.text.replace(VR(/^Bạn đang bị/u), `${patient} đang bị`).replace(VR(/Lomi ghi nhận bạn đang có/u), `Lomi ghi nhận ${patient.charAt(0).toLowerCase() + patient.slice(1)} đang có`) : carried ? body.text.replace(VR(/^Bạn đang bị/u), `${carried.charAt(0).toUpperCase() + carried.slice(1)} đang bị`).replace(VR(/Lomi ghi nhận bạn đang có/u), `Lomi ghi nhận ${carried} đang có`) : body.text,
            local: true,
            quick: bodyQuick,
            // Câu kể triệu chứng có nêu tên bệnh ("mẹ a bị cao huyết áp") → nhớ luôn bệnh đó để câu sau "nên kiêng gì?" trả lời được ngay.
            health: hCtx ?? (hsBody ? { subject: hsBody.subject, label: hsBody.label, diet: hsBody.diet, cond: hsBody.cond } : {}),
            sx: body.sx,
            mood: inTalk ? lastA?.mood : undefined,
            ...(whoP ? { about: whoP, ...(th0 ? {} : { thread: storyOpenSymptom(whoP, raw) }) } : {}),
          });
        if (mind)
          return localReply(q, {
            role: "assistant",
            content: mind.text,
            local: true,
            heart: heartOn && lastA?.heart !== "open" && lastA?.heart !== "health" ? lastA!.heart : "sad",
            heartDepth: depth,
            mood: mind.mood,
            sx: inTalk ? lastA?.sx : undefined,
            health: hCtx,
          });
        // 0c) CẢM XÚC + sức khoẻ ("a lo quá vì bệnh này", "a buồn vì bệnh gout", "a lo vì bị gout") → lúc này mới mở mạch tâm sự,
        //     và vẫn nhớ bệnh đang nói để hỏi lại kiến thức là có ngay. Đang tâm sự sẵn rồi thì mạch tâm sự (mục f) tự lo.
        const hsNow = healthSubjectOf(q, !!hCtx);
        // (20/10 audit: "a đang kể chuyện buồn, KHÔNG hỏi về sức khỏe" — chữ "sức khỏe" bị chối thì không mở mạch sức khoẻ)
        if (!heartOn && healthFeeling(raw) && (hsNow || hCtx || VN(/\b(bệnh|sức khoẻ|ốm|khám)\b/).test(normalizeVi(dropNegated(q))))) {
          const hh = heartStart(q, false) ?? heartStart("lo về sức khoẻ", false);
          const ctx: HealthCtx = hsNow ? { subject: hsNow.subject, label: hsNow.label, diet: hsNow.diet, cond: hsNow.cond } : (hCtx ?? {});
          if (hh) {
            topicHit("mind");
            const back = ctx.label ? `\n\nCòn về **${ctx.label}**, khi nào muốn biết nên làm gì hay ăn uống kiêng gì thì cứ hỏi Lomi nha 🩺` : "";
            return localReply(q, { ...heartMsg({ ...hh, text: hh.text + back }, 1), sx: lastA?.sx, health: ctx });
          }
        }
        // 0d) Chỉ NHẮC tên một bệnh ("a hỏi về bệnh gout", "bệnh gút á", "a bị gout") → vẫn là chuyện sức khoẻ: hỏi muốn biết phần nào.
        //     Đang tâm sự chuyện khác (buồn, lo…) thì một lần nhắc tên bệnh chưa phải là hỏi kiến thức — để mạch tâm sự đáp, chỉ ghi nhớ bệnh đó.
        const hm = !heartOn || lastA?.heart === "health" || VN(/\b(hỏi về|tư vấn về|nói về)\b/).test(nq) ? healthTopicReply(q, hCtx, "menu") : null;
        if (hm) topicHit("health");
        if (hm) return localReply(q, { role: "assistant", content: hm.text, local: true, quick: hm.quick, health: hm.health, sx: inTalk ? lastA?.sx : undefined });
      }
      // f) Đang tâm sự → hiểu tin này là kể tiếp (trừ khi rõ ràng hỏi cách dùng app / tìm quán).
      // Chỉ nhường cho tìm quán khi người dùng hỏi tìm RÕ RÀNG (vd "quán nào gần đây", "ăn gì giờ").
      const wantSearch = !!detectSearch(q) && VN(/\b(tìm|kiếm|gợi ý|ăn gì|uống gì|ở đâu|gần đây|gần mình|quán nào|đi đâu|chỗ nào)\b/).test(normalizeVi(q));
      //    08/10: chỉ khi đang TÂM SỰ thật (heartOn). Mạch sức khoẻ không còn đi vào đây — trước đó "a hỏi về bệnh gout" sau một câu
      //    trả lời sức khoẻ bị đáp "Chuyện này làm anh bận lòng nhiều không?".
      //    20/10 (audit): câu HỎI về app rõ ràng ("thôi, 1 ngày quẹt được mấy lần") là đổi chủ đề — thoát mạch tâm sự (trước đây chỉ nhận
      //    câu có "?" / "bao nhiêu"…, nên Lomi đáp "chưa bắt chắc ý anh").
      //    08/11: ý rõ ràng là CHỦ ĐỀ MỚI (đổi chủ đề, học tiếng Anh, cách dùng app, nhờ tính tiền, hỏi sức khoẻ) → thoát mạch tâm sự,
      //    để lớp đúng chủ đề đáp; lịch sử + trạng thái tâm sự của các tin cũ vẫn còn, "quay lại chuyện lúc nãy" (lớp quay lại chủ đề cũ) vẫn nối lại được.
      const leaveK = en ? null : leaveHeart(q);
      const leave = heartOn ? leaveK : null;
      if (!en && !gateSkip) {
        // Nhờ tính lương / tiền mà chưa đưa con số → nói thật Lomi chỉ tính được phép tính đơn giản (lib/lomiExtras.mathReply), chỉ cách gõ.
        if (leaveK === "calc" && !/\d/.test(q))
          return localReply(q, { role: "assistant", content: "Lomi tính được phép tính đơn giản thôi nha 🧮 Bạn gõ thẳng từng phép, ví dụ “26 x 350000” (số ngày công × lương một ngày) hay “8500000 - 500000” (trừ một khoản), Lomi ra kết quả liền.\n\nCòn lương thực nhận sau thuế, bảo hiểm thì bạn xem bảng lương hoặc hỏi phòng nhân sự cho chính xác nha.", local: true });
        if (leave === "explicit")
          return localReply(q, { role: "assistant", content: "Okie, mình đổi chuyện nha 😊 Bạn muốn nói về gì nè? Lúc nào muốn quay lại chuyện lúc nãy thì cứ nói Lomi.", local: true });
        const enMini = englishMiniReply(q);
        if (enMini) return localReply(q, { role: "assistant", content: enMini, local: true });
      }
      if (heartOn && lastA?.heart && !en && !gateSkip && !wantSearch && !leave && !((looksLikeQuestion(q) || isAskLike(q)) && isAppish(q) && matchFaq(q))) {
        const depth = (lastA.heartDepth ?? 0) + 1;
        //   (đang kể chuyện cãi nhau mà hỏi "nhắn gì cho vợ giờ" → đã biết hoàn cảnh là vừa cãi nhau: soạn câu nhắn hợp cảnh đó.)
        const relSeed = !lastA.rel && lastA.heart === "fight" && VN(/\b(nhắn|gọi điện|mở lời|liên lạc|viết)\b/).test(normalizeVi(raw)) && relationSubject(q) ? `${relationSubject(q)}|after_fight|fight` : undefined;
        const rel = relationReply(q, lastA.rel ?? relSeed);
        if (rel) return localReply(q, { ...heartMsg(rel, depth, lastA), rel: rel.rel });
        // Trong lúc tâm sự có nhắc tên một bệnh ("tại bệnh gout đó") → vẫn là tâm sự, nhưng nhớ bệnh đó để lát hỏi kiến thức là có ngay.
        const hsHeart = healthSubjectOf(q, !!hCtx);
        const keepH: Msg = hsHeart ? { ...lastA, health: { subject: hsHeart.subject, label: hsHeart.label, diet: hsHeart.diet, cond: hsHeart.cond } } : lastA;
        // 08/10: đang kể một chuyện ĐỜI THƯỜNG vui (vừa có tin vui, đi chơi…) mà kể tiếp một ý vui ("sếp khen nữa") → mừng cùng,
        // không đọc chữ "sếp", "gia đình" thành chuyện áp lực để an ủi.
        // 10/10 — điều lớp hội thoại biết về lượt này, để câu "kể tiếp" BÁM NỘI DUNG vừa nghe (lib/lomiHeart.follow) thay vì xoay vòng
        // mấy câu "kể thêm đi": mẩu nhắc lại, các mẩu đã kể trong mạch này, mấy tin Lomi vừa nói (để không lặp), đang nói về ai.
        const addrH = loadMem(user.id).addr;
        const say = (x: string) => (addrH && addrH !== "bạn" ? speak(x, addrH) : x);
        const told: string[] = [];
        for (let i = msgs.length - 1; i >= 1 && told.length < 3; i--) {
          const m = msgs[i];
          if (m.role !== "user") continue;
          // Chỉ tính các mẩu KỂ THÊM cho đúng chuyện đang nói: tin Lomi trước và sau nó cùng một chủ đề (câu mở đầu / câu đổi chuyện thì không).
          //   (07/11: mở bằng một cảm xúc chung — "a đang lo quá", "dạo này a buồn" — rồi kể ra chuyện cụ thể vẫn là CÙNG một câu chuyện.)
          const hPrev = msgs[i - 1]?.heart;
          if (msgs[i - 1]?.role !== "assistant" || !hPrev || (hPrev !== msgs[i + 1]?.heart && !(GENERIC.has(hPrev) || hPrev === "open"))) break;
          const mm = mirrorText(parseVi(m.raw ?? m.content, { addr: addrH }), addrH, 7);
          if (mm) told.unshift(mm);
        }
        const mNow = mirrorText(fr1, addrH, 12);
        const hx: HeartCtx = {
          mirror: mNow,
          val: fr1?.pred && fr1.conf >= 0.6 ? fr1.pred.val : 0,
          recent: msgs.filter((m) => m.role === "assistant").slice(-8).reverse().map((m) => m.content),
          details: mNow && mNow.split(" ").length <= 7 ? [...told, mNow] : told,
          third: !!fr1 && fr1.conf >= 0.6 && (fr1.subject === "third" || fr1.subject === "pet") && fr1.subjectCls !== "partner" && fr1.subjectCls !== "boss",
          person: lastA.rel?.split("|")[0],
          ask: !!fr1 && (fr1.act === "question" || fr1.act === "request"),
          neg: !!fr1 && fr1.neg,
          self: !!fr1 && fr1.subject === "self",
          clause: isClause(fr1),
          say,
        };
        //   (câu kể trúng một ý chuyện đó có sẵn lời đáp riêng — đang chán mà nói "ở nhà hoài" — thì để heartContinue đáp đúng ý đó.)
        const evFollow = lastA.heart.startsWith("ev:") && !!eventById(lastA.heart.slice(3))?.follow.some(([re]) => re.test(` ${normalizeVi(q)} `));
        if (lastA.heart.startsWith("ev:") && isUpbeat(raw) && q.split(/\s+/).length <= 8 && !evFollow) {
          // Chuyện vui thì mừng cùng; chuyện không vui (kẹt xe, mắc mưa…) thì nhắc lại đúng điều vừa kể với giọng chia sẻ, không "😄 À à".
          if (eventById(lastA.heart.slice(3))?.good) {
            const tc = talkContinue(raw, depth);
            return localReply(q, { role: "assistant", content: tc.text, local: true, heart: lastA.heart, heartDepth: depth, story: lastA.story, health: lastA.health });
          }
          return localReply(q, heartMsg(heartFollow(q, lastA.heart, !!lastA.heartListen, depth, lastA.content, lastA.story, hx), depth, keepH));
        }
        const hc = heartContinue(q, lastA.heart, !!lastA.heartListen, depth, lastA.content, lastA.story, hx);
        // Vẫn đang nói đúng chuyện với người đó ("người ấy im lặng" → "2 ngày rồi") thì nhớ tiếp là đang nói về ai.
        return localReply(q, { ...heartMsg(hc, depth, keepH), ...(lastA.rel && hc.theme === lastA.heart && !hc.end ? { rel: lastA.rel.replace(VR(/(\||,)offer\b/), "") } : {}), ...(lastA.harm && !hc.end ? { harm: lastA.harm } : {}) });
      }
    }
    // 1) Câu hỏi thường gặp → trả lời tại chỗ (miễn phí).
    //    Riêng câu hỏi chuyện kinh doanh (vd "làm sao giữ khách quen cho spa") thì ưu tiên tư vấn kinh
    //    doanh (1b), trừ khi FAQ khớp đúng câu hỏi về CÁCH DÙNG app (nhận/đăng ưu đãi, tạo doanh nghiệp…).
    // 0b) Chào hỏi, cảm ơn, tạm biệt… → đáp lại tự nhiên.
    // 0c) Tìm chỗ / ưu đãi THẬT trong app, "hôm nay ăn gì?" (đổi món → bốc chỗ khác, không trùng chỗ cũ).
    // 21/10 (QA Q31/Q39): "a đang tính mở quán cà phê", "muốn mở tiệm nail" là chuyện KINH DOANH, không phải đi tìm quán / món;
    //   "có gì vui kể anh nghe đi" (Q6) là muốn nghe chuyện, không phải tìm chỗ đi chơi.
    const bizOpening = looksLikeBizQuestion(q) && detectBizTopic(q) === "opening";
    const tellMe = VN(/\bkể (cho )?(anh|a|em|e|mình|tôi|tui|chị|c|tớ|t) nghe\b/).test(` ${normalizeVi(q)} `);
    // 23/10 (QA V8): "app có chỗ nào tìm việc làm không" là hỏi TÍNH NĂNG của app (Quẹt → Công việc), không phải đi tìm quán.
    const rawAll = rawRef.current ?? raw; // (câu gõ nguyên văn — "…, LỌC ĐƯỢC KHÔNG?" có thể đã bị tách sang ý sau)
    const mfS = matchFaq(q) ?? matchFaq(raw) ?? matchFaq(rawAll);
    // 05/12 chiều (bộ GPT-3301–3600): "Muốn tìm quán đang mở cửa gần đây, LỌC ĐƯỢC KHÔNG?", "Có BẢN ĐỒ để xem quán nằm ở đoạn đường nào không?",
    //   "Có cách nào GHIM quán cà phê lên đầu danh sách" — hỏi tính năng tìm kiếm của app, không phải nhờ tìm quán
    const appFeat = (VN(/\b(app|ứng dụng|trên đây|trong đây)\b/).test(` ${normalizeVi(rawAll)} `) && !!mfS) ||
      (!!mfS && ["search", "nearby", "openhours", "nofav"].includes(mfS.id) && VN(/\b(lọc (được|theo|quán|ra)|có bản đồ|bản đồ để|phân loại|danh mục|thuộc (mục|loại)|ghim|lên đầu danh sách|lưu (lại|riêng)|có cách nào|có chức năng|có tính năng|có mục)\b/).test(` ${normalizeVi(rawAll)} `));
    if (!forceAi && !en && !gateSkip && !bizOpening && !tellMe && !appFeat) {
      const it = detectSearch(q);
      // "Hôm nay ăn gì / uống gì" → gợi ý món trước (chọn món rồi mới tìm quán).
      if (it && (it.mode === "eat" || it.mode === "drink") && !offSenseWords(raw, "life").length && !detectDish(q) && !illMeal(q) && !nutrientOf(q)) return replyDishes(q, it.mode === "drink");
      // Hỏi thẳng một món ("quán phở nào ngon", "muốn ăn lẩu") → tìm quán có món đó luôn.
      if (it && it.mode !== "go") {
        const d = detectDish(q);
        if (d) return replyDishShops(q, d.id);
      }
      if (it) {
        const prevIds = lastA?.search?.mode === it.mode ? (lastA.places ?? []).map((p) => p.id) : [];
        const intent = it.mode !== "find" && lastA?.search && lastA.search.mode !== "find" && VN(/đổi|khác|lại/).test(normalizeVi(q)) ? lastA.search : it;
        setBusy(true);
        const shown = shownRef.current;
        let res;
        try {
          res = await runSearch(intent, prevIds);
        } finally {
          setBusy(false);
        }
        shownRef.current = shown;
        const sadS = VN(/\b(buồn(?! miệng| mồm| ngủ| cười)|chán|tủi|stress|áp lực|mệt mỏi|cô đơn|thất tình|chia tay|tâm trạng)\b/).test(` ${normalizeVi(raw)} `.replace(VN(/\b(đi (đâu )?chơi|đi dạo|đi đâu)( \S+){0,4} (cho )?(đỡ|bớt|khỏi|hết) (buồn|chán)\b/g), " "));
        return localReply(q, { role: "assistant", content: sadS && res.places?.length ? `Buồn thì kiếm gì ngon ăn cho ấm bụng cũng là một cách tự thương mình nè 🫂 Ăn xong mà vẫn còn nặng lòng thì kể Lomi nghe nha.\n\n${res.text}` : res.text, local: true, places: res.places, search: intent, searchAsk: res.askArea, quick: sadS ? ["Tâm sự với Lomi", ...(res.quick ?? [])].slice(0, 3) : res.quick });
      }
    }
    if (!forceAi) {
      // Bắt đầu tâm sự ("tâm sự với mình nha", "cãi nhau với người yêu mệt quá"…) — trước chuyện phiếm.
      // Người dùng vừa kể hoàn cảnh để Lomi nhớ (vd "mình đang thất nghiệp") thì để phần dưới đáp.
      if (!en && !gateSkip && !memLearn?.newSits.length) {
        const sl0 = senseState(raw, ["sleepy"]);
        if (sl0) return localReply(q, { role: "assistant", content: sl0.text, local: true, quick: sl0.quick, talk: (convo?.talk ?? 0) + 1, sense: true });
        // Đang nói chuyện sức khoẻ mà câu không có tín hiệu cảm xúc → không mở mạch tâm sự (để phần "chưa biết" bên dưới nói thật).
        //   (11/11: câu khớp hẳn một chủ đề tâm sự — "không biết mình đang cố gắng vì điều gì nữa" — vẫn mở tâm sự dù lượt trước nói chuyện thuốc)
        const calmHealth = !!hCtx && !heartOn && !healthFeeling(raw) && !(heartThemeOf(q) && !findMedId(q) && !findIndexedDrug(q) && !findDrug(q));
        const rel = calmHealth ? null : relationReply(q);
        if (rel) topicHit("love");
        if (rel) return localReply(q, { ...heartMsg(rel, 1), rel: rel.rel });
        // 08/10: Lomi đang nghe kể chuyện vui ("a đang tính đi Nha Trang" → "đi với gia đình") thì một chữ "gia đình", "sếp"
        // không biến câu kể thành tâm sự chuyện buồn — chỉ mở mạch tâm sự khi câu có dấu hiệu buồn / mệt / hỏi xin lời khuyên.
        const casual = (!!convo?.talk && isUpbeat(raw)) || calmHealth;
        // 18/11 (G09-050): câu nói Ý ĐỊNH dùng một phần của app ("Ba mình muốn gọi ô tô bằng mục Đưa đón iLomi", "Mẹ mình muốn nhận ưu đãi trên
        //   iLomi") cũng là hỏi app như câu hỏi — trừ khi có chữ cảm xúc (khi đó là tâm sự có nhắc tới app).
        const appWant = isAppish(q) && VN(/\b(muốn|định|tính|cần|đang tìm cách|chỉ cách|hướng dẫn) (\S+ ){0,2}(gọi|đặt|nhận|đăng ký|đăng|tạo|dùng|xài|mở|cài|làm|thêm|đổi)\b/).test(` ${normalizeVi(q)} `) && !VN(/\b(buồn|lo|mệt|giận|khóc|tủi|cãi|chán|sợ|stress|áp lực|thất vọng|bực)\b/).test(` ${normalizeVi(q)} `);
        // (03/12: "tiệm được khen nhiều mà khách mới vẫn lèo tèo" — chuyện làm ăn có vế "mà / nhưng" là đang hỏi, không phải tin vui để mừng)
        const bizBut = bizAct(raw) && VN(/\b(mà|nhưng|vẫn)\b/).test(` ${normalizeVi(raw)} `);
        // 05/12 chiều (bộ GPT-3601–4030): câu than CƠ THỂ ("đổi kem dưỡng, da mặt nóng rát và bong từng mảng", "đau vùng chậu trước kỳ kinh",
        //   "bụng to dần, chân phù") không có chữ cảm xúc → không mở mạch tâm sự ("Lomi rất tiếc về sự mất mát", "Chuyện gia đình là chuyện khó nói")
        const h = casual || bizBut ? null : heartStartB(q, (looksLikeQuestion(q) || appWant) && isAppish(q) && !!matchFaq(q));
        if (h) topicHit(LOVE_KEYS.has(h.theme) ? "love" : PSY_THEMES.has(h.theme) ? "mind" : "heart");
        if (h) return localReply(q, heartMsg(h, 1));
      }
      // 10/10: người dùng vừa kể một hoàn cảnh ĐÁNG TÂM SỰ ("a chia tay rồi") — lần đầu Lomi đáp bằng câu ghi nhớ hoàn cảnh, nhưng câu sau
      // ("3 năm", "cô ấy có người khác") vẫn là kể tiếp chuyện đó → mở luôn mạch tâm sự đúng chủ đề thay vì coi câu sau là câu độc lập.
      const sitTheme = !en && !heartOn && memLearn?.newSits.length ? heartThemeOf(q) : undefined;
      const sitHeart: Partial<Msg> = sitTheme && !GENERIC.has(sitTheme) ? { heart: sitTheme, heartDepth: 1, story: raw.length <= 90 ? raw : undefined } : {};
      // (03/12: câu hỏi làm ăn có chữ "quá tải", "mệt"… — "bán chạy nhưng không biết mở rộng sao cho khỏi quá tải" — không phải lời than để vỗ về)
      const cc = bizAct(raw) && (isAskLike(raw) || VN(/\b(không biết|làm sao|thế nào|sao cho)\b/).test(` ${normalizeVi(raw)} `)) ? null : chitChat(q, lang, displayName(loadMem(user.id), profile?.full_name), raw);
      if (cc)
        return localReply(q, {
          role: "assistant",
          content: cc.text,
          local: true,
          quick: cc.quick,
          ...keepHealth,
          ...sitHeart,
        });
      // Người dùng vừa kể hoàn cảnh ("mình đang thất nghiệp") → Lomi đáp lại và nhớ.
      const ns = memLearn?.newSits[0];
      // (01/11: câu HỎI có nhắc hoàn cảnh — "sốt vậy có sao không" — là hỏi kiến thức, không phải kể hoàn cảnh để Lomi ghi nhớ)
      if (ns && !en && q.split(/\s+/).length <= 14 && !matchFaq(q) && !(ns === "sick" && qtypeOf(q))) {
        const sr = SIT_REPLY[ns];
        return localReply(q, { role: "assistant", content: sr.text, local: true, quick: sr.quick, ...sitHeart });
      }
    }
    // Hiểu ý định đời thường (01/10, lib/lomiUnderstand): mở lời, báo lỗi app, không thấy nút, chưa hiểu,
    // câu cụt "cái này?", rủ đi chơi… — dùng ngữ cảnh tin Lomi vừa nói, không bắt người dùng nói lại.
    // 11/10: "Nói hoài không nghe.", "dặn mấy lần mà chẳng chịu làm" — than về MỘT NGƯỜI không chịu nghe (chưa nói là ai) → hỏi là ai,
    //        câu đáp kế tiếp chỉ nêu người ("con a á") được hiểu là câu trả lời (xem ô "không chịu nghe vậy" ở đầu send()).
    if (!forceAi && !en && !lastA?.heart && !hCtx && raw.split(/\s+/).length <= 10 && VR(/^(?:(?:a|anh|e|em|c|chị|mình|tui|tôi)\s+)?(?:nói|dặn|nhắc|bảo|kêu|khuyên)(?:\s+\S+){0,3}?\s+(?:hoài|mãi|suốt|bao nhiêu lần|mấy lần|nhiều lần|rồi)(?:\s+(?:mà|vẫn|cũng))*\s+(?:không|chẳng|chả|hổng|ko|k)\s+(?:chịu\s+)?(?:nghe|làm|sửa|đổi|hiểu|bỏ)/iu).test(raw.trim()))
      return localReply(q, { role: "assistant", content: "Nói hoài mà không được nghe thì bực thật 😤 Ai mà không chịu nghe vậy bạn — con, người nhà hay ai ở chỗ làm?", local: true, talk: (convo?.talk ?? 0) + 1 });
    if (!forceAi && !en) {
      const prevUser = [...msgs].reverse().find((m) => m.role === "user")?.content;
      const u = understand(q, raw, { lastText: lastA?.content, faqId: lastA?.faqId, issue: lastA?.issue, lastUser: prevUser }, matchFaq(q)?.id);
      if (u) return localReply(q, { role: "assistant", content: u.text, local: true, quick: u.quick, issue: u.issue });
      // Gate: filler / câu mơ hồ không có ngữ cảnh mà không luồng nào hiểu → hỏi lại, không đoán bừa.
      if (gateSkip === "filler" || gateSkip === "followup_nocontext") return localReply(q, { role: "assistant", content: GATE_ASK_BACK, local: true });
    }
    // 08/10: câu KỂ về mình, không có dáng câu hỏi và không nói gì về app ("a đang tính đi Nha Trang", "a đang chán") → đáp như
    // người nghe TRƯỚC khi dò câu hỏi thường gặp. Bỏ dấu thì "đang"/"đăng", "chán"/"chặn" trùng nhau nên phần dò FAQ dễ bắt nhầm.
    if (!forceAi && !en && !isAppish(q) && !looksLikeQuestion(q) && !lastA?.faqId && !looksLikeBizQuestion(q)) {
      const ss = bodyOnlyNow(raw) ? null : senseState(raw);
      if (ss && ss.intent !== "state:biz_state") return localReply(q, { role: "assistant", content: ss.text, local: true, quick: ss.quick, talk: (convo?.talk ?? 0) + 1, sense: true });
    }
    // Câu hỏi nối sau câu trả lời về app ("còn … thì sao", "1 ngày quẹt đc mấy lần") → hiểu theo câu trước.
    // Câu cụt ("hết hạn rồi thì sao", "tối đa mấy người") → ưu tiên hiểu theo câu hỏi vừa rồi.
    // 31/10 (danh sách ChatGPT lần 4): câu nối trong mạch hỏi về app ("chặn ở đâu?", "đợi 10 phút rồi", "không thấy mail") → đúng câu
    //   hỏi thường gặp / lời đáp riêng (lib/lomiFollow.appFollow) thay vì dò lại cả bảng.
    if (!forceAi && !en) {
      const recentFaq = msgs.filter((m) => m.role === "assistant").slice(-3).map((m) => m.faqId).filter(Boolean) as string[];
      const af = appFollow(raw, lastA?.faqId, recentFaq);
      if (af && (af.text || af.faqId)) {
        const ff = af.faqId ? faqById(af.faqId) : undefined;
        // vừa nói đúng câu này rồi → không lặp lại nguyên văn; chỉ đường liên hệ Ban quản trị
        const again = !!lastA && (lastA.content.slice(0, 50) === (af.text ?? ff?.a.vi ?? "").slice(0, 50));
        if (again) return localReply(q, { role: "assistant", content: "Dạ, vẫn như Lomi vừa chỉ ở trên nha 👆 Nếu làm theo rồi mà vẫn chưa được, bạn nhắn Ban quản trị (Hồ sơ → ⋯ → Trợ giúp & Liên hệ) kèm ảnh chụp màn hình để được hỗ trợ trực tiếp nha.", local: true, faqId: af.faqId });
        if (!af.text && ff) return answerFaq(ff, q);
        return localReply(q, { role: "assistant", content: af.text!, local: true, faqId: af.faqId, quick: ff ? relatedFaqs(ff, 2).map((x) => x.q.vi) : undefined });
      }
    }
    const cut = !!lastA?.faqId && (q.split(/\s+/).length <= 6 || VN(/\b(thì sao|còn|nữa|vậy)\b/).test(normalizeVi(q)));
    const fu = !forceAi && lastA?.faqId ? matchFaqFollowUp(q, lastA.faqId, lastA.quick) : null;
    // 11/10: đang kể triệu chứng mà nói thêm một mẩu chi tiết ("nhất là lúc đứng dậy") → không đem đi dò câu hỏi về app
    //        (bỏ dấu thì "đứng dậy", "lúc"… trùng chữ với câu hỏi về mã ưu đãi).
    const healthDetail = !forceAi && !en && !!keepHealth.health && !!lastA?.sx?.length && !looksLikeQuestion(q) && !isAppish(q) && q.split(/\s+/).length <= 8;
    // 31/10 (danh sách ChatGPT lần 4): đang nói sức khoẻ / thuốc mà câu nối không nhắc gì tới app ("tui uống mỗi ngày", "có cần bỏ hẳn không?",
    //   "làm mỗi ngày được chứ?") → không đem đi dò câu hỏi về app (trước đây ra "10 lượt quẹt/ngày", "iLomi dành cho người từ 18 tuổi").
    const healthCtxNotApp = !forceAi && !en && (!!lastA?.med || !!lastA?.drug || (!!hCtx && !!lastA?.health)) && !lastA?.faqId && !isAppish(q);
    // 18/11 (G09-056): "chị cần chuẩn bị gì" ngay sau câu trả lời "Muốn làm tài xế thì đăng ký sao?" — câu hỏi CHUNG (không nêu thứ gì mới)
    //   là hỏi tiếp đúng việc vừa nói, không đem đi dò câu khác (trước nhảy sang "Đăng ký tài khoản").
    const prepAsk = !forceAi && !en && !!lastA?.faqId && q.split(/\s+/).length <= 7 && VN(/^(\S+ )?(thì |vậy |rồi )?(cần|phải|nên)( chuẩn bị| có| làm| mang)? (gì|những gì|các gì|giấy tờ gì)( (vậy|ạ|nhỉ|nha|không|ko|đây|ta|hả|nữa|thêm))*$/).test(normalizeVi(q).trim());
    if (prepAsk) {
      const pa = faqById(lastA!.faqId!);
      if (pa) return localReply(q, { role: "assistant", content: `Như Lomi vừa nói ở trên nè: ${pa.a.vi}`, local: true, faqId: pa.id, quick: lastA!.quick });
    }
    // 18/11: câu nối cụt mà câu trả lời vừa rồi ĐÃ nói đúng ý đó ("cần bằng lái không" sau bài đăng ký tài xế: "…có thể thêm ảnh xe và
    //   bằng lái") → chỉ lại câu đó, trước khi đoán sang một câu hỏi đáp khác chỉ khớp lỏng (trước nhảy sang "Đăng ký tài khoản").
    if (!forceAi && !en && cut && lastA?.faqId && !healthDetail && !healthCtxNotApp && !matchFaq(q)) {
      const back0 = answerFromPrev(q, lastA.content);
      if (back0) return localReply(q, { role: "assistant", content: `Như Lomi vừa nói ở trên nè: ${back0}`, local: true, faqId: lastA.faqId, quick: lastA.quick });
    }
    const faq = forceAi || healthDetail || healthCtxNotApp || storyNotApp(q) ? null : cut ? (fu ?? matchFaq(q)) : (matchFaq(q) ?? fu);
    // Ý hỏi đã có sẵn trong câu trả lời vừa rồi → chỉ lại đúng câu đó.
    // 18/11 (G06-015): "Nó chứa tối đa bao nhiêu người?" (7 chữ) — câu hỏi SỐ LƯỢNG / kèm con số nối ngay sau một câu trả lời về app
    //   cũng được soi lại câu trả lời đó (trước chỉ soi khi câu nối ≤ 6 chữ). Soi cả bản đầy đủ của câu hỏi đáp.
    const qtyFollow = !!lastA?.faqId && q.split(/\s+/).length <= 12 && (VN(/\b(mấy|bao nhiêu|tối đa|tối thiểu|bao lâu)\b/).test(` ${normalizeVi(q)} `) || /(?:^|\s)\d{1,5}(?:\s|$)/.test(q));
    if (!faq && (cut || qtyFollow) && lastA && !en) {
      const back = answerFromPrev(q, lastA.content) ?? (lastA.faqId ? answerFromPrev(q, faqById(lastA.faqId)?.a.vi ?? "") : null);
      if (back) return localReply(q, { role: "assistant", content: `Như Lomi vừa nói ở trên nè: ${back}`, local: true, faqId: lastA.faqId, quick: lastA.quick });
    }
    // 21/10 (QA Q37): chọn màu logo (kèm màu vừa nói thích ở câu trước).
    if (!forceAi && !en) {
      const lc = logoColorText(q, [...msgs].reverse().find((m) => m.role === "user")?.content ?? "");
      if (lc) return localReply(q, { role: "assistant", content: lc, local: true });
    }
    const bizQ = !forceAi && looksLikeBizQuestion(q) && !(analyzeBody(q)?.sx.length);
    // Câu hỏi xin LỜI KHUYÊN kinh doanh (giữ khách, hút khách lúc vắng, giá, khai trương, dịp lễ, bài đăng)
    // thì để tư vấn kinh doanh trả lời — trừ FAQ về cách dùng app rõ ràng (APP_HOWTO_FAQ).
    const advisory = bizQ && ["loyal", "slow", "newcust", "price", "opening", "holiday", "post", "offer"].includes(detectBizTopic(q) ?? "");
    // 02/12 (B6): câu nối là chuyện KINH DOANH của người nói ("mình bán quần áo online" → "làm sao để tăng đơn") mà không nhắc app →
    //   không trả lời bằng hướng dẫn app (từng ra "Tạo hồ sơ doanh nghiệp"); để lớp kinh doanh / cửa ra lo.
    const bizNotApp = bizAct(rawRef.current ?? q) && !appIntent(rawRef.current ?? q) && !/\b(app|ilomi|ứng dụng)\b/iu.test(rawRef.current ?? q);
    if (faq && (!advisory || APP_HOWTO_FAQ.has(faq.id)) && !bizNotApp) {
      // Lomi vừa bí câu trước, giờ người dùng chọn gợi ý / hỏi lại trúng → ghi nhớ để lần sau trả lời luôn.
      // Khoá học = câu đã chuẩn hoá (unkKey); lịch sử cũ chỉ có unk thì dùng tạm unk.
      const uk = lastA?.unkKey ?? lastA?.unk;
      if (uk && learnKey(uk) !== learnKey(q)) learnAnswer(uk, faq.id);
      return answerFaq(faq, q);
    }
    // 1b) Hỏi chuyện kinh doanh (vd "làm sao hút khách cho quán cà phê buổi sáng") → tư vấn tại chỗ.
    if (bizQ) {
      const kind = detectBizKind(q);
      const tp = detectBizTopic(q) ?? "offer";
      if (!kind.type && (tp === "offer" || tp === "post")) return askBiz(q, tp);
      return bizReply(q, kind, tp);
    }
    // 1c) Chưa chắc hiểu câu hỏi → gợi ý vài câu gần nhất (không gọi AI, không trả lời bừa).
    if (!AI_ENABLED && !forceAi) {
      // Câu này Lomi đã từng "học" (người dùng trước đã chỉ ra đúng câu hỏi) → trả lời luôn.
      // Câu admin đã dạy, khớp gần đúng (vd khác vài chữ) → trả lời bằng câu đó.
      const tg = en ? null : matchTaught(q);
      if (tg) {
        taughtHit(tg.id);
        return localReply(q, { role: "assistant", content: tg.answer, local: true, taught: true });
      }
      const learned = await lookupLearned(q);
      const lf = learned ? faqById(learned) : undefined;
      if (lf) return answerFaq(lf, q);
      // Chỉ tới đây khi MỌI luồng (xã giao, sức khoẻ, Tarot, ngữ cảnh, món ăn, FAQ, câu đã dạy/đã học) đều không đáp được.
      // Chỉ gợi ý câu hỏi về app khi câu thật sự nói về app; còn lại nói thật là chưa hiểu / ngoài phạm vi.
      //   (Đang nghe kể mà người dùng kể thêm một mẩu ngắn — "trầy chân thôi" — thì không đem đi dò câu hỏi về app: bỏ dấu "chân" trùng "chặn".)
      // 18/11: đang chọn "Hỏi về app" thì câu nào Lomi bí cũng gợi ý câu hướng dẫn app gần nhất.
      const sug = (lomiTab.cur === "app" || isAppish(q)) && !(convo?.talk && !looksLikeQuestion(q) && q.split(/\s+/).length <= 6) ? suggestFaqs(q, 3) : [];
      // 08/10 — thứ tự đúng: senseState → senseLate → CHỈ KHI thật sự bí mới logUnanswered + gắn unk (nút 💡 Dạy Lomi).
      // senseLast (lib/lomiSense) gộp hai bước đầu: câu KỂ về mình ("a đói bụng"), chào kèm lời chúc, hỏi về chính Lomi,
      // gọi trống, câu cụt, lời kể nhận ra được → Lomi đáp tự nhiên và KHÔNG ghi vào "Lomi bí".
      // (Trước đây logUnanswered chạy trước senseLate nên câu Lomi đã đáp được vẫn bị ghi là "bí".)
      // Đang nói chuyện sức khoẻ: câu Lomi không nhận ra thì nói thật là chưa biết (kèm nút 💡), không đáp kiểu "kể thêm đi".
      // Câu hỏi về một bệnh / thuốc Lomi chưa có ("a hỏi về bệnh lupus") cũng vậy — và mở luôn mạch sức khoẻ.
      const askHealth = !en && !keepHealth.health && !heartOn && looksLikeHealthTopic(q);
      // 09/10: Lomi vừa hỏi "bị bao lâu rồi?" mà người dùng chỉ đáp khoảng thời gian ("từ tối qua", "2 ngày rồi") → ghi nhận, giữ mạch sức khoẻ.
      const dur = !en && keepHealth.health && lastA?.sx?.length && fr ? durationOf(fr) : null;
      if (dur)
        return localReply(q, {
          role: "assistant",
          content: `Dạ, bị ${dur}${VR(/rồi$/).test(dur) ? "" : " rồi"} hả 📝 Lomi ghi nhận nha. Nếu kéo dài hoặc nặng thêm thì nên đi khám để bác sĩ xem trực tiếp. Còn triệu chứng nào kèm theo không bạn?`,
          local: true,
          about: lastA?.about,
          ...keepHealth,
        });
      // "vậy a kể triệu chứng nha", "a hỏi chuyện sức khoẻ nha" — mở lời về sức khoẻ: mời kể, mở mạch sức khoẻ.
      if (!en && (!heartOn || leaveHeart(q) === "health") && q.split(/\s+/).length <= 9 && VN(/\b(kể|nói|hỏi|tư vấn) (\S+ ){0,3}(triệu chứng|sức khoẻ|bệnh tình)\b/).test(normalizeVi(q)))
        return localReply(q, { role: "assistant", content: SCOPE_CHIP_REPLY["🩺 Sức khoẻ"], local: true, health: hCtx ?? {} });
      // Mẩu chi tiết cho triệu chứng đang kể mà Lomi chưa có dữ liệu riêng → ghi nhận, giữ mạch sức khoẻ (không đáp "chưa được học").
      if (healthDetail && fr1?.act !== "question" && fr1?.act !== "greet" && fr1?.act !== "thanks")
        return localReply(q, {
          role: "assistant",
          content: "Dạ, Lomi ghi nhận thêm chi tiết này nha 📝 Lomi chưa đủ dữ liệu để nói riêng về nó — nếu triệu chứng kéo dài, nặng lên hoặc lặp lại nhiều lần thì bạn nên đi khám để bác sĩ xem trực tiếp. Còn triệu chứng nào kèm theo không bạn?",
          local: true,
          about: lastA?.about,
          stuck: "health_detail",
          ...keepHealth,
        });
      if (!en) {
        //   (đề tài BỆNH Lomi chưa có kiến thức thì nói thật ở bước dưới; nêu tên một THUỐC — "a hỏi về ibuprofen" — thì vẫn mời hỏi tiếp,
        //    câu hỏi cụ thể sau đó do lớp thuốc trả lời trong giới hạn dữ liệu đã kiểm chứng.)
        const tOpen = heartOn || gateWhy(q).some((w) => !w.startsWith("meds")) ? null : topicOpener(raw);
        if (tOpen) return localReply(q, { role: "assistant", content: tOpen, local: true, ...keepHealth });
        // 11/11 (bộ 1.000 câu): trước khi đáp "nghe nè, kể tiếp" — phép tính đơn giản, lời tạm biệt / ghé chào là những câu có ý rõ ràng.
        if (!en) {
          const calc = calcReply(raw);
          if (calc) return localReply(q, { role: "assistant", content: calc, local: true });
          const bh = !heartOn ? byeHello(raw) : null;
          if (bh) return localReply(q, { role: "assistant", content: bh, local: true });
          const meta = metaReply(raw, msgs.length);
          if (meta) return localReply(q, { role: "assistant", content: meta, local: true });
          const th = tarotHowto(raw);
          if (th) return localReply(q, { role: "assistant", content: th, local: true });
        }
        // 20/10 (audit): sắc thái câu lấy từ bộ đọc câu (lib/lomiParse) — vị ngữ âm, hoặc có chữ cảm xúc âm mà câu không phủ định nó.
        const negTone = !!fr1 && ((fr1.pred ? fr1.pred.val < 0 : false) || (!fr1.neg && fr1.toks.some((t) => (t.v ?? 0) < 0)));
        const slAny = senseLast(raw, { lastText: lastA?.content, hasSuggest: sug.length > 0, talk: convo?.talk, mirror: fr ? mirrorText(fr, loadMem(user.id).addr, 9) : null, neg: negTone });
        const sl = (keepHealth.health || askHealth) && slAny && ["listen", "continue", "clarify"].includes(slAny.intent) ? null : slAny;
        // 10/10: câu kể Lomi chưa có bài đáp riêng → thay vì "Lomi nghe nè, bạn kể thêm chút được không?" thì NHẮC LẠI đúng điều vừa kể
        // rồi mới mời kể tiếp ("a làm ở ngân hàng" → "Anh làm ở ngân hàng hả? Rồi sao nữa anh, kể em nghe với.").
        const mSl = sl?.intent === "listen" && VR(/^(Ừa?, Lomi nghe nè|Vậy hả 😄 Chuyện sao|Lomi nghe nè 🌿|Lomi ở đây với bạn nè)/).test(sl.text) && fr1?.act === "statement" && fr1.conf >= 0.75 && !!fr1.pred && fr1.pred.known && !fr1.multi && !fr1.neg && !VR(/^(hỏi|kể|nói|nhờ|cứu|giúp|nghĩ|thấy|là)( |$)/).test(fr1.pred.head) && !fr1.toks.some((t) => t.r === "EM" || t.r === "YOU" || t.r === "THIRD") ? mirrorText(fr1, loadMem(user.id).addr, 9) : null;
        //   (chỉ khi khung câu đọc CHẮC câu đó là một câu kể có vị ngữ rõ — câu mơ hồ, câu nhờ / sắp hỏi thì giữ lời đáp cũ.)
        const vSl = fr1?.pred && fr1.conf >= 0.6 ? fr1.pred.val : 0;
        //   (nỗi lo / nỗi sợ thì không hỏi "rồi có sao không" — đó là điều đang nghĩ, chưa phải chuyện đã xảy ra.)
        const feelSl = fr1?.pred?.cls === "feel";
        const slText = sl && mSl ? `${mSl.charAt(0).toUpperCase() + mSl.slice(1)} hả${feelSl && vSl < 0 ? (fr1?.pred?.obj ? " 🥺 Nghĩ vậy cũng dễ hiểu mà. Bạn kể thêm cho Lomi nghe với." : " 🥺 Có chuyện gì vậy bạn, kể Lomi nghe với.") : vSl < 0 || /🥺/.test(sl.text) ? " 🥺 Rồi có sao không bạn?" : vSl > 0 ? " 😄 Nghe thích ghê!" : "? Rồi sao nữa bạn, kể Lomi nghe với."}` : sl?.text;
        // 07/11: nhắc lại một nỗi lo / nỗi buồn của CHÍNH người dùng ("a đang lo chuyện công việc" → "…kể thêm cho Lomi nghe với") là đã mời
        //   tâm sự → mở mạch tâm sự, để câu kể tiếp ("công ty có thể cắt giảm nhân sự") được nghe như phần tiếp của chuyện đó.
        const slHeart = !!mSl && feelSl && vSl < 0 && !heartOn && fr1?.subject === "self" ? { heart: VR(/^(lo|sợ|hồi hộp|căng thẳng|bất an|rối|hoang mang|sốt ruột)/).test(fr1.pred?.head ?? "") ? "anxiety" : "sad", heartDepth: 1, story: raw.length <= 90 ? raw : undefined } : {};
        // (12/11: lời "nghe nè" chung chung cho một câu đã khớp chủ đề tâm sự → mở đúng chủ đề đó)
        if (sl?.intent === "listen" && !en && heartThemeOf(q)) {
          const hL = heartStartB(q, false);
          if (hL) return localReply(q, heartMsg(hL, 1));
        }
        // 03/12 (engine — lib/viCore.routeVi): lời "nghe nè / … hả 😄" chung chung là chỗ chót của chuỗi cũ. Lõi chấm CHẮC câu thuộc mảng
        //   tâm sự / sức khoẻ / kinh doanh / app ("thấy mình ngu khi cứ hy vọng", "tiền lời cuối tháng vẫn thấp, giúp em rà cách tính giá")
        //   → đáp đúng mảng thay vì nghe chung. Không đụng khi đang tâm sự / đang theo mạch một người / câu mơ hồ / nhắc lại câu kể (mSl).
        if (process.env.LOMI_DBG) console.log("VETO", JSON.stringify({ sl: sl?.intent, heartOn, vague0, mSl: !!mSl, la: lastA ? 1 : 0, rt: readRef.current ? routeVi(readVi(readRef.current)) : null }));
        if (sl && !en && !heartOn && !vague0 && (!mSl || bizAct(raw)) && ["listen", "continue", "reaction"].includes(sl.intent) && readRef.current && !lastA?.about && !lastA?.thread && !lastA?.heart && !lastA?.talk) {
          const docS = readVi(readRef.current);
          const rtS = routeVi(docS);
          const wantS = rtS.top === "app" ? "faq" : rtS.top;
          if (wantS && wantS !== "safety" && wantS !== "food" && wantS !== "tarot" && rtS.margin >= 3) {
            const evS = evidenceReply(wantS, raw, docS);
            if (evS) return localReply(q, { ...evS, routed: `ev-${wantS}` });
          }
        }
        if (sl && vague0) return localReply(q, { role: "assistant", content: VAGUE_TEXT[vague0], local: true, stuck: "not_understood" as StuckKind });
        if (sl) return localReply(q, { role: "assistant", content: slText ?? sl.text, local: true, sense: true, quick: sl.quick, ...slHeart, ...(sl.intent === "listen" && !mSl && VR(/^(Ừa?, Lomi nghe nè|Vậy hả 😄 Chuyện sao|Lomi nghe nè 🌿|Lomi ở đây với bạn nè)/).test(sl.text) ? { stuck: "generic_listen" as StuckKind } : {}), ...(sl.talk ? { talk: (convo?.talk ?? 0) + 1 } : {}) });
      }
      // 12/10: đang ở mạch sức khoẻ mà người dùng nói ra một nỗi lo / cảm xúc của CHÍNH MÌNH ("mà a cũng hay lo", "lo chuyện tiền") → đó là
      // lời tâm sự, không phải "kiến thức Lomi chưa có": mở mạch tâm sự (vẫn nhớ bệnh đang nói), không đáp "chưa được học, bấm Dạy Lomi".
      if (!en && (keepHealth.health || askHealth) && !looksLikeQuestion(q) && fr1 && fr1.act !== "question" && (fr1.subject === "self" || fr1.subject === "none") && fr1.pred?.cls === "feel" && fr1.pred.val < 0 && !fr1.neg) {
        const p1 = fr1.pred;
        const worry = VR(/^(lo|sợ|hồi hộp|căng thẳng|bất an|rối|hoang mang|sốt ruột)/).test(p1.head);
        const hh = heartStartB(q, false);
        topicHit("mind");
        return localReply(q, {
          ...(hh ? heartMsg(hh, 1) : { role: "assistant" as const, content: p1.obj ? `${p1.head.charAt(0).toUpperCase() + p1.head.slice(1)} ${p1.obj} hả 🥺 Chuyện sao vậy bạn, kể Lomi nghe với.` : `Bạn đang ${p1.head} chuyện gì vậy 🥺 Kể Lomi nghe với.`, local: true, heart: worry ? "anxiety" : "sad", heartDepth: 1 }),
          sx: lastA?.sx,
          health: hCtx,
        });
      }
      // 12/10: tự hỏi mình có MẮC một bệnh / hội chứng không ("a có bị mất trí nhớ không") mà Lomi không có bài riêng → Lomi không chẩn đoán;
      // nói rõ điều đó và khi nào nên đi khám — không đáp "chưa được học". (Chỉ nhận khi cụm sau "bị" nói về cơ thể / bệnh.)
      const dxSelf = en ? null : normalizeVi(q).match(VN(/\b(?:a|anh|e|em|c|chị|mình|tôi|tui|tớ) (?:có (?:phải )?(?:đang )?(?:bị|mắc)|có khi nào (?:bị|mắc)|liệu có (?:bị|mắc)|bị) ((?:\S+ ){1,4}?)(?:không|ko|k|hả|ha|nhỉ|chưa)(?: (?:e|em|a|anh|lomi|vậy|ta))*$/));
      if (dxSelf && VN(/\b(bệnh|hội chứng|rối loạn|viêm|suy|nhiễm|ung thư|trí nhớ|thần kinh|tâm thần|tâm lý|tim|gan|thận|phổi|máu|não|dạ dày|ruột|xương|khớp|nội tiết|huyết áp|đường huyết|mỡ máu|thiếu|dị ứng|ký sinh)\b/).test(dxSelf[1]))
        return localReply(q, {
          role: "assistant",
          content: "Lomi không chẩn đoán được đâu bạn — có bị vậy hay không thì phải bác sĩ khám trực tiếp mới nói được, qua vài câu kể thì không ai kết luận được.\n\nNếu chuyện này lặp lại nhiều, hoặc bắt đầu ảnh hưởng tới sinh hoạt, công việc thì bạn nên đi khám cho yên tâm nha. Bạn thấy như vậy bao lâu rồi?",
          local: true,
          health: hCtx ?? {},
        });
      // 21/10 (audit): câu chỉ trỏ ("vậy cái này nằm ở đâu", "tính năng đó có thật không") mà phía trên CHƯA có gì để chỉ tới →
      //   hỏi lại là cái nào, không đáp "chưa được học" (không phải Lomi thiếu kiến thức, mà câu thiếu đối tượng).
      if (!en && !lastA && q.split(/\s+/).length <= 12 && VN(/\b(cái này|cái đó|cái kia|cái ấy|tính năng (này|đó|kia)|nút (này|đó|kia)|chỗ (này|đó)|mục (này|đó)|vụ (này|đó)|cái nút đó)\b/).test(` ${normalizeVi(q)} `))
        return localReply(q, {
          role: "assistant",
          // ("có nên mua cái này không" — chỉ trỏ một MÓN đồ, không phải một tính năng của app)
          content: VN(/\b(mua|bán|ăn|uống|chọn|lấy|đổi|xài|dùng thử)\b/).test(` ${normalizeVi(q)} `) && !isAppish(q)
            ? "Bạn đang nói tới món nào nè? Nói Lomi tên hoặc mô tả một chút, rồi mình cân nhắc cùng nha 🙂"
            : "Bạn đang nói tới cái nào nè? 🧭 Nói Lomi tên tính năng hoặc trang bạn đang xem (vd “nhận ưu đãi”, “Quẹt”, “tạo nhóm chat”) là Lomi chỉ liền nha.",
          local: true,
        });
      // 12/11 (Kir: tối ưu phần tâm sự): câu khớp RÕ một chủ đề tâm sự ("vừa chia tay nên cứ mở lại tin nhắn cũ mỗi tối…") mà các lớp trên
      //   bỏ qua → mở mạch tâm sự đúng chủ đề, không bao giờ kết thúc bằng "chưa hiểu / Dạy Lomi".
      if (!en && !forceAi && !danger0 && heartThemeOf(q) && !(isAppish(q) && looksLikeQuestion(q) && matchFaq(q))) {
        const hR = heartStartB(q, false);
        if (hR) return localReply(q, heartMsg(hR, 1));
      }
      // Tới đây là Lomi thật sự bí: ghi câu NGUYÊN VĂN (raw) cho admin xem, khoá gộp theo câu đã chuẩn hoá (q).
      logUnanswered(raw, q);
      // 02/11 (hướng 2): câu HỎI / lời nhờ Lomi chưa hiểu → hỏi máy chủ (lib/lomiMeaning) câu gần NGHĨA nhất, trộn với gợi ý theo từ khoá,
      //   rồi hỏi lại "Có phải bạn muốn hỏi…" (không tự trả lời). Đang theo chuyện người ốm / mạch sức khoẻ thì giữ lời đáp theo mạch.
      const askLike = looksLikeQuestion(q) || fr1?.act === "question" || fr1?.act === "request" || isAppish(q);
      const mChips = !en && askLike && !keepHealth.health && th0?.kind !== "care" ? await meaningChips(q) : null;
      if (mChips && !sug.length)
        return localReply(q, { role: "assistant", content: "Hmm, câu này Lomi chưa chắc hiểu đúng ý bạn 😅 Có phải bạn muốn hỏi một trong mấy câu này không?", local: true, quick: mChips, unk: typed, unkKey: q, stuck: "suggest" });
      if (!sug.length && !en) {
        // 10/10: phân vân chuyện ăn uống ("nên mua tôm ăn không nhỉ") là câu Lomi trả lời được — không tính là bí.
        const fdr = foodDecisionReply(q);
        if (fdr) return localReply(q, { role: "assistant", content: fdr.text, local: true, quick: fdr.quick });
        const fb = scopedFallback(q, lastA?.faqId ? faqById(lastA.faqId)?.q.vi : undefined);
        // Đang theo chuyện một người / con vật ốm (lib/lomiStory) mà hỏi điều Lomi chưa có kiến thức → nói thật theo đúng mạch đó
        // (vẫn ghi lại câu chưa trả lời được + hiện nút 💡 như thường), không buông một câu "chưa được học" lạc lõng.
        const careUnk = th0?.kind === "care" && (th0.idle ?? 0) < 2 && (looksLikeQuestion(q) || fr1?.act === "question" || fr1?.act === "request")
          ? `Câu này Lomi chưa đủ kiến thức để trả lời cho chắc 🙏 ${th0.facts.doctor === true ? `${th0.who.text.charAt(0).toUpperCase() + th0.who.text.slice(1)} đang được bác sĩ theo dõi rồi thì bạn hỏi thẳng bác sĩ là chính xác nhất nha.` : `Chuyện sức khoẻ của ${th0.who.text} thì hỏi bác sĩ là chắc nhất nha.`}`
          : null;
        // 12/10: câu hỏi SỨC KHOẺ mà Lomi chưa có kiến thức ("bệnh Kawasaki là gì", "có nên mổ không") → nói rõ là CHƯA CÓ KIẾN THỨC đã kiểm
        // chứng (khác với "chưa hiểu câu"), chỉ về bác sĩ; không mời bói cho một câu hỏi y khoa như lời đáp chung của câu "có nên…".
        // 14/10: "<bệnh Lomi chưa có thẻ> kiêng gì" ("thấp khớp cần kiêng gì") cũng là câu hỏi y khoa chưa có kiến thức — không phải chuyện ngoài phạm vi.
        const dietUnk = VN(/\b(cần |nên |phải |thì )?(kiêng|cữ|kiêng cữ) (gì|những gì|món gì|ăn gì|uống gì|cái gì)\b|\bbị \S+(?: \S+){0,3} (nên|thì nên|phải|cần) ăn gì\b/).test(` ${normalizeVi(q)} `);
        // 12/11 (Kir: "thêm sao cho hoàn thiện"; bộ 1.000 câu): câu NÊU ĐÚNG TÊN một bệnh Lomi có bài ("tôi bị men gan cao, bác sĩ thường cần làm thêm
        //   xét nghiệm gì?", "nhổ răng khôn 2 hôm rồi mà má vẫn sưng, bình thường không") mà không lớp nào nhận → đưa bài đó (phần được hỏi nếu
        //   đọc ra, không thì tổng quan) thay vì "chưa có kiến thức đã kiểm chứng". (Lo dại sau khi bị cào / cắn → bài bệnh dại.)
        if (!careUnk && !en && !heartOn) {
          const rid = (VN(/\b(dại)\b/).test(` ${normalizeVi(q)} `) && VN(/\b(cào|cắn|liếm)\b/).test(` ${normalizeVi(q)} `) ? "benh-dai" : null) ?? findMedId(q) ?? (raw !== q ? findMedId(raw) : null);
          const rmt = rid ? await loadMedTopic(rid) : null;
          if (rmt) {
            const ra = medAspectOf(q);
            const rr = renderMed(rmt, ra && ra !== "food" ? ra : "overview", null, Date.now(), undefined, q, q);
            topicHit("health");
            return localReply(q, { role: "assistant", content: rr.text, local: true, quick: rr.quick, med: { id: rmt.id, aspect: rr.aspect }, health: hCtx ?? {} });
          }
        }
        const medUnk = !careUnk && (dietUnk || (medicalKindOf(q) ?? "unclear") !== "unclear") && (dietUnk || looksLikeQuestion(q) || fr1?.act === "question" || fr1?.act === "request")
          ? "Chuyện này Lomi **chưa có kiến thức đã kiểm chứng** nên không dám trả lời bừa — chuyện sức khoẻ mà nói sai thì nguy hiểm 🙏 Bạn hỏi bác sĩ hoặc dược sĩ là chắc nhất nha."
          : null;
        // 12/10: phân biệt CHƯA HIỂU CÂU với CHƯA CÓ KIẾN THỨC — câu KỂ / mẩu câu Lomi không đọc được ("ý a là món đó") thì nói là chưa hiểu
        // và xin nói rõ hơn; chỉ câu HỎI / lời nhờ mới là "chưa có kiến thức". (Đang ở mạch sức khoẻ thì giữ lời đáp theo mạch đó.)
        //   ("cách sửa xe máy", "công thức nấu phở" — cụm danh từ mở đầu bằng "cách / công thức / hướng dẫn…" cũng là xin kiến thức.)
        const isAsk = looksLikeQuestion(q) || fr1?.act === "question" || fr1?.act === "request" || VN(/^(cách|công thức|hướng dẫn|mẹo|kinh nghiệm|ý nghĩa|định nghĩa|lịch sử|giá|thông tin) /).test(normalizeVi(q));
        // Đang nghe kể chuyện đời thường mà gặp một câu KỂ Lomi không có bài riêng ("chắc tại a ít nói") → vẫn là kể tiếp: nhắc lại + nghe tiếp.
        //   (chỉ khi câu nói về CHÍNH người kể hoặc lược chủ ngữ với một việc Lomi đọc được — "bitcoin hôm nay lên 100k" thì vẫn là chưa biết.)
        if (!careUnk && !medUnk && !isAsk && !keepHealth.health && !askHealth && convo?.talk && fr1?.act === "statement" && (fr1.toks.some((t) => t.r === "SELF") || (fr1.subject === "none" && !!fr1.pred?.known))) {
          const tc = talkContinue(raw, convo.talk, /🥺|😔|😣/u.test(lastA?.content ?? ""), lastA?.content ?? "");
          return localReply(q, { role: "assistant", content: tc.text, local: true, talk: convo.talk + 1, about: lastA?.about });
        }
        // 11/11 (kiểm toán Lovable, P1): "chuyện đó có nghiêm trọng không" khi CHƯA nói chuyện gì → câu mơ hồ thật, hỏi lại một câu ngắn
        //   (trước đây đáp "Lomi chưa biết cái này" kèm nút 💡 Dạy Lomi — như thể đó là kiến thức còn thiếu).
        const ctxA = lastA && (lastA.med || lastA.heart || lastA.health || lastA.tarot || lastA.tarotRef || lastA.search || lastA.dish || lastA.harm || lastA.faqId);
        const anaphQ = !careUnk && !medUnk && !ctxA && isAsk && q.trim().split(/\s+/).length <= 14 && (VN(/\b(chuyện|cái|việc|vụ|điều|bệnh|thuốc|món) (đó|này|ấy|kia|đấy)\b/).test(` ${normalizeVi(q)} `) ||
          // (03/12: câu nối không có lượt trước — "nếu làm ngược lại thì sao", "cái trước em nói", "vậy người lớn tuổi thì sao", "cái nào nhanh hơn mà vẫn an toàn")
          VN(/\b((làm|đổi) (ngược lại|thứ tự)|cái (trước|hồi nãy|lúc nãy|vừa rồi|nào)|(trường hợp|người|cách|chỗ) (này|đó|kia|vừa rồi)|còn (cách|lựa chọn) (nào|khác)( \S+){0,5} (hơn|không)|một nửa|ở nhà (thì )?(có )?tự (làm|xử lý|chữa)|(nhanh|rẻ|tốt|dễ) hơn (nhưng|mà) vẫn|(loại|cái|món|chỗ|bên) nào (thì )?(tốt|hợp|ổn|nhanh|rẻ|ngon) hơn|cách nào nhanh hơn|đổi qua cái (kia|khác))\b|^ (vậy|thế|còn|nếu)( \S+){1,8} thì sao\b/).test(` ${normalizeVi(q)} `));
        if (vague0) return localReply(q, { role: "assistant", content: VAGUE_TEXT[vague0], local: true, stuck: "not_understood" as StuckKind });
        if (anaphQ) return localReply(q, { role: "assistant", content: "Bạn đang nói tới chuyện nào ha 🤔 Bạn kể cụ thể hơn một chút (đang bị gì, hay chuyện gì đã xảy ra) để Lomi trả lời đúng ý nha.", local: true, stuck: "not_understood" as StuckKind });
        const notGot = !careUnk && !medUnk && !isAsk && !keepHealth.health && !askHealth
          ? "Câu này Lomi chưa hiểu ý lắm 😅 Bạn nói rõ hơn một chút giúp Lomi nha?"
          : null;
        const unkText = careUnk ?? medUnk ?? notGot;
        // 22/10: "có nên nghỉ làm không" → lời cùng cân nhắc (hỏi hoàn cảnh) là câu trả lời thật, không hiện nút 💡 Dạy Lomi như một câu bí.
        const decided = !unkText && /^Chuyện \*\*/u.test(fb.text);
        return localReply(q, { role: "assistant", content: unkText ?? fb.text, local: true, quick: unkText ? undefined : fb.quick, unk: decided ? undefined : typed, unkKey: q, stuck: (careUnk ? "unknown_care" : medUnk ? "unknown_med" : notGot ? "not_understood" : "fallback") as StuckKind, sticker: unkText ? undefined : fb.sticker, ...keepHealth, ...(askHealth ? { health: {} } : {}) });
      }
      const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];
      const chips = mChips ?? (sug.length ? sug : POPULAR_FAQ_IDS.slice(0, 4).map((id) => faqById(id)!)).map((f) =>
        lang === "en" ? f.q.en : f.q.vi,
      );
      return localReply(q, {
        role: "assistant",
        content: sug.length
          ? en
            ? "Hmm, I'm not 100% sure what you mean 😅 Did you mean one of these?"
            : pick([
                "Hmm, câu này Lomi chưa chắc hiểu đúng ý bạn 😅 Có phải bạn muốn hỏi một trong mấy câu này không?",
                "Lomi đoán bạn đang hỏi một trong mấy chuyện này nè, bấm vào câu đúng ý nha 👇",
                "Để chắc ăn, bạn chọn giúp Lomi câu gần đúng nhất nha 😊",
              ])
          : en
            ? englishFallback(typed)
            : "Câu này nằm ngoài những gì Lomi biết rồi 😅 Lomi rành nhất về cách dùng iLomi, tư vấn kinh doanh và bói Tarot. Bạn thử hỏi kiểu “làm sao nhận ưu đãi”, xem Hướng dẫn (/huong-dan), hoặc cần người thật hỗ trợ thì vào Hồ sơ → ⋯ → Trợ giúp & Liên hệ nha.",
        local: true,
        quick: chips,
        unk: typed,
        unkKey: q,
        stuck: "suggest",
      });
    }
    // 2) Không phải Membership / hết lượt → báo ngay, không gọi server.
    if (quota && !quota.member) {
      push([
        { role: "user", content: q, local: true },
        { role: "assistant", content: t("ai.memberOnlyLocal"), local: true, note: "member" },
      ]);
      return;
    }
    if (left === 0) {
      push([
        { role: "user", content: q, local: true },
        { role: "assistant", content: t("ai.limitLocal"), local: true, note: "limit" },
      ]);
      return;
    }
    // 3) Gọi Lomi AI. Chỉ gửi phần hội thoại với AI, bỏ các câu trả lời soạn sẵn.
    const next = push([{ role: "user", content: q }]);
    setBusy(true);
    const ctx = next
      // 21/10 (audit P3): gửi CẢ những câu Lomi đã đáp trên máy (trừ dòng thông báo hội viên / hết lượt) — trước đây bỏ hết câu
      //   đáp trên máy nên nếu bật AI, AI không biết hai bên vừa nói gì. (AI_ENABLED vẫn = false; thay đổi này chưa chạy.)
      .filter((m) => !m.note && !m.sticker)
      .slice(-12)
      .map(({ role, content, aiContent: ac }) => ({ role, content: ac ?? content }));
    const { data, error } = await aiInvoke("ai-assistant", { body: { messages: ctx } });
    setBusy(false);
    let code: string | null = null;
    if (error) {
      try {
        const body = await (error as { context?: Response }).context?.json?.();
        code = body?.error ?? "AI_ERROR";
      } catch {
        code = "AI_ERROR";
      }
    } else if (!data?.reply) code = data?.error ?? "AI_ERROR";
    if (code) {
      setErr(
        code === "MEMBER_ONLY"
          ? t("ai.errMember")
          : code === "AI_LIMIT"
            ? t("ai.errLimit")
            : code === "AI_BUSY"
              ? t("ai.errBusy")
              : t("ai.errGeneric"),
      );
      void loadQuota();
      return;
    }
    const withReply: Msg[] = [...next, { role: "assistant", content: String(data.reply) }];
    lomiSound("msg");
    setMsgs(withReply);
    saveHistory(user.id, withReply);
    if (quota && typeof data.remaining === "number") setQuota({ ...quota, used: quota.limit - data.remaining });
  };

  // Lời chào đầu khung chat (01/10, theo ý Kir): linh vật + 1 câu in đậm, không kèm dòng chữ phụ.
  // Xưng hô theo cách người dùng tự xưng (lib/lomiAddress).
  const greetLine = (() => {
    const a = loadMem(user.id).addr;
    if (a === "anh" || a === "chị") return `Xin chào ${a}, em là Lomi! Em giúp gì được cho ${a}?`;
    if (a === "bạn-em") return "Xin chào, em là Lomi! Em giúp gì được cho bạn?";
    return speak(t("ai.welcome"), a);
  })();

  const clear = () => {
    setMsgs([]);
    saveHistory(user.id, []);
    setErr(null);
  };

  // Every local reply path shares the same composer behaviour; leave send() untouched.
  const submitInput = () => {
    if (!input.trim() || busy) return;
    void send(input);
    setInput("");
  };


  return (
    <div className={cn("relative flex min-h-0 min-w-0 flex-col overflow-hidden", className)}>
      {/* 01/10 (theo ý Kir): góc trái mũi tên quay lại; góc phải làm mới · loa · "?". */}
      <div className="flex shrink-0 items-center gap-2 px-3 py-2 border-b bg-background">
        {(onClose ?? onBack) && (
          <button onClick={onClose ?? onBack} aria-label={t("common.back")} className="p-1 -ml-1">
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div className="w-10 h-10 rounded-full bg-primary/10 grid place-items-center shrink-0">
          <LomiMascot size={30} animated={false} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-sm">{t("ai.title")}</div>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clear();
              setShowTop(false);
            }}
            aria-label={t("ai.clear")}
            title={en ? "Clear" : "Làm mới cuộc trò chuyện"}
            className="p-2 rounded-full grid place-items-center text-muted-foreground hover:bg-accent transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => {
            setLomiSound(!soundOn);
            if (!soundOn) window.setTimeout(() => lomiSound("pop"), 0);
          }}
          aria-label={t(soundOn ? "ai.soundOff" : "ai.soundOn")}
          title={t(soundOn ? "ai.soundOff" : "ai.soundOn")}
          className="p-2 rounded-full text-muted-foreground hover:bg-accent"
        >
          {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
        {!en && (
          <button
            type="button"
            onClick={openTop}
            aria-label="Lomi giúp được gì?"
            title="Lomi giúp được gì?"
            className={cn(
              "p-2 rounded-full grid place-items-center transition",
              showTop ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-accent",
            )}
          >
            <CircleHelp className="w-[18px] h-[18px]" />
          </button>
        )}
      </div>

      {showTop && !en && (
        <div className="absolute right-3 top-14 z-20 max-h-[60%] overflow-y-auto w-72 max-w-[calc(100%-1.5rem)] rounded-2xl border bg-card shadow-xl p-2 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-2 py-1.5 text-xs font-bold text-muted-foreground">🔥 Mọi người hay hỏi Lomi</div>
          {!topList ? (
            <div className="px-2 py-3 text-xs text-muted-foreground animate-pulse">Đang tải…</div>
          ) : (
            <div className="flex flex-col">
              {topList.map((tp, i) => (
                <button
                  key={tp.key}
                  onClick={() => pickSuggest(tp.key.startsWith("faq:") ? "send" : tp.action === "send" ? tp.key : tp.action, tp.label, tp.prompt)}
                  className="flex items-center gap-2 text-left text-sm px-2 py-2 rounded-xl hover:bg-accent active:scale-[0.98] transition"
                >
                  <span className="w-5 text-xs font-bold text-primary/70">{i + 1}</span>
                  <span className="flex-1 min-w-0 truncate">{tp.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={chatScroll.scrollRef} role="region" aria-label={en ? "Conversation" : "Cuộc trò chuyện Lomi"}
        tabIndex={0} onScroll={chatScroll.refresh} onWheel={chatScroll.markUserScroll}
        onTouchMove={chatScroll.markUserScroll} onPointerDown={chatScroll.markUserScroll}
        onKeyDown={(e) => { if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) chatScroll.markUserScroll(); }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4 [overflow-anchor:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        onClick={() => showTop && setShowTop(false)}>
      <div className={cn("space-y-5", history.length === 0 && "h-full")}>
        {/* Lời chào luôn nằm đầu khung chat (01/10, theo ý Kir) — bấm gợi ý thì trả lời nối tiếp bên dưới,
            không đổi màn hình. */}
        <div className={cn("text-center px-6 space-y-2", history.length === 0 ? "min-h-[70%] flex flex-col items-center justify-center" : "pt-4 pb-2")}>
          <LomiMascot size={64} className="mx-auto" track />
          <p className="text-base font-bold leading-snug">{en ? t("ai.welcome") : greetLine}</p>
        </div>
        {history.length === 0 ? null : (
          history.map((m, i) => (
            <div key={i} data-lomi-message={i} data-role={m.role} className={cn("flex min-w-0 flex-col", m.role === "user" ? "items-end" : "items-start")}>
              {m.role === "user" && parseStickerToken(m.content) ? (
                <img src={stickerUrl(parseStickerToken(m.content)!)} alt="Sticker" className="w-24 h-auto" />
              ) : (
              <>
              {m.role === "assistant" && m.sticker && (
                <img src={stickerUrl(m.sticker)} alt="Sticker" className="w-20 h-auto mb-1 animate-in zoom-in-50 fade-in duration-300" />
              )}
              <div
                onClick={(e) => {
                  // bấm vào link / nút bên trong tin (thẻ bài, đường dẫn) thì để chúng xử lý; đang bôi đen chữ thì cũng không bật
                  if ((e.target as HTMLElement).closest("a,button") || window.getSelection()?.toString()) return;
                  setCopyIdx((c) => (c === i ? null : i));
                }}
                className={cn(
                  m.tarot ? "max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words cursor-pointer" : "max-w-full rounded-2xl px-4 py-3 text-[15px] leading-7 whitespace-pre-wrap break-words [overflow-wrap:anywhere] cursor-text",
                  m.role === "user" ? "max-w-[88%] bg-primary text-primary-foreground rounded-br-md" : m.tarot ? "bg-muted rounded-bl-md" : "bg-muted/65 rounded-bl-md",
                  !m.tarot && m.risk?.age === 0 && m.risk.kind !== "checkin" && "border-2 border-destructive/60 bg-destructive/5",
                  copyIdx === i && "ring-2 ring-primary/40",
                )}
              >
                {m.role === "assistant" && m.tarot ? (
                  <TarotCards reading={m.tarot} lang={lang} animate={m.tarot.at > openedAt.current}
                    onDone={chatScroll.refresh}
                  >
                    <RichText text={m.content} />
                  </TarotCards>
                ) : m.role === "assistant" ? (
                  <LomiReplyBody text={m.content} renderInline={(text) => <RichText text={text} />}
                    safety={m.risk?.age === 0 && m.risk.kind !== "checkin"} en={en} />
                ) : (
                  m.content
                )}
              </div>
              <div className={cn("mt-1 flex flex-wrap items-center gap-1", m.role === "user" ? "justify-end" : "justify-start")}>
              {(copyIdx === i || m.role === "assistant") && (
                <button
                  onClick={() => {
                    void copyText(plainText(m.role === "user" ? (m.raw ?? m.content) : m.content));
                    setCopyIdx(null);
                  }}
                  className="min-h-9 flex items-center gap-1.5 rounded-lg px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Copy className="w-3.5 h-3.5" /> {en ? "Copy" : "Sao chép"}
                </button>
              )}
              {m.role === "assistant" && (
                <button type="button" disabled={m.reported || fbBusy}
                  onClick={() => { setFbReason("unknown"); setFbNote(""); setFbIdx(i); }}
                  className="min-h-9 flex items-center gap-1.5 rounded-lg px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
                  <Flag className="w-3.5 h-3.5" /> {m.reported ? (en ? "Feedback sent" : "Đã gửi phản hồi") : (en ? "Feedback" : "Góp ý")}
                </button>
              )}
              </div>
              </>
              )}
              {m.places && <LomiPlaceCards places={m.places} />}
              {m.quick && i === history.length - 1 && !busy && <QuickReplies items={m.quick} onPick={(v) => void send(v)} />}
              {m.role === "assistant" && m.local && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 ml-1 text-[11px] text-muted-foreground">
                  {m.note === "member" && (
                    <button onClick={() => nav("/ho-so?view=personal")} className="font-semibold text-primary">
                      {t("offers.viewMembership")} ›
                    </button>
                  )}
                  {m.tarot && i === history.length - 1 && (
                    <>
                      {!!m.tarot.question && (m.tarot.usedIds ?? m.tarot.cards).length < TAROT_DECK_SIZE && (
                        <button onClick={() => void send(en ? "One more card" : "Rút thêm 1 lá")} className="font-semibold text-primary">
                          🔮 {en ? "One more card" : "Rút thêm 1 lá"}
                        </button>
                      )}
                      {m.tarot.kind === "daily" && !en ? (
                        // Lá hôm nay cố định trong ngày → "bói lại" không có gì mới; mời trải 3 lá theo buổi.
                        <button onClick={() => void send(DAY3_ASK)} className="font-semibold text-primary">
                          🔮 Bói 3 lá cho hôm nay
                        </button>
                      ) : (
                        <button onClick={() => void send(en ? "Draw again" : "Bói lại")} className="font-semibold text-primary">
                          ↻ {en ? "Draw again" : "Bói lại"}
                        </button>
                      )}
                    </>
                  )}
                  {/* 25/11 (Kir): bỏ nút 💡 Dạy Lomi — câu bí vẫn tự ghi vào lomi_unanswered để ban quản trị xem. */}
                  {AI_ENABLED && !m.note && m.ask && quota?.member && left !== 0 && i === history.length - 1 && (
                    <button onClick={() => void send(m.ask!, true)} className="font-semibold text-primary">
                      {t("ai.askAi")}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        {daily && !en && (
          <LomiDailyCard
            uid={user.id}
            name={displayName(loadMem(user.id), profile?.full_name)}
            onClose={() => setDaily(false)}
            onDetail={() => {
              setDaily(false);
              void send("Bói một lá cho hôm nay");
            }}
          />
        )}
        {busy && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-2xl rounded-bl-md px-3 py-2 text-sm text-muted-foreground animate-pulse">
              {t("ai.thinking")}
            </div>
          </div>
        )}
        {err && <div role="alert" className="text-center text-sm text-destructive px-4">{err}</div>}
        <div ref={endRef} />
      </div>
      </div>
      {chatScroll.showLatest && (
        <div className="flex shrink-0 justify-center border-t bg-background py-1">
        <button type="button" onClick={chatScroll.jumpToLatest}
          className="flex min-h-9 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ArrowDown className="h-4 w-4 text-primary" /> {en ? "Latest messages" : "Tin nhắn mới nhất"}
        </button>
        </div>
      )}
      </div>

      {/* 27/11 tối: báo một lần khi Lomi bắt đầu nhờ AI (Điều khoản mục Lomi ghi chi tiết). Không nêu tên nhà cung cấp (Kir 22/11). */}
      <Dialog open={aiNotice} onOpenChange={(o) => !o && setAiNotice(false)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>💬 Lomi có nhờ AI trả lời</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground -mt-1">
            Để hiểu đúng ý bạn, Lomi gửi tin nhắn của bạn (trừ câu chào hỏi ngắn) kèm vài tin gần đây tới <b>dịch vụ AI ở nước ngoài</b>. Lomi không gửi kèm tên tài khoản hay số điện thoại; câu có dấu hiệu nguy hiểm, cấp cứu luôn được Lomi trả lời trên máy.
          </p>
          <p className="text-xs text-muted-foreground">Lúc dịch vụ chính quá tải, Lomi có thể nhờ gói miễn phí của dịch vụ AI khác — gói miễn phí có thể dùng nội dung để cải thiện dịch vụ của họ. Đừng nhập số CCCD, tài khoản ngân hàng, mật khẩu vào Lomi nha.</p>
          <button onClick={() => setAiNotice(false)} className="rounded-xl bg-gradient-brand text-white text-sm font-semibold py-2.5 mt-1">
            OK
          </button>
        </DialogContent>
      </Dialog>

      {/* ⁉️ Báo câu trả lời cho ban quản trị (01/10) — admin xem ở Quản trị → Lomi học hỏi và dạy lại Lomi. */}
      <Dialog open={fbIdx !== null} onOpenChange={(o) => !o && !fbBusy && setFbIdx(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Góp ý câu trả lời</DialogTitle>
            <DialogDescription>Câu trả lời và góp ý được gửi tới ban quản trị qua hệ thống phản hồi hiện có.</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground -mt-2">Câu này sẽ được gửi cho ban quản trị để dạy lại Lomi. Cảm ơn ấy nhiều nha 🍀</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["unknown", "🤔 Lomi chưa biết"],
                ["wrong", "❌ Trả lời sai"],
                ["offtopic", "🙃 Lạc đề, không đúng ý"],
                ["other", "💬 Khác"],
              ] as [FeedbackReason, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setFbReason(k)}
                className={cn(
                  "text-xs rounded-xl border px-2 py-2 text-left transition",
                  fbReason === k ? "border-primary bg-primary/10 text-primary font-semibold" : "hover:bg-accent",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <textarea
            aria-label="Ghi chú phản hồi"
            value={fbNote}
            onChange={(e) => setFbNote(e.target.value.slice(0, 500))}
            placeholder="Ấy muốn Lomi trả lời thế nào? (không bắt buộc)"
            rows={3}
            className="w-full rounded-xl border bg-background px-3 py-2 text-sm resize-none"
          />
          <button
            disabled={fbBusy}
            onClick={async () => {
              if (fbIdx === null || feedbackLockRef.current || history[fbIdx]?.reported) return;
              const m = history[fbIdx];
              const um = [...history.slice(0, fbIdx)].reverse().find((x) => x.role === "user");
              // Câu người dùng gõ NGUYÊN VĂN là nguồn gốc — không gửi câu đã chuẩn hoá.
              const askedQ = um?.raw ?? um?.content ?? "";
              setFbBusy(true);
              feedbackLockRef.current = true;
              let ok = false;
              try {
                ok = await sendFeedback(askedQ, m?.content ?? "", fbReason, fbNote);
              } catch {
                // Keep the dialog and note for a retry; no new data is sent.
              } finally {
                feedbackLockRef.current = false;
                setFbBusy(false);
              }
              if (!ok) return void toast.error("Gửi chưa được, ấy thử lại sau nha 🥲");
              setMsgs((prev) => {
                const next = prev.map((x, j) => (j === fbIdx ? { ...x, reported: true } : x));
                try {
                  saveHistory(user.id, next);
                } catch {
                  /* bỏ qua */
                }
                return next;
              });
              setFbIdx(null);
              toast.success("Đã gửi ban quản trị rồi nè! Cảm ơn ấy đã giúp Lomi học hỏi 🙂‍↕️");
            }}
            className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60"
          >
            {fbBusy ? "Đang gửi…" : "Gửi cho ban quản trị"}
          </button>
        </DialogContent>
      </Dialog>

      {(
        <>
        {showStickers && (
          <div className="border-t bg-card animate-in slide-in-from-bottom-2 fade-in duration-200">
            <LomiStickerGrid onPick={sendSticker} className="grid grid-cols-5 gap-1 p-2 max-h-56 overflow-y-auto" />
          </div>
        )}
        {/* 18/11 — chọn chủ đề (gợi ý mềm, chạm lại để bỏ chọn). 22/11 (Kir): làm lại cho hiện đại — biểu tượng thay emoji,
            nền nhạt, nút đang chọn tô gradient; mép phải mờ dần để thấy còn kéo ngang được. */}
        <div className="relative shrink-0 border-t bg-background">
          <div
            className="flex gap-2 overflow-x-auto px-3 pt-2.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,black_85%,transparent)]"
            role="tablist"
            aria-label="Chủ đề"
          >
            {LOMI_TABS.map((tb) => {
              const on = tab === tb.id;
              const Icon = TAB_ICON[tb.id];
              return (
                <button
                  key={tb.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(on ? null : tb.id)}
                  className={cn(
                    "shrink-0 min-h-10 inline-flex items-center gap-1.5 rounded-full pl-1 pr-3 py-1 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60 text-foreground/80 ring-1 ring-border/60 hover:bg-muted",
                  )}
                >
                  <span className={cn("grid place-items-center w-6 h-6 rounded-full", on ? "bg-primary-foreground/15" : "bg-background text-primary")}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  {tb.label}
                </button>
              );
            })}
            <span className="shrink-0 w-6" aria-hidden />
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitInput();
          }}
          className="lomi-composer shrink-0 bg-background px-3 pt-2 flex items-end gap-2"
        >
          <button
            type="button"
            onClick={() => {
              setShowStickers((v) => !v);
              setShowTop(false);
            }}
            aria-label="Sticker"
            className={cn(
              "w-9 h-10 shrink-0 rounded-full grid place-items-center transition",
              showStickers ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-accent",
            )}
          >
            <Smile className="w-5 h-5" />
          </button>
          <textarea
            ref={inputRef}
            aria-label={en ? "Message to Lomi" : "Tin nhắn cho Lomi"}
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, 1000))}
            onFocus={() => setShowTop(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !window.matchMedia("(pointer: coarse)").matches) {
                e.preventDefault();
                submitInput();
              }
            }}
            rows={1}
            placeholder={(lang === "vi" && LOMI_TABS.find((x) => x.id === tab)?.placeholder) || t("ai.placeholder")}
            className="min-w-0 flex-1 resize-none rounded-2xl border bg-muted/40 px-3 py-2 text-base leading-6 max-h-32 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            aria-label={t("common.send")}
            className="w-10 h-10 shrink-0 rounded-full bg-primary text-primary-foreground grid place-items-center disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BONG BÓNG LOMI (26/09 theo ý Kir) — linh vật Lomi nổi trên màn hình, chạm để mở khung chat AI
// dạng bảng trượt lên (không rời trang đang xem).
// • Kéo THẢ Ở ĐÂU CŨNG ĐƯỢC (trong vùng giữa thanh tiêu đề và thanh điều hướng) — không tự dính mép.
// • Thả SÁT MÉP trái/phải → Lomi nấp nửa người ở mép cho đỡ chiếm chỗ; chạm để ra lại.
// • Biểu cảm (robot, 27/09): bị kéo → mắt tròn xoe, người nghiêng theo hướng kéo; lắc qua lại
//   mạnh → mắt xoắn ốc; thả xuống → mắt cười ^ ^; chạm → mắt trái tim rồi mở chat; để yên lâu →
//   ngủ gật "z z"; mắt nhìn theo ngón tay/chuột, rảnh thì tự chớp/nheo/nháy mắt. Có tiếng nhỏ
//   khi chạm/kéo (tắt được bằng nút loa trong khung chat — xem lib/lomiSound.ts).
// • Vị trí lưu trên máy (localStorage). Ẩn ở trang có ô nhập phía dưới (chat, cộng đồng) và màn quẹt.
// ─────────────────────────────────────────────────────────────────────────────
const BUBBLE_KEY = "lmld:lomi-bubble-v3";
const GREET_KEY = "lmld:lomi-greet-day";
type BubblePos = { x: number; y: number; tucked: false | "left" | "right" }; // x, y = tỉ lệ 0..1
const SIZE = 72; // 28/09: to hơn 1 chút theo ý Kir (trước 60)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function readPos(): BubblePos {
  try {
    const p = JSON.parse(localStorage.getItem(BUBBLE_KEY) || "null");
    if (p && typeof p.x === "number" && typeof p.y === "number")
      return { x: clamp01(p.x), y: clamp01(p.y), tucked: p.tucked === "left" || p.tucked === "right" ? p.tucked : false };
  } catch {
    /* bỏ qua */
  }
  return { x: 1, y: 1, tucked: false };
}

export function AiBubble() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { pathname, search } = useLocation();
  const nav = useNavigate();
  const [pos, setPos] = useState<BubblePos>(readPos);
  const [drag, setDrag] = useState<{ x: number; y: number; tilt: number } | null>(null);
  const [mood, setMood] = useState<LomiMood>("idle");
  const [look, setLook] = useState(0);
  const [say, setSay] = useState<string | null>(null);
  const [hop, setHop] = useState(false);
  const [, force] = useState(0);
  const start = useRef<{
    px: number;
    py: number;
    moved: boolean;
    lastX: number;
    lastT: number;
    dir: number;
    flips: number[];
    dizzy: boolean;
  } | null>(null);
  const moodTimer = useRef<number>();
  const lastTouch = useRef(Date.now());

  const setMoodFor = (m: LomiMood, ms: number) => {
    window.clearTimeout(moodTimer.current);
    setMood(m);
    moodTimer.current = window.setTimeout(() => setMood("idle"), ms);
  };
  const touch = () => {
    lastTouch.current = Date.now();
  };

  // Lời chào nhỏ mỗi ngày 1 lần.
  useEffect(() => {
    if (!user) return;
    const today = new Date().toDateString();
    try {
      if (localStorage.getItem(GREET_KEY) === today) return;
      localStorage.setItem(GREET_KEY, today);
    } catch {
      return;
    }
    const a = window.setTimeout(() => {
      setSay(t("ai.greet"));
      setMoodFor("happy", 2500);
    }, 1500);
    const b = window.setTimeout(() => setSay(null), 6500);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Liếc mắt nhìn quanh + ngủ gật khi để yên lâu.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (start.current) return;
      const idleFor = Date.now() - lastTouch.current;
      setMood((m) => {
        if (idleFor > 45000 && m === "idle") return "sleepy";
        return m;
      });
      if (idleFor < 45000) {
        const r = Math.random();
        setLook(r < 0.33 ? -1 : r < 0.66 ? 1 : 0);
        window.setTimeout(() => setLook(0), 1400);
      }
    }, 7000);
    const onResize = () => force((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BUBBLE_KEY, JSON.stringify(pos));
    } catch {
      /* bỏ qua */
    }
  }, [pos]);

  const hidden =
    !user ||
    pathname.startsWith("/tro-ly-ai") ||
    pathname.startsWith("/tin-nhan/") ||
    pathname.startsWith("/cong-dong") ||
    pathname.startsWith("/cuoc-goi") ||
    pathname.startsWith("/auth") ||
    (pathname.startsWith("/quet") && VR(/tab=swipe/).test(search));

  if (hidden) return null;

  // Vùng được phép đặt Lomi: dưới thanh tiêu đề, trên thanh điều hướng, cách 2 mép 8px.
  const bounds = () => {
    const css = getComputedStyle(document.documentElement);
    const top = (parseFloat(css.getPropertyValue("--header-h")) || 56) + 8;
    const bottom = window.innerHeight - (parseFloat(css.getPropertyValue("--bottom-nav-h")) || 80) - SIZE - 8;
    const left = 8;
    const right = window.innerWidth - SIZE - 8;
    return { top, bottom: Math.max(top + 1, bottom), left, right: Math.max(left + 1, right) };
  };
  const b = bounds();
  const topPx = b.top + pos.y * (b.bottom - b.top);
  const leftPx =
    pos.tucked === "left"
      ? -SIZE / 2
      : pos.tucked === "right"
        ? window.innerWidth - SIZE / 2
        : b.left + pos.x * (b.right - b.left);

  const onDown = (e: React.PointerEvent) => {
    touch();
    start.current = {
      px: e.clientX,
      py: e.clientY,
      moved: false,
      lastX: e.clientX,
      lastT: performance.now(),
      dir: 0,
      flips: [],
      dizzy: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    if (!s.moved && Math.hypot(e.clientX - s.px, e.clientY - s.py) < 6) return;
    if (!s.moved) {
      s.moved = true;
      window.clearTimeout(moodTimer.current);
      setMood("wee");
      setSay(null);
      lomiSound("wee");
    }
    const now = performance.now();
    const dx = e.clientX - s.lastX;
    const dt = Math.max(1, now - s.lastT);
    const vx = dx / dt; // px/ms
    // Đếm số lần đổi hướng kéo ngang nhanh → lắc qua lắc lại thì chóng mặt.
    const dir = Math.abs(dx) > 3 ? Math.sign(dx) : 0;
    if (dir && s.dir && dir !== s.dir) s.flips.push(now);
    if (dir) s.dir = dir;
    s.flips = s.flips.filter((ts) => now - ts < 1400);
    if (!s.dizzy && s.flips.length >= 4) {
      s.dizzy = true;
      setMood("dizzy");
      lomiSound("dizzy");
      setSay(t("ai.dizzy"));
      try {
        navigator.vibrate?.([15, 40, 15]);
      } catch {
        /* bỏ qua */
      }
    }
    s.lastX = e.clientX;
    s.lastT = now;
    const tilt = Math.max(-28, Math.min(28, vx * 22));
    setDrag({ x: e.clientX - SIZE / 2, y: e.clientY - SIZE / 2, tilt });
  };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    touch();
    if (!s) return;
    if (!s.moved) {
      // Chạm: đang nấp mép → ra lại; đang ngủ → thức dậy; bình thường → vui rồi mở chat.
      setSay(null);
      if (pos.tucked) {
        lomiSound("pop");
        setPos({ ...pos, tucked: false });
        setMoodFor("happy", 900);
        return;
      }
      if (mood === "sleepy") {
        setMoodFor("excited", 900);
        lomiSound("greet");
        setSay(t("ai.wake"));
        window.setTimeout(() => setSay(null), 1800);
        return;
      }
      setMoodFor("excited", 700);
      lomiSound("pop");
      setHop(true);
      window.setTimeout(() => {
        setHop(false);
        // 01/10 (theo ý Kir): chạm Lomi = mở trang chat riêng như mở đoạn chat với 1 người (không còn bảng nổi
        // đè lên trang đang xem — trang nền không còn cuộn được phía sau).
        nav("/tro-ly-ai");
      }, 300);
      return;
    }
    const W = window.innerWidth;
    const { top, bottom, left, right } = bounds();
    const tucked = e.clientX < 22 ? "left" : e.clientX > W - 22 ? "right" : false;
    const x = clamp01((e.clientX - SIZE / 2 - left) / (right - left));
    const y = clamp01((e.clientY - SIZE / 2 - top) / (bottom - top));
    setPos({ x: tucked === "left" ? 0 : tucked === "right" ? 1 : x, y, tucked });
    setDrag(null);
    setHop(true);
    window.setTimeout(() => setHop(false), 300);
    if (s.dizzy) {
      setMoodFor("dizzy", 2200);
      window.setTimeout(() => setSay(null), 2200);
    } else {
      setMoodFor("happy", 1000);
      lomiSound("happy");
    }
    try {
      navigator.vibrate?.(8);
    } catch {
      /* bỏ qua */
    }
  };

  const onRight = (drag ? drag.x : leftPx) > window.innerWidth / 2;
  const style: React.CSSProperties = drag
    ? { left: drag.x, top: drag.y, transition: "none" }
    : { left: leftPx, top: topPx };
  // Nấp mép: nghiêng đầu ló vào trong, mắt nhìn vào giữa màn hình.
  const peekTilt = pos.tucked === "left" ? 20 : pos.tucked === "right" ? -20 : 0;
  const lookNow = pos.tucked === "left" ? 1 : pos.tucked === "right" ? -1 : look;

  return (
    <>
      <button
        type="button"
        aria-label={t("ai.title")}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          start.current = null;
          setDrag(null);
          setMood("idle");
        }}
        style={{ ...style, width: SIZE, height: SIZE + 4, touchAction: "none" }}
        className={cn(
          "fixed z-40 grid place-items-center select-none drop-shadow-[0_6px_10px_rgba(8,145,178,0.35)] transition-[top,left,opacity] duration-300 ease-out",
          pos.tucked && !drag && "opacity-90",
          hop && "lomi-hop",
        )}
      >
        <span
          className="block transition-transform duration-200 ease-out"
          style={{
            transform: drag
              ? `rotate(${drag.tilt}deg) scale(1.08)`
              : `rotate(${peekTilt}deg)`,
          }}
        >
          <LomiMascot size={SIZE} mood={mood} look={lookNow} track={!drag && !pos.tucked} />
        </span>
        {say && !pos.tucked && (
          <span
            className={cn(
              "absolute bottom-full mb-2 w-max max-w-[180px] rounded-2xl bg-card border shadow-lg px-3 py-1.5 text-xs font-semibold text-foreground text-left animate-in fade-in zoom-in-95 duration-200 pointer-events-none",
              onRight ? "right-0 rounded-br-sm" : "left-0 rounded-bl-sm",
            )}
          >
            {say}
          </span>
        )}
      </button>

    </>
  );
}

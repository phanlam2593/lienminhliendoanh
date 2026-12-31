import {kitchenRequest, type Kitchen, type RecipeRequest} from "./lomiKitchen";
import { exactFaq, faqById } from "./lomiFaq";
import { Q_DAILY, SCOPE_CHIPS } from "./lomiChat";
import { layerOf, type Layer } from "./lomiRouter";
import { nextReadingQuestion, detectTarot, isTarotMore, isTarotRedo, TAROT_MODE, TAROT_SUGGEST } from "./tarot";
import { CHIP_THEME, HEART_CHIPS } from "./lomiHeart";
import type { BusinessType } from "./types";
import { businessShortcuts, searchShortcuts, shortcuts } from "./lomiQuickTargets";
import { DISHES, detectDish, detectSearch, type SearchIntent } from "./lomiSearch";
import { topicFromChip, type BizTopic } from "./bizAdvisor";
import type { Topic } from "./lomiTopics";

type Source = { kitchen?:Kitchen; search?: SearchIntent; dish?:string; dishAsk?:{shown?:string[]}; content: string; routed?: string; quick?: string[]; splitQuestion?: string } & Record<string, unknown>;
type Payload =
  | {intent:"food";kind:"recipe";request:RecipeRequest}
  | { intent:"faq"; kind:"answer"; id:string }
  | { intent:"heart"|"biz"|"health"|"faq"|"tarot"; kind:"open" }
  | { intent:"food"; kind:"suggest"; drink:boolean; avoid?:string[] }
  | { intent:"food"; kind:"dish"; id:string; near?:boolean; more?:boolean }
  | { intent:"food"; kind:"search"; search:SearchIntent; more?:boolean }
  | { intent:"biz"; kind:"consult"; topic:BizTopic }
  | { intent:"biz"; kind:"moreIdeas"|"changeBusiness" }
  | { intent:"health"; kind:"medical"; id:string }
  | { intent:"heart"; kind:"theme"; theme:string }
  | { intent:"biz"; kind:"business"; business:BusinessType }
  | { intent:"biz"; kind:"advise"; topic:BizTopic }
  | { intent:"tarot"; kind:"draw"; question:string; layout?:string }
  | { intent:"tarot"; kind:"mode"; mode:typeof TAROT_MODE[string] }
  | { intent:"tarot"; kind:"more"|"redo" }
  | { intent:Layer; kind:"continue"; index:number }
  | { intent:Layer; kind:"prompt" };

export type ChatAction = Payload & { label:string; text:string };
export const DAY3_ASK = "Bói 3 lá: hôm nay của mình sẽ thế nào?";

export function topicAction({key,label,prompt}: Topic): ChatAction {
  const text = prompt ?? label;
  const data = {label,text};
  if (key.startsWith("faq:") && faqById(key.slice(4)))
    return {...data,kind:"answer",intent:"faq",id:key.slice(4)};
  switch (key) {
    case "daily": return {...data,kind:"draw",intent:"tarot",question:""};
    case "tarot": case "heart": case "health": case "biz": return {...data,kind:"open",intent:key};
    case "food": case "drink": return {...data,kind:"suggest",intent:"food",drink:key==="drink"};
    case "love": case "mind": return {...data,kind:"prompt",intent:"heart"};
    default: return {...data,kind:"prompt",intent:"unknown"};
  }
}

export function replyDomain(m:Source): Layer {
  // tarotBack is a bookmark across unrelated turns, not the current answer.
  const layer = layerOf(m.tarotBack ? {...m,tarotBack:undefined} : m);
  if (layer === "safety") return layer;
  if (m.routed === "faq-pair" || m.routed === "scope-app") return "faq";
  if (m.bizPick || m.bizTopicPick) return "biz";
  if (m.tarotTopics || m.tarotPiles || m.routed?.startsWith("frame-tarot-")) return "tarot";
  return layer;
}

// Rebuild from the originating message, including histories saved before actions existed.
// Never deserialize an executable command from local storage.
export function nextReadingAction(label:string): ChatAction | undefined {
  const question = nextReadingQuestion(label);
  if (question) return {kind:"draw",intent:"tarot",label,text:label,question};
}

export function quickAction(m:Source, label:string, index:number, business?:BusinessType): ChatAction {
  const data = {label,text:label};
  const next = nextReadingAction(label);
  if (next) return next;
  if (m.splitQuestion === label) return {...data,kind:"prompt",intent:"unknown"};
  const request = kitchenRequest(label,m.kitchen);
  if(request) return {...data,kind:"recipe",intent:"food",request};
  if (m.bizPick && business) return {...data,kind:"business",intent:"biz",business};
  if (HEART_CHIPS.includes(label)) return {...data,kind:"theme",intent:"heart",theme:CHIP_THEME[label]};
  if (label === SCOPE_CHIPS[0]) return {...data,kind:"open",intent:"tarot"};
  if (label === SCOPE_CHIPS[1]) return {...data,kind:"open",intent:"heart"};
  if (label === SCOPE_CHIPS[2]) return {...data,kind:"open",intent:"health"};
  if (label === SCOPE_CHIPS[3]) return {...data,kind:"open",intent:"faq"};
  if (label === Q_DAILY) return {...data,kind:"draw",intent:"tarot",question:""};
  if (label === shortcuts.talk) return {...data,kind:"open",intent:"heart"};
  if (label === shortcuts.business) return {...data,kind:"open",intent:"biz"};
  const consult = businessShortcuts.get(label);
  if (consult) return {...data,kind:"consult",intent:"biz",topic:consult};
  if (m.biz && label === "Thêm ý khác") return {...data,kind:"moreIdeas",intent:"biz"};
  if (m.biz && label === "Đổi loại hình") return {...data,kind:"changeBusiness",intent:"biz"};
  if (label === shortcuts.meal || label === "Hôm nay ăn gì? 🎲" || label === shortcuts.drink)
    return {...data,kind:"suggest",intent:"food",drink:label===shortcuts.drink};
  if (m.search?.mode === "find" && (label === shortcuts.offersOnly || label === shortcuts.clearOffer))
    return {...data,kind:"search",intent:"food",search:{...m.search,offer:label === shortcuts.offersOnly}};
  if (m.search && label.startsWith("📍 Tìm "))
    return {...data,kind:"search",intent:"food",search:{...m.search,near:true}};
  if (m.search && (label==="Đổi chỗ khác" || label==="Đổi món khác"))
    return {...data,kind:"search",intent:"food",search:m.search,more:true};
  const shop = /^(?:🔎 )?Tìm quán (.+?)( gần đây)?$/u.exec(label);
  if (shop && !searchShortcuts.has(label) && !exactFaq(label)) {
    const dish = DISHES.find(d=>d.name.split(/[,(]/)[0].trim().toLowerCase()===shop[1].toLowerCase()) ?? detectDish(shop[1]);
    if (dish) return {...data,kind:"dish",intent:"food",id:dish.id,near:!!shop[2]};
  }
  if (searchShortcuts.has(label)) {
    const search = detectSearch(label);
    if (search) return {...data,kind:"search",intent:"food",search};
  }
  if (m.dish && label==="🔁 Quán khác") return {...data,kind:"dish",intent:"food",id:m.dish,more:true};
  if (label==="🎲 Đồ uống khác" || label==="🎲 Món khác")
    return {...data,kind:"suggest",intent:"food",drink:label==="🎲 Đồ uống khác",
      avoid:m.dishAsk?.shown ?? (m.dish ? [m.dish] : [])};
  const mode = Object.prototype.hasOwnProperty.call(TAROT_MODE,label) && TAROT_MODE[label];
  if (mode) return {...data,kind:"mode",intent:"tarot",mode};
  const intent = replyDomain(m);
  if (m.tarot || m.tarotRef) {
    if (isTarotMore(label)) return {...data,kind:"more",intent:"tarot"};
    if (isTarotRedo(label)) return {...data,kind:"redo",intent:"tarot"};
  }
  if (m.tarotAwait && !m.tarotPiles && !m.tarotTopics && !m.tarotPrompt &&
      (TAROT_SUGGEST.some(x=>x.vi===label || x.en===label) ||
       Object.values(TAROT_MODE).some(x=>x.quick?.includes(label))))
    return {...data,kind:"draw",intent:"tarot",question:label==="Thông điệp hôm nay" || label==="Today's message" ? "" : label};
  if (/^bói(?: xem|:| tarot)/iu.test(label)) {
    const request = detectTarot(label);
    if (request) return {...data,kind:"draw",intent:"tarot",question:request.question};
  }
  if (m.dishAsk) {
    const dish = DISHES.find(d=>d.label===label);
    if (dish) return {...data,kind:"dish",intent:"food",id:dish.id};
  }
  const topic = m.biz ? topicFromChip(label) : undefined;
  if (topic) return {...data,kind:"advise",intent:"biz",topic};
  const faq = exactFaq(label);
  if (faq) return {...data,kind:"answer",intent:"faq",id:faq.id};
  if (intent==="health" && m.med && typeof m.med === "object" && "id" in m.med && typeof m.med.id==="string")
    return {...data,kind:"medical",intent,id:m.med.id};
  return {...data,kind:"continue",intent,index};
}

export function conflicts(expected:Layer, actual:Layer) {
  // No evidence of a conflicting domain for plain text, clarification or a refusal.
  const concrete = (x:Layer) => !["unknown","chat","safety","askback"].includes(x);
  return concrete(expected) && concrete(actual) && expected !== actual;
}

// For free text, require two signals before rejecting an otherwise valid specialist
// answer. Never infer an intent from the previous tab alone.
export function agreedIntent(route: import("./viCore").Route,
  classification: ReturnType<typeof import("./lomiClassify").classTop>): Layer {
  const {top,score,margin} = route;
  if (!top || top==="safety" || margin<4 || score[top]<7 || !classification || classification.p<.85) return "unknown";
  const domain = top==="app" ? "faq" : top;
  return classification.label===domain ? domain : "unknown";
}

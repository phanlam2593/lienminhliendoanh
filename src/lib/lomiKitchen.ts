import {requestCore,withoutObject} from "./viRequest";
import {recipeSubstitution} from "./lomiCookFollow";
import {recipeByName,recipeText,recipeNames} from "./lomiCook";
import {resolveReference,resolveSelection} from "./viReference";

export type Kitchen = {names:string[]; origin?:string[]; people?:number; pending?:View; missing?:string};
type View = "ingredients"|"time"|"steps";
export type RecipeRequest = {name:string; view:View; people?:number; missing?:string};
const labels:Record<View,string> = {
  ingredients:"Nguyên liệu", time:"Thời gian nấu", steps:"Xem cách làm",
};
const views = Object.keys(labels) as View[];
const counts = ["","một","hai","ba","bốn","năm","sáu","bảy","tám","chín","mười"];
const count = (word:string) => /^\d+$/.test(word) ? Number(word) : counts.indexOf(word);
const numeral = [String.raw`\d+`,...counts.slice(1)].join("|");
const unit = "(?:người|suất|phần)";
const serving = new RegExp(`(?:^| )(${numeral})(?: *(?:[-–]|đến|hoặc) *(${numeral}))? ${unit}(?= |$)`,"u");
const correction = new RegExp(`^không phải (?:${numeral})(?: ${unit})?,? (?:mà )?là `,"u");
function peopleIn(text:string){
  const found = serving.exec(text);
  // A range needs clarification through the same gate as unsupported quantities.
  return found?.[2] ? 0 : found ? count(found[1]) : undefined;
}
function choices(k:Kitchen, current?:View) {
  if(k.names.length>1) return k.names.map(name=>"🍳 Cách nấu "+name);
  return views.filter(v=>v!==current).map(v=>labels[v]);
}
export function kitchenPlan(plan:{content:string;names:string[]}, text:string){
  if(!plan.names.length) return {content:plan.content};
  const people=peopleIn(text.toLowerCase().replace(/[?!.]+$/u,""));
  const kitchen:Kitchen={names:plan.names,people};
  const name=plan.names[0];
  if(plan.names.length===1 && people!==undefined){
    const ingredients=recipeAnswer({name,people,view:"ingredients"});
    if(ingredients && !ingredients.quick) return ingredients;
    if(ingredients) return {content:plan.content+"\n\n"+ingredients.content,kitchen,quick:[labels.time]};
  }
  return {content:plan.content,kitchen,quick:choices(kitchen,"steps")};
}

// Only accept a reference to a dish in the immediately preceding cooking reply.
export function kitchenRequest(text:string, k?:Kitchen):RecipeRequest|undefined {
  if (!k && text.startsWith("🍳 Cách nấu ")) {
    const name=text.slice("🍳 Cách nấu ".length);
    if(recipeByName(name)) return {name,view:"steps"};
  }
  if(!Array.isArray(k?.names) || !k.names.length || !k.names.every(recipeByName)) return;
  const n=text.normalize("NFC").toLowerCase().replace(/[?!.]+$/u,"").trim();
  const corrected=n.replace(correction,"");
  const requested=peopleIn(corrected);
  const people=requested ?? k.people;
  const rest=corrected.replace(serving," ").replace(/\s+/gu," ").trim();
  if(k.names.length>1){
    const named=k.names.find(name=>text==="🍳 Cách nấu "+name);
    const i=resolveReference(rest.replace(/(^| )món /u,"$1mục "),k.names.length);
    const name=named ?? (typeof i==="number" ? k.names[i] : undefined);
    if(name) return {name,people,view:k.pending ?? (requested!==undefined ? "ingredients" : "steps")};
    return;
  }
  const name=k.names[0];
  const missing=k.missing;
  const ask=corrected.replace(/^(?:(?:vậy|thế|còn|món này thì|món này|món đó|cho mình hỏi|cho em hỏi|mình|em|anh|tôi) )+/u,"")
    .replace(/(?: thôi| thì sao| nhé| nha| ạ| vậy| đi)+$/u,"");
  const base=ask.replace(serving," ").replace(/\s+/gu," ").trim()
    .replace(/^(?:ý (?:mình|em|anh|tôi) là|đổi (?:thành|sang)|tăng lên|giảm (?:còn|xuống)|chỉ)(?: |$)/u,"").replace(/(?:^| )(?:nấu cho|làm cho|cho|nhà|nhà mình)\s*$/u,"").trim();
  if (k.pending==="ingredients" && count(n)>=0) return {name,missing,people:count(n),view:"ingredients"};
  const direct=views.find(v=>labels[v].toLowerCase()===n);
  if(direct) return {name,people,missing,view:direct};
  if((!base && serving.test(n)) || /^(?:nguyên liệu(?: chính| gồm những gì| cần gì| là gì)?|(?:cần |phải )?(?:mua |chuẩn bị )?(?:những gì|nguyên liệu gì|bao nhiêu nguyên liệu)|(?:cần|mua|chuẩn bị|cần mua|cần chuẩn bị) gì|định lượng|khẩu phần|danh sách nguyên liệu)$/u.test(base))
    return {name,people,missing,view:"ingredients"};
  if(/^(?:(?:nấu|làm|mất|tốn|cần|hết) )+(?:bao lâu|bao nhiêu phút|mấy phút)(?: thì (?:chín|được))?$|^(?:bao lâu|mấy phút)$/u.test(ask))
    return {name,people,missing,view:"time"};
  if(/^(?:cách (?:nấu|làm)|các bước|làm thế nào|nấu sao|xem lại công thức)$/u.test(ask))
    return {name,people,missing,view:"steps"};
}

// Keep the menu separate from the current recipe and its detail buttons.
function dishMenu(k?:Kitchen) {
  if(!Array.isArray(k?.names)) return;
  const list=k.names.length>1 ? k.names : k.origin;
  if(Array.isArray(list) && list.length>1 && list.every(recipeByName) &&
      list.includes(k.names[0]) && new Set(list).size===list.length) return list;
}

// Parse the dish reference separately from the requested detail. Both parts
// must be understood before an earlier cooking reply can take this turn.
function dishFollow(text:string,k:Kitchen,list:string[]) {
  const n=text.normalize("NFC").trim().toLowerCase().replace(/[?!.]+$/u,"").replace(/\s+/gu," ")
    .replace(/(?:kế tiếp|tiếp theo)/gu,"tiếp").replace(/ thì sao(?: ạ| nhỉ)?$/u,"");
  if(!/(?:^| )món /u.test(n)) return;
  const cursor=k.names.length===1 ? list.indexOf(k.names[0]) : undefined;
  const ref=n.replace(/(^| )món /gu,"$1mục ");
  const subset=resolveSelection(ref,list.length,cursor);
  let position:ReturnType<typeof resolveReference>;
  if(subset) position=subset!=="ask" && subset.length===1 ? subset[0] : "ask";
  else position=resolveReference(ref,list.length,cursor);
  let detail:RecipeRequest|undefined;
  if(position===undefined){
    const part=/(?:^| )(?:của )?món ((?:thứ |số )?(?:đầu tiên|cuối cùng|[\p{L}\d]+))(?= |$)/u.exec(n);
    if(!part) return;
    position=resolveReference("mục "+part[1],list.length,cursor);
    if(position===undefined) return;
    const rest=n.replace(part[0]," ").trim().replace(/\s+/gu," ");
    detail=kitchenRequest(rest,{names:[list[position==="ask" ? 0 : position]],people:k.people});
    if(!detail) return;
  }
  const people=detail?.people ?? k.people;
  const view=detail?.view ?? k.pending;
  if(position==="ask"){
    const kitchen:Kitchen={names:list,people,pending:view};
    return {content:"Bạn muốn hỏi món nào trong các món vừa gợi ý?",kitchen,quick:choices(kitchen)};
  }
  const name=list[position];
  return recipeAnswer({name,people,view:view ?? "steps",missing:name===k.names[0] ? k.missing : undefined},k);
}

export function recipeAnswer(req:RecipeRequest,previous?:Kitchen){
  const {name,view}=req;
  const d=recipeByName(name);
  if(!d) return;
  const list=dishMenu(previous);
  const origin=list?.includes(name) ? list : undefined;
  const people=req.people ?? 2;
  if(!Number.isInteger(people) || people<1 || people>20)
    return {content:"Lomi có thể ước lượng cho 1–20 người. Bạn muốn tính cho mấy người?",kitchen:{names:[name],origin,missing:req.missing,pending:"ingredients" as const}};
  const substitution=typeof req.missing==="string" ? recipeSubstitution("thiếu "+req.missing,name,d.steps) : undefined;
  const kitchen={names:[name],origin,people,missing:substitution?.ingredient};
  const quick=choices(kitchen,view);
  let content=recipeText(d);
  if(view==="ingredients"){
    const items=Object.entries(d.portion).filter(([item])=>!substitution || !item.endsWith(" "+substitution.ingredient)).map(([item,amount])=>"• "+amount*people+" "+item);
    content=`**${name}** — nguyên liệu chính tham khảo cho ${people} người:\n${items.join("\n")}\n\nĐiều chỉnh theo sức ăn và các món ăn kèm. Nêm gia vị từng ít một rồi nếm lại.`;
  } else if(view==="time"){
    const timing=d.steps.filter(step=>/phút|tiếng|giờ|°C/.test(step));
    content=`**${name}** — khoảng **${d.min} phút** cho một mẻ, chưa tính thời gian ngâm hoặc ướp riêng. Thời gian thực tế tùy lượng nấu và bếp.`+
      (timing.length ? "\n"+timing.map(s=>"• "+s).join("\n") : "");
  }
  if(substitution && view!=="time") content+="\n\n"+substitution.content;
  return {content,kitchen,quick};
}

// A dish can precede or follow the requested detail. Preserve dietary,
// medical and location qualifiers for the specialist routes.
function singleRecipe(text:string):RecipeRequest|undefined {
  const core=requestCore(text);
  if(!core || !/(?:^| )(?:mua|chuẩn bị|nguyên liệu|định lượng|khẩu phần|cần|bao lâu|mấy|bao nhiêu|thời gian|nấu|làm|chế biến|công thức)(?: |$)/u.test(core)) return;
  for(const name of recipeNames){
    const rest=withoutObject(core,name.toLowerCase());
    if(rest===undefined) continue;
    const people=peopleIn(rest);
    const ask=rest.replace(serving," ").replace(/\s+/gu," ").trim()
      .replace(/(?:^| )(?:món|thì|để|cho|của|nấu|làm|chế biến|muốn)(?= |$)/gu," ").replace(/\s+/gu," ").trim();
    let view:View;
    if(/^(?:thời gian|(?:(?:mất|hết|tốn|cần) )?(?:(?:cỡ|chừng|khoảng|tầm) )?(?:bao lâu|(?:mấy|bao nhiêu) (?:phút|tiếng|giờ)))$/u.test(ask))
      view="time";
    else if(/^(?:danh sách nguyên liệu|định lượng|khẩu phần|(?:đi chợ )?(?:cần |phải )?(?:mua |chuẩn bị )?(?:những )?(?:nguyên liệu(?: gì| nào)?|gì))$/u.test(ask))
      view="ingredients";
    else if(/^(?:công thức|các bước|như thế nào|thế nào|kiểu gì|sao)?$/u.test(ask) && /(?:^| )(?:nấu|làm|chế biến|công thức)(?: |$)/u.test(rest))
      view="steps";
    else continue;
    return {name,people,view};
  }
}

// A named ingredient or duration request can open a recipe without an earlier turn.
// Match the whole dish name, leaving only the same short request grammar as a follow-up.
export function namedKitchenRequest(text:string) {
  const n=text.normalize("NFC").trim().toLowerCase().replace(/[?!.]+$/u,"");
  if(!/nguyên liệu|chuẩn bị|định lượng|bao lâu|mấy phút|khẩu phần|cần (?:những )?gì/u.test(n)) return;
  for(const name of recipeNames){
    const key=name.toLowerCase();
    const index=n.indexOf(key);
    if(index<0) continue;
    const rest=(n.slice(0,index).replace(/(?:để )?(?:làm |nấu )?(?:món )?$/u,"")+" "+n.slice(index+key.length)).trim().replace(/\s+/gu," ");
    const request=kitchenRequest(rest,{names:[name]});
    if(request) return request;
  }
}

// Retain the requested detail while the user disambiguates a list of recipes.
export function kitchenTurn(text:string, kitchen?:Kitchen) {
  const named=namedKitchenRequest(text) ?? singleRecipe(text);
  if(named && !(named.view==="steps" && named.people!==undefined)) return recipeAnswer(named);
  const list=dishMenu(kitchen);
  if(kitchen && list){
    const follow=dishFollow(text,kitchen,list);
    if(follow) return follow;
  }
  const request=kitchen && kitchenRequest(text,kitchen);
  if (request) return recipeAnswer(request,kitchen);
  if (!Array.isArray(kitchen?.names) || !kitchen.names.length || !kitchen.names.every(recipeByName)) return;
  if (kitchen.names.length===1) {
    const dish=recipeByName(kitchen.names[0])!;
    const sub=recipeSubstitution(text,dish.name,dish.steps);
    if (sub) return {content:sub.content,kitchen:{...kitchen,missing:sub.ingredient},quick:choices(kitchen)};
    return;
  }
  const detail = kitchenRequest(text,{...kitchen,names:kitchen.names.slice(0,1)});
  const position = resolveReference(text.toLowerCase().replace(/(^| )món /u,"$1mục "),kitchen.names.length);
  if (!detail && position!=="ask") return;
  return {
    content:"Bạn muốn hỏi món nào trong các món vừa gợi ý?",
    kitchen:{...kitchen,people:detail?.people ?? kitchen.people,pending:detail?.view ?? kitchen.pending},
    quick:choices(kitchen),
  };
}

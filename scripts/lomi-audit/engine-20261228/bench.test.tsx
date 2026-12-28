import { it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { chat } from "../lomiChatHarness";
import { exactFaq } from "@/lib/lomiFaq";
import { understandTurn } from "@/lib/viTurn";
import { parseVi } from "@/lib/lomiParse";
import { decideTurn } from "@/lib/lomiTurnRouter";
import { score } from "../../../scripts/lomi-audit/engine-20261228/scoring";
it("frozen internal engine corpus",async()=>{
 const split=process.env.SPLIT ?? "dev";
 const cases=JSON.parse(readFileSync(`scripts/lomi-audit/engine-20261228/${split}.json`,"utf8"));
 const rows=[];
 for(const r of cases) {
  localStorage.clear();
  const previous=r.history ? {layer:"heart" as const,heartTheme:"work",listening:r.expect==="advice"} : undefined;
  const t=understandTurn(r.turns.at(-1),r.turns.at(-1),parseVi(r.turns.at(-1)),previous);
  const decision=decideTurn(t,!!previous,false);
  const history=r.history ? [{role:"user" as const,content:"Mình áp lực vì công việc"},
   {role:"assistant" as const,content:"Bạn muốn kể thêm không?",heart:"work",heartListen:r.expect==="advice"}] : undefined;
  const messages=await chat(r.turns,{seed:7,history});
  const m=messages.at(-1)!;
  rows.push({id:r.id,category:r.category,expect:r.expect,negation:r.negation,subject:r.subject,
   ...score(r,m,r.question ? exactFaq(r.question)?.id : undefined),
   speaker:t.support?.speaker,mode:t.support?.mode,decision:decision?.kind,
   actual:m.routed,contentText:m.content});
 }
 writeFileSync(process.env.OUT!,JSON.stringify(rows,null,2));
 console.log("FROZEN",split,rows.filter(r=>r.action).length,rows.filter(r=>r.content).length,rows.length);
},3600000);

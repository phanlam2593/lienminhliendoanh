// Copy to src/test/tmp to run separately from regression.
import { it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { chat } from "../lomiChatHarness";
import { classify } from "../vibench/vibench";

const read = (name:string) => JSON.parse(readFileSync(name, "utf8"));
it("fixed turn audit", async () => {
  const rows = [];
  for (const source of ["holdout_fable2", "b0/gpt_holdout"]) {
    for (const {id, turns, expect} of read("scripts/lomi-audit/" + source + ".json")) {
      localStorage.clear();
      const messages = await chat(turns, {seed:7});
      const m = messages[messages.length - 1];
      rows.push({source,id,expect,layer:classify({...m,tarotBack:undefined}),content:m.content});
    }
  }
  const memory = [];
  for (const [i,c] of read("src/test/vibench/convo.json").entries()) {
    if (!c.good || (c.t.length < 2 && !c.h?.length)) continue;
    localStorage.clear();
    const messages = await chat(c.t,{seed:1000+i,history:c.h});
    const text = messages[messages.length-1].content;
    memory.push(new RegExp(c.good).test(text) && !(c.bad && new RegExp(c.bad).test(text)));
  }
  writeFileSync(process.env.OUT!,JSON.stringify({rows,memory}));
},3600000);

// Synthetic permutations. Score only the chosen action, not the prose.
import {it} from "vitest";
import {decideTurn} from "@/lib/lomiTurnRouter";
import {understandTurn} from "@/lib/viTurn";
import {parseVi} from "@/lib/lomiParse";

it("speaker and support mode",()=>{
  const scores = new Map<string, number[]>();
  function measure(text:string, goal:string) {
    const previous = {layer:"heart" as const, heartTheme:"work", listening:goal==="advice"};
    const result = decideTurn(understandTurn(text,text,parseVi(text),previous),true,false);
    const actual = result?.kind==="support" ? result.mode : result?.kind;
    const pair = scores.get(goal) ?? [0,0];
    pair[0] += Number(actual===goal);
    pair[1]++;
    scores.set(goal,pair);
  }
  for (const who of ["chị gái tôi","bạn thân mình","đồng nghiệp của tôi","em trai tôi"]) {
    for (const [goal, self, other] of [
      ["listen","tôi chỉ muốn được lắng nghe","muốn xin lời khuyên"],
      ["advice","mình muốn bạn tư vấn","chỉ muốn tâm sự"],
    ]) {
      const indirect=who+" bảo rằng "+other;
      measure(indirect+", còn "+self,goal);
      measure(self+", còn "+indirect,goal);
      measure(who+" nói “"+other+"” nhưng "+self,goal);
      measure(self+" dù "+indirect,goal);
    }
    for (const report of ["nói rằng chỉ muốn được lắng nghe","bảo “mình muốn tâm sự”","nhắn: \"tôi chỉ muốn được lắng nghe\""]) {
      measure(who+" "+report,"other-support");
    }
  }
  console.log("SPEAKERS", JSON.stringify([...scores]));
},120000);

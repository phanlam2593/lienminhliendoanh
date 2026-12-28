import {it} from "vitest";
import {chat} from "../lomiChatHarness";
import {FAQS} from "@/lib/lomiFaq";

it("ordered FAQ subsets and stable numbering",async()=>{
  const scores: Record<string,number[]> = {};
  for(let i=0;i<4;i++){
    const quick=[0,1,2].map(j=>FAQS[12+11*i+7*j].q.vi);
    const history=[{role:"user",content:quick.join(" và ")},
      {role:"assistant",local:true,routed:"faq-pair",quick,content:quick.join("\n")}];
    for(const [q,ids] of [
      ["Mình muốn xem mục đầu và mục cuối",[0,2]],["cho em xem câu ba với câu một",[2,0]],
      ["anh chọn phần 2 và 3",[1,2]],["ý thứ hai rồi đến ý đầu tiên",[1,0]],
      ["cả ba mục",[0,1,2]],["tất cả trừ câu thứ hai",[0,2]],
      ["mục 1 hoặc 2",[]],["câu một và câu bốn",[]],
    ] as const){
      const [m]=await chat([q],{seed:7,history});
      const type=ids.length?"subset":"clarify";
      const positions=quick.map(x=>m.content.indexOf(x));
      const actual=[0,1,2].filter(j=>positions[j]>=0).sort((a,b)=>positions[a]-positions[b]);
      const ok=m.routed==="faq-pair" && JSON.stringify(m.quick)===JSON.stringify(quick) &&
        (ids.length ? actual.join()===ids.join() : /\?/.test(m.content) && !actual.length);
      const pair=scores[type]??=[0,0];
      pair[0]+=Number(ok);
      pair[1]++;
    }
  }
  console.log("SUBSET",JSON.stringify(scores));
},300000);

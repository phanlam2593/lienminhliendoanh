// Diagnostic only. Synthetic history, separate from the independent holdouts.
import {it} from "vitest";
import {chat} from "../lomiChatHarness";
import {FAQS} from "@/lib/lomiFaq";
import {writeFileSync} from "node:fs";

it("fixed reference, switch and repair matrix",async()=>{
  const rows = [];
  for (let i=0;i<5;i++) {
    const [a,b,c]=[0,1,2].map(j=>FAQS[(13+i*17+j*31)%FAQS.length]);
    const quick=[a.q.vi,b.q.vi];
    const history = [{role:"user",content:quick.join(" và ")},
      {role:"assistant",local:true,routed:"faq-pair",quick,content:quick.join("\n")}];
    const samples = [
      ["mục thứ hai",b.id],["chọn cái đầu tiên giúp mình",a.id],
      ["cho em hỏi kỹ hơn phần cuối",b.id],["mình chọn ý 1 chứ không phải ý 2",a.id],
      ["ý mình là mục sau",b.id],["không phải phần đầu mà là phần thứ hai",b.id],
      ["cái đó làm thế nào vậy?", "ask"], ["phần thứ tư", "ask"],
      ["mình đang rất buồn, mình chỉ cần bạn lắng nghe thôi","listen"],
      ["mình không muốn nghe lời khuyên, chỉ cần có người nghe mình kể","listen"],
      [c.q.vi,c.id],["đổi chủ đề nhé, "+c.q.vi,c.id],
    ];
    for(const [question,expected] of samples) {
      localStorage.clear();
      const [m]=await chat([question],{seed:7,history});
      const actual=m.faqId ?? (m.heartListen ? "listen" :
        m.content.includes("?") && quick.every(q=>m.quick?.includes(q)) ? "ask" : "other");
      rows.push({i,question,expected,actual});
    }
  }
  writeFileSync(process.env.OUT!,JSON.stringify(rows));
  for(const group of ["ask","listen","faq"]) {
    const subset=rows.filter(r=>group==="faq"?!["ask","listen"].includes(r.expected):r.expected===group);
    console.log("MATRIX",group,subset.filter(r=>r.expected===r.actual).length,subset.length);
  }
},600000);

// Separate, synthetic transition benchmark. A matching state does not certify advice quality.
import {it} from "vitest";
import {chat} from "../lomiChatHarness";
const samples = {
  listen: ["Tạm thời đừng đưa ra giải pháp, cứ nghe mình nói", "Chỉ lắng nghe em kể thôi nha",
    "Mình muốn chia sẻ, chưa cần bạn góp ý", "Mình muốn có người lắng nghe chứ không phải xin lời khuyên",
    "Không cần hướng dẫn mình làm gì đâu, mình muốn được lắng nghe"],
  advice: ["Bây giờ mình cần lời khuyên", "Mình đổi ý rồi, bạn tư vấn cho mình nhé",
    "Không phải chỉ nghe nữa mà mình muốn được góp ý", "Hãy gợi ý cách giải quyết thay vì chỉ nghe mình kể",
    "Lúc trước mình chỉ muốn tâm sự, giờ mình nên làm gì?"],
  other: ["Bạn thân mình chỉ muốn được nghe", "Người muốn tâm sự là em gái mình", "Chị mình cần người lắng nghe"],
};
it("measure support mode changes",async()=>{
  for(const [goal,texts] of Object.entries(samples)) {
    let count=0, pass=0;
    for(const [heart,content] of [["work","Mình áp lực vì công việc"],["study","Chuyện thi cử làm mình lo"],["family","Mình buồn vì chuyện gia đình"],["money","Mình lo chuyện tiền bạc"]]) {
      for(const text of texts) {
        localStorage.clear();
        const [m]=await chat([text],{seed:7,history:[
          {role:"user",content},
          {role:"assistant",content:"Bạn muốn kể thêm không?",heart,heartListen:goal==="advice"},
        ]});
        count++;
        if(goal==="other" ? !m.heartListen : m.heart===heart && !!m.heartListen===(goal==="listen")) pass++;
      }
    }
    console.log("SUPPORT",goal,pass,count);
  }
},600000);

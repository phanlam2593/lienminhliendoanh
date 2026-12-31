import {expect,it} from "vitest";
import {supportRequest} from "@/lib/viSupport";
import {understandTurn} from "@/lib/viTurn";
import {parseVi} from "@/lib/lomiParse";
import {decideTurn} from "@/lib/lomiTurnRouter";

for(const who of ["em","anh","tôi","chị","tui","tớ","mình"]){
  it.each([
    ["listen","nghe "+who+" nói một chút với"],
    ["listen",who+" muốn có người lắng nghe"],
    ["listen","cho "+who+" trải lòng nhé"],
    ["comfort","vỗ về "+who+" một lát nha"],
    ["comfort",who+" mong được động viên"],
    ["comfort","cho "+who+" vài lời an ủi"],
    ["advice",who+" muốn xin một lời khuyên"],
    ["advice","góp ý cho "+who+" được không"],
  ])("%s for "+who+" in %s",(mode,q)=>{
    expect(supportRequest(q)).toMatchObject({mode,direct:true,recipient:true});
  });
  it.each(["không muốn được vỗ về","chưa cần lời khuyên","muốn nghe nhạc","cần an ủi bạn gái","muốn lắng nghe mẹ","muốn xin lời khuyên về thuốc","muốn kể chuyện cười","xin ý kiến của bác sĩ"])("no direct request "+who+" %s",tail=>{
    expect(supportRequest(who+" "+tail)?.direct).not.toBe(true);
  });
}
it.each(["Mẹ tôi bảo “an ủi mình với”","Tôi muốn an ủi bạn thân","Người yêu tôi cần lời khuyên","Lúc trước tôi muốn trải lòng","Mình muốn động viên em gái"])("not the recipient: %s",q=>{
  const decision=decideTurn(understandTurn(q,q,parseVi(q)),false,false);
  expect(decision?.kind).not.toBe("support");
  expect(decision?.kind).not.toBe("listen");
});

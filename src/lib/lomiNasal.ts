import { asking } from "./lomiHealthAnswers";
import { switchesPatient } from "./lomiSymptomContext";
import { dropNegated } from "./viMatch";

type Previous = { patient?: string; sx?: string[]; med?: { id: string } };
const nasal = /(?:nghẹt|ngạt|tắc|sổ|chảy|ngứa) mũi|(?:nước|dịch) mũi|mũi (?:bị )?(?:nghẹt|ngạt|tắc)/;
const sideOnly = /^(?:chỉ |ở |mỗi |là |còn )*(?:một |1 )?bên (trái|phải)(?: thôi| ạ)?$/;
const colorOnly = /^(?:nó |màu |hơi |đặc |loãng )*(?:xanh|vàng|trong|trắng)(?: đặc| loãng| ạ)?$/;

export function nasalDetail(input: string, prev?: Previous) {
  const raw = input.normalize("NFC").toLowerCase();
  const t = dropNegated(raw)
    .replace(/(?:không|chưa|ko) (?:còn |hề |bị |thấy )*(?:đau|nhức|căng tức|nghẹt mũi|ngạt mũi|chảy nước mũi|ngứa mũi)/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu," ").trim();
  if (/máu|khó thở|đau ngực|ngất|chấn thương|va đập|đập đầu|thuốc|ăn gì|uống gì|trẻ|em bé|sơ sinh|dịch sang|từng bị|năm ngoái|hết rồi/.test(raw)) return;
  const before = switchesPatient(raw, prev?.patient) ? undefined : prev;
  const blocked = before?.sx?.includes("stuffy") || before?.med?.id === "sx-nghet-mui";
  const runny = before?.sx?.includes("runny");
  const explicit = nasal.test(t);
  const side = t.match(sideOnly)?.[1] ?? t.match(/(?:nghẹt|ngạt|tắc) mũi (?:một )?bên (trái|phải)(?: thôi| ạ)?$/)?.[1];
  const pressure = /(?:đau|nhức|căng tức) (?:ở |vùng |hai bên |quanh )*(?:má|gò má|trán)(?= |$)/.test(t);
  // “Màu xanh” có thể tả đờm hoặc dịch mũi nếu cả hai cùng xuất hiện.
  const colorFollow = colorOnly.test(t) && !before?.sx?.includes("phlegm");
  if (!explicit && !((blocked || runny) && (pressure || side || colorFollow))) return;
  const stuffy = /(?:nghẹt|ngạt|tắc) mũi|mũi (?:bị )?(?:nghẹt|ngạt|tắc)/.test(t) || blocked;
  const sx = [...(stuffy ? ["stuffy"] : []), ...(runny || /(?:nước|dịch|sổ|chảy) mũi/.test(t) || colorOnly.test(t) ? ["runny"] : [])];
  const reply = (content: string) => ({ content, sx, label: stuffy ? "nghẹt mũi" : "chảy nước mũi" });
  if (pressure || (explicit && /giảm khứu giác/.test(t)))
    return reply("Nghẹt hoặc chảy mũi kèm " + (pressure ? "**đau vùng má hoặc trán**" : "**giảm khứu giác**") + " có thể gặp khi viêm xoang. Nếu đau tăng, sốt cao hoặc rất mệt, hãy đi khám ngay. Nếu sưng quanh mắt hay nhìn mờ, đến cấp cứu. Bạn bị bao lâu rồi?");
  if (/đau|sốt|mắt|tai|họng|đờm|nước tiểu|nước mắt/.test(t)) return;
  if (side && stuffy)
    return asking(reply("Bạn mô tả **nghẹt mũi bên " + side + "**. Nếu nghẹt cố định một bên kéo dài, tái diễn hoặc kèm dịch hôi, máu, nên khám tai mũi họng. Bạn nghẹt liên tục bên này hay luân phiên hai bên?"), "nasalSide");
  const color = t.match(/(?:nước|dịch) mũi (?:có |màu |hơi |đặc |loãng )*(xanh|vàng|trong|trắng)(?= |$)/)?.[1]
    ?? (colorOnly.test(t) ? t.match(/xanh|vàng|trong|trắng/)?.[0] : undefined);
  if (color === "trong" && (/ngứa mũi|hắt hơi/.test(t) || before?.sx?.includes("sneeze")))
    return { ...reply("**Nước mũi trong kèm hắt hơi hoặc ngứa mũi** có thể gặp khi dị ứng. Để ý xem có liên quan đến bụi, phấn hoa hay thú nuôi không. Tránh tác nhân nghi ngờ và khám nếu triệu chứng kéo dài hoặc ảnh hưởng giấc ngủ."), sx: [...sx, ...(/hắt hơi/.test(t) || before?.sx?.includes("sneeze") ? ["sneeze"] : [])] };
  if (color)
    return asking(reply("Bạn mô tả **dịch mũi " + color + "**. Chỉ dựa vào màu dịch chưa thể kết luận viêm xoang hay cần kháng sinh. Có thể dùng nước muối sinh lý dạng xịt và tránh khói thuốc. Nếu đau mặt tăng, sốt cao hoặc rất mệt, hãy đi khám sớm. Bạn có đau vùng má hoặc trán không?"), "facePressure");
}

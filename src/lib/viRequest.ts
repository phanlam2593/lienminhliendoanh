// Keep accents and every content word. A caller may accept a request only
// when the entire remainder matches an action for the identified object.
const speaker="(?:tôi|tui|mình|em|anh|chị|tớ|con|cháu)";
const lead=new RegExp("^(?:lomi(?: ơi)?|bạn ơi|dạ|cái|tự nhiên|"+speaker+"|cho "+speaker+" (?:hỏi|xin)|(?:chỉ|hướng dẫn|chỉ dẫn)(?: giúp| giùm| dùm)?(?: "+speaker+")?|xin|muốn|cách để|cách|chỗ|làm (?:sao|thế nào) để|trên (?:ilomi|app)) ","u");
const tail=/(?: (?:nhé|nha|ạ|nhỉ|vậy|với|ta|đây|nè|bạn|lomi|giúp mình|giùm mình|dùm mình|trên ilomi|trên app))$/u;
export function requestCore(text:string){
  if(text.length>240) return "";
  let s=text.normalize("NFC").toLowerCase().replace(/[,.!?…:]+/gu," ").replace(/\s+/gu," ").trim();
  for(let i=0;i<6;i++){
    const next=s.replace(lead,"").replace(tail,"");
    if(next===s) break;
    s=next;
  }
  return s;
}

export function withoutObject(text:string,object:string){
  const padded=" "+text+" ";
  const at=padded.indexOf(" "+object+" ");
  if(at<0) return;
  const before=padded.slice(0,at).trim();
  const after=padded.slice(at+object.length+2).trim();
  return [before,after].filter(Boolean).join(" ");
}

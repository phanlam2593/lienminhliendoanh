import {it,expect} from "vitest";
import {localSymptomReply} from "@/lib/lomiLocalSymptoms";

for(const who of ["tôi","mình","tui","em","anh","chị"]){
  for(const side of ["trái","phải"]){
    it(who+" side "+side,()=>{
      for(const site of ["thái dương","nửa đầu"]){
        for(const pain of ["đau","nhói","nhức"]){
          for(const q of [who+" "+pain+" phía "+side+" "+site,site+" bên "+side+" của "+who+" hay "+pain]){
            expect(localSymptomReply(q)?.localSymptom,q).toMatchObject({site:"head",side});
            expect(localSymptomReply(q+" kèm nói khó")?.urgent,q).toBe(true);
          }
        }
      }
    });
  }
}
it.each(["đi khám ở đâu","làm sao","uống thuốc gì","xử trí thế nào","nghỉ ngơi không","kiêng gì","gặp bác sĩ nào"])("modal verb %s",q=>{
  expect(localSymptomReply("nhức đầu phải "+q)?.localSymptom?.side).toBeUndefined();
});
it.each(["Đau bên phải đầu gối","Đau bên trái đầu ngón tay","Đầu gối bên phải hay nhức","Nửa đầu năm bên trái bị ngập","Nướu em không hề bị rướm máu","Tôi không đau bên trái đầu","Tôi chưa từng nhức thái dương phải","Nướu không bị rỉ chút máu nào"])("negative or unrelated: %s",q=>{
  expect(localSymptomReply(q)).toBeUndefined();
});
it.each(["nướu","lợi","chân răng"])("bleeding at %s",site=>{
  for(const word of ["rỉ","rịn","tươm","rướm","ứa"]){
    for(const q of [word+" chút máu ở "+site,site+" em hay "+word+" máu"]){
      expect(localSymptomReply(q)?.localSymptom?.site,q).toBe("gum");
      expect(localSymptomReply(q+" kèm sốt")?.urgent,q).toBe(true);
    }
  }
});
it("asks whether the sensation is painful before giving advice",()=>{
  const a=localSymptomReply("Thái dương bên phải cứ giật giật");
  expect(a?.content).toMatch(/hay chỉ.*\?/u);
  expect(a?.content).not.toMatch(/migraine/iu);
  expect(a?.localSymptom).toBeUndefined();
});
it("does not lose a current symptom after denied history",()=>{
  expect(localSymptomReply("Tôi chưa từng nhức thái dương phải nhưng hôm nay thái dương trái cứ nhói")?.localSymptom?.side).toBe("trái");
  expect(localSymptomReply("Tôi chưa từng đau đầu bên trái đột ngột dữ dội như hôm nay")?.urgent).toBe(true);
});
it.each(["đi khám ở đâu","làm sao","là bị gì","kiêng gì"])("explicit side before question %s",q=>{
  expect(localSymptomReply("nhức đầu bên phải "+q)?.localSymptom?.side).toBe("phải");
});

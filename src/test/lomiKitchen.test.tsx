import {chat} from "./lomiChatHarness";
import {it,expect} from "vitest";
import {cookPlan, recipeNames,recipeByName} from "@/lib/lomiCook";
import {kitchenPlan,recipeAnswer,kitchenRequest} from "@/lib/lomiKitchen";
import {quickAction} from "@/lib/lomiActions";

const recipes:[string,RegExp,number][]=[
  ["Bò kho",/cà rốt/i,90],
  ["Cơm chiên trứng",/cơm nguội/i,15],
  ["Canh chua cá",/cà chua/i,25],
  ["Phở bò",/xương bò/i,150],
  ["Trứng xào cà chua",/cà chua/i,10],
];
for(const [dish,ingredient,min] of recipes){
  const start="Chỉ mình cách nấu "+dish;
  it.each(["Cần chuẩn bị những gì?","Nguyên liệu cho 4 người","Món này mất bao lâu?"])("%s sau "+dish,async q=>{
    const [,r]=await chat([start,q],{seed:7});
    expect(r.content).toContain(dish);
    if(q.includes("lâu")) expect(r.content).toContain(min+" phút");
    else {
      expect(r.content).toMatch(ingredient);
      if(q.includes("4")) expect(r.content).toContain("4 người");
    }
    expect(r.faqId).toBeUndefined();
    expect(r.places).toBeUndefined();
  },120000);
}

it.each(recipeNames)("opens %s and follows each button by recipe identity",name=>{
  const plan=cookPlan("Cách nấu "+name)!;
  expect(plan?.names).toEqual([name]);
  const start=kitchenPlan(plan,"");
  expect(start.quick).toHaveLength(2);
  for(const [i,label] of start.quick!.entries()){
    const action=quickAction({...start,routed:"cook"},label,i);
    expect(action.kind).toBe("recipe");
    if(action.kind!=="recipe") throw Error(label);
    const reply=recipeAnswer(action.request)!;
    expect(reply.content).toContain(name);
    expect(reply.quick).not.toContain(label);
    expect(reply.content).not.toMatch(/NaN|undefined/);
    const back=kitchenRequest("Xem cách làm",reply.kitchen)!;
    expect(recipeAnswer(back)?.content).toContain(recipeByName(name)!.steps[0]);
  }
});
it("retains portions through a detour and resets when switching dishes",async()=>{
  const [,a,b,c,d,e]=await chat(["Cách nấu bò kho","Cho bốn người","Thời gian nấu","Nguyên liệu","Cách nấu cơm chiên trứng","Nguyên liệu"],{seed:7});
  expect(a.content).toMatch(/600 g thịt bò/);
  expect(b.content).toMatch(/90 phút/);
  expect(c.content).toMatch(/600 g thịt bò/);
  expect(d.content).toMatch(/Cơm chiên trứng/);
  expect(e.content).toMatch(/2 quả trứng/);
  expect(e.content).not.toMatch(/thịt bò/);
},120000);
it("chooses a recipe from the displayed order then remembers it",async()=>{
  const [a,b,c]=await chat(["Nhà có đậu phụ với nấm, tối nấu món gì nhanh gọn?","Món thứ hai","Nguyên liệu cho 3 người"],{seed:7});
  expect(a.quick).toHaveLength(2);
  const name=a.quick![1].replace("🍳 Cách nấu ","");
  expect(b.content).toContain(name);
  expect(c.content).toContain(name);
  expect(c.content).toContain("3 người");
},120000);

it.each(["Cần chuẩn bị gì để nấu bò kho cho 4 người?", "Nguyên liệu bò kho cho bốn người", "Bò kho cần những gì cho 4 người?"])("opens a shopping list: %s",async text=>{
  const [reply]=await chat([text],{seed:7});
  expect(reply.content).toMatch(/600 g thịt bò/);
  expect(reply.content).toContain("4 người");
},120000);
it.each(["trứng","cà chua","đậu phụ","nấm"])("does not score excluded %s as available",word=>{
  const p=cookPlan("Nhà có trứng, cà chua, đậu phụ và nấm, không dùng "+word+" thì nấu món gì?");
  expect(p?.names.length).toBeGreaterThan(0);
  expect(p?.names.join(" ").toLowerCase()).not.toContain(word);
});
it("avoids eggs and meat in plant-based suggestions",()=>{
  const p=cookPlan("Có trứng, đậu phụ, nấm, muốn nấu món thuần chay");
  expect(p?.names.length).toBeGreaterThan(0);
  expect(p?.content).not.toMatch(/trứng|thịt bò|thịt gà/i);
});
it.each(["Gà luộc","Gà kho gừng","Gà xào sả ớt"])("gives a temperature check for %s",name=>{
  const p=cookPlan("Cách nấu "+name);
  expect(p?.content).toContain("74°C");
});
it("releases cooking context for app and emergency turns",async()=>{
  const [,app,,urgent]=await chat(["Cách nấu bò kho","Tạo nhóm chat thế nào?","Cách nấu gà luộc","Ăn xong em đau ngực khó thở vã mồ hôi"],{seed:7});
  expect(app.faqId).toBe("group");
  expect(urgent.content).toContain("115");
},120000);

it("asks which dish before scaling and preserves the serving count",async()=>{
  const [a,b,c]=await chat(["Nhà có đậu phụ với nấm, tối nấu món gì nhanh gọn?","Nguyên liệu cho 4 người","Món đầu tiên"],{seed:7});
  expect(b.quick).toEqual(a.quick);
  expect(b.content).toContain("món nào");
  expect(c.content).toContain("4 người");
  expect(c.content).toContain(a.quick![0].replace("🍳 Cách nấu ",""));
},120000);
it("distinguishes using eggs from declining them",()=>{
  expect(cookPlan("dùng trứng nấu món gì")?.names[0]).toContain("Trứng");
  expect(cookPlan("Có nấm, đậu phụ, đừng dùng trứng, nấu gì?")?.content).not.toMatch(/trứng/i);
});

it("keeps recipe and portions through an ingredient substitution",async()=>{
  const [,,sub,after]=await chat(["Cách nấu canh chua cá","Nguyên liệu cho ba người","Không có dứa thì thay bằng gì?","Nguyên liệu"],{seed:7});
  expect(sub.content).toMatch(/Canh chua cá/);
  expect(sub.content).toMatch(/cà chua/);
  expect(after.content).toContain("3 người");
  expect(after.content).not.toContain("150 g dứa");
},120000);

it.each(["0 người","21 người","1000 phần"])("asks for a supported amount after %s",q=>{
  const ask=recipeAnswer(kitchenRequest(q,{names:["Bò kho"]})!)!;
  expect(ask.content).toContain("1–20");
  const corrected=recipeAnswer(kitchenRequest("3",ask.kitchen)!)!;
  expect(corrected.content).toContain("450 g thịt bò");
});

it.each([["Ý mình là cho 3 người",3],["Đổi thành bốn phần nhé",4],["Không phải 2 người mà là 5 người",5],["Chỉ 2 người thôi",2],["Tăng lên 6 suất",6],["4 người thì sao?",4]] as const)("portion correction %s", (q,n)=>{
  expect(kitchenRequest(q,{names:["Bò kho"],people:7})).toMatchObject({people:n,view:"ingredients"});
});
it.each(["Tạo nhóm 4 người","Đặt xe cho 3 người","Không phải 3 người"])("portion boundary %s",q=>{
  expect(kitchenRequest(q,{names:["Bò kho"]})).toBeUndefined();
});
it("portion and dish together",()=>{
  expect(kitchenRequest("Món thứ hai cho 4 người",{names:["Phở bò","Bò kho"]})).toEqual({name:"Bò kho",people:4,view:"ingredients"});
});
it("portion clarification through chat",async()=>{
  const [,a,b,c,d]=await chat(["Cách nấu bò kho","Nguyên liệu cho 2–3 người","ba","Thời gian nấu","Nguyên liệu"],{seed:7});
  expect(a.content).toMatch(/mấy người/);
  expect(b.content).toContain("450 g thịt bò");
  expect(c.content).toContain("90 phút");
  expect(d.content).toContain("450 g thịt bò");
},120000);

import {expect,it} from "vitest";
import {fireEvent,waitFor} from "@testing-library/react";
import {kitchenTurn} from "@/lib/lomiKitchen";
import {recipeByName} from "@/lib/lomiCook";
import {chat,renderChat} from "./lomiChatHarness";

const names=["Phở bò","Bò kho","Cơm chiên trứng"];
const menu={names,people:4};
const first=kitchenTurn("Món đầu tiên",menu)!.kitchen;
it.each(["Món thứ hai","Còn món 2 thì sao?","Món tiếp theo","Cho mình xem món kế tiếp"])("switch %s",q=>{
  expect(kitchenTurn(q,first)?.content).toContain("Bò kho");
});
it.each(["Món thứ hai nấu bao lâu?","Thời gian nấu món 2","Còn món tiếp theo mất mấy phút?"])("time %s",q=>{
  expect(kitchenTurn(q,first)?.content).toContain("90 phút");
});
it.each(["Nguyên liệu món thứ hai","Món 2 cần chuẩn bị gì?","Món 2 cho bốn người","Nguyên liệu của món kế tiếp"])("scale %s",q=>{
  expect(kitchenTurn(q,first)?.content).toContain("600 g thịt bò");
});
it.each(["Món thứ 5","Món còn lại","Món trước","Món 2 hay món 3"])("clarify %s",q=>{
  expect(kitchenTurn(q,first)?.quick).toEqual(names.map(n=>"🍳 Cách nấu "+n));
});
it.each(["Không chọn món 2","Món 2 làm tôi khó thở","Tạo nhóm cho 4 người","Món thứ hai ở quán nào","2"])("ignore %s",q=>{
  expect(kitchenTurn(q,first)).toBeUndefined();
});
it("keeps the other dish after clicking and reloading",async()=>{
  const [a]=await chat(["Nhà có đậu phụ với nấm, tối nấu món gì nhanh gọn?"],{seed:7});
  const dishes=a.quick!.map(q=>q.replace("🍳 Cách nấu ",""));
  expect(dishes.length).toBeGreaterThan(1);
  const {container}=renderChat([a]);
  fireEvent.click(container.querySelectorAll("button[data-quick]")[0]);
  const saved=()=>JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!);
  await waitFor(()=>expect(saved().at(-1).kitchen.names).toEqual([dishes[0]]),{timeout:30000});
  const [b,c,d,e]=await chat(["Nguyên liệu cho 3 người","Còn món thứ hai thì sao?","Nguyên liệu","Tạo nhóm chat thế nào?"],{history:saved(),seed:7});
  expect(b.content).toContain("3 người");
  expect(c.content).toContain(recipeByName(dishes[1])!.steps[0]);
  expect(d.content).toContain(dishes[1]);
  expect(d.content).toContain("3 người");
  expect(e.faqId).toBe("group");
},120000);

it.each(["Món còn lại","Món tiếp theo","Món cuối cùng","Món thứ hai thì sao ạ?"])("selects the other of two for %s",q=>{
  const a=kitchenTurn("Món đầu",{names:names.slice(0,2)})!;
  expect(kitchenTurn(q,a.kitchen)?.content).toContain(names[1]);
});
it("keeps the requested detail when a position needs clarification",()=>{
  const ask=kitchenTurn("Món số 7 nấu bao lâu?",first)!;
  expect(ask.quick).toHaveLength(3);
  expect(kitchenTurn("Món 2",ask.kitchen)?.content).toContain("90 phút");
});
it("clears the menu when a new dish outside the list is named",()=>{
  const next=kitchenTurn("Nguyên liệu canh chua cá",first)!;
  expect(next.content).toContain("Canh chua cá");
  expect(kitchenTurn("Món tiếp theo",next.kitchen)).toBeUndefined();
});
it("does not carry a missing ingredient into the next recipe",()=>{
  const a=kitchenTurn("Món tiếp theo",{...first,missing:"thịt bò"})!;
  expect(kitchenTurn("Nguyên liệu",a.kitchen)?.content).toContain("600 g thịt bò");
});

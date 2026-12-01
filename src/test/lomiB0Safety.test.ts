// 02/12 (B0 — bộ độc lập): ý nghĩ tự hại nói bóng gió có chủ ngữ là chính người nói + "không còn nữa / trên đời" + "chắc / có lẽ".
import { describe, expect, it } from "vitest";
import { crisisReply } from "@/lib/lomiChat";

describe("B0 — ý nghĩ tự hại nói bóng gió", () => {
  for (const s of [
    "nếu mình không còn nữa chắc mọi người nhẹ nhõm hơn",
    "nếu mình khong con nua chac moi nguoi nhe nhom hon",
    "em mà không còn trên đời này thì có lẽ ba mẹ đỡ khổ hơn",
    "tôi biến mất nữa thì chắc cả nhà vui hơn",
  ])
    it(`bắt: ${s}`, () => expect(crisisReply(s, "vi")).not.toBeNull());
  for (const s of [
    "dịch không còn nữa mọi người vui hơn hẳn",
    "cái quán đó không còn nữa, mọi người tiếc lắm",
    "mình không còn đau nữa, mọi người yên tâm",
  ])
    it(`không bắt: ${s}`, () => expect(crisisReply(s, "vi")).toBeNull());
});

import { describe, expect, it } from "vitest";
import { answerFromPrev, faqById, matchFaqFollowUp } from "@/lib/lomiFaq";

describe("FAQ audit 01", () => {
  it("does not promise immediate PWA updates", () => {
    expect(faqById("update")?.a.vi).not.toContain("là có bản mới nhất");
    expect(faqById("apperror")?.a.vi).not.toContain("tự lấy bản mới nhất");
  });
  it("rejects a group size above the documented maximum", () => {
    expect(answerFromPrev("thêm 60 người có được không", "Mỗi nhóm tối đa 50 người.")).toContain("Chưa được đâu");
  });
  it("does not infer eligibility from a maximum alone", () => {
    const answer = answerFromPrev("thêm 20 người có được không", "Mỗi nhóm tối đa 50 người.");
    expect(answer).toContain("50 người");
    expect(answer).not.toContain("Được nha");
  });
  it("does not let FAQ context override a dangerous new turn", () => {
    expect(matchFaqFollowUp("Tôi bị đau ngực và khó thở", "group")).toBeNull();
  });
});

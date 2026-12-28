import { describe, expect, it } from "vitest";
import { answerFromPrev, faqById, matchFaq, matchFaqPair, matchFaqFollowUp } from "@/lib/lomiFaq";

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

describe("Ngữ cảnh FAQ tiếng Việt", () => {
  const group = faqById("group")!.a.vi;
  it.each(["Vậy thì sao?", "Tôi đau chân", "Mẹ gọi điện cho tôi", "Không phải tin nhắn mà là thời tiết"])(
    "không suy ra FAQ từ lượt cũ khi nghe %s", (q) => {
      expect(matchFaqFollowUp(q, "forgot")).toBeNull();
      expect(answerFromPrev(q, group)).toBeNull();
    },
  );
  it("ưu tiên câu hỏi mới dù có gợi ý cùng nhóm", () => {
    expect(matchFaqFollowUp("Quên mật khẩu thì làm sao?", "group")?.id).toBe("forgot");
  });
  it("vẫn hiểu câu nối thiếu chủ ngữ", () => {
    expect(matchFaqFollowUp("Không nhớ email thì sao?", "forgot")?.id).toBe("forgotnoemail");
  });
  it.each(["Sau 60 ngày thêm 2 người được không?", "Thêm 20 người chứ không phải 60 người", "50 nguoi duoc ko"])(
    "đối chiếu đúng số và đơn vị trong %s", (q) => {
      const answer = answerFromPrev(q, group);
      expect(answer).toContain("50 người");
      expect(answer).not.toContain("Chưa được đâu");
    },
  );
  it("so sánh lượng sau khi đính chính", () => {
    expect(answerFromPrev("Không phải 2 người mà là 60 người", group)).toContain("Chưa được đâu");
  });
  it("không lặp kết luận từ chối khi số lượng đã thay đổi", () => {
    const first = answerFromPrev("Thêm 60 người?", group)!;
    const next = answerFromPrev("Vậy 20 người?", "Như Lomi vừa nói ở trên nè: " + first);
    expect(next).toContain("50 người");
    expect(next).not.toContain("Chưa được đâu");
  });
  it("không lấy giới hạn người làm giới hạn thời gian", () => {
    expect(answerFromPrev("Tối đa bao nhiêu ngày?", group)).toBeNull();
  });
});

describe("Phân biệt phủ định và sự cố tài khoản", () => {
  it("bỏ chủ đề bị từ chối trước khi so khớp", () => {
    const q = "Không hỏi về quên mật khẩu đâu, chỉ muốn tạo nhóm chat";
    expect(matchFaq(q)?.id).toBe("group");
    expect(matchFaqFollowUp(q, "forgot")?.id).toBe("group");
  });
  it("không suy diễn việc xóa hay chiếm tài khoản", () => {
    expect(matchFaqFollowUp("Làm sao lấy lại?", "forgot")?.id).toBe("forgot");
    expect(matchFaqFollowUp("Quên mật khẩu", "forgotnoemail")?.id).toBe("forgot");
    expect(matchFaqFollowUp("Không nhận được email", "forgot")?.id).not.toBe("hacked");
    expect(matchFaq("Tài khoản bị hack")?.id).toBe("hacked");
    expect(matchFaq("Xoá tài khoản rồi có lấy lại được không?")?.id).toBe("deleterestore");
  });
});

describe("Hai ý độc lập trong một tin nhắn", () => {
  it.each([
    ["Đổi mật khẩu ở đâu? Còn tạo nhóm chat thế nào?", "password", "group"],
    ["Quên mật khẩu thì làm sao và tạo nhóm chat thế nào?", "forgot", "group"],
    ["Tạo nhóm chat thế nào? Quên mật khẩu thì làm sao?", "group", "forgot"],
  ])("giữ thứ tự của %s", (q, first, second) => {
    expect(matchFaqPair(q)?.map(f => f.id)).toEqual([first, second]);
  });
  it.each([
    "Tạo nhóm chat thế nào? Tạo nhóm chat thế nào?",
    "Quên mật khẩu thì làm sao? Tôi bị đau ngực và khó thở",
    "Đổi mật khẩu ở đâu? Không phải tạo nhóm chat thế nào",
    "Tạo nhóm chat thế nào và thời tiết hôm nay ra sao?",
    "Không nhớ email và số điện thoại thì làm sao?",
    "Tạo nhóm chat thế nào? Quên mật khẩu thì làm sao? Đổi mật khẩu ở đâu?",
  ])("không ghép nhầm hai hướng dẫn cho %s", (q) => {
    expect(matchFaqPair(q)).toBeNull();
  });
});

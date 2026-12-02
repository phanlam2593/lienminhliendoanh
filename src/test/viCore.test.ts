// 03/12 — lõi hiểu tiếng Việt (lib/viCore): sửa câu gốc, đọc câu một lần, chấm điểm mảng theo bằng chứng.
import { beforeAll, describe, expect, it } from "vitest";
import { mainClause, preFixVi, readVi, routeVi } from "@/lib/viCore";
import { loadViModel, restoreVi } from "@/lib/lomiViRestore";

beforeAll(async () => {
  await loadViModel();
});

describe("preFixVi (chuyển nguyên từ send — không đổi hành vi)", () => {
  it.each([
    ["vit C có tốt không", "vitamin c có tốt không"],
    ["quán ni ngon hông", "quán này ngon không"],
    ["làm răng để hết ho", "làm sao để hết ho"],
    ["tôi k biết", "tôi không biết"],
  ])("%s", (a, b) => expect(preFixVi(a).toLowerCase()).toBe(b));
});

describe("readVi: đọc một lần, dùng chung", () => {
  it("cùng câu → cùng một bảng (không đọc lại)", () => {
    expect(readVi("dạo này mình mất ngủ")).toBe(readVi("dạo này mình mất ngủ"));
  });
  it("tín hiệu tính lười, gọi lại dùng kết quả cũ", () => {
    const d = readVi("khách đặt bánh nhiều thì lấy cọc bao nhiêu");
    expect(d.sig.biz()).toBe(true);
    expect(d.sig.biz()).toBe(true);
  });
});

describe("routeVi: chấm theo bằng chứng", () => {
  const top = (s: string) => routeVi(readVi(s)).top;
  it.each([
    ["em không trách anh, chỉ thấy mình ngu khi cứ hy vọng thôi", "heart"],
    ["muốn báo cáo một tài khoản thì bấm chỗ nào", "app"],
    ["khách đặt nhiều thì lấy cọc bao nhiêu", "biz"],
    ["rút giúp mình một lá bài về chuyện tình cảm", "tarot"],
    ["có thằng lạ đi theo em từ trạm xe buýt tới gần nhà", "safety"],
    ["tối nào cũng nóng rát vùng thượng vị", "health"],
  ])("%s → %s", (s, d) => expect(top(s)).toBe(d));
  it("không đủ chắc → để chuỗi cũ quyết", () => expect(top("hôm nay trời đẹp ghê")).toBeNull());
  it("vế bị gạt đi không làm bằng chứng", () => {
    expect(mainClause("mình muốn đi quán cà phê có sân vườn, không phải tìm mặt bằng kinh doanh")).not.toMatch(/kinh doanh/);
    expect(routeVi(readVi("mình muốn đi quán cà phê có sân vườn, không phải tìm mặt bằng kinh doanh")).score.biz).toBeLessThanOrEqual(0);
  });
});

describe("đoán dấu: chữ không dấu có nghĩa trong câu đã gõ dấu giữ nguyên", () => {
  it("'ngu' không thành 'ngủ'", () => {
    expect(restoreVi("chỉ thấy mình ngu khi cứ hy vọng", { keepBare: true })).toMatch(/mình ngu khi/);
  });
});

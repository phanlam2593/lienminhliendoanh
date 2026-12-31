import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { TarotCards } from "@/components/LomiTarot";
import { TAROT_SPREADS, type TarotReading } from "@/lib/tarot";

vi.mock("@/lib/lomiSound", () => ({ lomiSound: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { storage: { from: () => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: `/test-deck/${path}` } }) }) } } }));

function fixture(n = 3): TarotReading {
  return { topic: "work", spread: n === 1 ? "one" : n === 5 ? "five" : n === 10 ? "celtic" : "sca", at: 1234,
    cards: Array.from({ length: n }, (_, i) => ({ id: i, rev: i % 2 === 1 })), question: "Công việc của mình thế nào?",
    pos: Array.from({ length: n }, (_, i) => ({ vi: `Vị trí ${i + 1}`, en: `Position ${i + 1}` })) };
}
const content = 'Giới thiệu có sẵn.\nCâu hỏi: “Công việc của mình thế nào?”\n\n**🃏 1. Chàng Khờ — Vị trí 1**\nÝ nghĩa đã lưu cho lá đầu.\n\n**🔮 Kết luận**\nKết luận đã lưu.';
function open(reading = fixture(), animate = true, onDone = vi.fn(), answer = content) {
  return render(<TarotCards reading={reading} lang="vi" animate={animate} content={answer} onDone={onDone} />);
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

it.each(TAROT_SPREADS)("keeps the $id spread's exact count and ordered cards", spread => {
  const reading = { ...fixture(spread.n), spread: spread.id };
  const original = JSON.stringify(reading);
  const random = vi.spyOn(crypto, "getRandomValues");
  open(reading);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", String(spread.n));
  for (let i = 0; i < spread.n; i++) fireEvent.click(screen.getByRole("button", { name: `Chọn lá úp ${i + 1}` }));
  act(() => vi.runAllTimers());
  expect(screen.getAllByRole("button", { name: /^Xem lá / })).toHaveLength(spread.n);
  expect(JSON.stringify(reading)).toBe(original);
  expect(random).not.toHaveBeenCalled();
});

it("repeated taps count only once and shuffling never changes the reading", () => {
  const reading = fixture(); const before = JSON.stringify(reading);
  open(reading);
  const pick = screen.getByRole("button", { name: "Chọn lá úp 1" });
  fireEvent.click(pick); fireEvent.click(pick);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
  fireEvent.click(screen.getByRole("button", { name: "Xáo bài úp" }));
  expect(screen.getByRole("button", { name: "Chọn lá úp 2" })).toBeDisabled();
  act(() => vi.runAllTimers());
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
  expect(JSON.stringify(reading)).toBe(before);
});

it("skip cancels reveal timers, calls onDone once and shows the saved answer", () => {
  const done = vi.fn(); open(fixture(), true, done);
  fireEvent.click(screen.getByRole("button", { name: "Mở trải bài" }));
  act(() => vi.advanceTimersByTime(200));
  fireEvent.click(screen.getByRole("button", { name: "Bỏ qua hiệu ứng" }));
  act(() => vi.runAllTimers());
  expect(screen.getByText("Kết luận đã lưu.")).toBeVisible();
  expect(done).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button", { name: "Bỏ qua hiệu ứng" })).not.toBeInTheDocument();
});

it("history opens immediately, with no replay on rerender or later chat changes", () => {
  const done = vi.fn(); const reading = fixture(); const view = open(reading, false, done);
  expect(screen.getByText("Kết luận đã lưu.")).toBeVisible();
  view.rerender(<TarotCards reading={reading} lang="vi" animate content={content} onDone={done} />);
  expect(screen.queryByRole("button", { name: "Mở trải bài" })).not.toBeInTheDocument();
  act(() => vi.runAllTimers());
  expect(done).toHaveBeenCalledTimes(1);
});

it("reduced motion reveals all cards immediately without scheduling flip timers", () => {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as MediaQueryList);
  open(); fireEvent.click(screen.getByRole("button", { name: "Mở trải bài" }));
  expect(screen.getByText("Kết luận đã lưu.")).toBeVisible();
  expect(vi.getTimerCount()).toBe(0);
});

it("shows question once and opens the original contextual paragraph in the card dialog", () => {
  open(fixture(), false);
  expect(screen.getAllByText('Câu hỏi: “Công việc của mình thế nào?”')).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: /^Xem lá 1:/ }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText("Ý nghĩa đã lưu cho lá đầu.")).toBeVisible();
  expect(within(dialog).queryByText("Kết luận đã lưu.")).not.toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole("button", { name: "Về trải bài" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText("Kết luận đã lưu.")).toBeVisible();
});

it("keeps upright and reversed orientation and displays a usable fallback on image error", () => {
  const { container } = open(fixture(), false);
  expect(container.querySelectorAll('[data-orientation="upright"]')).toHaveLength(2);
  expect(container.querySelectorAll('[data-orientation="reversed"]')).toHaveLength(1);
  const image = screen.getAllByRole("img")[1];
  expect(image).toHaveStyle({ transform: "rotate(180deg)" });
  fireEvent.error(image);
  expect(screen.getByText("Ảnh chưa tải được; hiển thị lá tượng trưng")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Xem lá 2:/ })).toBeEnabled();
});

it("unmounting midway cancels timers and does not complete a removed reading", () => {
  const done = vi.fn(); const view = open(fixture(), true, done);
  fireEvent.click(screen.getByRole("button", { name: "Mở trải bài" }));
  view.unmount(); act(() => vi.runAllTimers());
  expect(done).not.toHaveBeenCalled();
});

it("supports the two-option spread without changing either option", () => {
  const reading = { ...fixture(2), kind: "choice" as const };
  open(reading, false);
  expect(screen.getByText("A. Vị trí 1")).toBeVisible();
  expect(screen.getByText("B. Vị trí 2")).toBeVisible();
});

it.each([1,3,5,10])("shows %i cards and the answer immediately on a single tap", n=>{
  const done=vi.fn();
  open(fixture(n),true,done);
  fireEvent.click(screen.getByRole("button",{name:"Xem ngay"}));
  expect(screen.getAllByRole("button",{name:/^Xem lá /})).toHaveLength(n);
  expect(screen.getByText("Kết luận đã lưu.")).toBeVisible();
  expect(vi.getTimerCount()).toBe(0);
  expect(done).toHaveBeenCalledTimes(1);
});

it.each([1,3,5,10])("finishes %i animated cards in at most 750ms",n=>{
  open(fixture(n));
  fireEvent.click(screen.getByRole("button",{name:"Mở trải bài"}));
  act(()=>vi.advanceTimersByTime(750));
  expect(screen.getByText("Kết luận đã lưu.")).toBeVisible();
});

it("finishes an earlier turn without replay or moving the latest message",()=>{
  const reading=fixture(10);
  const done=vi.fn();
  const view=open(reading,true,done);
  fireEvent.click(screen.getByRole("button",{name:"Mở trải bài"}));
  view.rerender(<TarotCards reading={reading} lang="vi" animate={false} content={content} onDone={done}/>);
  expect(screen.getByText("Kết luận đã lưu.")).toBeVisible();
  expect(vi.getTimerCount()).toBe(0);
  expect(done).not.toHaveBeenCalled();
});

it("moves focus directly to the single stored conclusion",()=>{
  open(fixture(),false);
  fireEvent.click(screen.getByRole("button",{name:"Tóm tắt"}));
  expect(document.activeElement).toHaveTextContent("Kết luận đã lưu.");
  expect(screen.getAllByText("Kết luận đã lưu.")).toHaveLength(1);
});

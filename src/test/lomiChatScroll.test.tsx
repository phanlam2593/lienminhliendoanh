import { act, render } from "@testing-library/react";
import { useLomiChatScroll } from "@/hooks/useLomiChatScroll";

function Chat({ messages }: { messages: { role: string }[] }) {
  const scroll = useLomiChatScroll(messages);
  return <><div data-testid="scroll" ref={scroll.scrollRef} onScroll={scroll.refresh} onWheel={scroll.markUserScroll}>
    <div>{messages.map((m, i) => <div key={i} data-lomi-message={i}>{m.role}</div>)}</div>
  </div><button onClick={scroll.jumpToLatest}>latest</button>{scroll.showLatest && <span>away</span>}</>;
}

function geometry(el: HTMLElement) {
  Object.defineProperties(el, { scrollHeight: { configurable: true, value: 3000 }, clientHeight: { configurable: true, value: 500 } });
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue({ top: 100 } as DOMRect);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
    return { top: Number(this.dataset.lomiMessage ?? 0) * 700 + 100 - el.scrollTop } as DOMRect;
  });
}

afterEach(() => vi.restoreAllMocks());

it("places a new long answer at its beginning, not its end", () => {
  const view = render(<Chat messages={[{ role: "user" }]} />);
  const el = view.getByTestId("scroll"); geometry(el);
  el.scrollTop = 0;
  view.rerender(<Chat messages={[{ role: "user" }, { role: "assistant" }]} />);
  expect(el.scrollTop).toBe(684);
  expect(view.getByText("away")).toBeInTheDocument();
});

it("preserves the position when someone is reading older messages", () => {
  const messages = [{ role: "user" }, { role: "assistant" }];
  const view = render(<Chat messages={messages} />);
  const el = view.getByTestId("scroll"); geometry(el);
  el.scrollTop = 240;
  act(() => { el.dispatchEvent(new Event("wheel", { bubbles: true })); el.dispatchEvent(new Event("scroll", { bubbles: true })); });
  view.rerender(<Chat messages={[...messages, { role: "user" }, { role: "assistant" }]} />);
  expect(el.scrollTop).toBe(240);
});

it("does not move the reader on same-length updates or feedback", () => {
  const messages = [{ role: "user" }, { role: "assistant" }];
  const view = render(<Chat messages={messages} />);
  const el = view.getByTestId("scroll"); geometry(el); el.scrollTop = 320;
  view.rerender(<Chat messages={messages.map(m => ({ ...m }))} />);
  expect(el.scrollTop).toBe(320);
});

it("the latest button goes to the end and resumes following new replies", () => {
  const view = render(<Chat messages={[{ role: "user" }]} />);
  const el = view.getByTestId("scroll"); geometry(el); el.scrollTop = 40;
  act(() => { el.dispatchEvent(new Event("wheel", { bubbles: true })); el.dispatchEvent(new Event("scroll", { bubbles: true })); });
  act(() => view.getByText("latest").click());
  expect(el.scrollTop).toBe(3000);
  view.rerender(<Chat messages={[{ role: "user" }, { role: "assistant" }]} />);
  expect(el.scrollTop).toBe(684);
});

it("clearing a chat resets the scroll and following state", () => {
  const view = render(<Chat messages={[{ role: "user" }]} />);
  const el = view.getByTestId("scroll"); geometry(el); el.scrollTop = 600;
  view.rerender(<Chat messages={[]} />);
  expect(el.scrollTop).toBe(0);
});
import "./lomiChatHarness";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AiChat } from "@/pages/AiAssistant";

const feedback = vi.hoisted(() => vi.fn());
vi.mock("@/lib/lomiLearn", async (original) => ({
  ...await original<typeof import("@/lib/lomiLearn")>(), sendFeedback: feedback,
}));

const answer = "**Nội dung thử**\nDòng đầu\nDòng sau";
function openChat(reported = false) {
  localStorage.setItem("ai-assistant-history:test-user", JSON.stringify([
    { role: "user", content: "Câu đã chuẩn", raw: "Câu nguyên văn" },
    { role: "assistant", content: answer, local: true, reported },
  ]));
  return render(<MemoryRouter><AiChat /></MemoryRouter>);
}

beforeEach(() => { localStorage.clear(); feedback.mockReset(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it.each(["❌ Trả lời sai", "🙃 Lạc đề, không đúng ý"])("submits existing feedback once: %s", async label => {
  let resolve!: (ok: boolean) => void;
  feedback.mockImplementation(() => new Promise<boolean>(r => { resolve = r; }));
  openChat();
  fireEvent.click(screen.getByRole("button", { name: "Góp ý" }));
  fireEvent.click(screen.getByRole("button", { name: label }));
  fireEvent.change(screen.getByLabelText("Ghi chú phản hồi"), { target: { value: "Ghi chú thử" } });
  const submit = screen.getByRole("button", { name: "Gửi cho ban quản trị" });
  fireEvent.click(submit); fireEvent.click(submit);
  expect(feedback).toHaveBeenCalledTimes(1);
  expect(feedback).toHaveBeenCalledWith("Câu nguyên văn", answer, label.startsWith("❌") ? "wrong" : "offtopic", "Ghi chú thử");
  await act(async () => resolve(true));
  expect(screen.getByRole("button", { name: "Đã gửi phản hồi" })).toBeDisabled();
  expect(JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!)[1].reported).toBe(true);
});

it("failed feedback retains the note and can be retried without getting stuck", async () => {
  feedback.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(true);
  openChat();
  fireEvent.click(screen.getByRole("button", { name: "Góp ý" }));
  fireEvent.change(screen.getByLabelText("Ghi chú phản hồi"), { target: { value: "Giữ ghi chú" } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi cho ban quản trị" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Gửi cho ban quản trị" })).toBeEnabled());
  expect(screen.getByLabelText("Ghi chú phản hồi")).toHaveValue("Giữ ghi chú");
  fireEvent.click(screen.getByRole("button", { name: "Gửi cho ban quản trị" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Đã gửi phản hồi" })).toBeDisabled());
  expect(feedback).toHaveBeenCalledTimes(2);
});

it("a previously reported answer cannot be submitted again", () => {
  openChat(true);
  expect(screen.getByRole("button", { name: "Đã gửi phản hồi" })).toBeDisabled();
  expect(feedback).not.toHaveBeenCalled();
});

it("copies the complete original answer as plain text", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  openChat();
  fireEvent.click(screen.getByRole("button", { name: "Sao chép" }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith("Nội dung thử\nDòng đầu\nDòng sau"));
});

it("mobile Enter does not submit a message", () => {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  openChat();
  const input = screen.getByLabelText("Tin nhắn cho Lomi");
  fireEvent.change(input, { target: { value: "Dòng một" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!)).toHaveLength(2);
  expect(input).toHaveValue("Dòng một");
});

it("submitting an early local reply clears the composer", async () => {
  await import("@/lib/lomiMedData");
  await (await import("@/lib/lomiViRestore")).loadViModel();
  openChat();
  const input = screen.getByLabelText("Tin nhắn cho Lomi");
  fireEvent.change(input, { target: { value: "Xin chào Lomi" } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
  await waitFor(() => expect(input).toHaveValue(""));
  await waitFor(() => expect(JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!).at(-2).content).toBe("Xin chào Lomi"));
});
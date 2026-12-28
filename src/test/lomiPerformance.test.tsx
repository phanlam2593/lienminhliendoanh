import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { AiBubble, AiAssistantRow, openLomi } from "@/components/LomiEntry";
import { getSignedUrl } from "@/lib/upload";
import { initInstallPrompt, isPreviewHost } from "@/lib/pwa";
import { StoredImage } from "@/components/StoredImage";

const signing = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { storage: { from: () => ({ createSignedUrl: signing }) } } }));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: { id: "perf-user" } }) }));
vi.mock("@/lib/i18n", () => ({ useLanguage: () => ({ t: (key: string) => key }), tStatic: (key: string) => key }));
vi.mock("@/lib/lomiSound", () => ({ lomiSound: vi.fn() }));
vi.mock("@/components/LomiMascot", () => ({ LomiMascot: () => <span>Mascot</span> }));
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

it("deduplicates simultaneous signing requests without changing paths or bucket", async () => {
  signing.mockResolvedValue({ data: { signedUrl: "signed-image" }, error: null });
  const urls = await Promise.all(Array.from({ length: 20 }, () => getSignedUrl("avatars/performance-dedup.webp")));
  expect(urls).toEqual(Array(20).fill("signed-image"));
  expect(signing).toHaveBeenCalledTimes(1);
  expect(signing).toHaveBeenCalledWith("performance-dedup.webp", 60 * 60 * 24 * 7);
});

it("failed signing can be retried without retaining a rejected request", async () => {
  signing.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ data: { signedUrl: "retried" }, error: null });
  await expect(getSignedUrl("retry-perf.webp")).rejects.toThrow("offline");
  await expect(getSignedUrl("retry-perf.webp")).resolves.toBe("retried");
});

it("keeps navigation and handled openLomi events unchanged", () => {
  const nav = vi.fn(); openLomi(nav); expect(nav).toHaveBeenCalledWith("/tro-ly-ai");
  nav.mockClear();
  const handle = (event: Event) => { (event as CustomEvent).detail.handled = true; };
  window.addEventListener("lomi:open", handle); openLomi(nav); window.removeEventListener("lomi:open", handle);
  expect(nav).not.toHaveBeenCalled();
  render(<MemoryRouter><AiAssistantRow /></MemoryRouter>);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/tro-ly-ai");
});

it("cleans up all bubble timers on unmount", () => {
  vi.useFakeTimers(); localStorage.clear();
  const view = render(<MemoryRouter><AiBubble /></MemoryRouter>);
  act(() => vi.advanceTimersByTime(1800));
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  view.unmount(); expect(vi.getTimerCount()).toBe(0);
});

it("removes install listeners when the banner unmounts", async () => {
  const show = vi.fn(); const dispose = initInstallPrompt(show)!; dispose();
  window.dispatchEvent(new Event("beforeinstallprompt"));
  await act(async () => {});
  expect(show).not.toHaveBeenCalled();
});

it.each(["id-preview--abc.lovable.app", "preview-2--abc.gpt-eng.com", "project--abc-dev.lovable.app", "x.lovableproject.com", "beta.lovable.dev"])("blocks preview worker registration for %s", host => {
  expect(isPreviewHost(host)).toBe(true);
});
it.each(["ilomi.live", "lomii.lovable.app", "www.liendoanh.world", "preview-v2--shop.example.com"])("keeps published hosts eligible: %s", host => {
  expect(isPreviewHost(host)).toBe(false);
});

it("defers and asynchronously decodes stored images without changing originals", async () => {
  const view = render(<StoredImage path="/original.webp" alt="Original" />);
  const image = screen.getByRole("img");
  expect(image).toHaveAttribute("src", "/original.webp");
  expect(image).toHaveAttribute("loading", "lazy");
  expect(image).toHaveAttribute("decoding", "async");
  view.rerender(<StoredImage path="/original.webp" alt="Original" loading="eager" />);
  expect(image).toHaveAttribute("loading", "eager");
  fireEvent.error(image); expect(screen.getByRole("button")).toBeInTheDocument();
});

it("opens Lomi for keyboard and assistive activation without a pointer gesture", () => {
  const Location = () => <output>{useLocation().pathname}</output>;
  render(<MemoryRouter><AiBubble /><Location /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "ai.title" }), { detail: 0 });
  expect(screen.getByText("/tro-ly-ai")).toBeVisible();
});

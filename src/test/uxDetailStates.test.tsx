import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BusinessDetail from "@/pages/BusinessDetail";
import UserProfile from "@/pages/UserProfile";

const reads = vi.hoisted(() => ({ business: vi.fn(), profile: vi.fn() }));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: null, profile: null, isApproved: false, isAdmin: false }) }));
vi.mock("@/integrations/supabase/client", () => {
  const chain = (run: () => Promise<any>) => {
    const q: any = {};
    for (const method of ["select", "eq", "order", "range", "in", "limit", "maybeSingle"]) q[method] = () => q;
    q.then = (ok: any, fail: any) => run().then(ok, fail);
    return q;
  };
  return { supabase: {
    from: (table: string) => chain(table === "businesses" ? reads.business : () => Promise.resolve({ data: [], count: 0 })),
    rpc: (name: string) => chain(name === "get_public_profile" ? reads.profile : () => Promise.resolve({ data: [] })),
  } };
});
afterEach(cleanup);
beforeEach(() => { reads.business.mockReset(); reads.profile.mockReset(); });
const failure = { data: null, error: { code: "MOCK", message: "private technical error" } };

it("business detail does not call a network failure deleted content and retries the read", async () => {
  reads.business.mockResolvedValueOnce(failure).mockResolvedValue({ data: null, error: null });
  render(<MemoryRouter initialEntries={["/dn/mock"]}><Routes><Route path="/dn/:id" element={<BusinessDetail />} /></Routes></MemoryRouter>);
  expect(await screen.findByRole("alert")).toHaveTextContent("Có lỗi xảy ra");
  expect(screen.queryByText("Nội dung không còn tồn tại")).not.toBeInTheDocument();
  expect(screen.queryByText("private technical error")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(await screen.findByText("Nội dung không còn tồn tại")).toBeVisible();
  expect(reads.business).toHaveBeenCalledTimes(2);
});

it("profile network failure keeps its page and retries rather than redirecting home", async () => {
  reads.profile.mockResolvedValueOnce(failure).mockResolvedValue({ data: null, error: null });
  render(<MemoryRouter initialEntries={["/ho-so/mock"]}><Routes><Route path="/ho-so/:id" element={<UserProfile />} /><Route path="/" element={<div>Nội dung thực sự không còn</div>} /></Routes></MemoryRouter>);
  expect(await screen.findByRole("alert")).toHaveTextContent("Có lỗi xảy ra");
  expect(screen.queryByText("Nội dung thực sự không còn")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(await screen.findByText("Nội dung thực sự không còn")).toBeVisible();
  expect(reads.profile).toHaveBeenCalledTimes(2);
});

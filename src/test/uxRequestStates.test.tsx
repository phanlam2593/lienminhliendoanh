import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Businesses from "@/pages/Businesses";
import Offers from "@/pages/Offers";

const mock = vi.hoisted(() => ({ read: vi.fn(), ranges: [] as [number, number][] }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: () => Promise.resolve({ data: [] }),
  from: (table: string) => {
    const q: any = {};
    for (const name of ["select", "eq", "ilike", "order", "not"]) q[name] = () => q;
    q.range = (from: number, to: number) => { mock.ranges.push([from, to]); return q; };
    q.then = (resolve: any, reject: any) => mock.read(table).then(resolve, reject);
    return q;
  },
} }));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ profile: { is_member: true }, isAdmin: false }) }));
vi.mock("@/components/BusinessCard", () => ({ BusinessCard: ({ b }: any) => <div>{b.name}</div> }));
vi.mock("@/components/BusinessMapView", () => ({ BusinessMapView: ({ businesses }: any) => <div>Bản đồ {businesses.length}</div> }));
beforeEach(() => { mock.read.mockReset(); mock.ranges.length = 0; });
afterEach(cleanup);
const failed = { data: null, count: null, error: { message: "private technical error" } };
const row = { id: "one", name: "Doanh nghiệp thử", title: "Ưu đãi thử", business: { id: "one", name: "Doanh nghiệp thử" } };
const show = (page: React.ReactNode) => render(<MemoryRouter>{page}</MemoryRouter>);

it.each([["Khám phá", Businesses], ["Ưu đãi", Offers]] as const)("%s distinguishes a failed request from empty results and retries", async (_name, Page) => {
  mock.read.mockResolvedValueOnce(failed).mockResolvedValue({ data: [row], count: 1 });
  show(<Page />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Có lỗi xảy ra");
  expect(screen.queryByText("private technical error")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(await screen.findByText(Page === Businesses ? row.name : row.title)).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it.each([["Khám phá", Businesses, "Không tìm thấy kết quả phù hợp"], ["Ưu đãi", Offers, "Chưa có ưu đãi nào"]] as const)("%s shows an actual empty result without an error", async (_name, Page, text) => {
  mock.read.mockResolvedValue({ data: [], count: 0 });
  show(<Page />);
  expect(await screen.findByText(text)).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it.each([["Khám phá", Businesses], ["Ưu đãi", Offers]] as const)("%s retries a failed second page without skipping rows", async (_name, Page) => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ ...row, id: `row-${i}`, name: `DN ${i}`, title: `Ưu đãi ${i}` }));
  mock.read.mockResolvedValueOnce({ data: rows, count: 21 }).mockResolvedValueOnce(failed).mockResolvedValue({ data: [{ ...row, id: "last" }], count: 21 });
  show(<Page />);
  fireEvent.click(await screen.findByRole("button", { name: /Tải thêm/ }));
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.getByText(Page === Businesses ? "DN 0" : "Ưu đãi 0")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(await screen.findByText(Page === Businesses ? row.name : row.title)).toBeVisible();
  expect(mock.ranges).toEqual([[0, 19], [20, 39], [20, 39]]);
});

it("a failed geographic read offers retry instead of showing an empty map", async () => {
  mock.read.mockResolvedValueOnce({ data: [], count: 0 }).mockResolvedValueOnce(failed).mockResolvedValue({ data: [row], count: 1 });
  show(<Businesses />);
  await screen.findByText("Không tìm thấy kết quả phù hợp");
  fireEvent.click(screen.getByRole("button", { name: "Bản đồ" }));
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.queryByText("Bản đồ 0")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(await screen.findByText("Bản đồ 1")).toBeVisible();
});

it("location permission denial is visible even before nearest sorting can start", async () => {
  mock.read.mockResolvedValue({ data: [], count: 0 });
  const original = Object.getOwnPropertyDescriptor(navigator, "geolocation");
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition: (_ok: any, denied: any) => denied({ code: 1 }) } });
  try {
    show(<Businesses />);
    fireEvent.click(screen.getByRole("button", { name: "Gần đây" }));
    await waitFor(() => expect(screen.getByText(/Bạn đã từ chối quyền định vị/)).toBeVisible());
  } finally { if (original) Object.defineProperty(navigator, "geolocation", original); else Reflect.deleteProperty(navigator, "geolocation"); }
});

it("restores search and type from the URL after returning to exploration", async () => {
  mock.read.mockResolvedValue({ data: [], count: 0 });
  render(<MemoryRouter initialEntries={["/kham-pha?q=ca%20phe&type=food&from=home"]}><Businesses /></MemoryRouter>);
  expect(screen.getByRole("textbox", { name: "Tìm doanh nghiệp trong cộng đồng..." })).toHaveValue("ca phe");
  expect(screen.getByRole("button", { name: "Ăn uống" })).toHaveClass("bg-primary");
  fireEvent.change(screen.getByRole("textbox", { name: "Tìm doanh nghiệp trong cộng đồng..." }), { target: { value: "tra" } });
  expect(screen.getByRole("textbox", { name: "Tìm doanh nghiệp trong cộng đồng..." })).toHaveValue("tra");
  await screen.findByText("Không tìm thấy kết quả phù hợp");
});

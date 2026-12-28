import {afterEach,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {MemoryRouter,Routes,Route,Link} from "react-router-dom";
import {MessagesThread} from "@/pages/Messages";

const mocks=vi.hoisted(()=>({call:vi.fn(),online:new Set(["one","two"])}));
vi.mock("@/lib/call",()=>({useCall:()=>({startCall:mocks.call})}));
vi.mock("@/lib/auth",()=>({useAuth:()=>({user:{id:"me"},isApproved:true})}));
vi.mock("@/lib/onlineUsers",()=>({useOnlineUsers:()=>mocks.online}));
vi.mock("@/lib/i18n",()=>({useLanguage:()=>({lang:"vi",t:(k:string)=>k}),tStatic:(k:string)=>k}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{
  rpc:async()=>({data:[]}),removeChannel:vi.fn(),
  channel:()=>({on:vi.fn().mockReturnThis(),subscribe:vi.fn()}),
  from:(table:string)=>{
    const fields:Record<string,string>={};
    const query:Record<string,unknown> = {};
    for(const key of ["select","in","or","order","limit","update","is","neq","range","lt","gt"]) query[key]=()=>query;
    query.eq=(key:string,id:string)=>{fields[key]=id;return query;};
    query.maybeSingle=async()=>({data:table==="profiles_public"?{id:fields.id,full_name:"Name "+fields.id}:
      fields.blocked_id==="two"?{id:"block"}:null});
    query.then=(done:(result:unknown)=>void)=>done({data:[]});
    return query;
  },
}}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();Reflect.deleteProperty(HTMLElement.prototype,"scrollTo");mocks.call.mockClear();mocks.online.add("one");});
function show(){
  vi.stubGlobal("ResizeObserver",class {observe(){} disconnect(){} unobserve(){}});
  HTMLElement.prototype.scrollTo = vi.fn();
  return render(<MemoryRouter initialEntries={["/tin-nhan/one"]}>
    <Link to="/tin-nhan/two">next</Link>
    <Routes><Route path="/tin-nhan/:id" element={<MessagesThread/>}/></Routes>
  </MemoryRouter>);
}
it("gọi thoại/video đúng người và không mang nút gọi sang người bị chặn",async()=>{
  show();
  fireEvent.click(await screen.findByLabelText("call.startCall"));
  fireEvent.click(screen.getByLabelText("call.startVideoCall"));
  expect(mocks.call.mock.calls).toMatchObject([[{id:"one"}],[{id:"one"},{video:true}]]);
  fireEvent.click(screen.getByText("next"));
  await screen.findByText("block.bannerBlocked");
  expect(screen.queryByLabelText("call.startCall")).toBeNull();
  expect(screen.queryByLabelText("call.startVideoCall")).toBeNull();
});
it("không gọi khi người nhận offline",async()=>{
  mocks.online.clear();
  show();
  fireEvent.click(await screen.findByLabelText("call.startCall"));
  fireEvent.click(screen.getByLabelText("call.startVideoCall"));
  expect(mocks.call).not.toHaveBeenCalled();
});

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import Quet from "@/pages/Quet";

const stub=vi.hoisted(()=>({read:vi.fn()}));
vi.mock("@/lib/auth",()=>({useAuth:()=>({user:{id:"me"},profile:{},isApproved:true})}));
vi.mock("@/lib/onlineUsers",()=>({useOnlineUsers:()=>new Set()}));
vi.mock("@/lib/i18n",()=>({useLanguage:()=>({t:(k:string)=>k})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{
  rpc:async()=>({data:[]}),
  from:(table:string)=>{
    let candidate=false;
    const q:Record<string,unknown>={};
    for(const method of ["select","eq","in","order","or","gt","range","maybeSingle","limit"]) q[method]=()=>q;
    q.neq=()=>{candidate=true;return q;};
    q.then=(done:(value:unknown)=>void)=>done(candidate || table==="swipe_actions"?stub.read(table):{data:[]});
    return q;
  },
}}));
beforeEach(()=>{vi.stubGlobal("scrollTo",vi.fn());});
afterEach(()=>{cleanup();vi.unstubAllGlobals();stub.read.mockReset();});
it.each(["swipe_needs","swipe_actions"])("mở trực tiếp, phân biệt lỗi %s với hết thẻ và thử lại",async table=>{
  stub.read.mockImplementation((name:string)=>name===table?{error:{message:"offline"}}:{data:[{id:"1",user_id:"other"}]});
  render(<MemoryRouter initialEntries={["/quet?tab=swipe&cat=game"]}><Quet/></MemoryRouter>);
  const retry=await screen.findByText("common.retry");
  expect(screen.queryByText("quet.noMoreCards")).toBeNull();
  stub.read.mockReturnValue({data:[]});
  fireEvent.click(retry);
  expect(await screen.findByText("quet.noMoreCards")).toBeTruthy();
});

it("tách camera và thư viện, thu hồi ảnh xem trước khi thoát",async()=>{
  const release=vi.fn();
  stub.read.mockReturnValue({data:[],count:0});
  class LocalURL extends URL {
    static createObjectURL=vi.fn(()=>"blob:demo");
    static revokeObjectURL=release;
  }
  vi.stubGlobal("URL",LocalURL);
  const view=render(<MemoryRouter initialEntries={["/quet?step=manage&cat=game"]}><Quet/></MemoryRouter>);
  fireEvent.click(await screen.findByText("quet.addNeed"));
  const cam=await screen.findByLabelText("chat.takePhoto");
  const gallery=screen.getByLabelText("chat.pickImage");
  expect(cam.getAttribute("capture")).toBe("environment");
  expect(gallery.hasAttribute("capture")).toBe(false);
  fireEvent.change(cam,{target:{files:[]}});
  expect(LocalURL.createObjectURL).not.toHaveBeenCalled();
  fireEvent.change(cam,{target:{files:[new File(["demo"],"demo.jpg",{type:"image/jpeg"})]}});
  expect(LocalURL.createObjectURL).toHaveBeenCalledOnce();
  view.unmount();
  expect(release).toHaveBeenCalledWith("blob:demo");
});

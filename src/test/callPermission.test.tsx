import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { CallProvider, useCall } from "@/lib/call";
import { toast } from "sonner";

vi.mock("sonner",()=>({toast:Object.assign(vi.fn(),{error:vi.fn()})}));
vi.mock("@/lib/i18n",()=>({useLanguage:()=>({t:(k:string)=>k})}));
vi.mock("@/lib/auth",()=>({useAuth:()=>({user:{id:"a"},profile:{},isApproved:true})}));
vi.mock("@/components/Avatar",()=>({Avatar:()=>null}));
vi.mock("@/integrations/supabase/client",()=>{
  const query = { select:vi.fn().mockReturnThis(), eq:vi.fn().mockReturnThis(),
    gt:vi.fn().mockReturnThis(),order:vi.fn().mockReturnThis(),limit:vi.fn().mockReturnThis(),
    maybeSingle:async()=>({data:null}),then:(fn:(r:object)=>void)=>fn({data:[]}) };
  return {supabase:{channel:()=>({on:vi.fn(),subscribe:vi.fn()}),removeChannel:vi.fn(),from:()=>query}};
});

function Controls(){
  const {startCall,state}=useCall();
  return <button onClick={()=>startCall({id:"b",full_name:null,avatar_url:null},{video:true})}>{state.status}</button>;
}
function open(getUserMedia:ReturnType<typeof vi.fn>){
  vi.stubGlobal("navigator",{mediaDevices:{getUserMedia}});
  return render(<MemoryRouter><CallProvider><Controls/></CallProvider></MemoryRouter>);
}
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.clearAllMocks();});

it.each(["pagehide","unmount"])("không gọi khi quyền trả về sau %s",async exit=>{
  let grant!: (stream:object)=>void;
  const request=vi.fn(()=>new Promise(resolve=>{grant=resolve;}));
  const view=open(request);
  fireEvent.click(screen.getByText("idle"));
  fireEvent.click(screen.getByText("idle"));
  expect(request).toHaveBeenCalledOnce();
  if(exit==="unmount") view.unmount();
  else fireEvent(window,new Event("pagehide"));
  const mic=vi.fn(), camera=vi.fn();
  await act(async()=>grant({getTracks:()=>[{stop:mic},{stop:camera}]}));
  expect(mic).toHaveBeenCalledOnce();
  expect(camera).toHaveBeenCalledOnce();
  expect(toast.error).not.toHaveBeenCalled();
});
it("cho thử lại sau khi từ chối quyền",async()=>{
  const request=vi.fn().mockRejectedValue({name:"NotAllowedError"});
  open(request);
  fireEvent.click(screen.getByText("idle"));
  await waitFor(()=>expect(toast.error).toHaveBeenCalledWith("call.cameraDenied"));
  fireEvent.click(screen.getByText("idle"));
  await waitFor(()=>expect(request).toHaveBeenCalledTimes(2));
});

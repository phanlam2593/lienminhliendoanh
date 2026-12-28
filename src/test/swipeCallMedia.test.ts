import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { PointerEvent } from "react";
import { changeCamera, mediaErrorKey } from "@/lib/callMedia";
import { useCardPointer } from "@/hooks/useCardPointer";

afterEach(() => vi.unstubAllGlobals());

function pointer(pointerId: number, button = 0) {
  return { pointerId, button, currentTarget: {setPointerCapture: vi.fn()} } as unknown as PointerEvent;
}
it.each(["onPointerCancel","onLostPointerCapture"] as const)("không tính lượt khi %s",cancel=>{
  const finish = vi.fn(), move = vi.fn(), reset = vi.fn();
  const {result} = renderHook(()=>useCardPointer(vi.fn(), move, finish, reset));
  const h=result.current;
  h.onPointerDown(pointer(1));
  h.onPointerMove(pointer(1));
  h[cancel](pointer(1));
  h.onPointerUp(pointer(1));
  expect(finish).not.toHaveBeenCalled();
  expect(reset).toHaveBeenCalledTimes(1);
  h.onPointerDown(pointer(2));
  h.onPointerUp(pointer(2));
  h.onLostPointerCapture(pointer(2));
  expect(finish).toHaveBeenCalledTimes(1);
  expect(reset).toHaveBeenCalledTimes(1);
});
it("bỏ qua chuột phải và ngón tay thứ hai",()=>{
  const start = vi.fn(), finish = vi.fn(), move = vi.fn();
  const h=renderHook(()=>useCardPointer(start,move,finish,vi.fn())).result.current;
  h.onPointerDown(pointer(3,2));
  h.onPointerDown(pointer(1));
  h.onPointerDown(pointer(2));
  h.onPointerMove(pointer(2));
  h.onPointerUp(pointer(2));
  expect(move).not.toHaveBeenCalled();
  expect(finish).not.toHaveBeenCalled();
  h.onPointerUp(pointer(1));
  expect(start).toHaveBeenCalledTimes(1);
  expect(finish).toHaveBeenCalledTimes(1);
});

function setup() {
  const track = () => ({enabled:true,stop:vi.fn()});
  const old=track(), fresh=track(), fallback=track(), audio=track();
  const tracks = new Set([old,audio]);
  const stream = {getVideoTracks:()=>[old],removeTrack:tracks.delete.bind(tracks),addTrack:tracks.add.bind(tracks)} as unknown as MediaStream;
  const sender = {track:old,replaceTrack:vi.fn()};
  const pc = {getSenders:()=>[sender]} as unknown as RTCPeerConnection;
  const video = (t:typeof old)=>({getVideoTracks:()=>[t],getTracks:()=>[t]});
  const getUserMedia=vi.fn().mockResolvedValueOnce(video(fresh)).mockResolvedValueOnce(video(fallback));
  vi.stubGlobal("navigator",{mediaDevices:{getUserMedia}});
  const run=(current=()=>true)=>changeCamera(stream,pc,"user",current);
  return {old,fresh,fallback,audio,tracks,sender,getUserMedia,run};
}
it("đổi camera không tự bật hình hoặc ngắt micro",async()=>{
  const s=setup();
  s.old.enabled=false;
  expect(await s.run()).toEqual({facing:"environment",switched:true});
  expect(s.fresh.enabled).toBe(false);
  expect(s.tracks).toEqual(new Set([s.audio,s.fresh]));
  expect(s.audio.stop).not.toHaveBeenCalled();
});
it.each(["permission","sender"])("cúp khi chờ %s phải tắt camera vừa mở",async step=>{
  const s=setup();
  let active=true;
  if(step==="sender") s.sender.replaceTrack.mockImplementation(()=>{active=false;});
  const promise=s.run(()=>active);
  if(step==="permission") active=false;
  await promise;
  expect(s.fresh.stop).toHaveBeenCalledOnce();
  expect(s.tracks.has(s.fresh)).toBe(false);
  expect(s.getUserMedia).toHaveBeenCalledOnce();
});
it("thay track lỗi thì dừng track mới và khôi phục camera cũ",async()=>{
  const s=setup();
  s.sender.replaceTrack.mockRejectedValueOnce(new Error());
  expect(await s.run()).toEqual({facing:"user",switched:false});
  expect(s.fresh.stop).toHaveBeenCalledOnce();
  expect(s.tracks.has(s.fallback)).toBe(true);
});
it("từ chối quyền không hỏi lại ngay",async()=>{
  const s=setup();
  s.getUserMedia.mockReset().mockRejectedValue({name:"NotAllowedError"});
  await expect(s.run()).rejects.toMatchObject({name:"NotAllowedError"});
  expect(s.getUserMedia).toHaveBeenCalledOnce();
});
it.each([true,false])("phân biệt thiết bị bận và từ chối quyền video=%s",video=>{
  expect(mediaErrorKey({name:"NotAllowedError"},video)).toBe(video?"call.cameraDenied":"call.micDenied");
  expect(mediaErrorKey({name:"NotReadableError"},video)).toBe(video?"call.cameraUnavailable":"call.micUnavailable");
});

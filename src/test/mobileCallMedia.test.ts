import { afterEach, expect, it, vi } from "vitest";
import { changeCamera, receiveTrack, restartMic } from "@/lib/callMedia";

function track(kind: string, facingMode?: string, deviceId?: string) {
  return {kind, enabled:true, readyState:"live", stop:vi.fn(), getSettings:()=>({facingMode,deviceId})} as unknown as MediaStreamTrack;
}

function stream(...tracks: MediaStreamTrack[]) {
  const all = new Set(tracks);
  return {
    getTracks:()=>[...all],
    getAudioTracks:()=>[...all].filter(t=>t.kind==="audio"),
    getVideoTracks:()=>[...all].filter(t=>t.kind==="video"),
    removeTrack:(t:MediaStreamTrack)=>all.delete(t),
    addTrack:(t:MediaStreamTrack)=>all.add(t),
  } as unknown as MediaStream;
}

function pair(original: MediaStreamTrack) {
  const sender = {track:original, replaceTrack:vi.fn(async (t:MediaStreamTrack)=>{sender.track=t;})};
  const pc = {getSenders:()=>[sender]} as unknown as RTCPeerConnection;
  const request = vi.fn();
  vi.stubGlobal("navigator",{mediaDevices:{getUserMedia:request}});
  return {sender,pc,request};
}

afterEach(()=>vi.unstubAllGlobals());

it.each(["audio","video"])("preserves both kinds when %s arrives first, with no shared stream",first=>{
  const remote=stream();
  const a=track(first), b=track(first==="audio"?"video":"audio");
  receiveTrack(remote,a);
  receiveTrack(remote,b);
  receiveTrack(remote,a);
  const camera=track("video");
  receiveTrack(remote,camera);
  expect(remote.getVideoTracks()).toEqual([camera]);
  expect(remote.getAudioTracks()).toEqual([first==="audio"?a:b]);
});

it("front → back → front, honoring actual device rather than previous request",async()=>{
  const old=track("video","user","front"), back=track("video","environment","back"), front=track("video","user","front");
  const mic=track("audio");
  const local=stream(old,mic);
  const {sender,pc,request}=pair(old);
  request.mockResolvedValueOnce(stream(back)).mockResolvedValueOnce(stream(front));
  for(const [facing,expected] of [["environment",back],["user",front]] as const) {
    const result=await changeCamera(local,pc,facing,()=>true);
    expect(result).toEqual({facing,switched:true});
    expect(request).toHaveBeenLastCalledWith({video:{facingMode:{exact:facing}},audio:false});
    expect(sender.track).toBe(expected);
    expect(local.getAudioTracks()).toEqual([mic]);
  }
  expect(mic.stop).not.toHaveBeenCalled();
});

it("reopens the same camera when the OS ended its track while muted",async()=>{
  const old=track("video","environment","rear");
  Object.assign(old,{readyState:"ended",enabled:false});
  const replacement=track("video","environment","rear");
  const {pc,request}=pair(old);
  request.mockResolvedValue(stream(replacement));
  await changeCamera(stream(old),pc,"environment",()=>true,true);
  expect(request).toHaveBeenCalledWith({audio:false,video:{deviceId:{exact:"rear"}}});
  expect(replacement.enabled).toBe(true);
});

it("stops a wrong-facing track and restores previous device",async()=>{
  const old=track("video","user","front"),wrong=track("video","user","front");
  const {pc,request,sender}=pair(old);
  request.mockResolvedValueOnce(stream(wrong)).mockResolvedValueOnce(stream(track("video","user","front")));
  expect(await changeCamera(stream(old),pc,"user",()=>true)).toEqual({facing:"user",switched:false});
  expect(wrong.stop).toHaveBeenCalledOnce();
  expect(sender.replaceTrack).toHaveBeenCalledOnce();
});

it.each([true,false])("microphone recovery, call still active=%s",async active=>{
  const mic=track("audio"), next=track("audio"), video=track("video");
  const local=stream(mic,video);
  const {pc,request,sender}=pair(mic);
  request.mockResolvedValue(stream(next));
  await restartMic(local,pc,()=>active);
  expect(request).toHaveBeenCalledWith({audio:true,video:false});
  expect(next.stop).toHaveBeenCalledTimes(active?0:1);
  expect(sender.track).toBe(active?next:mic);
  expect(video.stop).not.toHaveBeenCalled();
});

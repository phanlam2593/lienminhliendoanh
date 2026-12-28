export function mediaErrorKey(error: unknown, video: boolean) {
  const name = (error as {name?: string} | null)?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return video ? "call.cameraDenied" : "call.micDenied";
  return video ? "call.cameraUnavailable" : "call.micUnavailable";
}

export type Facing = "user" | "environment";
export function actualFacing(track: MediaStreamTrack, fallback: Facing): Facing {
  const mode = track.getSettings?.().facingMode;
  return mode === "user" || mode === "environment" ? mode : fallback;
}

// Safari/Chrome can deliver separate streams per track or a streamless ontrack.
// Keep one stable playback stream for both kinds, regardless of arrival order.
export function receiveTrack(stream: MediaStream, track: MediaStreamTrack) {
  if (track.readyState === "ended" || stream.getTracks().includes(track)) return;
  for (const previous of stream.getTracks()) {
    if (previous.kind === track.kind) stream.removeTrack(previous);
  }
  stream.addTrack(track);
}

export async function changeCamera(stream: MediaStream, pc: RTCPeerConnection,
  facing: Facing, current: () => boolean, restart = false) {
  const old = stream.getVideoTracks()[0];
  const sender = pc.getSenders().find(s => old ? s.track === old : s.track?.kind === "video");
  if (!sender) throw new Error("Missing camera sender");
  const previous = old ? actualFacing(old, facing) : facing;
  const deviceId = old?.getSettings?.().deviceId;
  const target = restart ? previous : previous === "user" ? "environment" : "user";
  const enabled = restart || !!old?.enabled;
  // Android may not permit opening a second camera while the first is live.
  // Keep the ended track in the stream until replaceTrack succeeds for retry.
  old?.stop();
  const restore = deviceId ? {deviceId:{exact:deviceId}} : {facingMode:previous};
  const attempts: MediaTrackConstraints[] = restart
    ? [restore, {facingMode:previous}]
    : [{facingMode:{exact:target}}, restore];
  for (const video of attempts) {
    if (!current()) return;
    let acquired: MediaStream | undefined;
    let committed = false;
    try {
      acquired = await navigator.mediaDevices.getUserMedia({audio:false, video});
      if (!current()) return;
      const track = acquired.getVideoTracks()[0];
      if (!track || track.readyState === "ended") throw new Error("Missing camera");
      const settings = track.getSettings?.();
      const actual = actualFacing(track, video === restore ? previous : target);
      const unchanged = deviceId && settings?.deviceId === deviceId;
      if (!restart && video !== restore && (unchanged || actual !== target))
        throw new Error("Camera did not change");
      if (restart && actual !== previous) throw new Error("Unexpected camera");
      track.enabled = enabled;
      await sender.replaceTrack(track);
      if (!current()) return;
      if (old) stream.removeTrack(old);
      stream.addTrack(track);
      committed = true;
      return {facing:actual, switched:actual === target};
    } catch (error) {
      if (!current()) return;
      if (video === attempts[attempts.length-1] || mediaErrorKey(error,true) === "call.cameraDenied") throw error;
    } finally {
      if (!committed) acquired?.getTracks().forEach(t => t.stop());
    }
  }
}

// Reacquire only on a user gesture. Do not restart a microphone automatically.
export async function restartMic(stream: MediaStream, pc: RTCPeerConnection, current: () => boolean) {
  const old = stream.getAudioTracks()[0];
  const sender = pc.getSenders().find(s => old ? s.track === old : s.track?.kind === "audio");
  if (!sender) throw new Error("Missing audio sender");
  const input = await navigator.mediaDevices.getUserMedia({audio:true, video:false});
  let committed = false;
  try {
    if (!current()) return;
    const mic = input.getAudioTracks()[0];
    if (!mic || mic.readyState === "ended") throw new Error("Missing microphone");
    await sender.replaceTrack(mic);
    if (!current()) return;
    if (old) {
      old.stop();
      stream.removeTrack(old);
    }
    stream.addTrack(mic);
    committed = true;
    return mic;
  } finally {
    if (!committed) input.getTracks().forEach(t => t.stop());
  }
}

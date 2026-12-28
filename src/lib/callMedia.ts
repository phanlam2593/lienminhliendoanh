export function mediaErrorKey(error: unknown, video: boolean) {
  const name = (error as {name?: string} | null)?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return video ? "call.cameraDenied" : "call.micDenied";
  return video ? "call.cameraUnavailable" : "call.micUnavailable";
}

// Mobile devices may require stopping the old camera before opening the new one.
// Keep the sender and audio track intact, including when recovery is necessary.
export async function changeCamera(stream: MediaStream, pc: RTCPeerConnection,
  facing: "user" | "environment", current: () => boolean) {
  const old = stream.getVideoTracks()[0];
  const sender = pc.getSenders().find(s => s.track === old);
  if (!old || !sender) throw new Error("Missing camera sender");
  const enabled = old.enabled;
  const target = facing === "user" ? "environment" : "user";
  old.stop();
  // An ended track remains a reference for retry if both attempts fail.
  for (const mode of [target, facing] as const) {
    if (!current()) return;
    let acquired: MediaStream | undefined;
    let committed = false;
    try {
      acquired = await navigator.mediaDevices.getUserMedia({audio:false, video:{facingMode:mode}});
      if (!current()) return;
      const track = acquired.getVideoTracks()[0];
      if (!track) throw new Error("Missing camera");
      track.enabled = enabled;
      await sender.replaceTrack(track);
      if (!current()) return;
      stream.removeTrack(old);
      stream.addTrack(track);
      committed = true;
      const actual = track.getSettings?.().facingMode ?? mode;
      return {facing: actual === "environment" ? "environment" as const : "user" as const,
        switched: actual === target};
    } catch (error) {
      if (!current()) return;
      if (mode === facing || mediaErrorKey(error,true) === "call.cameraDenied") throw error;
    } finally {
      if (!committed) acquired?.getTracks().forEach(t => t.stop());
    }
  }
}

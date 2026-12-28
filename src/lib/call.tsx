import { actualFacing, changeCamera, mediaErrorKey, receiveTrack, restartMic } from "./callMedia";
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { Avatar } from "@/components/Avatar";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, RotateCw, Volume2, Volume1 } from "lucide-react";
import { toast } from "sonner";
import { callEndStatus, decideOnOffer, stillSameCall } from "@/lib/callLogic";

const STUN_ONLY: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];

// Giai đoạn 2: lấy thêm TURN credentials (Cloudflare Realtime) trước mỗi cuộc gọi —
// cần thiết cho các cặp NAT "khó" (mạng di động, xuyên quốc gia) mà STUN một mình
// không vượt qua được. Nếu lấy TURN thất bại vì lý do gì đó, tự động lùi về chỉ dùng
// STUN (giống Giai đoạn 1 cũ) để cuộc gọi vẫn có cơ hội chạy thay vì treo cứng.
async function getIceServers(): Promise<RTCIceServer[]> {
  try {
    // Use the same authenticated project as signaling, including in preview.
    const { data, error } = await supabase.functions.invoke("get-turn-credentials");
    if (error || !data) return STUN_ONLY;
    if (!Array.isArray(data.iceServers) || !data.iceServers.length) {
      console.error("[call] get-turn-credentials không có iceServers hợp lệ, dùng STUN-only:", data);
      return STUN_ONLY;
    }
    return data.iceServers;
  } catch (err) {
    console.error("[call] Lỗi khi lấy TURN credentials, dùng STUN-only:", err);
    return STUN_ONLY;
  }
}

const RING_TIMEOUT_MS = 30_000;

// setSinkId (chọn thiết bị xuất âm thanh) chỉ hỗ trợ ở 1 số trình duyệt (Chrome/Edge
// desktop+Android, Safari 18.4+ cả macOS/iOS; Firefox chưa hỗ trợ) — kiểm tra 1 lần,
// ẨN nút bật loa ngoài hoàn toàn nếu trình duyệt không hỗ trợ, thay vì hiện nút vô dụng.
const SPEAKER_TOGGLE_SUPPORTED =
  typeof window !== "undefined" && typeof (window as any).HTMLMediaElement?.prototype?.setSinkId === "function";

type CallPeerInfo = { id: string; full_name: string | null; avatar_url: string | null };

type CallState =
  | { status: "idle" }
  | { status: "calling"; callId: string; peer: CallPeerInfo; video: boolean }
  | {
      status: "incoming";
      callId: string;
      peer: CallPeerInfo;
      offerSdp?: RTCSessionDescriptionInit;
      viaLateDetection?: boolean;
      video: boolean;
    }
  | { status: "connected"; callId: string; peer: CallPeerInfo; startedAt: number; video: boolean };

interface CallCtxValue {
  state: CallState;
  startCall: (peer: CallPeerInfo, opts?: { asAnswerToCallId?: string; video?: boolean }) => void;
}

const CallCtx = createContext<CallCtxValue>({ state: { status: "idle" }, startCall: () => {} });

export function useCall() {
  return useContext(CallCtx);
}

// --- Chuông báo bằng Web Audio API (không cần file âm thanh, không tốn upload) ---
function useRingtone() {
  const ctxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const unlockedRef = useRef(false);

  useEffect(() => {
    // Trình duyệt chặn AudioContext tự phát nếu chưa có tương tác người dùng.
    // Mở khoá 1 lần khi người dùng chạm/bấm bất cứ đâu trong app.
    const unlock = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) ctxRef.current = new AC();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const beep = (freq: number, durationMs: number) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  };

  const start = (pattern: "ring" | "ringback") => {
    stop();
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) ctxRef.current = new AC();
    }
    const play = () => {
      if (pattern === "ring") {
        beep(880, 350);
        setTimeout(() => beep(880, 350), 450);
      } else {
        beep(440, 900);
      }
    };
    play();
    intervalRef.current = setInterval(play, pattern === "ring" ? 2000 : 1600);
  };

  const stop = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => stop, []);

  return { start, stop };
}

export function CallProvider({ children }: { children: ReactNode }) {
  const { user, profile, isApproved, isAdmin } = useAuth();
  const { t } = useLanguage();
  const nav = useNavigate();
  const [state, setState] = useState<CallState>({ status: "idle" });
  const [muted, setMuted] = useState(false);
  const switching = useRef<MediaStream | null>(null);
  const micPending = useRef<MediaStream | null>(null);
  const [changingMic, setChangingMic] = useState(false);
  const [playBlocked, setPlayBlocked] = useState(false);
  const [changingCamera, setChangingCamera] = useState(false);
  const mediaGeneration = useRef(0);
  const [cameraOff, setCameraOff] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [mainView, setMainView] = useState<"remote" | "local">("remote");

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const facingModeRef = useRef<"user" | "environment">("user");
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const stateRef = useRef<CallState>(state);
  const amICallerRef = useRef(false);
  const ringTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const durationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [, forceTick] = useState(0);
  const ringtone = useRingtone();
  // Chốt chống bấm 2 lần (Gọi / Nghe) trong lúc còn đang xin mic, lấy TURN.
  const startingRef = useRef(false);
  const acceptingRef = useRef(false);
  // callId mà mình đang TRẢ LỜI (đã vào connectAsCallee) — nhận ra offer gửi lặp.
  const calleeOfCallIdRef = useRef<string | null>(null);
  // Những người MÌNH đã chặn — cuộc gọi của họ bị bỏ qua im lặng (tín hiệu gọi đi qua kênh
  // broadcast nên RLS của bảng calls không tự chặn được chuông).
  const blockedIdsRef = useRef<Set<string>>(new Set());
  // Cuộc gọi đang chờ kiểm lại "còn chặn không" — ICE candidate tới trong lúc chờ được giữ lại.
  const verifyingCallIdRef = useRef<string | null>(null);

  stateRef.current = state;
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const canReceiveCalls = !!user && (isApproved || isAdmin);

  const clearRingTimeout = () => {
    if (ringTimeoutRef.current) {
      clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }
  };

  const cleanupCall = () => {
    mediaGeneration.current++;
    switching.current = null;
    micPending.current = null;
    setChangingMic(false);
    setPlayBlocked(false);
    setChangingCamera(false);
    clearRingTimeout();
    ringtone.stop();
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    pendingIceRef.current = [];
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (SPEAKER_TOGGLE_SUPPORTED) {
      // Trả sinkId về "default" giữa các cuộc gọi — nếu không, cuộc gọi sau vẫn "dính"
      // thiết bị xuất âm mà cuộc gọi trước đã đổi sang (có thể đã rút/không còn phát).
      [remoteAudioRef.current, remoteVideoRef.current].forEach((el) => {
        if (el) void (el as any).setSinkId("default").catch(() => {});
      });
    }
    setMuted(false);
    setCameraOff(false);
    setSpeakerOn(false);
    setMainView("remote");
    facingModeRef.current = "user";
    acceptingRef.current = false;
    calleeOfCallIdRef.current = null;
    closeOutboundChannel();
    // Đặt "rảnh" NGAY (không chờ React vẽ lại) để các bước async đang chạy dở (xin mic, lấy
    // TURN…) kiểm lại là thấy cuộc gọi đã kết thúc. Chỗ nào cần trạng thái khác sẽ tự đặt lại sau.
    stateRef.current = { status: "idle" };
  };

  const outboundRef = useRef<{
    peerId: string;
    channel: ReturnType<typeof supabase.channel>;
    ready: boolean;
    closing: boolean;
    queue: { event: string; payload: Record<string, unknown> }[];
  } | null>(null);

  // Dùng LẠI 1 kênh duy nhất cho toàn bộ tín hiệu (offer/answer/ice) của 1 cuộc gọi,
  // thay vì tạo kênh mới cho mỗi tin nhắn — tránh bắn hàng loạt kênh trùng tên cùng
  // lúc khi ICE candidate dồn dập (đây là nguyên nhân candidate bị rớt trước đó).
  const sendSignal = (peerId: string, event: string, payload: Record<string, unknown>) => {
    let ob = outboundRef.current;
    if (!ob || ob.peerId !== peerId || ob.closing) {
      if (ob) supabase.removeChannel(ob.channel);
      const channel = supabase.channel(`call:${peerId}`);
      ob = { peerId, channel, ready: false, closing: false, queue: [] };
      outboundRef.current = ob;
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED" && outboundRef.current === ob) {
          ob!.ready = true;
          const pending = ob!.queue;
          ob!.queue = [];
          pending.forEach((m) => void channel.send({ type: "broadcast", event: m.event, payload: m.payload }));
        }
      });
    }
    if (ob.ready) {
      void ob.channel.send({ type: "broadcast", event, payload });
    } else {
      ob.queue.push({ event, payload });
    }
  };

  const closeOutboundChannel = () => {
    const ob = outboundRef.current;
    if (!ob) return;
    // Đánh dấu "đang đóng" ngay — để nếu ngay sau đó có cuộc gọi MỚI tới ĐÚNG người
    // này (VD kịch bản "đụng độ": vừa huỷ cuộc gọi cũ, lập tức kết nối lại với cùng
    // người đó), sendSignal biết phải tạo kênh hoàn toàn mới thay vì tưởng nhầm dùng
    // lại được kênh cũ sắp bị xoá — nếu không, kênh sẽ bị xoá giữa chừng trong lúc
    // cuộc gọi mới đang dùng nó, gây mất tín hiệu ICE khiến "kết nối được nhưng câm".
    // Trễ việc xoá thật + null hoá tham chiếu 1 nhịp để tín hiệu cuối (VD "reject")
    // kịp gửi đi trước khi dọn dẹp.
    ob.closing = true;
    setTimeout(() => {
      if (outboundRef.current === ob) outboundRef.current = null;
      supabase.removeChannel(ob.channel);
    }, 600);
  };

  // Ghi lại kết quả cuộc gọi vào bảng `calls` — dùng upsert theo callId nên bên nào
  // ghi trước cũng được, bên còn lại (nếu có ghi) sẽ merge đè lên đúng 1 dòng, không
  // tạo trùng. Nếu cuộc gọi đã kết nối thật (status "connected") thì luôn tính là
  // "answered" bất kể lý do kết thúc gọi hàm này là gì.
  const logCall = async (status: "answered" | "missed" | "declined" | "busy") => {
    const s = stateRef.current;
    if (s.status === "idle" || !user) return;
    const iAmCaller = amICallerRef.current;
    const callerId = iAmCaller ? user.id : s.peer.id;
    const calleeId = iAmCaller ? s.peer.id : user.id;
    const isConnected = s.status === "connected";
    const durationSeconds = isConnected ? Math.max(0, Math.floor((Date.now() - s.startedAt) / 1000)) : null;
    try {
      await supabase.from("calls").upsert(
        {
          id: s.callId,
          caller_id: callerId,
          callee_id: calleeId,
          status: isConnected ? "answered" : status,
          call_type: s.video ? "video" : "voice",
          answered_at: isConnected ? new Date(s.startedAt).toISOString() : null,
          ended_at: new Date().toISOString(),
          duration_seconds: durationSeconds,
        } as any,
        { onConflict: "id" },
      );
    } catch {
      /* không chặn luồng kết thúc cuộc gọi nếu ghi log lỗi */
    }
    // Báo thẳng cho khung chat (nếu đang mở với đúng người này) biết cuộc gọi vừa có
    // kết quả — để nó tự làm mới lại bong bóng cuộc gọi ngay lập tức, không phụ thuộc
    // Realtime của bảng "calls" (không chắc chắn/độ trễ khó lường) và không bắt phải
    // thoát ra vào lại mới thấy cập nhật.
    window.dispatchEvent(new CustomEvent("call:logged", { detail: { peerId: s.peer.id } }));
  };

  const endCall = (notifyPeer: boolean, reason?: string) => {
    const s = stateRef.current;
    if (notifyPeer && s.status !== "idle") {
      sendSignal(s.peer.id, "end", { callId: s.callId, reason: reason ?? "hangup" });
    }
    if (s.status !== "idle") {
      void logCall(callEndStatus(s.status, reason));
      // Kết thúc cuộc gọi (dù bằng cách nào) thì đưa thẳng vào khung chat với người đó
      // luôn — dù trước đó đang ở trang bất kỳ (VD Trang chủ) khi bắt/kết thúc cuộc gọi.
      nav(`/tin-nhan/${s.peer.id}`);
    }
    cleanupCall();
    setState({ status: "idle" });
  };

  const playRemote = () => {
    const stream = remoteStreamRef.current;
    const element = remoteVideoRef.current ?? remoteAudioRef.current;
    if (!element || !stream) return;
    if (element.srcObject !== stream) element.srcObject = stream;
    void element.play().then(() => {
      if (remoteStreamRef.current === stream) setPlayBlocked(false);
    }).catch(() => {
      if (remoteStreamRef.current === stream && element.paused) setPlayBlocked(true);
    });
  };

  const watchInput = (stream: MediaStream, track: MediaStreamTrack) => {
    const ended = () => {
      if (localStreamRef.current !== stream || !stream.getTracks().includes(track)) return;
      if (track.kind === "audio") setMuted(true);
      else setCameraOff(true);
    };
    if (track.readyState === "ended") ended();
    else track.addEventListener("ended", ended, {once:true});
  };

  const adoptInput = (stream: MediaStream) => {
    localStreamRef.current = stream;
    const camera = stream.getVideoTracks()[0];
    if (camera) facingModeRef.current = actualFacing(camera, "user");
    stream.getTracks().forEach(track => watchInput(stream, track));
  };

  const setupPeerConnection = (peerId: string, callId: string, iceServers: RTCIceServer[], video: boolean) => {
    const pc = new RTCPeerConnection({ iceServers });
    pcRef.current = pc;

    pc.onicecandidate = (e) => {
      if (e.candidate) sendSignal(peerId, "ice", { callId, candidate: e.candidate.toJSON() });
    };

    pc.ontrack = ({track}) => {
      if (pcRef.current !== pc || (!video && track.kind !== "audio")) return;
      const stream = remoteStreamRef.current ??= new MediaStream();
      receiveTrack(stream, track);
      if (!video || remoteVideoRef.current) playRemote();
    };

    pc.oniceconnectionstatechange = () => {
      if (pcRef.current === pc && pc.iceConnectionState === "failed") {
        toast.error(t("call.connectionFailed"));
        endCall(true, "failed");
      }
    };

    return pc;
  };

  // video=false: chỉ xin mic (gọi thoại, hành vi cũ). video=true: xin cả camera —
  // nếu bị từ chối/lỗi thì HUỶ CUỘC GỌI LUÔN, không âm thầm lùi về gọi thoại (để
  // người dùng biết rõ vì sao và có thể thử lại đúng ý mình).
  const getMedia = async (video: boolean): Promise<MediaStream | null> => {
    const generation = mediaGeneration.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: video ? { facingMode: facingModeRef.current } : false,
      });
      if (generation !== mediaGeneration.current) {
        stream.getTracks().forEach(tr => tr.stop());
        return null;
      }
      return stream;
    } catch (error) {
      if (generation === mediaGeneration.current) toast.error(t(mediaErrorKey(error, video)));
      return null;
    }
  };

  const startCall = async (peer: CallPeerInfo, opts?: { asAnswerToCallId?: string; video?: boolean }) => {
    if (!user || !profile) return;
    if (peer.id === user.id) return; // không tự gọi cho chính mình
    if (stateRef.current.status !== "idle" || startingRef.current) {
      if (stateRef.current.status !== "idle") toast.error(t("call.alreadyInCall"));
      return;
    }
    startingRef.current = true;
    try {
      // "Trả lời" qua đường trễ (opts.asAnswerToCallId): dùng LẠI đúng callId gốc thay vì
      // tạo cuộc gọi mới — giữ đúng chiều "ai gọi ai" trong DB (không bị đảo ngược), và
      // tránh tạo ra 1 dòng "ringing" mồ côi không bao giờ được cập nhật.
      const isAnswering = !!opts?.asAnswerToCallId;
      const isVideo = !!opts?.video;
      const callId = opts?.asAnswerToCallId ?? crypto.randomUUID();
      const stream = await getMedia(isVideo);
      if (!stream) return;
      if (stateRef.current.status !== "idle") {
        // Trong lúc hộp thoại xin quyền mic còn mở thì đã có cuộc gọi khác tới → nhường cuộc đó.
        stream.getTracks().forEach((tr) => tr.stop());
        if (localStreamRef.current === stream) localStreamRef.current = null;
        return;
      }

      adoptInput(stream);
      amICallerRef.current = !isAnswering;
      stateRef.current = { status: "calling", callId, peer, video: isVideo };
      setState({ status: "calling", callId, peer, video: isVideo });
      ringtone.start("ringback");
      // Mỗi bước chờ bên dưới xong đều kiểm lại: người dùng đã bấm Kết thúc (hoặc cuộc gọi đã
      // đổi sang callId khác do "đụng độ") thì DỪNG — trước đây vẫn chạy tiếp, gửi offer + ghi
      // "đang đổ chuông" cho 1 cuộc đã huỷ → máy bên kia reo "ma".
      const mine = () => stillSameCall(stateRef.current, callId, ["calling"]);

      if (!isAnswering) {
        // Ghi "đang đổ chuông" vào DB TRƯỚC khi phát tín hiệu: RLS của bảng calls từ chối khi 2
        // người đã chặn nhau → dừng ngay, không đổ chuông máy người đã chặn mình. Dòng này cũng
        // là thứ kích hoạt push + "phát hiện qua đường trễ" khi người nhận đang tắt app.
        const { error } = await supabase.from("calls").insert({
          id: callId,
          caller_id: user.id,
          callee_id: peer.id,
          status: "ringing",
          call_type: isVideo ? "video" : "voice",
        } as any);
        if (!mine()) return;
        if (error) {
          console.error("[call] LỖI insert ringing:", error.message, error);
          toast.error(t("call.cannotCall"));
          cleanupCall();
          stateRef.current = { status: "idle" };
          setState({ status: "idle" });
          return;
        }
      }

      const iceServers = await getIceServers();
      if (!mine()) return;
      const pc = setupPeerConnection(peer.id, callId, iceServers, isVideo);
      stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (!mine()) {
        pc.close();
        if (pcRef.current === pc) pcRef.current = null;
        return;
      }

      sendSignal(peer.id, "offer", {
        callId,
        sdp: offer,
        video: isVideo,
        from: { id: user.id, full_name: profile.full_name, avatar_url: profile.avatar_url },
      });

      clearRingTimeout();
      ringTimeoutRef.current = setTimeout(() => {
        if (stillSameCall(stateRef.current, callId, ["calling"])) {
          toast(t("call.noAnswer"));
          endCall(true, "timeout");
        }
      }, RING_TIMEOUT_MS);
    } catch (err) {
      console.error("[call] Lỗi khi bắt đầu cuộc gọi:", err);
      if (stateRef.current.status === "calling") {
        toast.error(t("call.connectionFailed"));
        endCall(true, "failed");
      }
    } finally {
      startingRef.current = false;
    }
  };

  const connectAsCallee = async (
    callId: string,
    peer: CallPeerInfo,
    offerSdp: RTCSessionDescriptionInit,
    video: boolean,
  ) => {
    clearRingTimeout();
    ringtone.stop();
    calleeOfCallIdRef.current = callId;
    // Người gọi có thể đã cúp máy trong lúc mình còn đang xin mic / lấy TURN → mỗi bước chờ
    // xong phải kiểm lại, nếu không sẽ kẹt ở màn "đã kết nối 00:00" với 1 cuộc đã kết thúc.
    const alive = () => stillSameCall(stateRef.current, callId) && calleeOfCallIdRef.current === callId;

    const stream = await getMedia(video);
    if (!stream) {
      if (alive()) endCall(true, video ? "no-camera" : "no-mic");
      return;
    }
    if (!alive()) {
      stream.getTracks().forEach((tr) => tr.stop());
      if (localStreamRef.current === stream) localStreamRef.current = null;
      return;
    }

    adoptInput(stream);
    const iceServers = await getIceServers();
    if (!alive()) {
      stream.getTracks().forEach((tr) => tr.stop());
      if (localStreamRef.current === stream) localStreamRef.current = null;
      return;
    }
    const pc = setupPeerConnection(peer.id, callId, iceServers, video);
    stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));

    try {
      await pc.setRemoteDescription(offerSdp);
      for (const c of pendingIceRef.current) {
        try {
          await pc.addIceCandidate(c);
        } catch {
          /* ignore stale candidate */
        }
      }
      pendingIceRef.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      if (!alive()) {
        pc.close();
        if (pcRef.current === pc) pcRef.current = null;
        return;
      }
      sendSignal(peer.id, "answer", { callId, sdp: answer });
    } catch (err) {
      console.error("[call] Lỗi khi trả lời cuộc gọi:", err);
      if (alive()) {
        toast.error(t("call.connectionFailed"));
        endCall(true, "failed");
      }
      return;
    }

    const startedAt = Date.now();
    stateRef.current = { status: "connected", callId, peer, startedAt, video };
    setState({ status: "connected", callId, peer, startedAt, video });
    if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    durationTimerRef.current = setInterval(() => forceTick((n) => n + 1), 1000);
  };

  const acceptCall = async () => {
    const s = stateRef.current;
    if (s.status !== "incoming" || acceptingRef.current) return;
    acceptingRef.current = true;
    nav(`/tin-nhan/${s.peer.id}`);

    if (s.viaLateDetection) {
      // Phát hiện qua đường trễ (mở app sau khi chuông đã reo, không bắt được offer
      // sống qua kênh realtime) — "Nghe" ở đây nghĩa là gọi ngược lại cho người đó ngay,
      // nhưng dùng LẠI đúng callId gốc (giữ đúng chiều "ai gọi ai" trong DB). Nếu họ vẫn
      // đang mở app chờ (trạng thái "calling"), nhánh xử lý "đụng độ" trong offer handler
      // bên dưới sẽ tự nhận ra và nối 2 bên lại làm 1 — không cần SDP cũ.
      const peer = s.peer;
      const originalCallId = s.callId;
      const isVideo = s.video;
      cleanupCall();
      stateRef.current = { status: "idle" };
      setState({ status: "idle" });
      await startCall(peer, { asAnswerToCallId: originalCallId, video: isVideo });
      return;
    }

    if (!s.offerSdp) return;
    await connectAsCallee(s.callId, s.peer, s.offerSdp, s.video);
  };

  const declineCall = () => {
    const s = stateRef.current;
    if (s.status !== "incoming") return;
    sendSignal(s.peer.id, "reject", { callId: s.callId });
    void logCall("declined");
    nav(`/tin-nhan/${s.peer.id}`);
    cleanupCall();
    setState({ status: "idle" });
  };

  const toggleMute = async () => {
    const stream = localStreamRef.current;
    const pc = pcRef.current;
    if (!stream || !pc || micPending.current) return;
    const track = stream.getAudioTracks()[0];
    if (track && track.readyState !== "ended") {
      track.enabled = !track.enabled;
      setMuted(!track.enabled);
      return;
    }
    const current = () => localStreamRef.current === stream && pcRef.current === pc;
    micPending.current = stream;
    setChangingMic(true);
    try {
      const mic = await restartMic(stream, pc, current);
      if (mic && current()) {
        setMuted(false);
        watchInput(stream, mic);
      }
    } catch (error) {
      if (current()) toast.error(t(mediaErrorKey(error, false)));
    } finally {
      if (micPending.current === stream) {
        micPending.current = null;
        setChangingMic(false);
      }
    }
  };

  const toggleCamera = () => {
    const stream = localStreamRef.current;
    if (!stream || switching.current) return;
    const track = stream.getVideoTracks()[0];
    if (!track || track.readyState === "ended") return void switchCamera(true);
    track.enabled = !track.enabled;
    setCameraOff(!track.enabled);
  };

  const switchCamera = async (restart = false) => {
    const stream = localStreamRef.current;
    const pc = pcRef.current;
    if (!stream || !pc || switching.current) return;
    const current = () => localStreamRef.current === stream && pcRef.current === pc;
    switching.current = stream;
    setChangingCamera(true);
    try {
      const result = await changeCamera(stream, pc, facingModeRef.current, current, restart);
      if (!result || !current()) return;
      facingModeRef.current = result.facing;
      setCameraOff(!stream.getVideoTracks()[0].enabled);
      watchInput(stream, stream.getVideoTracks()[0]);
      if (!result.switched) toast.error(t("call.cameraUnavailable"));
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        void localVideoRef.current.play().catch(() => {});
      }
    } catch (error) {
      if (current()) {
        setCameraOff(!stream.getVideoTracks().some(tr => tr.enabled && tr.readyState === "live"));
        toast.error(t(mediaErrorKey(error,true)));
      }
    } finally {
      if (switching.current === stream) {
        switching.current = null;
        setChangingCamera(false);
      }
    }
  };

  // Bật/tắt loa ngoài: tìm thiết bị audiooutput có label khớp "speaker" (loa ngoài) so
  // với thiết bị mặc định/tai nghe (earpiece/receiver) qua enumerateDevices(), rồi
  // setSinkId lên CẢ audio+video ref (chỉ 1 trong 2 đang thật sự phát tuỳ voice/video
  // call). Không tìm thấy thiết bị "speaker" riêng (VD trên desktop, hoặc label không rõ)
  // thì lùi về deviceId "default" — vẫn đổi state UI để nút không đứng im, dù việc đổi
  // thiết bị thật có thể không có tác dụng rõ rệt trên máy đó.
  const toggleSpeaker = async () => {
    if (!SPEAKER_TOGGLE_SUPPORTED) return;
    const next = !speakerOn;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const outputs = devices.filter((d) => d.kind === "audiooutput");
      const speakerDev = outputs.find((d) => /speaker/i.test(d.label));
      const earpieceDev = outputs.find((d) => /earpiece|receiver/i.test(d.label));
      const sinkId = next ? (speakerDev?.deviceId ?? "default") : (earpieceDev?.deviceId ?? "default");
      const targets = [remoteAudioRef.current, remoteVideoRef.current].filter((el): el is HTMLMediaElement => !!el);
      await Promise.all(targets.map((el) => (el as any).setSinkId(sinkId)));
      setSpeakerOn(next);
    } catch {
      toast.error(t("call.speakerUnsupported"));
    }
  };

  // --- Nghe tín hiệu trên kênh riêng của mình ---
  useEffect(() => {
    if (!canReceiveCalls || !user) return;
    const ch = supabase.channel(`call:${user.id}`);

    // Đổ chuông cho 1 cuộc gọi đến (dùng chung cho đường thường và đường "vừa bỏ chặn").
    const ring = (callId: string, from: CallPeerInfo, sdp: RTCSessionDescriptionInit, isVideo: boolean) => {
      amICallerRef.current = false;
      stateRef.current = { status: "incoming", callId, peer: from, offerSdp: sdp, video: isVideo };
      setState({ status: "incoming", callId, peer: from, offerSdp: sdp, video: isVideo });
      ringtone.start("ring");
      // Kiểm lại danh sách chặn ngay sau khi đổ chuông (phòng khi mình vừa chặn họ ở màn khác,
      // danh sách trong bộ nhớ chưa kịp cập nhật) — đúng là đã chặn thì tắt chuông im lặng.
      void supabase
        .from("blocks")
        .select("id")
        .eq("blocker_id", user.id)
        .eq("blocked_id", from.id)
        .maybeSingle()
        .then(({ data }) => {
          if (!data) return;
          blockedIdsRef.current.add(from.id);
          if (stillSameCall(stateRef.current, callId, ["incoming"])) {
            cleanupCall();
            stateRef.current = { status: "idle" };
            setState({ status: "idle" });
          }
        });
      clearRingTimeout();
      ringTimeoutRef.current = setTimeout(() => {
        if (stillSameCall(stateRef.current, callId, ["incoming"])) {
          sendSignal(from.id, "reject", { callId, reason: "timeout" });
          void logCall("missed");
          cleanupCall();
          setState({ status: "idle" });
        }
      }, RING_TIMEOUT_MS);
    };

    ch.on("broadcast", { event: "offer" }, ({ payload }) => {
      const { callId, sdp, from, video } = payload as {
        callId: string;
        sdp: RTCSessionDescriptionInit;
        from: CallPeerInfo;
        video?: boolean;
      };
      const isVideo = !!video;
      const cur = stateRef.current;
      const decision = decideOnOffer({
        myId: user.id,
        fromId: from.id,
        incomingCallId: callId,
        phase: cur.status,
        curCallId: cur.status === "idle" ? null : cur.callId,
        curPeerId: cur.status === "idle" ? null : cur.peer.id,
        calleeOfCallId: calleeOfCallIdRef.current,
        blocked: blockedIdsRef.current.has(from.id),
      });
      if (decision === "duplicate") return;
      if (decision === "blocked") {
        // Danh sách chặn trong bộ nhớ có thể đã cũ (mình vừa BỎ chặn ở màn khác) → hỏi lại DB.
        // Còn chặn thì im lặng bỏ qua; hết chặn thì đổ chuông như thường.
        verifyingCallIdRef.current = callId;
        pendingIceRef.current = [];
        void supabase
          .from("blocks")
          .select("id")
          .eq("blocker_id", user.id)
          .eq("blocked_id", from.id)
          .maybeSingle()
          .then(({ data, error }) => {
            if (verifyingCallIdRef.current !== callId) return;
            verifyingCallIdRef.current = null;
            if (data || error) {
              pendingIceRef.current = [];
              return;
            }
            blockedIdsRef.current.delete(from.id);
            if (stateRef.current.status === "idle") ring(callId, from, sdp, isVideo);
          });
        return;
      }

      // "Đụng độ": mình đang gọi ĐÚNG người này, mà họ cũng đang gọi lại mình cùng lúc
      // (thường do họ không thấy chuông đổ nên tự bấm gọi lại, hoặc đang "Nghe" 1 cuộc
      // gọi phát hiện qua đường trễ). Thay vì báo "bận" vô lý, coi như họ vừa bắt máy.
      // Sửa 14/11: trước đây CẢ HAI cùng nhường → không ai giữ offer → kết nối thất bại. Giờ
      // phân vai cố định (xem decideOnOffer): 1 bên giữ vai người gọi và gửi lại offer.
      if (decision === "hold") {
        const local = pcRef.current?.localDescription;
        const profile = profileRef.current;
        if (cur.status === "calling" && local && profile) {
          // localDescription lúc này đã kèm các ICE candidate gom được → bên kia không bị thiếu.
          sendSignal(from.id, "offer", {
            callId: cur.callId,
            sdp: { type: local.type, sdp: local.sdp },
            video: cur.video,
            from: { id: user.id, full_name: profile.full_name, avatar_url: profile.avatar_url },
          });
        }
        return;
      }
      if (decision === "yield" && cur.status === "calling") {
        const abandonedCallId = cur.callId;
        cleanupCall();
        // callId khớp cuộc mình đang gọi đi (đối phương "Nghe" qua đường trễ bằng đúng callId
        // gốc) → mình vẫn là người gọi ban đầu, GIỮ amICallerRef để chiều "ai gọi ai" trong
        // nhật ký không bị đảo. callId KHÁC (hai người cùng bấm gọi) → mình thành người nghe
        // của cuộc gọi của họ; dòng "ringing" của lượt gọi mình vừa bỏ được khép lại.
        if (abandonedCallId !== callId) {
          amICallerRef.current = false;
          void supabase
            .from("calls")
            .update({ status: "answered", ended_at: new Date().toISOString(), duration_seconds: 0 } as any)
            .eq("id", abandonedCallId)
            .eq("caller_id", user.id)
            .eq("status", "ringing")
            .then(() => {});
        }
        // Cập nhật callId NGAY (không đợi connectAsCallee xử lý xong) — nếu không, các
        // ICE candidate của đối phương đến trong lúc đang thương lượng (xin quyền mic,
        // lấy TURN...) sẽ bị handler "ice" âm thầm bỏ qua vì so sánh với callId CŨ, gây
        // đúng hiện tượng "kết nối được nhưng câm".
        stateRef.current = { status: "calling", callId, peer: from, video: isVideo };
        setState({ status: "calling", callId, peer: from, video: isVideo });
        void connectAsCallee(callId, from, sdp, isVideo);
        return;
      }

      if (decision !== "ring") {
        sendSignal(from.id, "busy", { callId });
        return;
      }
      pendingIceRef.current = [];
      ring(callId, from, sdp, isVideo);
    });
    ch.on("broadcast", { event: "answer" }, async ({ payload }) => {
      const { callId, sdp } = payload as { callId: string; sdp: RTCSessionDescriptionInit };
      const s = stateRef.current;
      if (s.status !== "calling" || s.callId !== callId || !pcRef.current) return;
      clearRingTimeout();
      ringtone.stop();
      const pc = pcRef.current;
      try {
        await pc.setRemoteDescription(sdp);
      } catch {
        if (pcRef.current === pc) {
          toast.error(t("call.connectionFailed"));
          endCall(true, "failed");
        }
        return;
      }
      if (pcRef.current !== pc) return;
      for (const c of pendingIceRef.current) {
        try {
          await pc.addIceCandidate(c);
        } catch {
          /* ignore */
        }
      }
      if (pcRef.current !== pc) return;
      pendingIceRef.current = [];
      const startedAt = Date.now();
      setState({ status: "connected", callId, peer: s.peer, startedAt, video: s.video });
      if (durationTimerRef.current) clearInterval(durationTimerRef.current);
      durationTimerRef.current = setInterval(() => forceTick((n) => n + 1), 1000);
    });

    ch.on("broadcast", { event: "ice" }, async ({ payload }) => {
      const { callId, candidate } = payload as { callId: string; candidate: RTCIceCandidateInit };
      const s = stateRef.current;
      if (s.status === "idle" && verifyingCallIdRef.current === callId) {
        pendingIceRef.current.push(candidate);
        return;
      }
      if (s.status === "idle" || s.callId !== callId) return;
      if (pcRef.current?.remoteDescription) {
        try {
          await pcRef.current.addIceCandidate(candidate);
        } catch {
          /* ignore */
        }
      } else {
        pendingIceRef.current.push(candidate);
      }
    });

    ch.on("broadcast", { event: "reject" }, ({ payload }) => {
      const { callId, reason } = payload as { callId: string; reason?: string };
      const s = stateRef.current;
      if (s.status === "calling" && s.callId === callId) {
        // Máy bên kia reo hết giờ mà không ai bấm → là "không bắt máy", không phải "từ chối".
        if (reason === "timeout") {
          toast(t("call.noAnswer"));
          endCall(false, "timeout");
          return;
        }
        toast(t("call.declined"));
        endCall(false, "declined");
      }
    });

    ch.on("broadcast", { event: "busy" }, ({ payload }) => {
      const { callId } = payload as { callId: string };
      const s = stateRef.current;
      if (s.status === "calling" && s.callId === callId) {
        toast(t("call.busy"));
        endCall(false, "busy");
      }
    });

    ch.on("broadcast", { event: "end" }, ({ payload }) => {
      const { callId } = payload as { callId: string };
      const s = stateRef.current;
      if (s.status !== "idle" && s.callId === callId) {
        toast(t("call.ended"));
        void logCall(s.status === "connected" ? "answered" : "missed");
        cleanupCall();
        setState({ status: "idle" });
      }
    });

    ch.subscribe();

    void supabase
      .from("blocks")
      .select("blocked_id")
      .eq("blocker_id", user.id)
      .then(({ data }) => {
        blockedIdsRef.current = new Set(((data ?? []) as { blocked_id: string }[]).map((r) => r.blocked_id));
      });

    // Đóng tab / thoát hẳn app giữa cuộc gọi → báo bên kia kết thúc ngay (trước đây họ phải chờ
    // ~30 giây tới khi kết nối tự rớt) và ghi nhật ký.
    const onPageHide = () => {
      mediaGeneration.current++;
      if (stateRef.current.status !== "idle") endCall(true, "hangup");
    };
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("pagehide", onPageHide);
      supabase.removeChannel(ch);
    };
  }, [canReceiveCalls, user?.id]);

  // --- Phát hiện cuộc gọi qua đường trễ: mở app lên (từ thông báo hoặc mở icon bình
  // thường) trong lúc có người đang gọi mà lỡ không bắt được offer sống qua kênh
  // realtime (do app đang đóng lúc họ gọi). Kiểm tra 1 lần khi vừa có quyền nhận cuộc
  // gọi — nếu có, tự nhảy thẳng vào màn hình Nghe/Từ chối, không cần vào lịch sử rồi
  // gọi lại thủ công.
  useEffect(() => {
    if (!canReceiveCalls || !user) return;

    const checkPendingRinging = async () => {
      if (stateRef.current.status !== "idle") return;
      const cutoffIso = new Date(Date.now() - RING_TIMEOUT_MS).toISOString();
      const { data, error } = await supabase
        .from("calls")
        .select("id, caller_id, created_at, call_type")
        .eq("callee_id", user.id)
        .eq("status", "ringing")
        .gt("created_at", cutoffIso)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) {
        console.error("[call] LỖI kiểm tra cuộc gọi đang đổ chuông:", error.message);
        return;
      }
      if (!data || stateRef.current.status !== "idle") return;

      const { data: callerProfile } = await supabase
        .from("profiles_public")
        .select("id, full_name, avatar_url")
        .eq("id", data.caller_id)
        .maybeSingle();
      const peer: CallPeerInfo = callerProfile
        ? { id: callerProfile.id, full_name: callerProfile.full_name, avatar_url: callerProfile.avatar_url }
        : { id: data.caller_id, full_name: null, avatar_url: null };

      amICallerRef.current = false;
      setState({
        status: "incoming",
        callId: data.id,
        peer,
        viaLateDetection: true,
        video: (data as any).call_type === "video",
      });
      ringtone.start("ring");
      const remainingMs = Math.max(3000, RING_TIMEOUT_MS - (Date.now() - new Date(data.created_at).getTime()));
      ringTimeoutRef.current = setTimeout(() => {
        if (stateRef.current.status === "incoming") {
          void logCall("missed");
          cleanupCall();
          setState({ status: "idle" });
        }
      }, remainingMs);
    };

    void checkPendingRinging();

    // Kiểm tra lại mỗi khi tab/app quay lại trạng thái hiển thị (VD: người dùng vừa
    // minimize/chuyển app khác rồi quay lại) — không chỉ lúc component vừa mount, vì
    // component có thể vẫn đang tồn tại (không unmount) suốt lúc app bị ẩn đi, nên hiệu
    // ứng mount-only trước đây sẽ không tự chạy lại.
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkPendingRinging();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canReceiveCalls, user?.id]);

  useEffect(() => () => {
    cleanupCall();
    setState({ status: "idle" });
    blockedIdsRef.current.clear();
  }, [user?.id]);

  // Gắn lại stream vào thẻ <video> mỗi khi state đổi — đảm bảo chắc chắn dù thẻ
  // <video> chỉ được mount SAU khi stream đã có sẵn (thứ tự mount/ontrack không cố
  // định), thay vì chỉ gán 1 lần lúc getMedia()/ontrack chạy.
  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
      void localVideoRef.current.play().catch(() => {});
    }
    if (remoteStreamRef.current) playRemote();
  }, [state]);

  const elapsed = state.status === "connected" ? Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000)) : 0;
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  const isVideoMode = (state.status === "calling" || state.status === "connected") && state.video;
  const remoteIsMain = mainView === "remote";

  return (
    <CallCtx.Provider value={{ state, startCall }}>
      {children}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
      {state.status !== "idle" && (
        <div
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 px-6 ${
            isVideoMode ? "bg-black overflow-hidden" : "bg-background/98 backdrop-blur-sm"
          }`}
        >
          {playBlocked && (
            <button onClick={playRemote} className="absolute top-1/3 z-20 rounded-full px-4 py-3 bg-primary text-primary-foreground">
              {t("call.playRemote")}
            </button>
          )}
          {isVideoMode ? (
            <>
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                onClick={() => setMainView((v) => (v === "remote" ? "local" : "remote"))}
                className={
                  remoteIsMain
                    ? "absolute inset-0 w-full h-full object-cover bg-black cursor-pointer"
                    : "absolute top-4 right-4 w-28 h-40 rounded-xl object-cover border-2 border-white/30 shadow-lg bg-black/60 z-10 cursor-pointer"
                }
              />
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                onClick={() => setMainView((v) => (v === "remote" ? "local" : "remote"))}
                className={
                  !remoteIsMain
                    ? "absolute inset-0 w-full h-full object-cover bg-black cursor-pointer"
                    : `absolute top-4 right-4 w-28 h-40 rounded-xl object-cover border-2 border-white/30 shadow-lg bg-black/60 z-10 cursor-pointer ${
                        cameraOff ? "hidden" : ""
                      }`
                }
              />
              <div className="pointer-events-none absolute top-6 left-0 right-0 text-center text-white z-10 px-6">
                <div className="text-lg font-bold drop-shadow">{state.peer.full_name || "…"}</div>
                <div className="text-sm opacity-90 drop-shadow mt-1">
                  {state.status === "calling" && t("call.calling")}
                  {state.status === "connected" && `${mm}:${ss}`}
                </div>
              </div>
            </>
          ) : (
            <>
              <Avatar path={state.peer.avatar_url} name={state.peer.full_name} size={96} />
              <div className="text-center">
                <div className="text-xl font-bold">{state.peer.full_name || "…"}</div>
                <div className="text-sm text-muted-foreground mt-1">
                  {state.status === "calling" && t("call.calling")}
                  {state.status === "incoming" && (state.video ? t("call.incomingVideo") : t("call.incoming"))}
                  {state.status === "connected" && `${mm}:${ss}`}
                </div>
              </div>
            </>
          )}

          {state.status === "incoming" ? (
            <div className={`flex items-center gap-10 mt-4 ${isVideoMode ? "z-10" : ""}`}>
              <button
                onClick={declineCall}
                className="w-16 h-16 rounded-full bg-destructive text-destructive-foreground grid place-items-center shadow-lg active:scale-95"
                aria-label={t("call.decline")}
              >
                <PhoneOff className="w-7 h-7" />
              </button>
              <button
                onClick={acceptCall}
                className="w-16 h-16 rounded-full bg-emerald-500 text-white grid place-items-center shadow-lg active:scale-95"
                aria-label={t("call.accept")}
              >
                <Phone className="w-7 h-7" />
              </button>
            </div>
          ) : (
            <div className={`flex items-center gap-2 sm:gap-6 mt-4 ${isVideoMode ? "absolute bottom-10 z-10" : ""}`}>
              {state.status === "connected" && (
                <button
                  disabled={changingMic}
                  onClick={toggleMute}
                  className={`w-14 h-14 rounded-full grid place-items-center shadow active:scale-95 ${
                    muted
                      ? "bg-accent text-foreground"
                      : isVideoMode
                        ? "bg-white/20 text-white backdrop-blur"
                        : "bg-card border text-foreground"
                  }`}
                  aria-label={muted ? t("call.unmute") : t("call.mute")}
                >
                  {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                </button>
              )}
              {state.status === "connected" && SPEAKER_TOGGLE_SUPPORTED && (
                <button
                  onClick={toggleSpeaker}
                  className={`w-14 h-14 rounded-full grid place-items-center shadow active:scale-95 ${
                    speakerOn
                      ? "bg-accent text-foreground"
                      : isVideoMode
                        ? "bg-white/20 text-white backdrop-blur"
                        : "bg-card border text-foreground"
                  }`}
                  aria-label={speakerOn ? t("call.speakerOff") : t("call.speakerOn")}
                >
                  {speakerOn ? <Volume2 className="w-6 h-6" /> : <Volume1 className="w-6 h-6" />}
                </button>
              )}
              {isVideoMode && (
                <button
                  disabled={changingCamera}
                  onClick={toggleCamera}
                  className={`w-14 h-14 rounded-full grid place-items-center shadow active:scale-95 ${
                    cameraOff ? "bg-accent text-foreground" : "bg-white/20 text-white backdrop-blur"
                  }`}
                  aria-label={cameraOff ? t("call.cameraOn") : t("call.cameraOff")}
                >
                  {cameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
                </button>
              )}
              <button
                onClick={() => endCall(true)}
                className="w-16 h-16 rounded-full bg-destructive text-destructive-foreground grid place-items-center shadow-lg active:scale-95"
                aria-label={t("call.hangup")}
              >
                <PhoneOff className="w-7 h-7" />
              </button>
              {isVideoMode && (
                <button
                  disabled={changingCamera || cameraOff || state.status !== "connected"}
                  onClick={() => void switchCamera()}
                  className="w-14 h-14 rounded-full grid place-items-center shadow active:scale-95 bg-white/20 text-white backdrop-blur"
                  aria-label={t("call.switchCamera")}
                >
                  <RotateCw className="w-6 h-6" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </CallCtx.Provider>
  );
}

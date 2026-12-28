/**
 * Guarded PWA service worker registration + Web Push subscription.
 * Never registers in dev, iframe, or Lovable preview hosts.
 * Supports ?sw=off kill switch.
 */
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { tStatic } from "@/lib/i18n";

const SW_URL = "/sw.js";
const VAPID_PUBLIC_KEY = "BHFzPpiSJBKk1OYCSIoxgwsjbBuGUsftLmhFcmvcAyl4EBtYK7DKp2QdLBuMS-4I8Z0-oqxYB66nPWs01hzZnIs";
const PUSH_ASK_KEY = "lmld:push-asked";

export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  const platformDomain = /\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const label = host.split(".")[0];
  if (platformDomain && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label))) return true;
  const previewSuffixes = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];
  return previewSuffixes.some(s => host === s || host.endsWith("." + s));
}

async function unregisterMatching() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.allSettled(
      regs
        .filter((r) => {
          const url = r.active?.scriptURL || r.installing?.scriptURL || r.waiting?.scriptURL || "";
          return url.endsWith(SW_URL);
        })
        .map((r) => r.unregister()),
    );
  } catch {}
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) output[i] = raw.charCodeAt(i);
  return output;
}

async function setupPush(registration: ServiceWorkerRegistration): Promise<{ ok: boolean; message?: string }> {
  try {
    if (!("PushManager" in window) || !("Notification" in window))
      return { ok: false, message: tStatic("push.errUnsupported") };
    if (Notification.permission !== "granted") return { ok: false, message: tStatic("push.errNoPermission") };

    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;
    if (!user) return { ok: false, message: tStatic("push.errNotLoggedIn") };

    let sub = await registration.pushManager.getSubscription();
    if (!sub) {
      sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY).buffer as ArrayBuffer,
      });
    }

    const json = sub.toJSON();
    const p256dh = json.keys?.p256dh;
    const auth = json.keys?.auth;
    if (!json.endpoint || !p256dh || !auth) return { ok: false, message: tStatic("push.errSubscription") };

    const { error: fnError } = await supabase.functions.invoke("register-push", {
      body: { endpoint: json.endpoint, p256dh, auth },
    });
    if (fnError) return { ok: false, message: fnError.message || String(fnError) };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, message: e?.message || String(e) };
  }
}

// Cờ chặn — khi popup Welcome đang mở, KHÔNG được xin quyền push / hiện banner cài app.
// Được set bởi WelcomeOnboarding. Khi đóng popup sẽ dispatch event "lmld:welcome-done".
export const WELCOME_ACTIVE_KEY = "lmld:welcome-active";
export function setWelcomeActive(active: boolean) {
  try {
    if (active) localStorage.setItem(WELCOME_ACTIVE_KEY, "1");
    else {
      localStorage.removeItem(WELCOME_ACTIVE_KEY);
      window.dispatchEvent(new Event("lmld:welcome-done"));
    }
  } catch {}
}

function isWelcomeActive() {
  try {
    return localStorage.getItem(WELCOME_ACTIVE_KEY) === "1";
  } catch {
    return false;
  }
}
function whenWelcomeDone(): Promise<void> {
  if (!isWelcomeActive()) return Promise.resolve();
  return new Promise((resolve) => {
    const h = () => {
      window.removeEventListener("lmld:welcome-done", h);
      resolve();
    };
    window.addEventListener("lmld:welcome-done", h);
  });
}

// Tự động xin quyền push 1 lần duy nhất sau khi có phiên đăng nhập hợp lệ.
// Không gọi ngay lúc load trang — chỉ chạy sau tương tác đầu tiên của người dùng
// (bắt buộc trên iOS Safari, vốn yêu cầu 1 cú tap thật mới cho phép hiện popup quyền).
function scheduleAutoAsk() {
  if (typeof window === "undefined") return;
  if (!("Notification" in window)) return;
  if (localStorage.getItem(PUSH_ASK_KEY)) return; // đã từng hỏi rồi, không hỏi lại
  if (Notification.permission !== "default") return; // đã granted hoặc denied rồi thì thôi

  const ask = async () => {
    if (localStorage.getItem(PUSH_ASK_KEY)) return;
    await whenWelcomeDone(); // chờ welcome popup đóng xong mới hỏi
    if (localStorage.getItem(PUSH_ASK_KEY)) return;
    localStorage.setItem(PUSH_ASK_KEY, "1");
    await requestPushPermission();
  };

  window.addEventListener("pointerdown", ask, { once: true });
}

export function registerPwa() {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  const inIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();
  const url = new URL(window.location.href);
  const killed = url.searchParams.get("sw") === "off";
  const isDev = !import.meta.env.PROD;
  const preview = isPreviewHost(window.location.hostname);

  if (isDev || inIframe || preview || killed) {
    void unregisterMatching();
    return;
  }

  // 15/11 — báo "Có bản mới": trang này đã có service worker điều khiển từ trước (KHÔNG phải lần cài đầu) mà bộ điều
  // khiển đổi sang bản mới (skipWaiting + clientsClaim) → bản mới đã sẵn, mời tải lại (components/UpdatePrompt).
  // Không tự tải lại (người dùng có thể đang gõ dở / đang gọi). Không đổi cách cache.
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) return;
    updateReady = true;
    window.dispatchEvent(new Event("pwa:update-ready"));
  });

  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register(SW_URL, { updateViaCache: "none" });

      // === Tự động cập nhật bản mới ===
      // Kiểm tra bản mới: ngay khi mở app, mỗi khi quay lại tab, khi focus cửa sổ,
      // khi mạng vừa online lại, và định kỳ mỗi 5 phút — không cần đóng/mở app.
      let lastCheck = 0;
      const checkUpdate = async () => {
        // Chống spam: tối thiểu 30s giữa 2 lần check
        const now = Date.now();
        if (now - lastCheck < 30 * 1000) return;
        lastCheck = now;
        try {
          // Ép fetch file sw.js bỏ qua cache trình duyệt để so sánh bytes chuẩn xác
          await fetch(SW_URL, { cache: "no-store" }).catch(() => {});
          await registration.update();
        } catch {}
      };
      void checkUpdate();
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") void checkUpdate();
      });
      window.addEventListener("focus", () => void checkUpdate());
      window.addEventListener("online", () => void checkUpdate());
      setInterval(() => void checkUpdate(), 5 * 60 * 1000);

      // Wait until active, then attempt push subscribe (idempotent).
      const ready = await navigator.serviceWorker.ready;
      await setupPush(ready ?? registration);

      // Re-attempt on auth changes so new sign-ins can subscribe too.
      supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          const reg = await navigator.serviceWorker.ready;
          await setupPush(reg);
          scheduleAutoAsk();
        }
      });
    } catch {}
  });
}
// Đã có bản mới sẵn sàng (xem controllerchange ở trên) — cho UpdatePrompt gắn sau vẫn biết.
let updateReady = false;
export const isUpdateReady = () => updateReady;

// ===== Install prompt (Add to Home Screen) =====
const INSTALL_DISMISS_KEY = "lmld:install-dismissed-at";
let deferredInstallPrompt: any = null;
// (30/10) Chrome có thể bắn beforeinstallprompt NGAY lúc tải trang — trước khi Layout gắn initInstallPrompt
// (vd đang ở trang Đăng nhập) → trước đây sự kiện bị lỡ, nút "Cài app" báo "trình duyệt chưa hỗ trợ".
// Bắt sớm ngay khi module này được nạp (main.tsx import), initInstallPrompt dùng lại.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: any) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    window.dispatchEvent(new Event("lmld:install-available"));
  });
}

export function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (window.navigator as any).standalone === true;
}

export function isIOSDevice(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/** (31/10) Máy đã cài app iLomi (Chrome Android) — khi đó Chrome KHÔNG cho nút cài nhanh, cần báo người dùng mở app sẵn có. */
export async function isAppInstalledOnDevice(): Promise<boolean> {
  try {
    const nav = navigator as any;
    if (typeof nav.getInstalledRelatedApps !== "function") return false;
    const apps = await nav.getInstalledRelatedApps();
    return Array.isArray(apps) && apps.length > 0;
  } catch {
    return false;
  }
}

export function canInstallNatively(): boolean {
  return !!deferredInstallPrompt;
}

function shouldShowInstallBanner(): boolean {
  if (isStandalone()) return false;
  const dismissedAt = localStorage.getItem(INSTALL_DISMISS_KEY);
  if (dismissedAt && Date.now() - Number(dismissedAt) < 7 * 24 * 60 * 60 * 1000) return false;
  return true;
}

export function initInstallPrompt(onShow: (canPromptNative: boolean) => void) {
  if (typeof window === "undefined") return;

  let disposed = false;
  const guardedShow = async (canPrompt: boolean) => {
    await whenWelcomeDone();
    if (disposed) return;
    if (!shouldShowInstallBanner()) return;
    onShow(canPrompt);
  };

  // Luôn lắng nghe & lưu deferred prompt — kể cả khi banner tự động đang bị ẩn (do người
  // dùng từng bấm "Để sau") — để nút "Cài app" trong trang Cài đặt vẫn dùng được về sau.
  // (sự kiện đã bắt sớm ở trên — đây chỉ hiện banner)
  if (deferredInstallPrompt) void guardedShow(true);
  const onPrompt = () => void guardedShow(true);
  window.addEventListener("beforeinstallprompt", onPrompt);

  const onInstalled = () => {
    deferredInstallPrompt = null;
    window.dispatchEvent(new Event("lmld:install-available"));
  };
  window.addEventListener("appinstalled", onInstalled);

  // iOS doesn't fire beforeinstallprompt — show banner anyway after a short delay
  const timer = isIOSDevice() && !isStandalone()
    ? setTimeout(() => void guardedShow(false), 2000) : undefined;
  return () => {
    disposed = true;
    clearTimeout(timer);
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export async function triggerInstall(): Promise<boolean> {
  if (!deferredInstallPrompt) return false;
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  window.dispatchEvent(new Event("lmld:install-available"));
  return outcome === "accepted";
}

export function dismissInstallBanner() {
  try {
    localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now()));
  } catch {}
}

export async function requestPushPermission(): Promise<"granted" | "denied" | "unsupported"> {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  const perm = await Notification.requestPermission();
  if (perm === "granted") {
    const reg = await navigator.serviceWorker.ready;
    const result = await setupPush(reg);
    if (!result.ok) {
      toast.error(tStatic("push.enableFailed", { msg: result.message ?? "" }));
    } else {
      toast.success(tStatic("push.enableSuccess"));
    }
  }
  return perm === "granted" ? "granted" : "denied";
}

// Gọi khi người dùng kéo xuống để refresh — luôn reload để chắc chắn lấy bản mới nhất.
export async function forceRefreshCheck(): Promise<void> {
  if (!("serviceWorker" in navigator)) {
    window.location.reload();
    return;
  }
  try {
    // Ép tải hẳn file sw.js mới, bỏ qua cache trình duyệt, để chắc chắn so sánh đúng bản mới nhất
    await fetch("/sw.js", { cache: "no-store" });
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) await reg.update();
  } catch {}
  window.location.reload();
}

// ===== Update status (used by UpdateIndicator) =====
export type UpdateStatus = "current" | "available";
let _updateStatus: UpdateStatus = "current";
const _updateListeners = new Set<(s: UpdateStatus) => void>();

export function getUpdateStatus(): UpdateStatus {
  return _updateStatus;
}
export function onUpdateStatusChange(cb: (s: UpdateStatus) => void): () => void {
  _updateListeners.add(cb);
  return () => _updateListeners.delete(cb);
}

function _setUpdateStatus(s: UpdateStatus) {
  const prev = _updateStatus;
  _updateStatus = s;
  _updateListeners.forEach((cb) => cb(s));
  if (s === "available" && prev !== "available") {
    // KHÔNG tự động reload nữa — ép reload đúng lúc mạng chập chờn từng gây ra bug
    // "báo mất mạng dù có mạng". Chỉ báo cho biết, để người dùng tự bấm cập nhật khi
    // họ đang rảnh tay, qua nút UpdateIndicator đã có sẵn.
    // 15/11: thay toast 8 giây (dễ lỡ, chen cả vào lúc đang gọi) bằng thanh báo giữ nguyên tới khi chạm
    // (components/UpdatePrompt — tự hoãn khi đang có cuộc gọi).
    updateReady = true;
    window.dispatchEvent(new Event("pwa:update-ready"));
  }
}

export async function applyUpdate(): Promise<void> {
  await forceRefreshCheck();
}

if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .getRegistration()
    .then((reg) => {
      if (!reg) return;
      if (reg.waiting) _setUpdateStatus("available");
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller) {
            _setUpdateStatus("available");
          }
        });
      });
    })
    .catch(() => {});
}

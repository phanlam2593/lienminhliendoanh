// Tách trạng thái giao diện theo tài khoản trên máy dùng chung.
// Lịch sử chat và trí nhớ Lomi đã có khoá riêng theo tài khoản (ai-assistant-history:<uid>, lomi-mem:<uid>) nên KHÔNG bị xoá ở đây.
// Ở đây chỉ dọn phần nhớ CHUNG của máy mà tài khoản sau không nên thừa hưởng, và bộ đệm dữ liệu trong bộ nhớ.
import { queryClient } from "@/lib/queryClient";
import { lomiTab } from "@/lib/lomiTab";

const LAST_ACCOUNT_KEY = "lmld:last-account";
/** Lựa chọn giao diện của tài khoản trước: chủ đề Lomi đang chọn, kênh Cộng đồng đang xem. */
const DEVICE_PREFS = ["lomi:tab", "lmld:community:channel"];
const SESSION_PREFS = ["lmld:community:channel", "lmld:community:locations"];

let current: string | null | undefined;

function clearDevicePrefs() {
  try {
    for (const k of DEVICE_PREFS) localStorage.removeItem(k);
    for (const k of SESSION_PREFS) sessionStorage.removeItem(k);
  } catch {
    /* bộ nhớ trình duyệt bị chặn — không có gì để dọn */
  }
  lomiTab.cur = null;
}

/** Gọi mỗi khi biết trạng thái đăng nhập. uid = null khi đã đăng xuất. */
export function syncAccountState(uid: string | null) {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(LAST_ACCOUNT_KEY);
  } catch {
    /* bỏ qua */
  }
  const previous = current ?? stored;
  // Đăng xuất, hoặc đổi sang tài khoản khác: bỏ dữ liệu đã tải của tài khoản trước khỏi bộ nhớ.
  if ((current && current !== uid) || (uid && previous && previous !== uid)) queryClient.clear();
  // Tài khoản KHÁC đăng nhập trên máy này: không thừa hưởng lựa chọn giao diện của người trước.
  // (Chính chủ đăng xuất rồi đăng nhập lại thì giữ nguyên.)
  if (uid && previous && previous !== uid) clearDevicePrefs();
  if (uid) {
    try {
      localStorage.setItem(LAST_ACCOUNT_KEY, uid);
    } catch {
      /* bỏ qua */
    }
  }
  current = uid;
}

/** Chỉ dùng trong test. */
export function resetAccountStateForTest() {
  current = undefined;
}

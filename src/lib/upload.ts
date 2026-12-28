import { supabase } from "@/integrations/supabase/client";
import { tStatic } from "@/lib/i18n";

export const MAX_SIZE_AVATAR = 5 * 1024 * 1024;
export const MAX_SIZE = 20 * 1024 * 1024;
export const ACCEPT = "image/jpeg,image/png,image/webp";

export function validateImage(file: File, maxSize = MAX_SIZE): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return tStatic("upload.errType");
  if (file.size > maxSize) return tStatic("upload.errSize", { mb: Math.round(maxSize / (1024 * 1024)) });
  return null;
}

// QUAN TRỌNG (hiệu năng + chi phí ở quy mô lớn): ảnh chụp thẳng từ điện thoại thường
// 3-8MB, tải thẳng lên vừa tốn dung lượng lưu trữ Supabase, vừa tốn băng thông mỗi lần
// người khác xem lại (kể cả avatar 40x40 cũng load nguyên file gốc). Resize + nén lại
// trước khi upload — giảm 80-95% dung lượng trung bình mà mắt thường khó nhận ra khác biệt.
async function compressImage(file: File, maxDim = 1600, quality = 0.82): Promise<File> {
  // Ảnh đã nhỏ sẵn (vd sticker, ảnh đã nén từ trước) thì bỏ qua, khỏi tốn công xử lý.
  if (file.size < 300 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    let { width, height } = bitmap;
    if (width > maxDim || height > maxDim) {
      const scale = maxDim / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    // Nếu vì lý do gì đó bản nén lại to hơn bản gốc (ảnh đã tối ưu sẵn) thì giữ nguyên bản gốc.
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    // Trình duyệt không hỗ trợ createImageBitmap/canvas (hiếm) → tải bản gốc, không chặn người dùng.
    return file;
  }
}

export async function uploadImage(
  file: File,
  folder = "general",
  ownerId?: string,
  maxSize = MAX_SIZE,
  // Bucket đích. Mặc định "uploads". Bucket khác (vd "driver-docs" — giấy tờ tài xế, riêng tư) thì đường dẫn trả về
  // có tiền tố "<bucket>/" để getSignedUrl biết ký từ bucket nào.
  bucket = "uploads",
): Promise<string> {
  const err = validateImage(file, maxSize);
  if (err) throw new Error(err);
  const compressed = await compressImage(file);
  let uid = ownerId;
  if (!uid) {
    const { data } = await supabase.auth.getUser();
    uid = data.user?.id;
  }
  if (!uid) throw new Error(tStatic("upload.errAuth"));
  const ext = compressed.name.split(".").pop() || "jpg";
  const path = `${uid}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, compressed, {
    contentType: compressed.type,
    upsert: false,
  });
  if (error) throw error;
  return bucket === "uploads" ? path : `${bucket}/${path}`;
}

// ── Tin nhắn thoại (voice message). Không nén như ảnh: file opus/mp4 đã nhỏ sẵn
// (~1KB/giây). Giới hạn 10MB là dư cho vài phút ghi âm.
export const MAX_SIZE_AUDIO = 10 * 1024 * 1024;
const AUDIO_MIMES = ["audio/webm", "audio/mp4", "audio/ogg", "audio/mpeg"];

// bucket: "voice" (mặc định) hoặc "chat" (tin nhắn riêng / chat nhóm — chỉ người trong cuộc đọc được, 18/11).
export async function uploadAudio(file: File | Blob, folder = "voice", ownerId?: string, bucket = "voice"): Promise<string> {
  const baseType = (file.type || "").split(";")[0];
  if (!AUDIO_MIMES.includes(baseType)) throw new Error(tStatic("upload.errType"));
  if (file.size > MAX_SIZE_AUDIO)
    throw new Error(tStatic("upload.errSize", { mb: Math.round(MAX_SIZE_AUDIO / (1024 * 1024)) }));
  let uid = ownerId;
  if (!uid) {
    const { data } = await supabase.auth.getUser();
    uid = data.user?.id;
  }
  if (!uid) throw new Error(tStatic("upload.errAuth"));
  const ext = baseType === "audio/mp4" ? "m4a" : baseType === "audio/ogg" ? "ogg" : baseType === "audio/mpeg" ? "mp3" : "webm";
  // Bucket "uploads" chỉ cho phép image/* nên tệp âm thanh đi vào bucket riêng "voice".
  // Đường dẫn trả về có tiền tố "voice/" để getSignedUrl() ký URL từ đúng bucket.
  const key = `${uid}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(key, file, {
    contentType: baseType,
    upsert: false,
  });
  if (error) throw error;
  return `${bucket}/${key}`;
}

const cache = new Map<string, string>();
const pending = new Map<string, Promise<string>>();

// Ảnh mặc định nằm trong bucket "uploads". Nếu path có tiền tố "<bucket>/" của một bucket
// khác đã được khai báo ở đây (vd "avatars/..." dùng cho avatar tài khoản test) thì ký URL
// từ bucket đó. Không đổi hành vi cũ với mọi path hiện có.
const EXTRA_BUCKETS = ["avatars", "voice", "driver-docs", "chat"];

export async function getSignedUrl(path: string): Promise<string> {
  if (!path) return "";
  if (cache.has(path)) return cache.get(path)!;
  let bucket = "uploads";
  let key = path;
  const prefix = path.split("/")[0];
  if (EXTRA_BUCKETS.includes(prefix)) {
    bucket = prefix;
    key = path.slice(prefix.length + 1);
  }
  if (pending.has(path)) return pending.get(path)!;
  const request = (async () => {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(key, 60 * 60 * 24 * 7);
    if (error || !data) return "";
    cache.set(path, data.signedUrl);
    return data.signedUrl;
  })();
  pending.set(path, request);
  try { return await request; }
  finally { pending.delete(path); }
}

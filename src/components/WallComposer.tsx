import { useRef, useState } from "react";
import { Image as ImageIcon, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { uploadImage, ACCEPT } from "@/lib/upload";
import { toast } from "sonner";

interface WallPost {
  id: string;
  content: string | null;
  type: "text" | "image";
  image_url: string | null;
  image_urls?: string[] | null;
  created_at: string;
}

// 05/12 (Kir): bài viết nhiều ảnh — tối đa 10 ảnh mỗi bài (ràng buộc wall_posts_image_urls_max trong DB)
export const WALL_MAX_IMAGES = 10;

interface Props {
  onPosted: (post: WallPost) => void;
}

// Đăng bài NGAY trên tường cá nhân (bảng wall_posts riêng) — KHÔNG đăng lên Cộng đồng.
export function WallComposer({ onPosted }: Props) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([]);
  const [posting, setPosting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  if (!user) return null;

  const pickFiles = (list: FileList) => {
    const room = WALL_MAX_IMAGES - files.length;
    const picked = Array.from(list).slice(0, Math.max(0, room));
    if (list.length > room) toast.message(t("wall.maxImages", { n: WALL_MAX_IMAGES }));
    setFiles((prev) => [...prev, ...picked.map((f) => ({ file: f, preview: URL.createObjectURL(f) }))]);
  };

  const removeFile = (i: number) => {
    setFiles((prev) => {
      URL.revokeObjectURL(prev[i]?.preview ?? "");
      return prev.filter((_, j) => j !== i);
    });
  };

  const clearFiles = () => {
    files.forEach((f) => URL.revokeObjectURL(f.preview));
    setFiles([]);
    if (fileInput.current) fileInput.current.value = "";
  };

  const post = async () => {
    if (!content.trim() && !files.length) return;
    setPosting(true);
    try {
      const image_urls: string[] = [];
      for (const f of files) image_urls.push(await uploadImage(f.file, "wall", user.id));
      const image_url = image_urls[0] ?? null;
      const { data, error } = await supabase
        .from("wall_posts")
        .insert({
          user_id: user.id,
          content: content.trim() || null,
          type: image_url ? "image" : "text",
          image_url,
          image_urls: image_urls.length ? image_urls : null,
        })
        .select("id, content, type, image_url, image_urls, created_at, view_count")
        .single();
      if (error) throw error;
      onPosted(data as WallPost);
      setContent("");
      clearFiles();
      toast.success(t("wall.postSuccess"));
    } catch (e: any) {
      toast.error(e.message || t("common.error"));
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="bg-card rounded-2xl p-3 shadow-sm space-y-2">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value.slice(0, 1000))}
        placeholder={t("wall.composerPlaceholder")}
        rows={2}
        className="w-full px-3 py-2 rounded-lg border bg-background text-sm resize-none"
      />
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((f, i) => (
            <div key={f.preview} className="relative">
              <img src={f.preview} alt="" className="h-20 w-20 object-cover rounded-xl" />
              <button
                type="button"
                onClick={() => removeFile(i)}
                aria-label={t("common.delete")}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-black/60 text-white grid place-items-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={files.length >= WALL_MAX_IMAGES}
          className="w-9 h-9 rounded-full hover:bg-accent grid place-items-center text-muted-foreground"
          aria-label={t("wall.addImage")}
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) pickFiles(e.target.files);
            e.currentTarget.value = "";
          }}
        />
        <button
          type="button"
          onClick={post}
          disabled={posting || (!content.trim() && !files.length)}
          className="px-4 h-9 rounded-lg bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50"
        >
          {posting ? t("wall.posting") : t("wall.post")}
        </button>
      </div>
    </div>
  );
}

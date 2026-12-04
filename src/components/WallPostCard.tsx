import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Heart, MessageCircle, Send, Pencil, Trash2, X, ChevronLeft, ChevronRight, ImagePlus, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { Avatar } from "@/components/Avatar";
import { LightboxImage } from "@/components/ImageLightbox";
import { StoredImage } from "@/components/StoredImage";
import { uploadImage, ACCEPT } from "@/lib/upload";
import { WALL_MAX_IMAGES } from "@/components/WallComposer";
import { timeAgo } from "@/lib/time";
import { toast } from "sonner";

interface WallPostCardPost {
  id: string;
  content: string | null;
  type: string;
  image_url: string | null;
  image_urls?: string[] | null;
  created_at: string;
  user_id: string;
  view_count?: number | null;
}

// 05/12 (Kir): bài nhiều ảnh — ảnh đang có trong bài (đường dẫn lưu trữ) hoặc ảnh mới chọn lúc sửa (chưa tải lên)
type EditImg = { path?: string; file?: File; preview?: string };
const postImages = (p: { image_url: string | null; image_urls?: string[] | null }) => (p.image_urls?.length ? p.image_urls : p.image_url ? [p.image_url] : []);

interface WallCommentRow {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles: { full_name: string; avatar_url: string | null } | null;
}

export function WallPostCard({ post, onDeleted }: { post: WallPostCardPost; onDeleted?: (postId: string) => void }) {
  const { user, isAdmin } = useAuth();
  const { t, lang } = useLanguage();
  const [reactionCount, setReactionCount] = useState(0);
  const [iReacted, setIReacted] = useState(false);
  const [reactBusy, setReactBusy] = useState(false);
  const [commentCount, setCommentCount] = useState(0);
  // 05/12 (Kir: "thêm lượt view như fb hay x"): đếm người xem khác nhau (record_post_view), ai cũng thấy con số, không thấy ai xem
  const viewCount = post.view_count ?? 0;
  const viewedRef = useRef(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<WallCommentRow[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [sending, setSending] = useState(false);

  const [postContent, setPostContent] = useState(post.content);
  const [images, setImages] = useState<string[]>(postImages(post));
  const [editImgs, setEditImgs] = useState<EditImg[]>([]);
  const editFileInput = useRef<HTMLInputElement>(null);
  const [editPostOpen, setEditPostOpen] = useState(false);
  const [editPostText, setEditPostText] = useState(post.content ?? "");
  const [editPostBusy, setEditPostBusy] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const isMinePost = !!user && user.id === post.user_id;

  // 18/11 (#13): mở từ tin "đã thích bài viết của bạn" (đường dẫn có ?post=<id>) → cuộn tới đúng bài + sáng viền vài giây.
  const [searchParams] = useSearchParams();
  const focused = searchParams.get("post") === post.id;
  const cardRef = useRef<HTMLDivElement>(null);
  const [glow, setGlow] = useState(false);
  useEffect(() => {
    if (!focused) return;
    const tm = setTimeout(() => {
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      setGlow(true);
      setTimeout(() => setGlow(false), 2500);
    }, 300);
    return () => clearTimeout(tm);
  }, [focused]);

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [editCommentBusy, setEditCommentBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data: reactRows }, { count: cCount }] = await Promise.all([
        supabase.from("wall_post_reactions").select("user_id").eq("post_id", post.id),
        supabase.from("wall_post_comments").select("*", { count: "exact", head: true }).eq("post_id", post.id),
      ]);
      setReactionCount(reactRows?.length ?? 0);
      setIReacted(!!user && (reactRows ?? []).some((r) => r.user_id === user.id));
      setCommentCount(cCount ?? 0);
    })();
  }, [post.id, user?.id]);

  const toggleReaction = async () => {
    if (!user || reactBusy) return;
    setReactBusy(true);
    if (iReacted) {
      const { error } = await supabase
        .from("wall_post_reactions")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", user.id);
      if (!error) {
        setIReacted(false);
        setReactionCount((c) => Math.max(0, c - 1));
      }
    } else {
      const { error } = await supabase.from("wall_post_reactions").insert({ post_id: post.id, user_id: user.id });
      if (!error) {
        setIReacted(true);
        setReactionCount((c) => c + 1);
      }
    }
    setReactBusy(false);
  };

  const loadComments = async () => {
    setCommentsLoading(true);
    const { data } = await supabase
      .from("wall_post_comments")
      .select("id, content, created_at, user_id, profiles(full_name, avatar_url)")
      .eq("post_id", post.id)
      .order("created_at", { ascending: true })
      .limit(50);
    setComments((data ?? []) as unknown as WallCommentRow[]);
    setCommentsLoading(false);
  };

  const toggleComments = () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && comments.length === 0) void loadComments();
  };

  const sendComment = async () => {
    if (!user || !newComment.trim() || sending) return;
    setSending(true);
    const content = newComment.trim().slice(0, 500);
    const { data, error } = await supabase
      .from("wall_post_comments")
      .insert({ post_id: post.id, user_id: user.id, content })
      .select("id, content, created_at, user_id, profiles(full_name, avatar_url)")
      .single();
    if (error) {
      toast.error(error.message);
    } else if (data) {
      setComments((c) => [...c, data as unknown as WallCommentRow]);
      setCommentCount((c) => c + 1);
      setNewComment("");
    }
    setSending(false);
  };

  const openEditPost = () => {
    setEditPostText(postContent ?? "");
    setEditImgs(images.map((path) => ({ path })));
    setEditPostOpen((o) => !o);
  };

  // 05/12: sửa bài = sửa chữ + bỏ ảnh / đổi thứ tự ảnh / thêm ảnh (bài phải còn chữ hoặc ít nhất một ảnh)
  const moveImg = (i: number, d: -1 | 1) =>
    setEditImgs((prev) => {
      const j = i + d;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const removeImg = (i: number) => setEditImgs((prev) => prev.filter((_, j) => j !== i));
  const addImgs = (list: FileList) => {
    const room = WALL_MAX_IMAGES - editImgs.length;
    if (list.length > room) toast.message(t("wall.maxImages", { n: WALL_MAX_IMAGES }));
    const add = Array.from(list).slice(0, Math.max(0, room)).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setEditImgs((prev) => [...prev, ...add]);
  };

  const saveEditPost = async () => {
    const trimmed = editPostText.trim();
    if (!trimmed && !editImgs.length) return;
    if (!user) return;
    setEditPostBusy(true);
    try {
      const paths: string[] = [];
      for (const im of editImgs) paths.push(im.path ?? (await uploadImage(im.file!, "wall", user.id)));
      const { error } = await supabase
        .from("wall_posts")
        .update({
          content: trimmed || null,
          image_urls: paths.length ? paths : null,
          image_url: paths[0] ?? null,
          type: paths.length ? "image" : "text",
        })
        .eq("id", post.id);
      if (error) throw error;
      editImgs.forEach((im) => im.preview && URL.revokeObjectURL(im.preview));
      setPostContent(trimmed || null);
      setImages(paths);
      setEditPostOpen(false);
      toast.success(t("common.saved"));
    } catch (e: any) {
      toast.error(e.message || t("common.error"));
    } finally {
      setEditPostBusy(false);
    }
  };

  const deletePost = async () => {
    if (!confirm(t("wall.confirmDeletePost"))) return;
    setDeletingPost(true);
    const { error } = await supabase.from("wall_posts").delete().eq("id", post.id);
    setDeletingPost(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("common.deleted"));
    onDeleted?.(post.id);
  };

  const startEditComment = (c: WallCommentRow) => {
    setEditingCommentId(c.id);
    setEditCommentText(c.content);
  };

  const saveEditComment = async (cId: string) => {
    const trimmed = editCommentText.trim();
    if (!trimmed) return;
    setEditCommentBusy(true);
    const { error } = await supabase.from("wall_post_comments").update({ content: trimmed }).eq("id", cId);
    setEditCommentBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setComments((prev) => prev.map((c) => (c.id === cId ? { ...c, content: trimmed } : c)));
    setEditingCommentId(null);
    toast.success(t("common.saved"));
  };

  const deleteComment = async (cId: string) => {
    if (!confirm(t("wall.confirmDeleteComment"))) return;
    const { error } = await supabase.from("wall_post_comments").delete().eq("id", cId);
    if (error) {
      toast.error(error.message);
      return;
    }
    setComments((prev) => prev.filter((c) => c.id !== cId));
    setCommentCount((c) => Math.max(0, c - 1));
    toast.success(t("common.deleted"));
  };

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !user || user.id === post.user_id || viewedRef.current || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.5) {
          timer ??= setTimeout(() => {
            if (viewedRef.current) return;
            viewedRef.current = true;
            io.disconnect();
            // (không tự cộng con số tại chỗ: xem lại lần 2 không được tính — con số mới hiện ở lần tải sau)
            void supabase.rpc("record_post_view", { _post: post.id });
          }, 1000);
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: [0, 0.5, 1] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [post.id, post.user_id, user?.id]);

  return (
    <div
      ref={cardRef}
      className={`bg-card rounded-2xl p-3 shadow-sm space-y-1.5 transition-shadow duration-500 ${glow ? "ring-2 ring-primary" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] text-muted-foreground">{timeAgo(post.created_at, lang)}</div>
        {(isMinePost || isAdmin) && (
          <div className="flex items-center gap-0.5 shrink-0">
            {isMinePost && (post.type === "text" || post.type === "image") && (
              <button
                onClick={openEditPost}
                aria-label={t("wall.editPost")}
                className="text-muted-foreground p-1 rounded hover:bg-accent"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={deletePost}
              disabled={deletingPost}
              aria-label={t("wall.deletePost")}
              className="text-destructive p-1 rounded hover:bg-destructive/10 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
      {post.type === "gif" ? (
        <img src={postContent ?? ""} alt="GIF" className="max-w-[180px] rounded-xl" loading="lazy" />
      ) : (
        <>
          {/* Chữ của bài viết — hiện cho CẢ bài có ảnh (trước đây bài có ảnh chỉ hiện ảnh, mất chữ) */}
          {editPostOpen ? (
            <div className="space-y-1.5">
              <textarea
                value={editPostText}
                onChange={(e) => setEditPostText(e.target.value)}
                rows={3}
                className="w-full px-2 py-1.5 rounded-lg border bg-background text-sm"
              />
              {(editImgs.length > 0 || post.type === "image" || post.type === "text") && (
                <div className="flex flex-wrap gap-2">
                  {editImgs.map((im, i) => (
                    <div key={im.path ?? im.preview} className="relative">
                      {im.path ? (
                        <StoredImage path={im.path} alt="" className="h-20 w-20 object-cover rounded-xl" />
                      ) : (
                        <img src={im.preview} alt="" className="h-20 w-20 object-cover rounded-xl" />
                      )}
                      <button
                        type="button"
                        onClick={() => removeImg(i)}
                        aria-label={t("common.delete")}
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-black/60 text-white grid place-items-center"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      {editImgs.length > 1 && (
                        <div className="absolute bottom-1 inset-x-1 flex justify-between">
                          <button type="button" onClick={() => moveImg(i, -1)} disabled={i === 0} aria-label={t("wall.moveLeft")} className="w-6 h-6 rounded-full bg-black/60 text-white grid place-items-center disabled:opacity-30">
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => moveImg(i, 1)} disabled={i === editImgs.length - 1} aria-label={t("wall.moveRight")} className="w-6 h-6 rounded-full bg-black/60 text-white grid place-items-center disabled:opacity-30">
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {editImgs.length < WALL_MAX_IMAGES && (
                    <button
                      type="button"
                      onClick={() => editFileInput.current?.click()}
                      aria-label={t("wall.addMoreImages")}
                      className="h-20 w-20 rounded-xl border border-dashed grid place-items-center text-muted-foreground hover:bg-accent"
                    >
                      <ImagePlus className="w-5 h-5" />
                    </button>
                  )}
                  <input
                    ref={editFileInput}
                    type="file"
                    accept={ACCEPT}
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) addImgs(e.target.files);
                      e.currentTarget.value = "";
                    }}
                  />
                </div>
              )}
              <div className="flex gap-2">
                <button
                  onClick={saveEditPost}
                  disabled={editPostBusy || (!editPostText.trim() && !editImgs.length)}
                  className="flex-1 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                >
                  {editPostBusy ? t("common.saving") : t("common.save")}
                </button>
                <button onClick={() => setEditPostOpen(false)} className="flex-1 py-1.5 rounded border text-xs">
                  {t("common.cancel")}
                </button>
              </div>
            </div>
          ) : (
            postContent && <p className="text-sm whitespace-pre-wrap">{postContent}</p>
          )}
          {!editPostOpen && images.length === 1 && (
            <LightboxImage
              path={images[0]}
              alt={t("chat.imageAlt")}
              className="w-full max-h-[420px] object-cover rounded-xl"
              buttonClassName="block w-full cursor-zoom-in"
            />
          )}
          {!editPostOpen && images.length > 1 && (
            <div className="grid grid-cols-2 gap-1">
              {images.map((path) => (
                <LightboxImage
                  key={path}
                  path={path}
                  alt={t("chat.imageAlt")}
                  className="w-full aspect-square object-cover rounded-xl"
                  buttonClassName="block w-full cursor-zoom-in"
                />
              ))}
            </div>
          )}
        </>
      )}

      <div className="flex items-center gap-4 pt-1.5 border-t border-border/60 mt-1.5">
        <button
          onClick={toggleReaction}
          disabled={!user || reactBusy}
          className={`flex items-center gap-1.5 text-xs font-semibold disabled:opacity-50 ${iReacted ? "text-red-500" : "text-muted-foreground"}`}
        >
          <Heart className={`w-4 h-4 ${iReacted ? "fill-red-500" : ""}`} />
          {reactionCount > 0 ? reactionCount : t("wall.react")}
        </button>
        <button
          onClick={toggleComments}
          className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
        >
          <MessageCircle className="w-4 h-4" />
          {commentCount > 0 ? t("wall.commentsCount", { n: commentCount }) : t("wall.comment")}
        </button>
        {viewCount > 0 && (
          <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
            <Eye className="w-3.5 h-3.5" />
            {t("wall.views", { n: viewCount })}
          </span>
        )}
      </div>

      {commentsOpen && (
        <div className="pt-2 space-y-2 border-t border-border/60 mt-1.5">
          {commentsLoading ? (
            <p className="text-center text-[11px] text-muted-foreground py-2">{t("common.loading")}</p>
          ) : (
            comments.map((c) => {
              const isMineComment = !!user && user.id === c.user_id;
              return (
                <div key={c.id} className="flex items-start gap-2">
                  <Avatar path={c.profiles?.avatar_url ?? null} name={c.profiles?.full_name ?? "?"} size={26} />
                  <div className="flex-1 min-w-0">
                    {editingCommentId === c.id ? (
                      <div className="space-y-1">
                        <textarea
                          value={editCommentText}
                          onChange={(e) => setEditCommentText(e.target.value)}
                          rows={2}
                          className="w-full px-2 py-1 rounded-lg border bg-background text-xs"
                        />
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => saveEditComment(c.id)}
                            disabled={editCommentBusy || !editCommentText.trim()}
                            className="px-2.5 py-1 rounded bg-primary text-primary-foreground text-[11px] font-semibold disabled:opacity-50"
                          >
                            {editCommentBusy ? t("common.saving") : t("common.save")}
                          </button>
                          <button
                            onClick={() => setEditingCommentId(null)}
                            className="px-2.5 py-1 rounded border text-[11px]"
                          >
                            {t("common.cancel")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-muted rounded-2xl px-2.5 py-1.5 flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold">
                            {c.profiles?.full_name ?? t("messages.unknownUser")}
                          </div>
                          <div className="text-xs whitespace-pre-wrap">{c.content}</div>
                        </div>
                        {(isMineComment || isAdmin) && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            {isMineComment && (
                              <button
                                onClick={() => startEditComment(c)}
                                aria-label={t("wall.editComment")}
                                className="text-muted-foreground p-0.5 rounded hover:bg-accent/60"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              onClick={() => deleteComment(c.id)}
                              aria-label={t("wall.deleteComment")}
                              className="text-destructive p-0.5 rounded hover:bg-destructive/10"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          {user && (
            <div className="flex items-center gap-2">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value.slice(0, 500))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void sendComment();
                  }
                }}
                placeholder={t("wall.commentPlaceholder")}
                className="flex-1 h-8 px-3 rounded-full bg-muted text-xs outline-none"
              />
              <button
                onClick={sendComment}
                disabled={!newComment.trim() || sending}
                className="w-8 h-8 rounded-full bg-primary text-primary-foreground grid place-items-center disabled:opacity-50 shrink-0"
                aria-label={t("common.send")}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

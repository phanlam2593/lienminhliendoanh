import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Search, UserCheck, UserPlus, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar } from "@/components/Avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { toast } from "sonner";
import { LoadingState } from "@/components/LoadingState";

type Mode = "followers" | "following";
type Target = { kind: "user"; id: string } | { kind: "business"; id: string };

interface Row {
  id: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  isBusiness?: boolean;
  ownerId?: string | null;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  target: Target;
  mode: Mode;
  title?: string;
  // Chỉ dùng với mode "following" — lọc chỉ hiện doanh nghiệp (quán quen), ẩn thành viên.
  onlyBusiness?: boolean;
  // Gọi mỗi khi follow/unfollow thành công — để trang CHA (nơi hiện số đếm ngoài dialog
  // này) tự cập nhật lại, tránh hiện số cũ cho tới khi rời trang quay lại.
  onFollowChange?: () => void;
}

const PAGE_SIZE = 30;

// Dùng follows_view (đã gộp sẵn tên follower/followee, cả người lẫn DN) để tìm kiếm
// hỏi thẳng DB kết hợp phân trang — không cần tự tra tên riêng nữa.
export function FollowListDialog({ open, onOpenChange, target, mode, title, onlyBusiness, onFollowChange }: Props) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [myFollowing, setMyFollowing] = useState<Set<string>>(new Set());
  const [myFollowingBiz, setMyFollowingBiz] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    setQ("");
    setDebouncedQ("");
    setPage(0);
    void load(0, false, "");
    void loadMine();
  }, [open, target.kind, target.id, mode, onlyBusiness]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      setDebouncedQ(q.trim());
      setPage(0);
      void load(0, false, q.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  const load = async (pageNum: number, append: boolean, searchTerm: string) => {
    setLoadingMore(true);
    if (!append) setLoading(true);
    try {
      const from = pageNum * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let query = supabase
        .from("follows_view")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false });
      if (mode === "followers") {
        if (target.kind === "user") query = query.eq("followee_user_id", target.id);
        else query = query.eq("followee_business_id", target.id);
        // (05/12: bỏ ký tự đặc biệt của bộ lọc PostgREST — chữ gõ tìm không được chen thêm điều kiện lọc)
        const st = searchTerm.replace(/[%,()*\\:.]/g, " ").trim();
        if (st) query = query.or(`follower_name.ilike.%${st}%,follower_username.ilike.%${st}%`);
      } else {
        query = query.eq("follower_id", target.id);
        // "Đang theo dõi" giờ CHỈ hiện thành viên; doanh nghiệp tách hẳn qua "Quán quen"
        // (onlyBusiness) để 2 danh sách không còn trùng nhau.
        if (onlyBusiness) query = query.not("followee_business_id", "is", null);
        else query = query.not("followee_user_id", "is", null);
        if (searchTerm) query = query.ilike("followee_name", `%${searchTerm}%`);
      }
      const { data, count, error } = await query.range(from, to);
      if (error) throw error;
      setTotal(count ?? 0);

      const newRows: Row[] = (data ?? []).map((f: any) =>
        mode === "followers"
          ? {
              id: f.follower_id,
              full_name: f.follower_name,
              username: f.follower_username,
              avatar_url: f.follower_avatar,
            }
          : {
              id: f.followee_user_id ?? f.followee_business_id,
              full_name: f.followee_name,
              username: f.followee_username,
              avatar_url: f.followee_avatar,
              isBusiness: !f.followee_user_id,
              ownerId: f.followee_business_owner_id,
            },
      );
      setRows((prev) => (append ? [...prev, ...newRows] : newRows));
      setHasMore((data ?? []).length === PAGE_SIZE);
    } catch (e: any) {
      toast.error(e.message || t("follow.loadFail"));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMine = async () => {
    if (!user) {
      setMyFollowing(new Set());
      setMyFollowingBiz(new Set());
      return;
    }
    const [{ data: mineUsers }, { data: mineBiz }] = await Promise.all([
      supabase
        .from("follows")
        .select("followee_user_id")
        .eq("follower_id", user.id)
        .not("followee_user_id", "is", null),
      supabase
        .from("follows")
        .select("followee_business_id")
        .eq("follower_id", user.id)
        .not("followee_business_id", "is", null),
    ]);
    setMyFollowing(new Set((mineUsers ?? []).map((r: any) => r.followee_user_id)));
    setMyFollowingBiz(new Set((mineBiz ?? []).map((r: any) => r.followee_business_id)));
  };

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    void load(next, true, debouncedQ);
  };

  const toggleFollow = async (row: Row) => {
    if (!user) return;
    if (row.isBusiness) {
      const wasFollowing = myFollowingBiz.has(row.id);
      // Optimistic
      setMyFollowingBiz((s) => {
        const n = new Set(s);
        if (wasFollowing) n.delete(row.id);
        else n.add(row.id);
        return n;
      });
      if (wasFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", user.id)
          .eq("followee_business_id", row.id);
        if (error) {
          setMyFollowingBiz((s) => new Set(s).add(row.id));
          return toast.error(error.message);
        }
      } else {
        const { error } = await supabase.from("follows").insert({ follower_id: user.id, followee_business_id: row.id });
        if (error) {
          setMyFollowingBiz((s) => {
            const n = new Set(s);
            n.delete(row.id);
            return n;
          });
          return toast.error(error.message);
        }
      }
      onFollowChange?.();
      return;
    }
    const wasFollowing = myFollowing.has(row.id);
    // Optimistic
    setMyFollowing((s) => {
      const n = new Set(s);
      if (wasFollowing) n.delete(row.id);
      else n.add(row.id);
      return n;
    });
    // Snapshot list nếu cần rollback khi đang ở "Đang theo dõi" của chính mình
    const isSelfFollowingList = mode === "following" && target.kind === "user" && target.id === user.id;
    let removedRow: Row | undefined;
    let removedIndex = -1;
    if (wasFollowing && isSelfFollowingList) {
      removedIndex = rows.findIndex((r) => r.id === row.id);
      removedRow = rows[removedIndex];
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      setTotal((n) => Math.max(0, n - 1));
    }
    if (wasFollowing) {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", user.id)
        .eq("followee_user_id", row.id);
      if (error) {
        setMyFollowing((s) => new Set(s).add(row.id));
        if (removedRow && removedIndex >= 0) {
          setRows((prev) => {
            const copy = [...prev];
            copy.splice(removedIndex, 0, removedRow!);
            return copy;
          });
          setTotal((n) => n + 1);
        }
        return toast.error(error.message);
      }
    } else {
      const { error } = await supabase.from("follows").insert({ follower_id: user.id, followee_user_id: row.id });
      if (error) {
        setMyFollowing((s) => {
          const n = new Set(s);
          n.delete(row.id);
          return n;
        });
        return toast.error(error.message);
      }
    }
    onFollowChange?.();
  };

  const heading = title ?? (mode === "followers" ? t("profile.followers") : t("messages.followingHeader"));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm max-h-[80vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle>
            {heading} {total > 0 ? `(${total})` : ""}
          </DialogTitle>
        </DialogHeader>
        <div className="px-4 pb-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("common.searchPlaceholder")}
              className="w-full pl-8 pr-3 py-2 rounded-lg border bg-background text-sm"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-3">
          {loading ? (
            <LoadingState />
          ) : rows.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              {debouncedQ ? t("follow.notFound") : t("follow.noOne")}
            </div>
          ) : (
            <>
              <ul className="space-y-1">
                {rows.map((r) => {
                  const isMe = !r.isBusiness && user?.id === r.id;
                  const isFollowing = r.isBusiness ? myFollowingBiz.has(r.id) : myFollowing.has(r.id);
                  return (
                    <li key={r.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent">
                      <Link
                        to={r.isBusiness ? `/dn/${r.id}` : `/ho-so/${r.id}`}
                        onClick={() => onOpenChange(false)}
                        className="flex items-center gap-2 flex-1 min-w-0"
                      >
                        <Avatar path={r.avatar_url} name={r.full_name || r.username} size={36} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {r.full_name || r.username || t("follow.anonymous")}
                          </div>
                        </div>
                      </Link>
                      {!isMe && user && (
                        <>
                          <button
                            onClick={() => toggleFollow(r)}
                            aria-label={isFollowing ? t("follow.unfollow") : t("biz.follow")}
                            className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                              isFollowing ? "bg-primary/10 text-primary" : "bg-primary text-primary-foreground"
                            }`}
                          >
                            {isFollowing ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                {mode === "following" ? t("follow.unfollow") : t("biz.following")}
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-3.5 h-3.5" />
                                {mode === "followers" ? t("follow.followBack") : t("biz.follow")}
                              </>
                            )}
                          </button>
                          {!r.isBusiness && (
                            <Link
                              to={`/tin-nhan/${r.id}`}
                              onClick={() => onOpenChange(false)}
                              aria-label={t("biz.message")}
                              className="h-8 w-8 rounded-lg border grid place-items-center"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </Link>
                          )}
                          {r.isBusiness && r.ownerId && r.ownerId !== user?.id && (
                            <Link
                              to={`/tin-nhan/${r.ownerId}`}
                              onClick={() => onOpenChange(false)}
                              aria-label={t("follow.messageBizOwner")}
                              className="h-8 w-8 rounded-lg border grid place-items-center"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </Link>
                          )}
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
              {hasMore && (
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="w-full py-2 mt-1 rounded-lg border text-sm font-semibold text-muted-foreground hover:bg-accent disabled:opacity-50"
                >
                  {loadingMore ? t("common.loading") : t("common.loadMoreRemaining", { n: total - rows.length })}
                </button>
              )}
            </>
          )}
          {!loading && !debouncedQ && user && target.kind === "user" && target.id === user.id && (
            <SuggestedFollows limit={10} className="mt-4 px-2" onFollowChange={onFollowChange} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
interface Suggestion {
  id: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  reason: "follows_you" | "mutual" | "shared_biz" | "same_area" | "same_interest" | "new";
  mutual_count: number;
}

/**
 * "Gợi ý theo dõi" kiểu Instagram/Facebook — dải thẻ cuộn ngang.
 * Thứ tự do RPC get_follow_suggestions() tính điểm ở server: đang theo dõi mình (chưa theo
 * dõi lại) > bạn chung > cùng quán/DN quen > cùng khu vực trên Quẹt > cùng loại nhu cầu Quẹt.
 * Đã theo dõi / đã chặn / chính mình bị loại sẵn.
 */
export function SuggestedFollows({
  limit = 12,
  className,
  onFollowChange,
}: {
  limit?: number;
  className?: string;
  onFollowChange?: () => void;
}) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [items, setItems] = useState<Suggestion[] | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void (supabase as any)
      .rpc("get_follow_suggestions", { _limit: limit })
      .then(({ data }: { data: Suggestion[] | null }) => {
        setItems(data ?? []);
      });
  }, [user?.id, limit]);

  if (!user || !items || items.length === 0) return null;

  const toggle = async (s: Suggestion) => {
    if (busyId) return;
    setBusyId(s.id);
    const isOn = followed.has(s.id);
    if (isOn) {
      const { error } = await supabase.from("follows").delete().eq("follower_id", user.id).eq("followee_user_id", s.id);
      if (!error) {
        setFollowed((prev) => {
          const n = new Set(prev);
          n.delete(s.id);
          return n;
        });
      }
    } else {
      const { error } = await supabase.from("follows").insert({ follower_id: user.id, followee_user_id: s.id });
      if (error) toast.error(error.message);
      else setFollowed((prev) => new Set(prev).add(s.id));
    }
    setBusyId(null);
    onFollowChange?.();
  };

  const reasonText = (s: Suggestion) =>
    s.reason === "follows_you"
      ? t("suggest.reason.followsYou")
      : s.reason === "mutual"
        ? t("suggest.reason.mutual", { n: String(s.mutual_count) })
        : t(
            `suggest.reason.${s.reason === "shared_biz" ? "sharedBiz" : s.reason === "same_area" ? "sameArea" : s.reason === "same_interest" ? "sameInterest" : "new"}`,
          );

  return (
    <section className={className}>
      <div className="text-sm font-bold px-1 mb-2">{t("suggest.title")}</div>
      <div className="flex gap-2.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((s) => {
          const isOn = followed.has(s.id);
          return (
            <div
              key={s.id}
              className="relative shrink-0 w-36 rounded-2xl border bg-card p-3 flex flex-col items-center text-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => setItems((prev) => (prev ?? []).filter((x) => x.id !== s.id))}
                aria-label={t("common.close")}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full grid place-items-center text-muted-foreground hover:bg-accent"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <Link to={`/ho-so/${s.id}`} className="flex flex-col items-center gap-1.5 min-w-0 w-full">
                <Avatar path={s.avatar_url} name={s.full_name || s.username} size={60} />
                <div className="text-sm font-semibold truncate w-full">{s.full_name || s.username}</div>
              </Link>
              <div className="text-[10px] text-muted-foreground leading-tight line-clamp-2 min-h-[2.2em]">
                {reasonText(s)}
              </div>
              <button
                type="button"
                onClick={() => void toggle(s)}
                disabled={busyId === s.id}
                className={`w-full h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50 ${
                  isOn ? "bg-muted text-foreground" : "bg-gradient-brand text-primary-foreground"
                }`}
              >
                {isOn ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                {isOn
                  ? t("common.following")
                  : s.reason === "follows_you"
                    ? t("follow.followBack")
                    : t("common.follow")}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

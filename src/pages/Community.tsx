import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Avatar } from "@/components/Avatar";
import {
  Send,
  Trash2,
  Pencil,
  Check,
  X,
  Reply as ReplyIcon,
  Pin as PinIcon,
  PinOff,
  Mic,
  Pause,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { timeAgo } from "@/lib/time";
import { uploadImage, uploadAudio, validateImage } from "@/lib/upload";
import { VoiceMessageBubble } from "@/components/VoiceMessageBubble";
import { useVoiceRecorder, formatDuration } from "@/hooks/useVoiceRecorder";
import { StoredImage } from "@/components/StoredImage";
import { linkifyContent, ChatLinkPreview } from "@/lib/linkPreview";
import {
  Image as ImageIcon,
  Camera as CameraIcon,
  Smile,
  ChevronDown,
  ChevronUp,
  Users,
  MapPin,
  Hash,
  SmilePlus,
} from "lucide-react";
import {
  Popover as ReactionPopover,
  PopoverContent as ReactionPopoverContent,
  PopoverTrigger as ReactionPopoverTrigger,
} from "@/components/ui/popover";
import { MemberLevelBadge } from "@/components/MemberLevelBadge";
import { ProfileQuickView } from "@/components/ProfileQuickView";
import { GifPicker } from "@/components/GifPicker";
import { useOnlineUsers, useSetMyChannel } from "@/lib/onlineUsers";
import { useLanguage } from "@/lib/i18n";
import { extractArea } from "@/lib/location";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LoadingState } from "@/components/LoadingState";
import { gifImgClass, gifLabel } from "@/lib/lomiStickers";

interface ProfLite {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string | null;
  status_message: string | null;
  points: number;
}

interface Msg {
  id: string;
  user_id: string;
  content: string;
  type: "text" | "image" | "gif" | "voice";
  image_url: string | null;
  created_at: string;
  edited_at: string | null;
  reply_to_id: string | null;
  is_pinned: boolean;
}

const MEMBER_PAGE_SIZE = 50;
const MSG_PAGE_SIZE = 50;
const TOPICS = ["general", "jobs", "marketplace", "housing", "game", "random", "sharing", "qna", "news"] as const;
type Topic = (typeof TOPICS)[number];
const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const CHANNEL_STORAGE_KEY = "lmld:community:channel";
const LOCATIONS_CACHE_KEY = "lmld:community:locations";
const LOCATIONS_CACHE_TTL = 5 * 60 * 1000; // 5 phút

function readSavedChannel(): { location: string | null; topic: Topic } {
  try {
    // 28/09: nhớ kênh LÂU DÀI trên máy (localStorage) — lần sau vào Cộng đồng vẫn mở đúng kênh
    // (khu vực + chủ đề) lần cuối, tới khi chuyển kênh khác. Đọc thêm sessionStorage để giữ kênh
    // của bản cũ (trước đây chỉ nhớ trong phiên).
    const raw = localStorage.getItem(CHANNEL_STORAGE_KEY) ?? sessionStorage.getItem(CHANNEL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (TOPICS.includes(parsed.topic)) return { location: parsed.location ?? null, topic: parsed.topic };
    }
  } catch {}
  return { location: null, topic: "general" };
}

export default function Community() {
  const { user, isApproved, isAdmin, loading: authLoading } = useAuth();
  const { t, lang } = useLanguage();
  const onlineUsers = useOnlineUsers();
  const setMyChannel = useSetMyChannel();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [msgsLoading, setMsgsLoading] = useState(true);
  const [msgLimit, setMsgLimit] = useState(MSG_PAGE_SIZE);
  const [msgHasMore, setMsgHasMore] = useState(true);
  const [loadingOlderMsgs, setLoadingOlderMsgs] = useState(false);
  const [profMap, setProfMap] = useState<Map<string, ProfLite>>(new Map());
  const [members, setMembers] = useState<ProfLite[]>([]);
  const [memberPage, setMemberPage] = useState(0);
  const [memberTotal, setMemberTotal] = useState(0);
  const [memberCountLoading, setMemberCountLoading] = useState(true);
  const [memberHasMore, setMemberHasMore] = useState(true);
  const [memberLoadingMore, setMemberLoadingMore] = useState(false);
  const [text, setText] = useState("");
  const [showGifs, setShowGifs] = useState(false);
  const [uploading, setUploading] = useState(false);
  const voice = useVoiceRecorder(() => toast.error(t("chat.micDenied")));
  const [pendingImage, setPendingImage] = useState<{ file: File; previewUrl: string } | null>(null);
  const [showMembers, setShowMembers] = useState(false);
  const [adminIds, setAdminIds] = useState<Set<string>>(new Set());
  const [quickViewUser, setQuickViewUser] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  // reactions[message_id][emoji] = mảng user_id đã thả
  const [reactions, setReactions] = useState<Record<string, Record<string, string[]>>>({});
  const [reactionPickerFor, setReactionPickerFor] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<Msg | null>(null);
  // mentionQuery !== null nghĩa là đang gõ dở "@..." — hiện gợi ý bên dưới ô nhập.
  // mentionStart = vị trí ký tự "@" trong chuỗi text, dùng để thay thế đúng đoạn khi chọn.
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStart, setMentionStart] = useState(-1);
  const [mentionResults, setMentionResults] = useState<ProfLite[]>([]);
  const textInputRef = useRef<HTMLInputElement>(null);
  const [pinnedMsgs, setPinnedMsgs] = useState<Msg[]>([]);
  // typingUsers[user_id] = {name, ts} — ts dùng để tự dọn sau vài giây không có tin mới
  const [typingUsers, setTypingUsers] = useState<Record<string, { name: string; ts: number }>>({});
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const lastTypingBroadcastRef = useRef(0);
  const [locations, setLocations] = useState<string[]>([]);
  const [channelLocation, setChannelLocation] = useState<string | null>(() => readSavedChannel().location);
  const [channelTopic, setChannelTopic] = useState<Topic>(() => readSavedChannel().topic);
  const [locOpen, setLocOpen] = useState(false);
  const [topicOpen, setTopicOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  // QUAN TRỌNG: khung cuộn ngoài có chiều cao CỐ ĐỊNH, kích thước bản thân nó không đổi
  // khi nội dung bên trong dài ra do ảnh/GIF tải xong — phải theo dõi đúng lớp bọc nội
  // dung (co giãn tự nhiên) thay vì khung cuộn.
  const pinnedToBottomRef = useRef(true);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  // QUAN TRỌNG: dùng "callback ref" thay vì useRef+useEffect([]) — lý do y hệt bên Tin
  // nhắn: contentRef có thể chưa tồn tại lúc effect [] chạy lần đầu, và không bao giờ thử
  // lại. Callback ref tự động được gọi đúng lúc phần tử thật sự gắn vào DOM.
  // QUAN TRONG: boc useCallback([]) de giu NGUYEN danh tinh ham qua moi lan render --
  // neu khong, moi lan component re-render (don dap luc moi mo trang do nhieu call bat
  // dong bo khac nhau resolve rieng le) React coi day la "ref khac" nen thao roi gan lai
  // ResizeObserver lien tuc, co the huy mat lan thong bao kich thuoc DAU TIEN truoc khi no
  // kip ban ra -- day chinh la ly do tu cuon xuong day doi khi khong an o lan vao trang dau
  // tien (nhung lan sau cac loi goi API da nhanh/co san nen don lai thanh 1 lan render,
  // tinh co khong gap loi).
  const contentRef = useCallback((node: HTMLDivElement | null) => {
    resizeObserverRef.current?.disconnect();
    resizeObserverRef.current = null;
    if (node) {
      const ro = new ResizeObserver(() => {
        if (pinnedToBottomRef.current) scrollToBottom(false);
      });
      ro.observe(node);
      resizeObserverRef.current = ro;
    }
  }, []);

  // Vi tri scrollTop cua lan xu ly scroll truoc — dung de biet nguoi dung cuon LEN hay
  // noi dung dai ra ben duoi.
  const lastScrollTopRef = useRef(0);
  // Moc thoi gian bo qua su kien scroll do CHINH APP tao ra (scrollTo cua scrollToBottom).
  const ignoreScrollUntilRef = useRef(0);

  // QUAN TRONG (nguyen nhan goc cua bug "khong tu cuon xuong cuoi"): su kien scroll KHONG
  // duoc phat dong bo. Khi app goi scrollTo(scrollHeight), trinh duyet phat su kien scroll o
  // frame sau; neu trong khoang do noi dung dai them (anh/GIF/link preview/avatar tai xong),
  // thi luc handleScroll chay khoang cach tới day da thanh vai tram px → cong thuc cu ket
  // luan "nguoi dung da cuon len" va tat ghim vinh vien, khien moi lan tu cuon sau do bi bo
  // qua. Vi vay: (1) bo qua su kien scroll do chinh app tao ra, (2) chi bo ghim khi scrollTop
  // THUC SU giam (nguoi dung cuon len), (3) ghim lai khi da o gan day.
  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const top = el.scrollTop;
    const prev = lastScrollTopRef.current;
    lastScrollTopRef.current = top;
    if (performance.now() < ignoreScrollUntilRef.current) {
      pinnedToBottomRef.current = true;
      return;
    }
    const distance = el.scrollHeight - top - el.clientHeight;
    if (distance < 80) {
      pinnedToBottomRef.current = true;
    } else if (top < prev - 4) {
      pinnedToBottomRef.current = false;
    }
  };

  // QUAN TRỌNG: dùng scrollTo() trực tiếp trên ĐÚNG khung cuộn tin nhắn, KHÔNG dùng
  // endRef.scrollIntoView() nữa — scrollIntoView() trên Safari/iOS có lỗi nổi tiếng là đôi
  // khi kéo lệch cả TRANG (che luôn phần địa điểm/kênh ở trên) thay vì chỉ cuộn đúng khung
  // tin nhắn bên trong. scrollTo() trên chính khung đó thì không bao giờ ảnh hưởng ra ngoài.
  const scrollToBottom = (smooth = false) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    ignoreScrollUntilRef.current = performance.now() + (smooth ? 800 : 350);
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    lastScrollTopRef.current = el.scrollTop;
  };

  // Dam bao cuon xuong cuoi ngay khi khung tin nhan THUC SU duoc gan vao DOM (vi du sau
  // khi man hinh "dang xac thuc" bien mat) -- rAF/setTimeout ben duoi co the chay truoc
  // luc do, khi scrollContainerRef con la null, nen can them 1 lop bao hiem nay.
  useEffect(() => {
    if (!authLoading && user && pinnedToBottomRef.current) scrollToBottom(false);
  }, [authLoading, user?.id]);

  // Cuon xuong cuoi NGAY SAU KHI React cap nhat xong DOM (truoc khi trinh duyet ve khung
  // hinh tiep theo) ngay luc tin nhan vua hien ra -- dung so lieu layout THUC TE tai thoi
  // diem do thay vi doan bang rAF/setTimeout nhu ben duoi.
  useLayoutEffect(() => {
    if (!msgsLoading && pinnedToBottomRef.current) scrollToBottom(false);
  }, [msgsLoading]);

  const channelRef = useRef<{ location: string | null; topic: Topic }>({
    location: channelLocation,
    topic: channelTopic,
  });
  const msgLimitRef = useRef(msgLimit);

  useEffect(() => {
    channelRef.current = { location: channelLocation, topic: channelTopic };
  }, [channelLocation, channelTopic]);

  useEffect(() => {
    msgLimitRef.current = msgLimit;
  }, [msgLimit]);

  // QUAN TRỌNG (đúng ở quy mô lớn): tìm gợi ý @tag bằng query DB trực tiếp theo từ khoá,
  // KHÔNG lọc trên mảng members đã tải (chỉ 50 người mới nhất) — nếu không, tag đúng 1
  // thành viên "cũ" sẽ không ra gợi ý khi cộng đồng có hơn 50 người.
  useEffect(() => {
    if (mentionQuery === null) {
      setMentionResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const safe = mentionQuery.replace(/[%,]/g, "");
      const { data } = await supabase
        .from("profiles_public")
        .select("id, full_name, username, avatar_url, status_message, points")
        .eq("status", "approved")
        .or(`username.ilike.${safe}%,full_name.ilike.%${safe}%`)
        .neq("id", user?.id ?? "")
        .limit(6);
      if (!cancelled) setMentionResults((data as ProfLite[]) ?? []);
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mentionQuery, user?.id]);

  const enrichProfiles = async (ids: string[]) => {
    const missing = ids.filter((id) => !profMap.has(id));
    if (!missing.length) return;
    const { data } = await supabase
      .from("profiles_public")
      .select("id, full_name, username, avatar_url, points")
      .in("id", missing);
    setProfMap((prev) => {
      const n = new Map(prev);
      (data ?? []).forEach((p: any) => n.set(p.id, p));
      return n;
    });
  };

  const loadReactions = async (messageIds: string[]) => {
    if (!messageIds.length) {
      setReactions({});
      return;
    }
    const { data } = await supabase
      .from("community_message_reactions")
      .select("message_id, user_id, emoji")
      .in("message_id", messageIds)
      .range(0, 4999);
    const grouped: Record<string, Record<string, string[]>> = {};
    (data ?? []).forEach((r: any) => {
      grouped[r.message_id] ??= {};
      grouped[r.message_id][r.emoji] ??= [];
      grouped[r.message_id][r.emoji].push(r.user_id);
    });
    setReactions(grouped);
  };

  const loadPinnedMsgs = async (loc = channelLocation, topic = channelTopic) => {
    let q = supabase
      .from("community_messages")
      .select("*")
      .eq("topic", topic)
      .eq("is_pinned", true)
      .order("created_at", { ascending: false })
      .limit(5);
    q = loc === null ? q.is("location", null) : q.eq("location", loc);
    const { data } = await q;
    const list = (data ?? []) as Msg[];
    setPinnedMsgs(list);
    void enrichProfiles(list.map((m) => m.user_id));
  };

  // QUAN TRỌNG (hiệu năng ở quy mô lớn): trước đây quét lại TOÀN BỘ doanh nghiệp mỗi lần
  // vào trang Cộng đồng để tính danh sách vị trí — lãng phí nếu vào ra liên tục trong
  // cùng 1 phiên. Cache 5 phút trong sessionStorage, chỉ tính lại khi hết hạn.
  const loadLocations = async () => {
    try {
      const cached = sessionStorage.getItem(LOCATIONS_CACHE_KEY);
      if (cached) {
        const { locations: cachedLocs, ts } = JSON.parse(cached);
        if (Date.now() - ts < LOCATIONS_CACHE_TTL) {
          setLocations(cachedLocs);
          return;
        }
      }
    } catch {}
    // Tải theo từng đợt 1000 thay vì tin vào .range(0,9999) — nếu Supabase áp giới hạn
    // mặc định thấp hơn, cách cũ sẽ âm thầm chỉ lấy được 1000 dòng đầu, làm danh sách khu
    // vực bị thiếu mà không ai biết.
    let addrRows: any[] = [];
    {
      let from = 0;
      const CHUNK = 1000;
      while (true) {
        const { data: chunkData } = await supabase
          .from("businesses")
          .select("address")
          .eq("status", "approved")
          .range(from, from + CHUNK - 1);
        const chunk = chunkData ?? [];
        addrRows = addrRows.concat(chunk);
        if (chunk.length < CHUNK) break;
        from += CHUNK;
      }
    }
    const set = new Set<string>();
    addrRows.forEach((b: any) => set.add(extractArea(b.address)));
    const result = Array.from(set).sort();
    setLocations(result);
    try {
      sessionStorage.setItem(LOCATIONS_CACHE_KEY, JSON.stringify({ locations: result, ts: Date.now() }));
    } catch {}
  };

  const loadMsgs = async (
    limit = msgLimit,
    shouldScrollToBottom = true,
    loc = channelLocation,
    topic = channelTopic,
  ) => {
    let q = supabase
      .from("community_messages")
      .select("*")
      .eq("topic", topic)
      .order("created_at", { ascending: false })
      .limit(limit);
    q = loc === null ? q.is("location", null) : q.eq("location", loc);
    const { data } = await q;
    const list = ((data ?? []) as Msg[]).reverse();
    setMsgs(list);
    setMsgsLoading(false);
    setMsgHasMore(list.length === limit);
    void enrichProfiles([...new Set(list.map((m) => m.user_id))]);
    void loadReactions(list.map((m) => m.id));
    if (shouldScrollToBottom) {
      pinnedToBottomRef.current = true;
      requestAnimationFrame(() => scrollToBottom(false));
      // ResizeObserver phia tren se tu cuon lai dung luc anh/GIF thuc su tai xong. Nhung
      // phong them truong hop rAF o tren chay dung luc scrollContainerRef CHUA gan vao DOM
      // (vi du dang o man hinh "dang tai/kiem tra dang nhap" luc vao trang lan dau) -- thu
      // lai vai lan bang setTimeout, vo hai neu da dung vi tri roi vi dich luon la day khung,
      // va tu huy neu nguoi dung da cuon len (pinnedToBottomRef thanh false).
      setTimeout(() => {
        if (pinnedToBottomRef.current) scrollToBottom(false);
      }, 150);
      setTimeout(() => {
        if (pinnedToBottomRef.current) scrollToBottom(false);
      }, 500);
      setTimeout(() => {
        if (pinnedToBottomRef.current) scrollToBottom(false);
      }, 1200);
    }
  };

  const switchChannel = (loc: string | null, topic: Topic) => {
    setChannelLocation(loc);
    setChannelTopic(topic);
    setMsgLimit(MSG_PAGE_SIZE);
    void loadMsgs(MSG_PAGE_SIZE, true, loc, topic);
    void loadPinnedMsgs(loc, topic);
    setMyChannel(loc, topic);
    try {
      localStorage.setItem(CHANNEL_STORAGE_KEY, JSON.stringify({ location: loc, topic }));
    } catch {}
  };

  const loadOlderMsgs = async () => {
    setLoadingOlderMsgs(true);
    const next = msgLimit + MSG_PAGE_SIZE;
    setMsgLimit(next);
    await loadMsgs(next, false);
    setLoadingOlderMsgs(false);
  };

  const loadMembers = async (pageNum = 0, append = false) => {
    setMemberLoadingMore(true);
    const from = pageNum * MEMBER_PAGE_SIZE;
    const to = from + MEMBER_PAGE_SIZE - 1;
    const { data, count } = await supabase
      .from("profiles_public")
      .select("id, full_name, username, avatar_url, status_message, points", { count: "exact" })
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .range(from, to);
    const list = (data ?? []) as ProfLite[];
    setMemberTotal(count ?? 0);
    setMemberCountLoading(false);
    setMembers((prev) => {
      const merged = append ? [...prev, ...list] : list;
      merged.sort((a, b) => (a.id === user?.id ? -1 : b.id === user?.id ? 1 : 0));
      return merged;
    });
    setMemberHasMore(list.length === MEMBER_PAGE_SIZE);
    setMemberLoadingMore(false);
  };

  const loadMoreMembers = () => {
    const next = memberPage + 1;
    setMemberPage(next);
    void loadMembers(next, true);
  };

  useEffect(() => {
    if (!user) return;
    void loadMsgs(MSG_PAGE_SIZE, true, channelLocation, channelTopic);
    void loadMembers(0, false);
    void loadLocations();
    void loadPinnedMsgs(channelLocation, channelTopic);
    setMyChannel(channelLocation, channelTopic);
    supabase.rpc("get_admin_user_ids").then(({ data }) => {
      setAdminIds(new Set((data ?? []).map((r: any) => r.user_id)));
    });

    // Kênh "đang nhập" — dùng tên CHUNG cố định (không theo user.id như kênh tin nhắn),
    // vì broadcast chỉ tới được người khác nếu cùng tên kênh. Lọc đúng vị trí/chủ đề ở
    // client bằng channelRef.current, giống hệt cách lọc tin nhắn realtime đã làm.
    const typingCh = supabase
      .channel("community-typing")
      .on("broadcast", { event: "typing" }, (payload) => {
        const p = payload.payload as { userId: string; name: string; location: string | null; topic: Topic };
        if (p.userId === user.id) return;
        const { location, topic } = channelRef.current;
        if (p.topic !== topic) return;
        if (location === null ? p.location !== null : p.location !== location) return;
        setTypingUsers((prev) => ({ ...prev, [p.userId]: { name: p.name, ts: Date.now() } }));
      })
      .subscribe();
    typingChannelRef.current = typingCh;
    const cleanupInterval = setInterval(() => {
      setTypingUsers((prev) => {
        const now = Date.now();
        const next: typeof prev = {};
        for (const [k, v] of Object.entries(prev)) if (now - v.ts < 4000) next[k] = v;
        return next;
      });
    }, 1000);

    return () => {
      supabase.removeChannel(typingCh);
      clearInterval(cleanupInterval);
    };
  }, [user?.id]);

  // QUAN TRỌNG (hiệu năng ở quy mô lớn): kênh tin nhắn/reaction tách riêng, subscribe lại
  // mỗi khi đổi TOPIC và lọc theo topic ngay ở phía Postgres (filter) — thay vì trước đây
  // nghe HẾT toàn bộ bảng community_messages rồi mới lọc ở client, khiến mọi tin nhắn ở
  // mọi kênh đều bị đẩy tới mọi người dùng đang mở app. Vị trí vẫn lọc ở client vì Supabase
  // Realtime chỉ hỗ trợ lọc 1 cột trong filter.
  useEffect(() => {
    if (!user) return;
    const matchesCurrentChannel = (row: any) => {
      const { location } = channelRef.current;
      return location === null ? row.location === null : row.location === location;
    };
    const ch = supabase
      .channel(`community:${user.id}:${channelTopic}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "community_messages", filter: `topic=eq.${channelTopic}` },
        (payload) => {
          const row = payload.new as Msg & { location: string | null; topic: Topic };
          if (!matchesCurrentChannel(row)) return;
          setMsgs((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
          void enrichProfiles([row.user_id]);
          setTimeout(() => scrollToBottom(true), 50);
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "community_messages", filter: `topic=eq.${channelTopic}` },
        (payload) => {
          const oldRow = payload.old as { id: string };
          setMsgs((prev) => prev.filter((m) => m.id !== oldRow.id));
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "community_messages", filter: `topic=eq.${channelTopic}` },
        (payload) => {
          const row = payload.new as Msg;
          setMsgs((prev) => prev.map((m) => (m.id === row.id ? row : m)));
          setPinnedMsgs((prev) => {
            if (row.is_pinned) {
              if (prev.some((m) => m.id === row.id)) return prev.map((m) => (m.id === row.id ? row : m));
              return [row, ...prev].slice(0, 5);
            }
            return prev.filter((m) => m.id !== row.id);
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "community_message_reactions" },
        (payload) => {
          const r = payload.new as { message_id: string; user_id: string; emoji: string };
          setReactions((prev) => {
            const next = { ...prev };
            next[r.message_id] = { ...next[r.message_id] };
            const arr = next[r.message_id][r.emoji] ?? [];
            if (!arr.includes(r.user_id)) next[r.message_id][r.emoji] = [...arr, r.user_id];
            return next;
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "community_message_reactions" },
        (payload) => {
          const r = payload.old as { message_id: string; user_id: string; emoji: string };
          setReactions((prev) => {
            if (!prev[r.message_id]?.[r.emoji]) return prev;
            const next = { ...prev };
            next[r.message_id] = { ...next[r.message_id] };
            next[r.message_id][r.emoji] = next[r.message_id][r.emoji].filter((id) => id !== r.user_id);
            return next;
          });
        },
      )
      .subscribe();
    // Quay lại app sau khi để nền: realtime đã ngắt và không phát lại tin đã lỡ → nạp lại kênh.
    let lastRefresh = 0;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastRefresh < 1500) return;
      lastRefresh = now;
      void loadMsgs(msgLimitRef.current, false, channelRef.current.location, channelTopic);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(ch);
    };
  }, [user?.id, channelTopic]);

  if (authLoading) return <LoadingState full />;
  if (!user) return <div className="p-8 text-center text-sm text-muted-foreground">{t("community.needLogin")}</div>;
  if (!isApproved)
    return <div className="p-8 text-center text-sm text-muted-foreground">{t("community.needApproval")}</div>;

  const cancelPendingImage = () => {
    if (pendingImage) URL.revokeObjectURL(pendingImage.previewUrl);
    setPendingImage(null);
  };

  const pickImage = (file: File) => {
    const err = validateImage(file);
    if (err) {
      toast.error(err);
      return;
    }
    setPendingImage({ file, previewUrl: URL.createObjectURL(file) });
  };

  const sendGif = async (url: string) => {
    setShowGifs(false);
    const base = { location: channelLocation, topic: channelTopic, reply_to_id: replyingTo?.id ?? null };
    const { data, error } = await supabase
      .from("community_messages")
      .insert({ user_id: user.id, content: url, type: "gif", ...base })
      .select()
      .single();
    if (error) {
      toast.error(t("chat.sendGifFail") + ": " + error.message);
      return;
    }
    if (data) setMsgs((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data as Msg]));
    setReplyingTo(null);
    setTimeout(() => scrollToBottom(true), 50);
  };

  const startVoice = () => {
    void voice.start();
  };

  const sendVoice = async () => {
    const rec = await voice.stop();
    if (!rec) return;
    setUploading(true);
    try {
      const file = new File([rec.blob], "voice", { type: rec.blob.type });
      const path = await uploadAudio(file, "community-voice", user.id);
      const { data, error } = await supabase
        .from("community_messages")
        .insert({
          user_id: user.id,
          content: String(rec.seconds),
          type: "voice",
          image_url: path,
          location: channelLocation,
          topic: channelTopic,
          reply_to_id: replyingTo?.id ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      if (data) setMsgs((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data as Msg]));
      setReplyingTo(null);
      setTimeout(() => scrollToBottom(true), 50);
    } catch (e: any) {
      toast.error(e.message || t("chat.sendVoiceFail"));
    } finally {
      setUploading(false);
    }
  };

  const send = async () => {
    const base = { location: channelLocation, topic: channelTopic, reply_to_id: replyingTo?.id ?? null };
    if (pendingImage) {
      setUploading(true);
      try {
        const path = await uploadImage(pendingImage.file, "community", user.id);
        const { data, error } = await supabase
          .from("community_messages")
          .insert({ user_id: user.id, content: "", type: "image", image_url: path, ...base })
          .select()
          .single();
        if (error) throw error;
        if (data) setMsgs((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data as Msg]));
        setReplyingTo(null);
        setTimeout(() => scrollToBottom(true), 50);
        URL.revokeObjectURL(pendingImage.previewUrl);
        setPendingImage(null);
      } catch (e: any) {
        toast.error(e.message || t("chat.sendImageFail"));
      } finally {
        setUploading(false);
      }
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    setText("");
    const { data, error } = await supabase
      .from("community_messages")
      .insert({ user_id: user.id, content: trimmed, type: "text", ...base })
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      setText(trimmed);
      return;
    }
    if (data) setMsgs((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data as Msg]));
    setReplyingTo(null);
    void notifyMentions(trimmed);
    setTimeout(() => scrollToBottom(true), 50);
  };

  const del = async (id: string) => {
    if (!confirm(t("chat.confirmDeleteMessage"))) return;
    const { error } = await supabase.from("community_messages").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setMsgs((prev) => prev.filter((m) => m.id !== id));
    setPinnedMsgs((prev) => prev.filter((m) => m.id !== id));
  };

  // Quét nội dung tìm @username khớp với thành viên ĐANG TẢI trong danh sách, tạo thông
  // báo riêng cho từng người (category=null để không bị gộp/đè — giống broadcast_offer).
  // Không báo cho chính người gửi nếu lỡ tự tag mình.
  const notifyMentions = async (content: string) => {
    const matches = [...new Set([...content.matchAll(/@(\w+)/g)].map((m) => m[1]))];
    if (!matches.length) return;
    const myName = profMap.get(user.id)?.full_name || user.email || "";
    const { data } = await supabase.from("profiles_public").select("id, username").in("username", matches);
    const targets = ((data ?? []) as { id: string; username: string }[]).filter((p) => p.id !== user.id);
    if (!targets.length) return;
    await Promise.all(
      targets.map((tgt) =>
        supabase.rpc("notify_mention", {
          _target_user_id: tgt.id,
          _title: t("tag.notifTitle", { name: myName }),
          _body: content.slice(0, 100),
        }),
      ),
    );
  };

  const startEdit = (m: Msg) => {
    setEditingId(m.id);
    setEditText(m.content);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText("");
  };

  const saveEdit = async () => {
    const trimmed = editText.trim();
    if (!trimmed || !editingId) return;
    const { data, error } = await supabase
      .from("community_messages")
      .update({ content: trimmed, edited_at: new Date().toISOString() })
      .eq("id", editingId)
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data) setMsgs((prev) => prev.map((m) => (m.id === data.id ? (data as Msg) : m)));
    cancelEdit();
  };

  const toggleReaction = async (messageId: string, emoji: string) => {
    setReactionPickerFor(null);
    const already = reactions[messageId]?.[emoji]?.includes(user.id) ?? false;
    if (already) {
      await supabase
        .from("community_message_reactions")
        .delete()
        .eq("message_id", messageId)
        .eq("user_id", user.id)
        .eq("emoji", emoji);
      setReactions((prev) => {
        const next = { ...prev };
        next[messageId] = { ...next[messageId] };
        next[messageId][emoji] = (next[messageId][emoji] ?? []).filter((id) => id !== user.id);
        return next;
      });
    } else {
      await supabase.from("community_message_reactions").insert({ message_id: messageId, user_id: user.id, emoji });
      setReactions((prev) => {
        const next = { ...prev };
        next[messageId] = { ...next[messageId] };
        next[messageId][emoji] = [...(next[messageId][emoji] ?? []), user.id];
        return next;
      });
    }
  };

  const togglePin = async (m: Msg) => {
    const { data, error } = await supabase
      .from("community_messages")
      .update({ is_pinned: !m.is_pinned })
      .eq("id", m.id)
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data) return;
    const row = data as Msg;
    setMsgs((prev) => prev.map((mm) => (mm.id === row.id ? row : mm)));
    setPinnedMsgs((prev) => {
      if (row.is_pinned) {
        if (prev.some((mm) => mm.id === row.id)) return prev.map((mm) => (mm.id === row.id ? row : mm));
        return [row, ...prev].slice(0, 5);
      }
      return prev.filter((mm) => mm.id !== row.id);
    });
  };

  // Chỉ gửi tối đa 1 lần / 2 giây khi đang gõ liên tục — tránh spam broadcast không cần thiết
  const broadcastTyping = () => {
    const now = Date.now();
    if (now - lastTypingBroadcastRef.current < 2000) return;
    lastTypingBroadcastRef.current = now;
    const myName = profMap.get(user.id)?.full_name || user.email || "";
    typingChannelRef.current?.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: user.id, name: myName, location: channelLocation, topic: channelTopic },
    });
  };

  // Tìm "@" gần nhất TRƯỚC vị trí con trỏ (không cách bởi khoảng trắng) → biết đang gõ dở mention
  const handleTextChange = (value: string, cursorPos: number) => {
    setText(value);
    if (value.trim()) broadcastTyping();
    const uptoCursor = value.slice(0, cursorPos);
    const match = uptoCursor.match(/(?:^|\s)@(\w*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionStart(uptoCursor.length - match[1].length - 1);
    } else {
      setMentionQuery(null);
    }
  };

  const selectMention = (username: string) => {
    if (mentionStart < 0) return;
    const before = text.slice(0, mentionStart);
    const after = text.slice(mentionStart + 1 + (mentionQuery?.length ?? 0));
    const newText = `${before}@${username} ${after}`;
    setText(newText);
    setMentionQuery(null);
    setTimeout(() => {
      const pos = before.length + username.length + 2;
      textInputRef.current?.setSelectionRange(pos, pos);
      textInputRef.current?.focus();
    }, 0);
  };

  const mentionSuggestions = mentionQuery !== null ? mentionResults : [];

  const typingList = Object.values(typingUsers);

  const onlineCount = members.filter((m) => onlineUsers.has(m.id)).length;

  return (
    <div className="flex flex-col h-[calc(var(--vvh,100dvh)-var(--header-h,3.5rem)-var(--bottom-nav-h,5rem))]">
      {/* Bộ chọn kênh — 2 nút dropdown: Địa điểm + Kênh chat */}
      <div className="border-b bg-card shrink-0 px-3 py-2 flex gap-2">
        <Popover open={locOpen} onOpenChange={setLocOpen}>
          <PopoverTrigger asChild>
            <button className="flex-1 flex items-center justify-between gap-1 px-3 py-1.5 rounded-lg border bg-muted text-xs font-semibold min-w-0">
              <span className="flex items-center gap-1.5 truncate">
                <MapPin className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span className="truncate">{channelLocation ?? t("channel.nationwide")}</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-1 max-h-72 overflow-y-auto" align="start">
            <button
              onClick={() => {
                switchChannel(null, channelTopic);
                setLocOpen(false);
              }}
              className={`w-full text-left px-2.5 py-2 rounded-lg text-sm ${channelLocation === null ? "bg-accent font-semibold text-primary" : "hover:bg-accent"}`}
            >
              {t("channel.nationwide")}
            </button>
            {locations.map((loc) => (
              <button
                key={loc}
                onClick={() => {
                  switchChannel(loc, channelTopic);
                  setLocOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-sm ${channelLocation === loc ? "bg-accent font-semibold text-primary" : "hover:bg-accent"}`}
              >
                {loc}
              </button>
            ))}
          </PopoverContent>
        </Popover>
        <Popover open={topicOpen} onOpenChange={setTopicOpen}>
          <PopoverTrigger asChild>
            <button className="flex-1 flex items-center justify-between gap-1 px-3 py-1.5 rounded-lg border bg-muted text-xs font-semibold min-w-0">
              <span className="flex items-center gap-1.5 truncate">
                <Hash className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span className="truncate">{t(`channel.${channelTopic}`)}</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-52 p-1 max-h-72 overflow-y-auto" align="start">
            {TOPICS.map((tp) => (
              <button
                key={tp}
                onClick={() => {
                  switchChannel(channelLocation, tp);
                  setTopicOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-sm ${channelTopic === tp ? "bg-accent font-semibold text-primary" : "hover:bg-accent"}`}
              >
                {t(`channel.${tp}`)}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>

      {/* Danh sách thành viên — thu gọn mặc định, nằm trên khung chat */}
      <button
        onClick={() => setShowMembers((v) => !v)}
        className="flex items-center justify-between px-3 py-2 border-b bg-card shrink-0"
      >
        <span className="font-bold text-sm flex items-center gap-1.5">
          <Users className="w-4 h-4 text-primary" />{" "}
          {memberCountLoading ? (
            <span className="inline-block h-3.5 w-24 rounded bg-muted animate-pulse" />
          ) : (
            <>
              {t("community.memberCount", { n: memberTotal })}
              <span className="text-emerald-600 font-semibold">{t("community.onlineCount", { n: onlineCount })}</span>
            </>
          )}
        </span>
        {showMembers ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {showMembers && (
        <div className="max-h-[45vh] overflow-y-auto border-b bg-card shrink-0">
          {members.filter((m) => onlineUsers.has(m.id)).length === 0 && (
            <p className="text-center text-xs text-muted-foreground py-6">{t("community.noOneOnline")}</p>
          )}
          {members
            .filter((m) => onlineUsers.has(m.id))
            .map((m) => (
              <Link
                key={m.id}
                to={m.id === user.id ? "/ho-so" : `/tin-nhan/${m.id}`}
                className="flex items-center gap-2 p-2 hover:bg-accent"
              >
                <div className="relative shrink-0">
                  <Avatar path={m.avatar_url} name={m.full_name} size={36} />
                  {onlineUsers.has(m.id) && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-card" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                    <span className="truncate">{m.full_name}</span>
                    {m.id === user.id && (
                      <span className="text-[10px] text-muted-foreground">{t("community.you")}</span>
                    )}
                    <MemberLevelBadge points={m.points} isAdmin={adminIds.has(m.id)} />
                    {onlineUsers.has(m.id) && onlineUsers.get(m.id)?.topic && (
                      <span className="text-[10px] text-emerald-600 font-normal truncate">
                        · {onlineUsers.get(m.id)?.location ?? t("channel.nationwide")} ·{" "}
                        {t(`channel.${onlineUsers.get(m.id)!.topic}`)}
                      </span>
                    )}
                  </div>
                  {m.status_message && (
                    <div className="text-[11px] text-primary italic truncate font-medium">{m.status_message}</div>
                  )}
                </div>
              </Link>
            ))}
        </div>
      )}

      {/* Khung chat — chiếm phần còn lại */}
      <section className="flex flex-col flex-1 min-h-0">
        {pinnedMsgs.length > 0 && (
          <div className="border-b bg-primary/5 px-3 py-2 space-y-1 shrink-0 max-h-28 overflow-y-auto">
            {pinnedMsgs.map((pm) => (
              <div key={pm.id} className="flex items-center gap-1.5 text-xs">
                <PinIcon className="w-3 h-3 text-primary shrink-0" />
                <span className="font-semibold text-primary shrink-0">{t("pin.pinnedLabel")}:</span>
                <span className="truncate text-muted-foreground">
                  {profMap.get(pm.user_id)?.full_name || t("community.member")}:{" "}
                  {pm.type === "text"
                    ? pm.content
                    : pm.type === "gif"
                      ? gifLabel(pm.content)
                      : pm.type === "voice"
                        ? `🎤 ${t("chat.voiceMessage")}`
                        : `📷 ${t("chat.imageAlt")}`}
                </span>
              </div>
            ))}
          </div>
        )}
        <div ref={scrollContainerRef} onScroll={handleScroll} className="flex-1 overflow-y-auto p-3 space-y-2">
          {msgs.length > 0 && msgHasMore && (
            <button
              onClick={loadOlderMsgs}
              disabled={loadingOlderMsgs}
              className="w-full py-1.5 text-xs font-semibold text-muted-foreground hover:bg-accent rounded-lg disabled:opacity-50"
            >
              {loadingOlderMsgs ? t("common.loading") : t("community.loadOlder")}
            </button>
          )}
          <div ref={contentRef}>
            {msgsLoading ? (
              <LoadingState />
            ) : msgs.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground py-6">{t("community.noMessages")}</p>
            ) : (
              msgs.map((m) => {
                const msgsById = new Map(msgs.map((mm) => [mm.id, mm]));
                const repliedMsg = m.reply_to_id ? msgsById.get(m.reply_to_id) : null;
                const p = profMap.get(m.user_id);
                const mine = m.user_id === user.id;
                const canDelete = mine || isAdmin;
                return (
                  <div key={m.id} className="group flex items-start gap-2">
                    <button onClick={() => setQuickViewUser(m.user_id)} className="shrink-0">
                      <Avatar path={p?.avatar_url} name={p?.full_name} size={32} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <button
                          onClick={() => setQuickViewUser(m.user_id)}
                          className="font-semibold truncate hover:text-primary text-left"
                        >
                          {p?.full_name || t("community.member")}
                        </button>
                        {p && <MemberLevelBadge points={p.points} isAdmin={adminIds.has(m.user_id)} />}
                        <span className="text-muted-foreground">{timeAgo(m.created_at, lang)}</span>
                        {m.edited_at && <span className="text-muted-foreground italic">{t("msg.edited")}</span>}
                        {editingId !== m.id && (
                          <button
                            onClick={() => setReplyingTo(m)}
                            aria-label={t("msg.reply")}
                            className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition text-muted-foreground"
                          >
                            <ReplyIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {isAdmin && editingId !== m.id && (
                          <button
                            onClick={() => togglePin(m)}
                            aria-label={m.is_pinned ? t("pin.unpinButton") : t("pin.button")}
                            className={`opacity-0 group-hover:opacity-100 focus:opacity-100 transition ${m.is_pinned ? "text-primary opacity-100" : "text-muted-foreground"}`}
                          >
                            {m.is_pinned ? <PinOff className="w-3.5 h-3.5" /> : <PinIcon className="w-3.5 h-3.5" />}
                          </button>
                        )}
                        {mine && m.type === "text" && editingId !== m.id && (
                          <button
                            onClick={() => startEdit(m)}
                            aria-label={t("msg.edit")}
                            className="ml-auto opacity-0 group-hover:opacity-100 focus:opacity-100 transition text-muted-foreground"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => del(m.id)}
                            aria-label={t("common.delete")}
                            className={`opacity-0 group-hover:opacity-100 focus:opacity-100 transition text-destructive ${mine && m.type === "text" ? "" : "ml-auto"}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {editingId !== m.id && m.reply_to_id && (
                        <div className="mt-0.5 px-2 py-1 rounded-lg bg-muted/60 border-l-2 border-primary text-[11px] text-muted-foreground max-w-[220px] truncate">
                          {repliedMsg
                            ? `${profMap.get(repliedMsg.user_id)?.full_name || t("community.member")}: ${repliedMsg.type === "text" ? repliedMsg.content : repliedMsg.type === "gif" ? gifLabel(repliedMsg.content) : "📷 Ảnh"}`
                            : t("msg.originalDeleted")}
                        </div>
                      )}
                      {editingId === m.id ? (
                        <div className="flex items-center gap-1 mt-0.5">
                          <input
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveEdit();
                              if (e.key === "Escape") cancelEdit();
                            }}
                            autoFocus
                            className="flex-1 px-2.5 py-1 rounded-lg border bg-background text-sm"
                          />
                          <button
                            onClick={saveEdit}
                            aria-label={t("msg.editSave")}
                            className="w-6 h-6 rounded-full bg-primary text-primary-foreground grid place-items-center shrink-0"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={cancelEdit}
                            aria-label={t("msg.editCancel")}
                            className="w-6 h-6 rounded-full bg-muted grid place-items-center shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : m.type === "gif" ? (
                        <img src={m.content} alt="GIF" className={gifImgClass(m.content, "mt-0.5")} loading="lazy" />
                      ) : m.type === "voice" ? (
                        <div className="mt-0.5">
                          <VoiceMessageBubble
                            path={m.image_url}
                            seconds={Number(m.content) || 0}
                            mine={mine}
                            label={t("chat.playVoice")}
                          />
                        </div>
                      ) : m.type === "image" ? (
                        <div className="max-w-[200px] mt-0.5">
                          <StoredImage
                            path={m.image_url}
                            alt={t("chat.imageAlt")}
                            className="rounded-xl w-full object-cover"
                          />
                        </div>
                      ) : (
                        <>
                          <div
                            className={`text-sm rounded-xl px-3 py-1.5 mt-0.5 inline-block max-w-full break-words ${mine ? "bg-primary text-primary-foreground" : "bg-card border"}`}
                          >
                            {m.content.split(/(@\w+)/g).map((part, i) =>
                              part.startsWith("@") && members.some((mb) => mb.username === part.slice(1)) ? (
                                <span key={i} className={`font-bold ${mine ? "underline" : "text-primary"}`}>
                                  {part}
                                </span>
                              ) : (
                                <span key={i}>{linkifyContent(part)}</span>
                              ),
                            )}
                          </div>
                          <div className="mt-1">
                            <ChatLinkPreview text={m.content} />
                          </div>
                        </>
                      )}
                      {editingId !== m.id && (
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          {Object.entries(reactions[m.id] ?? {})
                            .filter(([, ids]) => ids.length > 0)
                            .map(([emoji, ids]) => (
                              <button
                                key={emoji}
                                onClick={() => toggleReaction(m.id, emoji)}
                                className={`text-[11px] px-1.5 py-0.5 rounded-full border flex items-center gap-1 ${ids.includes(user.id) ? "bg-primary/10 border-primary text-primary" : "bg-muted border-transparent text-muted-foreground"}`}
                              >
                                <span>{emoji}</span>
                                <span>{ids.length}</span>
                              </button>
                            ))}
                          <ReactionPopover
                            open={reactionPickerFor === m.id}
                            onOpenChange={(v) => setReactionPickerFor(v ? m.id : null)}
                          >
                            <ReactionPopoverTrigger asChild>
                              <button className="text-muted-foreground opacity-0 group-hover:opacity-100 transition p-0.5">
                                <SmilePlus className="w-3.5 h-3.5" />
                              </button>
                            </ReactionPopoverTrigger>
                            <ReactionPopoverContent className="w-auto p-1 flex gap-1" align="start">
                              {REACTION_EMOJIS.map((e) => (
                                <button
                                  key={e}
                                  onClick={() => toggleReaction(m.id, e)}
                                  className="text-lg hover:scale-125 transition p-1"
                                >
                                  {e}
                                </button>
                              ))}
                            </ReactionPopoverContent>
                          </ReactionPopover>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>
        </div>
        {typingList.length > 0 && (
          <div className="px-3 py-1 text-[11px] text-muted-foreground italic">
            {typingList.length === 1
              ? t("typing.oneIsTyping", { name: typingList[0].name })
              : t("typing.multipleAreTyping", { n: typingList.length })}
          </div>
        )}
        {replyingTo && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-t bg-muted/40">
            <div className="text-xs min-w-0">
              <span className="font-semibold text-primary">{t("msg.replyingTo")} </span>
              <span className="text-muted-foreground truncate">
                {profMap.get(replyingTo.user_id)?.full_name || t("community.member")}:{" "}
                {replyingTo.type === "text"
                  ? replyingTo.content
                  : replyingTo.type === "gif"
                    ? gifLabel(replyingTo.content)
                    : replyingTo.type === "voice"
                      ? `🎤 ${t("chat.voiceMessage")}`
                      : `📷 ${t("chat.imageAlt")}`}
              </span>
            </div>
            <button onClick={() => setReplyingTo(null)} aria-label={t("msg.editCancel")} className="shrink-0">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        )}
        {pendingImage && (
          <div className="flex items-center gap-2 px-3 py-2 border-t bg-muted/40">
            <div className="relative">
              <img
                src={pendingImage.previewUrl}
                alt={t("chat.previewAlt")}
                className="w-16 h-16 object-cover rounded-lg border"
              />
              <button
                onClick={cancelPendingImage}
                aria-label={t("common.cancel")}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-white grid place-items-center text-xs leading-none"
              >
                ×
              </button>
            </div>
            <span className="text-xs text-muted-foreground">{t("community.tapToShare")}</span>
          </div>
        )}
        {showGifs && <GifPicker onSelect={sendGif} />}
        <div className="flex flex-wrap gap-2 p-2 border-t bg-card items-center">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) pickImage(f);
              e.currentTarget.value = "";
            }}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) pickImage(f);
              e.currentTarget.value = "";
            }}
          />
          {!voice.recording && !text.trim() && (
            <div className="flex items-center gap-1 shrink-0 max-[399px]:w-full">
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                aria-label={t("chat.pickImage")}
                className="w-11 h-11 rounded-full hover:bg-accent grid place-items-center text-muted-foreground shrink-0"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
              <button
                onClick={() => cameraRef.current?.click()}
                disabled={uploading}
                aria-label={t("chat.takePhoto")}
                className="w-11 h-11 rounded-full hover:bg-accent grid place-items-center text-muted-foreground shrink-0"
              >
                <CameraIcon className="w-5 h-5" />
              </button>
              <button
                onClick={() => setShowGifs((v) => !v)}
                aria-label="GIF"
                className={`w-11 h-11 rounded-full hover:bg-accent grid place-items-center shrink-0 ${showGifs ? "bg-accent" : "text-muted-foreground"}`}
              >
                <Smile className="w-5 h-5" />
              </button>
              <button
                onClick={startVoice}
                disabled={uploading || !!pendingImage}
                aria-label={t("chat.recordVoice")}
                className="w-11 h-11 rounded-full hover:bg-accent grid place-items-center text-muted-foreground shrink-0 disabled:opacity-60"
              >
                <Mic className="w-5 h-5" />
              </button>
            </div>
          )}
          {voice.recording ? (
            <div className="flex-1 min-w-0 flex items-center gap-2 px-3 py-2 rounded-full border bg-background">
              <button
                type="button"
                onClick={() => (voice.paused ? voice.resume() : voice.pause())}
                aria-label={voice.paused ? t("chat.resumeRecording") : t("chat.pauseRecording")}
                className="w-7 h-7 rounded-full bg-muted grid place-items-center shrink-0"
              >
                {voice.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <span className={`w-2 h-2 rounded-full bg-destructive shrink-0 ${voice.paused ? "" : "animate-pulse"}`} />
              <span className="text-sm font-medium tabular-nums shrink-0">{formatDuration(voice.seconds)}</span>
              <button
                type="button"
                onClick={voice.cancel}
                aria-label={t("chat.discardRecording")}
                className="ml-auto w-7 h-7 rounded-full bg-muted grid place-items-center shrink-0 text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="relative flex-1 min-w-0">
              {mentionSuggestions.length > 0 && (
                <div className="absolute bottom-full left-0 right-0 mb-1 bg-card border rounded-xl shadow-lg overflow-hidden max-h-52 overflow-y-auto z-10">
                  {mentionSuggestions.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => selectMention(m.username)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-left"
                    >
                      <Avatar path={m.avatar_url} name={m.full_name} size={24} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{m.full_name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">@{m.username}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              <input
                aria-label={t("community.inputPlaceholder")}
                ref={textInputRef}
                value={text}
                onChange={(e) => handleTextChange(e.target.value, e.target.selectionStart ?? e.target.value.length)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !mentionSuggestions.length) send();
                  if (e.key === "Escape") setMentionQuery(null);
                }}
                disabled={!!pendingImage}
                placeholder={pendingImage ? t("community.tapSendPlaceholder") : t("community.inputPlaceholder")}
                className="w-full min-h-11 px-3 py-2 rounded-full border bg-background text-base disabled:opacity-60"
              />
            </div>
          )}
          <button
            onClick={voice.recording ? sendVoice : send}
            disabled={uploading}
            aria-label={t("common.send")}
            className="w-11 h-11 rounded-full bg-gradient-brand text-primary-foreground grid place-items-center shrink-0 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </section>
      <ProfileQuickView
        userId={quickViewUser}
        open={!!quickViewUser}
        onOpenChange={(v) => !v && setQuickViewUser(null)}
      />
    </div>
  );
}

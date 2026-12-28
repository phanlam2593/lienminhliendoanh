import { useCallback, useLayoutEffect, useRef, useState } from "react";

/** Presentation only: never change the conversation or its reasoning context. */
export function useLomiChatScroll(messages: readonly { role: string }[]) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const countRef = useRef(0);
  const followingRef = useRef(true);
  const userScrollingRef = useRef(false);
  const [showLatest, setShowLatest] = useState(false);

  const refresh = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.clientHeight - el.scrollTop <= 64;
    setShowLatest(!nearBottom);
    if (userScrollingRef.current) followingRef.current = nearBottom;
  }, []);

  const markUserScroll = useCallback(() => { userScrollingRef.current = true; }, []);
  const jumpToLatest = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    userScrollingRef.current = false;
    followingRef.current = true;
    // The explicit button is the only action that jumps to the end of a long answer.
    el.scrollTop = el.scrollHeight;
    refresh();
  }, [refresh]);

  const count = messages.length;
  const lastRole = messages[count - 1]?.role;
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const added = count > countRef.current;
    if (count === 0) {
      followingRef.current = true;
      userScrollingRef.current = false;
      el.scrollTop = 0;
    } else if (added && followingRef.current) {
      userScrollingRef.current = false;
      const latest = el.querySelector<HTMLElement>(`[data-lomi-message="${count - 1}"]`);
      if (lastRole === "assistant" && latest) {
        const top = latest.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
        el.scrollTop = Math.max(0, top - 16);
      } else {
        el.scrollTop = el.scrollHeight;
      }
    }
    countRef.current = count;
    refresh();
  }, [count, lastRole, refresh]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // Images, textarea and viewport can resize; do not move someone reading.
    const observer = new ResizeObserver(refresh);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [refresh]);

  return { scrollRef, showLatest, refresh, markUserScroll, jumpToLatest };
}
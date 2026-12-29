// Unread badge count: polls every 45s, refreshes on window focus / tab
// visible, and on INBOX_EVENT (after mark read / mark all read).
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchUnreadCount, INBOX_EVENT } from "./inboxApi";

export const POLL_MS = 45000;

export default function useUnreadCount() {
  const [count, setCount] = useState(0);
  const ctrl = useRef(null);

  const refresh = useCallback(() => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    fetchUnreadCount({ signal: c.signal }).then(setCount).catch(() => {});
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const id = setInterval(() => { if (document.visibilityState !== "hidden") refresh(); }, POLL_MS);
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    const onChanged = (e) => {
      if (typeof e.detail?.count === "number") setCount(e.detail.count);
      else refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener(INBOX_EVENT, onChanged);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      ctrl.current?.abort();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener(INBOX_EVENT, onChanged);
    };
  }, [refresh]);

  return [count, refresh];
}

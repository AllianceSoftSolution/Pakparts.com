import { useNavigate } from "react-router-dom";
import { apiGet } from "@/services/api";
import { tr } from "@/i18n/tr";
import { appToast } from "@/utils/appToast";
import { markInboxRead, markAllInboxRead, emitInboxChanged } from "./inboxApi";

const SHOP_LINK = /^\/dashboard\/shops\/([^/]+)\/([^/]+)$/;

// false only when we know the linked shop is gone (404 / not in owner's shops);
// other failures (network etc.) still navigate and let the page handle it.
const shopStillExists = async (link) => {
  const m = SHOP_LINK.exec(link || "");
  if (!m) return true;
  try {
    const data = await apiGet(`/api/admin/merchants/${m[1]}`);
    const shops = Array.isArray(data?.shops) ? data.shops : [];
    return shops.some((s) => String(s._id) === m[2]);
  } catch (err) {
    return err?.status !== 404;
  }
};

// Shared click / mark-all behaviour for the bell and the inbox page.
export default function useInboxActions({ setItems, onDone }) {
  const navigate = useNavigate();
  const open = async (item) => {
    if (!item.read) {
      setItems((list) => list.map((x) => (x.id === item.id ? { ...x, read: true } : x)));
      try { await markInboxRead(item.id); } catch { /* badge refresh below corrects it */ }
      emitInboxChanged();
    }
    if (item.link && !(await shopStillExists(item.link))) {
      appToast(tr("ui.shop_gone"), "error");
      return;
    }
    onDone?.();
    navigate(item.link || "/dashboard/inbox");
  };
  const markAll = async () => {
    setItems((list) => list.map((x) => ({ ...x, read: true })));
    try { await markAllInboxRead(); emitInboxChanged({ count: 0 }); } catch { emitInboxChanged(); }
  };
  return { open, markAll };
}

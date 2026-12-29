import { apiGet, apiPatch } from "@/services/api";

export const INBOX_EVENT = "admin-inbox-changed";
export const emitInboxChanged = (detail) => window.dispatchEvent(new CustomEvent(INBOX_EVENT, { detail }));

export const fetchInbox = ({ page = 1, limit = 20, unread = false, signal } = {}) =>
  apiGet(`/api/admin/inbox?page=${page}&limit=${limit}${unread ? "&unread=true" : ""}`, { signal }).then((r) => r?.data || r);

export const fetchUnreadCount = ({ signal } = {}) =>
  apiGet("/api/admin/inbox/unread-count", { signal }).then((r) => Number((r?.data || r)?.count) || 0);

export const markInboxRead = (id) => apiPatch(`/api/admin/inbox/${id}/read`, {});
export const markAllInboxRead = () => apiPatch("/api/admin/inbox/read-all", {});

import Notification from "../notifications/notification.model.js";
import mongoose from "mongoose";
import User from "../users/user.model.js";
import NotificationUserState from "./notificationUserState.model.js";
import { buildListSort } from "../../utils/listSort.js";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

const isExpoPushToken = (token = "") => /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(token);

const chunk = (arr, size = 100) => {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
};

const sendExpoPushNotifications = async ({ title, body, audience, notificationId }) => {
  let roles = [];
  if (audience === 'users') roles = ['user'];
  if (audience === 'merchants') roles = ['merchant'];
  if (audience === 'all') roles = ['user', 'merchant', 'sub-admin', 'admin'];

  const filter = {
    expoPushToken: { $exists: true, $ne: null },
  };
  if (roles.length > 0) {
    filter.role = { $in: roles };
  }

  const recipients = await User.find(filter).select('_id expoPushToken notificationBadgeCount updatedAt').sort({ updatedAt: -1 }).lean();
  // One push per device: if a token is (still) shared by several accounts — e.g. two
  // people logged in on the same phone over time — send it once (most recently updated account).
  const seenTokens = new Set();
  const validRecipients = recipients.filter((u) => {
    const tok = (u.expoPushToken || '').trim();
    if (!isExpoPushToken(tok) || seenTokens.has(tok)) return false;
    seenTokens.add(tok);
    return true;
  });

  if (validRecipients.length === 0) {
    return { sentTo: 0, failed: 0, clearedTokens: 0, errors: [] };
  }

  // Increment badge count for all targeted users in one bulk operation
  const recipientIds = validRecipients.map((u) => u._id);
  await User.updateMany({ _id: { $in: recipientIds } }, { $inc: { notificationBadgeCount: 1 } });

  // Build per-user messages with their correct badge count
  const messages = validRecipients.map((u) => ({
    to: u.expoPushToken.trim(),
    sound: 'default',
    title,
    body,
    channelId: 'default',
    badge: (u.notificationBadgeCount || 0) + 1, // +1 because we just incremented
    priority: 'high',
    data: {
      type: 'ADMIN_NOTIFICATION',
      notificationId,
      audience,
    },
  }));

  const tokenByMessageIndex = validRecipients.map((u) => u.expoPushToken.trim());
  const errors = [];
  const tokensToClear = new Set();
  let accepted = 0;

  const batches = chunk(messages, 100);
  let globalOffset = 0;

  for (const batch of batches) {
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(batch),
      });

      const result = await response.json().catch(() => ({}));
      const tickets = Array.isArray(result?.data) ? result.data : [];

      tickets.forEach((ticket, i) => {
        const token = tokenByMessageIndex[globalOffset + i];
        if (!ticket || ticket.status === 'ok') {
          accepted += 1;
          return;
        }

        const errMsg = ticket.message || ticket.details?.error || 'Unknown Expo push error';
        errors.push({ token, error: errMsg });

        const detailError = ticket.details?.error;
        if (
          detailError === 'DeviceNotRegistered' ||
          /DeviceNotRegistered/i.test(errMsg) ||
          /not a registered push notification recipient/i.test(errMsg)
        ) {
          if (token) tokensToClear.add(token);
        }
      });

      if (!tickets.length && response.ok) {
        // Some Expo responses may omit tickets; treat batch as attempted
        accepted += batch.length;
      }
    } catch (batchErr) {
      console.error('Expo push batch error:', batchErr);
      errors.push({ error: batchErr.message || 'Batch request failed' });
    }

    globalOffset += batch.length;
  }

  let clearedTokens = 0;
  if (tokensToClear.size > 0) {
    const clearResult = await User.updateMany(
      { expoPushToken: { $in: [...tokensToClear] } },
      { $set: { expoPushToken: null } }
    );
    clearedTokens = clearResult.modifiedCount || clearResult.nModified || tokensToClear.size;
    console.warn(
      `Cleared ${clearedTokens} stale Expo push token(s) (DeviceNotRegistered)`
    );
  }

  const failed = Math.max(validRecipients.length - accepted, errors.length > 0 ? errors.length : 0);

  return {
    sentTo: accepted,
    attempted: validRecipients.length,
    failed,
    clearedTokens,
    errors: errors.slice(0, 20),
  };
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Same filter for the admin list and "delete all", so delete-all removes
// exactly what the list shows. Search is a literal (escaped) match.
export const buildNotificationFilter = ({ search, audience } = {}) => {
  const filter = {};
  const aud = String(audience || "").toLowerCase();
  if (["all", "users", "merchants"].includes(aud)) filter.audience = aud;
  const term = String(search || "").trim();
  if (term) {
    const regex = new RegExp(escapeRegex(term), "i");
    filter.$or = [{ title: regex }, { body: regex }];
  }
  return filter;
};

/**
 * ADMIN: Create notification
 * POST /api/admin/notifications
 */
export const createNotification = async (req, res) => {
  try {
    const { title, body, audience } = req.body;

    const notification = await Notification.create({
      title,
      body,
      audience: audience || "all",
      createdBy: req.user._id,
    });

    let pushResult = { sentTo: 0 };
    try {
      pushResult = await sendExpoPushNotifications({
        title,
        body,
        audience: notification.audience,
        notificationId: notification._id.toString(),
      });
    } catch (pushErr) {
      // Notification record is already stored; do not fail admin action due to push transient errors.
      console.error('sendExpoPushNotifications error:', pushErr);
    }

    res.status(201).json({
      message: "Notification created",
      notification,
      push: pushResult,
    });
  } catch (err) {
    console.error("createNotification error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: List notifications (for table view)
 * GET /api/admin/notifications?search=&page=&limit=&audience=
 */
export const listNotifications = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100
    );
    const skip = (page - 1) * limit;

    const filter = buildNotificationFilter(req.query);

    const [items, total] = await Promise.all([
      Notification.find(filter)
        .sort(buildListSort(req.query, { title: "title", audience: "audience", createdAt: "createdAt" }, { createdAt: -1 }))
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
    ]);

    const totalPages = Math.max(Math.ceil(total / limit), 1);

    const data = items.map((n) => ({
      id: n._id,
      title: n.title,
      body: n.body,
      audience: n.audience,
      createdAt: n.createdAt,
    }));

    res.json({
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        // lets "delete all" skip anything sent after this list was loaded
        serverTime: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error("listNotifications error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Get single notification
 * GET /api/admin/notifications/:notificationId
 */
export const getNotificationById = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const notification = await Notification.findById(notificationId);

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json({ notification });
  } catch (err) {
    console.error("getNotificationById error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Delete notification
 * DELETE /api/admin/notifications/:notificationId
 */
export const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const deleted = await Notification.findByIdAndDelete(notificationId);
    if (!deleted) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json({ message: "Notification deleted" });
  } catch (err) {
    console.error("deleteNotification error:", err);
    res.status(500).json({ message: "Server error" });
  }
};


export const BULK_DELETE_MAX = 100;

/**
 * ADMIN: Delete several notifications by id (same effect as single delete:
 * only the Notification documents exist; there are no per-user copies).
 * POST /api/admin/notifications/bulk-delete   { ids: [ObjectId, ...] } (1-100)
 */
export const bulkDeleteNotifications = async (req, res) => {
  try {
    const ids = [...new Set(req.body.ids.map(String))];
    const result = await Notification.deleteMany({ _id: { $in: ids } });
    res.json({
      message: "Notifications deleted",
      requested: ids.length,
      deletedCount: result.deletedCount || 0,
    });
  } catch (err) {
    console.error("bulkDeleteNotifications error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Delete all notifications matching the list filters.
 * POST /api/admin/notifications/delete-all
 *   { confirm: true, search?, audience?, createdBefore? (ISO date) }
 * No search/audience = every notification. createdBefore (the time the admin
 * loaded the list) keeps anything sent after the confirm popup was opened.
 */
export const deleteAllNotifications = async (req, res) => {
  try {
    const { search, audience, createdBefore } = req.body;
    const filter = buildNotificationFilter({ search, audience });
    if (createdBefore) filter.createdAt = { $lte: new Date(createdBefore) };
    const result = await Notification.deleteMany(filter);
    res.json({
      message: "Notifications deleted",
      deletedCount: result.deletedCount || 0,
      scope: {
        search: String(search || "").trim() || null,
        audience: filter.audience || null,
        filtered: Boolean(filter.audience || filter.$or),
      },
    });
  } catch (err) {
    console.error("deleteAllNotifications error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PUBLIC/USER: Get notifications for logged-in user
 * GET /api/notifications?page=&limit=
 * 
 * Returns notifications based on user's role:
 * - Users see: audience "all" OR "users"
 * - Merchants see: audience "all" OR "merchants"
 * - Admins see: all notifications
 */
// export const getMyNotifications = async (req, res) => {
//   try {
//     const user = req.user;
    
//     // if (!user) {
//     //   return res.status(401).json({ message: "Authentication required" });
//     // }

//     const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
//     const limit = Math.min(
//       Math.max(parseInt(req.query.limit, 10) || 20, 1),
//       100
//     );
//     const skip = (page - 1) * limit;

//     // Build audience filter based on user role
//     let audienceFilter;

//     if(!user?.role){
//        audienceFilter = { audience: { $in: ["all", "users"] } };
//     }

//     if (user?.role === "admin") {
//       // Admins can see all notifications
//       audienceFilter = { audience: { $in: ["all", "users", "merchants"] } };
//     } else if (user?.role === "merchant") {
//       // Merchants see "all" and "merchants" notifications
//       audienceFilter = { audience: { $in: ["all", "merchants"] } };
//     } else {
//       // Regular users see "all" and "users" notifications
//       audienceFilter = { audience: { $in: ["all", "users"] } };
//     }

//     const [items, total] = await Promise.all([
//       Notification.find(audienceFilter)
//         .sort({ createdAt: -1 })
//         .skip(skip)
//         .limit(limit)
//         .select("title body audience createdAt"),
//       Notification.countDocuments(audienceFilter),
//     ]);

//     const totalPages = Math.max(Math.ceil(total / limit), 1);

//     // Format response
//     const data = items.map((n) => ({
//       id: n._id,
//       title: n.title,
//       body: n.body,
//       audience: n.audience,
//       createdAt: n.createdAt,
//       // You can add read status here later if needed
//       unread: true, // For now, all are unread (you can implement read tracking later)
//     }));

//     res.json({
//       data,
//       meta: {
//         page,
//         limit,
//         total,
//         totalPages,
//       },
//     });
//   } catch (err) {
//     console.error("getMyNotifications error:", err);
//     res.status(500).json({ message: "Server error" });
//   }
// };
export const getMyNotifications = async (req, res) => {
  try {
    const user = req.user; // Will be defined if logged in, undefined if guest
    
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    let audienceFilter;

    if (!user) {
      // Guest: only see "all"
      audienceFilter = { audience: "all" };
    } else if (user.role === "admin") {
      audienceFilter = { audience: { $in: ["all", "users", "merchants"] } };
    } else if (user.role === "merchant") {
      audienceFilter = { audience: { $in: ["all", "merchants"] } };
    } else {
      // Regular user: see "all" and "users"
      audienceFilter = { audience: { $in: ["all", "users"] } };
    }

    // Per-user state (additive): hide notifications this user deleted, and report isRead.
    let readAllAt = null;
    if (user) {
      const [hidden, me] = await Promise.all([
        NotificationUserState.find({ user: user._id, deletedAt: { $ne: null } }).select("notification -_id").lean(),
        User.findById(user._id).select("+notificationsReadAllAt").setOptions({ includeHidden: true }).lean(),
      ]);
      if (hidden.length) audienceFilter = { ...audienceFilter, _id: { $nin: hidden.map((h) => h.notification) } };
      readAllAt = me?.notificationsReadAllAt || null;
    }

    const [items, total] = await Promise.all([
      Notification.find(audienceFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("title body audience createdAt"),
      Notification.countDocuments(audienceFilter),
    ]);

    const readSet = new Set();
    if (user && items.length) {
      const states = await NotificationUserState.find({ user: user._id, notification: { $in: items.map((n) => n._id) }, readAt: { $ne: null } }).select("notification -_id").lean();
      states.forEach((s) => readSet.add(String(s.notification)));
    }
    const data = items.map((n) => ({
      id: n._id, // This matches your frontend's .id usage
      title: n.title,
      body: n.body,
      audience: n.audience,
      createdAt: n.createdAt,
      // Additive: server-side read state for logged-in users (null for guests = unknown, app uses local state).
      isRead: user ? readSet.has(String(n._id)) || Boolean(readAllAt && n.createdAt <= readAllAt) : null,
    }));

    // Reset server-side badge count when the user opens notifications (first page)
    if (user && page === 1) {
      User.updateOne({ _id: user._id }, { $set: { notificationBadgeCount: 0 } }).catch(() => {});
    }

    res.json({
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

/* ---------- App users: per-user bulk read / delete (additive) ---------- */
// Same audience rules as getMyNotifications.
const audienceFilterFor = (u) =>
  u.role === "admin" ? { audience: { $in: ["all", "users", "merchants"] } }
    : u.role === "merchant" ? { audience: { $in: ["all", "merchants"] } }
      : { audience: { $in: ["all", "users"] } };
export const USER_BULK_MAX = 100;

const parseIds = (ids) => {
  if (!Array.isArray(ids) || ids.length === 0) return { error: "ids must be a non-empty array" };
  if (ids.length > USER_BULK_MAX) return { error: `At most ${USER_BULK_MAX} ids per request` };
  const uniq = [...new Set(ids.map(String))];
  if (uniq.some((id) => !/^[a-f\d]{24}$/i.test(id))) return { error: "ids contains an invalid id" };
  return { ids: uniq.map((id) => new mongoose.Types.ObjectId(id)) };
};

// Only notifications this user can actually see.
const visibleIds = async (user, ids) =>
  (await Notification.find({ _id: { $in: ids }, ...audienceFilterFor(user) }).select("_id").lean()).map((n) => n._id);

const upsertState = (userId, ids, field, at) =>
  NotificationUserState.bulkWrite(
    ids.map((id) => ({
      updateOne: { filter: { user: userId, notification: id }, update: { $set: { [field]: at } }, upsert: true },
    })),
    { ordered: false }
  );

/**
 * POST /api/notifications/read-bulk   { ids: [..] }  or  { all: true }
 */
export const markNotificationsRead = async (req, res) => {
  try {
    const now = new Date();
    if (req.body?.all === true) {
      await User.updateOne({ _id: req.user._id }, { $set: { notificationsReadAllAt: now, notificationBadgeCount: 0 } }).setOptions({ includeHidden: true });
      return res.json({ message: "All notifications marked as read", all: true, updated: null });
    }
    const parsed = parseIds(req.body?.ids);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const ids = await visibleIds(req.user, parsed.ids);
    if (ids.length) await upsertState(req.user._id, ids, "readAt", now);
    return res.json({ message: "Notifications marked as read", updated: ids.length, ignored: parsed.ids.length - ids.length });
  } catch (err) {
    console.error("markNotificationsRead error:", err?.message);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * POST /api/notifications/delete-bulk   { ids: [..] }
 * Hides the notifications for this user only; the shared record is untouched.
 */
export const deleteMyNotifications = async (req, res) => {
  try {
    const parsed = parseIds(req.body?.ids);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const ids = await visibleIds(req.user, parsed.ids);
    if (ids.length) await upsertState(req.user._id, ids, "deletedAt", new Date());
    return res.json({ message: "Notifications deleted", deleted: ids.length, ignored: parsed.ids.length - ids.length });
  } catch (err) {
    console.error("deleteMyNotifications error:", err?.message);
    return res.status(500).json({ message: "Server error" });
  }
};

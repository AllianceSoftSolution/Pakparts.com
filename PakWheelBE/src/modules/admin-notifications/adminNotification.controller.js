import mongoose from "mongoose";
import AdminNotification from "./adminNotification.model.js";

const shape = (doc, adminId) => ({
  id: String(doc._id),
  type: doc.type,
  title: doc.title,
  message: doc.message,
  data: doc.data || {},
  link: doc.link || null,
  read: (doc.readBy || []).some((id) => String(id) === adminId),
  createdAt: doc.createdAt,
});

/** GET /api/admin/inbox?page&limit&unread=true */
export const listAdminNotifications = async (req, res) => {
  try {
    const adminId = String(req.user._id);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const unreadOnly = String(req.query.unread) === "true";
    const filter = unreadOnly ? { readBy: { $ne: req.user._id } } : {};
    const [docs, total, unreadCount] = await Promise.all([
      AdminNotification.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AdminNotification.countDocuments(filter),
      AdminNotification.countDocuments({ readBy: { $ne: req.user._id } }),
    ]);
    return res.json({
      success: true,
      data: {
        items: docs.map((d) => shape(d, adminId)),
        pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
        unreadCount,
      },
    });
  } catch (err) {
    console.error("listAdminNotifications error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/** GET /api/admin/inbox/unread-count */
export const getAdminUnreadCount = async (req, res) => {
  try {
    const count = await AdminNotification.countDocuments({ readBy: { $ne: req.user._id } });
    return res.json({ success: true, data: { count } });
  } catch (err) {
    console.error("getAdminUnreadCount error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/** PATCH /api/admin/inbox/:id/read */
export const markAdminNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid notification id" });
    }
    const doc = await AdminNotification.findByIdAndUpdate(
      id,
      { $addToSet: { readBy: req.user._id } },
      { new: true }
    ).lean();
    if (!doc) return res.status(404).json({ success: false, message: "Notification not found" });
    return res.json({ success: true, data: shape(doc, String(req.user._id)) });
  } catch (err) {
    console.error("markAdminNotificationRead error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/** PATCH /api/admin/inbox/read-all */
export const markAllAdminNotificationsRead = async (req, res) => {
  try {
    const r = await AdminNotification.updateMany(
      { readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );
    return res.json({ success: true, data: { updated: r.modifiedCount || 0 } });
  } catch (err) {
    console.error("markAllAdminNotificationsRead error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

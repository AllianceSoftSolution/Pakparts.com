import mongoose from "mongoose";

// Per-user state for shared (broadcast) notifications. The Notification record
// itself is never modified or deleted by app users.
const notificationUserStateSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    notification: { type: mongoose.Schema.Types.ObjectId, ref: "Notification", required: true },
    readAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationUserStateSchema.index({ user: 1, notification: 1 }, { unique: true });
notificationUserStateSchema.index({ user: 1, deletedAt: 1 });

const NotificationUserState = mongoose.model("NotificationUserState", notificationUserStateSchema);
export default NotificationUserState;

import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    body: {
      // description / message content
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    // who should see this notification in the apps
    audience: {
      type: String,
      enum: ["all", "users", "merchants"],
      default: "all",
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // admin user
      required: true,
    },
    // you can later add fields like readBy, scheduledAt, etc.
  },
  { timestamps: true } // createdAt will be used as "time of notification created"
);

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
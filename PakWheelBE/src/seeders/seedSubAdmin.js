import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../modules/users/user.model.js";
import { ROLES } from "../utils/roles.js";

dotenv.config();

const MONGO_URI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/spareparts_db";

const seedSubAdmin = async () => {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected");

    const email = process.env.SUB_ADMIN_EMAIL || "subadmin@platform.com";
    const password = process.env.SUB_ADMIN_PASSWORD || "SubAdmin123!";
    const fullName = process.env.SUB_ADMIN_NAME || "Sub Admin";

    let subAdmin = await User.findOne({ email, role: ROLES.SUB_ADMIN });

    const passwordHash = await User.hashPassword(password);

    if (subAdmin) {
      subAdmin.fullName = fullName;
      subAdmin.passwordHash = passwordHash;
      subAdmin.status = "active";
      await subAdmin.save();
      console.log("Sub-admin already existed. Updated password and details.");
    } else {
      subAdmin = await User.create({
        fullName,
        email,
        passwordHash,
        role: ROLES.SUB_ADMIN,
        status: "active",
      });
      console.log("Sub-admin user created.");
    }

    console.log("==== Sub-admin Credentials ====");
    console.log("Email:    ", email);
    console.log("Password: ", password);
    console.log("===============================");

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Error seeding sub-admin:", err);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
};

seedSubAdmin();

import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../modules/users/user.model.js";
import { ROLES } from "../utils/roles.js";

dotenv.config();

const MONGO_URI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/spareparts_db";

const seedAdmin = async () => {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected");

    const email = process.env.ADMIN_EMAIL || "admin@platform.com";
    const password = process.env.ADMIN_PASSWORD || "Sparts@7271";
    const fullName = process.env.ADMIN_NAME || "Super Admin";

    let admin = await User.findOne({ email, role: ROLES.ADMIN });

    const passwordHash = await User.hashPassword(password);

    if ( admin ) {
      admin.fullName = fullName;
      admin.passwordHash = passwordHash;
      admin.status = "active";
      await admin.save();
      console.log("Admin already existed. Updated password and details.");
    } else {
      admin = await User.create({
        fullName,
        email,
        passwordHash,
        role: ROLES.ADMIN,
        status: "active",
      });
      console.log("Admin user created.");
    }

    console.log("==== Admin Credentials ====");
    console.log("Email:    ", email);
    console.log("Password: ", password);
    console.log("===========================");

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Error seeding admin:", err);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
};

seedAdmin();
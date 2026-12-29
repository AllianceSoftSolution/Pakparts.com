// src/app.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import routes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import connectDB from "./config/db.js";
import path from "path";

// Load env vars
dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: "*",
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (won't work on Vercel - use Cloudinary instead)
app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "uploads"))
);

// ✅ Database connection middleware - connects before each request
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Database connection failed:", error.message);
    return res.status(500).json({ 
      message: "Database connection failed",
      error: process.env.NODE_ENV !== "production" ? error.message : undefined,
    });
  }
});

// Health check (doesn't need DB)
app.get("/", (req, res) => {
  res.json({ 
    success: true, 
    message: "Spare Parts API is running!",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health", (req, res) => {
  res.json({ 
    success: true, 
    message: "Server is healthy!",
    database: "connected",
  });
});

// Debug endpoint (remove after testing)
app.get("/api/debug/env", (req, res) => {
  res.json({
    nodeEnv: process.env.NODE_ENV || "not set",
    mongoUri: process.env.MONGODB_URI ? "✅ Set" : "❌ Missing",
    jwtSecret: process.env.JWT_SECRET ? "✅ Set" : "❌ Missing",
    cloudinaryName: process.env.CLOUDINARY_CLOUD_NAME ? "✅ Set" : "❌ Missing",
    port: process.env.PORT || "not set",
  });
});

// API Routes
app.use("/api", routes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// ✅ For local development only
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 8001;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

// ✅ Export for Vercel
export default app;

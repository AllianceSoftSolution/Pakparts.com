import jwt from "jsonwebtoken";
import User, { INCLUDE_HIDDEN } from "../modules/users/user.model.js";
import { ROLES } from "../utils/roles.js";

const JWT_SECRET = process.env.JWT_SECRET || "change_me";

// True when the token predates an admin password reset (only set for customers).
export const tokenPredatesPasswordChange = (user, payload) =>
  Boolean(user?.passwordChangedAt && payload?.iat) &&
  payload.iat < Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.sub).setOptions(INCLUDE_HIDDEN).select("+passwordHash +passwordChangedAt");
    if (!user) return res.status(401).json({ message: "Invalid token" });
    if (tokenPredatesPasswordChange(user, payload)) {
      return res.status(401).json({ message: "Password was changed. Please log in again." });
    }
    // Suspended customers can't keep using the app with an old token.
    if (user.role === ROLES.USER && user.status === "suspended") {
      return res.status(403).json({ message: "Your account has been suspended. Please contact support." });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error(err);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Unauthorized" });

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  next();
};

/**
 * Optional authentication - continues without user if no token
 * Used for endpoints that behave differently for admin vs public
 */
export const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      // No token provided - continue without user
      req.user = null;
      return next();
    }

    const token = authHeader.split(" ")[1];

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.sub).setOptions(INCLUDE_HIDDEN).select("-passwordHash +passwordChangedAt");

      if (user && !(user.role === ROLES.USER && user.status === "suspended") && !tokenPredatesPasswordChange(user, decoded)) {
        req.user = user;
      } else {
        req.user = null;
      }
    } catch (tokenErr) {
      // Token invalid - continue without user
      req.user = null;
    }

    next();
  } catch (err) {
    // Any error - continue without user
    req.user = null;
    next();
  }
};


export { ROLES };
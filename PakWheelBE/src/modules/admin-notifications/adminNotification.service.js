import AdminNotification from "./adminNotification.model.js";

const shopLink = (merchantId, shopId) =>
  merchantId && shopId ? `/dashboard/shops/${merchantId}/${shopId}` : null;

const BUILDERS = {
  merchant_registered: (d) => ({
    title: "New merchant registration",
    message: `${d.name || "A merchant"} registered${d.shopName ? ` with shop "${d.shopName}"` : ""} and is awaiting approval.`,
    link: shopLink(d.merchantId, d.shopId),
  }),
  shop_created: (d) => ({
    title: "New shop added",
    message: `${d.name || "A merchant"} added the shop "${d.shopName || ""}".`,
    link: shopLink(d.merchantId, d.shopId),
  }),
  documents_uploaded: (d) => ({
    title: "Documents uploaded",
    message: `New documents were uploaded for "${d.shopName || "a shop"}" and need review.`,
    link: shopLink(d.merchantId, d.shopId),
  }),
  review_created: (d) => ({
    title: "New review",
    message: `${d.name || "A customer"} left a ${d.sentiment === "down" ? "negative" : "positive"} review on "${d.shopName || "a shop"}".`,
    link: shopLink(d.merchantId, d.shopId),
  }),
  customer_registered: (d) => ({
    title: "New customer",
    message: `${d.name || "A customer"} created an account.`,
    link: null,
  }),
};

/**
 * Record an admin inbox event. Fire-and-forget: never throws and never
 * delays the caller's response (errors are only logged).
 */
export const notifyAdmins = (type, data = {}) => {
  try {
    const build = BUILDERS[type];
    if (!build) return Promise.resolve(null);
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v != null && v !== ""));
    return AdminNotification.create({ type, data: clean, ...build(clean) }).catch((err) => {
      console.error("notifyAdmins error:", err?.message || err);
      return null;
    });
  } catch (err) {
    console.error("notifyAdmins error:", err?.message || err);
    return Promise.resolve(null);
  }
};

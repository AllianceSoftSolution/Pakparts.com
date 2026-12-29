import User from "../users/user.model.js";
import Shop from "../shops/shop.model.js";
import { ROLES } from "../../utils/roles.js";

// GET /api/admin/merchants
export const listMerchants = async (req, res) => {
  try {
    const merchants = await User.find({ role: ROLES.MERCHANT })
      .select("-passwordHash")
      .sort({ createdAt: -1 });

    res.json({ merchants });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/admin/merchants/:merchantId
export const getMerchantDetails = async (req, res) => {
  try {
    const { merchantId } = req.params;

    const merchant = await User.findOne({
      _id: merchantId,
      role: ROLES.MERCHANT,
    }).select("-passwordHash");

    if (!merchant) {
      return res.status(404).json({ message: "Merchant not found" });
    }

    const shops = await Shop.find({ merchant: merchantId }).sort({
      createdAt: -1,
    });

    res.json({ merchant, shops });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

const updateMerchantStatus = async (req, res, newStatus) => {
  try {
    const { merchantId } = req.params;

    const merchant = await User.findOneAndUpdate(
      { _id: merchantId, role: ROLES.MERCHANT },
      { status: newStatus },
      { new: true }
    ).select("-passwordHash");

    if (!merchant) {
      return res.status(404).json({ message: "Merchant not found" });
    }

    // optionally update all shops as well
    await Shop.updateMany(
      { merchant: merchantId },
      { status: newStatus === "active" ? "active" : newStatus }
    );

    res.json({ message: `Merchant ${newStatus}`, merchant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/admin/merchants/:merchantId/approve
export const approveMerchant = (req, res) =>
  updateMerchantStatus(req, res, "active");

// PATCH /api/admin/merchants/:merchantId/suspend
export const suspendMerchant = (req, res) =>
  updateMerchantStatus(req, res, "suspended");

// PATCH /api/admin/merchants/:merchantId/reject
export const rejectMerchant = (req, res) =>
  updateMerchantStatus(req, res, "rejected");
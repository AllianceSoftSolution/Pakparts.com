import User from "../users/user.model.js";
import { countShopDocuments } from "../../utils/shopDocuments.js";
import { ROLES } from "../../utils/roles.js";

// Merchant (account) statuses the admin Shops page can filter by.
export const MERCHANT_SHOP_STATUSES = ["active", "suspended", "pending"];
// Shop documentation states (merchants without a shop count as "unverified").
export const MERCHANT_SHOP_DOC_STATUSES = ["verified", "unverified"];

// Whitelisted ?sortBy values -> computed sort keys (see base pipeline)
const SORT_FIELDS = {
  ownerName: "_sortOwnerName",
  shopName: "_sortShopName",
  email: "_sortEmail",
  status: "_sortStatus",
  documentation: "_docStatus",
  lastLogin: "lastLoginAt",
  createdAt: "createdAt",
};
const DEFAULT_SORT = { "shop.createdAt": -1, createdAt: -1, _id: -1 };

const buildSortStage = (sortBy, sortOrder) => {
  const field = SORT_FIELDS[sortBy];
  if (!field) return DEFAULT_SORT;
  const dir = sortOrder === "asc" ? 1 : -1;
  return { [field]: dir, _id: dir };
};

const lowerOrEmpty = (expr) => ({ $toLower: { $ifNull: [expr, ""] } });

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toLabel = (status, fallback = "Inactive") => {
  if (!status) return fallback;
  return status.charAt(0).toUpperCase() + status.slice(1);
};

/**
 * Shared base pipeline for the admin Shops page.
 * One row per merchant shop; merchants that have no shop yet are kept as a
 * single row (so the table and the stats cards count exactly the same set).
 */
const buildMerchantShopsBasePipeline = () => [
    { $match: { role: ROLES.MERCHANT } },
    {
      // robust lookup: works if Shop.merchant is ObjectId OR string
      $lookup: {
        from: "shops",
        let: { merchantId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: [{ $toString: "$merchant" }, { $toString: "$$merchantId" }],
              },
            },
          },
        ],
        as: "shop",
      },
    },
    { $unwind: { path: "$shop", preserveNullAndEmptyArrays: true } },
  {
    // computed keys for filtering / sorting
    $addFields: {
      _docStatus: { $ifNull: ["$shop.documentationStatus", "unverified"] },
      _sortOwnerName: lowerOrEmpty("$fullName"),
      _sortShopName: lowerOrEmpty("$shop.shopName"),
      _sortEmail: lowerOrEmpty("$email"),
      _sortStatus: lowerOrEmpty({ $ifNull: ["$shop.status", "$status"] }),
    },
  },
];

/** Table-only filters (search + status). Never applied to the stats cards. */
const buildMerchantShopsTableMatch = ({ search, status, docStatus }) => {
  const match = {};
  if (status) match.status = status;
  if (docStatus) match._docStatus = docStatus;
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    match.$or = [
      { fullName: regex },
      { email: regex },
      { phone: regex },
      { "shop.shopName": regex },
    ];
  }
  return match;
};

export const listMerchantShops = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;
    const search = String(req.query.search || "").trim();
    const rawStatus = String(req.query.status || "").trim().toLowerCase();
    // Unknown / "all" values are ignored so old clients keep working.
    const status = MERCHANT_SHOP_STATUSES.includes(rawStatus) ? rawStatus : "";

    const rawDocStatus = String(req.query.docStatus || "").trim().toLowerCase();
    const docStatus = MERCHANT_SHOP_DOC_STATUSES.includes(rawDocStatus) ? rawDocStatus : "";
    const rawSortBy = String(req.query.sortBy || "").trim();
    const sortBy = SORT_FIELDS[rawSortBy] ? rawSortBy : "";
    const sortOrder = String(req.query.sortOrder || "").toLowerCase() === "asc" ? "asc" : "desc";

    const tableMatch = buildMerchantShopsTableMatch({ search, status, docStatus });
    const pipeline = [
      ...buildMerchantShopsBasePipeline(),
      {
        $facet: {
          // stats use the same base set, independent of ?status / ?search
          stats: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          data: [
            { $match: tableMatch },
            { $sort: buildSortStage(sortBy, sortOrder) },
            { $skip: skip },
            { $limit: limit },
          ],
          totalCount: [
            { $match: tableMatch },
            { $count: "count" },
          ],
        },
      },
    ];

    const [aggResult] = await User.aggregate(pipeline);
    const data = aggResult?.data || [];
    const totalCount = aggResult?.totalCount?.[0]?.count || 0;
    const totalPages = Math.max(Math.ceil(totalCount / limit), 1);

    let totalUsers = 0;
    let totalActive = 0;
    let totalSuspended = 0;
    let totalPending = 0;
    (aggResult?.stats || []).forEach((item) => {
      totalUsers += item.count;
      if (item._id === "active") totalActive = item.count;
      if (item._id === "suspended") totalSuspended = item.count;
      if (item._id === "pending") totalPending = item.count;
    });

    const rows = data.map((merchant) => {
      const shop = merchant.shop || null;
      const merchantStatusLabel = toLabel(merchant.status);
      const shopStatusLabel = shop ? toLabel(shop.status) : null;

      return {
        id: shop?._id || null, // shop id (null when merchant has no shop yet)
        ownerId: merchant._id,
        ownerName: merchant.fullName,
        phone: merchant.phone,
        ownerAvatar: "",
        shopName: shop?.shopName || "",
        email: merchant.email,
        // SHOP status when a shop exists, otherwise the merchant status
        status: shopStatusLabel || merchantStatusLabel,
        shopStatus: shopStatusLabel,
        merchantStatus: merchantStatusLabel,
        documentation:
          shop?.documentationStatus === "verified" ? "Verified" : "Unverified",
        lastLogin: merchant.lastLoginAt,
        joinedAt: merchant.createdAt,
        hasShop: Boolean(shop),
        // total stored document files across all categories (legacy + multi-file)
        documentsCount: shop ? countShopDocuments(shop) : 0,
      };
    });

    return res.json({
      data: rows,
      meta: {
        page,
        limit,
        total: totalCount,
        totalPages,
        status: status || "all",
        docStatus: docStatus || "all",
        sortBy: sortBy || null,
        sortOrder: sortBy ? sortOrder : null,
        stats: {
          totalUsers,
          totalActive,
          totalSuspended,
          totalPending,
        },
      },
    });
  } catch (err) {
    console.error("listMerchantShops error", err);
    return res.status(500).json({ message: "Server error" });
  }
};

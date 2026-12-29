import User from "../users/user.model.js";
import Shop from "../shops/shop.model.js";
import archiver from "archiver";
import {
  SHOP_DOC_CATEGORIES,
  SHOP_DOC_SELECT,
  getCategoryUrls,
} from "../../utils/shopDocuments.js";

/**
 * Admin: trigger password reset email for a user
 * POST /api/admin/users/:userId/reset-password
 */
export const resetUserPassword = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // TODO: integrate with your email / reset-token logic
    return res.json({
      message: `A password reset link will be sent to ${user.email}.`,
    });
  } catch (err) {
    console.error("resetUserPassword error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Admin: get document URLs for a merchant shop
 * GET /api/admin/merchants/:merchantId/shops/:shopId/documents
 */
export const getShopDocuments = async (req, res) => {
  try {
    const { merchantId, shopId } = req.params;

    const shop = await Shop.findOne({
      _id: shopId,
      merchant: merchantId,
    }).lean();

    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    // One entry per file; categories can hold several files.
    const documents = SHOP_DOC_CATEGORIES.flatMap((c) =>
      getCategoryUrls(shop, c).map((url) => ({ type: c.field, url }))
    );

    res.json({ documents });
  } catch (err) {
    console.error("getShopDocuments error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =================== DOCUMENTS ZIP DOWNLOAD =================== */

/** Every document category collected when a shop is created (admin + mobile). */
export const SHOP_DOCUMENT_CATEGORIES = SHOP_DOC_CATEGORIES;

// Limits keep a serverless invocation fast and within memory.
const DOC_FETCH_TIMEOUT_MS = 15_000;
const DOC_MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per document
const DOC_MAX_TOTAL_BYTES = 40 * 1024 * 1024; // 40 MB per archive

const MIME_EXTENSIONS = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/avif": "avif",
  "image/bmp": "bmp",
  "image/tiff": "tiff",
  "image/svg+xml": "svg",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};
const KNOWN_URL_EXTENSIONS = new Set([
  "pdf", "jpg", "jpeg", "png", "webp", "gif", "heic", "heif", "avif", "bmp", "tif", "tiff", "svg", "doc", "docx",
]);

/** Pick a file extension from the response content-type, then the URL path. */
export const resolveDocumentExtension = (contentType, url) => {
  const mime = String(contentType || "").split(";")[0].trim().toLowerCase();
  if (MIME_EXTENSIONS[mime]) return MIME_EXTENSIONS[mime];
  try {
    const last = new URL(url).pathname.split("/").pop() || "";
    const dot = last.lastIndexOf(".");
    if (dot > 0) {
      const ext = last.slice(dot + 1).toLowerCase();
      if (KNOWN_URL_EXTENSIONS.has(ext)) return ext === "jpeg" ? "jpg" : ext;
    }
  } catch {
    /* ignore malformed URL */
  }
  return "bin";
};

/** Safe, readable archive name: "<Shop Name>-documents.zip". */
export const buildArchiveFileName = (shopName) => {
  const base = String(shopName || "shop")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}\s._-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return `${base || "shop"}-documents.zip`;
};

/** Download one document into memory, enforcing timeout and size limits. */
const fetchDocument = async (url, remainingBudget) => {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("invalid URL");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("unsupported URL");

  const response = await fetch(parsed.href, {
    redirect: "follow",
    signal: AbortSignal.timeout(DOC_FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const limit = Math.min(DOC_MAX_FILE_BYTES, remainingBudget);
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared && declared > limit) {
    await response.body?.cancel?.().catch(() => {});
    throw new Error("file too large");
  }

  const chunks = [];
  let size = 0;
  if (response.body) {
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > limit) throw new Error("file too large");
      chunks.push(Buffer.from(chunk));
    }
  }
  if (!size) throw new Error("empty file");

  return {
    buffer: Buffer.concat(chunks, size),
    extension: resolveDocumentExtension(response.headers.get("content-type"), parsed.href),
  };
};

/**
 * Collect every stored document for a shop (all files of every category).
 * Files are named <category>.<ext> when a category has one file, and
 * <category>-1.<ext>, <category>-2.<ext>, ... when it has several.
 * Returns { files: [{name, buffer, category}], missing: [{label, reason}], available }
 */
export const collectShopDocuments = async (shop) => {
  const files = [];
  const missing = [];
  let budget = DOC_MAX_TOTAL_BYTES;

  const entries = SHOP_DOC_CATEGORIES.flatMap((category) => {
    const urls = getCategoryUrls(shop, category);
    return urls.map((url, i) => ({ category, url, index: i + 1, total: urls.length }));
  });

  const results = await Promise.allSettled(
    entries.map((e) => fetchDocument(e.url, DOC_MAX_TOTAL_BYTES))
  );

  for (const category of SHOP_DOC_CATEGORIES) {
    if (!entries.some((e) => e.category === category)) {
      missing.push({ label: category.label, reason: "not uploaded" });
    }
  }

  entries.forEach((entry, i) => {
    const { category, index, total } = entry;
    const label = total > 1 ? `${category.label} (file ${index} of ${total})` : category.label;
    const result = results[i];
    if (result.status === "rejected") {
      missing.push({ label, reason: `could not be retrieved (${result.reason?.message || "error"})` });
      return;
    }
    const { buffer, extension } = result.value;
    if (buffer.length > budget) {
      missing.push({ label, reason: "skipped (archive size limit reached)" });
      return;
    }
    budget -= buffer.length;
    const suffix = total > 1 ? `-${index}` : "";
    files.push({ name: `${category.fileBase}${suffix}.${extension}`, buffer, category: category.field });
  });

  return { files, missing, available: entries.length };
};

const buildMissingNote = (shopName, missing) =>
  [
    `Documents for: ${shopName || "Shop"}`,
    `Generated: ${new Date().toISOString()}`,
    "",
    "The following documents are not included:",
    ...missing.map((m) => `- ${m.label}: ${m.reason}`),
    "",
  ].join("\n");

/**
 * Admin: download every document of a shop as one ZIP file.
 * GET /api/admin/shops/:shopId/documents/download
 */
export const downloadShopDocuments = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.shopId)
      .select(`shopName ${SHOP_DOC_SELECT}`)
      .lean();
    if (!shop) return res.status(404).json({ message: "Shop not found" });

    const { files, missing, available } = await collectShopDocuments(shop);

    if (!available) {
      return res.status(404).json({ message: "This shop has no documents to download." });
    }
    if (!files.length) {
      return res.status(502).json({
        message: "The shop's documents could not be retrieved. Please try again later.",
        missing,
      });
    }

    const fileName = buildArchiveFileName(shop.shopName);
    res.status(200);
    res.set({
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${fileName.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Access-Control-Expose-Headers": "Content-Disposition, X-Documents-Included, X-Documents-Missing",
      "X-Documents-Included": String(files.length),
      "X-Documents-Missing": String(missing.length),
      "Cache-Control": "no-store",
    });

    // Documents are already compressed (PDF/JPEG/PNG), so store them as-is.
    const archive = archiver("zip", { store: true });
    archive.on("warning", (err) => console.warn("downloadShopDocuments warning:", err));
    archive.on("error", (err) => {
      console.error("downloadShopDocuments archive error:", err);
      res.destroy(err);
    });
    res.on("close", () => {
      if (!res.writableFinished) archive.abort();
    });

    archive.pipe(res);
    for (const file of files) archive.append(file.buffer, { name: file.name });
    if (missing.length) {
      archive.append(buildMissingNote(shop.shopName, missing), { name: "missing.txt" });
    }
    await archive.finalize();
  } catch (err) {
    console.error("downloadShopDocuments error:", err);
    if (!res.headersSent) {
      return res.status(500).json({ message: "Failed to prepare the documents download." });
    }
    res.destroy(err);
  }
};

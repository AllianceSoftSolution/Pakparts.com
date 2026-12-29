// Shop document helpers shared by the create / edit / view modals.
// Each category has a legacy single-URL field (still used by the mobile app)
// and an array field with every file; old shops only have the single field.

export const MAX_FILES_PER_DOC = 5;
export const MAX_DOC_FILE_BYTES = 10 * 1024 * 1024; // matches the backend multer limit

export const DOC_CATEGORIES = [
  {
    field: "tradeLicense",
    filesField: "tradeLicenseFiles",
    labelKey: "users.doc_trade_license",
    accept: "image/*,application/pdf",
    acceptsPdf: true,
  },
  {
    field: "nationalId",
    filesField: "nationalIdFiles",
    labelKey: "users.doc_national_id",
    accept: "image/*,application/pdf",
    acceptsPdf: true,
  },
  {
    field: "shopFrontPhoto",
    filesField: "shopFrontPhotoFiles",
    labelKey: "users.doc_shop_front_photo",
    accept: "image/*",
    acceptsPdf: false,
  },
];

const toList = (v) =>
  (Array.isArray(v) ? v : [v])
    .flat()
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter(Boolean);

/** Every URL stored for one category (legacy string first, then the array). */
export const getDocUrls = (shop, category) => {
  if (!shop) return [];
  return [...new Set([...toList(shop[category.field]), ...toList(shop[category.filesField])])];
};

export const isPdfUrl = (url) => /\.pdf($|[?#])/i.test(String(url || ""));

export const fileNameFromUrl = (url) => {
  try {
    const last = new URL(url).pathname.split("/").pop() || "";
    return decodeURIComponent(last) || "file";
  } catch {
    return String(url || "file").split("/").pop() || "file";
  }
};

export const formatBytes = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

let itemSeq = 0;
const nextKey = () => `doc-${Date.now().toString(36)}-${(itemSeq += 1)}`;

/** An already-stored file. `resolve` turns legacy relative paths into links. */
export const makeExistingItem = (url, resolve = (u) => u) => {
  const href = resolve(url) || url;
  return {
    key: nextKey(),
    kind: "existing",
    url, // saved back unchanged
    href,
    name: fileNameFromUrl(href),
    isPdf: isPdfUrl(url),
    previewUrl: isPdfUrl(url) ? "" : href,
  };
};

/** A file picked by the user (not uploaded yet). Remember to revoke previewUrl. */
export const makeNewItem = (file) => {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  return {
    key: nextKey(),
    kind: "new",
    file,
    name: file.name,
    size: file.size,
    isPdf,
    previewUrl: !isPdf && file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
  };
};

export const revokeItems = (items) => {
  (items || []).forEach((it) => {
    if (it.kind === "new" && it.previewUrl) URL.revokeObjectURL(it.previewUrl);
  });
};

/** Returns an error key for a file the category does not accept, or "". */
export const validateDocFile = (file, category) => {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  const isImage = String(file.type).startsWith("image/");
  if (!(isImage || (category.acceptsPdf && isPdf))) return "users.doc_error_type";
  if (file.size > MAX_DOC_FILE_BYTES) return "users.doc_error_size";
  return "";
};

/**
 * Upload every new file of every category, keeping order, and return
 * { [field]: [urls] }. onProgress(done, total) is called after each upload.
 */
export const uploadDocItems = async (docItems, uploadFile, onProgress) => {
  const total = Object.values(docItems).reduce(
    (n, items) => n + items.filter((it) => it.kind === "new").length,
    0
  );
  let done = 0;
  const result = {};
  for (const category of DOC_CATEGORIES) {
    const urls = [];
    for (const item of docItems[category.field] || []) {
      if (item.kind === "existing") {
        urls.push(item.url);
      } else {
        urls.push(await uploadFile(item.file));
        done += 1;
        onProgress?.(done, total, item.key);
      }
    }
    result[category.field] = urls;
  }
  return result;
};

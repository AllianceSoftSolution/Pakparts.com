// Optional server-side sorting for admin list endpoints.
// ?sortBy=<field>&sortOrder=asc|desc ; unknown fields fall back to the
// endpoint's existing default order, so older clients (mobile) are unaffected.
export const buildListSort = (query = {}, allowed = {}, fallback = { createdAt: -1 }) => {
  const key = typeof query.sortBy === "string" ? query.sortBy.trim() : "";
  const field = Object.prototype.hasOwnProperty.call(allowed, key) ? allowed[key] : null;
  if (!field) return fallback;
  const dir = String(query.sortOrder || "").toLowerCase() === "desc" ? -1 : 1;
  // stable tie-breaker so pages don't shuffle
  return field === "_id" ? { _id: dir } : { [field]: dir, _id: dir };
};

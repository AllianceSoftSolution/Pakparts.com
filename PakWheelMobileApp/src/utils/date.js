// Put this helper somewhere reusable (e.g., utils/date.js) or above your mapper:

export const timeSinceCreated = (createdAt) => {
  if (!createdAt) return "";

  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return "";

  const now = Date.now();
  const diffMs = Math.max(0, now - d.getTime()); // protect against future dates
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return "Today";

  if (diffDays < 7) {
    return `${diffDays} day${diffDays === 1 ? "" : "s"}`;
  }

  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} week${weeks === 1 ? "" : "s"}`;
  }

  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} month${months === 1 ? "" : "s"}`;
  }

  const years = Math.floor(diffDays / 365);
  return `${years} year${years === 1 ? "" : "s"}`;
};
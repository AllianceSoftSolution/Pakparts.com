// src/pages/merchants/components/ShopReviewsModal.jsx
import React, { useEffect, useState } from "react";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import { MessageFieldIcon } from "@/components/common/FieldIcons";
import { useTranslation } from "react-i18next";
import { getToken, apiGet, apiPatch, apiDelete } from "@/services/api";
import {
  ModalShell,
  SectionCard,
  CountPill,
  EmptyState,
  SkeletonBlock,
  FriendlyDate,
} from "../ui/ModalKit";
import { getInitials } from "../ui/modalUtils";
import { StarIcon, EmptyBoxIcon } from "../ui/ShopPageIcons";

const RATING_KEYS = [
  ["amenities", "users.rating_amenities"],
  ["communication", "users.rating_communication"],
  ["valueForMoney", "users.rating_value"],
  ["hygiene", "users.rating_hygiene"],
];

const reviewAvg = (review) => {
  const r = review?.ratings || {};
  return ((Number(r.amenities) || 0) + (Number(r.communication) || 0) + (Number(r.valueForMoney) || 0) + (Number(r.hygiene) || 0)) / 4;
};

const Stars = ({ value, size = "h-4 w-4" }) => (
  <span className="inline-flex items-center gap-0.5" aria-label={`${Number(value).toFixed(1)} / 5`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <svg
        key={n}
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`${size} ${value >= n - 0.25 ? "text-amber-400" : "text-gray-200"}`}
        fill="currentColor"
      >
        <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
      </svg>
    ))}
  </span>
);

const BreakdownBar = ({ label, value }) => {
  const v = Number(value) || 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-gray-600">{label}</span>
        <span className="font-semibold text-gray-900 tabular-nums">{v.toFixed(1)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-gray-900" style={{ width: `${Math.min(Math.max(v / 5, 0), 1) * 100}%` }} />
      </div>
    </div>
  );
};

// Simple SVG Icons
const ThumbsUpIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
  </svg>
);

const ThumbsDownIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.095c.5 0 .905-.405.905-.905 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
  </svg>
);

const ShopReviewsModal = ({ shop, onClose }) => {
  const { t } = useTranslation();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  // Edit State
  const [editingId, setEditingId] = useState(null);
  const [editSentiment, setEditSentiment] = useState(null); // 'up' or 'down'
  const [editText, setEditText] = useState("");

  useEffect(() => {
    if (shop?.id) fetchReviews();
  }, [shop]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const res = await apiGet(`/api/reviews/shop/${shop.id}`);
      setReviews(res.data || []);
    } catch (error) {
      console.error("Failed to load reviews", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm(t("users.delete_review_confirm"))) return;
    try {
      await apiDelete(`/api/reviews/${reviewId}`);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
    } catch {
      alert(t("users.delete_review_failed"));
    }
  };

  // Determine if existing review is Good or Bad based on average rating
  const getInitialSentiment = (review) => {
    const avg = (review.ratings.amenities + review.ratings.communication + review.ratings.valueForMoney + review.ratings.hygiene) / 4;
    return avg >= 3.5 ? 'up' : 'down';
  };

  const startEdit = (review) => {
    setEditingId(review._id);
    setEditSentiment(getInitialSentiment(review));
    setEditText(review.reviewDetail || "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditSentiment(null);
    setEditText("");
  };

  const handleSaveEdit = async (reviewId) => {
    try {
      // Map Sentiment back to Ratings Numbers for backend
      const ratingValue = editSentiment === 'up' ? 5 : 1;
      const newRatings = {
        amenities: ratingValue,
        communication: ratingValue,
        valueForMoney: ratingValue,
        hygiene: ratingValue
      };

      // Only send text if sentiment is Down (or if you want to allow text on Up too, remove the condition)
      // Per your requirement: "User Click Thumbs Down there will be a Reason Input Area"
      const detailToSend = editSentiment === 'down' ? editText : "";

      const payload = {
        ratings: newRatings,
        reviewDetail: detailToSend
      };
      if (!getToken()) {
        window.location.href = "/";
        return;
      }
      await apiPatch(`/api/reviews/${reviewId}`, payload);
      
      // Update local state
      setReviews((prev) =>
        prev.map((r) =>
          r._id === reviewId ? { ...r, ...payload } : r
        )
      );
      cancelEdit();
    } catch (error) {
      console.error(error);
      alert(t("users.update_review_failed"));
    }
  };

  const total = reviews.length;
  const overall = total ? reviews.reduce((sum, r) => sum + reviewAvg(r), 0) / total : 0;
  const goodCount = reviews.filter((r) => reviewAvg(r) >= 3.5).length;
  const categoryAvg = (key) =>
    total ? reviews.reduce((sum, r) => sum + (Number(r?.ratings?.[key]) || 0), 0) / total : 0;

  return (
    <ModalShell
      onClose={onClose}
      icon={<StarIcon className="h-4 w-4" />}
      title={t("users.reviews_for", { shopName: shop?.shopName })}
      subtitle={t("users.total_reviews", { count: reviews.length })}
      labelId="shop-reviews-title"
    >
      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      ) : reviews.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={<EmptyBoxIcon className="h-8 w-8" />}
            title={t("users.no_reviews_found")}
            hint={t("users.no_reviews_hint")}
          />
        </SectionCard>
      ) : (
        <div className="space-y-5">
          {/* Summary */}
          <SectionCard
            icon={<StarIcon className="h-4 w-4" />}
            title={t("users.ratings_reviews")}
            action={<CountPill>{total}</CountPill>}
          >
            <div className="grid gap-6 md:grid-cols-[200px_1fr]">
              <div className="flex flex-col items-center justify-center rounded-2xl bg-gray-50 p-4 text-center">
                <p className="text-4xl font-bold text-gray-900 tabular-nums">{overall.toFixed(1)}</p>
                <div className="mt-1"><Stars value={overall} /></div>
                <p className="mt-1 text-xs text-gray-500">{t("users.total_reviews", { count: total })}</p>
                <div className="mt-3 flex items-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                    <ThumbsUpIcon className="h-3.5 w-3.5" /> {goodCount}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-red-700 ring-1 ring-inset ring-red-600/20">
                    <ThumbsDownIcon className="h-3.5 w-3.5" /> {total - goodCount}
                  </span>
                </div>
              </div>
              <div className="space-y-3 self-center">
                {RATING_KEYS.map(([key, labelKey]) => (
                  <BreakdownBar key={key} label={t(labelKey)} value={categoryAvg(key)} />
                ))}
              </div>
            </div>
          </SectionCard>

          {/* Review cards */}
          <div className="space-y-3">
            {reviews.map((review) => {
              const isEditing = editingId === review._id;
              const avgRating = ((review.ratings.amenities + review.ratings.communication + review.ratings.valueForMoney + review.ratings.hygiene) / 4).toFixed(1);
              const isGood = avgRating >= 3.5;

              return (
                <article
                  key={review._id}
                  className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    {/* Reviewer */}
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] text-sm font-bold text-white ring-2 ring-white shadow-sm">
                        {getInitials(review.user?.fullName)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {review.user?.fullName || t("users.unknown_user")}
                        </p>
                        <FriendlyDate value={review.createdAt} inline />
                      </div>
                    </div>

                    {/* Actions (preserved) */}
                    {!isEditing && (
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(review)}
                          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 shadow-sm transition hover:bg-gray-50"
                        >
                          {t("common.edit")}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(review._id)}
                          className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20 transition hover:bg-red-100"
                        >
                          {t("common.delete")}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* --- VIEW MODE --- */}
                  {!isEditing && (
                    <div className="mt-3 border-t border-gray-100 pt-3">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Stars value={Number(avgRating)} size="h-3.5 w-3.5" />
                        <span className="text-xs font-semibold text-gray-700 tabular-nums">{avgRating}</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                            isGood
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                              : "bg-red-50 text-red-700 ring-red-600/20"
                          }`}
                        >
                          {isGood ? <ThumbsUpIcon className="h-3.5 w-3.5" /> : <ThumbsDownIcon className="h-3.5 w-3.5" />}
                          {isGood ? t("users.good") : t("users.bad")}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-gray-700">
                        {review.reviewDetail || <em className="text-gray-400">{t("users.no_written_reason")}</em>}
                      </p>
                    </div>
                  )}

                  {/* --- EDIT MODE --- */}
                  {isEditing && (
                    <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">{t("users.update_sentiment")}</p>

                      <div className="mb-4 flex gap-3">
                        <button
                          type="button"
                          onClick={() => setEditSentiment('up')}
                          className={`flex flex-1 flex-col items-center justify-center rounded-xl border-2 p-4 transition-all ${
                            editSentiment === 'up'
                              ? 'border-green-500 bg-green-50 text-green-700'
                              : 'border-gray-100 bg-white text-gray-400 hover:border-gray-200'
                          }`}
                        >
                          <ThumbsUpIcon className="mb-1 h-7 w-7" />
                          <span className="text-sm font-bold">{t("users.good")}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditSentiment('down')}
                          className={`flex flex-1 flex-col items-center justify-center rounded-xl border-2 p-4 transition-all ${
                            editSentiment === 'down'
                              ? 'border-red-500 bg-red-50 text-red-700'
                              : 'border-gray-100 bg-white text-gray-400 hover:border-gray-200'
                          }`}
                        >
                          <ThumbsDownIcon className="mb-1 h-7 w-7" />
                          <span className="text-sm font-bold">{t("users.bad")}</span>
                        </button>
                      </div>

                      {editSentiment === 'down' && (
                        <div className="mb-4">
                          <label className="mb-1 block text-xs font-medium text-gray-700">{t("users.what_went_wrong")}</label>
                          <FieldIconWrap icon={<MessageFieldIcon />} error={!!(false)} multiline><textarea
                            className="ps-10 w-full resize-none rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none focus:border-transparent focus:ring-2 focus:ring-black"
                            rows={3}
                            placeholder={t("users.negative_reason_placeholder")}
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                          /></FieldIconWrap>
                        </div>
                      )}

                      <div className="flex justify-end gap-3 border-t border-gray-200 pt-3">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
                        >
                          {t("common.cancel")}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(review._id)}
                          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                        >
                          {t("common.save_changes")}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </ModalShell>
  );
};

export default ShopReviewsModal;
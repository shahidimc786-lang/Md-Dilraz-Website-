import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { type User } from 'firebase/auth';
import { type Product, type ProductRating } from '../types/store';
import { buildProductEnquiryUrl, formatINR } from '../lib/imageUtils';
import {
  deleteProductRatingFromFirestore,
  saveProductRatingToFirestore,
  signInWithGoogle,
} from '../lib/firebase';
import { ProductVisual } from './CategoryVisual';

interface ProductDetailViewProps {
  product: Product;
  user: User | null;
  ratings: ProductRating[];
  onBack: () => void;
  onSelectCategory: (category: string) => void;
}

export function ProductDetailView({
  product,
  user,
  ratings,
  onBack,
  onSelectCategory,
}: ProductDetailViewProps) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || '');
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] || '');

  // Rating Form State
  const existingUserRating = useMemo(
    () => (user ? ratings.find((r) => r.userId === user.uid) : undefined),
    [ratings, user]
  );

  const [starValue, setStarValue] = useState<number>(5);
  const [hoverStar, setHoverStar] = useState<number>(0);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [signingInForRating, setSigningInForRating] = useState(false);
  const [deletingRating, setDeletingRating] = useState(false);
  const [ratingFeedback, setRatingFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedColor(product.colors[0] || '');
    setSelectedVariant(product.variants[0] || '');
  }, [product]);

  useEffect(() => {
    if (existingUserRating) {
      setStarValue(existingUserRating.rating);
      setReviewerName(existingUserRating.userName);
      setReviewComment(existingUserRating.comment);
    } else {
      setStarValue(5);
      setReviewerName(user?.displayName || '');
      setReviewComment('');
    }
  }, [existingUserRating, user]);

  const gallery = product.images.length > 0 ? product.images : [''];
  const activeImage = gallery[selectedImageIdx] || gallery[0] || '';

  const hasDiscount =
    !product.priceOnRequest &&
    product.price > 0 &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.price;

  const whatsappUrl = buildProductEnquiryUrl(product.name, {
    color: selectedColor || undefined,
    variant: selectedVariant || undefined,
  });

  const specEntries = Object.entries(product.specifications || {});

  const averageRating = useMemo(() => {
    if (ratings.length === 0) return 0;
    const sum = ratings.reduce((acc, r) => acc + r.rating, 0);
    return sum / ratings.length;
  }, [ratings]);

  const starCounts = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>;
    ratings.forEach((r) => {
      const s = Math.max(1, Math.min(5, Math.round(r.rating)));
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [ratings]);

  const handleSignInToRate = async () => {
    setSigningInForRating(true);
    setRatingFeedback(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setRatingFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Google sign-in cancelled.',
      });
    } finally {
      setSigningInForRating(false);
    }
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRating(true);
    setRatingFeedback(null);
    try {
      await saveProductRatingToFirestore({
        productId: product.id,
        userName: reviewerName.trim() || user?.displayName || 'Customer',
        rating: starValue,
        comment: reviewComment,
      });
      setRatingFeedback({
        type: 'success',
        text: existingUserRating
          ? 'Your rating has been updated.'
          : 'Thank you! Your rating has been submitted.',
      });
    } catch (err) {
      setRatingFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save rating.',
      });
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleDeleteMyRating = async () => {
    if (!existingUserRating) return;
    setDeletingRating(true);
    setRatingFeedback(null);
    try {
      await deleteProductRatingFromFirestore(existingUserRating.id);
      setRatingFeedback({
        type: 'success',
        text: 'Your rating has been removed.',
      });
    } catch (err) {
      setRatingFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not remove rating.',
      });
    } finally {
      setDeletingRating(false);
    }
  };

  return (
    <div className="bg-white min-h-[80vh] pb-24 md:pb-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {/* Breadcrumb Navigation */}
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-zinc-500 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 hover:text-blue-600 transition-colors cursor-pointer py-1 pr-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Catalogue</span>
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => onSelectCategory(product.category)}
            className="hover:text-blue-600 transition-colors cursor-pointer"
          >
            {product.category}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-zinc-900 font-medium truncate max-w-[220px] sm:max-w-md">
            {product.name}
          </span>
        </div>

        {/* Main 2-Column Sticky Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
            <div className="w-full aspect-[4/3] bg-zinc-100 border border-zinc-200 rounded-2xl overflow-hidden">
              <ProductVisual
                src={activeImage}
                alt={product.name}
                category={product.category}
              />
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {gallery.map((img, idx) => (
                  <button
                    key={`${img.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`aspect-[4/3] rounded-xl overflow-hidden border-2 bg-zinc-100 transition-all cursor-pointer ${
                      idx === selectedImageIdx
                        ? 'border-blue-600 ring-2 ring-blue-600/20'
                        : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <ProductVisual
                      src={img}
                      alt={`${product.name} image ${idx + 1}`}
                      category={product.category}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Purchase & Enquiry Module */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-2">
                {product.brand} · {product.category}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight leading-tight text-balance">
                {product.name}
              </h1>

              {/* Quick Rating Anchor */}
              <a
                href="#product-ratings-section"
                className="inline-flex items-center gap-2 mt-3 text-sm text-zinc-700 hover:text-blue-600 transition-colors"
              >
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        ratings.length > 0 && star <= Math.round(averageRating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-zinc-300'
                      }`}
                    />
                  ))}
                </div>
                {ratings.length > 0 ? (
                  <span className="tabular-nums font-semibold">
                    {averageRating.toFixed(1)}{' '}
                    <span className="font-normal text-zinc-500">
                      ({ratings.length}{' '}
                      {ratings.length === 1 ? 'rating' : 'ratings'})
                    </span>
                  </span>
                ) : (
                  <span className="text-zinc-500">No ratings yet · Rate now</span>
                )}
              </a>
            </div>

            {/* Price & Availability */}
            <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                {product.priceOnRequest || product.price <= 0 ? (
                  <p className="text-2xl font-extrabold text-blue-600">
                    Price on Request
                  </p>
                ) : hasDiscount ? (
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span className="text-3xl font-extrabold text-zinc-950 tabular-nums">
                      {formatINR(product.discountedPrice)}
                    </span>
                    <span className="text-base text-zinc-400 line-through tabular-nums">
                      {formatINR(product.price)}
                    </span>
                    <span className="text-xs font-semibold text-blue-600">
                      Save {formatINR(product.price - product.discountedPrice)}
                    </span>
                  </div>
                ) : (
                  <p className="text-3xl font-extrabold text-zinc-950 tabular-nums">
                    {formatINR(product.price)}
                  </p>
                )}
                {product.isSamplePrice && !product.priceOnRequest && product.price > 0 && (
                  <p className="text-xs text-zinc-500 mt-1">
                    Sample indicative price · Confirm final store rate on WhatsApp
                  </p>
                )}
              </div>

              <div>
                {product.inStock ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>In Stock</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700">
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Currently Unavailable</span>
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <h2 className="text-sm font-semibold text-zinc-950 mb-2">
                Product Overview
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 leading-relaxed whitespace-pre-line">
                {product.description || product.shortDescription}
              </p>
            </div>

            {/* Colors */}
            {product.colors.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-zinc-950 mb-2.5">
                  Available Colors:{' '}
                  <span className="font-normal text-zinc-600">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        selectedColor === color
                          ? 'bg-zinc-950 border-zinc-950 text-white'
                          : 'bg-white border-zinc-200 text-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Variants */}
            {product.variants.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-zinc-950 mb-2.5">
                  Available Variants:{' '}
                  <span className="font-normal text-zinc-600">{selectedVariant}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        selectedVariant === variant
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-zinc-200 text-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      {variant}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Desktop Primary WhatsApp CTA */}
            <div className="pt-2 space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-base font-semibold transition-colors shadow-sm"
              >
                <MessageCircle className="w-5 h-5 shrink-0" />
                <span>Chat with Owner on WhatsApp</span>
              </a>
              <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-zinc-400 shrink-0" />
                <span>
                  Opens WhatsApp with a pre-filled enquiry for you to review and send to BMZ MOBILE (+91 8677099321).
                </span>
              </p>
            </div>

            {/* Specifications Table */}
            {specEntries.length > 0 && (
              <div className="pt-4 border-t border-zinc-200">
                <h2 className="text-sm font-semibold text-zinc-950 mb-3">
                  Specifications
                </h2>
                <div className="border border-zinc-200 rounded-2xl overflow-hidden divide-y divide-zinc-200">
                  {specEntries.map(([key, value]) => (
                    <div
                      key={key}
                      className="grid grid-cols-12 px-4 py-3 text-sm bg-white even:bg-zinc-50/60"
                    >
                      <span className="col-span-5 text-zinc-500 font-medium">
                        {key}
                      </span>
                      <span className="col-span-7 text-zinc-950 font-semibold tabular-nums">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Customer Ratings & Reviews Section */}
        <section
          id="product-ratings-section"
          className="mt-14 pt-10 border-t border-zinc-200"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: Rating Summary & Breakdown */}
            <div className="lg:col-span-5 bg-zinc-50 border border-zinc-200 rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
                  Customer Feedback
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-950">
                  Ratings &amp; Reviews
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-4xl font-extrabold text-zinc-950 tabular-nums">
                  {ratings.length > 0 ? averageRating.toFixed(1) : '—'}
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          ratings.length > 0 && star <= Math.round(averageRating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-zinc-300'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                    {ratings.length === 0
                      ? 'Be the first customer to rate this item'
                      : `Based on ${ratings.length} verified ${
                          ratings.length === 1 ? 'rating' : 'ratings'
                        }`}
                  </p>
                </div>
              </div>

              {/* 5 to 1 Star Bars */}
              <div className="space-y-2 pt-2 border-t border-zinc-200">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = starCounts[star] || 0;
                  const pct =
                    ratings.length > 0 ? Math.round((count / ratings.length) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-3 text-xs">
                      <span className="w-8 font-semibold text-zinc-700 tabular-nums">
                        {star} ★
                      </span>
                      <div className="flex-1 h-2 bg-zinc-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-zinc-500 tabular-nums">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Submit Rating Form + Reviews List */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
                <h3 className="font-display text-base sm:text-lg font-bold text-zinc-950 mb-1">
                  {existingUserRating ? 'Update Your Rating' : 'Rate This Product'}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-500 mb-4">
                  Share your experience with this accessory to help other BMZ MOBILE customers.
                </p>

                {ratingFeedback && (
                  <div
                    className={`mb-4 p-3 rounded-xl border text-xs font-medium ${
                      ratingFeedback.type === 'success'
                        ? 'bg-blue-50 border-blue-200 text-blue-900'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {ratingFeedback.text}
                  </div>
                )}

                {!user ? (
                  <button
                    type="button"
                    onClick={handleSignInToRate}
                    disabled={signingInForRating}
                    className="h-11 px-5 rounded-xl bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {signingInForRating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    )}
                    <span>
                      {signingInForRating
                        ? 'Signing in...'
                        : 'Sign in with Google to Rate'}
                    </span>
                  </button>
                ) : (
                  <form onSubmit={handleSubmitRating} className="space-y-4">
                    {/* Interactive Star Picker */}
                    <div>
                      <p className="text-xs font-semibold text-zinc-700 mb-2">
                        Your Rating ({hoverStar || starValue} / 5)
                      </p>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const active = star <= (hoverStar || starValue);
                          return (
                            <button
                              key={star}
                              type="button"
                              aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                              onMouseEnter={() => setHoverStar(star)}
                              onMouseLeave={() => setHoverStar(0)}
                              onClick={() => setStarValue(star)}
                              className="w-11 h-11 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-amber-50 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  active
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-zinc-300'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        placeholder="Enter your name"
                        className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                        Review Comment (Optional)
                      </label>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="How is the build quality, charging speed, or sound?"
                        className="w-full p-3.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        disabled={submittingRating}
                        className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        {submittingRating && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>
                          {existingUserRating ? 'Update Rating' : 'Submit Rating'}
                        </span>
                      </button>

                      {existingUserRating && (
                        <button
                          type="button"
                          onClick={handleDeleteMyRating}
                          disabled={deletingRating}
                          className="h-11 px-4 rounded-xl border border-zinc-200 hover:bg-red-50 hover:border-red-200 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove Rating</span>
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>

              {/* Submitted Reviews List */}
              {ratings.length > 0 && (
                <div className="space-y-3">
                  {ratings.map((item) => (
                    <div
                      key={item.id}
                      className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-semibold text-zinc-950 truncate">
                            {item.userName}
                          </span>
                          <span aria-hidden="true" className="text-zinc-300">
                            ·
                          </span>
                          <span className="text-xs text-zinc-500 tabular-nums shrink-0">
                            {new Date(item.updatedAtMs).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                star <= item.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-zinc-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {item.comment && (
                        <p className="text-sm text-zinc-700 leading-relaxed">
                          {item.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Compact Sticky Mobile Bottom Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-zinc-200 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-zinc-500 truncate">{product.name}</p>
          <p className="text-sm font-bold text-zinc-950 tabular-nums">
            {product.priceOnRequest || product.price <= 0
              ? 'Price on Request'
              : hasDiscount
              ? formatINR(product.discountedPrice)
              : formatINR(product.price)}
          </p>
        </div>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Enquire Now</span>
        </a>
      </div>
    </div>
  );
}

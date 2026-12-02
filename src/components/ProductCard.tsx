import React from 'react';
import { ArrowUpRight, CheckCircle2, MessageCircle, Star, XCircle } from 'lucide-react';
import { type Product, type RatingSummary } from '../types/store';
import { buildProductEnquiryUrl, formatINR } from '../lib/imageUtils';
import { ProductVisual } from './CategoryVisual';

interface ProductCardProps {
  product: Product;
  ratingSummary?: RatingSummary;
  onSelectProduct: (product: Product) => void;
}

export function ProductCard({
  product,
  ratingSummary,
  onSelectProduct,
}: ProductCardProps) {
  const hasDiscount =
    !product.priceOnRequest &&
    product.price > 0 &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.price;

  const whatsappHref = buildProductEnquiryUrl(product.name);
  const hasRatings = Boolean(ratingSummary && ratingSummary.count > 0);

  return (
    <article className="group bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image Frame */}
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        className="relative w-full aspect-[4/3] bg-zinc-100 overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <ProductVisual
          src={product.images[0]}
          alt={product.name}
          category={product.category}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          {/* Unboxed clean metadata (Zero-Pill Rule) */}
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 mb-1.5 truncate">
            <span className="font-medium text-zinc-700 truncate">{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.category}</span>
          </div>

          <h3 className="font-display text-base font-semibold text-zinc-950 leading-snug line-clamp-2 mb-1.5">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-left hover:text-blue-600 transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          <p className="text-sm text-zinc-600 line-clamp-2 leading-relaxed mb-2.5">
            {product.shortDescription}
          </p>

          {/* Real Customer Rating Row */}
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <Star
              className={`w-3.5 h-3.5 shrink-0 ${
                hasRatings
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-zinc-300'
              }`}
            />
            {hasRatings && ratingSummary ? (
              <span className="tabular-nums font-medium text-zinc-800">
                {ratingSummary.average.toFixed(1)}{' '}
                <span className="text-zinc-500 font-normal">
                  ({ratingSummary.count}{' '}
                  {ratingSummary.count === 1 ? 'rating' : 'ratings'})
                </span>
              </span>
            ) : (
              <span className="text-zinc-500">Rate this product</span>
            )}
          </button>
        </div>

        <div className="space-y-3 pt-2 border-t border-zinc-100">
          {/* Price + Availability Row */}
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <div className="flex items-baseline gap-2 flex-wrap">
              {product.priceOnRequest || product.price <= 0 ? (
                <span className="text-base font-bold text-blue-600">
                  Price on Request
                </span>
              ) : hasDiscount ? (
                <>
                  <span className="text-lg font-bold text-zinc-950 tabular-nums">
                    {formatINR(product.discountedPrice)}
                  </span>
                  <span className="text-xs text-zinc-400 line-through tabular-nums">
                    {formatINR(product.price)}
                  </span>
                </>
              ) : (
                <span className="text-lg font-bold text-zinc-950 tabular-nums">
                  {formatINR(product.price)}
                </span>
              )}
              {product.isSamplePrice && !product.priceOnRequest && product.price > 0 && (
                <span className="text-[11px] text-zinc-500">Sample Price</span>
              )}
            </div>

            <div className="flex items-center gap-1 text-xs font-medium shrink-0">
              {product.inStock ? (
                <span className="inline-flex items-center gap-1 text-zinc-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>In Stock</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-red-700">
                  <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span>Currently Unavailable</span>
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-900 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>View Details</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </button>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-zinc-950 hover:bg-blue-600 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

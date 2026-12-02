import React, { useMemo } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  type PriceRangeOption,
  type Product,
  type RatingSummary,
  type SortOption,
} from '../types/store';
import { getEffectivePrice } from '../lib/imageUtils';
import { ProductCard } from './ProductCard';

interface CatalogueViewProps {
  products: Product[];
  ratingMap: Record<string, RatingSummary>;
  searchQuery: string;
  selectedCategory: string;
  selectedBrand: string;
  priceRange: PriceRangeOption;
  onlyAvailable: boolean;
  offerOnly: boolean;
  sortBy: SortOption;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onBrandChange: (brand: string) => void;
  onPriceRangeChange: (range: PriceRangeOption) => void;
  onOnlyAvailableChange: (val: boolean) => void;
  onOfferOnlyChange: (val: boolean) => void;
  onSortChange: (sort: SortOption) => void;
  onResetFilters: () => void;
  onSelectProduct: (product: Product) => void;
}

export function CatalogueView({
  products,
  ratingMap,
  searchQuery,
  selectedCategory,
  selectedBrand,
  priceRange,
  onlyAvailable,
  offerOnly,
  sortBy,
  onSearchChange,
  onCategoryChange,
  onBrandChange,
  onPriceRangeChange,
  onOnlyAvailableChange,
  onOfferOnlyChange,
  onSortChange,
  onResetFilters,
  onSelectProduct,
}: CatalogueViewProps) {
  const brands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.brand.trim()) set.add(p.brand.trim());
    });
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.shortDescription.toLowerCase().includes(q)
      ) {
        return false;
      }

      if (selectedCategory !== 'All' && p.category !== selectedCategory) {
        return false;
      }

      if (selectedBrand !== 'All' && p.brand !== selectedBrand) {
        return false;
      }

      if (onlyAvailable && !p.inStock) {
        return false;
      }

      if (offerOnly) {
        const hasDiscount =
          !p.priceOnRequest && p.discountedPrice > 0 && p.discountedPrice < p.price;
        if (!p.isSpecialOffer && !hasDiscount) return false;
      }

      const effective = getEffectivePrice(p);
      if (priceRange === 'on-request') {
        if (!p.priceOnRequest && p.price > 0) return false;
      } else if (priceRange === 'under-500') {
        if (effective <= 0 || effective >= 500) return false;
      } else if (priceRange === '500-1500') {
        if (effective < 500 || effective > 1500) return false;
      } else if (priceRange === '1500-3000') {
        if (effective <= 1500 || effective > 3000) return false;
      } else if (priceRange === 'above-3000') {
        if (effective <= 3000) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') {
        const pa = getEffectivePrice(a) || Number.MAX_SAFE_INTEGER;
        const pb = getEffectivePrice(b) || Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      if (sortBy === 'price-desc') {
        const pa = getEffectivePrice(a);
        const pb = getEffectivePrice(b);
        return pb - pa;
      }
      if (sortBy === 'rating-desc') {
        const ra = ratingMap[a.id]?.average || 0;
        const rb = ratingMap[b.id]?.average || 0;
        if (rb !== ra) return rb - ra;
        return (ratingMap[b.id]?.count || 0) - (ratingMap[a.id]?.count || 0);
      }
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });
  }, [
    products,
    ratingMap,
    searchQuery,
    selectedCategory,
    selectedBrand,
    onlyAvailable,
    offerOnly,
    priceRange,
    sortBy,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedBrand !== 'All' ||
    priceRange !== 'all' ||
    onlyAvailable ||
    offerOnly;

  return (
    <section className="bg-zinc-50 min-h-[75vh] py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
              BMZ MOBILE Inventory
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
              {offerOnly ? 'Special Offers & Deals' : 'Mobile Accessories Catalogue'}
            </h1>
          </div>
          <p className="text-sm text-zinc-600 tabular-nums">
            Showing <span className="font-semibold text-zinc-950">{filteredProducts.length}</span>{' '}
            {filteredProducts.length === 1 ? 'product' : 'products'}
          </p>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search */}
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search by product name or category..."
                aria-label="Search products"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-zinc-50 border border-zinc-200 text-sm text-zinc-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Category */}
            <div className="md:col-span-3">
              <select
                value={selectedCategory}
                onChange={(e) => onCategoryChange(e.target.value)}
                aria-label="Filter by product category"
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm text-zinc-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="All">All Categories (20)</option>
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Brand */}
            <div className="md:col-span-2">
              <select
                value={selectedBrand}
                onChange={(e) => onBrandChange(e.target.value)}
                aria-label="Filter by brand"
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm text-zinc-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand === 'All' ? 'All Brands' : brand}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div className="md:col-span-3">
              <select
                value={priceRange}
                onChange={(e) => onPriceRangeChange(e.target.value as PriceRangeOption)}
                aria-label="Filter by price range"
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm text-zinc-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="all">All Prices</option>
                <option value="under-500">Under ₹500</option>
                <option value="500-1500">₹500 – ₹1,500</option>
                <option value="1500-3000">₹1,500 – ₹3,000</option>
                <option value="above-3000">Above ₹3,000</option>
                <option value="on-request">Price on Request</option>
              </select>
            </div>
          </div>

          {/* Secondary Filter Controls & Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-100">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOnlyAvailableChange(!onlyAvailable)}
                className={`h-10 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  onlyAvailable
                    ? 'bg-zinc-950 border-zinc-950 text-white'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                In Stock Only
              </button>

              <button
                type="button"
                onClick={() => onOfferOnlyChange(!offerOnly)}
                className={`h-10 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  offerOnly
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                Special Offers
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-semibold text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-zinc-400 shrink-0" />
              <label htmlFor="sort-select" className="text-xs font-medium text-zinc-600 whitespace-nowrap">
                Sort by:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="h-10 px-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="newest">Newest Products</option>
                <option value="rating-desc">Highest Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid or Empty State */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-xl bg-zinc-100 text-zinc-600 flex items-center justify-center mx-auto mb-4">
              <Filter className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-zinc-950 mb-1.5">
              No matching accessories found
            </h2>
            <p className="text-sm text-zinc-600 mb-6">
              Try adjusting your search keywords, category, or price filter. You can also ask the BMZ MOBILE owners directly on WhatsApp.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                ratingSummary={ratingMap[product.id]}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

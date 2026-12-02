import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Store,
  UserCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  PRODUCT_CATEGORIES,
  SHOP_INFO,
  type Banner,
  type PageView,
  type Product,
  type RatingSummary,
  type StoreSettings,
} from '../types/store';
import { buildWhatsAppUrl } from '../lib/imageUtils';
import { GENERATED_IMAGES } from '../data/starterData';
import { ProductVisual, getVisualForCategory } from './CategoryVisual';
import { ProductCard } from './ProductCard';

interface HomeViewProps {
  products: Product[];
  banners: Banner[];
  storeSettings: StoreSettings;
  ratingMap: Record<string, RatingSummary>;
  onNavigate: (
    view: PageView,
    options?: { category?: string; searchQuery?: string; offerOnly?: boolean }
  ) => void;
  onSelectProduct: (product: Product) => void;
}

export function HomeView({
  products,
  banners,
  storeSettings,
  ratingMap,
  onNavigate,
  onSelectProduct,
}: HomeViewProps) {
  const [heroSearch, setHeroSearch] = useState('');
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);

  const activeBanners = banners.filter((b) => b.active);
  const currentBanner =
    activeBanners.length > 0
      ? activeBanners[activeBannerIdx % activeBanners.length]
      : null;

  const bestSellers = products
    .filter((p) => p.isBestSeller || p.isFeatured)
    .slice(0, 6);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 6);
  const specialOffers = products
    .filter(
      (p) =>
        p.isSpecialOffer ||
        (!p.priceOnRequest && p.discountedPrice > 0 && p.discountedPrice < p.price)
    )
    .slice(0, 6);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('catalogue', {
      category: 'All',
      searchQuery: heroSearch.trim(),
    });
  };

  return (
    <div>
      {/* Search Bar Strip */}
      <div className="bg-zinc-50 border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 max-w-xl flex items-center gap-2"
            role="search"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search cables, fast chargers, earbuds, covers..."
                aria-label="Search products by name or category"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-zinc-200 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>

          {storeSettings.announcementText && (
            <p className="text-xs sm:text-sm text-zinc-600 truncate">
              {storeSettings.announcementText}
            </p>
          )}
        </div>
      </div>

      {/* Hero Section */}
      <section className="bg-white border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Hero Copy */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-semibold tracking-wider uppercase text-blue-600 mb-3">
                {storeSettings.shopName} · {SHOP_INFO.country}
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-zinc-950 leading-[1.1] text-balance mb-4">
                {currentBanner?.title || 'Welcome to BMZ MOBILE'}
              </h1>

              <p className="text-lg sm:text-xl text-zinc-600 leading-relaxed max-w-xl mb-4">
                {currentBanner?.subtitle || 'Your One-Stop Shop for Mobile Accessories'}
              </p>

              <a
                href="#contact-section"
                className="inline-flex items-start gap-2 text-sm text-zinc-700 hover:text-blue-600 transition-colors mb-7 max-w-xl"
              >
                <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-snug">
                  {storeSettings.addressPlaceholder}
                </span>
              </a>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('catalogue', {
                      category: currentBanner?.targetCategory || 'All',
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                >
                  <span>{currentBanner?.ctaText || 'Explore Products'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <a
                  href={buildWhatsAppUrl(
                    'Hello BMZ MOBILE, I would like to know more about your mobile accessories.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Chat with Owner</span>
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-zinc-200 grid grid-cols-3 gap-4 text-xs sm:text-sm">
                <div>
                  <p className="font-semibold text-zinc-950">20+ Categories</p>
                  <p className="text-zinc-500 mt-0.5">Cables to TWS</p>
                </div>
                <div>
                  <p className="font-semibold text-zinc-950">Direct WhatsApp</p>
                  <p className="text-zinc-500 mt-0.5">Instant owner reply</p>
                </div>
                <div>
                  <p className="font-semibold text-zinc-950">INR Pricing</p>
                  <p className="text-zinc-500 mt-0.5">Transparent quotes</p>
                </div>
              </div>
            </motion.div>

            {/* Hero Showcase Media */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200 min-h-[260px] sm:min-h-[340px]"
            >
              <img
                src={currentBanner?.imageUrl || GENERATED_IMAGES.hero}
                alt="BMZ MOBILE featured mobile accessories collection"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
              {activeBanners.length > 1 && (
                <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-zinc-950/75 backdrop-blur-sm p-1 rounded-xl">
                  <button
                    type="button"
                    aria-label="Previous banner"
                    onClick={() =>
                      setActiveBannerIdx(
                        (prev) => (prev - 1 + activeBanners.length) % activeBanners.length
                      )
                    }
                    className="w-9 h-9 rounded-lg text-white hover:bg-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-white px-2 tabular-nums">
                    {(activeBannerIdx % activeBanners.length) + 1} / {activeBanners.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next banner"
                    onClick={() =>
                      setActiveBannerIdx((prev) => (prev + 1) % activeBanners.length)
                    }
                    className="w-9 h-9 rounded-lg text-white hover:bg-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Popular Categories (All 20 Accessory Categories) */}
      <section id="categories-section" className="bg-zinc-50 border-b border-zinc-200 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1.5">
                Accessory Catalogue
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
                Popular Categories
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('catalogue', { category: 'All' })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
            >
              <span>Browse All Products</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {PRODUCT_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => onNavigate('catalogue', { category })}
                className="group bg-white border border-zinc-200 rounded-2xl overflow-hidden text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-blue-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 flex flex-col"
              >
                <div className="w-full aspect-[4/3] bg-zinc-100 overflow-hidden">
                  <ProductVisual
                    src={getVisualForCategory(category)}
                    alt={category}
                    category={category}
                    className="transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-3 flex-1 flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-zinc-900 group-hover:text-blue-600 transition-colors leading-snug line-clamp-2">
                    {category}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-blue-600 shrink-0" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Best Selling Products */}
      <section className="bg-white border-b border-zinc-200 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1.5">
                Customer Favorites
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
                Best Selling Products
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('catalogue', { category: 'All' })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 hover:text-blue-600 whitespace-nowrap cursor-pointer"
            >
              <span>View Full Catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bestSellers.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                ratingSummary={ratingMap[product.id]}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="bg-zinc-50 border-b border-zinc-200 py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1.5">
                  Fresh In Store
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
                  New Arrivals
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('catalogue', { category: 'All' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 hover:text-blue-600 whitespace-nowrap cursor-pointer"
              >
                <span>See All New Stock</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {newArrivals.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  ratingSummary={ratingMap[product.id]}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Special Offers */}
      {specialOffers.length > 0 && (
        <section id="offers-section" className="bg-white border-b border-zinc-200 py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-zinc-950 text-white rounded-2xl p-6 sm:p-8 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-1.5">
                  Value Deals
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Special Offers
                </h2>
                <p className="text-sm sm:text-base text-zinc-300 mt-1.5 max-w-xl">
                  Discounted accessories and bundle pricing from BMZ MOBILE. Ask on WhatsApp for bulk or combo rates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('catalogue', { category: 'All', offerOnly: true })}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View All Offers</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {specialOffers.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  ratingSummary={ratingMap[product.id]}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* About Us & Contact Sections */}
      <section id="about-section" className="bg-zinc-50 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* About Us */}
          <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-2">
                About Us
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight mb-4">
                {storeSettings.shopName}
              </h2>
              <p className="text-base text-zinc-700 leading-relaxed mb-6">
                {SHOP_INFO.aboutDescription}
              </p>
            </div>

            <div className="pt-6 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <UserCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-zinc-500">Shop Owners</p>
                  <p className="text-sm font-semibold text-zinc-950">
                    {storeSettings.owners}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-zinc-500">Customer Enquiry</p>
                  <p className="text-sm font-semibold text-zinc-950">
                    Direct Owner WhatsApp Support
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Section */}
          <div
            id="contact-section"
            className="lg:col-span-6 bg-zinc-950 text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2">
                Contact & Store Visit
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-6">
                Connect with {storeSettings.shopName}
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Store className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-zinc-400 text-xs">Shop Name & Owners</p>
                    <p className="font-semibold text-white">
                      {storeSettings.shopName} · {storeSettings.owners}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-zinc-400 text-xs">WhatsApp & Contact Number</p>
                    <a
                      href={buildWhatsAppUrl(
                        'Hello BMZ MOBILE, I have an enquiry.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-white hover:text-blue-400 transition-colors tabular-nums"
                    >
                      {storeSettings.whatsappNumber}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-zinc-400 text-xs">Business Hours</p>
                    <p className="text-zinc-200">{storeSettings.businessHours}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-zinc-400 text-xs">Shop Address</p>
                    <p className="font-semibold text-white leading-relaxed">
                      {storeSettings.addressPlaceholder}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-zinc-800 flex flex-wrap gap-3">
              <a
                href={buildWhatsAppUrl(
                  'Hello BMZ MOBILE, I would like to enquire about product price and availability.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Chat with Owner on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  subscribeBanners,
  subscribeProductRatings,
  subscribeProducts,
  subscribeStoreSettings,
} from './lib/firebase';
import {
  DEFAULT_STORE_SETTINGS,
  STARTER_BANNERS,
  STARTER_PRODUCTS,
} from './data/starterData';
import {
  type Banner,
  type PageView,
  type PriceRangeOption,
  type Product,
  type ProductRating,
  type RatingSummary,
  type SortOption,
  type StoreSettings,
} from './types/store';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { CatalogueView } from './components/CatalogueView';
import { ProductDetailView } from './components/ProductDetailView';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';

function StorefrontApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [cloudProductCount, setCloudProductCount] = useState(0);
  const [cloudBanners, setCloudBanners] = useState<Banner[]>([]);
  const [productRatings, setProductRatings] = useState<ProductRating[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [currentView, setCurrentView] = useState<PageView>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  // Catalogue Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [priceRange, setPriceRange] = useState<PriceRangeOption>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [offerOnly, setOfferOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });

    const unsubProducts = subscribeProducts((list, count) => {
      setCloudProducts(list);
      setCloudProductCount(count);
    });

    const unsubBanners = subscribeBanners((list) => {
      setCloudBanners(list);
    });

    const unsubRatings = subscribeProductRatings((list) => {
      setProductRatings(list);
    });

    const unsubSettings = subscribeStoreSettings((settings) => {
      if (settings) {
        setStoreSettings(settings);
      }
    });

    return () => {
      unsubAuth();
      unsubProducts();
      unsubBanners();
      unsubRatings();
      unsubSettings();
    };
  }, []);

  // Support deep link to #admin
  useEffect(() => {
    if (window.location.hash === '#admin') {
      setCurrentView('admin');
    }
  }, []);

  const ratingMap = useMemo(() => {
    const acc: Record<string, { sum: number; count: number }> = {};
    productRatings.forEach((r) => {
      if (!acc[r.productId]) {
        acc[r.productId] = { sum: 0, count: 0 };
      }
      acc[r.productId].sum += r.rating;
      acc[r.productId].count += 1;
    });
    const result: Record<string, RatingSummary> = {};
    Object.entries(acc).forEach(([pid, stats]) => {
      result[pid] = {
        average: stats.count > 0 ? stats.sum / stats.count : 0,
        count: stats.count,
      };
    });
    return result;
  }, [productRatings]);

  const activeProducts =
    cloudProductCount > 0 ? cloudProducts : STARTER_PRODUCTS;
  const activeBanners =
    cloudBanners.length > 0 ? cloudBanners : STARTER_BANNERS;

  const selectedProduct =
    activeProducts.find((p) => p.id === selectedProductId) || null;

  const selectedProductRatings = useMemo(
    () =>
      selectedProduct
        ? productRatings.filter((r) => r.productId === selectedProduct.id)
        : [],
    [productRatings, selectedProduct]
  );

  const handleNavigate = (
    view: PageView,
    options?: {
      category?: string;
      searchQuery?: string;
      anchor?: string;
      offerOnly?: boolean;
    }
  ) => {
    if (view === 'catalogue') {
      setSelectedCategory(options?.category ?? 'All');
      if (options?.searchQuery !== undefined) {
        setSearchQuery(options.searchQuery);
      }
      setOfferOnly(Boolean(options?.offerOnly));
      setCurrentView('catalogue');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (view === 'admin') {
      setCurrentView('admin');
      window.location.hash = 'admin';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (window.location.hash === '#admin') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    setCurrentView(view);
    if (options?.anchor) {
      window.setTimeout(() => {
        const el = document.getElementById(options.anchor!);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
    setCurrentView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedBrand('All');
    setPriceRange('all');
    setOnlyAvailable(false);
    setOfferOnly(false);
    setSortBy('newest');
  };

  if (currentView === 'admin') {
    return (
      <AdminDashboard
        user={user}
        authLoading={authLoading}
        products={activeProducts}
        cloudProductCount={cloudProductCount}
        banners={activeBanners}
        ratings={productRatings}
        storeSettings={storeSettings}
        onExitAdmin={() => handleNavigate('home')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-950">
      <Navbar currentView={currentView} onNavigate={handleNavigate} />

      <main className="flex-1">
        {currentView === 'home' && (
          <HomeView
            products={activeProducts}
            banners={activeBanners}
            storeSettings={storeSettings}
            ratingMap={ratingMap}
            onNavigate={handleNavigate}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {currentView === 'catalogue' && (
          <CatalogueView
            products={activeProducts}
            ratingMap={ratingMap}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            selectedBrand={selectedBrand}
            priceRange={priceRange}
            onlyAvailable={onlyAvailable}
            offerOnly={offerOnly}
            sortBy={sortBy}
            onSearchChange={setSearchQuery}
            onCategoryChange={setSelectedCategory}
            onBrandChange={setSelectedBrand}
            onPriceRangeChange={setPriceRange}
            onOnlyAvailableChange={setOnlyAvailable}
            onOfferOnlyChange={setOfferOnly}
            onSortChange={setSortBy}
            onResetFilters={handleResetFilters}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {currentView === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            user={user}
            ratings={selectedProductRatings}
            onBack={() => setCurrentView('catalogue')}
            onSelectCategory={(cat) =>
              handleNavigate('catalogue', { category: cat })
            }
          />
        )}

        {currentView === 'product' && !selectedProduct && (
          <div className="max-w-xl mx-auto px-6 py-20 text-center">
            <h1 className="font-display text-xl font-bold text-zinc-950 mb-2">
              Product Not Found
            </h1>
            <p className="text-sm text-zinc-600 mb-6">
              This accessory may have been removed or updated by the store owner.
            </p>
            <button
              type="button"
              onClick={() => handleNavigate('catalogue', { category: 'All' })}
              className="px-5 py-2.5 rounded-xl bg-zinc-950 text-white text-sm font-semibold cursor-pointer"
            >
              Browse All Products
            </button>
          </div>
        )}
      </main>

      <Footer storeSettings={storeSettings} onNavigate={handleNavigate} />
      <FloatingWhatsApp offsetBottom={currentView === 'product'} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Database,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  LogOut,
  Package,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { type User } from 'firebase/auth';
import {
  PRODUCT_CATEGORIES,
  SHOP_INFO,
  type AdminEmailRecord,
  type Banner,
  type Product,
  type ProductRating,
  type StoreSettings,
} from '../types/store';
import {
  addAdminEmailToFirestore,
  checkIsAdminUser,
  deleteBannerFromFirestore,
  deleteProductFromFirestore,
  deleteProductRatingFromFirestore,
  listAdminEmails,
  quickUpdateProductFlags,
  removeAdminEmailFromFirestore,
  saveBannerToFirestore,
  saveProductToFirestore,
  saveStoreSettingsToFirestore,
  seedStarterProductsToFirestore,
  signInWithGoogle,
  signOutAdmin,
} from '../lib/firebase';
import { compressImageFile, formatINR } from '../lib/imageUtils';
import {
  DEFAULT_STORE_SETTINGS,
  GENERATED_IMAGES,
  STARTER_BANNERS,
  STARTER_PRODUCTS,
} from '../data/starterData';
import { ProductVisual } from './CategoryVisual';
import firebaseConfig from '../../firebase-applet-config.json';

interface AdminDashboardProps {
  user: User | null;
  authLoading: boolean;
  products: Product[];
  cloudProductCount: number;
  banners: Banner[];
  ratings: ProductRating[];
  storeSettings: StoreSettings;
  onExitAdmin: () => void;
}

type AdminTab = 'products' | 'banners' | 'ratings' | 'settings' | 'guide';

const EMPTY_PRODUCT_DRAFT = (): Omit<Product, 'createdAtMs' | 'updatedAtMs' | 'updatedBy'> => ({
  id: `prod-${Date.now()}`,
  name: '',
  brand: '',
  category: PRODUCT_CATEGORIES[0],
  shortDescription: '',
  description: '',
  price: 0,
  discountedPrice: 0,
  priceOnRequest: false,
  isSamplePrice: false,
  inStock: true,
  isFeatured: false,
  isBestSeller: false,
  isNewArrival: true,
  isSpecialOffer: false,
  images: [],
  colors: [],
  variants: [],
  specifications: {},
});

export function AdminDashboard({
  user,
  authLoading,
  products,
  cloudProductCount,
  banners,
  ratings,
  storeSettings,
  onExitAdmin,
}: AdminDashboardProps) {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Products Tab state
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProduct, setEditingProduct] = useState<Omit<
    Product,
    'createdAtMs' | 'updatedAtMs' | 'updatedBy'
  > | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(true);
  const [colorsInput, setColorsInput] = useState('');
  const [variantsInput, setVariantsInput] = useState('');
  const [specRows, setSpecRows] = useState<{ key: string; value: string }[]>([]);
  const [urlImageInput, setUrlImageInput] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seedingCloud, setSeedingCloud] = useState(false);

  // Banners Tab state
  const [editingBanner, setEditingBanner] = useState<Omit<Banner, 'createdAtMs'> | null>(
    null
  );
  const [isNewBanner, setIsNewBanner] = useState(true);
  const [savingBanner, setSavingBanner] = useState(false);

  // Settings & Team Tab state
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [adminList, setAdminList] = useState<AdminEmailRecord[]>([]);
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [savingAdminEmail, setSavingAdminEmail] = useState(false);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const bannerPhotoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setIsAdmin(null);
      return;
    }
    setIsAdmin(null);
    void checkIsAdminUser(user).then((ok) => {
      if (active) {
        setIsAdmin(ok);
        if (ok) {
          void listAdminEmails()
            .then((list) => {
              if (active) setAdminList(list);
            })
            .catch(() => {
              // ignore list error during bootstrap
            });
        }
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In could not complete.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const openNewProductForm = () => {
    const draft = EMPTY_PRODUCT_DRAFT();
    setEditingProduct(draft);
    setIsNewProduct(true);
    setColorsInput('');
    setVariantsInput('');
    setSpecRows([{ key: '', value: '' }]);
    setUrlImageInput('');
  };

  const openEditProductForm = (product: Product) => {
    setEditingProduct({
      id: product.id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      shortDescription: product.shortDescription,
      description: product.description,
      price: product.price,
      discountedPrice: product.discountedPrice,
      priceOnRequest: product.priceOnRequest,
      isSamplePrice: product.isSamplePrice,
      inStock: product.inStock,
      isFeatured: product.isFeatured,
      isBestSeller: product.isBestSeller,
      isNewArrival: product.isNewArrival,
      isSpecialOffer: product.isSpecialOffer,
      images: [...product.images],
      colors: [...product.colors],
      variants: [...product.variants],
      specifications: { ...product.specifications },
    });
    setIsNewProduct(false);
    setColorsInput(product.colors.join(', '));
    setVariantsInput(product.variants.join(', '));
    const entries = Object.entries(product.specifications || {});
    setSpecRows(
      entries.length > 0
        ? entries.map(([key, value]) => ({ key, value }))
        : [{ key: '', value: '' }]
    );
    setUrlImageInput('');
  };

  const handleProductPhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !editingProduct) return;
    const remainingSlots = 4 - editingProduct.images.length;
    if (remainingSlots <= 0) {
      showToast('error', 'Maximum 4 images per product. Remove an image first.');
      return;
    }

    setUploadingPhoto(true);
    try {
      const selected = Array.from(files).slice(0, remainingSlots);
      const compressedList: string[] = [];
      for (const file of selected) {
        const compressed = await compressImageFile(file);
        compressedList.push(compressed);
      }
      setEditingProduct((prev) =>
        prev ? { ...prev, images: [...prev.images, ...compressedList].slice(0, 4) } : null
      );
      showToast('success', `${compressedList.length} photo(s) ready to save.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to process selected image.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAddImageUrl = () => {
    if (!editingProduct) return;
    const trimmed = urlImageInput.trim();
    if (!trimmed) return;
    if (editingProduct.images.length >= 4) {
      showToast('error', 'Maximum 4 images per product.');
      return;
    }
    setEditingProduct({
      ...editingProduct,
      images: [...editingProduct.images, trimmed],
    });
    setUrlImageInput('');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name.trim() || !editingProduct.brand.trim()) {
      showToast('error', 'Product name and brand are required.');
      return;
    }

    setSavingProduct(true);
    try {
      const colors = colorsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const variants = variantsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const specifications: Record<string, string> = {};
      specRows.forEach((row) => {
        if (row.key.trim() && row.value.trim()) {
          specifications[row.key.trim()] = row.value.trim();
        }
      });

      const isEditingStarterOnly =
        cloudProductCount === 0 &&
        STARTER_PRODUCTS.some((sp) => sp.id === editingProduct.id);

      await saveProductToFirestore(
        {
          ...editingProduct,
          colors,
          variants,
          specifications,
        },
        isNewProduct || isEditingStarterOnly
      );

      setEditingProduct(null);
      showToast('success', 'Product saved to live storefront.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Could not save product.'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickFlagToggle = async (
    product: Product,
    field: 'inStock' | 'isFeatured' | 'isBestSeller' | 'isNewArrival' | 'isSpecialOffer'
  ) => {
    if (cloudProductCount === 0) {
      showToast(
        'error',
        'Please tap "Import Starter Products to Cloud" first so starter items can be toggled live.'
      );
      return;
    }
    try {
      await quickUpdateProductFlags(product.id, { [field]: !product[field] });
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to update product status.'
      );
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (cloudProductCount === 0) {
      showToast('error', 'Import starter products to cloud before managing them.');
      return;
    }
    try {
      await deleteProductFromFirestore(productId);
      setConfirmDeleteId(null);
      showToast('success', 'Product deleted from store.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Could not delete product.'
      );
    }
  };

  const handleSeedCloud = async () => {
    setSeedingCloud(true);
    try {
      await seedStarterProductsToFirestore(
        STARTER_PRODUCTS,
        STARTER_BANNERS,
        DEFAULT_STORE_SETTINGS
      );
      showToast(
        'success',
        'Starter products, hero banner, and shop settings published to Firestore!'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to import starter catalogue.'
      );
    } finally {
      setSeedingCloud(false);
    }
  };

  const handleBannerPhotoUpload = async (files: FileList | null) => {
    if (!files || !files[0] || !editingBanner) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(files[0]);
      setEditingBanner({ ...editingBanner, imageUrl: compressed });
      showToast('success', 'Banner photo ready.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner || !editingBanner.title.trim()) {
      showToast('error', 'Banner title is required.');
      return;
    }
    setSavingBanner(true);
    try {
      await saveBannerToFirestore(editingBanner, isNewBanner);
      setEditingBanner(null);
      showToast('success', 'Homepage banner saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save banner.');
    } finally {
      setSavingBanner(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettingsToFirestore(settingsDraft);
      showToast('success', 'Shop details & address updated live.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOwnerEmail.trim() || !newOwnerName.trim()) return;
    setSavingAdminEmail(true);
    try {
      await addAdminEmailToFirestore(newOwnerEmail, newOwnerName);
      const updated = await listAdminEmails();
      setAdminList(updated);
      setNewOwnerEmail('');
      setNewOwnerName('');
      showToast('success', 'Authorized owner email added.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Could not add owner email.'
      );
    } finally {
      setSavingAdminEmail(false);
    }
  };

  // --- Auth Loading Gate ---
  if (authLoading || (user && isAdmin === null)) {
    return (
      <div className="min-h-[75vh] bg-zinc-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-zinc-600 text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Verifying owner session...</span>
        </div>
      </div>
    );
  }

  // --- Unauthenticated Login Gate ---
  if (!user) {
    return (
      <div className="min-h-[80vh] bg-zinc-50 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-950 mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {SHOP_INFO.shopName}</span>
          </button>

          <div className="w-12 h-12 rounded-2xl bg-zinc-950 text-white flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6 text-blue-400" />
          </div>

          <h1 className="font-display text-2xl font-bold text-zinc-950 mb-2">
            Owner Admin Dashboard
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed mb-6">
            Sign in with an authorized BMZ MOBILE Google account to add products, upload photos from your Android phone, update prices, and manage offers.
          </p>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={authBusy}
            className="w-full h-12 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            {authBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-blue-400" />
            )}
            <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>
        </div>
      </div>
    );
  }

  // --- Unauthorized User Gate ---
  if (!isAdmin) {
    return (
      <div className="min-h-[80vh] bg-zinc-50 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-zinc-950 mb-2">
            Admin Access Restricted
          </h1>
          <p className="text-sm text-zinc-600 mb-2">
            Signed in as <span className="font-semibold text-zinc-950">{user.email}</span>.
          </p>
          <p className="text-xs text-zinc-500 mb-6 leading-relaxed">
            This Google account is not on the BMZ MOBILE owner allowlist. Please sign in with the primary shop admin account or ask an existing owner to add your email under Shop & Team.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="flex-1 h-11 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="flex-1 h-11 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-900 text-sm font-semibold cursor-pointer"
            >
              Back to Store
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredAdminProducts = products.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-zinc-50 pb-16">
      {/* Top Admin Header */}
      <div className="bg-zinc-950 text-white border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="h-10 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Storefront</span>
            </button>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight">
                {SHOP_INFO.shopName} Admin
              </h1>
              <p className="text-xs text-zinc-400 truncate max-w-[240px] sm:max-w-none">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="h-10 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 inline-flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Mobile-friendly Tab Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'products'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Products ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('banners')}
            className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'banners'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <LayoutTemplate className="w-4 h-4" />
            <span>Hero Banners</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ratings')}
            className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'ratings'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Star className="w-4 h-4" />
            <span>Ratings ({ratings.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Shop & Team</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Setup & Deploy</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {statusMessage && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            className={`p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
              statusMessage.type === 'success'
                ? 'bg-blue-50 border-blue-200 text-blue-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* TAB 1: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            {cloudProductCount === 0 && (
              <div className="bg-white border border-blue-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-zinc-950">
                    Sync Starter Catalogue to Live Cloud Database
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-600 mt-1">
                    Your store is currently displaying built-in starter sample products. Import them to Firestore in one tap so you can edit prices, upload your own photos, or delete any item from your phone.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSeedCloud}
                  disabled={seedingCloud}
                  className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {seedingCloud ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Database className="w-4 h-4" />
                  )}
                  <span>
                    {seedingCloud ? 'Importing...' : 'Import Starter Products'}
                  </span>
                </button>
              </div>
            )}

            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products to edit..."
                className="flex-1 max-w-md h-12 px-4 rounded-xl bg-white border border-zinc-200 text-sm text-zinc-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={openNewProductForm}
                className="h-12 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-5 h-5" />
                <span>Add New Product</span>
              </button>
            </div>

            {/* Product List Cards (Android-Friendly) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAdminProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-20 h-20 rounded-xl bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0">
                      <ProductVisual
                        src={product.images[0]}
                        alt={product.name}
                        category={product.category}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-zinc-500 truncate">
                        {product.brand} · {product.category}
                      </p>
                      <h3 className="font-display text-sm sm:text-base font-bold text-zinc-950 line-clamp-2 mt-0.5">
                        {product.name}
                      </h3>
                      <p className="text-sm font-semibold text-blue-600 mt-1 tabular-nums">
                        {product.priceOnRequest || product.price <= 0
                          ? 'Price on Request'
                          : product.discountedPrice > 0 &&
                            product.discountedPrice < product.price
                          ? `${formatINR(product.discountedPrice)} (MRP ${formatINR(product.price)})`
                          : formatINR(product.price)}
                      </p>
                    </div>
                  </div>

                  {/* Quick 1-Tap Merchandising Toggles */}
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-100">
                    <button
                      type="button"
                      onClick={() => void handleQuickFlagToggle(product, 'inStock')}
                      className={`h-9 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                        product.inStock
                          ? 'bg-zinc-950 border-zinc-950 text-white'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {product.inStock ? 'In Stock' : 'Unavailable'}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleQuickFlagToggle(product, 'isBestSeller')}
                      className={`h-9 px-3 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                        product.isBestSeller
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-700'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>Best Seller</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleQuickFlagToggle(product, 'isNewArrival')}
                      className={`h-9 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                        product.isNewArrival
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-700'
                      }`}
                    >
                      New Arrival
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleQuickFlagToggle(product, 'isSpecialOffer')}
                      className={`h-9 px-3 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                        product.isSpecialOffer
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-700'
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>Offer</span>
                    </button>
                  </div>

                  {/* Edit / Delete Actions */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                    {confirmDeleteId === product.id ? (
                      <>
                        <span className="text-xs text-red-700 font-medium mr-auto">
                          Delete permanently?
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-10 px-3 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(product.id)}
                          className="h-10 px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          className="h-10 px-3.5 rounded-xl border border-zinc-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-xs font-semibold text-zinc-700 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProductForm(product)}
                          className="h-10 px-4 rounded-xl bg-zinc-950 hover:bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Edit Product
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: BANNERS */}
        {activeTab === 'banners' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-950">
                  Homepage Hero Banners
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600">
                  Manage promotional hero slides displayed at the top of the BMZ MOBILE homepage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsNewBanner(true);
                  setEditingBanner({
                    id: `banner-${Date.now()}`,
                    title: 'Welcome to BMZ MOBILE',
                    subtitle: 'Your One-Stop Shop for Mobile Accessories',
                    ctaText: 'Explore Products',
                    targetCategory: '',
                    imageUrl: GENERATED_IMAGES.hero,
                    active: true,
                    sortOrder: banners.length + 1,
                  });
                }}
                className="h-11 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Banner</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {banners.map((banner) => (
                <div
                  key={banner.id}
                  className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/9] bg-zinc-100">
                    <img
                      src={banner.imageUrl || GENERATED_IMAGES.hero}
                      alt={banner.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-blue-600">
                          {banner.active ? 'Active on Homepage' : 'Hidden'} · Order #{banner.sortOrder}
                        </p>
                        <h3 className="font-display text-base font-bold text-zinc-950 mt-0.5">
                          {banner.title}
                        </h3>
                        <p className="text-xs text-zinc-600 mt-0.5">{banner.subtitle}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                      <button
                        type="button"
                        onClick={() => {
                          if (cloudProductCount === 0 && banners === STARTER_BANNERS) {
                            showToast(
                              'error',
                              'Import starter data first or add a new banner.'
                            );
                            return;
                          }
                          void deleteBannerFromFirestore(banner.id).then(() =>
                            showToast('success', 'Banner deleted.')
                          );
                        }}
                        className="h-10 px-3 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-red-700 cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewBanner(false);
                          setEditingBanner({ ...banner });
                        }}
                        className="h-10 px-4 rounded-xl bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                      >
                        Edit Banner
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: SHOP SETTINGS & OWNER TEAM */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-zinc-950">
                Shop Information & Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Shop Name
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.shopName}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, shopName: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Owners
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.owners}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, owners: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Display WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        whatsappNumber: e.target.value,
                      })
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Business Hours
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.businessHours}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        businessHours: e.target.value,
                      })
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Shop Address (Displayed in Contact & Footer)
                </label>
                <textarea
                  rows={3}
                  value={settingsDraft.addressPlaceholder}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      addressPlaceholder: e.target.value,
                    })
                  }
                  className="w-full p-3.5 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Top Strip Announcement Text
                </label>
                <input
                  type="text"
                  value={settingsDraft.announcementText}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      announcementText: e.target.value,
                    })
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="h-12 px-6 rounded-xl bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Shop Settings</span>
              </button>
            </form>

            {/* Authorized Admin Google Emails */}
            <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-950">
                  Authorized Owner Accounts
                </h2>
                <p className="text-xs text-zinc-600 mt-1">
                  Add MD DILSHAD & MD DILRAJ&apos;s Gmail addresses so they can sign in from their Android phones.
                </p>
              </div>

              <form onSubmit={handleAddAdminEmail} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newOwnerName}
                  onChange={(e) => setNewOwnerName(e.target.value)}
                  placeholder="Owner Name (e.g. MD DILSHAD)"
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={newOwnerEmail}
                    onChange={(e) => setNewOwnerEmail(e.target.value)}
                    placeholder="owner@gmail.com"
                    className="flex-1 h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={savingAdminEmail}
                    className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>
              </form>

              <div className="divide-y divide-zinc-100 border-t border-zinc-200 pt-2">
                <div className="py-3 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold text-zinc-950">Primary Admin</p>
                    <p className="text-xs text-zinc-500">{SHOP_INFO.bootstrappedAdminEmail}</p>
                  </div>
                  <span className="text-xs font-semibold text-blue-600">Built-in</span>
                </div>

                {adminList.map((item) => (
                  <div
                    key={item.email}
                    className="py-3 flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-950 truncate">{item.ownerName}</p>
                      <p className="text-xs text-zinc-500 truncate">{item.email}</p>
                    </div>
                    {item.email !== SHOP_INFO.bootstrappedAdminEmail && (
                      <button
                        type="button"
                        onClick={() =>
                          void removeAdminEmailFromFirestore(item.email).then(() => {
                            setAdminList((prev) =>
                              prev.filter((a) => a.email !== item.email)
                            );
                            showToast('success', 'Owner email removed.');
                          })
                        }
                        className="h-9 px-3 rounded-lg border border-zinc-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2B: CUSTOMER RATINGS MODERATION */}
        {activeTab === 'ratings' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-zinc-950">
                Customer Product Ratings &amp; Reviews
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600">
                View verified customer ratings submitted on BMZ MOBILE products and remove spam reviews if needed.
              </p>
            </div>

            {ratings.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center text-sm text-zinc-600">
                No customer ratings submitted yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ratings.map((item) => {
                  const matchedProduct = products.find((p) => p.id === item.productId);
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-blue-600 truncate">
                            {matchedProduct?.name || item.productId}
                          </span>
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
                        <p className="text-sm font-semibold text-zinc-950">
                          {item.userName}
                        </p>
                        {item.comment && (
                          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                            {item.comment}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-zinc-100 text-xs text-zinc-500">
                        <span className="tabular-nums">
                          {new Date(item.updatedAtMs).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void deleteProductRatingFromFirestore(item.id).then(() =>
                              showToast('success', 'Rating removed.')
                            )
                          }
                          className="h-9 px-3 rounded-lg border border-zinc-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: FIREBASE SETUP & DEPLOYMENT GUIDE */}
        {activeTab === 'guide' && (
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 max-w-4xl space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-zinc-950">
                Firebase Connection, Android Photo Guide & Deployment Instructions
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Everything you need to run BMZ MOBILE continuously across phones, tablets, and desktops.
              </p>
            </div>

            <div className="space-y-4 text-sm text-zinc-700 leading-relaxed">
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                <h3 className="font-semibold text-zinc-950 mb-1">
                  1. Active Firebase Backend Configuration
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600">
                  Your storefront is already connected to Firebase Project{' '}
                  <span className="font-mono font-semibold text-zinc-950">
                    {firebaseConfig.projectId}
                  </span>{' '}
                  (Firestore Database ID:{' '}
                  <span className="font-mono font-semibold text-zinc-950">
                    {firebaseConfig.firestoreDatabaseId}
                  </span>
                  ) with Google Authentication and hardened Firestore security rules deployed.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                <h3 className="font-semibold text-zinc-950 mb-1">
                  2. Setting Up Owner Access for MD DILSHAD & MD DILRAJ
                </h3>
                <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-zinc-600">
                  <li>Open the <strong>Shop & Team</strong> tab above.</li>
                  <li>Enter the owner&apos;s name and Google/Gmail address (for example, MD DILSHAD&apos;s phone Gmail).</li>
                  <li>On their Android phone, open the website, scroll to the footer, tap <strong>Owner Admin</strong>, and tap <strong>Sign in with Google</strong>.</li>
                  <li>All products, prices, availability switches, and banners sync in real time across devices.</li>
                </ol>
              </div>

              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                <h3 className="font-semibold text-zinc-950 mb-1">
                  3. Uploading Product Photos Directly from an Android Phone
                </h3>
                <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-zinc-600">
                  <li>Tap <strong>Add New Product</strong> or <strong>Edit Product</strong>.</li>
                  <li>Tap <strong>Take Photo (Camera)</strong> to snap a picture on the shop counter, or <strong>Choose from Gallery</strong> to pick up to 4 photos.</li>
                  <li>Photos are automatically compressed on your phone for fast loading in India and stored persistently in Firestore.</li>
                </ol>
              </div>

              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                <h3 className="font-semibold text-zinc-950 mb-1">
                  4. Publishing & Deploying Online
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 mb-2">
                  You can publish directly from AI Studio using the Share / Deploy button, or deploy the production build to Firebase Hosting / Vercel:
                </p>
                <div className="p-3 rounded-lg bg-zinc-950 text-zinc-100 font-mono text-xs overflow-x-auto space-y-1">
                  <p>npm install</p>
                  <p>npm run build</p>
                  <p>npx firebase deploy --only hosting,firestore:rules</p>
                </div>
                <p className="text-xs text-zinc-500 mt-2">
                  Remember to add your custom domain to Firebase Console → Authentication → Settings → Authorized domains if you host on a custom `.in` or `.com` domain.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PRODUCT ADD/EDIT MODAL SHEET */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-zinc-950">
                {isNewProduct ? 'Add New Product' : 'Edit Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-10 h-10 rounded-xl hover:bg-zinc-100 flex items-center justify-center text-zinc-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              className="p-5 overflow-y-auto space-y-5 flex-1"
            >
              {/* Photo Upload Section (Android Camera & Gallery) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
                    Product Images ({editingProduct.images.length}/4)
                  </label>
                  {uploadingPhoto && (
                    <span className="text-xs text-blue-600 font-medium inline-flex items-center gap-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing...
                    </span>
                  )}
                </div>

                {/* Image Previews */}
                {editingProduct.images.length > 0 && (
                  <div className="grid grid-cols-4 gap-2.5">
                    {editingProduct.images.map((img, idx) => (
                      <div
                        key={`${img.slice(0, 20)}-${idx}`}
                        className="relative aspect-square rounded-xl border border-zinc-200 bg-zinc-100 overflow-hidden"
                      >
                        <ProductVisual
                          src={img}
                          alt={`Product ${idx + 1}`}
                          category={editingProduct.category}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProduct({
                              ...editingProduct,
                              images: editingProduct.images.filter((_, i) => i !== idx),
                            })
                          }
                          aria-label="Remove image"
                          className="absolute top-1 right-1 w-7 h-7 rounded-lg bg-zinc-950/80 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const reordered = [...editingProduct.images];
                              const [picked] = reordered.splice(idx, 1);
                              reordered.unshift(picked);
                              setEditingProduct({ ...editingProduct, images: reordered });
                            }}
                            className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-zinc-950/80 text-[10px] text-white font-semibold cursor-pointer"
                          >
                            Set Main
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Android Camera + Gallery Inputs */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    void handleProductPhotoUpload(e.target.files);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleProductPhotoUpload(e.target.files);
                    e.target.value = '';
                  }}
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={uploadingPhoto || editingProduct.images.length >= 4}
                    className="h-11 px-3 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold text-zinc-900 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-blue-600" />
                    <span>Take Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={uploadingPhoto || editingProduct.images.length >= 4}
                    className="h-11 px-3 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold text-zinc-900 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-blue-600" />
                    <span>Phone Gallery</span>
                  </button>
                </div>

                {/* Optional Image URL Paste */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={urlImageInput}
                    onChange={(e) => setUrlImageInput(e.target.value)}
                    placeholder="Or paste image URL..."
                    className="flex-1 h-10 px-3 rounded-xl border border-zinc-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="h-10 px-3.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-900 cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* Basic Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    placeholder="e.g. 65W Type-C Fast Charger"
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.brand}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, brand: e.target.value })
                    }
                    placeholder="e.g. Samsung, Realme, Boat"
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Category *
                </label>
                <select
                  value={editingProduct.category}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm bg-white"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Short Description *
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.shortDescription}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      shortDescription: e.target.value,
                    })
                  }
                  placeholder="Concise 1-line description for product cards"
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Full Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  placeholder="Detailed product features, compatibility, and warranty notes"
                  className="w-full p-3.5 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              {/* Pricing */}
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.priceOnRequest}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          priceOnRequest: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded accent-blue-600"
                    />
                    <span>Show &quot;Price on Request&quot;</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.isSamplePrice}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          isSamplePrice: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded accent-blue-600"
                    />
                    <span>Mark as Sample Price</span>
                  </label>
                </div>

                {!editingProduct.priceOnRequest && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Price (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.price || ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            price: Number(e.target.value) || 0,
                          })
                        }
                        placeholder="e.g. 999"
                        className="w-full h-11 px-3 rounded-xl border border-zinc-200 bg-white text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Offer / Discount Price (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.discountedPrice || ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            discountedPrice: Number(e.target.value) || 0,
                          })
                        }
                        placeholder="Optional (0 if none)"
                        className="w-full h-11 px-3 rounded-xl border border-zinc-200 bg-white text-sm tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Colors & Variants */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Colors (comma separated)
                  </label>
                  <input
                    type="text"
                    value={colorsInput}
                    onChange={(e) => setColorsInput(e.target.value)}
                    placeholder="Black, White, Blue"
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Variants (comma separated)
                  </label>
                  <input
                    type="text"
                    value={variantsInput}
                    onChange={(e) => setVariantsInput(e.target.value)}
                    placeholder="1 Meter, 2 Meter"
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              {/* Specifications */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-700">
                    Specifications
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSpecRows((prev) => [...prev, { key: '', value: '' }])
                    }
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    + Add Row
                  </button>
                </div>
                {specRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={row.key}
                      onChange={(e) => {
                        const copy = [...specRows];
                        copy[idx].key = e.target.value;
                        setSpecRows(copy);
                      }}
                      placeholder="Spec (e.g. Output)"
                      className="col-span-5 h-10 px-3 rounded-xl border border-zinc-200 text-xs"
                    />
                    <input
                      type="text"
                      value={row.value}
                      onChange={(e) => {
                        const copy = [...specRows];
                        copy[idx].value = e.target.value;
                        setSpecRows(copy);
                      }}
                      placeholder="Value (e.g. 33W PD)"
                      className="col-span-6 h-10 px-3 rounded-xl border border-zinc-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSpecRows((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 h-10 rounded-xl border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Stock & Merchandising Checkboxes */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                {(
                  [
                    ['inStock', 'Available (In Stock)'],
                    ['isBestSeller', 'Best Seller'],
                    ['isNewArrival', 'New Arrival'],
                    ['isSpecialOffer', 'Special Offer'],
                    ['isFeatured', 'Featured'],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center gap-2 p-2.5 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={editingProduct[field]}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          [field]: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded accent-blue-600"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="pt-3 border-t border-zinc-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="h-11 px-5 rounded-xl border border-zinc-200 text-sm font-semibold text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {savingProduct ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{savingProduct ? 'Saving...' : 'Save Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BANNER EDIT MODAL */}
      {editingBanner && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-zinc-950">
                {isNewBanner ? 'Add Homepage Banner' : 'Edit Homepage Banner'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="w-10 h-10 rounded-xl hover:bg-zinc-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBanner} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Heading Title
                </label>
                <input
                  type="text"
                  required
                  value={editingBanner.title}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, title: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Subtitle
                </label>
                <input
                  type="text"
                  required
                  value={editingBanner.subtitle}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, subtitle: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Button Label
                  </label>
                  <input
                    type="text"
                    required
                    value={editingBanner.ctaText}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, ctaText: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingBanner.sortOrder}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        sortOrder: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Target Category (Optional)
                </label>
                <select
                  value={editingBanner.targetCategory}
                  onChange={(e) =>
                    setEditingBanner({
                      ...editingBanner,
                      targetCategory: e.target.value,
                    })
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 text-sm bg-white"
                >
                  <option value="">All Products</option>
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Banner Image
                </label>
                <input
                  ref={bannerPhotoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleBannerPhotoUpload(e.target.files);
                    e.target.value = '';
                  }}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => bannerPhotoInputRef.current?.click()}
                    className="h-11 px-4 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span>Upload Photo</span>
                  </button>
                  <label className="inline-flex items-center gap-2 px-3 text-xs font-semibold text-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingBanner.active}
                      onChange={(e) =>
                        setEditingBanner({ ...editingBanner, active: e.target.checked })
                      }
                      className="w-4 h-4 rounded accent-blue-600"
                    />
                    <span>Active on Homepage</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBanner(null)}
                  className="h-11 px-4 rounded-xl border border-zinc-200 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBanner}
                  className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {savingBanner ? 'Saving...' : 'Save Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

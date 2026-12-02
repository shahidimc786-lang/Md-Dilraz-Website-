import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  SHOP_INFO,
  type AdminEmailRecord,
  type Banner,
  type Product,
  type ProductRating,
  type StoreSettings,
} from '../types/store';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
      return false;
    }
    return true;
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.email || !user.emailVerified) return false;
  const normalized = user.email.trim().toLowerCase();
  if (normalized === SHOP_INFO.bootstrappedAdminEmail) {
    return true;
  }
  const path = `adminEmails/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'adminEmails', normalized));
    return snap.exists();
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
  if (cleaned.length >= 1) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`;
}

function sanitizeString(value: string, maxLen: number, fallback = ''): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeStringList(items: string[], maxItems: number, maxLen: number): string[] {
  return items
    .map((item) => item.trim().slice(0, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

function sanitizeSpecs(specs: Record<string, string>): Record<string, string> {
  const entries = Object.entries(specs)
    .map(([k, v]) => [k.trim().slice(0, 60), v.trim().slice(0, 160)] as const)
    .filter(([k, v]) => k.length > 0 && v.length > 0)
    .slice(0, 20);
  return Object.fromEntries(entries);
}

function toMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts) {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

export function subscribeProducts(
  onData: (products: Product[], fromServerCount: number) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Product[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          brand: String(data.brand || ''),
          category: String(data.category || ''),
          shortDescription: String(data.shortDescription || ''),
          description: String(data.description || ''),
          price: typeof data.price === 'number' ? data.price : 0,
          discountedPrice: typeof data.discountedPrice === 'number' ? data.discountedPrice : 0,
          priceOnRequest: Boolean(data.priceOnRequest),
          isSamplePrice: Boolean(data.isSamplePrice),
          inStock: Boolean(data.inStock),
          isFeatured: Boolean(data.isFeatured),
          isBestSeller: Boolean(data.isBestSeller),
          isNewArrival: Boolean(data.isNewArrival),
          isSpecialOffer: Boolean(data.isSpecialOffer),
          images: Array.isArray(data.images) ? data.images.map(String) : [],
          colors: Array.isArray(data.colors) ? data.colors.map(String) : [],
          variants: Array.isArray(data.variants) ? data.variants.map(String) : [],
          specifications:
            data.specifications && typeof data.specifications === 'object'
              ? (data.specifications as Record<string, string>)
              : {},
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
          updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
        };
      });
      onData(list, snapshot.size);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );
}

export function subscribeBanners(
  onData: (banners: Banner[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'banners'), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Banner[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          subtitle: String(data.subtitle || ''),
          ctaText: String(data.ctaText || 'Explore Products'),
          targetCategory: String(data.targetCategory || ''),
          imageUrl: String(data.imageUrl || ''),
          active: Boolean(data.active),
          sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
          createdAtMs: toMillis(data.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'banners');
    }
  );
}

export function subscribeStoreSettings(
  onData: (settings: StoreSettings | null) => void,
  onError?: (err: Error) => void
): () => void {
  const ref = doc(db, 'storeSettings', 'main');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data();
      const rawAddress = String(data.addressPlaceholder || '').trim();
      const resolvedAddress =
        !rawAddress || rawAddress.startsWith('[Shop Address Placeholder')
          ? SHOP_INFO.defaultAddressPlaceholder
          : rawAddress;
      onData({
        shopName: String(data.shopName || SHOP_INFO.shopName),
        owners: String(data.owners || SHOP_INFO.owners),
        whatsappNumber: String(data.whatsappNumber || SHOP_INFO.whatsappDisplay),
        addressPlaceholder: resolvedAddress,
        businessHours: String(data.businessHours || SHOP_INFO.defaultBusinessHours),
        announcementText: String(data.announcementText || ''),
      });
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, 'storeSettings/main');
    }
  );
}

export async function saveProductToFirestore(
  product: Omit<Product, 'createdAtMs' | 'updatedAtMs' | 'updatedBy'>,
  isNew: boolean
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const safeId = sanitizeId(product.id || product.name, 'prod');
  const path = `products/${safeId}`;

  const safePrice = product.priceOnRequest ? 0 : Math.max(0, Math.min(10000000, Number(product.price) || 0));
  const rawDiscount = Math.max(0, Math.min(10000000, Number(product.discountedPrice) || 0));
  const safeDiscount =
    !product.priceOnRequest && safePrice > 0 && rawDiscount > 0 && rawDiscount < safePrice
      ? rawDiscount
      : 0;

  const basePayload = {
    id: safeId,
    name: sanitizeString(product.name, 140, 'Mobile Accessory'),
    brand: sanitizeString(product.brand, 80, 'Generic'),
    category: sanitizeString(product.category, 80, 'Mobile charging cables'),
    shortDescription: sanitizeString(product.shortDescription, 260, 'Quality mobile accessory.'),
    description: sanitizeString(product.description, 3000, 'Available at BMZ MOBILE.'),
    price: safePrice,
    discountedPrice: safeDiscount,
    priceOnRequest: Boolean(product.priceOnRequest),
    isSamplePrice: Boolean(product.isSamplePrice),
    inStock: Boolean(product.inStock),
    isFeatured: Boolean(product.isFeatured),
    isBestSeller: Boolean(product.isBestSeller),
    isNewArrival: Boolean(product.isNewArrival),
    isSpecialOffer: Boolean(product.isSpecialOffer),
    images: sanitizeStringList(product.images || [], 4, 215000),
    colors: sanitizeStringList(product.colors || [], 10, 50),
    variants: sanitizeStringList(product.variants || [], 10, 60),
    specifications: sanitizeSpecs(product.specifications || {}),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    const docRef = doc(db, 'products', safeId);
    const shouldCreate = isNew || !(await getDoc(docRef)).exists();
    if (shouldCreate) {
      await setDoc(docRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      const { id: _ignoredId, ...updateFields } = basePayload;
      await updateDoc(docRef, updateFields);
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function quickUpdateProductFlags(
  productId: string,
  updates: Partial<
    Pick<Product, 'inStock' | 'isFeatured' | 'isBestSeller' | 'isNewArrival' | 'isSpecialOffer'>
  >
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const safeId = sanitizeId(productId, 'prod');
  const path = `products/${safeId}`;
  try {
    await updateDoc(doc(db, 'products', safeId), {
      ...updates,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const safeId = sanitizeId(productId, 'prod');
  const path = `products/${safeId}`;
  try {
    await deleteDoc(doc(db, 'products', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterProductsToFirestore(
  products: Product[],
  banners: Banner[],
  settings: StoreSettings
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const batch = writeBatch(db);

  for (const p of products) {
    const safeId = sanitizeId(p.id, 'prod');
    batch.set(doc(db, 'products', safeId), {
      id: safeId,
      name: sanitizeString(p.name, 140, 'Accessory'),
      brand: sanitizeString(p.brand, 80, 'BMZ Selection'),
      category: sanitizeString(p.category, 80, 'Mobile charging cables'),
      shortDescription: sanitizeString(p.shortDescription, 260, 'Mobile accessory'),
      description: sanitizeString(p.description, 3000, 'Available at BMZ MOBILE'),
      price: p.priceOnRequest ? 0 : Math.max(0, Number(p.price) || 0),
      discountedPrice: Math.max(0, Number(p.discountedPrice) || 0),
      priceOnRequest: Boolean(p.priceOnRequest),
      isSamplePrice: Boolean(p.isSamplePrice),
      inStock: Boolean(p.inStock),
      isFeatured: Boolean(p.isFeatured),
      isBestSeller: Boolean(p.isBestSeller),
      isNewArrival: Boolean(p.isNewArrival),
      isSpecialOffer: Boolean(p.isSpecialOffer),
      images: sanitizeStringList(p.images || [], 4, 215000),
      colors: sanitizeStringList(p.colors || [], 10, 50),
      variants: sanitizeStringList(p.variants || [], 10, 60),
      specifications: sanitizeSpecs(p.specifications || {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  for (const b of banners) {
    const safeBannerId = sanitizeId(b.id, 'banner');
    batch.set(doc(db, 'banners', safeBannerId), {
      id: safeBannerId,
      title: sanitizeString(b.title, 140, 'Welcome to BMZ MOBILE'),
      subtitle: sanitizeString(b.subtitle, 260, 'Your One-Stop Shop for Mobile Accessories'),
      ctaText: sanitizeString(b.ctaText, 60, 'Explore Products'),
      targetCategory: sanitizeString(b.targetCategory, 80, ''),
      imageUrl: sanitizeString(b.imageUrl, 215000, ''),
      active: Boolean(b.active),
      sortOrder: Math.max(0, Math.min(1000, Number(b.sortOrder) || 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  batch.set(doc(db, 'storeSettings', 'main'), {
    shopName: sanitizeString(settings.shopName, 100, SHOP_INFO.shopName),
    owners: sanitizeString(settings.owners, 120, SHOP_INFO.owners),
    whatsappNumber: sanitizeString(settings.whatsappNumber, 30, SHOP_INFO.whatsappDisplay),
    addressPlaceholder: sanitizeString(
      settings.addressPlaceholder,
      300,
      SHOP_INFO.defaultAddressPlaceholder
    ),
    businessHours: sanitizeString(
      settings.businessHours,
      120,
      SHOP_INFO.defaultBusinessHours
    ),
    announcementText: sanitizeString(settings.announcementText, 200, ''),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function saveBannerToFirestore(
  banner: Omit<Banner, 'createdAtMs'>,
  isNew: boolean
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const safeId = sanitizeId(banner.id || banner.title, 'banner');
  const path = `banners/${safeId}`;
  const payload = {
    id: safeId,
    title: sanitizeString(banner.title, 140, 'Welcome to BMZ MOBILE'),
    subtitle: sanitizeString(banner.subtitle, 260, 'Your One-Stop Shop for Mobile Accessories'),
    ctaText: sanitizeString(banner.ctaText, 60, 'Explore Products'),
    targetCategory: sanitizeString(banner.targetCategory, 80, ''),
    imageUrl: sanitizeString(banner.imageUrl, 215000, ''),
    active: Boolean(banner.active),
    sortOrder: Math.max(0, Math.min(1000, Number(banner.sortOrder) || 0)),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
  try {
    const docRef = doc(db, 'banners', safeId);
    const shouldCreate = isNew || !(await getDoc(docRef)).exists();
    if (shouldCreate) {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      const { id: _ignored, ...updateFields } = payload;
      await updateDoc(docRef, updateFields);
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteBannerFromFirestore(bannerId: string): Promise<void> {
  const safeId = sanitizeId(bannerId, 'banner');
  const path = `banners/${safeId}`;
  try {
    await deleteDoc(doc(db, 'banners', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStoreSettingsToFirestore(settings: StoreSettings): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const path = 'storeSettings/main';
  try {
    await setDoc(doc(db, 'storeSettings', 'main'), {
      shopName: sanitizeString(settings.shopName, 100, SHOP_INFO.shopName),
      owners: sanitizeString(settings.owners, 120, SHOP_INFO.owners),
      whatsappNumber: sanitizeString(settings.whatsappNumber, 30, SHOP_INFO.whatsappDisplay),
      addressPlaceholder: sanitizeString(
        settings.addressPlaceholder,
        300,
        SHOP_INFO.defaultAddressPlaceholder
      ),
      businessHours: sanitizeString(
        settings.businessHours,
        120,
        SHOP_INFO.defaultBusinessHours
      ),
      announcementText: sanitizeString(settings.announcementText, 200, ''),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listAdminEmails(): Promise<AdminEmailRecord[]> {
  const path = 'adminEmails';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        email: String(data.email || d.id),
        ownerName: String(data.ownerName || 'Owner'),
        addedBy: String(data.addedBy || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminEmailToFirestore(
  email: string,
  ownerName: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const normalized = email.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized)) {
    throw new Error('Please enter a valid Gmail or Google email address.');
  }
  const path = `adminEmails/${normalized}`;
  try {
    await setDoc(doc(db, 'adminEmails', normalized), {
      email: normalized,
      ownerName: sanitizeString(ownerName, 80, 'Shop Owner'),
      addedBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminEmailFromFirestore(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (normalized === SHOP_INFO.bootstrappedAdminEmail) {
    throw new Error('Primary admin email cannot be removed.');
  }
  const path = `adminEmails/${normalized}`;
  try {
    await deleteDoc(doc(db, 'adminEmails', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeProductRatings(
  onData: (ratings: ProductRating[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'productRatings'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ProductRating[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          productId: String(data.productId || ''),
          userId: String(data.userId || ''),
          userName: String(data.userName || 'Verified Customer'),
          rating: typeof data.rating === 'number' ? data.rating : 5,
          comment: String(data.comment || ''),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'productRatings');
    }
  );
}

export async function saveProductRatingToFirestore(input: {
  productId: string;
  userName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.uid) {
    throw new Error('Please sign in with Google to submit a rating.');
  }
  if (!user.emailVerified) {
    throw new Error('Please use a verified Google account to submit a rating.');
  }

  const safeProductId = sanitizeId(input.productId, 'prod');
  const safeRatingId = `${safeProductId}__${user.uid}`;
  const path = `productRatings/${safeRatingId}`;
  const clampedStars = Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5)));
  const safeName = sanitizeString(
    input.userName || user.displayName || 'Customer',
    80,
    'Customer'
  );
  const safeUserName = safeName.length >= 2 ? safeName : 'Customer';
  const safeComment = (input.comment ?? '').trim().slice(0, 500);

  try {
    const docRef = doc(db, 'productRatings', safeRatingId);
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        id: safeRatingId,
        productId: safeProductId,
        userId: user.uid,
        userName: safeUserName,
        rating: clampedStars,
        comment: safeComment,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        userName: safeUserName,
        rating: clampedStars,
        comment: safeComment,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductRatingFromFirestore(ratingId: string): Promise<void> {
  const safeId = sanitizeId(ratingId, 'rating');
  const path = `productRatings/${safeId}`;
  try {
    await deleteDoc(doc(db, 'productRatings', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


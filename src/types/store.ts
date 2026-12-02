export const SHOP_INFO = {
  shopName: 'BMZ MOBILE',
  owners: 'MD DILSHAD & MD DILRAJ',
  developer: 'MD ABID RAHMAN',
  country: 'India',
  currencySymbol: '₹',
  whatsappDisplay: '+91 8677099321',
  whatsappDigits: '918677099321',
  whatsappBaseUrl: 'https://wa.me/918677099321',
  aboutDescription:
    'Welcome to BMZ MOBILE, your trusted destination for mobile accessories. We offer a wide range of charging cables, chargers, earbuds and other mobile accessories. Our goal is to provide quality products and a great shopping experience.',
  defaultAddressPlaceholder:
    'Hafiz Nagar, Saidpur Aima, Begusarai, Bihar, India',
  defaultBusinessHours: 'Monday – Sunday · 10:00 AM – 9:30 PM IST',
  bootstrappedAdminEmail: 'shahidimc786@gmail.com',
} as const;

export const PRODUCT_CATEGORIES = [
  'Mobile charging cables',
  'USB Type-C cables',
  'Micro USB cables',
  'Lightning cables',
  'Mobile chargers and adapters',
  'Fast chargers',
  'Wireless chargers',
  'Wired earphones',
  'Wireless earbuds and TWS',
  'Bluetooth neckbands',
  'Bluetooth speakers',
  'Power banks',
  'Mobile covers and back covers',
  'Tempered glass and screen protectors',
  'Mobile stands and holders',
  'OTG adapters',
  'Memory cards',
  'USB drives',
  'Car chargers',
  'Smartwatch accessories',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  shortDescription: string;
  description: string;
  price: number;
  discountedPrice: number;
  priceOnRequest: boolean;
  isSamplePrice: boolean;
  inStock: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isSpecialOffer: boolean;
  images: string[];
  colors: string[];
  variants: string[];
  specifications: Record<string, string>;
  createdAtMs?: number;
  updatedAtMs?: number;
  updatedBy?: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  targetCategory: string;
  imageUrl: string;
  active: boolean;
  sortOrder: number;
  createdAtMs?: number;
}

export interface StoreSettings {
  shopName: string;
  owners: string;
  whatsappNumber: string;
  addressPlaceholder: string;
  businessHours: string;
  announcementText: string;
}

export interface AdminEmailRecord {
  email: string;
  ownerName: string;
  addedBy: string;
}

export interface ProductRating {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RatingSummary {
  average: number;
  count: number;
}

export type PageView = 'home' | 'catalogue' | 'product' | 'admin';

export type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'rating-desc';

export type PriceRangeOption =
  | 'all'
  | 'under-500'
  | '500-1500'
  | '1500-3000'
  | 'above-3000'
  | 'on-request';

import { SHOP_INFO, type Product } from '../types/store';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getEffectivePrice(product: Product): number {
  if (product.priceOnRequest || product.price <= 0) return 0;
  if (product.discountedPrice > 0 && product.discountedPrice < product.price) {
    return product.discountedPrice;
  }
  return product.price;
}

export function buildWhatsAppUrl(message?: string): string {
  if (!message) {
    return SHOP_INFO.whatsappBaseUrl;
  }
  return `${SHOP_INFO.whatsappBaseUrl}?text=${encodeURIComponent(message)}`;
}

export function buildProductEnquiryUrl(
  productName: string,
  options?: { color?: string; variant?: string }
): string {
  const details: string[] = [];
  if (options?.variant) details.push(`Variant: ${options.variant}`);
  if (options?.color) details.push(`Color: ${options.color}`);
  const suffix = details.length > 0 ? ` (${details.join(', ')})` : '';
  const msg = `Hello BMZ MOBILE, I am interested in ${productName}${suffix}. Please share the price and availability.`;
  return buildWhatsAppUrl(msg);
}

/**
 * Compresses mobile camera or gallery images on-device into a crisp JPEG data URL
 * (max ~150KB) so Android shop owners can upload directly without hitting Firestore limits.
 */
export async function compressImageFile(file: File): Promise<string> {
  const maxDimension = 960;
  const maxChars = 195000;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image format.'));
    image.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    const scale = Math.min(maxDimension / width, maxDimension / height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas image processing is unavailable in this browser.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.82;
  let output = canvas.toDataURL('image/jpeg', quality);
  while (output.length > maxChars && quality > 0.35) {
    quality -= 0.1;
    output = canvas.toDataURL('image/jpeg', quality);
  }

  if (output.length > maxChars) {
    const shrinkCanvas = document.createElement('canvas');
    shrinkCanvas.width = Math.round(width * 0.7);
    shrinkCanvas.height = Math.round(height * 0.7);
    const shrinkCtx = shrinkCanvas.getContext('2d');
    if (shrinkCtx) {
      shrinkCtx.fillStyle = '#FFFFFF';
      shrinkCtx.fillRect(0, 0, shrinkCanvas.width, shrinkCanvas.height);
      shrinkCtx.drawImage(canvas, 0, 0, shrinkCanvas.width, shrinkCanvas.height);
      output = shrinkCanvas.toDataURL('image/jpeg', 0.72);
    }
  }

  return output;
}

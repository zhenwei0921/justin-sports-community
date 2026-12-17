import { z } from 'zod';
import type { Offer } from '@/lib/phase-two';

/** Browser-safe rules for member-listed Store products. */
export const PRODUCT_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const PRODUCT_PHOTO_MAX = 5 * 1024 * 1024;
export const PRODUCT_PHOTO_LIMIT = 8;
export const productSchema = z.object({
  title: z.string().trim().min(2, 'Name needs at least 2 characters.').max(80),
  price: z.coerce.number().min(0, 'Price cannot be negative.').max(100000),
  stockQuantity: z.number().int().min(0).max(1000000).nullable().default(null),
  description: z.string().trim().max(1000).default(''),
  photoPaths: z.array(z.string().max(200)).max(PRODUCT_PHOTO_LIMIT, 'Up to 8 photos per product.').default([]),
});
export type ProductPhoto = { path: string; url: string };
export type ShopProduct = { id: string; sellerKey: string; title: string; price: number; stockQuantity: number | null; description: string; image: string; photos: ProductPhoto[]; createdAt: string };
export const productOffer = (p: ShopProduct): Offer => ({ id: `product-${p.id}`, merchantId: '', title: p.title, description: p.description, price: p.price, image: p.image || undefined, kind: 'product' });
/** Convert a built-in demo catalogue offer to the same product shape used by PDP, cart and wishlist. */
export function demoOfferProduct(offer: Offer): ShopProduct {
  return {
    id: `demo-offer-${offer.id}`,
    sellerKey: offer.merchantId,
    title: offer.title,
    price: offer.price,
    stockQuantity: null,
    description: offer.description,
    image: offer.image ?? '',
    photos: offer.image ? [{ path: 'demo-cover', url: offer.image }] : [],
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}
export function validateProductPhoto(file: File) {
  if (!(PRODUCT_PHOTO_TYPES as readonly string[]).includes(file.type)) throw new Error('Use a JPG, PNG or WebP photo.');
  if (file.size > PRODUCT_PHOTO_MAX) throw new Error('Photo must be 5 MB or smaller.');
}

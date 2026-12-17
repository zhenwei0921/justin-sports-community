import { describe, expect, it } from 'vitest';
import { productSchema, productOffer } from '@/lib/shop-products';

describe('member store products', () => {
  it('accepts a name, price, details and no photo', () => {
    const r = productSchema.parse({ title: 'Grip Tape', price: '12.50', description: 'Pack of 3' });
    expect(r.price).toBe(12.5);
    expect(r.photoPaths).toEqual([]);
  });
  it('rejects a negative price', () => { expect(productSchema.safeParse({ title: 'Racket', price: -1 }).success).toBe(false); });
  it('rejects a one-letter name', () => { expect(productSchema.safeParse({ title: 'R', price: 10 }).success).toBe(false); });
  it('becomes a checkout product offer', () => {
    expect(productOffer({ id: 'a', sellerKey: 'k', title: 'Shirt', price: 40, stockQuantity: null, description: '', image: '', photos: [], createdAt: '' }).kind).toBe('product');
  });
});

describe('editing listed products', () => {
  const edit = productSchema;
  it('accepts an updated price', () => { expect(edit.parse({ title: 'Grip Tape', price: '9' }).price).toBe(9); });
  it('rejects a negative edited price', () => { expect(edit.safeParse({ title: 'Grip Tape', price: -5 }).success).toBe(false); });
});

describe('product photos', () => {
  it('allows up to 8 photos', () => { expect(productSchema.safeParse({ title: 'Shirt', price: 1, photoPaths: Array(8).fill('a.jpg') }).success).toBe(true); });
  it('rejects a 9th photo', () => { expect(productSchema.safeParse({ title: 'Shirt', price: 1, photoPaths: Array(9).fill('a.jpg') }).success).toBe(false); });
});

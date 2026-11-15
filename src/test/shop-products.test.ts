import { describe, expect, it } from 'vitest';
import { productSchema, productOffer } from '@/lib/shop-products';

describe('member store products', () => {
  it('accepts a name, price, details and no photo', () => {
    const r = productSchema.parse({ title: 'Grip Tape', price: '12.50', description: 'Pack of 3' });
    expect(r.price).toBe(12.5);
    expect(r.photoPath).toBe('');
  });
  it('rejects a negative price', () => { expect(productSchema.safeParse({ title: 'Racket', price: -1 }).success).toBe(false); });
  it('rejects a one-letter name', () => { expect(productSchema.safeParse({ title: 'R', price: 10 }).success).toBe(false); });
  it('becomes a checkout product offer', () => {
    expect(productOffer({ id: 'a', sellerKey: 'k', title: 'Shirt', price: 40, description: '', image: '', createdAt: '' }).kind).toBe('product');
  });
});

describe('editing listed products', () => {
  const edit = productSchema.omit({ photoPath: true });
  it('accepts an updated price', () => { expect(edit.parse({ title: 'Grip Tape', price: '9' }).price).toBe(9); });
  it('rejects a negative edited price', () => { expect(edit.safeParse({ title: 'Grip Tape', price: -5 }).success).toBe(false); });
});

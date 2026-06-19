import { describe, it, expect, beforeAll } from 'vitest';
import * as db from './db';

describe('Sales Management', () => {
  let testProductId: number;
  let testSaleId: number;

  beforeAll(async () => {
    // Create a test product first with unique ID
    const timestamp = Date.now();
    const product = await db.createProduct({
      productId: `TEST-SALE-${timestamp}`,
      name: 'Test Product for Sales',
      category: 'Test Category',
      subcategory: null,
      price: '100.00',
      inStock: true,
      featured: false,
      freeShipping: false,
      shortDescription: 'Test product',
      fullDescription: 'Test product for sales testing',
      features: JSON.stringify(['Feature 1']),
      specifications: JSON.stringify({ spec1: 'value1' }),
      images: JSON.stringify(['/test.jpg']),
      shippingWeight: 1.0,
      boxSize: null,
    });
    testProductId = product.insertId;
  });

  it('should create a sale with fixed price', async () => {
    const result = await db.createSale({
      productId: testProductId,
      salePrice: '79.99',
      discountPercent: null,
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      active: true,
    });
    
    expect(result.insertId).toBeGreaterThan(0);
    testSaleId = result.insertId;
  });

  it('should create a sale with percentage discount', async () => {
    const result = await db.createSale({
      productId: testProductId,
      salePrice: null,
      discountPercent: '25',
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      active: true,
    });
    
    expect(result.insertId).toBeGreaterThan(0);
  });

  it('should get all sales', async () => {
    const sales = await db.getAllSales();
    expect(sales.length).toBeGreaterThan(0);
  });

  it('should get active sales', async () => {
    const activeSales = await db.getActiveSales();
    expect(activeSales.length).toBeGreaterThan(0);
    
    // Verify all returned sales are active
    activeSales.forEach((sale: any) => {
      expect(sale.active).toBe(true);
      const now = new Date();
      expect(new Date(sale.startDate) <= now).toBe(true);
      expect(new Date(sale.endDate) >= now).toBe(true);
    });
  });

  it('should get sale by product ID', async () => {
    const sale = await db.getActiveSaleByProductId(testProductId);
    expect(sale).toBeTruthy();
    expect(sale.productId).toBe(testProductId);
  });

  it('should update a sale', async () => {
    await db.updateSale(testSaleId, {
      salePrice: '69.99',
    });
    
    const updatedSale = await db.getSaleById(testSaleId);
    expect(updatedSale.salePrice).toBe('69.99');
    expect(updatedSale.active).toBe(true); // Still active
  });

  it('should delete a sale', async () => {
    await db.deleteSale(testSaleId);
    const deletedSale = await db.getSaleById(testSaleId);
    expect(deletedSale).toBeNull();
  });
});

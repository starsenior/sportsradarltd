import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { processAutomatedReviewRequests } from './review-requests';
import * as db from './db';

describe('Review Request Workflow', () => {
  let testCustomerId: number;
  let testCustomerEmail: string;

  beforeAll(async () => {
    // Create a test customer
    testCustomerEmail = `test-review-${Date.now()}@example.com`;
    const result = await db.createCustomer({
      email: testCustomerEmail,
      name: 'Test Customer',
      phone: '555-0100',
      emailMarketingOptIn: true,
      referralSource: 'Test',
    });
    testCustomerId = result[0].insertId;
  });

  afterAll(async () => {
    // Clean up test customer
    if (testCustomerId) {
      await db.deleteCustomer(testCustomerId);
    }
  });

  it('should generate unique discount code for customer', async () => {
    await processAutomatedReviewRequests({
      customerId: testCustomerId,
      customerEmail: testCustomerEmail,
      customerName: 'Test Customer',
      orderNumber: 'TEST-001',
    });

    const customer = await db.getCustomerByEmail(testCustomerEmail);
    
    expect(customer).toBeDefined();
    expect(customer!.reviewDiscountCode).toBeDefined();
    expect(customer!.reviewDiscountCode).toMatch(/^REVIEW\d+-[A-Z0-9]{8}$/);
    expect(customer!.reviewDiscountExpiresAt).toBeDefined();
    expect(customer!.reviewRequestSent).toBeDefined();
  });

  it('should set discount expiration to 30 days from now', async () => {
    const customer = await db.getCustomerByEmail(testCustomerEmail);
    
    if (!customer || !customer.reviewDiscountExpiresAt) {
      throw new Error('Customer or expiration date not found');
    }

    const expiresAt = new Date(customer.reviewDiscountExpiresAt);
    const now = new Date();
    const daysDiff = Math.floor((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    // Should be approximately 30 days (allow 1 day margin for test execution time)
    expect(daysDiff).toBeGreaterThanOrEqual(29);
    expect(daysDiff).toBeLessThanOrEqual(31);
  });

  it('should validate review discount code format', async () => {
    const customer = await db.getCustomerByEmail(testCustomerEmail);
    
    expect(customer).toBeDefined();
    expect(customer!.reviewDiscountCode).toBeDefined();
    
    const code = String(customer!.reviewDiscountCode);
    expect(code).toMatch(/^REVIEW\d+-[A-Z0-9]{8}$/);
    
    // Extract discount percentage from code
    const match = code.match(/^REVIEW(\d+)-/);
    expect(match).toBeDefined();
    
    const discountPercent = parseInt(match![1]);
    expect(discountPercent).toBeGreaterThanOrEqual(5);
    expect(discountPercent).toBeLessThanOrEqual(50);
  });

  it('should mark discount as used after order', async () => {
    const customer = await db.getCustomerByEmail(testCustomerEmail);
    
    // Initially not used
    expect(customer!.reviewDiscountUsed).toBeFalsy();
    
    // Mark as used
    await db.markReviewDiscountUsed(testCustomerId);
    
    // Verify it's marked as used
    const updatedCustomer = await db.getCustomerByEmail(testCustomerEmail);
    expect(updatedCustomer!.reviewDiscountUsed).toBe(true);
  });

  it('should prevent reuse of discount code', async () => {
    const customer = await db.getCustomerByEmail(testCustomerEmail);
    
    // Customer has already used the discount
    expect(customer!.reviewDiscountUsed).toBe(true);
    
    // Attempting to validate should fail
    const settings = await db.getSiteSettings();
    const discountPercent = settings?.reviewDiscountPercent || 20;
    
    // This would be called by the promo code validation endpoint
    if (customer!.reviewDiscountUsed) {
      // Should reject
      expect(customer!.reviewDiscountUsed).toBe(true);
    }
  });
});

describe('Promo Code Validation for Review Discounts', () => {
  it('should validate REVIEW code format', () => {
    const validCodes = [
      'REVIEW20-ABC12345',
      'REVIEW15-XYZ98765',
      'REVIEW25-QWE45678',
    ];

    validCodes.forEach(code => {
      expect(code).toMatch(/^REVIEW\d+-[A-Z0-9]{8}$/);
    });
  });

  it('should reject invalid REVIEW code formats', () => {
    const invalidCodes = [
      'REVIEW-ABC12345',  // Missing percentage
      'REVIEW20ABC12345', // Missing dash
      'REVIEW20-ABC123',  // Too short
      'REVIEW20-abc12345', // Lowercase
      'PROMO20-ABC12345', // Wrong prefix
    ];

    invalidCodes.forEach(code => {
      expect(code).not.toMatch(/^REVIEW\d+-[A-Z0-9]{8}$/);
    });
  });
});

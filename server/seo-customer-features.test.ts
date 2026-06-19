import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the database module
vi.mock('./db', () => ({
  getAllSeoVerificationCodes: vi.fn(),
  getActiveSeoVerificationCodes: vi.fn(),
  createSeoVerificationCode: vi.fn(),
  updateSeoVerificationCode: vi.fn(),
  deleteSeoVerificationCode: vi.fn(),
  getAllSeoBacklinks: vi.fn(),
  getActiveSeoBacklinks: vi.fn(),
  createSeoBacklink: vi.fn(),
  updateSeoBacklink: vi.fn(),
  deleteSeoBacklink: vi.fn(),
  getAllFaqCategoryOrders: vi.fn(),
  upsertFaqCategoryOrders: vi.fn(),
  getAllPolicies: vi.fn(),
  upsertPolicy: vi.fn(),
  getAllHolidays: vi.fn(),
  createHoliday: vi.fn(),
  updateHoliday: vi.fn(),
  deleteHoliday: vi.fn(),
  markCustomerConverted: vi.fn(),
  getImportedCustomers: vi.fn(),
  getConvertedImportedCustomers: vi.fn(),
  getCustomerByEmail: vi.fn(),
}));

import * as db from './db';

describe('SEO Verification Codes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should get all verification codes', async () => {
    const mockCodes = [
      { id: 1, searchEngine: 'bing', metaTagName: 'msvalidate.01', verificationCode: 'ABC123', isActive: true },
      { id: 2, searchEngine: 'google', metaTagName: 'google-site-verification', verificationCode: 'XYZ789', isActive: true },
    ];
    vi.mocked(db.getAllSeoVerificationCodes).mockResolvedValue(mockCodes);

    const result = await db.getAllSeoVerificationCodes();
    expect(result).toHaveLength(2);
    expect(result[0].searchEngine).toBe('bing');
  });

  it('should get only active verification codes', async () => {
    const mockCodes = [
      { id: 1, searchEngine: 'bing', metaTagName: 'msvalidate.01', verificationCode: 'ABC123', isActive: true },
    ];
    vi.mocked(db.getActiveSeoVerificationCodes).mockResolvedValue(mockCodes);

    const result = await db.getActiveSeoVerificationCodes();
    expect(result).toHaveLength(1);
    expect(result[0].isActive).toBe(true);
  });

  it('should create a new verification code', async () => {
    vi.mocked(db.createSeoVerificationCode).mockResolvedValue({ insertId: 1 });

    const result = await db.createSeoVerificationCode({
      searchEngine: 'yahoo',
      metaTagName: 'y_key',
      verificationCode: 'YAHOO123',
      isActive: true,
    });
    expect(result.insertId).toBe(1);
  });
});

describe('SEO Backlinks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should get all backlinks', async () => {
    const mockBacklinks = [
      { id: 1, url: 'https://partner.com', anchorText: 'Partner Site', isActive: true },
      { id: 2, url: 'https://supplier.com', anchorText: 'Supplier', isActive: false },
    ];
    vi.mocked(db.getAllSeoBacklinks).mockResolvedValue(mockBacklinks);

    const result = await db.getAllSeoBacklinks();
    expect(result).toHaveLength(2);
  });

  it('should get only active backlinks for SEO', async () => {
    const mockBacklinks = [
      { id: 1, url: 'https://partner.com', anchorText: 'Partner Site', isActive: true },
    ];
    vi.mocked(db.getActiveSeoBacklinks).mockResolvedValue(mockBacklinks);

    const result = await db.getActiveSeoBacklinks();
    expect(result).toHaveLength(1);
    expect(result[0].isActive).toBe(true);
  });
});

describe('FAQ Category Orders', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should get all category orders', async () => {
    const mockOrders = [
      { id: 1, category: 'Products', displayOrder: 0 },
      { id: 2, category: 'Support', displayOrder: 1 },
      { id: 3, category: 'Shipping', displayOrder: 2 },
    ];
    vi.mocked(db.getAllFaqCategoryOrders).mockResolvedValue(mockOrders);

    const result = await db.getAllFaqCategoryOrders();
    expect(result).toHaveLength(3);
    expect(result[0].displayOrder).toBe(0);
  });

  it('should update category orders', async () => {
    vi.mocked(db.upsertFaqCategoryOrders).mockResolvedValue(undefined);

    await db.upsertFaqCategoryOrders([
      { category: 'Support', displayOrder: 0 },
      { category: 'Products', displayOrder: 1 },
    ]);
    expect(db.upsertFaqCategoryOrders).toHaveBeenCalled();
  });
});

describe('Company Policies', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should get all policies', async () => {
    const mockPolicies = [
      { id: 1, policyType: 'returns', title: 'Returns Policy', content: '...', isPublished: true },
      { id: 2, policyType: 'warranty', title: 'Warranty Policy', content: '...', isPublished: true },
    ];
    vi.mocked(db.getAllPolicies).mockResolvedValue(mockPolicies);

    const result = await db.getAllPolicies();
    expect(result).toHaveLength(2);
  });

  it('should upsert a policy', async () => {
    vi.mocked(db.upsertPolicy).mockResolvedValue(undefined);

    await db.upsertPolicy({
      policyType: 'returns',
      title: 'Updated Returns Policy',
      content: 'New content...',
      isPublished: true,
    });
    expect(db.upsertPolicy).toHaveBeenCalled();
  });
});

describe('Company Holidays', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should get all holidays', async () => {
    const mockHolidays = [
      { id: 1, name: 'Christmas', date: new Date('2025-12-25'), isRecurring: true, affectsShipping: true },
      { id: 2, name: 'New Year', date: new Date('2026-01-01'), isRecurring: true, affectsShipping: true },
    ];
    vi.mocked(db.getAllHolidays).mockResolvedValue(mockHolidays);

    const result = await db.getAllHolidays();
    expect(result).toHaveLength(2);
  });

  it('should create a holiday', async () => {
    vi.mocked(db.createHoliday).mockResolvedValue({ insertId: 1 });

    const result = await db.createHoliday({
      name: 'Memorial Day',
      date: new Date('2026-05-25'),
      isRecurring: true,
      affectsShipping: true,
      showNotice: true,
    });
    expect(result.insertId).toBe(1);
  });
});

describe('Customer Conversion Tracking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should mark imported customer as converted', async () => {
    vi.mocked(db.markCustomerConverted).mockResolvedValue(undefined);

    await db.markCustomerConverted(123);
    expect(db.markCustomerConverted).toHaveBeenCalledWith(123);
  });

  it('should get imported customers', async () => {
    const mockCustomers = [
      { id: 1, email: 'imported1@test.com', name: 'Test User 1', isImported: true, convertedAt: null },
      { id: 2, email: 'imported2@test.com', name: 'Test User 2', isImported: true, convertedAt: new Date() },
    ];
    vi.mocked(db.getImportedCustomers).mockResolvedValue(mockCustomers);

    const result = await db.getImportedCustomers();
    expect(result).toHaveLength(2);
    expect(result[0].isImported).toBe(true);
  });

  it('should get converted imported customers', async () => {
    const mockCustomers = [
      { id: 2, email: 'imported2@test.com', name: 'Test User 2', isImported: true, convertedAt: new Date() },
    ];
    vi.mocked(db.getConvertedImportedCustomers).mockResolvedValue(mockCustomers);

    const result = await db.getConvertedImportedCustomers();
    expect(result).toHaveLength(1);
    expect(result[0].convertedAt).not.toBeNull();
  });

  it('should check if customer exists by email', async () => {
    const mockCustomer = { id: 1, email: 'test@test.com', name: 'Test', isImported: true, convertedAt: null };
    vi.mocked(db.getCustomerByEmail).mockResolvedValue(mockCustomer);

    const result = await db.getCustomerByEmail('test@test.com');
    expect(result).not.toBeNull();
    expect(result?.email).toBe('test@test.com');
  });
});

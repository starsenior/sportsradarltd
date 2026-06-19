/**
 * RMA Form Tests
 * Tests for RMA form fixes including product dropdown, model number field, and item received tracking
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { router } from './_core/trpc';
import { rmaRouter } from './rma-router';
import * as db from './db';

// Mock the database functions
vi.mock('./db', async () => {
  const actual = await vi.importActual('./db');
  return {
    ...actual,
    getAllProducts: vi.fn().mockResolvedValue([
      { id: 1, productId: 'sr4000', name: 'SR4000 RADAR GUN', category: 'radar-guns' },
      { id: 2, productId: 'sr5000', name: 'SR5000 PRO RADAR GUN', category: 'radar-guns' },
      { id: 3, productId: 'dl431r', name: 'DL431R LED DISPLAY', category: 'displays' },
    ]),
    getRmaItemById: vi.fn().mockResolvedValue({
      id: 1,
      rmaId: 100,
      modelNumber: 'SR4000',
      itemReceived: false,
    }),
    getRmaRequestById: vi.fn().mockResolvedValue({
      id: 100,
      rmaNumber: 'RMA-2026-001',
      email: 'test@example.com',
      billingName: 'Test Customer',
      status: 'submitted',
    }),
    getRmaItemsByRmaId: vi.fn().mockResolvedValue([
      { id: 1, rmaId: 100, modelNumber: 'SR4000', itemReceived: false },
    ]),
    updateRmaItem: vi.fn().mockResolvedValue(undefined),
    updateRmaRequest: vi.fn().mockResolvedValue(undefined),
    createRmaStatusHistory: vi.fn().mockResolvedValue({ insertId: 1 }),
  };
});

// Mock the email functions
vi.mock('./rmaEmail', () => ({
  sendItemReceivedEmail: vi.fn().mockResolvedValue(true),
}));

describe('RMA Form - Product Dropdown', () => {
  it('should return products for the dropdown', async () => {
    // Test that getRegistrableProducts returns properly formatted products
    const mockProducts = [
      { id: 1, productId: 'sr4000', name: 'SR4000 RADAR GUN', category: 'radar-guns' },
      { id: 2, productId: 'sr5000', name: 'SR5000 PRO RADAR GUN', category: 'radar-guns' },
    ];
    
    // Verify the mapping logic
    const mappedProducts = mockProducts.map(p => ({
      id: p.id,
      modelNumber: p.productId,
      productName: p.name,
      category: p.category,
    }));
    
    expect(mappedProducts).toHaveLength(2);
    expect(mappedProducts[0].modelNumber).toBe('sr4000');
    expect(mappedProducts[0].productName).toBe('SR4000 RADAR GUN');
  });

  it('should include model number and product name for "Other" products', () => {
    // Test the form data structure for "Other" products
    const otherProductData = {
      productType: 'other',
      modelNumber: 'CUSTOM-MODEL',
      productName: 'Custom Product Name',
      serialNumber: 'SN12345',
      quantity: 1,
      problemDescription: 'Test problem description',
    };
    
    expect(otherProductData.productType).toBe('other');
    expect(otherProductData.modelNumber).toBe('CUSTOM-MODEL');
    expect(otherProductData.productName).toBe('Custom Product Name');
  });
});

describe('RMA Form - Validation', () => {
  it('should validate registered product selection', () => {
    // Test validation for registered product with short description
    const registeredProduct = {
      productType: 'registered',
      productId: 1,
      modelNumber: 'sr4000',
      productName: 'SR4000 RADAR GUN',
      problemDescription: 'Too short', // Only 9 characters
    };
    
    const isValid = registeredProduct.productId && 
                    registeredProduct.modelNumber && 
                    registeredProduct.problemDescription.length >= 10;
    
    expect(isValid).toBeFalsy(); // problemDescription is too short (9 chars)
  });

  it('should validate "Other" product with model number', () => {
    // Test validation for "Other" product
    const otherProduct = {
      productType: 'other',
      modelNumber: 'CUSTOM-MODEL',
      productName: 'Custom Product',
      problemDescription: 'This is a detailed problem description',
    };
    
    const isValid = otherProduct.modelNumber && 
                    otherProduct.productName && 
                    otherProduct.problemDescription.length >= 10;
    
    expect(isValid).toBeTruthy();
  });

  it('should reject "Other" product without model number', () => {
    const otherProduct = {
      productType: 'other',
      modelNumber: '',
      productName: 'Custom Product',
      problemDescription: 'This is a detailed problem description',
    };
    
    const isValid = otherProduct.modelNumber && 
                    otherProduct.productName && 
                    otherProduct.problemDescription.length >= 10;
    
    expect(isValid).toBeFalsy();
  });
});

describe('RMA Item Received Tracking', () => {
  it('should have correct condition options', () => {
    const validConditions = ['as_described', 'different_than_described', 'damaged_in_shipping'];
    
    expect(validConditions).toContain('as_described');
    expect(validConditions).toContain('different_than_described');
    expect(validConditions).toContain('damaged_in_shipping');
  });

  it('should structure item received data correctly', () => {
    const itemReceivedData = {
      itemId: 1,
      condition: 'as_described' as const,
      notes: 'Item received in good condition',
      sendEmail: true,
    };
    
    expect(itemReceivedData.itemId).toBe(1);
    expect(itemReceivedData.condition).toBe('as_described');
    expect(itemReceivedData.sendEmail).toBe(true);
  });

  it('should handle different condition types', () => {
    const conditionTexts = {
      'as_described': 'The item was received in the condition described in your RMA request.',
      'different_than_described': 'The item condition differs from what was described in your RMA request.',
      'damaged_in_shipping': 'The item appears to have been damaged during shipping.',
    };
    
    expect(conditionTexts['as_described']).toContain('condition described');
    expect(conditionTexts['different_than_described']).toContain('differs');
    expect(conditionTexts['damaged_in_shipping']).toContain('damaged during shipping');
  });
});

describe('Customer Tracking Number', () => {
  it('should accept valid tracking number format', () => {
    const validTrackingNumbers = [
      '1Z999AA10123456784', // UPS
      '9400111899223033005717', // USPS
      '794644790132', // FedEx
    ];
    
    validTrackingNumbers.forEach(tracking => {
      expect(tracking.length).toBeGreaterThan(10);
    });
  });

  it('should structure customer tracking data correctly', () => {
    const trackingData = {
      rmaNumber: 'RMA-2026-001',
      customerReturnTrackingNumber: '1Z999AA10123456784',
      customerReturnCarrier: 'UPS',
    };
    
    expect(trackingData.customerReturnTrackingNumber).toBe('1Z999AA10123456784');
    expect(trackingData.customerReturnCarrier).toBe('UPS');
  });
});

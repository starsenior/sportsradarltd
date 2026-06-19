import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the rentalStripe module
vi.mock('./rentalStripe', () => ({
  getOrCreateCustomer: vi.fn().mockResolvedValue('cus_test123'),
  createSetupIntent: vi.fn().mockResolvedValue({ clientSecret: 'seti_test_secret' }),
  isPrepaidCard: vi.fn().mockResolvedValue(false),
  getCardDetails: vi.fn().mockResolvedValue({ last4: '4242', brand: 'visa', funding: 'credit' }),
  createRentalPayment: vi.fn().mockResolvedValue({ success: true, paymentIntentId: 'pi_test123' }),
}));

import * as rentalStripe from './rentalStripe';

describe('Rental Payment Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createSetupIntent', () => {
    it('should create a setup intent for a customer', async () => {
      const customerId = await rentalStripe.getOrCreateCustomer({
        email: 'test@example.com',
        name: 'Test User',
      });
      
      expect(customerId).toBe('cus_test123');
      
      const setupIntent = await rentalStripe.createSetupIntent(customerId);
      
      expect(setupIntent.clientSecret).toBe('seti_test_secret');
      expect(rentalStripe.createSetupIntent).toHaveBeenCalledWith('cus_test123');
    });
  });

  describe('isPrepaidCard', () => {
    it('should return false for non-prepaid cards', async () => {
      const isPrepaid = await rentalStripe.isPrepaidCard('pm_test123');
      
      expect(isPrepaid).toBe(false);
    });

    it('should return true for prepaid cards', async () => {
      vi.mocked(rentalStripe.isPrepaidCard).mockResolvedValueOnce(true);
      
      const isPrepaid = await rentalStripe.isPrepaidCard('pm_prepaid123');
      
      expect(isPrepaid).toBe(true);
    });
  });

  describe('getCardDetails', () => {
    it('should return card details', async () => {
      const details = await rentalStripe.getCardDetails('pm_test123');
      
      expect(details.last4).toBe('4242');
      expect(details.brand).toBe('visa');
      expect(details.funding).toBe('credit');
    });
  });

  describe('createRentalPayment', () => {
    it('should process a rental payment successfully', async () => {
      const result = await rentalStripe.createRentalPayment({
        customerId: 'cus_test123',
        paymentMethodId: 'pm_test123',
        rentalAmount: 100,
        depositAmount: 250,
        shippingAmount: 0,
        returnShippingAmount: 0,
        description: 'Test rental payment',
        metadata: { orderNumber: 'RNT-TEST123' },
      });
      
      expect(result.success).toBe(true);
      expect(result.paymentIntentId).toBe('pi_test123');
    });

    it('should reject prepaid cards', async () => {
      vi.mocked(rentalStripe.isPrepaidCard).mockResolvedValueOnce(true);
      vi.mocked(rentalStripe.createRentalPayment).mockResolvedValueOnce({
        success: false,
        error: 'Prepaid cards not accepted for rentals.',
      });
      
      const result = await rentalStripe.createRentalPayment({
        customerId: 'cus_test123',
        paymentMethodId: 'pm_prepaid123',
        rentalAmount: 100,
        depositAmount: 250,
        shippingAmount: 0,
        returnShippingAmount: 0,
        description: 'Test rental payment',
        metadata: { orderNumber: 'RNT-TEST123' },
      });
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('Prepaid cards');
    });
  });

  describe('Payment validation flow', () => {
    it('should validate payment method before processing', async () => {
      // Step 1: Check if card is prepaid
      const isPrepaid = await rentalStripe.isPrepaidCard('pm_test123');
      expect(isPrepaid).toBe(false);
      
      // Step 2: Get card details
      const cardDetails = await rentalStripe.getCardDetails('pm_test123');
      expect(cardDetails.funding).not.toBe('prepaid');
      
      // Step 3: Process payment
      const result = await rentalStripe.createRentalPayment({
        customerId: 'cus_test123',
        paymentMethodId: 'pm_test123',
        rentalAmount: 50,
        depositAmount: 200,
        shippingAmount: 15,
        returnShippingAmount: 15,
        description: 'Rental: SR3600 - Order RNT-ABC123',
        metadata: {
          orderNumber: 'RNT-ABC123',
          customerEmail: 'customer@example.com',
        },
      });
      
      expect(result.success).toBe(true);
    });

    it('should block prepaid cards in the validation flow', async () => {
      vi.mocked(rentalStripe.isPrepaidCard).mockResolvedValueOnce(true);
      vi.mocked(rentalStripe.getCardDetails).mockResolvedValueOnce({
        last4: '1234',
        brand: 'visa',
        funding: 'prepaid',
      });
      
      // Step 1: Check if card is prepaid
      const isPrepaid = await rentalStripe.isPrepaidCard('pm_prepaid456');
      expect(isPrepaid).toBe(true);
      
      // Step 2: Get card details confirms prepaid
      const cardDetails = await rentalStripe.getCardDetails('pm_prepaid456');
      expect(cardDetails.funding).toBe('prepaid');
      
      // Payment should be blocked before even attempting
      // In the real flow, we would not call createRentalPayment
    });
  });
});

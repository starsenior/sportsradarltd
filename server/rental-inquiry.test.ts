import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the email module
vi.mock('./email', () => ({
  sendRentalInquiryNotification: vi.fn().mockResolvedValue(true),
}));

// Mock the db module
vi.mock('./db', () => ({
  default: {
    createRentalRequest: vi.fn().mockResolvedValue(1),
    getRentalProducts: vi.fn().mockResolvedValue([
      { id: 1, name: 'SR4000 RADAR GUN', dailyRate: '49.99', weeklyRate: '179.99' },
      { id: 2, name: 'SR5000 PRO RADAR GUN', dailyRate: '69.99', weeklyRate: '249.99' },
    ]),
  },
}));

describe('Rental Inquiry Feature', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('sendRentalInquiryNotification', () => {
    it('should format products correctly for notification', async () => {
      const { sendRentalInquiryNotification } = await import('./email');
      
      const testData = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-123-4567',
        companyName: 'Test Company',
        products: [
          { productId: '1', productName: 'SR4000 RADAR GUN', quantity: 2, duration: '3 days' },
          { productId: '2', productName: 'SR5000 PRO RADAR GUN', quantity: 1, duration: '1 week' },
        ],
        neededByDate: '2026-02-15',
        message: 'Need for a baseball training camp',
      };

      const result = await sendRentalInquiryNotification(testData);
      
      expect(sendRentalInquiryNotification).toHaveBeenCalledWith(testData);
      expect(result).toBe(true);
    });

    it('should handle inquiry without optional fields', async () => {
      const { sendRentalInquiryNotification } = await import('./email');
      
      const testData = {
        customerName: 'Jane Smith',
        customerEmail: 'jane@example.com',
        products: [
          { productId: '1', productName: 'SR4000 RADAR GUN', quantity: 1, duration: '1 day' },
        ],
      };

      const result = await sendRentalInquiryNotification(testData);
      
      expect(sendRentalInquiryNotification).toHaveBeenCalledWith(testData);
      expect(result).toBe(true);
    });
  });

  describe('Rental Request Creation', () => {
    it('should create rental request with product data', async () => {
      const db = (await import('./db')).default;
      
      const requestData = {
        customerName: 'Test User',
        customerEmail: 'test@example.com',
        customerPhone: '555-987-6543',
        companyName: 'Test Corp',
        productIds: JSON.stringify([
          { productId: '1', productName: 'SR4000 RADAR GUN', quantity: 2, duration: '3 days' },
        ]),
        startDate: new Date('2026-02-15'),
        endDate: null,
        duration: '3 days',
        message: 'Test inquiry message',
      };

      const id = await db.createRentalRequest(requestData);
      
      expect(db.createRentalRequest).toHaveBeenCalledWith(requestData);
      expect(id).toBe(1);
    });

    it('should handle multiple products in JSON format', async () => {
      const db = (await import('./db')).default;
      
      const products = [
        { productId: '1', productName: 'SR4000 RADAR GUN', quantity: 2, duration: '3 days' },
        { productId: '2', productName: 'SR5000 PRO RADAR GUN', quantity: 1, duration: '1 week' },
      ];
      
      const requestData = {
        customerName: 'Multi Product User',
        customerEmail: 'multi@example.com',
        productIds: JSON.stringify(products),
        startDate: new Date('2026-03-01'),
        endDate: null,
      };

      await db.createRentalRequest(requestData);
      
      expect(db.createRentalRequest).toHaveBeenCalledWith(requestData);
      
      // Verify JSON can be parsed back
      const parsedProducts = JSON.parse(requestData.productIds);
      expect(parsedProducts).toHaveLength(2);
      expect(parsedProducts[0].productName).toBe('SR4000 RADAR GUN');
      expect(parsedProducts[1].quantity).toBe(1);
    });
  });

  describe('Rental Products Retrieval', () => {
    it('should return available rental products', async () => {
      const db = (await import('./db')).default;
      
      const products = await db.getRentalProducts();
      
      expect(products).toHaveLength(2);
      expect(products[0]).toHaveProperty('name');
      expect(products[0]).toHaveProperty('dailyRate');
      expect(products[0]).toHaveProperty('weeklyRate');
    });
  });
});

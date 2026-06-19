import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sendOrderConfirmationEmail, sendAdminOrderNotification, sendShippingUpdateEmail } from './email';
import * as notification from './_core/notification';

// Mock the notification module
vi.mock('./_core/notification', () => ({
  notifyOwner: vi.fn().mockResolvedValue(true)
}));

describe('Email Notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should send order confirmation email', async () => {
    const orderData = {
      customerEmail: 'test@example.com',
      customerName: 'John Doe',
      orderNumber: 'SR-123456',
      items: [
        { productName: 'SR4000 RADAR GUN', quantity: 1, price: 319.99 }
      ],
      subtotal: 319.99,
      shipping: 0,
      tax: 19.20,
      total: 339.19,
      shippingAddress: '123 Main St, City, FL 12345'
    };

    const result = await sendOrderConfirmationEmail(orderData);
    expect(result).toBe(true);
  });

  it('should send admin order notification', async () => {
    const orderData = {
      orderNumber: 'SR-123456',
      customerName: 'John Doe',
      customerEmail: 'test@example.com',
      customerPhone: '555-1234',
      total: 339.19,
      items: [
        { productName: 'SR4000 RADAR GUN', quantity: 1, price: 319.99 }
      ],
      hearAboutUs: 'Google Search',
      shippingAddress: '123 Main St, City, FL 12345'
    };

    const result = await sendAdminOrderNotification(orderData);
    expect(result).toBe(true);
    expect(notification.notifyOwner).toHaveBeenCalledWith({
      title: 'New Order: SR-123456',
      content: expect.stringContaining('John Doe')
    });
  });

  it('should send shipping update email', async () => {
    const shippingData = {
      customerEmail: 'test@example.com',
      customerName: 'John Doe',
      orderNumber: 'SR-123456',
      trackingNumber: '1Z999AA10123456784',
      trackingCarrier: 'USPS'
    };

    const result = await sendShippingUpdateEmail(shippingData);
    expect(result).toBe(true);
    expect(notification.notifyOwner).toHaveBeenCalledWith({
      title: 'Order Shipped: SR-123456',
      content: expect.stringContaining('1Z999AA10123456784')
    });
  });

  it('should include referral source in admin notification', async () => {
    const orderData = {
      orderNumber: 'SR-789',
      customerName: 'Jane Smith',
      customerEmail: 'jane@example.com',
      customerPhone: '555-5678',
      total: 500.00,
      items: [
        { productName: 'SR5000 PRO', quantity: 1, price: 434.99 }
      ],
      hearAboutUs: 'Friend/Colleague Referral',
      shippingAddress: '456 Oak Ave, Town, FL 67890'
    };

    await sendAdminOrderNotification(orderData);
    expect(notification.notifyOwner).toHaveBeenCalledWith({
      title: expect.any(String),
      content: expect.stringContaining('Friend/Colleague Referral')
    });
  });
});

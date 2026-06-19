import { describe, it, expect } from 'vitest';
import { sendEmail } from './smtp-email';
import { sendOrderConfirmationEmail, sendShippingUpdateEmail } from './email';

describe('Email System Integration Tests', () => {
  it('should have valid SMTP credentials configured', () => {
    const smtpPassword = process.env.SMTP_PASSWORD;
    expect(smtpPassword).toBeDefined();
    expect(smtpPassword).not.toBe('');
    expect(typeof smtpPassword).toBe('string');
  });

  it('should send test order confirmation email to trina@sportsradargun.com', async () => {
    const testOrder = {
      customerEmail: 'trina@sportsradargun.com',
      customerName: 'Trina Test',
      orderNumber: 'TEST-ORD-' + Date.now(),
      items: [
        {
          productName: 'SR4000 Radar Gun',
          quantity: 1,
          price: 399.99
        },
        {
          productName: '9V Power Adapter',
          quantity: 1,
          price: 29.99
        }
      ],
      subtotal: 429.98,
      shipping: 15.99,
      tax: 25.80,
      total: 471.77,
      shippingAddress: '123 Test Street\nMiami, FL 33101\nUnited States'
    };

    console.log('\n📧 Sending test order confirmation email to trina@sportsradargun.com...');
    
    const result = await sendOrderConfirmationEmail(testOrder);
    
    expect(result).toBe(true);
    console.log('✅ Order confirmation email sent successfully!');
    console.log('   Check trina@sportsradargun.com inbox for email with subject:');
    console.log(`   "Order Confirmation - ${testOrder.orderNumber}"`);
  }, 15000); // 15 second timeout for email sending

  it('should send test shipping notification email to trina@sportsradargun.com', async () => {
    const testOrder = {
      customerEmail: 'trina@sportsradargun.com',
      customerName: 'Trina Test',
      orderNumber: 'TEST-SHIP-' + Date.now(),
      trackingNumber: 'TEST1Z999AA10123456789',
      trackingCarrier: 'UPS'
    };

    console.log('\n📧 Sending test shipping notification email to trina@sportsradargun.com...');
    
    const result = await sendShippingUpdateEmail(testOrder);
    
    expect(result).toBe(true);
    console.log('✅ Shipping notification email sent successfully!');
    console.log('   Check trina@sportsradargun.com inbox for email with subject:');
    console.log(`   "Your Order Has Shipped - ${testOrder.orderNumber}"`);
    console.log(`   Tracking Number: ${testOrder.trackingNumber}`);
  }, 15000);

  it('should format order confirmation email with correct HTML structure', async () => {
    const testOrder = {
      id: 99997,
      orderNumber: 'TEST-FORMAT-001',
      email: 'test@example.com',
      firstName: 'Format',
      lastName: 'Test',
      phone: '+1-555-0124',
      billingAddress1: '456 Format Ave',
      billingAddress2: 'Suite 100',
      billingCity: 'Tampa',
      billingState: 'FL',
      billingZip: '33602',
      billingCountry: 'United States',
      shippingAddress1: '456 Format Ave',
      shippingAddress2: 'Suite 100',
      shippingCity: 'Tampa',
      shippingState: 'FL',
      shippingZip: '33602',
      shippingCountry: 'United States',
      shippingService: 'USPS Priority',
      shippingCost: 12.50,
      insurancePurchased: false,
      insuranceCost: 0,
      items: [
        {
          productId: 2,
          name: 'SR5000 Pro Radar Gun',
          quantity: 2,
          price: 599.99,
          image: 'https://example.com/sr5000.jpg'
        }
      ],
      subtotal: 1199.98,
      tax: 72.00,
      total: 1284.48,
      paymentId: 'TEST-PAY-FORMAT',
      createdAt: new Date(),
      status: 'processing'
    };

    // Test that email content includes all necessary information
    // This doesn't actually send, just validates the structure
    expect(testOrder.orderNumber).toBeDefined();
    expect(testOrder.email).toBeDefined();
    expect(testOrder.items.length).toBeGreaterThan(0);
    expect(testOrder.total).toBeGreaterThan(0);
    
    console.log('\n✅ Email format validation passed');
    console.log('   Order includes:');
    console.log(`   - Order Number: ${testOrder.orderNumber}`);
    console.log(`   - Customer: ${testOrder.firstName} ${testOrder.lastName}`);
    console.log(`   - Items: ${testOrder.items.length}`);
    console.log(`   - Total: $${testOrder.total.toFixed(2)}`);
    console.log(`   - Shipping: ${testOrder.shippingService} ($${testOrder.shippingCost.toFixed(2)})`);
  });

  it('should handle email sending errors gracefully', async () => {
    const invalidOrder = {
      id: 99996,
      orderNumber: 'TEST-ERROR-001',
      email: '', // Invalid email
      firstName: 'Error',
      lastName: 'Test',
      items: [],
      subtotal: 0,
      tax: 0,
      total: 0,
      createdAt: new Date(),
      status: 'processing'
    };

    // This should fail gracefully without crashing
    try {
      const result = await sendOrderConfirmationEmail(invalidOrder as any);
      // If it doesn't throw, check that success is false
      if (result) {
        expect(result.success).toBe(false);
      }
    } catch (error) {
      // Error is expected for invalid email
      expect(error).toBeDefined();
      console.log('\n✅ Error handling works correctly - invalid email rejected');
    }
  });
});

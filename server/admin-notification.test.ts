import { describe, it, expect } from 'vitest';
import { sendAdminOrderNotification } from './email';

describe('Admin Order Notification Test', () => {
  it('should send order notification email to admin@sportsradarltd.com', async () => {
    console.log('\n📧 Testing Admin Order Notification Email...\n');

    const testOrderData = {
      orderNumber: 'ADMIN-TEST-' + Date.now(),
      customerName: 'Katrina Hamby',
      customerEmail: 'trina@sportsradargun.com',
      customerPhone: '352-503-6825',
      total: 358.07,
      items: [
        {
          productName: 'SR4000 RADAR GUN',
          quantity: 1,
          price: 319.99
        }
      ],
      hearAboutUs: 'Google Search',
      shippingAddress: '7397 S. Suncoast Blvd.\nHomosassa, FL 34446\nUnited States'
    };

    console.log(`Order Number: ${testOrderData.orderNumber}`);
    console.log(`Customer: ${testOrderData.customerName}`);
    console.log(`Total: $${testOrderData.total.toFixed(2)}`);
    console.log(`\nSending to: admin@sportsradarltd.com`);
    console.log('Also sending to: trina@sportsradargun.com (for verification)\n');

    const result = await sendAdminOrderNotification(testOrderData);

    if (result) {
      console.log('✅ Admin notification email sent successfully!');
      console.log('\n📬 Please check:');
      console.log('   - admin@sportsradarltd.com');
      console.log('   - Spam/junk folder if not in inbox');
      console.log('\nThe email should contain:');
      console.log('   - Order number and total');
      console.log('   - Customer information');
      console.log('   - Order items with prices');
      console.log('   - Shipping address');
      console.log('   - Action required notice');
    } else {
      console.log('❌ Failed to send admin notification email');
    }

    expect(result).toBe(true);
  }, 15000);
});

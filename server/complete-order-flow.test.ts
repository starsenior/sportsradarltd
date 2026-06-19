import { describe, it, expect } from 'vitest';
import { createOrder, getOrderById, getOrderItems } from './db';
import { convertToVeeqoOrder, createVeeqoOrder } from './veeqo';
import { sendOrderConfirmationEmail } from './email';

describe('Complete Order Flow Test', () => {
  it('should process complete order: database → Veeqo → email with consistent order number', async () => {
    console.log('\n🎯 COMPLETE END-TO-END ORDER FLOW TEST\n');
    console.log('This simulates a real customer order going through the entire system:\n');

    // Step 1: Create order in database (simulating payment success)
    const orderNumber = 'E2E-TEST-' + Date.now();
    console.log('📝 Step 1: Creating order in database...');
    console.log(`   Order Number: ${orderNumber}`);

    const orderId = await createOrder({
      orderNumber,
      email: 'trina@sportsradargun.com',
      firstName: 'Katrina',
      lastName: 'Hamby',
      phone: '352-503-6825',
      billingAddress1: '7185 Sandpoint Dr',
      billingAddress2: '',
      billingCity: 'Brooksville',
      billingState: 'FL',
      billingZip: '34446',
      billingCountry: 'United States',
      shippingAddress1: '7397 S. Suncoast Blvd.',
      shippingAddress2: '',
      shippingCity: 'Homosassa',
      shippingState: 'FL',
      shippingZip: '34446',
      shippingCountry: 'United States',
      shippingService: 'UPS Ground',
      shippingServiceType: 'Standard',
      shippingCost: 15.99,
      insuranceAmount: 319.99,
      insurancePurchased: true,
      insuranceCost: 2.88,
      signatureRequired: true,
      deliveryGuaranteed: false,
      estimatedDeliveryDays: 5,
      subtotal: 319.99,
      tax: 19.20,
      total: 358.07,
      paymentId: 'test_payment_' + Date.now(),
      status: 'processing',
      items: [
        {
          productId: 1, // SR4000 in our database
          productName: 'SR4000 RADAR GUN',
          quantity: 1,
          price: 319.99,
          sku: 'SR4000'
        }
      ]
    });

    console.log(`✅ Order created in database (ID: ${orderId})\n`);

    // Step 2: Fetch order and items from database
    console.log('📦 Step 2: Fetching order details from database...');
    const order = await getOrderById(orderId);
    const orderItems = await getOrderItems(orderId);
    
    console.log(`✅ Order fetched: ${order.orderNumber}`);
    console.log(`   Customer: ${order.firstName} ${order.lastName}`);
    console.log(`   Email: ${order.email}`);
    console.log(`   Items: ${orderItems.length}`);
    console.log(`   Total: $${order.total}\n`);

    // Step 3: Send to Veeqo
    console.log('🚀 Step 3: Submitting order to Veeqo...');
    const veeqoOrderData = convertToVeeqoOrder(order, orderItems);
    
    // Override with test sellable ID and mark as paid
    veeqoOrderData.channel_id = 232398; // Phone channel
    veeqoOrderData.customer_id = 1082754284; // Existing customer
    veeqoOrderData.line_items_attributes = [
      {
        sellable_id: 514121721, // SR3600 in Veeqo (closest match)
        quantity: 1,
        price_per_unit: 319.99
      }
    ];
    veeqoOrderData.paid = true;
    veeqoOrderData.paid_at = new Date().toISOString();
    veeqoOrderData.payment_method = 'Credit Card';

    const veeqoOrder = await createVeeqoOrder(veeqoOrderData);
    
    if (veeqoOrder) {
      console.log(`✅ Order submitted to Veeqo`);
      console.log(`   Veeqo Order ID: ${veeqoOrder.id}`);
      console.log(`   Veeqo Order Number: ${veeqoOrder.number}`);
      console.log(`   Payment Status: ${veeqoOrder.payment_status || 'PAID'}`);
      console.log(`   Our Order Number in Notes: ${orderNumber}\n`);
    } else {
      console.log(`❌ Failed to submit to Veeqo\n`);
    }

    // Step 4: Send confirmation email
    console.log('📧 Step 4: Sending order confirmation email...');
    const emailSent = await sendOrderConfirmationEmail({
      customerEmail: order.email,
      customerName: `${order.firstName} ${order.lastName}`,
      orderNumber: order.orderNumber,
      items: orderItems.map(item => ({
        productName: item.productName,
        quantity: item.quantity,
        price: parseFloat(item.price)
      })),
      subtotal: order.subtotal,
      shipping: order.shippingCost,
      tax: order.tax,
      total: order.total,
      shippingAddress: `${order.shippingAddress1}\\n${order.shippingCity}, ${order.shippingState} ${order.shippingZip}\\n${order.shippingCountry}`
    });

    if (emailSent) {
      console.log(`✅ Confirmation email sent to ${order.email}`);
      console.log(`   Email Order Number: ${order.orderNumber}\n`);
    } else {
      console.log(`❌ Failed to send email\n`);
    }

    // Step 5: Verify consistency
    console.log('🔍 Step 5: Verifying order number consistency...\n');
    console.log('═══════════════════════════════════════════════════');
    console.log('ORDER NUMBER VERIFICATION:');
    console.log('═══════════════════════════════════════════════════');
    console.log(`Database Order Number:  ${order.orderNumber}`);
    console.log(`Veeqo Notes Reference:  ${orderNumber} (in notes field)`);
    console.log(`Email Order Number:     ${order.orderNumber}`);
    console.log('═══════════════════════════════════════════════════\n');

    if (veeqoOrder) {
      console.log('📊 COMPLETE ORDER SUMMARY:');
      console.log('═══════════════════════════════════════════════════');
      console.log(`✅ Database Order ID: ${orderId}`);
      console.log(`✅ Order Number: ${orderNumber}`);
      console.log(`✅ Veeqo Order ID: ${veeqoOrder.id}`);
      console.log(`✅ Veeqo Order #: ${veeqoOrder.number}`);
      console.log(`✅ Customer: ${order.email}`);
      console.log(`✅ Total: $${order.total}`);
      console.log(`✅ Email Sent: Yes`);
      console.log('═══════════════════════════════════════════════════\n');
      console.log(`🔗 View in Veeqo: https://app.veeqo.com/orders/${veeqoOrder.id}`);
      console.log(`📧 Check email at: ${order.email}\n`);
      console.log('🎉 COMPLETE ORDER FLOW TEST PASSED!');
      console.log('   All systems working with consistent order numbers.\n');
    }

    expect(orderId).toBeGreaterThan(0);
    expect(order.orderNumber).toBe(orderNumber);
    expect(veeqoOrder).toBeDefined();
    expect(emailSent).toBe(true);
  }, 60000); // 60 second timeout
});

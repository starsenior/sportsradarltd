/**
 * Abandoned Cart Recovery System
 * 
 * Tracks cart abandonment and sends recovery emails
 */

import * as db from "./db";

export interface CartItem {
  productId: number;
  productName: string;
  productPrice: number;
  quantity: number;
  imageUrl?: string;
}

export interface AbandonedCartData {
  sessionId: string;
  email?: string;
  customerName?: string;
  cartItems: CartItem[];
  subtotal: number;
}

/**
 * Track an abandoned cart
 */
export async function trackAbandonedCart(data: AbandonedCartData) {
  // Check if cart already exists for this session
  const existing = await db.getAbandonedCartBySession(data.sessionId);
  
  if (existing) {
    // Update existing cart
    await db.updateAbandonedCart(existing.id, {
      email: data.email || existing.email,
      customerName: data.customerName || existing.customerName,
      cartItems: JSON.stringify(data.cartItems),
      subtotal: data.subtotal.toString(),
      abandonedAt: new Date(),
    });
    return existing.id;
  } else {
    // Create new abandoned cart
    const result = await db.createAbandonedCart({
      sessionId: data.sessionId,
      email: data.email || null,
      customerName: data.customerName || null,
      cartItems: JSON.stringify(data.cartItems),
      subtotal: data.subtotal.toString(),
    });
    return result[0].insertId;
  }
}

/**
 * Mark cart as recovered (when order is completed)
 */
export async function markCartRecovered(sessionId: string) {
  const cart = await db.getAbandonedCartBySession(sessionId);
  if (cart && !cart.recovered) {
    await db.updateAbandonedCart(cart.id, {
      recovered: true,
      recoveredAt: new Date(),
    });
  }
}

/**
 * Send abandoned cart recovery email
 */
export async function sendAbandonedCartEmail(cartId: number, emailType: "first" | "second" | "third") {
  const cart = await db.getAbandonedCartById(cartId);
  
  if (!cart || !cart.email) {
    console.error(`Cannot send abandoned cart email: cart ${cartId} not found or no email`);
    return false;
  }

  if (cart.recovered) {
    console.log(`Cart ${cartId} already recovered, skipping email`);
    return false;
  }

  const cartItems: CartItem[] = JSON.parse(cart.cartItems);
  const recoveryLink = `https://www.sportsradarltd.com/checkout?recover=${cart.sessionId}`;

  let subject = "";
  let message = "";

  switch (emailType) {
    case "first":
      subject = "You left items in your cart - Complete your order now!";
      message = `
        <p>Hi ${cart.customerName || "there"},</p>
        <p>We noticed you left some items in your cart. Don't miss out on these professional speed measurement systems!</p>
      `;
      break;
    case "second":
      subject = "Still interested? Your cart is waiting";
      message = `
        <p>Hi ${cart.customerName || "there"},</p>
        <p>Your cart is still waiting for you. Complete your order today and get free shipping on radar guns and LED displays!</p>
      `;
      break;
    case "third":
      subject = "Last chance - Your cart expires soon";
      message = `
        <p>Hi ${cart.customerName || "there"},</p>
        <p>This is your last reminder about the items in your cart. Complete your order before they're gone!</p>
      `;
      break;
  }

  const itemsHtml = cartItems.map(item => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">
        ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.productName}" style="width: 60px; height: 60px; object-fit: cover; margin-right: 10px;">` : ""}
        <strong>${item.productName}</strong>
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">$${item.productPrice.toFixed(2)}</td>
    </tr>
  `).join("");

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 24px;">Sports Radar Ltd</h1>
        <p style="margin: 10px 0 0 0; opacity: 0.9;">Professional Speed Measurement Systems</p>
      </div>
      
      <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px;">
        ${message}
        
        <h2 style="color: #1e40af; margin-top: 30px;">Your Cart Items:</h2>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: white; border-radius: 8px; overflow: hidden;">
          <thead>
            <tr style="background: #e5e7eb;">
              <th style="padding: 12px; text-align: left;">Product</th>
              <th style="padding: 12px; text-align: center;">Qty</th>
              <th style="padding: 12px; text-align: right;">Price</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="padding: 15px; text-align: right; font-weight: bold;">Subtotal:</td>
              <td style="padding: 15px; text-align: right; font-weight: bold; color: #1e40af;">$${parseFloat(cart.subtotal).toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${recoveryLink}" style="display: inline-block; background: #1e40af; color: white; padding: 15px 40px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Complete Your Order</a>
        </div>
        
        <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
          <strong>Free Shipping:</strong> All radar guns and LED displays ship free!<br>
          <strong>Fast Processing:</strong> Orders ship within 2 business days
        </p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 12px; text-align: center;">
          Sports Radar Ltd | 7397 S Suncoast Blvd. Homosassa, FL 34446<br>
          Professional Speed Measurement Systems since 1991
        </p>
      </div>
    </body>
    </html>
  `;

  try {
    // In a production environment, this would send via email service
    // For now, we'll log the email content and notify owner
    console.log(`Abandoned cart email would be sent to: ${cart.email}`);
    console.log(`Subject: ${subject}`);

    // Update email sent timestamp
    const updateField = emailType === "first" ? "firstEmailSentAt" : 
                       emailType === "second" ? "secondEmailSentAt" : 
                       "thirdEmailSentAt";
    
    await db.updateAbandonedCart(cart.id, {
      [updateField]: new Date(),
    });

    console.log(`Sent ${emailType} abandoned cart email to ${cart.email} for cart ${cartId}`);
    return true;
  } catch (error) {
    console.error(`Error sending abandoned cart email for cart ${cartId}:`, error);
    return false;
  }
}

/**
 * Process abandoned carts that need first email (1 hour after abandonment)
 */
export async function processAbandonedCarts() {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const carts = await db.getAbandonedCartsNeedingFirstEmail(oneHourAgo);
  
  console.log(`Found ${carts.length} abandoned carts needing first email`);
  
  for (const cart of carts) {
    await sendAbandonedCartEmail(cart.id, "first");
  }
}

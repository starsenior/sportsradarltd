import { sendEmail } from "./smtp-email";

import { COMPANY_INFO } from '../shared/constants';

interface OrderConfirmationData {
  customerEmail: string;
  customerName: string;
  orderNumber: string;
  items: Array<{ productName: string; quantity: number; price: number }>;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  shippingAddress: string;
}

interface ShippingUpdateData {
  customerEmail: string;
  customerName: string;
  orderNumber: string;
  trackingNumber: string;
  trackingCarrier: string;
}

interface AdminOrderData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  total: number;
  items: Array<{ productName: string; quantity: number; price: number }>;
  hearAboutUs: string;
  shippingAddress: string;
}

interface AbandonedCartData {
  customerEmail: string;
  customerName: string;
  items: Array<{ productName: string; quantity: number; price: number }>;
  subtotal: number;
  cartUrl: string;
}

interface ReviewNotificationData {
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
  reviewId: number;
  approvalUrl: string;
}

interface TwoFactorCodeData {
  email: string;
  name: string;
  code: string;
}

/**
 * Generate HTML email template
 */
function generateEmailHTML(content: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); color: white; padding: 30px 20px; text-align: center; }
    .content { background: #ffffff; padding: 30px 20px; }
    .footer { background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; }
    .button { display: inline-block; background: #1e40af; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .order-details { background: #f9fafb; padding: 15px; border-left: 4px solid #1e40af; margin: 20px 0; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    th { background: #f3f4f6; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">Sports Radar Ltd</h1>
      <p style="margin: 5px 0 0 0;">Professional Speed Measurement Systems</p>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p><strong>Sports Radar Ltd</strong></p>
      <p>7397 S Suncoast Blvd, Homosassa, FL 34446</p>
      <p>Trusted since 1991 for accurate speed measurement</p>
      <p style="margin-top: 15px; font-size: 11px;">This is an automated message. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

export async function sendOrderConfirmationEmail(data: OrderConfirmationData): Promise<boolean> {
  const itemsHTML = data.items
    .map(item => `
      <tr>
        <td>${item.productName}</td>
        <td style="text-align: center;">×${item.quantity}</td>
        <td style="text-align: right;">$${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `)
    .join('');

  const content = `
    <h2>Order Confirmation</h2>
    <p>Dear ${data.customerName},</p>
    <p>Thank you for your order! We've received your purchase and will process it within 2 business days.</p>
    
    <div class="order-details">
      <h3 style="margin-top: 0;">Order #${data.orderNumber}</h3>
      
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th style="text-align: center;">Quantity</th>
            <th style="text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHTML}
          <tr style="border-top: 2px solid #1e40af;">
            <td colspan="2"><strong>Subtotal</strong></td>
            <td style="text-align: right;"><strong>$${data.subtotal.toFixed(2)}</strong></td>
          </tr>
          <tr>
            <td colspan="2">Shipping</td>
            <td style="text-align: right;">${data.shipping === 0 ? '<strong>FREE</strong>' : '$' + data.shipping.toFixed(2)}</td>
          </tr>
          <tr>
            <td colspan="2">Tax</td>
            <td style="text-align: right;">$${data.tax.toFixed(2)}</td>
          </tr>
          <tr style="border-top: 2px solid #1e40af; font-size: 18px;">
            <td colspan="2"><strong>Total</strong></td>
            <td style="text-align: right;"><strong>$${data.total.toFixed(2)}</strong></td>
          </tr>
        </tbody>
      </table>
      
      <h4>Shipping Address:</h4>
      <p style="margin: 5px 0;">${data.shippingAddress.replace(/\n/g, '<br>')}</p>
    </div>
    
    <p>You'll receive another email with tracking information once your order ships.</p>
    <p>Thank you for choosing Sports Radar Ltd!</p>
  `;

  const html = generateEmailHTML(content);
  
  return await sendEmail({
    to: data.customerEmail,
    subject: `Order Confirmation - ${data.orderNumber}`,
    html,
  });
}

export async function sendAdminOrderNotification(data: AdminOrderData): Promise<boolean> {
  const itemsHTML = data.items
    .map(item => `
      <tr>
        <td>${item.productName}</td>
        <td style="text-align: center;">×${item.quantity}</td>
        <td style="text-align: right;">$${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `)
    .join('');

  const content = `
    <h2 style="color: #dc2626;">🔔 New Order Received!</h2>
    <p><strong>Order Number:</strong> ${data.orderNumber}</p>
    
    <div class="order-details">
      <h3 style="margin-top: 0;">Customer Information</h3>
      <p><strong>Name:</strong> ${data.customerName}</p>
      <p><strong>Email:</strong> ${data.customerEmail}</p>
      <p><strong>Phone:</strong> ${data.customerPhone}</p>
      <p><strong>How they heard about us:</strong> ${data.hearAboutUs}</p>
    </div>
    
    <div class="order-details">
      <h3 style="margin-top: 0;">Order Items</h3>
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th style="text-align: center;">Quantity</th>
            <th style="text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHTML}
          <tr style="border-top: 2px solid #1e40af; font-size: 18px;">
            <td colspan="2"><strong>Total</strong></td>
            <td style="text-align: right;"><strong>$${data.total.toFixed(2)}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <div class="order-details">
      <h3 style="margin-top: 0;">Shipping Address</h3>
      <p style="margin: 5px 0;">${data.shippingAddress.replace(/\n/g, '<br>')}</p>
    </div>
    
    <p style="margin-top: 20px; padding: 15px; background: #fef3c7; border-left: 4px solid #f59e0b;">
      <strong>⚠️ Action Required:</strong> Please process this order in Veeqo and prepare for shipment.
    </p>
  `;

  const html = generateEmailHTML(content);
  
  // Send email to admin
  return await sendEmail({
    to: COMPANY_INFO.emails.admin,
    subject: `🔔 New Order: ${data.orderNumber} - $${data.total.toFixed(2)}`,
    html,
  });
}

export async function sendShippingUpdateEmail(data: ShippingUpdateData): Promise<boolean> {
  const { normalizeCarrierName, generateTrackingUrl } = await import('./tracking-url');
  
  const carrierName = normalizeCarrierName(data.trackingCarrier);
  const trackingUrl = generateTrackingUrl(data.trackingCarrier, data.trackingNumber);
  
  const trackingButton = trackingUrl 
    ? `<a href="${trackingUrl}" class="button" style="display: inline-block; background: #1e40af; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0;">Track Your Package</a>`
    : '';
  
  const content = `
    <h2>Your Order Has Shipped! 📦</h2>
    <p>Dear ${data.customerName},</p>
    <p>Great news! Your order <strong>#${data.orderNumber}</strong> has been shipped and is on its way to you.</p>
    
    <div class="order-details">
      <h3 style="margin-top: 0;">Tracking Information</h3>
      <p><strong>Carrier:</strong> ${carrierName}</p>
      <p><strong>Tracking Number:</strong> ${data.trackingNumber}</p>
      ${trackingButton ? `<div style="text-align: center; margin: 20px 0;">${trackingButton}</div>` : ''}
      <p style="margin-top: 15px; font-size: 14px; color: #6b7280;">Your order will arrive within 5-7 business days.</p>
    </div>
    
    <p>Thank you for choosing Sports Radar Ltd!</p>
  `;

  const html = generateEmailHTML(content);
  
  return await sendEmail({
    to: data.customerEmail,
    subject: `Your Order Has Shipped - ${data.orderNumber}`,
    html,
  });
}

export async function sendAbandonedCartEmail(data: AbandonedCartData, emailType: 'first' | 'second' | 'third' = 'first'): Promise<boolean> {
  // Import unsubscribe footer function
  const { addUnsubscribeFooter } = await import('./marketing-email');
  
  const itemsHTML = data.items
    .map(item => `
      <tr>
        <td>${item.productName}</td>
        <td style="text-align: center;">×${item.quantity}</td>
        <td style="text-align: right;">$${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `)
    .join('');

  let heading = '';
  let message = '';
  
  switch (emailType) {
    case 'first':
      heading = 'You Left Items in Your Cart';
      message = 'We noticed you left some items in your shopping cart. Complete your order now to get these great products!';
      break;
    case 'second':
      heading = 'Still Interested?';
      message = 'Your cart is waiting! The items you selected are still available. Don\'t miss out on these professional speed measurement systems.';
      break;
    case 'third':
      heading = 'Last Chance!';
      message = 'This is your last reminder about the items in your cart. Complete your purchase today before they\'re gone!';
      break;
  }

  const content = `
    <h2>${heading}</h2>
    <p>Hi ${data.customerName},</p>
    <p>${message}</p>
    
    <table>
      <thead>
        <tr>
          <th>Product</th>
          <th style="text-align: center;">Quantity</th>
          <th style="text-align: right;">Price</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
        <tr style="border-top: 2px solid #1e40af; font-size: 16px;">
          <td colspan="2"><strong>Subtotal</strong></td>
          <td style="text-align: right;"><strong>$${data.subtotal.toFixed(2)}</strong></td>
        </tr>
      </tbody>
    </table>
    
    <div style="text-align: center;">
      <a href="${data.cartUrl}" class="button">Complete Your Order</a>
    </div>
    
    <p style="margin-top: 30px; padding: 15px; background: #f0f9ff; border-left: 4px solid #1e40af;">
      <strong>✓ Free Shipping</strong> on radar guns and displays<br>
      <strong>✓ Fast Processing</strong> - Ships within 2 business days<br>
      <strong>✓ Trusted Since 1991</strong> - Professional quality guaranteed
    </p>
  `;

  let html = generateEmailHTML(content);
  
  // Add unsubscribe footer for marketing compliance
  html = await addUnsubscribeFooter(html, data.customerEmail);
  
  return await sendEmail({
    to: data.customerEmail,
    subject: emailType === 'third' ? 'Last Chance - Complete Your Order' : 'Complete Your Order - Items Still in Cart',
    html,
  });
}

export async function sendReviewNotificationEmail(data: ReviewNotificationData): Promise<boolean> {
  const stars = '⭐'.repeat(data.rating);
  
  const html = `
    <h2>🌟 New Product Review Submitted</h2>
    <p><strong>Product:</strong> ${data.productName}</p>
    <p><strong>Customer:</strong> ${data.customerName}</p>
    <p><strong>Rating:</strong> ${stars} (${data.rating}/5)</p>
    <p><strong>Comment:</strong></p>
    <blockquote style="border-left: 3px solid #ddd; padding-left: 15px; color: #555;">${data.comment}</blockquote>
    <p style="margin-top: 20px;"><a href="${data.approvalUrl}" style="background: #1e40af; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Approve/Reject Review</a></p>
  `;

  return await sendEmail({
    to: COMPANY_INFO.emails.admin,
    subject: `🌟 New Review: ${data.productName} (${data.rating} stars)`,
    html,
  });
}

export async function sendPasswordResetEmail(email: string, resetToken: string): Promise<boolean> {
  // Get the base URL from environment or use default
  const baseUrl = process.env.VITE_APP_URL || 'https://sportsradarltd.com';
  const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;

  const content = `
    <h2 style="color: #1e40af; margin-bottom: 20px;">Password Reset Request</h2>
    
    <p>We received a request to reset your password for your Sports Radar Ltd account.</p>
    
    <p>Click the button below to reset your password. This link will expire in 1 hour.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetUrl}" 
         style="background-color: #1e40af; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
        Reset Password
      </a>
    </div>
    
    <p style="color: #666; font-size: 14px;">
      If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.
    </p>
    
    <p style="color: #666; font-size: 14px;">
      Or copy and paste this link into your browser:<br>
      <a href="${resetUrl}" style="color: #1e40af; word-break: break-all;">${resetUrl}</a>
    </p>
  `;

  const html = generateEmailHTML(content);
  
  return await sendEmail({
    to: email,
    subject: 'Reset Your Password - Sports Radar Ltd',
    html,
  });
}

export async function sendUserIdRecoveryEmail(email: string, name: string): Promise<boolean> {
  const content = `
    <h2 style="color: #1e40af; margin-bottom: 20px;">Your Account Information</h2>
    
    <p>Hello${name ? ` ${name}` : ''},</p>
    
    <p>We received a request for your account information. Here are your account details:</p>
    
    <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0; font-size: 14px; color: #666;">Email / User ID:</p>
      <p style="margin: 5px 0 0 0; font-size: 18px; font-weight: bold; color: #1e40af;">${email}</p>
    </div>
    
    <p>Use this email address to log in to your account.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${process.env.VITE_APP_URL || 'https://sportsradarltd.com'}/login" 
         style="background-color: #1e40af; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
        Go to Login
      </a>
    </div>
    
    <p style="color: #666; font-size: 14px;">
      If you didn't request this information, you can safely ignore this email. Your account remains secure.
    </p>
    
    <p style="color: #666; font-size: 14px;">
      If you're having trouble logging in, you can also use the "Forgot Password?" link on the login page to reset your password.
    </p>
  `;

  const html = generateEmailHTML(content);
  
  return await sendEmail({
    to: email,
    subject: 'Your Account Information - Sports Radar Ltd',
    html,
  });
}

/**
 * Send 2FA verification code email
 */
export async function sendTwoFactorCodeEmail(data: TwoFactorCodeData): Promise<boolean> {
  const content = `
    <h2 style="color: #1e40af; margin-top: 0;">Your Verification Code</h2>
    
    <p>Hello ${data.name || 'there'},</p>
    
    <p>You've requested to log in to your Sports Radar Ltd account. To complete your login, please enter the verification code below:</p>
    
    <div style="background-color: #f3f4f6; padding: 30px; border-radius: 8px; margin: 30px 0; text-align: center;">
      <p style="margin: 0; font-size: 14px; color: #666; text-transform: uppercase; letter-spacing: 1px;">Verification Code</p>
      <p style="margin: 10px 0 0 0; font-size: 36px; font-weight: bold; color: #1e40af; letter-spacing: 8px; font-family: 'Courier New', monospace;">${data.code}</p>
    </div>
    
    <p style="color: #dc2626; font-weight: bold;">⏰ This code will expire in 5 minutes.</p>
    
    <p style="color: #666; font-size: 14px;">
      <strong>Security tip:</strong> Never share this code with anyone. Sports Radar Ltd will never ask you for this code via phone or email.
    </p>
    
    <p style="color: #666; font-size: 14px;">
      If you didn't attempt to log in, please ignore this email and ensure your account password is secure. Consider changing your password if you suspect unauthorized access.
    </p>
  `;

  const html = generateEmailHTML(content);
  
  return await sendEmail({
    to: data.email,
    subject: 'Your Login Verification Code - Sports Radar Ltd',
    html,
  });
}

/**
 * Send account security notification email
 */
interface SecurityNotificationData {
  email: string;
  name: string;
  changeType: 'password' | 'email' | 'profile';
  ipAddress?: string;
  timestamp: Date;
}

export async function sendSecurityNotificationEmail(data: SecurityNotificationData): Promise<boolean> {
  const changeTypeText = {
    password: 'Your password was changed',
    email: 'Your email address was updated',
    profile: 'Your profile information was updated',
  };

  const content = `
    <h2 style="color: #dc2626; margin-top: 0;">⚠️ Account Security Alert</h2>
    
    <p>Hello ${data.name},</p>
    
    <p><strong>${changeTypeText[data.changeType]}</strong></p>
    
    <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0;">
      <p style="margin: 0; font-weight: bold; color: #991b1b;">Change Details:</p>
      <p style="margin: 10px 0 0 0; color: #7f1d1d;">
        <strong>Type:</strong> ${changeTypeText[data.changeType]}<br>
        <strong>Time:</strong> ${data.timestamp.toLocaleString('en-US', { 
          dateStyle: 'full', 
          timeStyle: 'long',
          timeZone: 'America/New_York'
        })}<br>
        ${data.ipAddress ? `<strong>IP Address:</strong> ${data.ipAddress}<br>` : ''}
      </p>
    </div>
    
    <div style="background-color: #fff7ed; border: 2px solid #f59e0b; padding: 20px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0; font-weight: bold; color: #92400e;">Did you make this change?</p>
      <p style="margin: 10px 0 0 0; color: #78350f;">
        If you made this change, you can safely ignore this email. Your account is secure.
      </p>
    </div>
    
    <div style="background-color: #fef2f2; border: 2px solid #dc2626; padding: 20px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0; font-weight: bold; color: #991b1b;">⚠️ If you did NOT make this change:</p>
      <p style="margin: 10px 0 0 0; color: #7f1d1d;">
        Your account may have been compromised. Please take the following actions immediately:
      </p>
      <ol style="color: #7f1d1d; margin: 10px 0 0 20px;">
        <li style="margin-bottom: 8px;">Log in to your account and change your password</li>
        <li style="margin-bottom: 8px;">Review your recent account activity</li>
        <li style="margin-bottom: 8px;">Contact us immediately at ${COMPANY_INFO.emails.support}</li>
      </ol>
    </div>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${process.env.VITE_APP_URL || 'https://sportsradarltd.com'}/account/settings" 
         style="background-color: #dc2626; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
        Secure My Account
      </a>
    </div>
    
    <p style="color: #666; font-size: 14px; margin-top: 30px;">
      <strong>Security Tips:</strong>
    </p>
    <ul style="color: #666; font-size: 14px;">
      <li>Never share your password with anyone</li>
      <li>Use a unique, strong password for your account</li>
      <li>Be cautious of phishing emails asking for your credentials</li>
      <li>Enable two-factor authentication for added security</li>
    </ul>
    
    <p style="color: #666; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
      This is an automated security notification. If you have questions, please contact us at ${COMPANY_INFO.emails.support} or call ${COMPANY_INFO.phoneFormatted}.
    </p>
  `;

  const html = generateEmailHTML(content);
  
  return await sendEmail({
    to: data.email,
    subject: '🔒 Security Alert: Your Account Was Modified - Sports Radar Ltd',
    html,
  });
}

/**
 * Send password change confirmation email
 */
export async function sendPasswordChangeConfirmationEmail(data: {
  email: string;
  name: string;
}): Promise<boolean> {
  return sendSecurityNotificationEmail({
    email: data.email,
    name: data.name,
    changeType: 'password',
    timestamp: new Date(),
  });
}

/**
 * Send marketing/promotional email to customers
 */
export async function sendMarketingEmail({
  recipients,
  subject,
  message,
  promoCode,
  productImages,
  logoUrl,
}: {
  recipients: string[];
  subject: string;
  message: string;
  promoCode?: string;
  productImages?: { name: string; imageUrl: string }[];
  logoUrl?: string;
}) {
  const productImagesHtml = productImages && productImages.length > 0
    ? `
      <div style="margin: 30px 0;">
        <h3 style="color: #1e3a8a; margin-bottom: 20px;">Featured Products</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
          ${productImages.map(product => `
            <div style="text-align: center;">
              <img src="${product.imageUrl}" alt="${product.name}" style="max-width: 100%; height: auto; border-radius: 8px; margin-bottom: 10px;" />
              <p style="font-weight: 600; color: #1e3a8a;">${product.name}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `
    : '';

  const promoCodeHtml = promoCode
    ? `
      <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 30px 0;">
        <p style="margin: 0 0 10px 0; font-size: 18px; font-weight: 600;">Use Promo Code:</p>
        <p style="margin: 0; font-size: 32px; font-weight: bold; letter-spacing: 3px;">${promoCode}</p>
      </div>
    `
    : '';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
      <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td align="center" style="padding: 40px 0;">
            <table role="presentation" style="width: 600px; max-width: 100%; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <!-- Header with Logo -->
              <tr>
                <td style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 40px 20px; text-align: center;">
                  ${logoUrl ? `<img src="${logoUrl}" alt="Sports Radar Ltd" style="max-width: 200px; height: auto;" />` : '<h1 style="color: white; margin: 0;">Sports Radar Ltd</h1>'}
                </td>
              </tr>
              
              <!-- Content -->
              <tr>
                <td style="padding: 40px 30px;">
                  <div style="color: #374151; font-size: 16px; line-height: 1.6;">
                    ${message.split('\n').map(line => `<p style="margin: 0 0 15px 0;">${line}</p>`).join('')}
                  </div>
                  
                  ${productImagesHtml}
                  ${promoCodeHtml}
                  
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="https://sportsradarltd.com/products" style="display: inline-block; background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                      Shop Now
                    </a>
                  </div>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                  <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;">
                    Sports Radar Ltd - Professional Speed Measurement Systems
                  </p>
                  <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 12px;">
                    EST. 1987 | Phone: (416) 667-8600
                  </p>
                  <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                    <a href="https://sportsradarltd.com/unsubscribe" style="color: #9ca3af; text-decoration: underline;">Unsubscribe from marketing emails</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  // Send to all recipients
  const results = await Promise.allSettled(
    recipients.map(email =>
      sendEmail({
        to: email,
        subject,
        html,
      })
    )
  );

  const successful = results.filter(r => r.status === 'fulfilled').length;
  const failed = results.filter(r => r.status === 'rejected').length;

  return { successful, failed, total: recipients.length };
}

/**
 * Send delivery confirmation email
 */
export async function sendDeliveryConfirmationEmail(data: {
  customerEmail: string;
  customerName: string;
  orderNumber: string;
  trackingNumber?: string;
  deliveryDate: Date;
}): Promise<boolean> {
  const deliveryDateStr = data.deliveryDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const content = `
    <h2>Your Order Has Been Delivered! 📦✅</h2>
    <p>Dear ${data.customerName},</p>
    <p>Great news! Your order <strong>#${data.orderNumber}</strong> has been successfully delivered.</p>
    
    <div class="order-details">
      <h3 style="margin-top: 0;">Delivery Information</h3>
      <p><strong>Delivery Date:</strong> ${deliveryDateStr}</p>
      ${data.trackingNumber ? `<p><strong>Tracking Number:</strong> ${data.trackingNumber}</p>` : ''}
    </div>
    
    <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 20px; margin: 30px 0;">
      <h3 style="color: #16a34a; margin-top: 0;">✓ Delivery Confirmed</h3>
      <p style="margin: 0; color: #15803d;">
        Your package has been successfully delivered. If you haven't received it, please check with your building manager or neighbors.
      </p>
    </div>
    
    <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 30px 0;">
      <h3 style="color: #d97706; margin-top: 0;">📝 Register Your Product</h3>
      <p style="margin: 0 0 15px 0; color: #92400e;">
        Don't forget to register your product to activate your warranty and receive important updates.
      </p>
      <div style="text-align: center;">
        <a href="https://sportsradarltd.com/product-registration" 
           style="display: inline-block; background: #f59e0b; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
          Register Now
        </a>
      </div>
    </div>
    
    <p>If you have any questions or concerns about your order, please don't hesitate to contact us.</p>
    <p>Thank you for choosing Sports Radar Ltd!</p>
  `;

  const html = generateEmailHTML(content);
  
  return await sendEmail({
    to: data.customerEmail,
    subject: `Delivered: Your Order #${data.orderNumber} - Sports Radar Ltd`,
    html,
  });
}


/**
 * Send admin notification for new rental inquiry
 */
export async function sendRentalInquiryNotification(data: {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  companyName?: string;
  products: Array<{
    productId: string;
    productName: string;
    quantity: number;
    duration: string;
  }>;
  neededByDate?: string;
  message?: string;
}): Promise<boolean> {
  const productsHTML = data.products
    .map(p => `
      <tr>
        <td>${p.productName}</td>
        <td style="text-align: center;">${p.quantity}</td>
        <td style="text-align: center;">${p.duration}</td>
      </tr>
    `)
    .join('');

  const content = `
    <h2 style="color: #2563eb;">📋 New Rental Inquiry</h2>
    
    <div class="order-details">
      <h3 style="margin-top: 0;">Customer Information</h3>
      <p><strong>Name:</strong> ${data.customerName}</p>
      <p><strong>Email:</strong> <a href="mailto:${data.customerEmail}">${data.customerEmail}</a></p>
      ${data.customerPhone ? `<p><strong>Phone:</strong> <a href="tel:${data.customerPhone}">${data.customerPhone}</a></p>` : ''}
      ${data.companyName ? `<p><strong>Company:</strong> ${data.companyName}</p>` : ''}
    </div>
    
    <div class="order-details">
      <h3 style="margin-top: 0;">Equipment Requested</h3>
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th style="text-align: center;">Quantity</th>
            <th style="text-align: center;">Duration</th>
          </tr>
        </thead>
        <tbody>
          ${productsHTML}
        </tbody>
      </table>
      ${data.neededByDate ? `<p style="margin-top: 15px;"><strong>Needed By:</strong> ${new Date(data.neededByDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>` : ''}
    </div>
    
    ${data.message ? `
    <div class="order-details">
      <h3 style="margin-top: 0;">Additional Message</h3>
      <p style="white-space: pre-wrap;">${data.message}</p>
    </div>
    ` : ''}
    
    <p style="margin-top: 20px; padding: 15px; background: #dbeafe; border-left: 4px solid #2563eb;">
      <strong>📞 Action Required:</strong> Please contact this customer to discuss their rental needs and provide a quote.
    </p>
  `;

  const html = generateEmailHTML(content);
  
  return await sendEmail({
    to: COMPANY_INFO.emails.admin,
    subject: `📋 New Rental Inquiry from ${data.customerName}${data.companyName ? ` (${data.companyName})` : ''}`,
    html,
  });
}

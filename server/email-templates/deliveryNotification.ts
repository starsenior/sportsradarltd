import { COMPANY_INFO } from "../../shared/constants";

interface DeliveryNotificationData {
  customerName: string;
  orderNumber: string;
  trackingNumber: string;
  trackingCarrier: string;
  deliveredDate: string;
  orderUrl: string;
}

export function generateDeliveryNotificationEmail(data: DeliveryNotificationData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Order Has Been Delivered</title>
  <style>
    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      margin: 0;
      padding: 0;
      background-color: #f4f4f4;
    }
    .container {
      max-width: 600px;
      margin: 20px auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
      color: #ffffff;
      padding: 40px 30px;
      text-align: center;
    }
    .header h1 {
      margin: 0 0 10px 0;
      font-size: 28px;
      font-weight: 600;
    }
    .header p {
      margin: 0;
      font-size: 16px;
      opacity: 0.95;
    }
    .content {
      padding: 40px 30px;
    }
    .delivery-icon {
      text-align: center;
      font-size: 64px;
      margin-bottom: 20px;
    }
    .message {
      font-size: 16px;
      margin-bottom: 30px;
      text-align: center;
    }
    .order-details {
      background-color: #f8fafc;
      border-left: 4px solid #3b82f6;
      padding: 20px;
      margin: 30px 0;
      border-radius: 4px;
    }
    .order-details h3 {
      margin: 0 0 15px 0;
      color: #1e40af;
      font-size: 18px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #e2e8f0;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .detail-label {
      font-weight: 600;
      color: #64748b;
    }
    .detail-value {
      color: #1e293b;
      text-align: right;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
      color: #ffffff;
      text-decoration: none;
      padding: 14px 32px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 16px;
      text-align: center;
      margin: 20px 0;
      transition: transform 0.2s;
    }
    .cta-button:hover {
      transform: translateY(-2px);
    }
    .button-container {
      text-align: center;
    }
    .info-box {
      background-color: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .info-box p {
      margin: 0;
      font-size: 14px;
      color: #92400e;
    }
    .footer {
      background-color: #f8fafc;
      padding: 30px;
      text-align: center;
      border-top: 1px solid #e2e8f0;
    }
    .footer p {
      margin: 5px 0;
      font-size: 14px;
      color: #64748b;
    }
    .footer a {
      color: #3b82f6;
      text-decoration: none;
    }
    @media only screen and (max-width: 600px) {
      .container {
        margin: 0;
        border-radius: 0;
      }
      .header {
        padding: 30px 20px;
      }
      .content {
        padding: 30px 20px;
      }
      .detail-row {
        flex-direction: column;
      }
      .detail-value {
        text-align: left;
        margin-top: 5px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📦 Delivery Confirmed!</h1>
      <p>Your order has been successfully delivered</p>
    </div>
    
    <div class="content">
      <div class="delivery-icon">✅</div>
      
      <div class="message">
        <p>Hi ${data.customerName},</p>
        <p style="margin-top: 15px;">Great news! Your order from <strong>${COMPANY_INFO.name}</strong> has been delivered.</p>
      </div>
      
      <div class="order-details">
        <h3>Delivery Details</h3>
        <div class="detail-row">
          <span class="detail-label">Order Number:</span>
          <span class="detail-value">${data.orderNumber}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Delivered On:</span>
          <span class="detail-value">${data.deliveredDate}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Tracking Number:</span>
          <span class="detail-value">${data.trackingNumber}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Carrier:</span>
          <span class="detail-value">${data.trackingCarrier}</span>
        </div>
      </div>
      
      <div class="info-box">
        <p><strong>📋 Please inspect your package:</strong> Check that all items are in good condition. If you notice any issues, please contact us within 48 hours.</p>
      </div>
      
      <div class="button-container">
        <a href="${data.orderUrl}" class="cta-button">View Order Details</a>
      </div>
      
      <div style="margin-top: 30px; text-align: center; font-size: 14px; color: #64748b;">
        <p>We hope you enjoy your new radar equipment! In about two weeks, we'll send you a special offer for sharing your experience with a review.</p>
      </div>
    </div>
    
    <div class="footer">
      <p><strong>${COMPANY_INFO.name}</strong></p>
      <p>${COMPANY_INFO.tagline}</p>
      <p>${COMPANY_INFO.address.street}, ${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}</p>
      <p>Phone: ${COMPANY_INFO.phone} | Email: <a href="mailto:${COMPANY_INFO.email}">${COMPANY_INFO.email}</a></p>
      <p style="margin-top: 15px; font-size: 12px;">
        Questions? Contact us at <a href="mailto:${COMPANY_INFO.email}">${COMPANY_INFO.email}</a>
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

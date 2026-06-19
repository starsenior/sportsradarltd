/**
 * Hourly Cron Job: Check Delivery Status
 * 
 * This script runs every hour to:
 * 1. Find all orders with tracking numbers that aren't marked as delivered
 * 2. Check tracking status with carrier APIs (UPS, USPS, FedEx, DHL)
 * 3. Update order status to delivered when confirmed
 * 4. Send delivery notification email to customer
 * 5. Log results for monitoring
 * 
 * Schedule: Every hour at :00
 * Cron expression: 0 0 * * * * (every hour)
 */

import * as db from "../db";
import { checkTrackingStatus } from "../trackingChecker";
import { generateDeliveryNotificationEmail } from "../email-templates/deliveryNotification";
import { sendEmail } from "../smtp-email";

interface DeliveryCheckResult {
  orderId: number;
  orderNumber: string;
  status: "delivered" | "in_transit" | "error";
  message: string;
  emailSent?: boolean;
}

export async function checkDeliveries(): Promise<DeliveryCheckResult[]> {
  const results: DeliveryCheckResult[] = [];
  
  try {
    console.log("[checkDeliveries] Starting hourly delivery check...");
    
    // Get all undelivered orders with tracking
    const orders = await db.getUndeliveredOrdersWithTracking();
    
    if (orders.length === 0) {
      console.log("[checkDeliveries] No orders to check");
      return results;
    }
    
    console.log(`[checkDeliveries] Checking ${orders.length} orders...`);
    
    // Check each order
    for (const order of orders) {
      try {
        console.log(`[checkDeliveries] Checking order ${order.orderNumber} (${order.trackingCarrier} ${order.trackingNumber})`);
        
        // Check tracking status
        const trackingStatus = await checkTrackingStatus(
          order.trackingNumber!,
          order.trackingCarrier!
        );
        
        if (trackingStatus.error) {
          results.push({
            orderId: order.id,
            orderNumber: order.orderNumber,
            status: "error",
            message: trackingStatus.error,
          });
          console.error(`[checkDeliveries] Error checking order ${order.orderNumber}:`, trackingStatus.error);
          continue;
        }
        
        // If delivered, update order and send notification
        if (trackingStatus.delivered && trackingStatus.deliveredDate) {
          console.log(`[checkDeliveries] Order ${order.orderNumber} is delivered! Updating database...`);
          
          // Update order status
          await db.markOrderDelivered(order.id, trackingStatus.deliveredDate);
          
          // Get customer details
          const customer = await db.getCustomerById(order.customerId);
          
          if (customer) {
            try {
              // Generate and send delivery notification email
              const emailHtml = generateDeliveryNotificationEmail({
                customerName: customer.name,
                orderNumber: order.orderNumber,
                trackingNumber: order.trackingNumber!,
                trackingCarrier: order.trackingCarrier!,
                deliveredDate: trackingStatus.deliveredDate.toLocaleDateString(),
                orderUrl: `${process.env.VITE_APP_URL || 'https://sportsradarltd.com'}/account/orders/${order.id}`,
              });
              
              await sendEmail({
                to: customer.email,
                subject: `Your Order ${order.orderNumber} Has Been Delivered`,
                html: emailHtml,
              });
              
              results.push({
                orderId: order.id,
                orderNumber: order.orderNumber,
                status: "delivered",
                message: `Delivered on ${trackingStatus.deliveredDate.toLocaleDateString()}`,
                emailSent: true,
              });
              
              console.log(`[checkDeliveries] ✅ Order ${order.orderNumber} marked as delivered and email sent to ${customer.email}`);
            } catch (emailError) {
              // Order was marked delivered but email failed
              results.push({
                orderId: order.id,
                orderNumber: order.orderNumber,
                status: "delivered",
                message: `Delivered but email failed: ${emailError instanceof Error ? emailError.message : 'Unknown error'}`,
                emailSent: false,
              });
              
              console.error(`[checkDeliveries] Order ${order.orderNumber} marked delivered but email failed:`, emailError);
            }
          } else {
            results.push({
              orderId: order.id,
              orderNumber: order.orderNumber,
              status: "delivered",
              message: "Delivered but customer not found",
              emailSent: false,
            });
            
            console.error(`[checkDeliveries] Order ${order.orderNumber} delivered but customer not found`);
          }
        } else {
          // Still in transit
          results.push({
            orderId: order.id,
            orderNumber: order.orderNumber,
            status: "in_transit",
            message: trackingStatus.status,
          });
          
          console.log(`[checkDeliveries] Order ${order.orderNumber} still in transit: ${trackingStatus.status}`);
        }
      } catch (error) {
        results.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          status: "error",
          message: error instanceof Error ? error.message : "Unknown error",
        });
        
        console.error(`[checkDeliveries] Error processing order ${order.orderNumber}:`, error);
      }
    }
    
    console.log(`[checkDeliveries] Completed. Results:`, {
      total: results.length,
      delivered: results.filter(r => r.status === "delivered").length,
      inTransit: results.filter(r => r.status === "in_transit").length,
      errors: results.filter(r => r.status === "error").length,
    });
    
    return results;
  } catch (error) {
    console.error("[checkDeliveries] Fatal error:", error);
    throw error;
  }
}

// If run directly (for testing)
if (require.main === module) {
  checkDeliveries()
    .then(results => {
      console.log("\n=== Delivery Check Results ===");
      console.log(JSON.stringify(results, null, 2));
      process.exit(0);
    })
    .catch(error => {
      console.error("Fatal error:", error);
      process.exit(1);
    });
}

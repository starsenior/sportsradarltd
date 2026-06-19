/**
 * Tracking Sync Service
 * 
 * Main service that orchestrates tracking updates from Veeqo to website
 */

import { fetchRecentVeeqoOrders, extractTrackingInfo } from "./veeqo-tracking";
import { updateOrderTracking, getOrdersNeedingTracking, getOrderByNumber } from "./tracking-sync-db";
import { sendShippingUpdateEmail } from "./email";

/**
 * Sync tracking information from Veeqo for all recent orders
 * 
 * @param lookbackMinutes - How far back to check for updates (default: 60 minutes)
 * @returns Number of orders updated
 */
export async function syncTrackingFromVeeqo(lookbackMinutes: number = 60): Promise<number> {
  console.log(`🔄 Starting tracking sync (lookback: ${lookbackMinutes} minutes)...`);
  
  try {
    // Calculate the date to check from
    const sinceDate = new Date(Date.now() - lookbackMinutes * 60 * 1000);
    
    // Fetch orders from Veeqo that have been updated recently
    const veeqoOrders = await fetchRecentVeeqoOrders(sinceDate);
    
    if (veeqoOrders.length === 0) {
      console.log("✅ No orders to sync");
      return 0;
    }
    
    let updatedCount = 0;
    
    // Process each order
    for (const veeqoOrder of veeqoOrders) {
      try {
        // Extract tracking info from shipments
        const trackingInfo = extractTrackingInfo(veeqoOrder.shipments);
        
        // Skip if no tracking number
        if (!trackingInfo.trackingNumber) {
          continue;
        }
        
        // Get our order from database
        const ourOrder = await getOrderByNumber(veeqoOrder.number);
        
        if (!ourOrder) {
          console.log(`⚠️  Order ${veeqoOrder.number} not found in our database`);
          continue;
        }
        
        // Skip if we already have this tracking number
        if (ourOrder.trackingNumber === trackingInfo.trackingNumber) {
          continue;
        }
        
        // Update tracking in our database
        const updated = await updateOrderTracking(veeqoOrder.number, {
          trackingNumber: trackingInfo.trackingNumber,
          carrier: trackingInfo.carrier || "Unknown",
          shippedAt: trackingInfo.shippedAt || new Date(),
          trackingUrl: trackingInfo.trackingUrl || undefined,
        });
        
        if (updated) {
          updatedCount++;
          
          // Send tracking notification email to customer
          try {
            // Get customer email from order
            const db = await import("./db");
            const customer = await db.getCustomerById(ourOrder.customerId);
            if (customer) {
              await sendShippingUpdateEmail({
                customerEmail: customer.email,
                customerName: customer.name,
                orderNumber: ourOrder.orderNumber,
                trackingNumber: trackingInfo.trackingNumber,
                trackingCarrier: trackingInfo.carrier || "Unknown",
              });
            }
            console.log(`📧 Sent tracking email for order ${ourOrder.orderNumber}`);
          } catch (emailError) {
            console.error(`Failed to send tracking email for ${ourOrder.orderNumber}:`, emailError);
            // Don't fail the sync if email fails
          }
        }
      } catch (error) {
        console.error(`Error processing order ${veeqoOrder.number}:`, error);
        // Continue with next order
      }
    }
    
    console.log(`✅ Tracking sync complete: ${updatedCount} orders updated`);
    return updatedCount;
  } catch (error) {
    console.error("Error in tracking sync:", error);
    return 0;
  }
}

/**
 * Sync tracking for a specific order
 * 
 * @param orderNumber - Our order number (e.g., ORD-xxx)
 * @returns true if updated successfully
 */
export async function syncTrackingForOrder(orderNumber: string): Promise<boolean> {
  console.log(`🔄 Syncing tracking for order ${orderNumber}...`);
  
  try {
    // Get order from our database
    const ourOrder = await getOrderByNumber(orderNumber);
    
    if (!ourOrder) {
      console.error(`Order ${orderNumber} not found in database`);
      return false;
    }
    
    // Fetch from Veeqo
    const { fetchVeeqoOrderByNumber } = await import("./veeqo-tracking");
    const veeqoOrder = await fetchVeeqoOrderByNumber(orderNumber);
    
    if (!veeqoOrder) {
      console.error(`Order ${orderNumber} not found in Veeqo`);
      return false;
    }
    
    // Extract tracking info
    const trackingInfo = extractTrackingInfo(veeqoOrder.shipments);
    
    if (!trackingInfo.trackingNumber) {
      console.log(`No tracking number yet for order ${orderNumber}`);
      return false;
    }
    
    // Update in database
    const updated = await updateOrderTracking(orderNumber, {
      trackingNumber: trackingInfo.trackingNumber,
      carrier: trackingInfo.carrier || "Unknown",
      shippedAt: trackingInfo.shippedAt || new Date(),
      trackingUrl: trackingInfo.trackingUrl || undefined,
    });
    
    if (updated) {
      // Send email notification
      try {
        // Get customer email from order
        const db = await import("./db");
        const customer = await db.getCustomerById(ourOrder.customerId);
        if (customer) {
          await sendShippingUpdateEmail({
            customerEmail: customer.email,
            customerName: customer.name,
            orderNumber: orderNumber,
            trackingNumber: trackingInfo.trackingNumber,
            trackingCarrier: trackingInfo.carrier || "Unknown",
          });
        }
        console.log(`📧 Sent tracking email for order ${orderNumber}`);
      } catch (emailError) {
        console.error(`Failed to send tracking email:`, emailError);
      }
    }
    
    return updated;
  } catch (error) {
    console.error(`Error syncing tracking for order ${orderNumber}:`, error);
    return false;
  }
}

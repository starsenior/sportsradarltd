/**
 * Daily Cron Job: Check Review Requests
 * 
 * This script runs daily to:
 * 1. Find all orders that were delivered exactly 14 days ago
 * 2. Check if customer already received a review request
 * 3. Check if customer already submitted a review
 * 4. Send review request email with discount code
 * 5. Log results for monitoring
 * 
 * Schedule: Daily at 9:00 AM EST
 * Cron expression: 0 0 9 * * * (9:00 AM every day)
 */

import * as db from "../db";
import { processAutomatedReviewRequests } from "../review-requests";

interface ReviewRequestResult {
  customerId: number;
  customerEmail: string;
  orderNumber: string;
  status: "sent" | "skipped" | "error";
  reason?: string;
}

export async function checkReviewRequests(): Promise<ReviewRequestResult[]> {
  const results: ReviewRequestResult[] = [];
  
  try {
    console.log("[checkReviewRequests] Starting daily review request check...");
    
    // Calculate date range for orders delivered 14 days ago
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    fourteenDaysAgo.setHours(0, 0, 0, 0);
    
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);
    fifteenDaysAgo.setHours(0, 0, 0, 0);
    
    console.log(`[checkReviewRequests] Looking for orders delivered between ${fifteenDaysAgo.toDateString()} and ${fourteenDaysAgo.toDateString()}`);
    
    // Get all orders delivered 14 days ago
    const eligibleOrders = await db.getOrdersDeliveredInRange(fifteenDaysAgo, fourteenDaysAgo);
    
    if (eligibleOrders.length === 0) {
      console.log("[checkReviewRequests] No eligible orders found");
      return results;
    }
    
    console.log(`[checkReviewRequests] Found ${eligibleOrders.length} eligible orders`);
    
    // Process each order
    for (const order of eligibleOrders) {
      try {
        // Get customer details
        const customer = await db.getCustomerById(order.customerId);
        
        if (!customer) {
          results.push({
            customerId: order.customerId,
            customerEmail: "unknown",
            orderNumber: order.orderNumber,
            status: "error",
            reason: "Customer not found",
          });
          console.error(`[checkReviewRequests] Customer ${order.customerId} not found for order ${order.orderNumber}`);
          continue;
        }
        
        // Check if customer already received a review request
        if (customer.reviewRequestSent) {
          results.push({
            customerId: customer.id,
            customerEmail: customer.email,
            orderNumber: order.orderNumber,
            status: "skipped",
            reason: "Already sent review request",
          });
          console.log(`[checkReviewRequests] Skipping ${customer.email} - already sent review request`);
          continue;
        }
        
        // Check if customer already has a review
        const existingReviews = await db.getReviewsByCustomerEmail(customer.email);
        if (existingReviews && existingReviews.length > 0) {
          results.push({
            customerId: customer.id,
            customerEmail: customer.email,
            orderNumber: order.orderNumber,
            status: "skipped",
            reason: "Customer already submitted review",
          });
          console.log(`[checkReviewRequests] Skipping ${customer.email} - already has review`);
          continue;
        }
        
        // Send review request
        console.log(`[checkReviewRequests] Sending review request to ${customer.email} for order ${order.orderNumber}`);
        
        await processAutomatedReviewRequests({
          customerId: customer.id,
          customerEmail: customer.email,
          customerName: customer.name,
          orderNumber: order.orderNumber,
        });
        
        results.push({
          customerId: customer.id,
          customerEmail: customer.email,
          orderNumber: order.orderNumber,
          status: "sent",
        });
        
        console.log(`[checkReviewRequests] ✅ Review request sent to ${customer.email}`);
      } catch (error) {
        results.push({
          customerId: order.customerId,
          customerEmail: "error",
          orderNumber: order.orderNumber,
          status: "error",
          reason: error instanceof Error ? error.message : "Unknown error",
        });
        
        console.error(`[checkReviewRequests] Error processing order ${order.orderNumber}:`, error);
      }
    }
    
    console.log(`[checkReviewRequests] Completed. Results:`, {
      total: results.length,
      sent: results.filter(r => r.status === "sent").length,
      skipped: results.filter(r => r.status === "skipped").length,
      errors: results.filter(r => r.status === "error").length,
    });
    
    return results;
  } catch (error) {
    console.error("[checkReviewRequests] Fatal error:", error);
    throw error;
  }
}

// If run directly (for testing)
if (require.main === module) {
  checkReviewRequests()
    .then(results => {
      console.log("\n=== Review Request Results ===");
      console.log(JSON.stringify(results, null, 2));
      process.exit(0);
    })
    .catch(error => {
      console.error("Fatal error:", error);
      process.exit(1);
    });
}

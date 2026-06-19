/**
 * Database functions for tracking sync
 */

import { getDb } from "./db";
import { orders } from "../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * Update order tracking information
 * 
 * @param orderNumber - Our order number (e.g., ORD-xxx)
 * @param trackingInfo - Tracking details from Veeqo
 * @returns true if updated successfully
 */
export async function updateOrderTracking(
  orderNumber: string,
  trackingInfo: {
    trackingNumber: string;
    carrier: string;
    shippedAt: Date;
    trackingUrl?: string;
  }
): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");
    
    const result = await db
      .update(orders)
      .set({
        trackingNumber: trackingInfo.trackingNumber,
        trackingCarrier: trackingInfo.carrier,
        shippedAt: trackingInfo.shippedAt,
        status: "shipped",
        updatedAt: new Date(),
      })
      .where(eq(orders.orderNumber, orderNumber));

    console.log(`✅ Updated tracking for order ${orderNumber}: ${trackingInfo.trackingNumber}`);
    return true;
  } catch (error) {
    console.error(`Failed to update tracking for order ${orderNumber}:`, error);
    return false;
  }
}

/**
 * Get orders that need tracking updates (processing status, no tracking number)
 * 
 * @returns Array of order numbers that need tracking
 */
export async function getOrdersNeedingTracking(): Promise<string[]> {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");
    
    const result = await db
      .select({ orderNumber: orders.orderNumber })
      .from(orders)
      .where(eq(orders.status, "processing"));

    return result.map((r: any) => r.orderNumber);
  } catch (error) {
    console.error("Failed to get orders needing tracking:", error);
    return [];
  }
}

/**
 * Get order details by order number
 * 
 * @param orderNumber - Our order number
 * @returns Order details or null
 */
export async function getOrderByNumber(orderNumber: string) {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");
    
    const result = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    console.error(`Failed to get order ${orderNumber}:`, error);
    return null;
  }
}

#!/usr/bin/env node

/**
 * Automated Review Request Cron Job
 * 
 * This script should be scheduled to run daily (e.g., at 9 AM)
 * It processes orders delivered 10-14 days ago and sends review requests
 * with discount codes to eligible customers.
 * 
 * Schedule with cron:
 * 0 9 * * * cd /home/ubuntu/sportsradarltd-website && node cron-review-requests.mjs
 */

import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { eq, and, gte, lte, isNull } from 'drizzle-orm';
import { orders, customers } from './drizzle/schema.ts';

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL environment variable is not set');
  process.exit(1);
}

async function main() {
  console.log(`[${new Date().toISOString()}] Starting automated review request processor...`);
  
  const connection = await mysql.createConnection(DATABASE_URL);
  const db = drizzle(connection);
  
  try {
    // Calculate date range: 10-14 days ago
    const today = new Date();
    const fourteenDaysAgo = new Date(today);
    fourteenDaysAgo.setDate(today.getDate() - 14);
    const tenDaysAgo = new Date(today);
    tenDaysAgo.setDate(today.getDate() - 10);
    
    console.log(`Looking for orders delivered between ${fourteenDaysAgo.toISOString()} and ${tenDaysAgo.toISOString()}`);
    
    // Find eligible orders (delivered 10-14 days ago, customer hasn't received review request)
    const eligibleOrders = await db
      .select({
        orderId: orders.id,
        orderNumber: orders.orderNumber,
        customerId: orders.customerId,
        customerEmail: customers.email,
        customerName: customers.name,
        deliveredAt: orders.deliveredAt,
        reviewRequestSent: customers.reviewRequestSent,
      })
      .from(orders)
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .where(
        and(
          eq(orders.status, 'delivered'),
          gte(orders.deliveredAt, fourteenDaysAgo),
          lte(orders.deliveredAt, tenDaysAgo),
          isNull(customers.reviewRequestSent)
        )
      );
    
    console.log(`Found ${eligibleOrders.length} eligible orders for review requests`);
    
    if (eligibleOrders.length === 0) {
      console.log('No eligible orders found. Exiting.');
      await connection.end();
      return;
    }
    
    // Import the review request processor
    const { processAutomatedReviewRequests } = await import('./server/review-requests.ts');
    
    // Process each eligible order
    let successCount = 0;
    let errorCount = 0;
    
    for (const order of eligibleOrders) {
      try {
        console.log(`Processing order ${order.orderNumber} for customer ${order.customerEmail}...`);
        
        await processAutomatedReviewRequests({
          customerId: order.customerId,
          customerEmail: order.customerEmail,
          customerName: order.customerName,
          orderNumber: order.orderNumber,
        });
        
        successCount++;
        console.log(`✓ Successfully sent review request for order ${order.orderNumber}`);
      } catch (error) {
        errorCount++;
        console.error(`✗ Failed to process order ${order.orderNumber}:`, error);
      }
    }
    
    console.log(`\nProcessing complete:`);
    console.log(`  - Success: ${successCount}`);
    console.log(`  - Errors: ${errorCount}`);
    console.log(`  - Total: ${eligibleOrders.length}`);
    
  } catch (error) {
    console.error('Fatal error during review request processing:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

main().catch(console.error);

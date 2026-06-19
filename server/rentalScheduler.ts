/**
 * Rental Scheduler Service
 * Handles automated tasks: reminders, overdue charges, tracking, auto-refunds
 */

import cron from 'node-cron';
import { getDb } from './db';
import { rentalOrders, rentalSettings, rentalCharges, rentalEmailLog } from '../drizzle/schema';
import { eq, and, lt, sql } from 'drizzle-orm';
import * as rentalEmail from './rentalEmail';
import * as rentalSquare from './rentalSquare';

async function getSetting(key: string, defaultValue: string): Promise<string> {
  const db = await getDb();
  if (!db) return defaultValue;
  const result = await db.select().from(rentalSettings).where(eq(rentalSettings.settingKey, key)).limit(1);
  return result[0]?.settingValue || defaultValue;
}

async function sendDayBeforeReminders() {
  console.log('[Rental Scheduler] Running day-before reminders...');
  const db = await getDb();
  if (!db) return;
  
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const dayAfter = new Date(tomorrow);
  dayAfter.setDate(dayAfter.getDate() + 1);

  const orders = await db.select().from(rentalOrders).where(
    and(eq(rentalOrders.status, 'active'), sql`${rentalOrders.endDate} >= ${tomorrow.toISOString()} AND ${rentalOrders.endDate} < ${dayAfter.toISOString()}`)
  );

  for (const order of orders) {
    await rentalEmail.sendDayBeforeReminderEmail({
      id: order.id, orderNumber: order.orderNumber, customerEmail: order.customerEmail || '',
      customerName: order.customerName || '', productName: order.productName || '',
      endDate: new Date(order.endDate!), dailyRate: Number(order.dailyRate),
      returnLabelUrl: order.returnLabelUrl || undefined,
    });
  }
  console.log(`[Rental Scheduler] Sent ${orders.length} day-before reminders`);
}

async function checkOverdueRentals() {
  console.log('[Rental Scheduler] Checking overdue rentals...');
  const db = await getDb();
  if (!db) return;
  
  const now = new Date();
  const overdueOrders = await db.select().from(rentalOrders).where(and(eq(rentalOrders.status, 'active'), lt(rentalOrders.endDate, now)));

  for (const order of overdueOrders) {
    const endDate = new Date(order.endDate!);
    const daysOverdue = Math.ceil((now.getTime() - endDate.getTime()) / (1000 * 60 * 60 * 24));
    await db.update(rentalOrders).set({ status: 'overdue' }).where(eq(rentalOrders.id, order.id));
    
    const existingNotice = await db.select().from(rentalEmailLog).where(
      and(eq(rentalEmailLog.rentalOrderId, order.id), eq(rentalEmailLog.emailType, 'overdue_notice'), sql`DATE(${rentalEmailLog.sentAt}) = CURDATE()`)
    ).limit(1);

    if (existingNotice.length === 0) {
      await rentalEmail.sendOverdueNoticeEmail({
        id: order.id, orderNumber: order.orderNumber, customerEmail: order.customerEmail || '',
        customerName: order.customerName || '', productName: order.productName || '',
        endDate, dailyRate: Number(order.dailyRate), daysOverdue,
      });
    }
  }
  console.log(`[Rental Scheduler] Found ${overdueOrders.length} overdue rentals`);
}

async function processOverdueCharges() {
  console.log('[Rental Scheduler] Processing overdue charges...');
  const db = await getDb();
  if (!db) return;
  
  const now = new Date();
  const preChargeWarningDays = parseInt(await getSetting('preChargeWarningDays', '3'));
  
  const overdueOrders = await db.select().from(rentalOrders).where(
    and(eq(rentalOrders.status, 'overdue'), sql`${rentalOrders.stripePaymentMethodId} IS NOT NULL`)
  );

  for (const order of overdueOrders) {
    const endDate = new Date(order.endDate!);
    const daysOverdue = Math.ceil((now.getTime() - endDate.getTime()) / (1000 * 60 * 60 * 24));
    const dailyRate = Number(order.dailyRate);
    const totalCharged = Number(order.totalChargesAccrued || 0);
    const maxThreshold = Number(order.maxChargeThreshold);
    
    const warningDate = new Date(order.lastOverdueChargeDate || 0);
    const daysSinceWarning = Math.ceil((now.getTime() - warningDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSinceWarning < preChargeWarningDays) {
      continue;
    }
    
    const lastChargeDate = order.lastOverdueChargeDate ? new Date(order.lastOverdueChargeDate) : endDate;
    const daysToCharge = Math.ceil((now.getTime() - lastChargeDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysToCharge <= 0) continue;
    
    let amountToCharge = daysToCharge * dailyRate;
    
    if (totalCharged + amountToCharge >= maxThreshold) {
      amountToCharge = maxThreshold - totalCharged;
      const result = await rentalSquare.chargeCard({
        customerId: order.stripeCustomerId!, cardId: order.stripePaymentMethodId!,
        amount: amountToCharge, description: `Overdue charges for rental ${order.orderNumber}`,
      });
      
      if (result.success) {
        const newTotal = totalCharged + amountToCharge;
        await db.update(rentalOrders).set({
          status: 'completed', totalChargesAccrued: newTotal.toString(), lastOverdueChargeDate: now,
          contractClosedDueToMaxThreshold: true,
        }).where(eq(rentalOrders.id, order.id));
      }
    } else {
      const result = await rentalSquare.chargeCard({
        customerId: order.stripeCustomerId!, cardId: order.stripePaymentMethodId!,
        amount: amountToCharge, description: `Overdue charges for rental ${order.orderNumber}`,
      });
      
      if (result.success) {
        const newTotal = totalCharged + amountToCharge;
        await db.update(rentalOrders).set({ 
          totalChargesAccrued: newTotal.toString(), 
          lastOverdueChargeDate: now,
          totalOverdueDays: (order.totalOverdueDays || 0) + daysToCharge,
          totalOverdueCharges: (Number(order.totalOverdueCharges || 0) + amountToCharge).toString(),
        }).where(eq(rentalOrders.id, order.id));
        
        await db.insert(rentalCharges).values({
          rentalOrderId: order.id, 
          chargeType: 'overdue', 
          amount: amountToCharge.toString(),
          processingFee: (result.processingFee || 0).toString(), 
          stripePaymentIntentId: result.paymentIntentId, 
          status: 'succeeded',
          daysCharged: daysToCharge,
          chargedAt: now,
        });
      }
    }
  }
  console.log('[Rental Scheduler] Finished processing overdue charges');
}

async function sendShipByReminders() {
  console.log('[Rental Scheduler] Sending ship-by reminders...');
  const db = await getDb();
  if (!db) return;
  
  const now = new Date();
  const pendingOrders = await db.select().from(rentalOrders).where(and(eq(rentalOrders.status, 'pending'), sql`${rentalOrders.shipByDate} IS NOT NULL`));

  for (const order of pendingOrders) {
    const shipByDate = new Date(order.shipByDate!);
    const daysUntilShipBy = Math.ceil((shipByDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    // Send 2-day reminder
    if (daysUntilShipBy === 2 && !order.shipByNotificationSent2Days) {
      await rentalEmail.sendAdminShipByReminderEmail({
        id: order.id, orderNumber: order.orderNumber, customerName: order.customerName || '',
        productName: order.productName || '', requestedDeliveryDate: new Date(order.requestedDeliveryDate || order.startDate!),
        shipByDate, daysUntilShipBy, urgencyLevel: 'warning',
      });
      await db.update(rentalOrders).set({ shipByNotificationSent2Days: true }).where(eq(rentalOrders.id, order.id));
      console.log(`[Rental Scheduler] Sent 2-day ship-by reminder for order ${order.orderNumber}`);
    }
    
    // Send 1-day reminder
    if (daysUntilShipBy === 1 && !order.shipByNotificationSent1Day) {
      await rentalEmail.sendAdminShipByReminderEmail({
        id: order.id, orderNumber: order.orderNumber, customerName: order.customerName || '',
        productName: order.productName || '', requestedDeliveryDate: new Date(order.requestedDeliveryDate || order.startDate!),
        shipByDate, daysUntilShipBy, urgencyLevel: 'urgent',
      });
      await db.update(rentalOrders).set({ shipByNotificationSent1Day: true }).where(eq(rentalOrders.id, order.id));
      console.log(`[Rental Scheduler] Sent 1-day ship-by reminder for order ${order.orderNumber}`);
    }
    
    // Send same-day reminder (urgent)
    if (daysUntilShipBy === 0 && !order.shipByNotificationSentSameDay) {
      await rentalEmail.sendAdminShipByReminderEmail({
        id: order.id, orderNumber: order.orderNumber, customerName: order.customerName || '',
        productName: order.productName || '', requestedDeliveryDate: new Date(order.requestedDeliveryDate || order.startDate!),
        shipByDate, daysUntilShipBy, urgencyLevel: 'critical',
      });
      await db.update(rentalOrders).set({ shipByNotificationSentSameDay: true }).where(eq(rentalOrders.id, order.id));
      console.log(`[Rental Scheduler] Sent same-day ship-by reminder for order ${order.orderNumber}`);
    }
  }
}

async function processDamageReviewDeadlines() {
  console.log('[Rental Scheduler] Processing damage review deadlines...');
  const db = await getDb();
  if (!db) return;
  
  const now = new Date();
  const reviewWindowDays = parseInt(await getSetting('damageReviewWindowDays', '5'));
  
  const returnedOrders = await db.select().from(rentalOrders).where(
    and(eq(rentalOrders.status, 'returned'), eq(rentalOrders.damageReviewStatus, 'pending'), sql`${rentalOrders.returnDeliveredAt} IS NOT NULL`)
  );

  for (const order of returnedOrders) {
    const deliveredAt = new Date(order.returnDeliveredAt!);
    const reviewDeadline = new Date(deliveredAt);
    reviewDeadline.setDate(reviewDeadline.getDate() + reviewWindowDays);
    const daysRemaining = Math.ceil((reviewDeadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysRemaining <= 0) {
      if (order.stripePaymentIntentId && order.depositAmount) {
        const result = await rentalStripe.refundDeposit({
          paymentIntentId: order.stripePaymentIntentId, refundAmount: Number(order.depositAmount),
          reason: 'Auto-refund: review deadline passed',
        });
        if (result.success) {
          await db.update(rentalOrders).set({
            status: 'completed', damageReviewStatus: 'approved',
            depositRefundedAt: now, depositRefundAmount: order.depositAmount,
          }).where(eq(rentalOrders.id, order.id));
          await rentalEmail.sendDepositRefundEmail({
            id: order.id, orderNumber: order.orderNumber, customerEmail: order.customerEmail || '',
            customerName: order.customerName || '', depositAmount: Number(order.depositAmount),
          });
        }
      }
    } else if (daysRemaining <= 4) {
      await rentalEmail.sendAdminDamageReviewReminderEmail({
        id: order.id, orderNumber: order.orderNumber, customerName: order.customerName || '',
        productName: order.productName || '', deliveredAt, reviewDeadline, daysRemaining,
      });
    }
  }
}

export function initRentalScheduler() {
  console.log('[Rental Scheduler] Initializing...');
  cron.schedule('0 8 * * *', sendShipByReminders, { timezone: 'America/New_York' });
  cron.schedule('0 9 * * *', sendDayBeforeReminders, { timezone: 'America/New_York' });
  cron.schedule('0 10 * * *', checkOverdueRentals, { timezone: 'America/New_York' });
  cron.schedule('0 11 * * 2,5', processOverdueCharges, { timezone: 'America/New_York' });
  cron.schedule('0 18 * * *', processDamageReviewDeadlines, { timezone: 'America/New_York' });
  console.log('[Rental Scheduler] All jobs scheduled');
}

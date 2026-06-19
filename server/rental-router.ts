/**
 * Rental Router - tRPC endpoints for rental management
 */

import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from './_core/trpc';
import { getDb } from './db';
import * as dbHelpers from './db';
import { rentalProducts, rentalOrders, rentalEmailLog, rentalCharges, rentalSettings, products, rentalBundles, rentalRequests } from '../drizzle/schema';
import { eq, desc, sql, and } from 'drizzle-orm';
import * as rentalSquare from './rentalSquare';
import * as rentalEmail from './rentalEmail';
import { getUPSTransitTime, calculateShipByDate } from './ups';

export const rentalRouter = router({
  getProducts: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const rentalProds = await db.select().from(rentalProducts).where(eq(rentalProducts.isActive, true));
    const productIds = rentalProds.map(rp => rp.productId);
    const prods = productIds.length > 0 
      ? await db.select().from(products).where(sql`${products.id} IN (${sql.join(productIds.map(id => sql`${id}`), sql`, `)})`)
      : [];
    const productMap = new Map(prods.map(p => [p.id, p]));
    return rentalProds.map(rp => ({
      ...rp,
      product: productMap.get(rp.productId) || null
    }));
  }),

  getProduct: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const result = await db.select().from(rentalProducts).where(eq(rentalProducts.id, input.id)).limit(1);
    return result[0] || null;
  }),

  adminGetProducts: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    // Join with products table to get product names
    const rentalProds = await db.select().from(rentalProducts);
    const productIds = rentalProds.map(rp => rp.productId);
    const prods = productIds.length > 0 
      ? await db.select().from(products).where(sql`${products.id} IN (${sql.join(productIds.map(id => sql`${id}`), sql`, `)})`)
      : [];
    const productMap = new Map(prods.map(p => [p.id, p]));
    return rentalProds.map(rp => ({
      ...rp,
      product: productMap.get(rp.productId) || null
    }));
  }),

  // Get all products available for rental (from main products table)
  adminGetAvailableProducts: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    // Get products that are not already rental products
    const existingRentalProductIds = await db.select({ productId: rentalProducts.productId }).from(rentalProducts);
    const existingIds = existingRentalProductIds.map(r => r.productId);
    
    const allProducts = await db.select({
      id: products.id,
      productId: products.productId,
      name: products.name,
      price: products.price,
      category: products.category
    }).from(products);
    
    return allProducts.filter(p => !existingIds.includes(p.id));
  }),

  // Get bundles for a rental product (public - for customer-facing pages)
  getBundles: publicProcedure.input(z.object({ rentalProductId: z.number() })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const bundles = await db.select().from(rentalBundles)
      .where(and(eq(rentalBundles.mainProductId, input.rentalProductId), eq(rentalBundles.isActive, true)));
    if (bundles.length === 0) return [];
    
    const accessoryIds = bundles.map(b => b.accessoryProductId);
    const accessories = await db.select().from(products)
      .where(sql`${products.id} IN (${sql.join(accessoryIds.map(id => sql`${id}`), sql`, `)})`);
    const accessoryMap = new Map(accessories.map(a => [a.id, a]));
    
    return bundles.map(b => ({
      ...b,
      accessory: accessoryMap.get(b.accessoryProductId) || null
    })).sort((a, b) => a.displayOrder - b.displayOrder);
  }),

  // Get all bundles with product details (admin)
  adminGetBundles: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const bundles = await db.select().from(rentalBundles);
    if (bundles.length === 0) return [];
    
    // Get all rental products
    const rentalProds = await db.select().from(rentalProducts);
    const rentalProductMap = new Map(rentalProds.map(rp => [rp.id, rp]));
    
    // Get all products (main and accessories)
    const allProductIds = [...new Set([...bundles.map(b => b.accessoryProductId), ...rentalProds.map(rp => rp.productId)])];
    const allProducts = allProductIds.length > 0
      ? await db.select().from(products).where(sql`${products.id} IN (${sql.join(allProductIds.map(id => sql`${id}`), sql`, `)})`)
      : [];
    const productMap = new Map(allProducts.map(p => [p.id, p]));
    
    return bundles.map(b => {
      const rentalProd = rentalProductMap.get(b.mainProductId);
      return {
        ...b,
        mainProduct: rentalProd ? { ...rentalProd, product: productMap.get(rentalProd.productId) } : null,
        accessory: productMap.get(b.accessoryProductId) || null
      };
    });
  }),

  // Add a bundle
  adminAddBundle: protectedProcedure.input(z.object({
    mainProductId: z.number(),
    accessoryProductId: z.number(),
    accessoryDailyRate: z.number().positive(),
    accessoryWeeklyRate: z.number().positive(),
    displayOrder: z.number().default(0),
    isActive: z.boolean().default(true)
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    // Check if bundle already exists
    const existing = await db.select().from(rentalBundles)
      .where(and(eq(rentalBundles.mainProductId, input.mainProductId), eq(rentalBundles.accessoryProductId, input.accessoryProductId)))
      .limit(1);
    if (existing.length > 0) throw new Error('This bundle already exists');
    
    await db.insert(rentalBundles).values(input);
    return { success: true };
  }),

  // Update a bundle
  adminUpdateBundle: protectedProcedure.input(z.object({
    id: z.number(),
    accessoryDailyRate: z.number().positive().optional(),
    accessoryWeeklyRate: z.number().positive().optional(),
    displayOrder: z.number().optional(),
    isActive: z.boolean().optional()
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const { id, ...updates } = input;
    await db.update(rentalBundles).set(updates).where(eq(rentalBundles.id, id));
    return { success: true };
  }),

  // Delete a bundle
  adminDeleteBundle: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    await db.delete(rentalBundles).where(eq(rentalBundles.id, input.id));
    return { success: true };
  }),

  // Get pricing multiplier settings
  adminGetPricingMultipliers: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const settings = await db.select().from(rentalSettings);
    const settingsMap = settings.reduce((acc, s) => ({ ...acc, [s.settingKey]: s.settingValue }), {} as Record<string, string>);
    
    return {
      dailyRateMultiplier: parseFloat(settingsMap['daily_rate_multiplier'] || '0.05'),
      weeklyRateMultiplier: parseFloat(settingsMap['weekly_rate_multiplier'] || '0.25'),
      contractPriceMultiplier: parseFloat(settingsMap['contract_price_multiplier'] || '0.8'),
      buyPriceMultiplier: parseFloat(settingsMap['buy_price_multiplier'] || '1.0'),
      depositMultiplier: parseFloat(settingsMap['deposit_multiplier'] || '0.25'),
    };
  }),

  // Update pricing multiplier settings
  adminUpdatePricingMultipliers: protectedProcedure.input(z.object({
    dailyRateMultiplier: z.number().min(0).max(10).optional(),
    weeklyRateMultiplier: z.number().min(0).max(10).optional(),
    contractPriceMultiplier: z.number().min(0).max(10).optional(),
    buyPriceMultiplier: z.number().min(0).max(10).optional(),
    depositMultiplier: z.number().min(0).max(10).optional(),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    const updates: { key: string; value: string }[] = [];
    if (input.dailyRateMultiplier !== undefined) updates.push({ key: 'daily_rate_multiplier', value: input.dailyRateMultiplier.toString() });
    if (input.weeklyRateMultiplier !== undefined) updates.push({ key: 'weekly_rate_multiplier', value: input.weeklyRateMultiplier.toString() });
    if (input.contractPriceMultiplier !== undefined) updates.push({ key: 'contract_price_multiplier', value: input.contractPriceMultiplier.toString() });
    if (input.buyPriceMultiplier !== undefined) updates.push({ key: 'buy_price_multiplier', value: input.buyPriceMultiplier.toString() });
    if (input.depositMultiplier !== undefined) updates.push({ key: 'deposit_multiplier', value: input.depositMultiplier.toString() });
    
    for (const { key, value } of updates) {
      // Try update first, then insert if not exists
      const result = await db.update(rentalSettings).set({ settingValue: value, updatedAt: new Date() }).where(eq(rentalSettings.settingKey, key));
      // If no rows updated, insert
      const existing = await db.select().from(rentalSettings).where(eq(rentalSettings.settingKey, key)).limit(1);
      if (!existing.length) {
        await db.insert(rentalSettings).values({ settingKey: key, settingValue: value });
      }
    }
    
    return { success: true };
  }),

  // Calculate prices based on MSRP and multipliers
  adminCalculatePrices: protectedProcedure.input(z.object({
    msrp: z.number().positive()
  })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    const settings = await db.select().from(rentalSettings);
    const settingsMap = settings.reduce((acc, s) => ({ ...acc, [s.settingKey]: s.settingValue }), {} as Record<string, string>);
    
    const dailyMultiplier = parseFloat(settingsMap['daily_rate_multiplier'] || '0.05');
    const weeklyMultiplier = parseFloat(settingsMap['weekly_rate_multiplier'] || '0.25');
    const contractMultiplier = parseFloat(settingsMap['contract_price_multiplier'] || '0.8');
    const buyMultiplier = parseFloat(settingsMap['buy_price_multiplier'] || '1.0');
    const depositMultiplier = parseFloat(settingsMap['deposit_multiplier'] || '0.25');
    
    return {
      dailyRate: Math.round(input.msrp * dailyMultiplier * 100) / 100,
      weeklyRate: Math.round(input.msrp * weeklyMultiplier * 100) / 100,
      contractPrice: Math.round(input.msrp * contractMultiplier * 100) / 100,
      buyPrice: Math.round(input.msrp * buyMultiplier * 100) / 100,
      minimumDeposit: Math.round(input.msrp * depositMultiplier * 100) / 100,
    };
  }),

  adminUpdatePricing: protectedProcedure.input(z.object({
    id: z.number(), 
    dailyRate: z.number().optional(), 
    weeklyRate: z.number().optional(),
    contractPrice: z.number().optional(),
    buyPrice: z.number().optional(),
    purchasePrice: z.number().optional(), 
    minimumDeposit: z.number().optional(), 
    isActive: z.boolean().optional(),
    showOnProductPage: z.boolean().optional(),
    availableStandalone: z.boolean().optional(),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const { id, ...updates } = input;
    await db.update(rentalProducts).set({ ...updates, updatedAt: new Date() }).where(eq(rentalProducts.id, id));
    return { success: true };
  }),

  // Add new rental product with auto-calculated prices
  adminAddProduct: protectedProcedure.input(z.object({
    productId: z.number(), 
    dailyRate: z.number(),
    weeklyRate: z.number(), 
    contractPrice: z.number().optional(),
    buyPrice: z.number().optional(),
    purchasePrice: z.number(), 
    minimumDeposit: z.number(),
    showOnProductPage: z.boolean().optional(),
    availableStandalone: z.boolean().optional(),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    await db.insert(rentalProducts).values({
      productId: input.productId,
      dailyRate: input.dailyRate.toString(),
      weeklyRate: input.weeklyRate.toString(),
      contractPrice: input.contractPrice?.toString() || null,
      buyPrice: input.buyPrice?.toString() || null,
      purchasePrice: input.purchasePrice.toString(),
      minimumDeposit: input.minimumDeposit.toString(),
      isActive: true,
      showOnProductPage: input.showOnProductPage ?? false,
      availableStandalone: input.availableStandalone ?? true,
    });
    return { success: true };
  }),

  // Delete rental product
  adminDeleteProduct: protectedProcedure.input(z.object({
    id: z.number()
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    await db.delete(rentalProducts).where(eq(rentalProducts.id, input.id));
    return { success: true };
  }),

  // Get rental page content for editing
  adminGetRentalPageContent: protectedProcedure.input(z.object({
    id: z.number()
  })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const result = await db.select().from(rentalProducts).where(eq(rentalProducts.id, input.id)).limit(1);
    if (!result[0]) throw new Error('Rental product not found');
    
    // Get associated product details
    const product = await db.select().from(products).where(eq(products.id, result[0].productId)).limit(1);
    
    return {
      ...result[0],
      product: product[0] || null,
      rentalFeatures: result[0].rentalFeatures ? JSON.parse(result[0].rentalFeatures) : [],
      rentalFaqs: result[0].rentalFaqs ? JSON.parse(result[0].rentalFaqs) : [],
    };
  }),

  // Update rental page content
  adminUpdateRentalPageContent: protectedProcedure.input(z.object({
    id: z.number(),
    pageTitle: z.string().optional().nullable(),
    pageSubtitle: z.string().optional().nullable(),
    customDescription: z.string().optional().nullable(),
    rentalFeatures: z.array(z.string()).optional(),
    rentalTerms: z.string().optional().nullable(),
    rentalFaqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
    heroImage: z.string().optional().nullable(),
    showSpecifications: z.boolean().optional(),
    showQuoteForm: z.boolean().optional(),
    customCta: z.string().optional().nullable(),
    metaTitle: z.string().optional().nullable(),
    metaDescription: z.string().optional().nullable(),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    const { id, rentalFeatures, rentalFaqs, ...updates } = input;
    
    const dbUpdates: Record<string, any> = { ...updates, updatedAt: new Date() };
    
    if (rentalFeatures !== undefined) {
      dbUpdates.rentalFeatures = JSON.stringify(rentalFeatures);
    }
    if (rentalFaqs !== undefined) {
      dbUpdates.rentalFaqs = JSON.stringify(rentalFaqs);
    }
    
    await db.update(rentalProducts).set(dbUpdates).where(eq(rentalProducts.id, id));
    return { success: true };
  }),

  adminGetDashboardStats: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const [pending, active, overdue, returned, completed] = await Promise.all([
      db.select({ count: sql<number>`COUNT(*)` }).from(rentalOrders).where(eq(rentalOrders.status, 'pending')),
      db.select({ count: sql<number>`COUNT(*)` }).from(rentalOrders).where(eq(rentalOrders.status, 'active')),
      db.select({ count: sql<number>`COUNT(*)` }).from(rentalOrders).where(eq(rentalOrders.status, 'overdue')),
      db.select({ count: sql<number>`COUNT(*)` }).from(rentalOrders).where(eq(rentalOrders.status, 'returned')),
      db.select({ count: sql<number>`COUNT(*)` }).from(rentalOrders).where(eq(rentalOrders.status, 'completed')),
    ]);
    return { pending: pending[0]?.count || 0, active: active[0]?.count || 0, overdue: overdue[0]?.count || 0, returned: returned[0]?.count || 0, completed: completed[0]?.count || 0 };
  }),

  adminGetOrders: protectedProcedure.input(z.object({ status: z.string().optional(), limit: z.number().default(50), offset: z.number().default(0) })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    let query = db.select().from(rentalOrders);
    if (input.status) query = query.where(eq(rentalOrders.status, input.status)) as typeof query;
    return query.orderBy(desc(rentalOrders.createdAt)).limit(input.limit).offset(input.offset);
  }),

  adminGetOrder: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, input.id)).limit(1);
    if (!order[0]) return null;
    const emails = await db.select().from(rentalEmailLog).where(eq(rentalEmailLog.rentalOrderId, input.id)).orderBy(desc(rentalEmailLog.sentAt));
    const charges = await db.select().from(rentalCharges).where(eq(rentalCharges.rentalOrderId, input.id)).orderBy(desc(rentalCharges.createdAt));
    // Get tracking packages
    const trackingPackages = await dbHelpers.getRentalTrackingPackages(input.id);
    return { ...order[0], emails, charges, trackingPackages };
  }),

  // Multi-package tracking endpoints for rentals
  getTrackingPackages: protectedProcedure
    .input(z.object({ rentalOrderId: z.number(), packageType: z.enum(['outbound', 'return']).optional() }))
    .query(async ({ input }) => {
      return await dbHelpers.getRentalTrackingPackages(input.rentalOrderId, input.packageType);
    }),
  
  addTrackingPackage: protectedProcedure
    .input(z.object({
      rentalOrderId: z.number(),
      packageType: z.enum(['outbound', 'return']),
      trackingNumber: z.string().min(1),
      trackingCarrier: z.string().min(1),
      weight: z.number().optional(),
      length: z.number().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      const { rentalOrderId, packageType, trackingNumber, trackingCarrier, ...dimensions } = input;
      const db = await getDb();
      if (!db) throw new Error('Database not available');
      
      // Generate tracking URL based on carrier
      let trackingUrl = '';
      switch (trackingCarrier.toUpperCase()) {
        case 'UPS':
          trackingUrl = `https://www.ups.com/track?tracknum=${trackingNumber}`;
          break;
        case 'USPS':
          trackingUrl = `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`;
          break;
        case 'FEDEX':
          trackingUrl = `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`;
          break;
        case 'DHL':
          trackingUrl = `https://www.dhl.com/en/express/tracking.html?AWB=${trackingNumber}`;
          break;
      }
      
      const { insertId } = await dbHelpers.addRentalTrackingPackage({
        rentalOrderId,
        packageType,
        trackingNumber,
        trackingCarrier,
        trackingUrl,
        status: 'shipped',
        shippedAt: new Date(),
        ...dimensions,
      });
      
      // Update rental order status based on package type
      const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, rentalOrderId)).limit(1);
      if (order[0]) {
        if (packageType === 'outbound' && order[0].status === 'confirmed') {
          await db.update(rentalOrders).set({ status: 'shipped' }).where(eq(rentalOrders.id, rentalOrderId));
        }
      }
      
      return { id: insertId, success: true };
    }),
  
  updateTrackingPackage: protectedProcedure
    .input(z.object({
      id: z.number(),
      trackingNumber: z.string().optional(),
      trackingCarrier: z.string().optional(),
      status: z.enum(['pending', 'label_created', 'shipped', 'in_transit', 'delivered']).optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      
      // Update tracking URL if carrier changed
      if (data.trackingNumber && data.trackingCarrier) {
        let trackingUrl = '';
        switch (data.trackingCarrier.toUpperCase()) {
          case 'UPS':
            trackingUrl = `https://www.ups.com/track?tracknum=${data.trackingNumber}`;
            break;
          case 'USPS':
            trackingUrl = `https://tools.usps.com/go/TrackConfirmAction?tLabels=${data.trackingNumber}`;
            break;
          case 'FEDEX':
            trackingUrl = `https://www.fedex.com/fedextrack/?trknbr=${data.trackingNumber}`;
            break;
          case 'DHL':
            trackingUrl = `https://www.dhl.com/en/express/tracking.html?AWB=${data.trackingNumber}`;
            break;
        }
        (data as any).trackingUrl = trackingUrl;
      }
      
      await dbHelpers.updateRentalTrackingPackage(id, data as any);
      return { success: true };
    }),
  
  deleteTrackingPackage: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await dbHelpers.deleteRentalTrackingPackage(input.id);
      return { success: true };
    }),

  // End Contract - Complete workflow for ending a rental contract
  // Used when admin needs to manually close a contract (e.g., customer calls in)
  adminEndContract: protectedProcedure.input(z.object({
    orderId: z.number(),
    reason: z.enum(['returned_good', 'returned_damaged', 'buy_out', 'early_termination', 'max_threshold', 'other']),
    notes: z.string().optional(),
    damageDescription: z.string().optional(),
    damagePhotos: z.array(z.string()).optional(),
    depositAction: z.enum(['refund_full', 'refund_partial', 'keep_all']),
    depositRefundAmount: z.number().optional(),
    depositChargeAmount: z.number().optional(),
    // Buy-out specific fields
    isBuyOut: z.boolean().optional(),
    buyOutAmount: z.number().optional(), // Custom dollar amount for buy-out
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, input.orderId)).limit(1);
    if (!order[0]) throw new Error('Order not found');
    
    const now = new Date();
    let depositRefundAmount = 0;
    let depositChargeAmount = 0;
    const depositAmount = Number(order[0].depositAmount || order[0].deposit || 0);
    let buyOutChargeResult: any = null;
    
    // Handle Buy-Out scenario
    if (input.isBuyOut && input.buyOutAmount && input.buyOutAmount > 0) {
      // For buy-out: charge the card, keep deposit, no return needed
      try {
        // Charge the buy-out amount to customer's card
        if (order[0].stripePaymentMethodId && order[0].stripeCustomerId) {
          buyOutChargeResult = await rentalSquare.chargeCard({
            customerId: order[0].stripeCustomerId,
            cardId: order[0].stripePaymentMethodId,
            amount: input.buyOutAmount,
            description: `Buy-out for rental ${order[0].orderNumber}`,
          });
          
          // Log the buy-out charge
          await db.insert(rentalCharges).values({
            rentalOrderId: input.orderId,
            chargeType: 'buy_outright',
            amount: input.buyOutAmount.toString(),
            stripePaymentIntentId: buyOutChargeResult?.paymentIntentId || null,
            stripeChargeId: buyOutChargeResult?.chargeId || null,
            status: buyOutChargeResult?.success ? 'succeeded' : 'failed',
            failureReason: buyOutChargeResult?.error || null,
            chargedAt: now,
          });
        }
      } catch (error: any) {
        console.error('Failed to process buy-out charge:', error);
        throw new Error(`Failed to charge card for buy-out: ${error.message}`);
      }
      
      // For buy-out: deposit is kept (not refunded)
      depositRefundAmount = 0;
      depositChargeAmount = depositAmount;
      
      // Update order for buy-out
      await db.update(rentalOrders).set({
        status: 'completed',
        contractEndReason: 'buy_out',
        contractEndNotes: input.notes || `Customer purchased equipment for $${input.buyOutAmount.toFixed(2)}`,
        contractEndedAt: now,
        depositRefundAmount: '0',
        depositChargedAmount: depositAmount.toString(),
        depositRefunded: false,
        buyOutrightRequested: true,
        buyOutrightRequestedAt: now,
        buyOutrightAmount: input.buyOutAmount.toString(),
        buyOutrightPaidAt: buyOutChargeResult?.success ? now : null,
        damageReviewStatus: 'approved', // No damage review needed for buy-out
        damageReviewCompletedAt: now,
      }).where(eq(rentalOrders.id, input.orderId));
    } else {
      // Normal contract end (not buy-out)
      // Calculate deposit amounts based on action
      if (input.depositAction === 'refund_full') {
        depositRefundAmount = depositAmount;
        depositChargeAmount = 0;
      } else if (input.depositAction === 'refund_partial') {
        depositRefundAmount = input.depositRefundAmount || 0;
        depositChargeAmount = depositAmount - depositRefundAmount;
      } else {
        depositRefundAmount = 0;
        depositChargeAmount = depositAmount;
      }
      
      // Process deposit refund if applicable
      if (depositRefundAmount > 0 && order[0].stripePaymentIntentId) {
        try {
          await rentalSquare.refundPayment({
            paymentId: order[0].stripePaymentIntentId,
            refundAmount: depositRefundAmount,
            reason: `Contract ended: ${input.reason}${input.notes ? ' - ' + input.notes : ''}`
          });
        } catch (error) {
          console.error('Failed to process deposit refund:', error);
          // Continue with contract end even if refund fails - admin can manually process
        }
      }
      
      // Update order with contract end details
      await db.update(rentalOrders).set({
        status: 'completed',
        contractEndReason: input.reason,
        contractEndNotes: input.notes || null,
        contractEndedAt: now,
        depositRefundAmount: depositRefundAmount.toString(),
        depositChargedAmount: depositChargeAmount.toString(),
        depositRefunded: depositRefundAmount > 0,
        depositRefundedAt: depositRefundAmount > 0 ? now : null,
        damageDescription: input.damageDescription || null,
        damagePhotos: input.damagePhotos ? JSON.stringify(input.damagePhotos) : null,
        damageReviewStatus: input.reason === 'returned_damaged' ? 'damaged' : 'approved',
        damageReviewCompletedAt: now,
      }).where(eq(rentalOrders.id, input.orderId));
    }
    
    // Send contract ended email
    try {
      await rentalEmail.sendContractEndedEmail({
        id: order[0].id,
        orderNumber: order[0].orderNumber,
        customerEmail: order[0].customerEmail || '',
        customerName: order[0].customerName || '',
        productName: order[0].productName || '',
        reason: input.reason,
        notes: input.notes,
        depositRefundAmount,
        depositChargeAmount,
        totalCharges: Number(order[0].totalChargesAccrued || 0),
      });
      
      await db.update(rentalOrders).set({ contractEndEmailSent: true }).where(eq(rentalOrders.id, input.orderId));
    } catch (error) {
      console.error('Failed to send contract ended email:', error);
    }
    
    // Send deposit refund email if applicable
    if (depositRefundAmount > 0) {
      try {
        await rentalEmail.sendDepositRefundEmail({
          id: order[0].id,
          orderNumber: order[0].orderNumber,
          customerEmail: order[0].customerEmail || '',
          customerName: order[0].customerName || '',
          depositAmount: depositRefundAmount,
        });
        
        await db.update(rentalOrders).set({ depositRefundEmailSent: true }).where(eq(rentalOrders.id, input.orderId));
      } catch (error) {
        console.error('Failed to send deposit refund email:', error);
      }
    }
    
    return { 
      success: true,
      depositRefundAmount,
      depositChargeAmount,
      contractEndedAt: now.toISOString(),
      isBuyOut: input.isBuyOut || false,
      buyOutAmount: input.buyOutAmount || 0,
      buyOutChargeSuccess: buyOutChargeResult?.success || false,
    };
  }),

  // Get contract summary for end contract dialog
  adminGetContractSummary: protectedProcedure.input(z.object({
    orderId: z.number()
  })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, input.orderId)).limit(1);
    if (!order[0]) throw new Error('Order not found');
    
    const charges = await db.select().from(rentalCharges).where(eq(rentalCharges.rentalOrderId, input.orderId));
    
    const totalRentalCharges = charges
      .filter(c => c.chargeType === 'initial_rental' && c.status === 'succeeded')
      .reduce((sum, c) => sum + Number(c.amount || 0), 0);
    
    const totalOverdueCharges = charges
      .filter(c => c.chargeType === 'overdue' && c.status === 'succeeded')
      .reduce((sum, c) => sum + Number(c.amount || 0), 0);
    
    const totalDamageCharges = charges
      .filter(c => c.chargeType === 'damage' && c.status === 'succeeded')
      .reduce((sum, c) => sum + Number(c.amount || 0), 0);
    
    const totalBuyOutCharges = charges
      .filter(c => c.chargeType === 'buy_outright' && c.status === 'succeeded')
      .reduce((sum, c) => sum + Number(c.amount || 0), 0);
    
    // Get suggested buy-out price from rental product if available
    let suggestedBuyOutPrice = 0;
    const productIds = order[0].productIds ? JSON.parse(order[0].productIds) : [];
    if (productIds.length > 0) {
      const rentalProduct = await db.select().from(rentalProducts).where(eq(rentalProducts.productId, productIds[0])).limit(1);
      if (rentalProduct[0]?.buyPrice) {
        suggestedBuyOutPrice = Number(rentalProduct[0].buyPrice);
      }
    }
    
    return {
      orderNumber: order[0].orderNumber,
      customerName: order[0].customerName,
      customerEmail: order[0].customerEmail,
      customerPhone: order[0].customerPhone,
      productName: order[0].productName,
      startDate: order[0].startDate,
      endDate: order[0].endDate,
      status: order[0].status,
      depositAmount: Number(order[0].depositAmount || order[0].deposit || 0),
      totalRentalCharges,
      totalOverdueCharges,
      totalDamageCharges,
      totalBuyOutCharges,
      totalCharges: totalRentalCharges + totalOverdueCharges + totalDamageCharges + totalBuyOutCharges,
      overdueDays: order[0].totalOverdueDays || 0,
      suggestedBuyOutPrice,
      cardLast4: order[0].cardLast4,
      cardBrand: order[0].cardBrand,
      hasPaymentMethod: !!(order[0].stripePaymentMethodId && order[0].stripeCustomerId),
      charges: charges.map(c => ({
        id: c.id,
        type: c.chargeType,
        amount: Number(c.amount || 0),
        status: c.status,
        chargedAt: c.chargedAt,
        daysCharged: c.daysCharged,
      })),
    };
  }),

  adminProcessDamageReview: protectedProcedure.input(z.object({
    orderId: z.number(), status: z.enum(['approved', 'damaged']), damageDescription: z.string().optional(),
    damagePhotos: z.array(z.string()).optional(), depositChargeAmount: z.number().optional(), depositRefundAmount: z.number().optional(),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, input.orderId)).limit(1);
    if (!order[0]) throw new Error('Order not found');
    const now = new Date();
    
    if (input.status === 'approved') {
      if (order[0].stripePaymentIntentId && order[0].depositAmount) {
        await rentalSquare.refundPayment({ paymentId: order[0].stripePaymentIntentId, refundAmount: Number(order[0].depositAmount), reason: 'Approved return' });
      }
      await db.update(rentalOrders).set({ status: 'completed', damageReviewStatus: 'approved', depositRefundedAt: now, depositRefundAmount: order[0].depositAmount }).where(eq(rentalOrders.id, input.orderId));
      await rentalEmail.sendDepositRefundEmail({ id: order[0].id, orderNumber: order[0].orderNumber, customerEmail: order[0].customerEmail || '', customerName: order[0].customerName || '', depositAmount: Number(order[0].depositAmount) });
    } else {
      const chargeAmount = input.depositChargeAmount || 0;
      const refundAmount = input.depositRefundAmount || 0;
      if (refundAmount > 0 && order[0].stripePaymentIntentId) {
        await rentalSquare.refundPayment({ paymentId: order[0].stripePaymentIntentId, refundAmount, reason: `Partial refund - damage: ${input.damageDescription}` });
      }
      await db.update(rentalOrders).set({ status: 'completed', damageReviewStatus: 'damaged', damageDescription: input.damageDescription, damagePhotos: input.damagePhotos ? JSON.stringify(input.damagePhotos) : null, depositChargedAmount: chargeAmount.toString(), depositRefundAmount: refundAmount.toString(), depositRefundedAt: refundAmount > 0 ? now : null }).where(eq(rentalOrders.id, input.orderId));
      await rentalEmail.sendDamageReportEmail({ id: order[0].id, orderNumber: order[0].orderNumber, customerEmail: order[0].customerEmail || '', customerName: order[0].customerName || '', productName: order[0].productName || '', damageDescription: input.damageDescription || '', depositCharged: chargeAmount, depositRefunded: refundAmount });
    }
    return { success: true };
  }),

  adminGetSettings: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const settings = await db.select().from(rentalSettings);
    return settings.reduce((acc, s) => ({ ...acc, [s.settingKey]: s.settingValue }), {} as Record<string, string>);
  }),

  adminUpdateSetting: protectedProcedure.input(z.object({ key: z.string(), value: z.string() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    // Try update first
    await db.update(rentalSettings).set({ settingValue: input.value, updatedAt: new Date() }).where(eq(rentalSettings.settingKey, input.key));
    // Check if exists, if not insert
    const existing = await db.select().from(rentalSettings).where(eq(rentalSettings.settingKey, input.key)).limit(1);
    if (!existing.length) {
      await db.insert(rentalSettings).values({ settingKey: input.key, settingValue: input.value });
    }
    return { success: true };
  }),

  adminExportEmailAudit: protectedProcedure.input(z.object({ orderId: z.number() })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, input.orderId)).limit(1);
    if (!order[0]) throw new Error('Order not found');
    const emails = await db.select().from(rentalEmailLog).where(eq(rentalEmailLog.rentalOrderId, input.orderId)).orderBy(rentalEmailLog.sentAt);
    const charges = await db.select().from(rentalCharges).where(eq(rentalCharges.rentalOrderId, input.orderId)).orderBy(rentalCharges.createdAt);
    return { order: order[0], emails, charges, exportedAt: new Date().toISOString() };
  }),

  adminMarkShipped: protectedProcedure.input(z.object({ orderId: z.number(), trackingNumber: z.string(), carrier: z.string().default('UPS') })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const now = new Date();
    await db.update(rentalOrders).set({ status: 'active', outboundTrackingNumber: input.trackingNumber, outboundCarrier: input.carrier, shippedAt: now }).where(eq(rentalOrders.id, input.orderId));
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, input.orderId)).limit(1);
    if (order[0]) {
      await rentalEmail.sendReturnLabelEmail({ id: order[0].id, orderNumber: order[0].orderNumber, customerEmail: order[0].customerEmail || '', customerName: order[0].customerName || '', productName: order[0].productName || '', endDate: new Date(order[0].endDate!), returnLabelUrl: order[0].returnLabelUrl || undefined });
    }
    return { success: true };
  }),

  adminMarkReturnReceived: protectedProcedure.input(z.object({ orderId: z.number() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    await db.update(rentalOrders).set({ status: 'returned', returnDeliveredAt: new Date(), damageReviewStatus: 'pending' }).where(eq(rentalOrders.id, input.orderId));
    return { success: true };
  }),

  // Admin: Update outbound equipment condition
  adminUpdateOutboundCondition: protectedProcedure.input(z.object({
    orderId: z.number(),
    hasPreExistingDamage: z.boolean(),
    conditionNotes: z.string().optional(),
    conditionPhotos: z.array(z.string()).optional(),
  })).mutation(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    await db.update(rentalOrders).set({
      outboundHasPreExistingDamage: input.hasPreExistingDamage,
      outboundConditionNotes: input.conditionNotes || null,
      outboundConditionPhotos: input.conditionPhotos ? JSON.stringify(input.conditionPhotos) : null,
      outboundConditionRecordedAt: new Date(),
      outboundConditionRecordedBy: ctx.user?.id || null,
    }).where(eq(rentalOrders.id, input.orderId));
    return { success: true };
  }),

  // Customer: Create rental order with signature and payment
  createCustomerOrder: publicProcedure.input(z.object({
    productId: z.number(),
    rentalProductId: z.number(),
    rentalType: z.enum(['daily', 'weekly']),
    startDate: z.string(),
    rentalDays: z.number().min(1),
    customerName: z.string().min(1),
    customerEmail: z.string().email(),
    customerPhone: z.string().min(1),
    companyName: z.string().optional(),
    shippingAddress: z.object({
      address1: z.string().min(1),
      address2: z.string().optional(),
      city: z.string().min(1),
      state: z.string().min(1),
      zip: z.string().min(1),
      country: z.string().default('USA'),
    }),
    signatureType: z.enum(['drawn', 'typed']),
    signatureData: z.string().min(1),
    termsVersion: z.string(),
    damageInspectionInitials: z.string().min(2),
    financialObligationsInitials: z.string().min(2),
    // Delivery date and transit time
    requestedDeliveryDate: z.string().optional(), // When customer wants to receive it
    estimatedTransitDays: z.number().optional(), // UPS transit time estimate
    // Shipping selection
    shippingCarrier: z.string().optional(),
    shippingService: z.string().optional(),
    shippingCost: z.number().optional(),
    shippingGuaranteed: z.boolean().optional(),
    // Payment info
    stripeCustomerId: z.string().min(1),
    stripePaymentMethodId: z.string().min(1),
    cardLast4: z.string().length(4),
    cardBrand: z.string().min(1),
  })).mutation(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    // Get rental product pricing
    const rentalProduct = await db.select().from(rentalProducts).where(eq(rentalProducts.id, input.rentalProductId)).limit(1);
    if (!rentalProduct[0]) throw new Error('Rental product not found');
    
    // Get product name
    const product = await db.select().from(products).where(eq(products.id, input.productId)).limit(1);
    if (!product[0]) throw new Error('Product not found');
    
    // Calculate pricing
    const dailyRate = Number(rentalProduct[0].dailyRate);
    const weeklyRate = Number(rentalProduct[0].weeklyRate);
    const deposit = Number(rentalProduct[0].minimumDeposit);
    
    let rentalAmount = 0;
    if (input.rentalType === 'weekly') {
      const weeks = Math.ceil(input.rentalDays / 7);
      rentalAmount = weeks * weeklyRate;
    } else {
      rentalAmount = input.rentalDays * dailyRate;
    }
    const shippingCost = input.shippingCost || 0;
    const totalAmount = rentalAmount + shippingCost;
    
    // Calculate dates
    const startDate = new Date(input.startDate);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + input.rentalDays);
    
    // Generate order number
    const orderNumber = `RNT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    
    // Calculate ship-by date if delivery date and transit time provided
    let requestedDeliveryDate: Date | null = null;
    let shipByDate: Date | null = null;
    let estimatedTransitDays: number | null = null;
    
    if (input.requestedDeliveryDate && input.estimatedTransitDays) {
      requestedDeliveryDate = new Date(input.requestedDeliveryDate);
      estimatedTransitDays = input.estimatedTransitDays;
      shipByDate = calculateShipByDate(requestedDeliveryDate, estimatedTransitDays);
    }
    
    // Get IP address from request context
    const ipAddress = (ctx as any).req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || 
                      (ctx as any).req?.headers?.['x-real-ip'] || 
                      (ctx as any).req?.socket?.remoteAddress || 
                      'Unknown';
    const userAgent = (ctx as any).req?.headers?.['user-agent'] || 'Unknown';
    
    // Create the order
    const result = await db.insert(rentalOrders).values({
      orderNumber,
      productIds: JSON.stringify([input.productId]),
      productName: product[0].name,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      companyName: input.companyName || null,
      shippingAddress1: input.shippingAddress.address1,
      shippingAddress2: input.shippingAddress.address2 || null,
      shippingCity: input.shippingAddress.city,
      shippingState: input.shippingAddress.state,
      shippingZip: input.shippingAddress.zip,
      shippingCountry: input.shippingAddress.country,
      // Also store as JSON for backward compatibility
      shippingAddress: JSON.stringify(input.shippingAddress),
      rentalPeriodDays: input.rentalDays,
      rentalType: input.rentalType,
      startDate,
      endDate,
      dailyRate: dailyRate.toString(),
      weeklyRate: weeklyRate.toString(),
      subtotal: rentalAmount.toString(),
      deposit: deposit.toString(),
      totalAmount: (rentalAmount + deposit + shippingCost).toString(), // Include deposit and shipping in total
      depositAmount: deposit.toString(),
      outboundShipping: shippingCost.toString(),
      selectedShippingCarrier: input.shippingCarrier || null,
      selectedShippingService: input.shippingService || null,
      shippingGuaranteed: input.shippingGuaranteed || false,
      returnShipping: '0.00',
      status: 'pending',
      paymentStatus: 'pending',
      stripeCustomerId: input.stripeCustomerId,
      stripePaymentMethodId: input.stripePaymentMethodId,
      cardLast4: input.cardLast4,
      cardBrand: input.cardBrand,
      signatureType: input.signatureType,
      signatureData: input.signatureData,
      signatureIpAddress: ipAddress,
      signatureUserAgent: userAgent,
      signedAt: new Date(),
      termsAcceptedVersion: input.termsVersion,
      damageInspectionInitials: input.damageInspectionInitials,
      financialObligationsInitials: input.financialObligationsInitials,
      outboundHasPreExistingDamage: false,
      customerReportedDamageOnReceipt: false,
      receivedWithDamageAutoFlagged: false,
      // Delivery date tracking
      requestedDeliveryDate: requestedDeliveryDate,
      shipByDate: shipByDate,
      estimatedTransitDays: estimatedTransitDays,
    });
    
    const orderId = Number(result.insertId);
    
    // Process the payment (deposit + rental amount + shipping)
    const paymentResult = await rentalSquare.createRentalPayment({
      customerId: input.stripeCustomerId,
      cardId: input.stripePaymentMethodId,
      rentalAmount: rentalAmount,
      depositAmount: deposit,
      shippingAmount: shippingCost,
      returnShippingAmount: 0,
      description: `Rental: ${product[0].name} - Order ${orderNumber}`,
      metadata: {
        orderNumber,
        customerEmail: input.customerEmail,
        rentalAmount: rentalAmount.toString(),
        depositAmount: deposit.toString(),
        shippingAmount: shippingCost.toString(),
        orderId: orderId.toString(),
      },
    });
    
    if (!paymentResult.success) {
      // Payment failed - delete the order and throw error
      await db.delete(rentalOrders).where(eq(rentalOrders.id, orderId));
      throw new Error(paymentResult.error || 'Payment processing failed');
    }
    
    // Update order with payment info
    await db.update(rentalOrders).set({
      paymentStatus: 'paid',
      paymentIntentId: paymentResult.paymentIntentId,
      paymentMethod: `${input.cardBrand} ****${input.cardLast4}`,
    }).where(eq(rentalOrders.id, orderId));
    
    // Log the initial charge
    await db.insert(rentalCharges).values({
      rentalOrderId: orderId,
      chargeType: 'initial_rental',
      amount: (rentalAmount + deposit + shippingCost).toString(),
      stripePaymentIntentId: paymentResult.paymentIntentId || null,
      status: 'succeeded',
      chargedAt: new Date(),
    });
    
    // Send confirmation email with contract PDF attachment
    await rentalEmail.sendContractConfirmationEmail({
      id: orderId,
      orderNumber,
      customerEmail: input.customerEmail,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      companyName: input.companyName,
      productName: product[0].name,
      startDate,
      endDate,
      rentalPeriodDays: input.rentalDays,
      dailyRate,
      weeklyRate: input.rentalType === 'weekly' ? weeklyRate : undefined,
      totalAmount,
      depositAmount: deposit,
      shippingAddress: {
        address1: input.shippingAddress.address1,
        address2: input.shippingAddress.address2,
        city: input.shippingAddress.city,
        state: input.shippingAddress.state,
        zip: input.shippingAddress.zip,
        country: input.shippingAddress.country,
      },
      signatureType: input.signatureType,
      signatureData: input.signatureData,
      signatureIpAddress: ipAddress,
      signatureUserAgent: userAgent,
      signedAt: new Date(),
      termsVersion: input.termsVersion,
      damageInspectionInitials: input.damageInspectionInitials,
      financialObligationsInitials: input.financialObligationsInitials,
    });
    
    return { orderNumber, orderId };
  }),

  // Customer: Get order by order number
  getOrderByNumber: publicProcedure.input(z.object({
    orderNumber: z.string(),
  })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.orderNumber, input.orderNumber)).limit(1);
    return order[0] || null;
  }),

  // Customer: Get their rental orders
  getCustomerOrders: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    if (!ctx.user?.email) return [];
    return db.select().from(rentalOrders).where(eq(rentalOrders.customerEmail, ctx.user.email)).orderBy(desc(rentalOrders.createdAt));
  }),

  // Customer: Report received condition
  reportReceivedCondition: protectedProcedure.input(z.object({
    orderId: z.number(),
    hasDamage: z.boolean(),
    notes: z.string().optional(),
    photoUrls: z.array(z.string()).optional(),
  })).mutation(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    // Verify the order belongs to this customer
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, input.orderId)).limit(1);
    if (!order[0]) throw new Error('Order not found');
    if (order[0].customerEmail !== ctx.user?.email) throw new Error('Unauthorized');
    
    const now = new Date();
    
    // Check if photos are being uploaded on the same day as delivery
    // This auto-flags the item as "received with damage" for liability protection
    let autoFlagged = false;
    if (input.hasDamage && order[0].deliveredAt) {
      const deliveryDate = new Date(order[0].deliveredAt);
      const sameDay = (
        deliveryDate.getFullYear() === now.getFullYear() &&
        deliveryDate.getMonth() === now.getMonth() &&
        deliveryDate.getDate() === now.getDate()
      );
      // Also allow within 24 hours of delivery
      const within24Hours = (now.getTime() - deliveryDate.getTime()) <= (24 * 60 * 60 * 1000);
      autoFlagged = sameDay || within24Hours;
    }
    
    await db.update(rentalOrders).set({
      customerReportedDamageOnReceipt: input.hasDamage,
      customerReceivedConditionNotes: input.notes || null,
      customerReceivedConditionPhotos: input.photoUrls ? JSON.stringify(input.photoUrls) : null,
      customerConditionReportedAt: now,
      receivedWithDamageAutoFlagged: autoFlagged,
    }).where(eq(rentalOrders.id, input.orderId));
    
    // Notify admin if damage reported
    if (input.hasDamage) {
      await rentalEmail.sendAdminDamageReportNotification({
        orderId: order[0].id,
        orderNumber: order[0].orderNumber,
        customerName: order[0].customerName || '',
        productName: order[0].productName || '',
        notes: input.notes || '',
        autoFlagged,
      });
    }
    
    return { success: true, autoFlagged };
  }),

  // Download contract PDF
  downloadContract: protectedProcedure.input(z.object({
    orderId: z.number(),
  })).mutation(async ({ input, ctx }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    const order = await db.select().from(rentalOrders).where(eq(rentalOrders.id, input.orderId)).limit(1);
    if (!order[0]) throw new Error('Order not found');
    
    // Check authorization - either admin or the customer
    const isAdmin = ctx.user?.role === 'admin';
    const isCustomer = order[0].customerEmail === ctx.user?.email;
    if (!isAdmin && !isCustomer) throw new Error('Unauthorized');
    
    // Generate PDF
    const { generateRentalContractPdf } = await import('./rentalContractPdf');
    
    const pdfBuffer = await generateRentalContractPdf({
      orderNumber: order[0].orderNumber,
      customerName: order[0].customerName || '',
      customerEmail: order[0].customerEmail || '',
      customerPhone: order[0].customerPhone || undefined,
      companyName: order[0].companyName || undefined,
      productName: order[0].productName || '',
      startDate: new Date(order[0].startDate!),
      endDate: new Date(order[0].endDate!),
      rentalPeriodDays: Math.ceil((new Date(order[0].endDate!).getTime() - new Date(order[0].startDate!).getTime()) / (1000 * 60 * 60 * 24)),
      dailyRate: Number(order[0].dailyRate),
      weeklyRate: Number(order[0].weeklyRate) || undefined,
      deposit: Number(order[0].depositAmount || order[0].deposit || 0),
      totalAmount: Number(order[0].totalAmount) + Number(order[0].depositAmount || order[0].deposit || 0),
      shippingAddress: {
        address1: order[0].shippingAddress1 || '',
        address2: order[0].shippingAddress2 || undefined,
        city: order[0].shippingCity || '',
        state: order[0].shippingState || '',
        zip: order[0].shippingZip || '',
        country: order[0].shippingCountry || 'USA',
      },
      hasPreExistingDamage: order[0].outboundHasPreExistingDamage || false,
      outboundConditionNotes: order[0].outboundConditionNotes || undefined,
      outboundConditionPhotos: order[0].outboundConditionPhotos ? JSON.parse(order[0].outboundConditionPhotos) : undefined,
      customerReportedDamage: order[0].customerReportedDamageOnReceipt || false,
      customerConditionNotes: order[0].customerReceivedConditionNotes || undefined,
      customerConditionPhotos: order[0].customerReceivedConditionPhotos ? JSON.parse(order[0].customerReceivedConditionPhotos) : undefined,
      customerConditionReportedAt: order[0].customerConditionReportedAt ? new Date(order[0].customerConditionReportedAt) : undefined,
      receivedWithDamageAutoFlagged: order[0].receivedWithDamageAutoFlagged || false,
      deliveredAt: order[0].deliveredAt ? new Date(order[0].deliveredAt) : undefined,
      signatureType: order[0].signatureType as 'drawn' | 'typed',
      signatureData: order[0].signatureData || '',
      signatureIpAddress: order[0].signatureIpAddress || 'Unknown',
      signatureUserAgent: order[0].signatureUserAgent || undefined,
      signedAt: new Date(order[0].signedAt || order[0].createdAt),
      termsVersion: order[0].termsAcceptedVersion || '2026.01.01',
    });
    
    return {
      pdfBase64: pdfBuffer.toString('base64'),
      orderNumber: order[0].orderNumber,
    };
  }),

  // Quote request procedure
  requestQuote: publicProcedure.input(z.object({
    productId: z.number(),
    productName: z.string(),
    customerName: z.string(),
    customerEmail: z.string().email(),
    customerPhone: z.string().optional(),
    companyName: z.string().optional(),
    startDate: z.string().optional(),
    rentalDays: z.number(),
    rentalType: z.enum(['daily', 'weekly']),
    estimatedTotal: z.number(),
    message: z.string().optional(),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    // Create rental request record
    const result = await db.insert(rentalRequests).values({
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone || null,
      companyName: input.companyName || null,
      productIds: JSON.stringify([input.productId]),
      startDate: input.startDate ? new Date(input.startDate) : null,
      duration: `${input.rentalDays} days`,
      message: input.message || null,
      status: 'pending',
      quotedPrice: input.estimatedTotal.toFixed(2),
    });
    
    // Send email notification to admin
    try {
      await rentalEmail.sendQuoteRequestToAdmin({
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        companyName: input.companyName,
        productName: input.productName,
        startDate: input.startDate,
        rentalDays: input.rentalDays,
        rentalType: input.rentalType,
        estimatedTotal: input.estimatedTotal,
        message: input.message,
      });
    } catch (e) {
      console.error('Failed to send quote email to admin:', e);
    }
    
    // Send confirmation email to customer
    try {
      await rentalEmail.sendQuoteConfirmationToCustomer({
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        productName: input.productName,
        startDate: input.startDate,
        rentalDays: input.rentalDays,
        rentalType: input.rentalType,
        estimatedTotal: input.estimatedTotal,
      });
    } catch (e) {
      console.error('Failed to send quote confirmation to customer:', e);
    }
    
    return { success: true, requestId: result[0].insertId };
  }),

  // Get all rental requests (admin)
  getRequests: protectedProcedure.input(z.object({
    status: z.string().optional(),
  }).optional()).query(async ({ input, ctx }) => {
    if (ctx.user?.role !== 'admin') throw new Error('Unauthorized');
    
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    let query = db.select().from(rentalRequests);
    if (input?.status) {
      query = query.where(eq(rentalRequests.status, input.status as any));
    }
    
    const requests = await query.orderBy(desc(rentalRequests.createdAt));
    
    // Parse productIds and get product names
    return requests.map(r => {
      let productName = 'Unknown Product';
      try {
        const ids = JSON.parse(r.productIds || '[]');
        if (ids.length > 0) {
          productName = `Product ID: ${ids[0]}`;
        }
      } catch (e) {}
      return {
        ...r,
        productName,
        name: r.customerName,
        email: r.customerEmail,
        phone: r.customerPhone,
        company: r.companyName,
        rentalDays: r.duration ? parseInt(r.duration) : null,
        rentalType: 'daily',
        estimatedTotal: r.quotedPrice,
      };
    });
  }),

  // Update rental request status (admin)
  updateRequestStatus: protectedProcedure.input(z.object({
    requestId: z.number(),
    status: z.enum(['pending', 'contacted', 'quoted', 'confirmed', 'active', 'completed', 'cancelled', 'closed']),
    adminNotes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    if (ctx.user?.role !== 'admin') throw new Error('Unauthorized');
    
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    await db.update(rentalRequests).set({
      status: input.status as any,
      adminNotes: input.adminNotes || null,
      contactedAt: input.status === 'contacted' ? new Date() : undefined,
      completedAt: input.status === 'completed' ? new Date() : undefined,
    }).where(eq(rentalRequests.id, input.requestId));
    
    return { success: true };
  }),

  // Respond to rental request (admin)
  respondToRequest: protectedProcedure.input(z.object({
    requestId: z.number(),
    message: z.string(),
    adminNotes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    if (ctx.user?.role !== 'admin') throw new Error('Unauthorized');
    
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    // Get the request
    const request = await db.select().from(rentalRequests).where(eq(rentalRequests.id, input.requestId)).limit(1);
    if (!request[0]) throw new Error('Request not found');
    
    // Send response email to customer
    try {
      await rentalEmail.sendInquiryResponse({
        customerName: request[0].customerName,
        customerEmail: request[0].customerEmail,
        message: input.message,
      });
    } catch (e) {
      console.error('Failed to send response email:', e);
      throw new Error('Failed to send response email');
    }
    
    // Update status to contacted
    await db.update(rentalRequests).set({
      status: 'contacted',
      adminNotes: input.adminNotes || request[0].adminNotes,
      contactedAt: new Date(),
    }).where(eq(rentalRequests.id, input.requestId));
    
    return { success: true };
  }),

  // Get UPS transit time estimates for a destination zip code
  getTransitTime: publicProcedure.input(z.object({
    destinationZip: z.string().min(5).max(10),
    destinationCountry: z.string().default('US'),
  })).query(async ({ input }) => {
    const transitTimes = await getUPSTransitTime(input.destinationZip, input.destinationCountry);
    return transitTimes;
  }),

  // Calculate ship-by date for a requested delivery date
  calculateShipByDate: publicProcedure.input(z.object({
    requestedDeliveryDate: z.string(),
    transitDays: z.number().min(1),
  })).query(async ({ input }) => {
    const deliveryDate = new Date(input.requestedDeliveryDate);
    const shipByDate = calculateShipByDate(deliveryDate, input.transitDays);
    return {
      shipByDate: shipByDate.toISOString(),
      transitDays: input.transitDays,
    };
  }),
});
export type RentalRouter = typeof rentalRouter;

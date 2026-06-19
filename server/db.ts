import { eq, and, gte, lte, desc, asc, isNull, isNotNull, lt, not } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { sql, inArray } from "drizzle-orm";
import {
  InsertUser,
  users,
  products,
  InsertProduct,
  customers,
  InsertCustomer,
  orders,
  InsertOrder,
  orderItems,
  InsertOrderItem,
  salePrices,
  InsertSalePrice,
  hiddenKeywords,
  InsertHiddenKeyword,
  abandonedCarts,
  InsertAbandonedCart,
  promoCodes,
  InsertPromoCode,
  productBundles,
  InsertProductBundle,
  productViews,
  productRegistrations,
  documents,
  seoSections,
  staticPagesSeo,
  InsertStaticPageSeo,
  videoAnalytics,
  videoViews,
  mediaLibrary,
  InsertMediaLibraryItem,
  applicationNotes,
  InsertApplicationNote,
  applicationNoteProducts,
  InsertApplicationNoteProduct,
  applicationNoteSections,
  InsertApplicationNoteSection,
  applicationNoteSectionProducts,
  InsertApplicationNoteSectionProduct,
  backups,
  adminActivityLogs,
  InsertAdminActivityLog,
  addresses,
  InsertAddress,
  registrableProducts,
  InsertRegistrableProduct,
  siteSettings,
  faqs,
  InsertFAQ,
  faqAnalytics,
  InsertFAQAnalytics,
  InsertSiteSetting,
  videoMetadata,
  InsertVideoMetadata,
  packageBundles,
  InsertPackageBundle,
  packageBundleItems,
  InsertPackageBundleItem,
  caseStudies,
  InsertCaseStudy,
  rentalServices,
  InsertRentalService,
  rentalRequests,
  InsertRentalRequest,
  blogPosts,
  InsertBlogPost,
  socialMediaLinks,
  InsertSocialMediaLink,
  companySettings,
  InsertCompanySetting,
  companyEmails,
  InsertCompanyEmail,
  emailTemplates,
  InsertEmailTemplate,
  customerPurchaseHistory,
  InsertCustomerPurchaseHistory,
  marketingEmailQueue,
  InsertMarketingEmailQueue,
  emailSendTracking,
  InsertEmailSendTracking,
  marketingEmailSettings,
  InsertMarketingEmailSettings,
  flaggedPayments,
  InsertFlaggedPayment,
  FlaggedPayment,
  squareWebhookEvents,
  InsertSquareWebhookEvent,
  SquareWebhookEvent,
  rmaRequests,
  InsertRmaRequest,
  RmaRequest,
  rmaItems,
  InsertRmaItem,
  RmaItem,
  rmaImages,
  InsertRmaImage,
  RmaImage,
  rmaStatusHistory,
  InsertRmaStatusHistory,
  RmaStatusHistory,
  rmaEmailLog,
  InsertRmaEmailLog,
  RmaEmailLog,
  rmaChargeItems,
  InsertRmaChargeItem,
  RmaChargeItem,
  customRmaProducts,
  InsertCustomRmaProduct,
  CustomRmaProduct,
  masterRepairItems,
  InsertMasterRepairItem,
  MasterRepairItem,
  rmaShippingPackages,
  InsertRmaShippingPackage,
  RmaShippingPackage,
  orderTrackingPackages,
  InsertOrderTrackingPackage,
  OrderTrackingPackage,
  rentalTrackingPackages,
  InsertRentalTrackingPackage,
  RentalTrackingPackage,
  seoVerificationCodes,
  SeoVerificationCode,
  InsertSeoVerificationCode,
  seoBacklinks,
  SeoBacklink,
  InsertSeoBacklink,
  faqCategoryOrders,
  FaqCategoryOrder,
  InsertFaqCategoryOrder,
  companyPolicies,
  CompanyPolicy,
  InsertCompanyPolicy,
  companyHolidays,
  CompanyHoliday,
  InsertCompanyHoliday,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// Test database connection - returns success status and latency
export async function testDatabaseConnection(): Promise<{
  success: boolean;
  message: string;
  latency?: number;
}> {
  const startTime = Date.now();
  try {
    const db = await getDb();
    if (!db) {
      return {
        success: false,
        message: 'Database connection not available',
      };
    }
    
    // Execute a simple query to test the connection
    await db.execute(sql`SELECT 1`);
    const latency = Date.now() - startTime;
    
    return {
      success: true,
      message: `Connection successful (${latency}ms)`,
      latency,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Connection failed',
    };
  }
}

// OAuth-specific function - not used with custom auth
export async function upsertUser(user: InsertUser): Promise<void> {
  // Disabled for custom authentication
  throw new Error("upsertUser is disabled - use custom auth endpoints instead");

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {};
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    }
    // Role defaults to "user" in schema

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    if (!db) throw new Error("Database not available");
    await db!.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

// OAuth-specific function - not used with custom auth
export async function getUserByOpenId(openId: string) {
  // Disabled for custom authentication
  throw new Error("getUserByOpenId is disabled - use custom auth endpoints instead");
}

// Product queries
export async function getAllProducts() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select().from(products);
  return result;
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getProductByProductId(productId: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(products).where(eq(products.productId, productId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getProductsByCategory(category: string) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select().from(products).where(eq(products.category, category));
  return result;
}

export async function getFeaturedProducts() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select().from(products).where(eq(products.featured, true));
  return result;
}

export async function createProduct(product: InsertProduct) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(products).values(product);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

export async function updateProduct(id: number, product: Partial<InsertProduct>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(products).set(product).where(eq(products.id, id));
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(products).where(eq(products.id, id));
}

export async function updateProductDisplayOrder(id: number, displayOrder: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(products).set({ displayOrder }).where(eq(products.id, id));
}

// Customer queries
export async function createCustomer(customer: InsertCustomer) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(customers).values(customer);
  return result;
}

export async function getCustomerByEmail(email: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(customers).where(eq(customers.email, email)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllCustomers() {
  const database = await getDb();
  if (!database) return [];
  
  // Get all customers with their registration data (if any)
  const result = await database
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
      phone: customers.phone,
      billingAddress1: customers.billingAddress1,
      billingAddress2: customers.billingAddress2,
      billingCity: customers.billingCity,
      billingState: customers.billingState,
      billingZip: customers.billingZip,
      billingCountry: customers.billingCountry,
      shippingAddress1: customers.shippingAddress1,
      shippingAddress2: customers.shippingAddress2,
      shippingCity: customers.shippingCity,
      shippingState: customers.shippingState,
      shippingZip: customers.shippingZip,
      shippingCountry: customers.shippingCountry,
      emailMarketingOptIn: customers.emailMarketingOptIn,
      referralSource: customers.referralSource,
      referralSourceOther: customers.referralSourceOther,
      createdAt: customers.createdAt,
      // Registration data (may be null if customer hasn't registered a product)
      primaryUse: productRegistrations.primaryUse,
    })
    .from(customers)
    .leftJoin(productRegistrations, eq(customers.id, productRegistrations.customerId));
  
  return result;
}

export async function updateCustomerMarketingPreference(customerId: number, optIn: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(customers).set({ emailMarketingOptIn: optIn }).where(eq(customers.id, customerId));
}

export async function markReviewDiscountUsed(customerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(customers)
    .set({ 
      reviewDiscountUsed: true,
      updatedAt: new Date()
    })
    .where(eq(customers.id, customerId));
}

export async function updateCustomerReviewDiscount(
  customerId: number,
  data: {
    reviewDiscountCode: string;
    reviewDiscountExpiresAt: Date;
    reviewRequestSent: Date;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(customers)
    .set(data)
    .where(eq(customers.id, customerId));
}

export async function ensureCustomerExists(email: string, name: string | null, phone: string | null) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if customer already exists
  const existing = await getCustomerByEmail(email);
  if (existing) {
    return existing;
  }
  
  // Create new customer record
  await db.insert(customers).values({
    email,
    name: name || '',
    phone,
    emailMarketingOptIn: true, // Default to opted-in
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  
  // Return the newly created customer
  return await getCustomerByEmail(email);
}

// Order queries
export async function createOrder(order: InsertOrder) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(orders).values(order);
  return result;
}

export async function createOrderItem(item: InsertOrderItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(orderItems).values(item);
}

export async function getOrderById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getOrderByOrderNumber(orderNumber: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getOrdersByCustomerId(customerId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select().from(orders).where(eq(orders.customerId, customerId)).orderBy(desc(orders.createdAt));
  return result;
}

export async function getOrdersByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  return result;
}

export async function getAllOrders() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select().from(orders).orderBy(desc(orders.createdAt));
  return result;
}

export async function getOrderItems(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // Join with products table to get weight and dimensions for Veeqo
  const result = await db
    .select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productId: orderItems.productId,
      productName: orderItems.productName,
      sku: products.productId,
      quantity: orderItems.quantity,
      price: orderItems.productPrice,
      subtotal: orderItems.subtotal,
      cancelled: orderItems.cancelled,
      cancelledAt: orderItems.cancelledAt,
      cancellationReason: orderItems.cancellationReason,
      refundAmount: orderItems.refundAmount,
      createdAt: orderItems.createdAt,
      // Product details for Veeqo
      shippingWeight: products.shippingWeight,
      packageLength: products.packageLength,
      packageWidth: products.packageWidth,
      packageHeight: products.packageHeight,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, orderId));
  
  return result;
}

export async function updateOrderTracking(orderId: number, trackingNumber: string, trackingCarrier: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(orders).set({
    trackingNumber,
    trackingCarrier,
    status: "shipped",
    shippedAt: new Date(),
  }).where(eq(orders.id, orderId));
}

export async function updateOrderStatus(orderId: number, status: "pending" | "processing" | "shipped" | "delivered" | "cancelled") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(orders).set({ status }).where(eq(orders.id, orderId));
}

export async function markOrderDelivered(orderId: number, deliveredAt: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(orders).set({
    status: "delivered",
    deliveredAt,
  }).where(eq(orders.id, orderId));
}

export async function getUndeliveredOrdersWithTracking() {
  const db = await getDb();
  if (!db) return [];
  
  // Get orders that have tracking numbers but aren't marked as delivered yet
  const result = await db
    .select()
    .from(orders)
    .where(
      and(
        isNotNull(orders.trackingNumber),
        isNotNull(orders.trackingCarrier),
        eq(orders.status, "shipped"),
        isNull(orders.deliveredAt)
      )
    );
  
  return result;
}

export async function getOrdersDeliveredInRange(startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return [];
  
  // Get orders delivered within the specified date range
  const result = await db
    .select()
    .from(orders)
    .where(
      and(
        isNotNull(orders.deliveredAt),
        gte(orders.deliveredAt, startDate),
        lte(orders.deliveredAt, endDate)
      )
    );
  
  return result;
}

export async function getReviewsByCustomerEmail(email: string) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select()
    .from(reviews)
    .where(eq(reviews.customerEmail, email));
  
  return result;
}

export async function getOrderItemById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(orderItems).where(eq(orderItems.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function markOrderItemShipped(
  orderItemId: number,
  trackingNumber?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Note: shipped tracking moved to order level, not item level
  // await db.update(orderItems).set({
  //   shippedAt: new Date(),
  // }).where(eq(orderItems.id, orderItemId));
  
  // For now, just log the shipment
  console.log(`Order item ${orderItemId} marked as shipped with tracking: ${trackingNumber}`);
}

export async function cancelOrderItem(
  orderItemId: number,
  reason: string,
  refundAmount: number,
  refundId: string | null
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(orderItems).set({
    cancelled: true,
    cancelledAt: new Date(),
    cancellationReason: reason,
    refundAmount: refundAmount.toString(),
  }).where(eq(orderItems.id, orderItemId));
}

export async function cancelOrder(
  orderId: number,
  reason: string,
  refundAmount: number,
  refundId: string | null
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(orders).set({
    status: "cancelled",
    cancellationReason: reason,
    refundAmount: refundAmount.toString(),
    squareRefundId: refundId,
    refundedAt: refundId ? new Date() : null,
  }).where(eq(orders.id, orderId));
}

export async function getCustomerById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Sale price queries
export async function getActiveSalePrice(productId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const now = new Date();
  const result = await db.select().from(salePrices).where(
    and(
      eq(salePrices.productId, productId),
      eq(salePrices.active, true),
      lte(salePrices.startDate, now),
      gte(salePrices.endDate, now)
    )
  ).limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

export async function createSalePrice(salePrice: InsertSalePrice) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(salePrices).values(salePrice);
}

export async function updateSalePrice(id: number, salePrice: Partial<InsertSalePrice>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(salePrices).set(salePrice).where(eq(salePrices.id, id));
}

export async function deleteSalePrice(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(salePrices).where(eq(salePrices.id, id));
}

// Hidden keywords queries
export async function getHiddenKeywords(page: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(hiddenKeywords).where(eq(hiddenKeywords.page, page)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function upsertHiddenKeywords(page: string, keywords: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await getHiddenKeywords(page);
  
  if (existing) {
    await db.update(hiddenKeywords).set({ keywords }).where(eq(hiddenKeywords.page, page));
  } else {
    await db.insert(hiddenKeywords).values({ page, keywords });
  }
}


// Abandoned cart queries
export async function createAbandonedCart(data: {
  sessionId: string;
  email: string | null;
  customerName: string | null;
  cartItems: string;
  subtotal: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(abandonedCarts).values(data);
}

export async function getAbandonedCartBySession(sessionId: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(abandonedCarts).where(eq(abandonedCarts.sessionId, sessionId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAbandonedCartById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(abandonedCarts).where(eq(abandonedCarts.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateAbandonedCart(id: number, data: Partial<{
  email: string | null;
  customerName: string | null;
  cartItems: string;
  subtotal: string;
  abandonedAt: Date;
  firstEmailSentAt: Date | null;
  secondEmailSentAt: Date | null;
  thirdEmailSentAt: Date | null;
  recovered: boolean;
  recoveredAt: Date | null;
}>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(abandonedCarts).set(data).where(eq(abandonedCarts.id, id));
}

export async function getAbandonedCartsNeedingFirstEmail(oneHourAgo: Date) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select()
    .from(abandonedCarts)
    .where(
      and(
        eq(abandonedCarts.recovered, false),
        isNull(abandonedCarts.firstEmailSentAt),
        isNotNull(abandonedCarts.email),
        lt(abandonedCarts.abandonedAt, oneHourAgo)
      )
    );
}

export async function getAllAbandonedCarts() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select()
    .from(abandonedCarts)
    .where(eq(abandonedCarts.recovered, false))
    .orderBy(desc(abandonedCarts.abandonedAt));
}


// ========================================
// Promo Codes
// ========================================

export async function createPromoCode(data: InsertPromoCode) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(promoCodes).values(data);
  return result;
}

export async function getPromoCodeByCode(code: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(promoCodes).where(eq(promoCodes.code, code)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllPromoCodes() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(promoCodes).orderBy(desc(promoCodes.createdAt));
}

export async function updatePromoCode(id: number, data: Partial<InsertPromoCode>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(promoCodes).set(data).where(eq(promoCodes.id, id));
}

export async function incrementPromoCodeUsage(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const promoCode = await db.select().from(promoCodes).where(eq(promoCodes.id, id)).limit(1);
  if (promoCode.length === 0) return;
  
  const currentCount = promoCode[0].usageCount || 0;
  return await db.update(promoCodes).set({ usageCount: currentCount + 1 }).where(eq(promoCodes.id, id));
}

export async function deletePromoCode(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.delete(promoCodes).where(eq(promoCodes.id, id));
}


// ========================================
// Product Bundles (Frequently Bought Together)
// ========================================

export async function createProductBundle(data: InsertProductBundle) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(productBundles).values(data);
  return result;
}

export async function getProductBundlesByMainProduct(mainProductId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(productBundles)
    .where(eq(productBundles.mainProductId, mainProductId))
    .orderBy(productBundles.displayOrder);
}

export async function getAllProductBundles() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(productBundles).orderBy(desc(productBundles.createdAt));
}

export async function deleteProductBundle(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.delete(productBundles).where(eq(productBundles.id, id));
}

export async function updateProductBundleDiscount(id: number, discountPercent: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(productBundles)
    .set({ discountPercent })
    .where(eq(productBundles.id, id));
}

export async function updateProductBundle(id: number, data: Partial<InsertProductBundle>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(productBundles).set(data).where(eq(productBundles.id, id));
}

export async function updateProductBundleDisplayOrder(id: number, displayOrder: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(productBundles).set({ displayOrder }).where(eq(productBundles.id, id));
}


// ========================================
// Product Registrations
// ========================================

export async function createProductRegistration(data: {
  customerId: number;
  modelNumber: string;
  serialNumber: string | null;
  purchaseDate: string;
  purchaseLocation: string;
  orderNumber: string;
  primaryUse: string;
  registrationNumber: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  console.log('[CREATE_REGISTRATION] Input data:', JSON.stringify(data, null, 2));
  
  // Convert empty string to null for serialNumber
  const serialNumber = data.serialNumber && data.serialNumber.trim() !== '' ? data.serialNumber : null;
  
  try {
    // Use Drizzle sql template for proper parameter binding
    const insertResult: any = await db.execute(sql`
      INSERT INTO product_registrations (
        customerId, modelNumber, serialNumber, purchaseDate, 
        purchaseLocation, orderNumber, primaryUse, registrationNumber, status
      ) VALUES (
        ${data.customerId}, 
        ${data.modelNumber}, 
        ${serialNumber}, 
        ${data.purchaseDate}, 
        ${data.purchaseLocation}, 
        ${data.orderNumber}, 
        ${data.primaryUse}, 
        ${data.registrationNumber},
        'complete'
      )
    `);
    
    console.log('[CREATE_REGISTRATION] Insert result:', insertResult);
    const insertedId = insertResult[0].insertId;
    console.log('[CREATE_REGISTRATION] Inserted ID:', insertedId);
    
    // Return the created registration with ID
    return {
      id: insertedId,
      customerId: data.customerId,
      modelNumber: data.modelNumber,
      serialNumber: data.serialNumber,
      purchaseDate: data.purchaseDate,
      purchaseLocation: data.purchaseLocation,
      orderNumber: data.orderNumber,
      primaryUse: data.primaryUse,
      registrationNumber: data.registrationNumber,
      status: "complete" as const,
    };
  } catch (error) {
    console.error('[CREATE_REGISTRATION] Error:', error);
    throw error;
  }
}

export async function updateRegistrationProof(registrationId: number, proofUrl: string, proofKey: string) {
  const database = await getDb();
  if (!database) throw new Error("Database not available");
  
  await database.update(productRegistrations)
    .set({
      proofOfPurchaseUrl: proofUrl,
      proofOfPurchaseKey: proofKey,
      status: 'complete',
      completedAt: new Date()
    })
    .where(eq(productRegistrations.id, registrationId));
}

export async function getRegistrationById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.execute(
    sql.raw(`SELECT * FROM product_registrations WHERE id = ${id} LIMIT 1`)
  );
  
  const rows: any = result[0];
  return rows.length > 0 ? rows[0] : null;
}

export async function getProductRegistrationByNumber(registrationNumber: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.execute(
    sql.raw(`SELECT * FROM product_registrations WHERE registrationNumber = '${registrationNumber}' LIMIT 1`)
  );
  
  const rows: any = result[0];
  return rows.length > 0 ? rows[0] : null;
}

export async function getRegistrationsByCustomerId(customerId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.execute(
    sql.raw(`SELECT * FROM product_registrations WHERE customerId = ${customerId} ORDER BY createdAt DESC`)
  );
  
  return (result[0] as unknown) as any[];
}

export async function getAllRegistrations() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.execute(
    `SELECT 
      pr.*,
      c.name as customerName,
      c.email as customerEmail,
      c.phone as customerPhone
    FROM product_registrations pr
    LEFT JOIN customers c ON pr.customerId = c.id
    ORDER BY pr.createdAt DESC`
  );
  
  return result[0];
}

export async function getIncompleteRegistrationsForReminders() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.execute(
    `SELECT 
      pr.*,
      c.name as customerName,
      c.email as customerEmail
    FROM product_registrations pr
    LEFT JOIN customers c ON pr.customerId = c.id
    WHERE pr.status = 'incomplete'
    ORDER BY pr.createdAt DESC`
  );
  
  return result[0];
}

export async function markReminderSent(registrationId: number, reminderType: 'day1' | 'day5') {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const field = reminderType === 'day1' ? 'reminderSentDay1' : 'reminderSentDay5';
  
  await db.execute(
    sql.raw(`UPDATE product_registrations SET ${field} = 1 WHERE id = ${registrationId}`)
  );
}

// Create new user account
export async function createUser(user: InsertUser) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result: any = await db.insert(users).values(user);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Get user by email
export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result[0] || null;
}

// Get user by ID
export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0] || null;
}

// Get all users (admin only)
export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select({
    id: users.id,
    email: users.email,
    name: users.name,
    role: users.role,
    createdAt: users.createdAt,
    lastSignedIn: users.lastSignedIn,
  }).from(users).orderBy(desc(users.createdAt));
  return result;
}

// Update user role (admin only)
export async function updateUserRole(userId: number, newRole: 'admin' | 'user') {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(users).set({ role: newRole }).where(eq(users.id, userId));
}

// Delete user (admin only)
export async function deleteUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(users).where(eq(users.id, userId));
}

// ============================================================================
// ADMIN ACTIVITY LOGS
// ============================================================================

export async function logAdminActivity(log: {
  adminId: number;
  adminName?: string;
  adminEmail?: string;
  action: string;
  entityType?: string;
  entityId?: number;
  entityName?: string;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
}) {
  const db = await getDb();
  if (!db) return; // Silently fail if DB not available
  
  try {
    await db.insert(adminActivityLogs).values({
      adminId: log.adminId,
      adminName: log.adminName || null,
      adminEmail: log.adminEmail || null,
      action: log.action,
      entityType: log.entityType || null,
      entityId: log.entityId || null,
      entityName: log.entityName || null,
      details: log.details ? JSON.stringify(log.details) : null,
      ipAddress: log.ipAddress || null,
      userAgent: log.userAgent || null,
    });
  } catch (error) {
    console.error('[logAdminActivity] Error:', error);
  }
}

export async function getAdminActivityLogs(filters?: {
  adminId?: number;
  entityType?: string;
  action?: string;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  
  try {
    let query = db.select().from(adminActivityLogs);
    
    // Apply filters if provided
    const conditions = [];
    if (filters?.adminId) {
      conditions.push(eq(adminActivityLogs.adminId, filters.adminId));
    }
    if (filters?.entityType) {
      conditions.push(eq(adminActivityLogs.entityType, filters.entityType));
    }
    if (filters?.action) {
      conditions.push(eq(adminActivityLogs.action, filters.action));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    // Order by most recent first
    query = query.orderBy(desc(adminActivityLogs.createdAt)) as any;
    
    // Apply pagination
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    if (filters?.offset) {
      query = query.offset(filters.offset) as any;
    }
    
    const result = await query;
    
    // Parse JSON details
    return result.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    }));
  } catch (error) {
    console.error('[getAdminActivityLogs] Error:', error);
    return [];
  }
}

// Product View Tracking
export async function trackProductView(productId: number, sessionId: string, userId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(productViews).values({
    productId,
    sessionId,
    userId: userId || null,
  });
}

export async function getRelatedProductsByViews(productId: number, limit: number = 6): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];
  
  try {
    // Find products that were viewed by users who also viewed this product
    // This is a simple collaborative filtering approach
    // Calculate 30 days ago and format as MySQL datetime
    const thirtyDaysAgo = new Date(Date.now() - (30 * 24 * 60 * 60 * 1000));
    const formattedDate = thirtyDaysAgo.toISOString().slice(0, 19).replace('T', ' ');
    
    const result: any = await db.execute(
      sql.raw(`SELECT DISTINCT pv2.productId, COUNT(*) as viewCount
      FROM product_views pv1
      JOIN product_views pv2 ON pv1.sessionId = pv2.sessionId
      WHERE pv1.productId = ${productId}
        AND pv2.productId != ${productId}
        AND pv2.viewedAt >= '${formattedDate}'
      GROUP BY pv2.productId
      ORDER BY viewCount DESC, pv2.viewedAt DESC
      LIMIT ${limit}`)
    );
    
    return (result[0] || []).map((row: any) => row.productId);
  } catch (error) {
    console.error('[getRelatedProductsByViews] Error:', error);
    return [];
  }
}


// ============================================================================
// DOCUMENTS (Manuals & Application Notes)
// ============================================================================

export async function getDocumentsByType(type: 'manual' | 'application_note') {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select().from(documents).where(and(eq(documents.type, type), eq(documents.isActive, true))).orderBy(asc(documents.displayOrder), desc(documents.createdAt));
  return rows;
}

export async function getAllDocuments() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select().from(documents).orderBy(asc(documents.type), asc(documents.displayOrder), desc(documents.createdAt));
  return rows;
}

export async function createDocument(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(documents).values({
    title: data.title,
    description: data.description || null,
    type: data.type,
    productModel: data.productModel || null,
    category: data.category,
    fileUrl: data.fileUrl,
    fileKey: data.fileKey,
    fileName: data.fileName,
    fileSize: data.fileSize,
    mimeType: data.mimeType,
    displayOrder: data.displayOrder || 0
  });
  return result;
}

export async function updateDocumentOrder(id: number, displayOrder: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(documents).set({ displayOrder }).where(eq(documents.id, id));
}

export async function deleteDocument(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(documents).where(eq(documents.id, id));
}

export async function updateCustomer(id: number, data: Partial<InsertCustomer>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(customers)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(customers.id, id));
}

export async function deleteCustomer(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(customers).where(eq(customers.id, id));
}

export async function bulkDeleteCustomers(ids: number[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (ids.length === 0) return { count: 0 };
  
  // Delete customers where id is in the provided list
  const result = await db.delete(customers).where(sql`${customers.id} IN (${sql.join(ids.map(id => sql`${id}`), sql`, `)})`);
  return { count: ids.length };
}

export async function deleteOrder(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(orders).where(eq(orders.id, id));
}

export async function deleteRegistration(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(productRegistrations).where(eq(productRegistrations.id, id));
}

// ===== SEO Manager Functions =====

export async function getProductSEO(productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select({
    seoH1: products.seoH1,
    seoMetaTitle: products.seoMetaTitle,
    seoMetaDescription: products.seoMetaDescription,
    seoPrimaryKeyword: products.seoPrimaryKeyword,
    seoSecondaryKeywords: products.seoSecondaryKeywords,
    seoLongTailKeywords: products.seoLongTailKeywords,
    seoHiddenKeywords: products.seoHiddenKeywords,
    images: products.images,
    videos: products.videos,
  }).from(products).where(eq(products.id, productId));
  
  const data = result[0];
  if (!data) return null;
  
  // Parse JSON fields
  let parsedImages = [];
  if (data.images) {
    // Check if it's already a valid JSON array
    if (data.images.trim().startsWith('[')) {
      try {
        parsedImages = JSON.parse(data.images);
      } catch (e) {
        parsedImages = [];
      }
    } else {
      // Treat as comma-separated string or single value
      parsedImages = data.images.split(',').map((s: string) => s.trim()).filter((s: string) => s);
    }
  }
  
  // Parse videos
  let parsedVideos = [];
  if (data.videos) {
    if (data.videos.trim().startsWith('[')) {
      try {
        parsedVideos = JSON.parse(data.videos);
      } catch (e) {
        parsedVideos = [];
      }
    } else {
      parsedVideos = data.videos.split(',').map((s: string) => s.trim()).filter((s: string) => s);
    }
  }
  
  return {
    ...data,
    seoSecondaryKeywords: data.seoSecondaryKeywords ? JSON.parse(data.seoSecondaryKeywords) : [],
    seoLongTailKeywords: data.seoLongTailKeywords ? JSON.parse(data.seoLongTailKeywords) : [],
    seoHiddenKeywords: data.seoHiddenKeywords ? JSON.parse(data.seoHiddenKeywords) : [],
    images: parsedImages,
    videos: parsedVideos,
  };
}

export async function updateProductSEO(data: {
  productId: number;
  seoH1?: string;
  seoMetaTitle?: string;
  seoMetaDescription?: string;
  seoPrimaryKeyword?: string;
  seoSecondaryKeywords?: string[] | string;
  seoLongTailKeywords?: string[] | string;
  seoHiddenKeywords?: string[] | string;
  images?: string;
  videos?: string[] | string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = {};
  if (data.seoH1 !== undefined) updateData.seoH1 = data.seoH1;
  if (data.seoMetaTitle !== undefined) updateData.seoMetaTitle = data.seoMetaTitle;
  if (data.seoMetaDescription !== undefined) updateData.seoMetaDescription = data.seoMetaDescription;
  if (data.seoPrimaryKeyword !== undefined) updateData.seoPrimaryKeyword = data.seoPrimaryKeyword;
  
  // Handle keywords - convert string to array if needed
  if (data.seoSecondaryKeywords !== undefined) {
    const keywords = typeof data.seoSecondaryKeywords === 'string' 
      ? data.seoSecondaryKeywords.split(',').map(k => k.trim()).filter(k => k)
      : data.seoSecondaryKeywords;
    updateData.seoSecondaryKeywords = JSON.stringify(keywords);
  }
  if (data.seoLongTailKeywords !== undefined) {
    const keywords = typeof data.seoLongTailKeywords === 'string'
      ? data.seoLongTailKeywords.split(',').map(k => k.trim()).filter(k => k)
      : data.seoLongTailKeywords;
    updateData.seoLongTailKeywords = JSON.stringify(keywords);
  }
  if (data.seoHiddenKeywords !== undefined) {
    const keywords = typeof data.seoHiddenKeywords === 'string'
      ? data.seoHiddenKeywords.split(',').map(k => k.trim()).filter(k => k)
      : data.seoHiddenKeywords;
    updateData.seoHiddenKeywords = JSON.stringify(keywords);
  }
  
  // Handle images and videos
  if (data.images !== undefined) {
    const imageArray = data.images.split(',').map(url => url.trim()).filter(url => url);
    updateData.images = JSON.stringify(imageArray);
  }
  if (data.videos !== undefined) {
    const videosArray = Array.isArray(data.videos) ? data.videos : data.videos.split(',').map(url => url.trim()).filter(url => url);
    updateData.videos = JSON.stringify(videosArray);
  }
  
  await db.update(products).set(updateData).where(eq(products.id, data.productId));
}

export async function getSEOSections(productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(seoSections)
    .where(eq(seoSections.productId, productId))
    .orderBy(seoSections.sectionOrder);
}

export async function createSEOSection(data: {
  productId: number;
  heading: string;
  content: string;
  sectionOrder: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(seoSections).values({
    productId: data.productId,
    pageSlug: null,
    heading: data.heading,
    content: data.content,
    sectionOrder: data.sectionOrder,
  });
  
  return { id: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

export async function updateSEOSection(data: {
  id: number;
  heading?: string;
  content?: string;
  sectionOrder?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = {};
  if (data.heading !== undefined) updateData.heading = data.heading;
  if (data.content !== undefined) updateData.content = data.content;
  if (data.sectionOrder !== undefined) updateData.sectionOrder = data.sectionOrder;
  
  await db.update(seoSections).set(updateData).where(eq(seoSections.id, data.id));
}

export async function deleteSEOSection(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(seoSections).where(eq(seoSections.id, id));
}

export async function reorderSEOSections(sections: Array<{ id: number; sectionOrder: number }>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Update each section's order
  for (const section of sections) {
    await db.update(seoSections)
      .set({ sectionOrder: section.sectionOrder })
      .where(eq(seoSections.id, section.id));
  }
}

// ===== Static Page SEO Functions =====

export async function getStaticPageSEO(pageSlug: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(staticPagesSeo).where(eq(staticPagesSeo.pageSlug, pageSlug));
  const data = result[0];
  if (!data) return null;
  
  // Parse JSON fields
  return {
    ...data,
    seoSecondaryKeywords: data.seoSecondaryKeywords ? JSON.parse(data.seoSecondaryKeywords) : [],
    seoLongTailKeywords: data.seoLongTailKeywords ? JSON.parse(data.seoLongTailKeywords) : [],
    seoHiddenKeywords: data.seoHiddenKeywords ? JSON.parse(data.seoHiddenKeywords) : [],
  };
}

export async function updateStaticPageSEO(data: {
  pageSlug: string;
  seoH1?: string;
  seoMetaTitle?: string;
  seoMetaDescription?: string;
  seoPrimaryKeyword?: string;
  seoSecondaryKeywords?: string[] | string;
  seoLongTailKeywords?: string[] | string;
  seoHiddenKeywords?: string[] | string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = {};
  if (data.seoH1 !== undefined) updateData.seoH1 = data.seoH1;
  if (data.seoMetaTitle !== undefined) updateData.seoMetaTitle = data.seoMetaTitle;
  if (data.seoMetaDescription !== undefined) updateData.seoMetaDescription = data.seoMetaDescription;
  if (data.seoPrimaryKeyword !== undefined) updateData.seoPrimaryKeyword = data.seoPrimaryKeyword;
  
  // Handle array or string for keywords
  if (data.seoSecondaryKeywords !== undefined) {
    updateData.seoSecondaryKeywords = Array.isArray(data.seoSecondaryKeywords)
      ? JSON.stringify(data.seoSecondaryKeywords)
      : JSON.stringify(data.seoSecondaryKeywords.split(',').map((k: string) => k.trim()).filter((k: string) => k));
  }
  if (data.seoLongTailKeywords !== undefined) {
    updateData.seoLongTailKeywords = Array.isArray(data.seoLongTailKeywords)
      ? JSON.stringify(data.seoLongTailKeywords)
      : JSON.stringify(data.seoLongTailKeywords.split(',').map((k: string) => k.trim()).filter((k: string) => k));
  }
  if (data.seoHiddenKeywords !== undefined) {
    updateData.seoHiddenKeywords = Array.isArray(data.seoHiddenKeywords)
      ? JSON.stringify(data.seoHiddenKeywords)
      : JSON.stringify(data.seoHiddenKeywords.split(',').map((k: string) => k.trim()).filter((k: string) => k));
  }
  
  await db.update(staticPagesSeo).set(updateData).where(eq(staticPagesSeo.pageSlug, data.pageSlug));
}


// ============================================================================
// Video Analytics Functions
// ============================================================================

export async function trackVideoView(params: {
  productId: number;
  videoUrl: string;
  sessionId?: string;
  userId?: number;
  userAgent?: string;
  ipAddress?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { productId, videoUrl, sessionId, userId, userAgent, ipAddress } = params;

  // Record individual view
  await db.insert(videoViews).values({
    productId,
    videoUrl,
    sessionId,
    userId,
    userAgent,
    ipAddress,
  });

  // Update or create aggregate analytics
  const existing = await db
    .select()
    .from(videoAnalytics)
    .where(
      and(
        eq(videoAnalytics.productId, productId),
        eq(videoAnalytics.videoUrl, videoUrl)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(videoAnalytics)
      .set({
        viewCount: sql`${videoAnalytics.viewCount} + 1`,
        lastViewedAt: new Date(),
      })
      .where(
        and(
          eq(videoAnalytics.productId, productId),
          eq(videoAnalytics.videoUrl, videoUrl)
        )
      );
  } else {
    // Get video index from product
    const product = await db
      .select({ videos: products.videos })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    let videoIndex = 0;
    if (product[0]?.videos) {
      try {
        const videosArray = JSON.parse(product[0].videos);
        videoIndex = videosArray.indexOf(videoUrl);
      } catch (e) {
        videoIndex = 0;
      }
    }

    await db.insert(videoAnalytics).values({
      productId,
      videoUrl,
      videoIndex,
      viewCount: 1,
      lastViewedAt: new Date(),
    });
  }

  return true;
}

export async function getVideoAnalytics(productId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const analytics = await db
    .select()
    .from(videoAnalytics)
    .where(eq(videoAnalytics.productId, productId))
    .orderBy(desc(videoAnalytics.viewCount));

  return analytics;
}

export async function getAllVideoAnalytics() {
  const db = await getDb();
  if (!db) return [];
  
  const analytics = await db
    .select({
      id: videoAnalytics.id,
      productId: videoAnalytics.productId,
      productName: products.name,
      videoUrl: videoAnalytics.videoUrl,
      videoIndex: videoAnalytics.videoIndex,
      viewCount: videoAnalytics.viewCount,
      lastViewedAt: videoAnalytics.lastViewedAt,
    })
    .from(videoAnalytics)
    .leftJoin(products, eq(videoAnalytics.productId, products.id))
    .orderBy(desc(videoAnalytics.viewCount));

  return analytics;
}

export async function getTopVideos(limit: number = 10) {
  const db = await getDb();
  if (!db) return [];
  
  const topVideos = await db
    .select({
      productId: videoAnalytics.productId,
      productName: products.name,
      videoUrl: videoAnalytics.videoUrl,
      viewCount: videoAnalytics.viewCount,
      lastViewedAt: videoAnalytics.lastViewedAt,
    })
    .from(videoAnalytics)
    .leftJoin(products, eq(videoAnalytics.productId, products.id))
    .orderBy(desc(videoAnalytics.viewCount))
    .limit(limit);

  return topVideos;
}

export async function getVideoViewTrends(productId: number, videoUrl: string, days: number = 30) {
  const db = await getDb();
  if (!db) return [];
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const views = await db
    .select({
      viewedAt: videoViews.viewedAt,
    })
    .from(videoViews)
    .where(
      and(
        eq(videoViews.productId, productId),
        eq(videoViews.videoUrl, videoUrl),
        gte(videoViews.viewedAt, startDate)
      )
    )
    .orderBy(videoViews.viewedAt);

  return views;
}

// Media Library Functions
export async function getAllMediaLibraryItems() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(mediaLibrary).orderBy(desc(mediaLibrary.uploadedAt));
}

export async function createMediaLibraryItem(data: InsertMediaLibraryItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(mediaLibrary).values(data);
}

export async function deleteMediaLibraryItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(mediaLibrary).where(eq(mediaLibrary.id, id));
}

// ============================================
// Application Notes Functions
// ============================================

export async function getAllApplicationNotes() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(applicationNotes).orderBy(sql`${applicationNotes.createdAt} DESC`);
}

export async function getPublishedApplicationNotes() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(applicationNotes)
    .where(eq(applicationNotes.status, 'published'))
    .orderBy(sql`${applicationNotes.publishedAt} DESC`);
}

export async function getApplicationNoteById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select().from(applicationNotes).where(eq(applicationNotes.id, id));
  return results[0] || null;
}

export async function getApplicationNoteBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select().from(applicationNotes).where(eq(applicationNotes.slug, slug));
  return results[0] || null;
}

export async function createApplicationNote(data: InsertApplicationNote) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(applicationNotes).values(data);
  return result;
}

export async function updateApplicationNote(id: number, data: Partial<InsertApplicationNote>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(applicationNotes).set(data).where(eq(applicationNotes.id, id));
}

export async function deleteApplicationNote(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Delete associated products first
  await db.delete(applicationNoteProducts).where(eq(applicationNoteProducts.applicationNoteId, id));
  // Then delete the note
  await db.delete(applicationNotes).where(eq(applicationNotes.id, id));
}

export async function updateApplicationNoteDisplayOrder(id: number, displayOrder: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(applicationNotes).set({ displayOrder }).where(eq(applicationNotes.id, id));
}

export async function getApplicationNoteProducts(applicationNoteId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // Get product IDs linked to this application note
  const linkedProducts = await db.select()
    .from(applicationNoteProducts)
    .where(eq(applicationNoteProducts.applicationNoteId, applicationNoteId))
    .orderBy(applicationNoteProducts.displayOrder);
  
  if (linkedProducts.length === 0) return [];
  
  // Get full product details
  const productIds = linkedProducts.map(lp => lp.productId);
  const productDetails = await db.select()
    .from(products)
    .where(sql`${products.id} IN (${sql.join(productIds.map(id => sql`${id}`), sql`, `)})`);
  
  // Return products in the correct order
  return linkedProducts.map(lp => {
    const product = productDetails.find(p => p.id === lp.productId);
    return product;
  }).filter(Boolean);
}

export async function setApplicationNoteProducts(applicationNoteId: number, productIds: number[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Delete existing associations
  await db.delete(applicationNoteProducts).where(eq(applicationNoteProducts.applicationNoteId, applicationNoteId));
  
  // Insert new associations
  if (productIds.length > 0) {
    const values = productIds.map((productId, index) => ({
      applicationNoteId,
      productId,
      displayOrder: index,
    }));
    await db.insert(applicationNoteProducts).values(values);
  }
}

// ============================================================================
// Application Note Sections
// ============================================================================

export async function getApplicationNoteSections(applicationNoteId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const sections = await db.select()
    .from(applicationNoteSections)
    .where(eq(applicationNoteSections.applicationNoteId, applicationNoteId))
    .orderBy(applicationNoteSections.displayOrder);
  
  // Get products for each section
  const sectionsWithProducts = await Promise.all(
    sections.map(async (section) => {
      const sectionProducts = await getSectionProducts(section.id);
      return {
        ...section,
        products: sectionProducts,
      };
    })
  );
  
  return sectionsWithProducts;
}

export async function createApplicationNoteSection(data: InsertApplicationNoteSection) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(applicationNoteSections).values(data);
  return result;
}

export async function updateApplicationNoteSection(id: number, data: Partial<InsertApplicationNoteSection>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(applicationNoteSections)
    .set(data)
    .where(eq(applicationNoteSections.id, id));
}

export async function deleteApplicationNoteSection(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Delete section products first
  await db.delete(applicationNoteSectionProducts)
    .where(eq(applicationNoteSectionProducts.sectionId, id));
  
  // Delete section
  await db.delete(applicationNoteSections)
    .where(eq(applicationNoteSections.id, id));
}

export async function deleteApplicationNoteSections(applicationNoteId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get all sections for this application
  const sections = await db.select()
    .from(applicationNoteSections)
    .where(eq(applicationNoteSections.applicationNoteId, applicationNoteId));
  
  // Delete section products for each section
  for (const section of sections) {
    await db.delete(applicationNoteSectionProducts)
      .where(eq(applicationNoteSectionProducts.sectionId, section.id));
  }
  
  // Delete all sections
  await db.delete(applicationNoteSections)
    .where(eq(applicationNoteSections.applicationNoteId, applicationNoteId));
}

export async function getSectionProducts(sectionId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // Get product IDs linked to this section
  const linkedProducts = await db.select()
    .from(applicationNoteSectionProducts)
    .where(eq(applicationNoteSectionProducts.sectionId, sectionId))
    .orderBy(applicationNoteSectionProducts.displayOrder);
  
  if (linkedProducts.length === 0) return [];
  
  // Get full product details
  const productIds = linkedProducts.map(lp => lp.productId);
  const productDetails = await db.select()
    .from(products)
    .where(inArray(products.id, productIds));
  
  // Return products in the correct order
  return linkedProducts.map(lp => {
    return productDetails.find(p => p.id === lp.productId);
  }).filter(Boolean);
}

export async function setSectionProducts(sectionId: number, productIds: number[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Delete existing associations
  await db.delete(applicationNoteSectionProducts)
    .where(eq(applicationNoteSectionProducts.sectionId, sectionId));
  
  // Insert new associations
  if (productIds.length > 0) {
    const values = productIds.map((productId, index) => ({
      sectionId,
      productId,
      displayOrder: index,
    }));
    await db.insert(applicationNoteSectionProducts).values(values);
  }
}

// Alias for consistency
export const setApplicationNoteSectionProducts = setSectionProducts;

// ============================================================================
// Backup Management
// ============================================================================

export async function getAllBackups() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(backups).orderBy(desc(backups.createdAt));
}

export async function getBackupById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select().from(backups).where(eq(backups.id, id));
  return results[0] || null;
}

export async function getRecentBackups(limit: number = 10) {
  const db = await getDb();
  if (!db) return [];
  return await db.select()
    .from(backups)
    .orderBy(desc(backups.createdAt))
    .limit(limit);
}

export async function getSuccessfulBackups() {
  const db = await getDb();
  if (!db) return [];
  return await db.select()
    .from(backups)
    .where(eq(backups.status, 'completed'))
    .orderBy(desc(backups.createdAt));
}

// ============================================================================
// Address Management
// ============================================================================

export async function getUserAddresses(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.createdAt));
}

export async function getAddressById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select()
    .from(addresses)
    .where(eq(addresses.id, id));
  return results[0] || null;
}

export async function getDefaultBillingAddress(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select()
    .from(addresses)
    .where(and(
      eq(addresses.userId, userId),
      eq(addresses.isDefaultBilling, true)
    ));
  return results[0] || null;
}

export async function getDefaultShippingAddress(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select()
    .from(addresses)
    .where(and(
      eq(addresses.userId, userId),
      eq(addresses.isDefaultShipping, true)
    ));
  return results[0] || null;
}

export async function createAddress(data: InsertAddress) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // If setting as default billing, unset other default billing addresses
  if (data.isDefaultBilling) {
    await db.update(addresses)
      .set({ isDefaultBilling: false })
      .where(and(
        eq(addresses.userId, data.userId),
        eq(addresses.isDefaultBilling, true)
      ));
  }
  
  // If setting as default shipping, unset other default shipping addresses
  if (data.isDefaultShipping) {
    await db.update(addresses)
      .set({ isDefaultShipping: false })
      .where(and(
        eq(addresses.userId, data.userId),
        eq(addresses.isDefaultShipping, true)
      ));
  }
  
  const result = await db.insert(addresses).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

export async function updateAddress(id: number, userId: number, data: Partial<InsertAddress>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // If setting as default billing, unset other default billing addresses
  if (data.isDefaultBilling) {
    await db.update(addresses)
      .set({ isDefaultBilling: false })
      .where(and(
        eq(addresses.userId, userId),
        eq(addresses.isDefaultBilling, true),
        not(eq(addresses.id, id))
      ));
  }
  
  // If setting as default shipping, unset other default shipping addresses
  if (data.isDefaultShipping) {
    await db.update(addresses)
      .set({ isDefaultShipping: false })
      .where(and(
        eq(addresses.userId, userId),
        eq(addresses.isDefaultShipping, true),
        not(eq(addresses.id, id))
      ));
  }
  
  await db.update(addresses)
    .set(data)
    .where(and(
      eq(addresses.id, id),
      eq(addresses.userId, userId) // Ensure user owns this address
    ));
}

export async function deleteAddress(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(addresses)
    .where(and(
      eq(addresses.id, id),
      eq(addresses.userId, userId) // Ensure user owns this address
    ));
}

// ============================================================================
// Registrable Products Functions
// ============================================================================

export async function getAllRegistrableProducts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select()
    .from(registrableProducts)
    .where(eq(registrableProducts.active, true))
    .orderBy(registrableProducts.modelNumber);
}

export async function getRegistrableProductById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select()
    .from(registrableProducts)
    .where(eq(registrableProducts.id, id));
  return results[0] || null;
}

export async function createRegistrableProduct(data: InsertRegistrableProduct) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(registrableProducts).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

export async function updateRegistrableProduct(id: number, data: Partial<InsertRegistrableProduct>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(registrableProducts)
    .set(data)
    .where(eq(registrableProducts.id, id));
}

export async function deleteRegistrableProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Soft delete by setting active to false
  await db.update(registrableProducts)
    .set({ active: false })
    .where(eq(registrableProducts.id, id));
}

// ============================================================================
// Site Settings Functions
// ============================================================================

export async function getSiteSetting(key: string) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select()
    .from(siteSettings)
    .where(eq(siteSettings.settingKey, key));
  return results[0] || null;
}

export async function getSiteSettings() {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db.select().from(siteSettings);
  
  // Convert array of settings to object with typed values
  const settings: any = {};
  for (const setting of results) {
    const key = setting.settingKey;
    const value = setting.settingValue;
    
    // Parse numeric values
    if (key === 'reviewDiscountPercent') {
      settings[key] = parseInt(value);
    } else {
      settings[key] = value;
    }
  }
  
  return settings;
}

export async function updateSiteSetting(key: string, value: string, description?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if setting exists
  const existing = await getSiteSetting(key);
  
  if (existing) {
    // Update existing setting
    await db.update(siteSettings)
      .set({ settingValue: value, description: description || existing.description })
      .where(eq(siteSettings.settingKey, key));
  } else {
    // Insert new setting
    await db.insert(siteSettings).values({
      settingKey: key,
      settingValue: value,
      description: description || '',
    });
  }
  
  return await getSiteSetting(key);
}

// ============================================================================
// Video Metadata Functions
// ============================================================================

export async function createVideoMetadata(data: InsertVideoMetadata) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(videoMetadata).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

export async function getVideoMetadataByProduct(productId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select()
    .from(videoMetadata)
    .where(eq(videoMetadata.productId, productId))
    .orderBy(videoMetadata.uploadedAt);
}

export async function getAllVideoMetadata() {
  const db = await getDb();
  if (!db) return [];
  return await db.select()
    .from(videoMetadata)
    .orderBy(videoMetadata.uploadedAt);
}

export async function getVideosExceedingLimit(limitMb: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select()
    .from(videoMetadata)
    .where(sql`${videoMetadata.fileSizeMb} > ${limitMb}`)
    .orderBy(videoMetadata.fileSizeMb);
}

export async function deleteVideoMetadata(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(videoMetadata)
    .where(eq(videoMetadata.id, id));
}

// ============================================================================
// Sales Functions
// ============================================================================

export async function getAllSales() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(salePrices).orderBy(salePrices.startDate);
}

export async function getSaleById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const results = await db.select().from(salePrices).where(eq(salePrices.id, id));
  return results[0] || null;
}

export async function getActiveSaleByProductId(productId: number) {
  const db = await getDb();
  if (!db) return null;
  const now = new Date();
  const results = await db.select()
    .from(salePrices)
    .where(
      sql`${salePrices.productId} = ${productId} 
          AND ${salePrices.active} = true 
          AND ${salePrices.startDate} <= ${now} 
          AND ${salePrices.endDate} >= ${now}`
    )
    .limit(1);
  return results[0] || null;
}

export async function getActiveSales() {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  return await db.select()
    .from(salePrices)
    .where(
      sql`${salePrices.active} = true 
          AND ${salePrices.startDate} <= ${now} 
          AND ${salePrices.endDate} >= ${now}`
    );
}

export async function createSale(data: InsertSalePrice) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(salePrices).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

export async function updateSale(id: number, data: Partial<InsertSalePrice>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(salePrices)
    .set(data)
    .where(eq(salePrices.id, id));
}

export async function deleteSale(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(salePrices).where(eq(salePrices.id, id));
}

// ============================================
// Package Bundles
// ============================================

export async function getAllPackageBundles() {
  const db = await getDb();
  return db.select().from(packageBundles).orderBy(packageBundles.displayOrder);
}

export async function getActivePackageBundles() {
  const db = await getDb();
  return db.select().from(packageBundles)
    .where(sql`${packageBundles.active} = true`)
    .orderBy(packageBundles.displayOrder);
}

export async function getPackageBundleById(id: number) {
  const db = await getDb();
  const result = await db.select().from(packageBundles).where(sql`${packageBundles.id} = ${id}`);
  return result[0] || null;
}

export async function getPackageBundleByBundleId(bundleId: string) {
  const db = await getDb();
  const result = await db.select().from(packageBundles).where(sql`${packageBundles.bundleId} = ${bundleId}`);
  return result[0] || null;
}

export async function createPackageBundle(bundle: InsertPackageBundle) {
  const db = await getDb();
  const result = await db.insert(packageBundles).values(bundle);
  return result[0].insertId;
}

export async function updatePackageBundle(id: number, bundle: Partial<InsertPackageBundle>) {
  const db = await getDb();
  await db.update(packageBundles).set(bundle).where(sql`${packageBundles.id} = ${id}`);
}

export async function deletePackageBundle(id: number) {
  const db = await getDb();
  // Delete bundle items first
  await db.delete(packageBundleItems).where(sql`${packageBundleItems.bundleId} = ${id}`);
  // Delete bundle
  await db.delete(packageBundles).where(sql`${packageBundles.id} = ${id}`);
}

export async function getPackageBundleItems(bundleId: number) {
  const db = await getDb();
  return db.select().from(packageBundleItems)
    .where(sql`${packageBundleItems.bundleId} = ${bundleId}`)
    .orderBy(packageBundleItems.displayOrder);
}

export async function addPackageBundleItem(item: InsertPackageBundleItem) {
  const db = await getDb();
  const result = await db.insert(packageBundleItems).values(item);
  return result[0].insertId;
}

export async function removePackageBundleItem(id: number) {
  const db = await getDb();
  await db.delete(packageBundleItems).where(sql`${packageBundleItems.id} = ${id}`);
}

export async function getPackageBundleWithProducts(bundleId: number) {
  const db = await getDb();
  
  // Get bundle
  const bundle = await getPackageBundleById(bundleId);
  if (!bundle) return null;
  
  // Get bundle items with product details
  const items = await db
    .select({
      id: packageBundleItems.id,
      quantity: packageBundleItems.quantity,
      displayOrder: packageBundleItems.displayOrder,
      product: products,
    })
    .from(packageBundleItems)
    .innerJoin(products, sql`${packageBundleItems.productId} = ${products.id}`)
    .where(sql`${packageBundleItems.bundleId} = ${bundleId}`)
    .orderBy(packageBundleItems.displayOrder);
  
  return {
    ...bundle,
    items,
  };
}

export async function getPackageBundleWithProductsByBundleId(bundleId: string) {
  const db = await getDb();
  
  // Get bundle
  const bundle = await getPackageBundleByBundleId(bundleId);
  if (!bundle) return null;
  
  // Get bundle items with product details
  const items = await db
    .select({
      id: packageBundleItems.id,
      quantity: packageBundleItems.quantity,
      displayOrder: packageBundleItems.displayOrder,
      product: products,
    })
    .from(packageBundleItems)
    .innerJoin(products, sql`${packageBundleItems.productId} = ${products.id}`)
    .where(sql`${packageBundleItems.bundleId} = ${bundle.id}`)
    .orderBy(packageBundleItems.displayOrder);
  
  return {
    ...bundle,
    items,
  };
}

export async function getPackageBundlesByApplicationId(applicationId: number) {
  const db = await getDb();
  
  // Get all active bundles
  const allBundles = await db.select().from(packageBundles)
    .where(sql`${packageBundles.active} = true`)
    .orderBy(packageBundles.displayOrder);
  
  // Filter bundles that include this applicationId
  const matchingBundles = allBundles.filter(bundle => {
    if (!bundle.applicationIds) return false;
    try {
      const ids = JSON.parse(bundle.applicationIds);
      return Array.isArray(ids) && ids.includes(applicationId);
    } catch {
      return false;
    }
  });
  
  // Get items for each matching bundle
  const bundlesWithProducts = await Promise.all(
    matchingBundles.map(async (bundle) => {
      const items = await db
        .select({
          id: packageBundleItems.id,
          quantity: packageBundleItems.quantity,
          displayOrder: packageBundleItems.displayOrder,
          product: products,
        })
        .from(packageBundleItems)
        .innerJoin(products, sql`${packageBundleItems.productId} = ${products.id}`)
        .where(sql`${packageBundleItems.bundleId} = ${bundle.id}`)
        .orderBy(packageBundleItems.displayOrder);
      
      return {
        ...bundle,
        items,
      };
    })
  );
  
  return bundlesWithProducts;
}

// ============================================================================
// Case Studies
// ============================================================================

export async function getAllCaseStudies() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(caseStudies).orderBy(sql`${caseStudies.createdAt} DESC`);
}

export async function getPublishedCaseStudies() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(caseStudies)
    .where(sql`${caseStudies.isPublished} = true`)
    .orderBy(sql`${caseStudies.publishedAt} DESC`);
}

export async function getCaseStudyById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(caseStudies).where(sql`${caseStudies.id} = ${id}`);
  return result[0] || null;
}

export async function getCaseStudyBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(caseStudies).where(sql`${caseStudies.slug} = ${slug}`);
  return result[0] || null;
}

export async function createCaseStudy(data: InsertCaseStudy) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(caseStudies).values(data);
  return result[0].insertId;
}

export async function updateCaseStudy(id: number, data: Partial<InsertCaseStudy>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(caseStudies).set(data).where(sql`${caseStudies.id} = ${id}`);
}

export async function deleteCaseStudy(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(caseStudies).where(sql`${caseStudies.id} = ${id}`);
}

// ============================================================================
// Rental Services
// ============================================================================

export async function getAllRentalServices() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(rentalServices).orderBy(rentalServices.displayOrder);
}

export async function getPublishedRentalServices() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(rentalServices)
    .where(sql`${rentalServices.isPublished} = true`)
    .orderBy(rentalServices.displayOrder);
}

export async function getRentalServiceById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(rentalServices).where(sql`${rentalServices.id} = ${id}`);
  return result[0] || null;
}

export async function createRentalService(data: InsertRentalService) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(rentalServices).values(data);
  return result[0].insertId;
}

export async function updateRentalService(id: number, data: Partial<InsertRentalService>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(rentalServices).set(data).where(sql`${rentalServices.id} = ${id}`);
}

export async function deleteRentalService(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(rentalServices).where(sql`${rentalServices.id} = ${id}`);
}

// ========================================
// Rental Requests
// ========================================

export async function getAllRentalRequests() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(rentalRequests).orderBy(sql`${rentalRequests.createdAt} DESC`);
}

export async function getRentalRequestById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(rentalRequests).where(sql`${rentalRequests.id} = ${id}`);
  return result[0] || null;
}

export async function createRentalRequest(data: InsertRentalRequest) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(rentalRequests).values(data);
  return result[0].insertId;
}

export async function updateRentalRequest(id: number, data: Partial<InsertRentalRequest>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(rentalRequests).set(data).where(sql`${rentalRequests.id} = ${id}`);
}

export async function deleteRentalRequest(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(rentalRequests).where(sql`${rentalRequests.id} = ${id}`);
}

export async function updateRentalRequestStatus(
  id: number,
  status: "pending" | "contacted" | "quoted" | "confirmed" | "active" | "completed" | "cancelled"
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const updates: any = { status, updatedAt: new Date() };
  
  if (status === "contacted" && !await getRentalRequestById(id).then(r => r?.contactedAt)) {
    updates.contactedAt = new Date();
  }
  if (status === "completed") {
    updates.completedAt = new Date();
  }
  
  await db.update(rentalRequests).set(updates).where(sql`${rentalRequests.id} = ${id}`);
}

// ============================================================================
// Blog Posts
// ============================================================================

export async function getAllBlogPosts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(blogPosts).orderBy(sql`${blogPosts.createdAt} DESC`);
}

export async function getPublishedBlogPosts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(blogPosts)
    .where(sql`${blogPosts.isPublished} = true`)
    .orderBy(sql`${blogPosts.publishedAt} DESC`);
}

export async function getBlogPostById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(blogPosts).where(sql`${blogPosts.id} = ${id}`);
  return result[0] || null;
}

export async function getBlogPostBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(blogPosts).where(sql`${blogPosts.slug} = ${slug}`);
  return result[0] || null;
}

export async function getBlogPostsByCategory(category: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(blogPosts)
    .where(sql`${blogPosts.category} = ${category} AND ${blogPosts.isPublished} = true`)
    .orderBy(sql`${blogPosts.publishedAt} DESC`);
}

export async function createBlogPost(data: InsertBlogPost) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(blogPosts).values(data);
  return result[0].insertId;
}

export async function updateBlogPost(id: number, data: Partial<InsertBlogPost>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(blogPosts).set(data).where(sql`${blogPosts.id} = ${id}`);
}

export async function deleteBlogPost(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(blogPosts).where(sql`${blogPosts.id} = ${id}`);
}

// ============================================================================
// Social Media Links
// ============================================================================

export async function getAllSocialMediaLinks() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(socialMediaLinks).orderBy(socialMediaLinks.displayOrder);
}

export async function getActiveSocialMediaLinks() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(socialMediaLinks)
    .where(sql`${socialMediaLinks.isActive} = true`)
    .orderBy(socialMediaLinks.displayOrder);
}

export async function getSocialMediaLinkById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(socialMediaLinks).where(sql`${socialMediaLinks.id} = ${id}`);
  return result[0] || null;
}

export async function createSocialMediaLink(data: InsertSocialMediaLink) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(socialMediaLinks).values(data);
  return result[0].insertId;
}

export async function updateSocialMediaLink(id: number, data: Partial<InsertSocialMediaLink>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(socialMediaLinks).set(data).where(sql`${socialMediaLinks.id} = ${id}`);
}

export async function deleteSocialMediaLink(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(socialMediaLinks).where(sql`${socialMediaLinks.id} = ${id}`);
}

export async function reorderSocialMediaLinks(links: Array<{ id: number; displayOrder: number }>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  for (const link of links) {
    await db.update(socialMediaLinks)
      .set({ displayOrder: link.displayOrder })
      .where(sql`${socialMediaLinks.id} = ${link.id}`);
  }
}

// ============================================================================
// Static Pages SEO
// ============================================================================

export async function getStaticPageSeo(pageSlug: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(staticPagesSeo).where(sql`${staticPagesSeo.pageSlug} = ${pageSlug}`);
  return result[0] || null;
}

export async function getAllStaticPagesSeo() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(staticPagesSeo);
}

export async function upsertStaticPageSeo(data: InsertStaticPageSeo) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await getStaticPageSeo(data.pageSlug);
  
  if (existing) {
    await db.update(staticPagesSeo)
      .set(data)
      .where(sql`${staticPagesSeo.pageSlug} = ${data.pageSlug}`);
    return existing.id;
  } else {
    const result = await db.insert(staticPagesSeo).values(data);
    return result[0].insertId;
  }
}

// ===== FAQ Management =====

export async function getAllFAQs() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(faqs).orderBy(asc(faqs.displayOrder));
}

export async function getPublishedFAQs() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(faqs)
    .where(eq(faqs.isPublished, true))
    .orderBy(asc(faqs.displayOrder));
}

export async function getFAQById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(faqs).where(eq(faqs.id, id));
  return result[0] || null;
}

export async function getFAQsByCategory(category: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(faqs)
    .where(and(eq(faqs.category, category), eq(faqs.isPublished, true)))
    .orderBy(asc(faqs.displayOrder));
}

export async function createFAQ(data: InsertFAQ) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(faqs).values(data);
  return result[0].insertId;
}

export async function updateFAQ(id: number, data: Partial<InsertFAQ>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(faqs).set(data).where(eq(faqs.id, id));
}

export async function deleteFAQ(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(faqs).where(eq(faqs.id, id));
}

// ============================================
// FAQ Analytics Functions
// ============================================

export async function trackFAQView(faqId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if analytics record exists for this FAQ
  const existing = await db.select().from(faqAnalytics).where(eq(faqAnalytics.faqId, faqId));
  
  if (existing.length > 0) {
    // Increment view count
    await db.update(faqAnalytics)
      .set({
        viewCount: sql`${faqAnalytics.viewCount} + 1`,
        lastViewedAt: new Date(),
      })
      .where(eq(faqAnalytics.faqId, faqId));
  } else {
    // Create new analytics record
    await db.insert(faqAnalytics).values({
      faqId,
      viewCount: 1,
      lastViewedAt: new Date(),
    });
  }
}

export async function getFAQAnalytics() {
  const db = await getDb();
  if (!db) return [];
  
  // Join with faqs table to get question text and category
  const results = await db
    .select({
      id: faqAnalytics.id,
      faqId: faqAnalytics.faqId,
      question: faqs.question,
      category: faqs.category,
      viewCount: faqAnalytics.viewCount,
      lastViewedAt: faqAnalytics.lastViewedAt,
    })
    .from(faqAnalytics)
    .leftJoin(faqs, eq(faqAnalytics.faqId, faqs.id))
    .orderBy(desc(faqAnalytics.viewCount));
  
  return results;
}

export async function getFAQAnalyticsByCategory(category: string) {
  const db = await getDb();
  if (!db) return [];
  
  const results = await db
    .select({
      id: faqAnalytics.id,
      faqId: faqAnalytics.faqId,
      question: faqs.question,
      category: faqs.category,
      viewCount: faqAnalytics.viewCount,
      lastViewedAt: faqAnalytics.lastViewedAt,
    })
    .from(faqAnalytics)
    .leftJoin(faqs, eq(faqAnalytics.faqId, faqs.id))
    .where(eq(faqs.category, category))
    .orderBy(desc(faqAnalytics.viewCount));
  
  return results;
}

export async function getTopViewedFAQs(limit: number = 10) {
  const db = await getDb();
  if (!db) return [];
  
  const results = await db
    .select({
      id: faqAnalytics.id,
      faqId: faqAnalytics.faqId,
      question: faqs.question,
      category: faqs.category,
      viewCount: faqAnalytics.viewCount,
      lastViewedAt: faqAnalytics.lastViewedAt,
    })
    .from(faqAnalytics)
    .leftJoin(faqs, eq(faqAnalytics.faqId, faqs.id))
    .orderBy(desc(faqAnalytics.viewCount))
    .limit(limit);
  
  return results;
}


// Company Settings queries
export async function getCompanySettings() {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(companySettings).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateCompanySettings(id: number, data: Partial<InsertCompanySetting>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(companySettings).set(data).where(eq(companySettings.id, id));
  return { success: true };
}

// Company Emails queries
export async function getAllCompanyEmails() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(companyEmails).orderBy(companyEmails.purpose);
}

export async function getCompanyEmailByPurpose(purpose: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(companyEmails).where(eq(companyEmails.purpose, purpose)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getActiveCompanyEmails() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(companyEmails).where(eq(companyEmails.isActive, true)).orderBy(companyEmails.purpose);
}

export async function createCompanyEmail(data: InsertCompanyEmail) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(companyEmails).values(data);
  return result;
}

export async function updateCompanyEmail(id: number, data: Partial<InsertCompanyEmail>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(companyEmails).set(data).where(eq(companyEmails.id, id));
  return { success: true };
}

export async function deleteCompanyEmail(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(companyEmails).where(eq(companyEmails.id, id));
  return { success: true };
}


// Email Templates queries
export async function getAllEmailTemplates() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(emailTemplates).orderBy(emailTemplates.category, emailTemplates.name);
}

export async function getEmailTemplateById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(emailTemplates).where(eq(emailTemplates.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getEmailTemplateByTemplateId(templateId: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(emailTemplates).where(eq(emailTemplates.templateId, templateId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getEmailTemplatesByCategory(category: string) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(emailTemplates).where(eq(emailTemplates.category, category)).orderBy(emailTemplates.name);
}

export async function getActiveEmailTemplates() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(emailTemplates).where(eq(emailTemplates.isActive, true)).orderBy(emailTemplates.category, emailTemplates.name);
}

export async function createEmailTemplate(data: InsertEmailTemplate) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(emailTemplates).values(data);
  return result;
}

export async function updateEmailTemplate(id: number, data: Partial<InsertEmailTemplate>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(emailTemplates).set(data).where(eq(emailTemplates.id, id));
  return { success: true };
}

export async function deleteEmailTemplate(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(emailTemplates).where(eq(emailTemplates.id, id));
  return { success: true };
}

export async function resetEmailTemplateToDefault(id: number, defaultData: { subject: string; bodyHtml: string; headerHtml?: string; footerHtml?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(emailTemplates).set({
    subject: defaultData.subject,
    bodyHtml: defaultData.bodyHtml,
    headerHtml: defaultData.headerHtml || null,
    footerHtml: defaultData.footerHtml || null,
  }).where(eq(emailTemplates.id, id));
  return { success: true };
}


// ============================================================================
// Customer Purchase History Functions
// ============================================================================

export async function getCustomerPurchaseHistory() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(customerPurchaseHistory).orderBy(desc(customerPurchaseHistory.createdAt));
}

export async function getCustomerPurchaseHistoryByEmail(email: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(customerPurchaseHistory)
    .where(eq(customerPurchaseHistory.customerEmail, email.toLowerCase()))
    .limit(1);
}

export async function createCustomerPurchaseHistory(data: InsertCustomerPurchaseHistory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(customerPurchaseHistory).values({
    ...data,
    customerEmail: data.customerEmail.toLowerCase(),
  });
}

export async function bulkCreateCustomerPurchaseHistory(records: InsertCustomerPurchaseHistory[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Normalize emails to lowercase
  const normalizedRecords = records.map(r => ({
    ...r,
    customerEmail: r.customerEmail.toLowerCase(),
  }));
  
  return await db.insert(customerPurchaseHistory).values(normalizedRecords);
}

export async function getCustomersWithMarketingOptIn() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(customerPurchaseHistory)
    .where(eq(customerPurchaseHistory.emailMarketingOptIn, true));
}

export async function getCustomersWithAffectedProducts() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get customers who purchased SR3600, SR3800, SRDL-36-KIT, or SRDL-38-KIT
  const allCustomers = await db.select().from(customerPurchaseHistory)
    .where(eq(customerPurchaseHistory.emailMarketingOptIn, true));
  
  const affectedProducts = ['SR3600', 'SR3800', 'SRDL-36-KIT', 'SRDL-38-KIT'];
  
  return allCustomers.filter(customer => {
    if (!customer.itemPurchased) return false;
    const item = customer.itemPurchased.toUpperCase();
    return affectedProducts.some(product => item.includes(product.toUpperCase()));
  });
}

export async function updateCustomerMarketingOptIn(email: string, optIn: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(customerPurchaseHistory)
    .set({ emailMarketingOptIn: optIn })
    .where(eq(customerPurchaseHistory.customerEmail, email.toLowerCase()));
  
  // Also update in main customers table if exists
  await db.update(customers)
    .set({ emailMarketingOptIn: optIn })
    .where(eq(customers.email, email.toLowerCase()));
  
  return { success: true };
}

// ============================================================================
// Marketing Email Queue Functions
// ============================================================================

export async function getMarketingEmailQueue(status?: 'pending' | 'sent' | 'failed' | 'cancelled') {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (status) {
    return await db.select().from(marketingEmailQueue)
      .where(eq(marketingEmailQueue.status, status))
      .orderBy(desc(marketingEmailQueue.createdAt));
  }
  
  return await db.select().from(marketingEmailQueue)
    .orderBy(desc(marketingEmailQueue.createdAt));
}

export async function getMarketingEmailQueueStats() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const pending = await db.select({ count: sql<number>`count(*)` })
    .from(marketingEmailQueue)
    .where(eq(marketingEmailQueue.status, 'pending'));
  
  const sent = await db.select({ count: sql<number>`count(*)` })
    .from(marketingEmailQueue)
    .where(eq(marketingEmailQueue.status, 'sent'));
  
  const failed = await db.select({ count: sql<number>`count(*)` })
    .from(marketingEmailQueue)
    .where(eq(marketingEmailQueue.status, 'failed'));
  
  return {
    pending: pending[0].count,
    sent: sent[0].count,
    failed: failed[0].count,
  };
}

export async function cancelPendingMarketingEmails(emailType?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (emailType) {
    await db.update(marketingEmailQueue)
      .set({ status: 'cancelled' })
      .where(and(
        eq(marketingEmailQueue.status, 'pending'),
        eq(marketingEmailQueue.emailType, emailType)
      ));
  } else {
    await db.update(marketingEmailQueue)
      .set({ status: 'cancelled' })
      .where(eq(marketingEmailQueue.status, 'pending'));
  }
  
  return { success: true };
}

export async function updateMarketingEmailStatus(
  emailId: number, 
  status: 'pending' | 'sent' | 'failed' | 'cancelled',
  failureReason?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = { status };
  
  if (status === 'sent') {
    updateData.sentAt = new Date();
  } else if (status === 'failed') {
    updateData.failedAt = new Date();
    if (failureReason) {
      updateData.failureReason = failureReason;
    }
  }
  
  await db.update(marketingEmailQueue)
    .set(updateData)
    .where(eq(marketingEmailQueue.id, emailId));
  
  return { success: true };
}

/**
 * Update marketing email content (subject, htmlContent, includeUnsubscribe)
 * Only allowed for pending emails
 */
export async function updateMarketingEmailContent(
  emailId: number,
  updates: {
    subject?: string;
    htmlContent?: string;
    includeUnsubscribe?: boolean;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Verify email is pending
  const email = await db.select().from(marketingEmailQueue)
    .where(eq(marketingEmailQueue.id, emailId))
    .limit(1);
  
  if (email.length === 0) {
    throw new Error("Email not found");
  }
  
  if (email[0].status !== 'pending') {
    throw new Error("Can only edit pending emails");
  }
  
  const updateData: any = {};
  if (updates.subject !== undefined) updateData.subject = updates.subject;
  if (updates.htmlContent !== undefined) updateData.htmlContent = updates.htmlContent;
  if (updates.includeUnsubscribe !== undefined) updateData.includeUnsubscribe = updates.includeUnsubscribe;
  
  if (Object.keys(updateData).length === 0) {
    return { success: true };
  }
  
  await db.update(marketingEmailQueue)
    .set(updateData)
    .where(eq(marketingEmailQueue.id, emailId));
  
  return { success: true };
}

// ============================================================================
// Email Send Tracking Functions
// ============================================================================

export async function getEmailSendTracking(date: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(emailSendTracking)
    .where(eq(emailSendTracking.date, date))
    .limit(1);
  
  return result[0] || null;
}

export async function getRecentEmailSendTracking(days: number = 7) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(emailSendTracking)
    .orderBy(desc(emailSendTracking.date))
    .limit(days);
}

// ============================================================================
// Marketing Email Settings Functions
// ============================================================================

export async function getMarketingEmailSettings() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(marketingEmailSettings);
}

export async function updateMarketingEmailSetting(key: string, value: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await db.select().from(marketingEmailSettings)
    .where(eq(marketingEmailSettings.settingKey, key))
    .limit(1);
  
  if (existing.length > 0) {
    await db.update(marketingEmailSettings)
      .set({ settingValue: value })
      .where(eq(marketingEmailSettings.settingKey, key));
  } else {
    await db.insert(marketingEmailSettings).values({
      settingKey: key,
      settingValue: value,
    });
  }
  
  return { success: true };
}


// ============================================================================
// Flagged Payments Functions
// ============================================================================

export async function createFlaggedPayment(data: InsertFlaggedPayment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(flaggedPayments).values(data);
}

export async function getFlaggedPaymentBySquareId(squarePaymentId: string): Promise<FlaggedPayment | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(flaggedPayments)
    .where(eq(flaggedPayments.squarePaymentId, squarePaymentId))
    .limit(1);
  
  return result[0] || null;
}

export async function getFlaggedPaymentById(id: number): Promise<FlaggedPayment | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(flaggedPayments)
    .where(eq(flaggedPayments.id, id))
    .limit(1);
  
  return result[0] || null;
}

export async function getAllFlaggedPayments(filters?: {
  reviewStatus?: 'pending' | 'approved' | 'voided' | 'refunded' | 'monitoring';
  riskLevel?: 'PENDING' | 'NORMAL' | 'MODERATE' | 'HIGH';
  orderType?: 'purchase' | 'rental';
}): Promise<FlaggedPayment[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  let query = db.select().from(flaggedPayments);
  
  const conditions = [];
  if (filters?.reviewStatus) {
    conditions.push(eq(flaggedPayments.reviewStatus, filters.reviewStatus));
  }
  if (filters?.riskLevel) {
    conditions.push(eq(flaggedPayments.riskLevel, filters.riskLevel));
  }
  if (filters?.orderType) {
    conditions.push(eq(flaggedPayments.orderType, filters.orderType));
  }
  
  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }
  
  return await query.orderBy(desc(flaggedPayments.createdAt));
}

export async function getPendingFlaggedPayments(): Promise<FlaggedPayment[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(flaggedPayments)
    .where(eq(flaggedPayments.reviewStatus, 'pending'))
    .orderBy(desc(flaggedPayments.createdAt));
}

export async function updateFlaggedPaymentReview(
  id: number,
  data: {
    reviewStatus: 'pending' | 'approved' | 'voided' | 'refunded' | 'monitoring';
    reviewedBy?: number;
    reviewNotes?: string;
    actionTaken?: 'none' | 'approved' | 'voided' | 'refunded' | 'partial_refund';
    refundAmount?: string;
    refundId?: string;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(flaggedPayments)
    .set({
      reviewStatus: data.reviewStatus,
      reviewedBy: data.reviewedBy,
      reviewedAt: new Date(),
      reviewNotes: data.reviewNotes,
      actionTaken: data.actionTaken,
      refundAmount: data.refundAmount,
      refundId: data.refundId,
    })
    .where(eq(flaggedPayments.id, id));
}

export async function getFlaggedPaymentStats(): Promise<{
  total: number;
  pending: number;
  approved: number;
  voided: number;
  refunded: number;
  monitoring: number;
  highRisk: number;
  moderateRisk: number;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const all = await db.select().from(flaggedPayments);
  
  return {
    total: all.length,
    pending: all.filter(p => p.reviewStatus === 'pending').length,
    approved: all.filter(p => p.reviewStatus === 'approved').length,
    voided: all.filter(p => p.reviewStatus === 'voided').length,
    refunded: all.filter(p => p.reviewStatus === 'refunded').length,
    monitoring: all.filter(p => p.reviewStatus === 'monitoring').length,
    highRisk: all.filter(p => p.riskLevel === 'HIGH').length,
    moderateRisk: all.filter(p => p.riskLevel === 'MODERATE').length,
  };
}


export async function updateFlaggedPaymentHold(
  squarePaymentId: string,
  data: {
    isHeld: boolean;
    delayedUntil?: Date | null;
    delayAction?: string | null;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(flaggedPayments)
    .set({
      isHeld: data.isHeld,
      delayedUntil: data.delayedUntil,
      delayAction: data.delayAction,
    })
    .where(eq(flaggedPayments.squarePaymentId, squarePaymentId));
}


// ==================== Square Webhook Events ====================

export async function createSquareWebhookEvent(
  data: Omit<InsertSquareWebhookEvent, "id" | "receivedAt">
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(squareWebhookEvents).values({
    ...data,
    receivedAt: new Date(),
  });
  
  return result[0].insertId;
}

export async function getSquareWebhookEvents(options?: {
  limit?: number;
  offset?: number;
  eventCategory?: string;
  eventType?: string;
  eventTypes?: string[]; // Support multiple event types
  startDate?: Date;
  endDate?: Date;
}): Promise<SquareWebhookEvent[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  let query = db.select().from(squareWebhookEvents);
  
  const conditions: any[] = [];
  
  if (options?.eventCategory) {
    conditions.push(eq(squareWebhookEvents.eventCategory, options.eventCategory));
  }
  
  // Support multiple event types with inArray
  if (options?.eventTypes && options.eventTypes.length > 0) {
    conditions.push(inArray(squareWebhookEvents.eventType, options.eventTypes));
  } else if (options?.eventType) {
    conditions.push(eq(squareWebhookEvents.eventType, options.eventType));
  }
  
  if (options?.startDate) {
    conditions.push(sql`${squareWebhookEvents.receivedAt} >= ${options.startDate}`);
  }
  
  if (options?.endDate) {
    conditions.push(sql`${squareWebhookEvents.receivedAt} <= ${options.endDate}`);
  }
  
  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }
  
  query = query.orderBy(desc(squareWebhookEvents.receivedAt)) as any;
  
  if (options?.limit) {
    query = query.limit(options.limit) as any;
  }
  
  if (options?.offset) {
    query = query.offset(options.offset) as any;
  }
  
  return await query;
}

export async function getSquareWebhookEventById(id: number): Promise<SquareWebhookEvent | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const results = await db.select().from(squareWebhookEvents)
    .where(eq(squareWebhookEvents.id, id))
    .limit(1);
  
  return results[0] || null;
}

export async function getSquareWebhookEventByEventId(eventId: string): Promise<SquareWebhookEvent | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const results = await db.select().from(squareWebhookEvents)
    .where(eq(squareWebhookEvents.eventId, eventId))
    .limit(1);
  
  return results[0] || null;
}

export async function getSquareWebhookEventStats(): Promise<{
  total: number;
  byCategory: Record<string, number>;
  byType: Record<string, number>;
  last24Hours: number;
  last7Days: number;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const all = await db.select().from(squareWebhookEvents);
  
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  const byCategory: Record<string, number> = {};
  const byType: Record<string, number> = {};
  let last24Hours = 0;
  let last7Days = 0;
  
  for (const event of all) {
    // Count by category
    byCategory[event.eventCategory] = (byCategory[event.eventCategory] || 0) + 1;
    
    // Count by type
    byType[event.eventType] = (byType[event.eventType] || 0) + 1;
    
    // Count recent events
    if (event.receivedAt >= oneDayAgo) {
      last24Hours++;
    }
    if (event.receivedAt >= sevenDaysAgo) {
      last7Days++;
    }
  }
  
  return {
    total: all.length,
    byCategory,
    byType,
    last24Hours,
    last7Days,
  };
}

export async function deleteSquareWebhookEvent(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(squareWebhookEvents).where(eq(squareWebhookEvents.id, id));
}

export async function deleteOldSquareWebhookEvents(olderThanDays: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
  
  const result = await db.delete(squareWebhookEvents)
    .where(sql`${squareWebhookEvents.receivedAt} < ${cutoffDate}`);
  
  return result[0].affectedRows || 0;
}


// ============================================================================
// RMA (Return Merchandise Authorization) Functions
// ============================================================================

// Generate unique RMA number
export async function generateRmaNumber(): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const year = new Date().getFullYear();
  const prefix = `RMA-${year}-`;
  
  // Get the highest RMA number for this year
  const result = await db.select({ rmaNumber: rmaRequests.rmaNumber })
    .from(rmaRequests)
    .where(sql`${rmaRequests.rmaNumber} LIKE ${prefix + '%'}`)
    .orderBy(desc(rmaRequests.rmaNumber))
    .limit(1);
  
  let nextNum = 1;
  if (result.length > 0) {
    const lastNum = parseInt(result[0].rmaNumber.replace(prefix, ''), 10);
    nextNum = lastNum + 1;
  }
  
  return `${prefix}${nextNum.toString().padStart(5, '0')}`;
}

// Create RMA request
export async function createRmaRequest(data: Omit<InsertRmaRequest, 'rmaNumber'>): Promise<{ insertId: number; rmaNumber: string }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const rmaNumber = await generateRmaNumber();
  const result = await db.insert(rmaRequests).values({ ...data, rmaNumber });
  const insertId = Number((result as any).insertId || (result as any)[0]?.insertId || 0);
  
  // Add initial status history
  await db.insert(rmaStatusHistory).values({
    rmaId: insertId,
    previousStatus: null,
    newStatus: 'submitted',
    notes: 'RMA request submitted by customer'
  });
  
  return { insertId, rmaNumber };
}

// Get RMA request by ID
export async function getRmaRequestById(id: number): Promise<RmaRequest | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(rmaRequests).where(eq(rmaRequests.id, id)).limit(1);
  return result[0] || null;
}

// Get RMA request by RMA number
export async function getRmaRequestByNumber(rmaNumber: string): Promise<RmaRequest | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(rmaRequests).where(eq(rmaRequests.rmaNumber, rmaNumber)).limit(1);
  return result[0] || null;
}

// Get all RMA requests with pagination
export async function getAllRmaRequests(options?: { 
  status?: string; 
  limit?: number; 
  offset?: number;
}): Promise<RmaRequest[]> {
  const db = await getDb();
  if (!db) return [];
  
  let query = db.select().from(rmaRequests);
  
  if (options?.status) {
    query = query.where(eq(rmaRequests.status, options.status as any));
  }
  
  query = query.orderBy(desc(rmaRequests.createdAt));
  
  if (options?.limit) {
    query = query.limit(options.limit);
  }
  if (options?.offset) {
    query = query.offset(options.offset);
  }
  
  return await query;
}

// Get RMA requests by customer email
export async function getRmaRequestsByEmail(email: string): Promise<RmaRequest[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(rmaRequests)
    .where(eq(rmaRequests.email, email))
    .orderBy(desc(rmaRequests.createdAt));
}

// Update RMA request
export async function updateRmaRequest(id: number, data: Partial<InsertRmaRequest>, userId?: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get current status for history tracking
  const current = await getRmaRequestById(id);
  
  await db.update(rmaRequests).set(data).where(eq(rmaRequests.id, id));
  
  // If status changed, add to history
  if (current && data.status && data.status !== current.status) {
    await db.insert(rmaStatusHistory).values({
      rmaId: id,
      previousStatus: current.status,
      newStatus: data.status,
      changedBy: userId || null,
    });
  }
}

// Add RMA item
export async function addRmaItem(data: InsertRmaItem): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(rmaItems).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Get RMA items by RMA ID
export async function getRmaItemsByRmaId(rmaId: number): Promise<RmaItem[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(rmaItems).where(eq(rmaItems.rmaId, rmaId));
}

// Get RMA item by ID
export async function getRmaItemById(id: number): Promise<RmaItem | null> {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db.select().from(rmaItems).where(eq(rmaItems.id, id)).limit(1);
  return results[0] || null;
}

// Update RMA item
export async function updateRmaItem(id: number, data: Partial<InsertRmaItem>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(rmaItems).set(data).where(eq(rmaItems.id, id));
}

// Add RMA image
export async function addRmaImage(data: InsertRmaImage): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(rmaImages).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Get RMA images by RMA ID
export async function getRmaImagesByRmaId(rmaId: number): Promise<RmaImage[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(rmaImages).where(eq(rmaImages.rmaId, rmaId));
}

// Get single RMA image by ID
export async function getRmaImageById(id: number): Promise<RmaImage | null> {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db.select().from(rmaImages).where(eq(rmaImages.id, id));
  return results[0] || null;
}

// Delete RMA image
export async function deleteRmaImage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(rmaImages).where(eq(rmaImages.id, id));
}

// Add RMA charge item
export async function addRmaChargeItem(data: InsertRmaChargeItem): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(rmaChargeItems).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Get RMA charge items by RMA ID
export async function getRmaChargeItemsByRmaId(rmaId: number): Promise<RmaChargeItem[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(rmaChargeItems).where(eq(rmaChargeItems.rmaId, rmaId));
}

// Update RMA charge item
export async function updateRmaChargeItem(id: number, data: Partial<InsertRmaChargeItem>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(rmaChargeItems).set(data).where(eq(rmaChargeItems.id, id));
}

// Delete RMA charge item
export async function deleteRmaChargeItem(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(rmaChargeItems).where(eq(rmaChargeItems.id, id));
}

// Get RMA status history
export async function getRmaStatusHistory(rmaId: number): Promise<RmaStatusHistory[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(rmaStatusHistory)
    .where(eq(rmaStatusHistory.rmaId, rmaId))
    .orderBy(desc(rmaStatusHistory.createdAt));
}

// Add RMA email log
export async function addRmaEmailLog(data: InsertRmaEmailLog): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(rmaEmailLog).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Get RMA email logs
export async function getRmaEmailLogs(rmaId: number): Promise<RmaEmailLog[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(rmaEmailLog)
    .where(eq(rmaEmailLog.rmaId, rmaId))
    .orderBy(desc(rmaEmailLog.sentAt));
}

// ============================================================================
// Master Repair Items Functions
// ============================================================================

// Get all active master repair items
export async function getMasterRepairItems(): Promise<MasterRepairItem[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(masterRepairItems)
    .where(eq(masterRepairItems.isActive, true))
    .orderBy(masterRepairItems.category, masterRepairItems.itemNumber);
}

// Get all master repair items (including inactive) for admin
export async function getAllMasterRepairItems(): Promise<MasterRepairItem[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(masterRepairItems)
    .orderBy(masterRepairItems.category, masterRepairItems.itemNumber);
}

// Get master repair item by ID
export async function getMasterRepairItemById(id: number): Promise<MasterRepairItem | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(masterRepairItems).where(eq(masterRepairItems.id, id)).limit(1);
  return result[0] || null;
}

// Create master repair item
export async function createMasterRepairItem(data: InsertMasterRepairItem): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(masterRepairItems).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Update master repair item
export async function updateMasterRepairItem(id: number, data: Partial<InsertMasterRepairItem>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(masterRepairItems).set(data).where(eq(masterRepairItems.id, id));
}

// Delete master repair item (soft delete)
export async function deleteMasterRepairItem(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(masterRepairItems).set({ isActive: false }).where(eq(masterRepairItems.id, id));
}

// ============================================================================
// Custom RMA Products Functions
// ============================================================================

// Get all custom RMA products
export async function getCustomRmaProducts(): Promise<CustomRmaProduct[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(customRmaProducts).orderBy(customRmaProducts.modelNumber);
}

// Get custom RMA product by model number
export async function getCustomRmaProductByModelNumber(modelNumber: string): Promise<CustomRmaProduct | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(customRmaProducts)
    .where(eq(customRmaProducts.modelNumber, modelNumber))
    .limit(1);
  return result[0] || null;
}

// Create or update custom RMA product
export async function upsertCustomRmaProduct(data: InsertCustomRmaProduct): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if exists
  const existing = await getCustomRmaProductByModelNumber(data.modelNumber);
  if (existing) {
    await db.update(customRmaProducts).set(data).where(eq(customRmaProducts.id, existing.id));
    return { insertId: existing.id };
  }
  
  const result = await db.insert(customRmaProducts).values(data);
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Calculate total charges for RMA
export async function calculateRmaTotalCharges(rmaId: number): Promise<{
  repairCharges: number;
  partsCharges: number;
  returnShippingCharges: number;
  totalCharges: number;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const chargeItems = await getRmaChargeItemsByRmaId(rmaId);
  
  let repairCharges = 0;
  let partsCharges = 0;
  let returnShippingCharges = 0;
  
  for (const item of chargeItems) {
    const total = parseFloat(item.totalPrice?.toString() || '0');
    switch (item.chargeType) {
      case 'labor':
        repairCharges += total;
        break;
      case 'parts':
        partsCharges += total;
        break;
      case 'shipping':
        returnShippingCharges += total;
        break;
      default:
        repairCharges += total; // Other charges go to repair
    }
  }
  
  const totalCharges = repairCharges + partsCharges + returnShippingCharges;
  
  // Update RMA with calculated totals
  await db.update(rmaRequests).set({
    repairCharges: repairCharges.toFixed(2),
    partsCharges: partsCharges.toFixed(2),
    returnShippingCharges: returnShippingCharges.toFixed(2),
    totalCharges: totalCharges.toFixed(2),
  }).where(eq(rmaRequests.id, rmaId));
  
  return { repairCharges, partsCharges, returnShippingCharges, totalCharges };
}


// ============================================================================
// RMA Shipping Packages Functions
// ============================================================================

// Get shipping packages for an RMA
export async function getRmaShippingPackages(rmaId: number): Promise<RmaShippingPackage[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(rmaShippingPackages)
    .where(eq(rmaShippingPackages.rmaId, rmaId))
    .orderBy(rmaShippingPackages.packageNumber);
}

// Add shipping package
export async function addRmaShippingPackage(data: InsertRmaShippingPackage): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get next package number
  const existing = await getRmaShippingPackages(data.rmaId);
  const nextNumber = existing.length > 0 
    ? Math.max(...existing.map(p => p.packageNumber)) + 1 
    : 1;
  
  const result = await db.insert(rmaShippingPackages).values({
    ...data,
    packageNumber: nextNumber,
  });
  
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Update shipping package
export async function updateRmaShippingPackage(id: number, data: Partial<InsertRmaShippingPackage>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(rmaShippingPackages).set(data).where(eq(rmaShippingPackages.id, id));
}

// Delete shipping package
export async function deleteRmaShippingPackage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(rmaShippingPackages).where(eq(rmaShippingPackages.id, id));
}

// Get shipping package by ID
export async function getRmaShippingPackageById(id: number): Promise<RmaShippingPackage | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(rmaShippingPackages).where(eq(rmaShippingPackages.id, id)).limit(1);
  return result[0] || null;
}


// ============================================================================
// Order Tracking Packages Functions (Multi-box shipments)
// ============================================================================

// Get tracking packages for an order
export async function getOrderTrackingPackages(orderId: number): Promise<OrderTrackingPackage[]> {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(orderTrackingPackages)
    .where(eq(orderTrackingPackages.orderId, orderId))
    .orderBy(orderTrackingPackages.packageNumber);
}

// Add tracking package to order
export async function addOrderTrackingPackage(data: InsertOrderTrackingPackage): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get next package number
  const existing = await getOrderTrackingPackages(data.orderId);
  const nextNumber = existing.length > 0 
    ? Math.max(...existing.map(p => p.packageNumber)) + 1 
    : 1;
  
  const result = await db.insert(orderTrackingPackages).values({
    ...data,
    packageNumber: nextNumber,
  });
  
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Update order tracking package
export async function updateOrderTrackingPackage(id: number, data: Partial<InsertOrderTrackingPackage>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(orderTrackingPackages).set(data).where(eq(orderTrackingPackages.id, id));
}

// Delete order tracking package
export async function deleteOrderTrackingPackage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(orderTrackingPackages).where(eq(orderTrackingPackages.id, id));
}

// Get order tracking package by ID
export async function getOrderTrackingPackageById(id: number): Promise<OrderTrackingPackage | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(orderTrackingPackages).where(eq(orderTrackingPackages.id, id)).limit(1);
  return result[0] || null;
}

// ============================================================================
// Rental Tracking Packages Functions (Multi-box shipments)
// ============================================================================

// Get tracking packages for a rental order
export async function getRentalTrackingPackages(rentalOrderId: number, packageType?: 'outbound' | 'return'): Promise<RentalTrackingPackage[]> {
  const db = await getDb();
  if (!db) return [];
  
  let query = db.select().from(rentalTrackingPackages)
    .where(eq(rentalTrackingPackages.rentalOrderId, rentalOrderId));
  
  if (packageType) {
    query = query.where(eq(rentalTrackingPackages.packageType, packageType)) as any;
  }
  
  return await query.orderBy(rentalTrackingPackages.packageNumber);
}

// Add tracking package to rental order
export async function addRentalTrackingPackage(data: InsertRentalTrackingPackage): Promise<{ insertId: number }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get next package number for this type
  const existing = await getRentalTrackingPackages(data.rentalOrderId, data.packageType);
  const nextNumber = existing.length > 0 
    ? Math.max(...existing.map(p => p.packageNumber)) + 1 
    : 1;
  
  const result = await db.insert(rentalTrackingPackages).values({
    ...data,
    packageNumber: nextNumber,
  });
  
  return { insertId: Number((result as any).insertId || (result as any)[0]?.insertId || 0) };
}

// Update rental tracking package
export async function updateRentalTrackingPackage(id: number, data: Partial<InsertRentalTrackingPackage>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(rentalTrackingPackages).set(data).where(eq(rentalTrackingPackages.id, id));
}

// Delete rental tracking package
export async function deleteRentalTrackingPackage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(rentalTrackingPackages).where(eq(rentalTrackingPackages.id, id));
}

// Get rental tracking package by ID
export async function getRentalTrackingPackageById(id: number): Promise<RentalTrackingPackage | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(rentalTrackingPackages).where(eq(rentalTrackingPackages.id, id)).limit(1);
  return result[0] || null;
}


// ============================================================================
// Storage Usage Functions
// ============================================================================

import * as fs from 'fs';
import * as path from 'path';

/**
 * Calculate storage usage for a directory recursively
 */
async function getDirectorySize(dirPath: string): Promise<number> {
  let totalSize = 0;
  
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory()) {
        totalSize += await getDirectorySize(fullPath);
      } else if (entry.isFile()) {
        const stats = await fs.promises.stat(fullPath);
        totalSize += stats.size;
      }
    }
  } catch (error) {
    // Directory doesn't exist or access denied
    console.error(`Error reading directory ${dirPath}:`, error);
  }
  
  return totalSize;
}

/**
 * Get storage usage breakdown by category
 */
export async function getStorageUsage(): Promise<{
  totalUsedBytes: number;
  totalUsedGB: number;
  allocatedGB: number;
  remainingGB: number;
  usagePercent: number;
  breakdown: {
    category: string;
    bytes: number;
    mb: number;
    percent: number;
  }[];
}> {
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  const backupsDir = '/tmp/backups';
  
  // Get allocated storage from settings (default 10GB)
  const allocatedSetting = await getSiteSetting('storage_allocation_gb');
  const allocatedGB = allocatedSetting ? parseFloat(allocatedSetting.settingValue) : 10;
  const allocatedBytes = allocatedGB * 1024 * 1024 * 1024;
  
  // Define categories and their directories
  const categories = [
    { name: 'Product Images', path: path.join(uploadsDir, 'products') },
    { name: 'Product Images (Alt)', path: path.join(uploadsDir, 'product-images') },
    { name: 'Media Library', path: path.join(uploadsDir, 'media-library') },
    { name: 'Customer Reviews', path: path.join(uploadsDir, 'reviews') },
    { name: 'Registrations', path: path.join(uploadsDir, 'registrations') },
    { name: 'Application Notes', path: path.join(uploadsDir, 'application-notes') },
    { name: 'Application Sections', path: path.join(uploadsDir, 'application-sections') },
    { name: 'Generated Files', path: path.join(uploadsDir, 'generated') },
    { name: 'Invoices', path: path.join(uploadsDir, 'invoices') },
    { name: 'Packing Slips', path: path.join(uploadsDir, 'packing-slips') },
    { name: 'RMA Images', path: path.join(uploadsDir, 'rma') },
    { name: 'Backups (Temp)', path: backupsDir },
  ];
  
  const breakdown: { category: string; bytes: number; mb: number; percent: number }[] = [];
  let totalUsedBytes = 0;
  
  for (const cat of categories) {
    const bytes = await getDirectorySize(cat.path);
    totalUsedBytes += bytes;
    breakdown.push({
      category: cat.name,
      bytes,
      mb: Math.round((bytes / 1024 / 1024) * 100) / 100,
      percent: 0, // Will calculate after total is known
    });
  }
  
  // Calculate "Other" category for any uncategorized uploads
  const totalUploadsSize = await getDirectorySize(uploadsDir);
  const categorizedSize = breakdown.reduce((sum, b) => sum + b.bytes, 0) - (await getDirectorySize(backupsDir));
  const otherSize = totalUploadsSize - categorizedSize;
  
  if (otherSize > 0) {
    breakdown.push({
      category: 'Other Uploads',
      bytes: otherSize,
      mb: Math.round((otherSize / 1024 / 1024) * 100) / 100,
      percent: 0,
    });
    totalUsedBytes += otherSize;
  }
  
  // Calculate percentages
  for (const item of breakdown) {
    item.percent = totalUsedBytes > 0 ? Math.round((item.bytes / totalUsedBytes) * 1000) / 10 : 0;
  }
  
  // Sort by size descending
  breakdown.sort((a, b) => b.bytes - a.bytes);
  
  const totalUsedGB = Math.round((totalUsedBytes / 1024 / 1024 / 1024) * 1000) / 1000;
  const remainingGB = Math.max(0, Math.round((allocatedGB - totalUsedGB) * 1000) / 1000);
  const usagePercent = Math.round((totalUsedBytes / allocatedBytes) * 1000) / 10;
  
  return {
    totalUsedBytes,
    totalUsedGB,
    allocatedGB,
    remainingGB,
    usagePercent,
    breakdown: breakdown.filter(b => b.bytes > 0), // Only return non-empty categories
  };
}


// ============================================
// SEO Verification Codes
// ============================================

export async function getSeoVerificationCodes() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(seoVerificationCodes).orderBy(asc(seoVerificationCodes.searchEngine));
}

export async function getActiveSeoVerificationCodes() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(seoVerificationCodes).where(eq(seoVerificationCodes.isActive, true));
}

export async function upsertSeoVerificationCode(
  searchEngine: string,
  verificationCode: string,
  metaTagName: string,
  isActive: boolean = true
) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  
  // Try to update first, if no rows affected, insert
  const existing = await db.select().from(seoVerificationCodes)
    .where(eq(seoVerificationCodes.searchEngine, searchEngine)).limit(1);
  
  if (existing.length > 0) {
    await db.update(seoVerificationCodes)
      .set({ verificationCode, metaTagName, isActive })
      .where(eq(seoVerificationCodes.searchEngine, searchEngine));
    return { id: existing[0].id, updated: true };
  } else {
    const result = await db.insert(seoVerificationCodes).values({
      searchEngine,
      verificationCode,
      metaTagName,
      isActive,
    });
    return { id: (result as any)[0]?.insertId, updated: false };
  }
}

export async function deleteSeoVerificationCode(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  await db.delete(seoVerificationCodes).where(eq(seoVerificationCodes.id, id));
}

// ============================================
// SEO Backlinks
// ============================================

export async function getAllSeoBacklinks() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(seoBacklinks).orderBy(asc(seoBacklinks.displayOrder));
}

export async function getActiveSeoBacklinks() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(seoBacklinks)
    .where(eq(seoBacklinks.isActive, true))
    .orderBy(asc(seoBacklinks.displayOrder));
}

export async function createSeoBacklink(data: InsertSeoBacklink) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  const result = await db.insert(seoBacklinks).values(data);
  return { insertId: (result as any)[0]?.insertId };
}

export async function updateSeoBacklink(id: number, data: Partial<InsertSeoBacklink>) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  await db.update(seoBacklinks).set(data).where(eq(seoBacklinks.id, id));
}

export async function deleteSeoBacklink(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  await db.delete(seoBacklinks).where(eq(seoBacklinks.id, id));
}

// ============================================
// FAQ Category Orders
// ============================================

export async function getFaqCategoryOrders() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(faqCategoryOrders).orderBy(asc(faqCategoryOrders.displayOrder));
}

export async function updateFaqCategoryOrder(category: string, displayOrder: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  
  // Upsert: update if exists, insert if not
  const existing = await db.select().from(faqCategoryOrders)
    .where(eq(faqCategoryOrders.category, category)).limit(1);
  
  if (existing.length > 0) {
    await db.update(faqCategoryOrders)
      .set({ displayOrder })
      .where(eq(faqCategoryOrders.category, category));
  } else {
    await db.insert(faqCategoryOrders).values({ category, displayOrder });
  }
}

// ============================================
// Company Policies
// ============================================

export async function getAllPolicies() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(companyPolicies);
}

export async function getPolicyByType(policyType: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(companyPolicies)
    .where(eq(companyPolicies.policyType, policyType)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getPublishedPolicies() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(companyPolicies)
    .where(eq(companyPolicies.isPublished, true));
}

export async function upsertPolicy(
  policyType: string,
  title: string,
  content: string,
  lastUpdatedBy?: string,
  isPublished: boolean = true
) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  
  const existing = await db.select().from(companyPolicies)
    .where(eq(companyPolicies.policyType, policyType)).limit(1);
  
  if (existing.length > 0) {
    await db.update(companyPolicies)
      .set({ title, content, lastUpdatedBy, isPublished })
      .where(eq(companyPolicies.policyType, policyType));
    return { id: existing[0].id, updated: true };
  } else {
    const result = await db.insert(companyPolicies).values({
      policyType,
      title,
      content,
      lastUpdatedBy,
      isPublished,
    });
    return { id: (result as any)[0]?.insertId, updated: false };
  }
}

export async function deletePolicy(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  await db.delete(companyPolicies).where(eq(companyPolicies.id, id));
}

// ============================================
// Company Holidays
// ============================================

export async function getAllHolidays() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(companyHolidays).orderBy(asc(companyHolidays.date));
}

export async function getUpcomingHolidays(daysAhead: number = 30) {
  const db = await getDb();
  if (!db) return [];
  
  const now = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);
  
  return await db.select().from(companyHolidays)
    .where(and(
      gte(companyHolidays.date, now),
      lte(companyHolidays.date, futureDate)
    ))
    .orderBy(asc(companyHolidays.date));
}

export async function getHolidaysAffectingShipping() {
  const db = await getDb();
  if (!db) return [];
  
  const now = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 14); // Look 2 weeks ahead
  
  return await db.select().from(companyHolidays)
    .where(and(
      eq(companyHolidays.affectsShipping, true),
      gte(companyHolidays.date, now),
      lte(companyHolidays.date, futureDate)
    ))
    .orderBy(asc(companyHolidays.date));
}

export async function createHoliday(data: InsertCompanyHoliday) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  const result = await db.insert(companyHolidays).values(data);
  return { insertId: (result as any)[0]?.insertId };
}

export async function updateHoliday(id: number, data: Partial<InsertCompanyHoliday>) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  await db.update(companyHolidays).set(data).where(eq(companyHolidays.id, id));
}

export async function deleteHoliday(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  await db.delete(companyHolidays).where(eq(companyHolidays.id, id));
}

// ============================================
// Customer Account Linking
// ============================================

export async function linkCustomerToUser(customerId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  
  return await db.update(customers)
    .set({ userId })
    .where(eq(customers.id, customerId));
}


// ============================================================================
// Customer Conversion Tracking
// ============================================================================

/**
 * Mark an imported customer as converted (made purchase, registered product, or submitted RMA)
 */
export async function markCustomerConverted(customerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not initialized");
  
  return db
    .update(customers)
    .set({ convertedAt: new Date() })
    .where(eq(customers.id, customerId));
}

/**
 * Get all imported customers (for admin view)
 */
export async function getImportedCustomers() {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(customers)
    .where(eq(customers.isImported, true))
    .orderBy(desc(customers.importedAt));
}

/**
 * Get converted imported customers
 */
export async function getConvertedImportedCustomers() {
  const db = await getDb();
  if (!db) return [];
  
  return db
    .select()
    .from(customers)
    .where(and(
      eq(customers.isImported, true),
      isNotNull(customers.convertedAt)
    ))
    .orderBy(desc(customers.convertedAt));
}

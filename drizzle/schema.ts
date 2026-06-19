import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, decimal, date } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  phone: varchar("phone", { length: 32 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  emailVerified: boolean("emailVerified").default(false).notNull(),
  emailVerificationToken: varchar("emailVerificationToken", { length: 64 }),
  emailVerificationExpiry: timestamp("emailVerificationExpiry"),
  passwordResetToken: varchar("passwordResetToken", { length: 64 }),
  passwordResetExpiry: timestamp("passwordResetExpiry"),
  twoFactorEnabled: boolean("twoFactorEnabled").default(false).notNull(),
  twoFactorCode: varchar("twoFactorCode", { length: 6 }),
  twoFactorExpiry: timestamp("twoFactorExpiry"),
  tempPasswordHash: varchar("tempPasswordHash", { length: 255 }), // Temporary storage for password change verification
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Products table - all radar guns, displays, software, and accessories
 */
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  productId: varchar("productId", { length: 64 }).notNull().unique(), // e.g., "sr4000"
  upc: varchar("upc", { length: 20 }), // Universal Product Code for Amazon/retail integration
  name: varchar("name", { length: 255 }).notNull(),
  category: varchar("category", { length: 64 }).notNull(), // radar-guns, displays, software, accessories
  subcategory: varchar("subcategory", { length: 64 }), // power, cables, cases, mounting
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  inStock: boolean("inStock").default(true).notNull(),
  stockStatus: mysqlEnum("stockStatus", ["in_stock", "low_stock", "out_of_stock", "pre_order"]).default("in_stock").notNull(),
  stockQuantity: int("stockQuantity").default(0),
  lowStockThreshold: int("lowStockThreshold").default(5),
  leadTimeDays: int("leadTimeDays"), // Lead time for pre-order or out-of-stock items
  featured: boolean("featured").default(false).notNull(),
  freeShipping: boolean("freeShipping").default(false).notNull(),
  isDigitalDownload: boolean("isDigitalDownload").default(false).notNull(), // Digital products don't need tracking
  shortDescription: text("shortDescription"),
  fullDescription: text("fullDescription"),
  features: text("features"), // JSON array
  specifications: text("specifications"), // JSON object
  images: text("images"), // JSON array of image paths
  videos: text("videos"), // JSON array of video URLs (YouTube, Vimeo, direct)
  sports: text("sports"), // JSON array of applicable sports (e.g., ["Baseball", "Softball", "Cricket"])
  shippingWeight: int("shippingWeight").notNull(), // in lbs
  boxSize: varchar("boxSize", { length: 64 }), // e.g., "12\" x 10\" x 5\" (for display)
  packageLength: int("packageLength"), // in inches
  packageWidth: int("packageWidth"), // in inches
  packageHeight: int("packageHeight"), // in inches
  handlingDays: int("handlingDays").default(2).notNull(),
  hsCode: varchar("hsCode", { length: 20 }), // Harmonized System code for customs
  countryOfOrigin: varchar("countryOfOrigin", { length: 2 }), // ISO 2-letter country code (e.g., "US", "CN")
  seoTitle: varchar("seoTitle", { length: 255 }),
  seoDescription: text("seoDescription"),
  seoKeywords: text("seoKeywords"),
  seoH1: varchar("seoH1", { length: 255 }),
  seoMetaTitle: varchar("seoMetaTitle", { length: 255 }),
  seoMetaDescription: text("seoMetaDescription"),
  seoPrimaryKeyword: varchar("seoPrimaryKeyword", { length: 128 }),
  seoSecondaryKeywords: text("seoSecondaryKeywords"), // JSON array
  seoLongTailKeywords: text("seoLongTailKeywords"), // JSON array
  seoHiddenKeywords: text("seoHiddenKeywords"), // JSON array
  displayOrder: int("displayOrder").default(0).notNull(), // Lower numbers appear first in admin
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * FAQs table - frequently asked questions with categories and ordering
 */
export const faqs = mysqlTable("faqs", {
  id: int("id").autoincrement().primaryKey(),
  category: varchar("category", { length: 128 }).notNull(), // General, Products, Shipping, Technical, etc.
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  displayOrder: int("displayOrder").default(0).notNull(), // Lower numbers appear first
  isPublished: boolean("isPublished").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FAQ = typeof faqs.$inferSelect;
export type InsertFAQ = typeof faqs.$inferInsert;

/**
 * FAQ Analytics table - tracks which questions are opened/viewed
 */
export const faqAnalytics = mysqlTable("faq_analytics", {
  id: int("id").autoincrement().primaryKey(),
  faqId: int("faqId").notNull(), // Reference to faqs table
  viewCount: int("viewCount").default(0).notNull(), // Total times this FAQ was opened
  lastViewedAt: timestamp("lastViewedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FAQAnalytics = typeof faqAnalytics.$inferSelect;
export type InsertFAQAnalytics = typeof faqAnalytics.$inferInsert;

/**
 * Customers table - stores customer information and marketing preferences
 */
export const customers = mysqlTable("customers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"), // Link to users table if they create an account
  email: varchar("email", { length: 320 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 32 }),
  
  // Billing Address
  billingAddress1: varchar("billingAddress1", { length: 255 }),
  billingAddress2: varchar("billingAddress2", { length: 255 }),
  billingCity: varchar("billingCity", { length: 128 }),
  billingState: varchar("billingState", { length: 64 }),
  billingZip: varchar("billingZip", { length: 16 }),
  billingCountry: varchar("billingCountry", { length: 64 }).default("USA"),
  
  // Shipping Address
  shippingAddress1: varchar("shippingAddress1", { length: 255 }),
  shippingAddress2: varchar("shippingAddress2", { length: 255 }),
  shippingCity: varchar("shippingCity", { length: 128 }),
  shippingState: varchar("shippingState", { length: 64 }),
  shippingZip: varchar("shippingZip", { length: 16 }),
  shippingCountry: varchar("shippingCountry", { length: 64 }).default("USA"),
  
  emailMarketingOptIn: boolean("emailMarketingOptIn").default(true).notNull(),
  referralSource: varchar("referralSource", { length: 64 }), // How did you hear about us?
  referralSourceOther: text("referralSourceOther"), // If "other" is selected
  // Review request discount tracking
  reviewDiscountCode: varchar("reviewDiscountCode", { length: 50 }), // e.g., "REVIEW20-ABC12345"
  reviewDiscountExpiresAt: timestamp("reviewDiscountExpiresAt"),
  reviewDiscountUsed: boolean("reviewDiscountUsed").default(false),
  reviewRequestSent: timestamp("reviewRequestSent"), // When review request email was sent
  lastMarketingEmailSent: timestamp("lastMarketingEmailSent"), // Track when last marketing email was sent (for 2-week frequency limit)
  isImported: boolean("isImported").default(false).notNull(), // Whether customer was imported from CSV vs created through purchase/registration
  importedAt: timestamp("importedAt"), // When customer was imported
  convertedAt: timestamp("convertedAt"), // When imported customer made first purchase/registration/RMA
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;

/**
 * Orders table - stores all customer orders
 */
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  orderNumber: varchar("orderNumber", { length: 32 }).notNull().unique(),
  customerId: int("customerId").notNull(),
  userId: int("userId"), // If customer has an account
  status: mysqlEnum("status", ["pending", "processing", "shipped", "delivered", "cancelled"]).default("pending").notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  shippingCost: decimal("shippingCost", { precision: 10, scale: 2 }).notNull(),
  tax: decimal("tax", { precision: 10, scale: 2 }).notNull(),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  shippingMethod: varchar("shippingMethod", { length: 64 }),
  deliveryMethod: mysqlEnum("deliveryMethod", ["shipped", "pickup", "digital"]).default("shipped").notNull(), // Shipped, Pickup (no tracking), or Digital Download (no tracking)
  shippingName: varchar("shippingName", { length: 255 }).notNull(),
  shippingAddress1: varchar("shippingAddress1", { length: 255 }).notNull(),
  shippingAddress2: varchar("shippingAddress2", { length: 255 }),
  shippingCity: varchar("shippingCity", { length: 128 }).notNull(),
  shippingState: varchar("shippingState", { length: 64 }).notNull(),
  shippingZip: varchar("shippingZip", { length: 16 }).notNull(),
  shippingCountry: varchar("shippingCountry", { length: 64 }).default("USA").notNull(),
  trackingNumber: varchar("trackingNumber", { length: 128 }),
  trackingCarrier: varchar("trackingCarrier", { length: 64 }),
  shippingService: varchar("shippingService", { length: 128 }), // e.g., "UPS Ground", "USPS Priority Mail"
  shippingServiceType: varchar("shippingServiceType", { length: 32 }), // "ups" or "usps"
  signatureRequired: boolean("signatureRequired").default(true).notNull(), // All orders require signature
  insuranceAmount: decimal("insuranceAmount", { precision: 10, scale: 2 }), // Declared value for insurance
  insurancePurchased: boolean("insurancePurchased").default(false).notNull(), // Did customer purchase insurance?
  insuranceCost: decimal("insuranceCost", { precision: 10, scale: 2 }), // Cost of insurance if purchased
  deliveryGuaranteed: boolean("deliveryGuaranteed").default(false).notNull(), // Is this a guaranteed service?
  estimatedDeliveryDays: int("estimatedDeliveryDays"), // Estimated transit time in days
  taxId: varchar("taxId", { length: 64 }), // International customer tax ID for customs
  squarePaymentId: varchar("squarePaymentId", { length: 128 }),
  paymentStatus: varchar("paymentStatus", { length: 64 }),
  squareRefundId: varchar("squareRefundId", { length: 128 }),
  refundAmount: decimal("refundAmount", { precision: 10, scale: 2 }),
  refundedAt: timestamp("refundedAt"),
  cancellationReason: text("cancellationReason"),
  notes: text("notes"),
  // UTM Tracking fields for analytics
  utmSource: varchar("utmSource", { length: 128 }), // e.g., "facebook", "google", "tiktok", "instagram"
  utmMedium: varchar("utmMedium", { length: 128 }), // e.g., "organic", "paid", "social", "email"
  utmCampaign: varchar("utmCampaign", { length: 128 }), // e.g., "spring_sale", "sr5000_launch"
  utmTerm: varchar("utmTerm", { length: 128 }), // Optional: for paid search keywords
  utmContent: varchar("utmContent", { length: 128 }), // Optional: for A/B testing
  referrer: varchar("referrer", { length: 512 }), // Automatic referrer capture (e.g., "facebook.com")
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  shippedAt: timestamp("shippedAt"),
  deliveredAt: timestamp("deliveredAt"),
  deliveryDate: timestamp("deliveryDate"), // Actual delivery date from carrier
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

/**
 * Order items table - individual products in each order
 */
export const orderItems = mysqlTable("orderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 255 }).notNull(),
  productPrice: decimal("productPrice", { precision: 10, scale: 2 }).notNull(),
  quantity: int("quantity").notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  cancelled: boolean("cancelled").default(false).notNull(),
  cancelledAt: timestamp("cancelledAt"),
  cancellationReason: text("cancellationReason"),
  refundAmount: decimal("refundAmount", { precision: 10, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

/**
 * Sale prices table - for scheduled sales and promotions
 */
export const salePrices = mysqlTable("salePrices", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  salePrice: decimal("salePrice", { precision: 10, scale: 2 }), // Fixed price (optional if using percentage)
  discountPercent: decimal("discountPercent", { precision: 5, scale: 2 }), // Percentage off (optional if using fixed price)
  startDate: timestamp("startDate").notNull(),
  endDate: timestamp("endDate").notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SalePrice = typeof salePrices.$inferSelect;
export type InsertSalePrice = typeof salePrices.$inferInsert;

/**
 * Hidden keywords table - for SEO optimization
 */
export const hiddenKeywords = mysqlTable("hiddenKeywords", {
  id: int("id").autoincrement().primaryKey(),
  page: varchar("page", { length: 64 }).notNull(), // homepage, products, category, etc.
  keywords: text("keywords").notNull(), // Comma-separated keywords
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type HiddenKeyword = typeof hiddenKeywords.$inferSelect;
export type InsertHiddenKeyword = typeof hiddenKeywords.$inferInsert;

/**
 * Product reviews table - customer reviews and ratings
 */
export const reviews = mysqlTable("reviews", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  customerId: int("customerId"), // Optional link to customer
  userId: int("userId"), // Optional link to user account
  rating: int("rating").notNull(), // 1-5 stars
  title: varchar("title", { length: 255 }).notNull(),
  comment: text("comment").notNull(),
  reviewerName: varchar("reviewerName", { length: 255 }).notNull(),
  reviewerEmail: varchar("reviewerEmail", { length: 320 }),
  verifiedPurchase: boolean("verifiedPurchase").default(false).notNull(),
  approved: boolean("approved").default(false).notNull(), // For moderation
  helpful: int("helpful").default(0).notNull(), // Helpful votes count
  notHelpful: int("notHelpful").default(0).notNull(), // Not helpful votes count
  isMostHelpful: boolean("isMostHelpful").default(false).notNull(), // Badge for most helpful review
  displayOrder: int("displayOrder").default(0).notNull(), // Manual priority/ordering (higher = shown first)
  adminResponse: text("adminResponse"), // Public admin response to review
  adminResponseAt: timestamp("adminResponseAt"), // When admin responded
  adminResponderId: int("adminResponderId"), // Which admin user responded
  media: text("media"), // JSON array of uploaded image/video URLs
  displayLocations: text("displayLocations"), // JSON array: ["home", product IDs like "SR5000", "DL431R"] - where to show this review
  videoCaption: text("videoCaption"), // Optional text caption for video reviews
  // YouTube metadata fields
  captionCertification: boolean("captionCertification"), // Has content never aired on TV?
  audienceSetting: mysqlEnum("audienceSetting", ["made_for_kids", "not_made_for_kids"]),
  ageRestriction: mysqlEnum("ageRestriction", ["none", "age_18_plus"]).default("none"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Review = typeof reviews.$inferSelect;
export type InsertReview = typeof reviews.$inferInsert;

/**
 * Abandoned carts table - track carts that users didn't complete
 */
export const abandonedCarts = mysqlTable("abandoned_carts", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: varchar("sessionId", { length: 255 }).notNull(), // Browser session ID
  email: varchar("email", { length: 320 }), // Captured if user enters email
  customerName: varchar("customerName", { length: 255 }), // Captured if user enters name
  cartItems: text("cartItems").notNull(), // JSON array of cart items
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  abandonedAt: timestamp("abandonedAt").defaultNow().notNull(),
  firstEmailSentAt: timestamp("firstEmailSentAt"), // 1 hour auto-email
  secondEmailSentAt: timestamp("secondEmailSentAt"), // 1 day manual email
  thirdEmailSentAt: timestamp("thirdEmailSentAt"), // 1 week manual email
  recovered: boolean("recovered").default(false).notNull(), // True if cart was completed
  recoveredAt: timestamp("recoveredAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AbandonedCart = typeof abandonedCarts.$inferSelect;
export type InsertAbandonedCart = typeof abandonedCarts.$inferInsert;

/**
 * Promo codes table - discount codes for checkout
 */
export const promoCodes = mysqlTable("promo_codes", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 50 }).notNull().unique(), // Promo code (e.g., "SAVE20")
  description: varchar("description", { length: 255 }), // Admin description
  discountType: varchar("discountType", { length: 20 }).notNull(), // "percentage" or "fixed"
  discountValue: decimal("discountValue", { precision: 10, scale: 2 }).notNull(), // 20 for 20% or $20 off
  minOrderAmount: decimal("minOrderAmount", { precision: 10, scale: 2 }), // Minimum order to apply
  maxDiscount: decimal("maxDiscount", { precision: 10, scale: 2 }), // Maximum discount amount (for percentage)
  usageLimit: int("usageLimit"), // Total number of times code can be used (null = unlimited)
  usageCount: int("usageCount").default(0).notNull(), // How many times it's been used
  active: boolean("active").default(true).notNull(), // Whether code is currently active
  validFrom: timestamp("validFrom").defaultNow().notNull(),
  validUntil: timestamp("validUntil"), // Expiration date (null = no expiration)
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PromoCode = typeof promoCodes.$inferSelect;
export type InsertPromoCode = typeof promoCodes.$inferInsert;

/**
 * Product bundles table - Frequently Bought Together (2 products: main + 1 complementary)
 */
export const productBundles = mysqlTable("product_bundles", {
  id: int("id").autoincrement().primaryKey(),
  mainProductId: int("mainProductId").notNull(), // The main product being viewed
  bundleProductId: int("bundleProductId").notNull(), // The complementary product to suggest
  discountPercent: int("discountPercent").default(0).notNull(), // Discount percentage (0-100)
  displayOrder: int("displayOrder").default(1).notNull(), // Order to display if multiple bundles
  active: boolean("active").default(true).notNull(), // Whether this bundle is currently shown
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProductBundle = typeof productBundles.$inferSelect;
export type InsertProductBundle = typeof productBundles.$inferInsert;

/**
 * Product views table - Track product page views for "Customers Also Viewed"
 */
export const productViews = mysqlTable("product_views", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // The product being viewed
  sessionId: varchar("sessionId", { length: 64 }), // Anonymous session tracking
  userId: int("userId"), // Optional: logged-in user
  viewedAt: timestamp("viewedAt").defaultNow().notNull(),
});

export type ProductView = typeof productViews.$inferSelect;
export type InsertProductView = typeof productViews.$inferInsert;

/**
 * Product registrations table - Customer warranty registrations
 */
export const productRegistrations = mysqlTable("product_registrations", {
  id: int("id").autoincrement().primaryKey(),
  customerId: int("customerId").notNull(), // References customers.id
  modelNumber: varchar("modelNumber", { length: 128 }).notNull(),
  serialNumber: varchar("serialNumber", { length: 128 }),
  purchaseDate: date("purchaseDate").notNull(),
  purchaseLocation: varchar("purchaseLocation", { length: 255 }).notNull(),
  orderNumber: varchar("orderNumber", { length: 128 }).notNull(), // Customer's order/invoice number
  primaryUse: varchar("primaryUse", { length: 64 }).notNull(), // Law Enforcement, Sports, etc.
  additionalNotes: text("additionalNotes"),
  proofOfPurchaseUrl: varchar("proofOfPurchaseUrl", { length: 512 }), // S3 URL
  proofOfPurchaseKey: varchar("proofOfPurchaseKey", { length: 512 }), // S3 key
  status: mysqlEnum("status", ["incomplete", "complete"]).default("incomplete").notNull(),
  registrationNumber: varchar("registrationNumber", { length: 32 }).notNull().unique(), // e.g., "REG-2024-00001"
  reminderSent1Hour: boolean("reminderSent1Hour").default(false).notNull(),
  reminderSent1Day: boolean("reminderSent1Day").default(false).notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProductRegistration = typeof productRegistrations.$inferSelect;
export type InsertProductRegistration = typeof productRegistrations.$inferInsert;

/**
 * Documents table - Instruction manuals and application notes
 */
export const documents = mysqlTable("documents", {
  id: int("id").primaryKey().autoincrement(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  type: mysqlEnum("type", ["manual", "application_note"]).notNull(),
  productModel: varchar("productModel", { length: 128 }), // e.g., "SR4000", null for general docs
  category: varchar("category", { length: 64 }), // e.g., "Technical", "Setup", "Troubleshooting"
  fileUrl: varchar("fileUrl", { length: 512 }).notNull(), // S3 URL
  fileKey: varchar("fileKey", { length: 512 }).notNull(), // S3 key
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileSize: int("fileSize"), // bytes
  mimeType: varchar("mimeType", { length: 128 }),
  displayOrder: int("displayOrder").default(0).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

/**
 * SEO Sections table - H2 content sections for products and pages
 */
export const seoSections = mysqlTable("seo_sections", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId"), // References products.id, null for static pages
  pageSlug: varchar("pageSlug", { length: 128 }), // e.g., "home", "about", null for products
  sectionOrder: int("sectionOrder").notNull().default(0),
  heading: varchar("heading", { length: 255 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SeoSection = typeof seoSections.$inferSelect;
export type InsertSeoSection = typeof seoSections.$inferInsert;

/**
 * Sport SEO Sections table - H2 content sections for sport/application pages
 */
export const sportSeoSections = mysqlTable("sport_seo_sections", {
  id: int("id").autoincrement().primaryKey(),
  sportDescriptionId: int("sportDescriptionId").notNull(), // References sport_descriptions.id
  sectionOrder: int("sectionOrder").notNull().default(0),
  heading: varchar("heading", { length: 255 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SportSeoSection = typeof sportSeoSections.$inferSelect;
export type InsertSportSeoSection = typeof sportSeoSections.$inferInsert;

/**
 * Product Media table - Images and videos with SEO metadata
 */
export const productMedia = mysqlTable("product_media", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // References products.id
  mediaType: mysqlEnum("mediaType", ["image", "video"]).notNull(),
  mediaUrl: varchar("mediaUrl", { length: 512 }).notNull(), // S3 URL or YouTube/Vimeo URL
  mediaKey: varchar("mediaKey", { length: 512 }), // S3 key (null for external videos)
  thumbnailUrl: varchar("thumbnailUrl", { length: 512 }), // For videos
  mediaOrder: int("mediaOrder").notNull().default(0),
  altText: varchar("altText", { length: 255 }),
  title: varchar("title", { length: 255 }),
  caption: text("caption"),
  videoTitle: varchar("videoTitle", { length: 255 }), // For videos
  videoDescription: text("videoDescription"), // For videos
  videoTranscript: text("videoTranscript"), // For videos (SEO)
  keywords: text("keywords"), // JSON array
  isPrimary: boolean("isPrimary").default(false).notNull(), // Primary product image
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProductMedia = typeof productMedia.$inferSelect;
export type InsertProductMedia = typeof productMedia.$inferInsert;

/**
 * Static Pages SEO table - SEO metadata for static pages
 */
export const staticPagesSeo = mysqlTable("static_pages_seo", {
  id: int("id").autoincrement().primaryKey(),
  pageSlug: varchar("pageSlug", { length: 128 }).notNull().unique(), // e.g., "home", "about", "products", "contact", "documentation"
  pageName: varchar("pageName", { length: 255 }).notNull(),
  seoH1: varchar("seoH1", { length: 255 }),
  seoMetaTitle: varchar("seoMetaTitle", { length: 255 }),
  seoMetaDescription: text("seoMetaDescription"),
  seoPrimaryKeyword: varchar("seoPrimaryKeyword", { length: 128 }),
  seoSecondaryKeywords: text("seoSecondaryKeywords"), // JSON array
  seoLongTailKeywords: text("seoLongTailKeywords"), // JSON array
  seoHiddenKeywords: text("seoHiddenKeywords"), // JSON array
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StaticPageSeo = typeof staticPagesSeo.$inferSelect;
export type InsertStaticPageSeo = typeof staticPagesSeo.$inferInsert;

/**
 * Video Analytics table - Aggregate video view counts per product
 */
export const videoAnalytics = mysqlTable("video_analytics", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // References products.id
  videoUrl: varchar("videoUrl", { length: 512 }).notNull(),
  videoIndex: int("videoIndex").notNull(), // Position in the video array
  viewCount: int("viewCount").notNull().default(0),
  lastViewedAt: timestamp("lastViewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type VideoAnalytics = typeof videoAnalytics.$inferSelect;
export type InsertVideoAnalytics = typeof videoAnalytics.$inferInsert;

/**
 * Video Views table - Individual video view events for trend analysis
 */
export const videoViews = mysqlTable("video_views", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // References products.id
  videoUrl: varchar("videoUrl", { length: 512 }).notNull(),
  viewedAt: timestamp("viewedAt").defaultNow().notNull(),
  sessionId: varchar("sessionId", { length: 64 }), // Anonymous session tracking
  userId: int("userId"), // Optional: logged-in user
  userAgent: text("userAgent"),
  ipAddress: varchar("ipAddress", { length: 45 }), // IPv4 or IPv6
});

export type VideoView = typeof videoViews.$inferSelect;
export type InsertVideoView = typeof videoViews.$inferInsert;

/**
 * Media Library table - Centralized storage for all uploaded images
 */
export const mediaLibrary = mysqlTable("media_library", {
  id: int("id").autoincrement().primaryKey(),
  url: varchar("url", { length: 512 }).notNull(),
  filename: varchar("filename", { length: 255 }).notNull(),
  contentType: varchar("contentType", { length: 100 }).notNull(),
  size: int("size").notNull(),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
  uploadedBy: int("uploadedBy"),
});

export type MediaLibraryItem = typeof mediaLibrary.$inferSelect;
export type InsertMediaLibraryItem = typeof mediaLibrary.$inferInsert;

/**
 * Application Notes - Content marketing pages showing radar use cases
 */
export const applicationNotes = mysqlTable("application_notes", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  excerpt: text("excerpt"), // Short description for listing page
  content: text("content").notNull(), // Full article content (supports markdown/HTML)
  featuredImage: varchar("featuredImage", { length: 512 }), // S3 URL - Card thumbnail image
  heroImage: varchar("heroImage", { length: 512 }), // S3 URL - Large panoramic hero image for detail page
  status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
  displayOrder: int("displayOrder").default(0).notNull(), // Lower numbers appear first
  
  // SEO fields
  metaTitle: varchar("metaTitle", { length: 255 }),
  metaDescription: text("metaDescription"),
  metaKeywords: text("metaKeywords"), // Comma-separated keywords
  
  // Timestamps
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: int("createdBy"), // Admin user ID
});

export type ApplicationNote = typeof applicationNotes.$inferSelect;
export type InsertApplicationNote = typeof applicationNotes.$inferInsert;

/**
 * Junction table linking application notes to recommended products
 */
export const applicationNoteProducts = mysqlTable("application_note_products", {
  id: int("id").autoincrement().primaryKey(),
  applicationNoteId: int("applicationNoteId").notNull(),
  productId: int("productId").notNull(),
  displayOrder: int("displayOrder").default(0).notNull(), // Order to display products
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ApplicationNoteProduct = typeof applicationNoteProducts.$inferSelect;
export type InsertApplicationNoteProduct = typeof applicationNoteProducts.$inferInsert;

/**
 * Application Note Sections - Multiple content sections per application
 * Each section has: scenario image, text blurb, and recommended products
 */
export const applicationNoteSections = mysqlTable("application_note_sections", {
  id: int("id").autoincrement().primaryKey(),
  applicationNoteId: int("applicationNoteId").notNull(),
  title: varchar("title", { length: 255 }), // Optional section title
  content: text("content").notNull(), // Text blurb for this section
  image: varchar("image", { length: 512 }), // Scenario image URL (S3)
  displayOrder: int("displayOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ApplicationNoteSection = typeof applicationNoteSections.$inferSelect;
export type InsertApplicationNoteSection = typeof applicationNoteSections.$inferInsert;

/**
 * Junction table linking application note sections to recommended products
 */
export const applicationNoteSectionProducts = mysqlTable("application_note_section_products", {
  id: int("id").autoincrement().primaryKey(),
  sectionId: int("sectionId").notNull(),
  productId: int("productId").notNull(),
  displayOrder: int("displayOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ApplicationNoteSectionProduct = typeof applicationNoteSectionProducts.$inferSelect;
export type InsertApplicationNoteSectionProduct = typeof applicationNoteSectionProducts.$inferInsert;

/**
 * Database Backups - Track automated backups
 */
export const backups = mysqlTable("backups", {
  id: int("id").autoincrement().primaryKey(),
  filename: varchar("filename", { length: 255 }).notNull(),
  filepath: varchar("filepath", { length: 512 }).notNull(), // Path on HostGator FTP
  filesize: int("filesize").notNull(), // Size in bytes
  status: mysqlEnum("status", ["pending", "uploading", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type Backup = typeof backups.$inferSelect;
export type InsertBackup = typeof backups.$inferInsert;

/**
 * Admin Activity Logs - Track all administrative actions
 */
export const adminActivityLogs = mysqlTable("admin_activity_logs", {
  id: int("id").autoincrement().primaryKey(),
  adminId: int("adminId").notNull(), // ID of admin who performed action
  adminName: varchar("adminName", { length: 255 }), // Name of admin at time of action
  adminEmail: varchar("adminEmail", { length: 320 }), // Email of admin at time of action
  action: varchar("action", { length: 128 }).notNull(), // e.g., "user_promoted", "order_cancelled", "product_deleted"
  entityType: varchar("entityType", { length: 64 }), // e.g., "user", "order", "product", "customer"
  entityId: int("entityId"), // ID of the affected entity
  entityName: varchar("entityName", { length: 255 }), // Name/identifier of affected entity
  details: text("details"), // JSON object with additional details about the change
  ipAddress: varchar("ipAddress", { length: 45 }), // IPv4 or IPv6
  userAgent: text("userAgent"), // Browser/client information
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AdminActivityLog = typeof adminActivityLogs.$inferSelect;
export type InsertAdminActivityLog = typeof adminActivityLogs.$inferInsert;

/**
 * Customer Addresses - Billing and shipping addresses
 */
export const addresses = mysqlTable("addresses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(), // Link to users table
  type: mysqlEnum("type", ["billing", "shipping", "both"]).notNull(),
  isDefaultBilling: boolean("isDefaultBilling").default(false).notNull(),
  isDefaultShipping: boolean("isDefaultShipping").default(false).notNull(),
  label: varchar("label", { length: 64 }), // e.g., "Home", "Office", "Warehouse"
  firstName: varchar("firstName", { length: 128 }).notNull(),
  lastName: varchar("lastName", { length: 128 }).notNull(),
  company: varchar("company", { length: 255 }),
  addressLine1: varchar("addressLine1", { length: 255 }).notNull(),
  addressLine2: varchar("addressLine2", { length: 255 }),
  city: varchar("city", { length: 128 }).notNull(),
  state: varchar("state", { length: 64 }).notNull(),
  zipCode: varchar("zipCode", { length: 20 }).notNull(),
  country: varchar("country", { length: 2 }).default("US").notNull(), // ISO 2-letter country code
  phone: varchar("phone", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Address = typeof addresses.$inferSelect;
export type InsertAddress = typeof addresses.$inferInsert;

/**
 * Page Views - Track all page views for analytics
 */
export const pageViews = mysqlTable("page_views", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: varchar("sessionId", { length: 64 }).notNull(), // Unique session identifier
  userId: int("userId"), // Optional: logged-in user
  path: varchar("path", { length: 512 }).notNull(), // Page URL path
  referrer: varchar("referrer", { length: 512 }), // Where they came from
  userAgent: text("userAgent"),
  ipAddress: varchar("ipAddress", { length: 45 }), // IPv4 or IPv6
  country: varchar("country", { length: 2 }), // ISO 2-letter country code
  city: varchar("city", { length: 128 }),
  device: varchar("device", { length: 32 }), // mobile, tablet, desktop
  browser: varchar("browser", { length: 64 }),
  os: varchar("os", { length: 64 }),
  viewedAt: timestamp("viewedAt").defaultNow().notNull(),
});

export type PageView = typeof pageViews.$inferSelect;
export type InsertPageView = typeof pageViews.$inferInsert;

/**
 * User Sessions - Track user sessions for analytics
 */
export const userSessions = mysqlTable("user_sessions", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: varchar("sessionId", { length: 64 }).notNull().unique(),
  userId: int("userId"), // Optional: logged-in user
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  lastActivityAt: timestamp("lastActivityAt").defaultNow().notNull(),
  endedAt: timestamp("endedAt"),
  entryPage: varchar("entryPage", { length: 512 }), // First page visited
  exitPage: varchar("exitPage", { length: 512 }), // Last page visited
  pageCount: int("pageCount").default(1).notNull(), // Number of pages viewed
  duration: int("duration"), // Session duration in seconds
  converted: boolean("converted").default(false).notNull(), // Did they make a purchase?
  orderId: int("orderId"), // Link to order if converted
  referrer: varchar("referrer", { length: 512 }), // Where they came from
  utmSource: varchar("utmSource", { length: 128 }),
  utmMedium: varchar("utmMedium", { length: 128 }),
  utmCampaign: varchar("utmCampaign", { length: 128 }),
  userAgent: text("userAgent"),
  ipAddress: varchar("ipAddress", { length: 45 }),
  country: varchar("country", { length: 2 }),
  city: varchar("city", { length: 128 }),
  device: varchar("device", { length: 32 }),
  browser: varchar("browser", { length: 64 }),
  os: varchar("os", { length: 64 }),
});

export type UserSession = typeof userSessions.$inferSelect;
export type InsertUserSession = typeof userSessions.$inferInsert;

/**
 * Registrable Products - Products available for registration (includes non-website products)
 * Separate from e-commerce products table to allow registration of products sold through other channels
 */
export const registrableProducts = mysqlTable("registrable_products", {
  id: int("id").autoincrement().primaryKey(),
  modelNumber: varchar("modelNumber", { length: 128 }).notNull(), // e.g., "SR4000", "DL631R"
  category: varchar("category", { length: 64 }).notNull(), // radar-guns, displays, software, accessories
  warrantyYears: int("warrantyYears").default(1).notNull(), // Default 1 year
  warrantyMonths: int("warrantyMonths").default(0).notNull(), // Additional months (0-12)
  active: boolean("active").default(true).notNull(), // Can be deactivated without deletion
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RegistrableProduct = typeof registrableProducts.$inferSelect;
export type InsertRegistrableProduct = typeof registrableProducts.$inferInsert;

/**
 * Site Settings - Global configuration settings for the website
 */
export const siteSettings = mysqlTable("site_settings", {
  id: int("id").autoincrement().primaryKey(),
  settingKey: varchar("settingKey", { length: 128 }).notNull().unique(), // e.g., "video_upload_limit_mb"
  settingValue: text("settingValue").notNull(), // Stored as string, parse as needed
  description: text("description"), // Human-readable description of the setting
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SiteSetting = typeof siteSettings.$inferSelect;
export type InsertSiteSetting = typeof siteSettings.$inferInsert;

/**
 * Video Metadata - Track uploaded video file sizes and metadata
 */
export const videoMetadata = mysqlTable("video_metadata", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // Link to products table
  videoUrl: text("videoUrl").notNull(), // Full video URL (YouTube, Vimeo, or direct upload)
  videoType: mysqlEnum("videoType", ["youtube", "vimeo", "direct"]).notNull(), // Type of video
  fileSizeMb: decimal("fileSizeMb", { precision: 10, scale: 2 }), // File size in MB (null for YouTube/Vimeo)
  fileName: varchar("fileName", { length: 255 }), // Original filename (for direct uploads)
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
  uploadedBy: int("uploadedBy"), // User ID who uploaded (optional)
});

export type VideoMetadata = typeof videoMetadata.$inferSelect;
export type InsertVideoMetadata = typeof videoMetadata.$inferInsert;

/**
 * Package Bundles - Complete product packages with custom names and pricing
 * Different from productBundles (Frequently Bought Together) - these are standalone products
 */
export const packageBundles = mysqlTable("package_bundles", {
  id: int("id").autoincrement().primaryKey(),
  bundleId: varchar("bundleId", { length: 64 }).notNull().unique(), // e.g., "complete-coaching-kit"
  name: varchar("name", { length: 255 }).notNull(), // e.g., "Complete Coaching Kit"
  description: text("description").notNull(), // Marketing description
  shortDescription: text("shortDescription"), // Brief summary for cards
  images: text("images"), // JSON array of image URLs
  category: varchar("category", { length: 64 }).notNull(), // radar-guns, displays, complete-kits
  featured: boolean("featured").default(false).notNull(),
  active: boolean("active").default(true).notNull(),
  
  // Pricing options
  pricingType: mysqlEnum("pricingType", ["fixed", "percentage"]).default("fixed").notNull(),
  bundlePrice: decimal("bundlePrice", { precision: 10, scale: 2 }), // Fixed bundle price (if pricingType = "fixed")
  discountPercent: int("discountPercent"), // Discount percentage (if pricingType = "percentage")
  
  // Display order and metadata
  displayOrder: int("displayOrder").default(1).notNull(),
  seoTitle: varchar("seoTitle", { length: 255 }),
  seoDescription: text("seoDescription"),
  seoKeywords: text("seoKeywords"),
  
  // Application linking - JSON array of application note IDs
  applicationIds: text("applicationIds"), // JSON array of applicationNote IDs where this bundle should be recommended
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PackageBundle = typeof packageBundles.$inferSelect;
export type InsertPackageBundle = typeof packageBundles.$inferInsert;

/**
 * Package Bundle Items - Products included in each package bundle
 */
export const packageBundleItems = mysqlTable("package_bundle_items", {
  id: int("id").autoincrement().primaryKey(),
  bundleId: int("bundleId").notNull(), // Link to packageBundles.id
  productId: int("productId").notNull(), // Link to products.id
  quantity: int("quantity").default(1).notNull(), // How many of this product in the bundle
  displayOrder: int("displayOrder").default(1).notNull(), // Order to display in bundle
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PackageBundleItem = typeof packageBundleItems.$inferSelect;
export type InsertPackageBundleItem = typeof packageBundleItems.$inferInsert;

/**
 * Sport Descriptions - Custom descriptions for sport/application pages
 */
export const sportDescriptions = mysqlTable("sport_descriptions", {
  id: int("id").autoincrement().primaryKey(),
  sportName: varchar("sportName", { length: 255 }).notNull().unique(), // e.g., "Baseball", "Law Enforcement Traffic Control"
  slug: varchar("slug", { length: 255 }).notNull().unique(), // URL-friendly slug for sport page
  description: text("description"), // Short blurb displayed on sport page
  
  // SEO fields
  seoH1: varchar("seoH1", { length: 255 }),
  seoMetaTitle: varchar("seoMetaTitle", { length: 255 }),
  seoMetaDescription: text("seoMetaDescription"),
  seoPrimaryKeyword: varchar("seoPrimaryKeyword", { length: 128 }),
  seoSecondaryKeywords: text("seoSecondaryKeywords"), // JSON array
  seoLongTailKeywords: text("seoLongTailKeywords"), // JSON array
  seoHiddenKeywords: text("seoHiddenKeywords"), // JSON array
  displayOrder: int("displayOrder").default(0).notNull(), // Lower numbers appear first
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SportDescription = typeof sportDescriptions.$inferSelect;
export type InsertSportDescription = typeof sportDescriptions.$inferInsert;

/**
 * Case Studies - Customer success stories and use cases
 */
export const caseStudies = mysqlTable("case_studies", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(), // URL-friendly slug
  summary: text("summary"), // Short summary for listing page
  content: text("content").notNull(), // Full case study content (markdown)
  featuredImage: varchar("featuredImage", { length: 512 }), // S3 URL
  customerName: varchar("customerName", { length: 255 }), // Optional customer/organization name
  industry: varchar("industry", { length: 128 }), // e.g., "Baseball", "Law Enforcement", "Racing"
  products: text("products"), // JSON array of product IDs used in this case study
  isPublished: boolean("isPublished").default(false).notNull(),
  publishedAt: timestamp("publishedAt"),
  
  // SEO fields
  metaTitle: varchar("metaTitle", { length: 255 }),
  metaDescription: text("metaDescription"),
  metaKeywords: text("metaKeywords"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: int("createdBy"), // Admin user ID
});

export type CaseStudy = typeof caseStudies.$inferSelect;
export type InsertCaseStudy = typeof caseStudies.$inferInsert;

/**
 * Rental Services - Equipment rental information and pricing
 */
export const rentalServices = mysqlTable("rental_services", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(), // Full description of rental service
  shortDescription: text("shortDescription"), // Brief summary
  products: text("products"), // JSON array of product IDs available for rent
  pricingInfo: text("pricingInfo"), // JSON object with pricing tiers (daily, weekly, monthly)
  terms: text("terms"), // Rental terms and conditions
  featuredImage: varchar("featuredImage", { length: 512 }), // S3 URL
  displayOrder: int("displayOrder").default(1).notNull(),
  isPublished: boolean("isPublished").default(false).notNull(),
  publishedAt: timestamp("publishedAt"),
  
  // SEO fields
  metaTitle: varchar("metaTitle", { length: 255 }),
  metaDescription: text("metaDescription"),
  metaKeywords: text("metaKeywords"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: int("createdBy"), // Admin user ID
});

export type RentalService = typeof rentalServices.$inferSelect;
export type InsertRentalService = typeof rentalServices.$inferInsert;

/**
 * Rental Requests - Customer inquiries for equipment rentals
 */
export const rentalRequests = mysqlTable("rental_requests", {
  id: int("id").autoincrement().primaryKey(),
  customerName: varchar("customerName", { length: 255 }).notNull(),
  customerEmail: varchar("customerEmail", { length: 320 }).notNull(),
  customerPhone: varchar("customerPhone", { length: 32 }),
  companyName: varchar("companyName", { length: 255 }),
  
  // Rental details
  productIds: text("productIds"), // JSON array of product IDs requested
  startDate: timestamp("startDate"),
  endDate: timestamp("endDate"),
  duration: varchar("duration", { length: 64 }), // e.g., "3 days", "2 weeks"
  message: text("message"), // Additional notes from customer
  
  // Delivery/pickup
  deliveryAddress: text("deliveryAddress"),
  deliveryCity: varchar("deliveryCity", { length: 128 }),
  deliveryState: varchar("deliveryState", { length: 64 }),
  deliveryZip: varchar("deliveryZip", { length: 20 }),
  deliveryCountry: varchar("deliveryCountry", { length: 2 }).default("US"),
  
  // Status tracking
  status: mysqlEnum("status", ["pending", "contacted", "quoted", "confirmed", "active", "completed", "cancelled"]).default("pending").notNull(),
  adminNotes: text("adminNotes"), // Internal notes
  quotedPrice: decimal("quotedPrice", { precision: 10, scale: 2 }), // Price quote provided
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  contactedAt: timestamp("contactedAt"), // When admin first contacted customer
  completedAt: timestamp("completedAt"), // When rental was completed
});

export type RentalRequest = typeof rentalRequests.$inferSelect;
export type InsertRentalRequest = typeof rentalRequests.$inferInsert;

/**
 * Blog Posts - News, updates, and educational content
 */
export const blogPosts = mysqlTable("blog_posts", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(), // URL-friendly slug
  excerpt: text("excerpt"), // Short excerpt for listing page
  content: text("content").notNull(), // Full blog post content (markdown)
  featuredImage: varchar("featuredImage", { length: 512 }), // S3 URL
  author: varchar("author", { length: 255 }), // Author name
  authorId: int("authorId"), // Link to admin user
  category: varchar("category", { length: 128 }), // e.g., "Product Updates", "Industry News", "Tips & Tricks"
  tags: text("tags"), // JSON array of tags
  isPublished: boolean("isPublished").default(false).notNull(),
  publishedAt: timestamp("publishedAt"),
  
  // SEO fields
  metaTitle: varchar("metaTitle", { length: 255 }),
  metaDescription: text("metaDescription"),
  metaKeywords: text("metaKeywords"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BlogPost = typeof blogPosts.$inferSelect;
export type InsertBlogPost = typeof blogPosts.$inferInsert;

/**
 * Social Media Links - Configurable social media links for footer
 */
export const socialMediaLinks = mysqlTable("social_media_links", {
  id: int("id").autoincrement().primaryKey(),
  platform: varchar("platform", { length: 64 }).notNull(), // e.g., "Facebook", "Twitter", "LinkedIn", "Instagram", "YouTube", "TikTok"
  url: varchar("url", { length: 512 }).notNull(), // Full URL to social media profile
  icon: varchar("icon", { length: 64 }).notNull(), // Icon identifier (e.g., "facebook", "twitter", "linkedin")
  displayOrder: int("displayOrder").default(1).notNull(), // Order to display in footer
  isActive: boolean("isActive").default(true).notNull(), // Show/hide without deleting
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SocialMediaLink = typeof socialMediaLinks.$inferSelect;
export type InsertSocialMediaLink = typeof socialMediaLinks.$inferInsert;

/**
 * Rental Orders - Track equipment rental transactions
 */
export const rentalOrders = mysqlTable("rental_orders", {
  id: int("id").autoincrement().primaryKey(),
  orderNumber: varchar("orderNumber", { length: 64 }).notNull().unique(), // e.g., "RENT-2024-00001"
  
  // Customer information
  customerId: int("customerId"), // Link to customers table if registered
  customerName: varchar("customerName", { length: 255 }).notNull(),
  customerEmail: varchar("customerEmail", { length: 320 }).notNull(),
  customerPhone: varchar("customerPhone", { length: 32 }),
  companyName: varchar("companyName", { length: 255 }),
  
  // Rental details
  rentalServiceId: int("rentalServiceId"), // Link to rental_services table
  productIds: text("productIds").notNull(), // JSON array of product IDs being rented
  rentalPeriodDays: int("rentalPeriodDays").notNull(), // Number of days (QTY)
  dailyRate: decimal("dailyRate", { precision: 10, scale: 2 }).notNull(), // Daily rental rate
  deposit: decimal("deposit", { precision: 10, scale: 2 }).default("0.00").notNull(), // Security deposit
  
  // Dates
  startDate: timestamp("startDate").notNull(), // When rental begins
  endDate: timestamp("endDate").notNull(), // Expected return date
  actualReturnDate: timestamp("actualReturnDate"), // Actual return date (null if not returned)
  
  // Pricing breakdown
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(), // dailyRate * rentalPeriodDays
  outboundShipping: decimal("outboundShipping", { precision: 10, scale: 2 }).notNull(), // Shipping to customer
  returnShipping: decimal("returnShipping", { precision: 10, scale: 2 }).notNull(), // Return shipping cost
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0.00").notNull(),
  totalAmount: decimal("totalAmount", { precision: 10, scale: 2 }).notNull(), // subtotal + shipping + tax + deposit
  
  // Shipping addresses (structured fields for easier querying)
  shippingAddress1: varchar("shippingAddress1", { length: 255 }),
  shippingAddress2: varchar("shippingAddress2", { length: 255 }),
  shippingCity: varchar("shippingCity", { length: 128 }),
  shippingState: varchar("shippingState", { length: 64 }),
  shippingZip: varchar("shippingZip", { length: 20 }),
  shippingCountry: varchar("shippingCountry", { length: 64 }).default("USA"),
  // Legacy JSON fields (for backward compatibility)
  shippingAddress: text("shippingAddress"), // JSON object with address details
  billingAddress: text("billingAddress"), // JSON object, can be same as shipping
  
  // Selected shipping option (customer selection at checkout)
  selectedShippingCarrier: varchar("selectedShippingCarrier", { length: 64 }),
  selectedShippingService: varchar("selectedShippingService", { length: 128 }),
  shippingGuaranteed: boolean("shippingGuaranteed").default(false),
  
  // Shipping tracking
  outboundTrackingNumber: varchar("outboundTrackingNumber", { length: 128 }),
  outboundCarrier: varchar("outboundCarrier", { length: 64 }),
  outboundLabelUrl: varchar("outboundLabelUrl", { length: 512 }), // S3 URL to shipping label PDF
  returnTrackingNumber: varchar("returnTrackingNumber", { length: 128 }),
  returnCarrier: varchar("returnCarrier", { length: 64 }),
  returnLabelUrl: varchar("returnLabelUrl", { length: 512 }), // S3 URL to prepaid return label PDF
  
  // Status tracking
  status: mysqlEnum("status", [
    "pending", // Order placed, awaiting processing
    "confirmed", // Order confirmed, preparing shipment
    "shipped", // Equipment shipped to customer
    "active", // Customer has equipment, rental period active
    "overdue", // Past expected return date
    "returned", // Equipment returned by customer
    "completed", // Rental completed, deposit refunded
    "cancelled" // Rental cancelled
  ]).default("pending").notNull(),
  
  // Payment information
  paymentStatus: mysqlEnum("paymentStatus", ["pending", "paid", "refunded", "partial_refund"]).default("pending").notNull(),
  paymentMethod: varchar("paymentMethod", { length: 64 }),
  paymentIntentId: varchar("paymentIntentId", { length: 255 }), // Stripe payment intent ID
  depositRefunded: boolean("depositRefunded").default(false).notNull(),
  depositRefundedAt: timestamp("depositRefundedAt"),
  
  // Notes and special instructions
  customerNotes: text("customerNotes"), // Customer's notes/special requests
  adminNotes: text("adminNotes"), // Internal admin notes
  
  // Stripe payment method for recurring charges
  stripeCustomerId: varchar("stripeCustomerId", { length: 255 }),
  stripePaymentMethodId: varchar("stripePaymentMethodId", { length: 255 }),
  cardLast4: varchar("cardLast4", { length: 4 }),
  cardBrand: varchar("cardBrand", { length: 32 }),
  cardFunding: varchar("cardFunding", { length: 32 }), // credit, debit, prepaid - prepaid blocked
  
  // Rental type and pricing
  rentalType: mysqlEnum("rentalType", ["daily", "weekly"]).default("daily").notNull(),
  weeklyRate: decimal("weeklyRate", { precision: 10, scale: 2 }), // If weekly rental
  
  // Ship-by date tracking
  requestedDeliveryDate: timestamp("requestedDeliveryDate"), // When customer wants to receive it
  shipByDate: timestamp("shipByDate"), // Calculated: delivery date minus transit time
  estimatedTransitDays: int("estimatedTransitDays"), // UPS transit time estimate
  shipByNotificationSent2Days: boolean("shipByNotificationSent2Days").default(false).notNull(),
  shipByNotificationSent1Day: boolean("shipByNotificationSent1Day").default(false).notNull(),
  shipByNotificationSentSameDay: boolean("shipByNotificationSentSameDay").default(false).notNull(),
  
  // Damage review tracking
  damageReviewWindowDays: int("damageReviewWindowDays").default(5).notNull(), // Configurable per contract
  damageReviewDeadline: timestamp("damageReviewDeadline"), // Calculated when product is delivered
  damageReviewStatus: mysqlEnum("damageReviewStatus", ["pending", "approved", "damaged", "expired"]).default("pending"),
  damageReviewCompletedAt: timestamp("damageReviewCompletedAt"),
  damageReviewCompletedBy: int("damageReviewCompletedBy"), // FK to users (admin)
  
  // Overdue tracking
  totalOverdueDays: int("totalOverdueDays").default(0).notNull(),
  totalOverdueCharges: decimal("totalOverdueCharges", { precision: 10, scale: 2 }).default("0.00").notNull(),
  lastOverdueChargeDate: timestamp("lastOverdueChargeDate"),
  
  // Max threshold (2x MSRP + fees)
  maxChargeThreshold: decimal("maxChargeThreshold", { precision: 10, scale: 2 }), // Calculated at creation
  totalChargesAccrued: decimal("totalChargesAccrued", { precision: 10, scale: 2 }).default("0.00").notNull(),
  contractClosedDueToMaxThreshold: boolean("contractClosedDueToMaxThreshold").default(false).notNull(),
  
  // Buy outright option
  buyOutrightRequested: boolean("buyOutrightRequested").default(false).notNull(),
  buyOutrightRequestedAt: timestamp("buyOutrightRequestedAt"),
  buyOutrightAmount: decimal("buyOutrightAmount", { precision: 10, scale: 2 }),
  buyOutrightPaidAt: timestamp("buyOutrightPaidAt"),
  
  // Contract end tracking
  contractEndReason: varchar("contractEndReason", { length: 64 }), // returned_good, returned_damaged, buy_out, early_termination, max_threshold
  contractEndNotes: text("contractEndNotes"), // Additional notes about contract end
  contractEndedAt: timestamp("contractEndedAt"), // When contract was officially ended
  contractEndEmailSent: boolean("contractEndEmailSent").default(false).notNull(),
  depositRefundEmailSent: boolean("depositRefundEmailSent").default(false).notNull(),
  depositRefundAmount: decimal("depositRefundAmount", { precision: 10, scale: 2 }), // Actual refund amount
  depositChargedAmount: decimal("depositChargedAmount", { precision: 10, scale: 2 }), // Amount kept from deposit
  damageDescription: text("damageDescription"), // Description of damage if any
  damagePhotos: text("damagePhotos"), // JSON array of damage photo URLs
  
  // Product name for display
  productName: varchar("productName", { length: 255 }),
  
  // Deposit amount (separate from deposit field for clarity)
  depositAmount: decimal("depositAmount", { precision: 10, scale: 2 }),
  
  // Return delivery tracking
  returnDeliveredAt: timestamp("returnDeliveredAt"),
  
  // Electronic signature fields
  signatureType: mysqlEnum("signatureType", ["drawn", "typed"]), // How customer signed
  signatureData: text("signatureData"), // Base64 image for drawn, or typed name
  signatureIpAddress: varchar("signatureIpAddress", { length: 45 }), // IPv4 or IPv6
  signatureUserAgent: text("signatureUserAgent"), // Browser user agent for audit
  signedAt: timestamp("signedAt"), // When contract was signed
  termsAcceptedVersion: varchar("termsAcceptedVersion", { length: 32 }), // Version of terms accepted
  
  // Customer initials for key contract sections
  damageInspectionInitials: varchar("damageInspectionInitials", { length: 10 }), // Initials for 12-hour damage inspection section
  financialObligationsInitials: varchar("financialObligationsInitials", { length: 10 }), // Initials for financial obligations section
  
  // Equipment condition tracking - Outbound (admin records before shipping)
  outboundHasPreExistingDamage: boolean("outboundHasPreExistingDamage").default(false).notNull(),
  outboundConditionNotes: text("outboundConditionNotes"), // Description of any pre-existing damage
  outboundConditionPhotos: text("outboundConditionPhotos"), // JSON array of S3 URLs
  outboundConditionRecordedAt: timestamp("outboundConditionRecordedAt"),
  outboundConditionRecordedBy: int("outboundConditionRecordedBy"), // Admin user ID
  
  // Equipment condition tracking - Customer received
  customerReportedDamageOnReceipt: boolean("customerReportedDamageOnReceipt").default(false),
  customerReceivedConditionNotes: text("customerReceivedConditionNotes"), // Customer's description
  customerReceivedConditionPhotos: text("customerReceivedConditionPhotos"), // JSON array of S3 URLs
  customerConditionReportedAt: timestamp("customerConditionReportedAt"),
  // Auto-flag: if photos uploaded same day as delivery, mark as received with damage
  receivedWithDamageAutoFlagged: boolean("receivedWithDamageAutoFlagged").default(false),
  
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  shippedAt: timestamp("shippedAt"),
  deliveredAt: timestamp("deliveredAt"),
});

export type RentalOrder = typeof rentalOrders.$inferSelect;
export type InsertRentalOrder = typeof rentalOrders.$inferInsert;


/**
 * Rental Products - Product-specific rental pricing
 * Links to existing products table, stores only rental-specific data
 */
export const rentalProducts = mysqlTable("rental_products", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // FK to products table
  dailyRate: decimal("dailyRate", { precision: 10, scale: 2 }).notNull(),
  weeklyRate: decimal("weeklyRate", { precision: 10, scale: 2 }).notNull(),
  contractPrice: decimal("contractPrice", { precision: 10, scale: 2 }), // Long-term contract price
  buyPrice: decimal("buyPrice", { precision: 10, scale: 2 }), // Buy-out price for rental equipment
  purchasePrice: decimal("purchasePrice", { precision: 10, scale: 2 }).notNull(), // MSRP for max threshold calc
  minimumDeposit: decimal("minimumDeposit", { precision: 10, scale: 2 }).notNull(), // 25-50% of retail
  isActive: boolean("isActive").default(true).notNull(),
  showOnProductPage: boolean("showOnProductPage").default(false).notNull(), // Whether to show "Rent" option on product page
  availableStandalone: boolean("availableStandalone").default(true).notNull(), // Whether to show on public Rentals page (false for accessories only available via bundles)
  // Rental page customization fields
  pageTitle: varchar("pageTitle", { length: 255 }), // Custom page title (defaults to product name)
  pageSubtitle: varchar("pageSubtitle", { length: 255 }), // Subtitle like "Equipment Rental"
  customDescription: text("customDescription"), // Custom rental-specific description
  rentalFeatures: text("rentalFeatures"), // JSON array of rental-specific features/benefits
  rentalTerms: text("rentalTerms"), // Custom rental terms/conditions for this product
  rentalFaqs: text("rentalFaqs"), // JSON array of {question, answer} for this rental product
  heroImage: text("heroImage"), // Optional custom hero/banner image for rental page
  showSpecifications: boolean("showSpecifications").default(true).notNull(), // Whether to show product specs
  showQuoteForm: boolean("showQuoteForm").default(true).notNull(), // Whether to show quote request form
  customCta: varchar("customCta", { length: 128 }), // Custom CTA button text
  metaTitle: varchar("metaTitle", { length: 255 }), // SEO meta title
  metaDescription: text("metaDescription"), // SEO meta description
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RentalProduct = typeof rentalProducts.$inferSelect;
export type InsertRentalProduct = typeof rentalProducts.$inferInsert;

/**
 * Rental Email Log - Complete audit trail for chargeback protection
 */
export const rentalEmailLog = mysqlTable("rental_email_log", {
  id: int("id").autoincrement().primaryKey(),
  rentalOrderId: int("rentalOrderId").notNull(), // FK to rental_orders
  emailType: varchar("emailType", { length: 64 }).notNull(), // contract_terms, return_label, day_before_reminder, overdue_notice, pre_charge_warning, charge_confirmation, damage_report
  recipientEmail: varchar("recipientEmail", { length: 320 }).notNull(),
  ccEmail: varchar("ccEmail", { length: 320 }), // Admin CC
  subject: varchar("subject", { length: 500 }).notNull(),
  bodyHtml: text("bodyHtml").notNull(), // Full email content for audit
  bodyText: text("bodyText"), // Plain text version
  attachments: text("attachments"), // JSON array of attachment URLs
  sentAt: timestamp("sentAt").defaultNow().notNull(),
  deliveryStatus: varchar("deliveryStatus", { length: 32 }).default("sent"), // sent, delivered, bounced, failed
  messageId: varchar("messageId", { length: 255 }), // SMTP message ID for tracking
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RentalEmailLog = typeof rentalEmailLog.$inferSelect;
export type InsertRentalEmailLog = typeof rentalEmailLog.$inferInsert;

/**
 * Rental Charges - Track all charges made to customer cards
 */
export const rentalCharges = mysqlTable("rental_charges", {
  id: int("id").autoincrement().primaryKey(),
  rentalOrderId: int("rentalOrderId").notNull(), // FK to rental_orders
  chargeType: varchar("chargeType", { length: 64 }).notNull(), // initial_rental, deposit, overdue, damage, buy_outright
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  processingFee: decimal("processingFee", { precision: 10, scale: 2 }), // Actual Stripe fee
  stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 255 }),
  stripeChargeId: varchar("stripeChargeId", { length: 255 }),
  status: varchar("status", { length: 32 }).default("pending").notNull(), // pending, succeeded, failed, refunded
  failureReason: text("failureReason"),
  daysCharged: int("daysCharged"), // For overdue charges
  chargedAt: timestamp("chargedAt"),
  refundedAt: timestamp("refundedAt"),
  refundAmount: decimal("refundAmount", { precision: 10, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RentalCharge = typeof rentalCharges.$inferSelect;
export type InsertRentalCharge = typeof rentalCharges.$inferInsert;

/**
 * Rental Compliance Status - Track notification compliance per contract
 */
export const rentalComplianceStatus = mysqlTable("rental_compliance_status", {
  id: int("id").autoincrement().primaryKey(),
  rentalOrderId: int("rentalOrderId").notNull().unique(), // FK to rental_orders
  contractTermsSent: boolean("contractTermsSent").default(false).notNull(),
  contractTermsSentAt: timestamp("contractTermsSentAt"),
  returnLabelSent: boolean("returnLabelSent").default(false).notNull(),
  returnLabelSentAt: timestamp("returnLabelSentAt"),
  dayBeforeReminderSent: boolean("dayBeforeReminderSent").default(false).notNull(),
  dayBeforeReminderSentAt: timestamp("dayBeforeReminderSentAt"),
  overdueNoticeSent: boolean("overdueNoticeSent").default(false).notNull(),
  overdueNoticeSentAt: timestamp("overdueNoticeSentAt"),
  preChargeWarningSent: boolean("preChargeWarningSent").default(false).notNull(),
  preChargeWarningSentAt: timestamp("preChargeWarningSentAt"),
  canChargeAfter: timestamp("canChargeAfter"), // 3 days after pre-charge warning
  isCompliant: boolean("isCompliant").default(false).notNull(), // All required notifications sent
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RentalComplianceStatus = typeof rentalComplianceStatus.$inferSelect;
export type InsertRentalComplianceStatus = typeof rentalComplianceStatus.$inferInsert;

/**
 * Rental Return Labels - Store UPS prepaid return labels
 */
export const rentalReturnLabels = mysqlTable("rental_return_labels", {
  id: int("id").autoincrement().primaryKey(),
  rentalOrderId: int("rentalOrderId").notNull(), // FK to rental_orders
  trackingNumber: varchar("trackingNumber", { length: 128 }).notNull(),
  carrier: varchar("carrier", { length: 64 }).default("UPS").notNull(),
  labelUrl: varchar("labelUrl", { length: 512 }).notNull(), // S3 URL to PDF
  labelCost: decimal("labelCost", { precision: 10, scale: 2 }),
  isVoided: boolean("isVoided").default(false).notNull(),
  voidedAt: timestamp("voidedAt"),
  voidRefundAmount: decimal("voidRefundAmount", { precision: 10, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RentalReturnLabel = typeof rentalReturnLabels.$inferSelect;
export type InsertRentalReturnLabel = typeof rentalReturnLabels.$inferInsert;

/**
 * Rental Tracking Events - Log all tracking updates for audit
 */
export const rentalTrackingEvents = mysqlTable("rental_tracking_events", {
  id: int("id").autoincrement().primaryKey(),
  rentalOrderId: int("rentalOrderId").notNull(), // FK to rental_orders
  trackingNumber: varchar("trackingNumber", { length: 128 }).notNull(),
  trackingType: varchar("trackingType", { length: 32 }).notNull(), // outbound, return
  status: varchar("status", { length: 128 }).notNull(),
  statusDescription: text("statusDescription"),
  location: varchar("location", { length: 255 }),
  eventTimestamp: timestamp("eventTimestamp"),
  rawData: text("rawData"), // JSON from carrier API
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RentalTrackingEvent = typeof rentalTrackingEvents.$inferSelect;
export type InsertRentalTrackingEvent = typeof rentalTrackingEvents.$inferInsert;

/**
 * Rental Damage Reports - Document damage with photos
 */
export const rentalDamageReports = mysqlTable("rental_damage_reports", {
  id: int("id").autoincrement().primaryKey(),
  rentalOrderId: int("rentalOrderId").notNull(), // FK to rental_orders
  reportedBy: int("reportedBy").notNull(), // FK to users (admin)
  damageType: varchar("damageType", { length: 64 }).notNull(), // minor, moderate, severe, missing_parts
  description: text("description").notNull(),
  photos: text("photos"), // JSON array of S3 URLs
  depositChargeAmount: decimal("depositChargeAmount", { precision: 10, scale: 2 }), // How much of deposit to keep
  customerNotified: boolean("customerNotified").default(false).notNull(),
  customerNotifiedAt: timestamp("customerNotifiedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RentalDamageReport = typeof rentalDamageReports.$inferSelect;
export type InsertRentalDamageReport = typeof rentalDamageReports.$inferInsert;

/**
 * Rental Settings - Configurable system settings
 */
export const rentalSettings = mysqlTable("rental_settings", {
  id: int("id").autoincrement().primaryKey(),
  settingKey: varchar("settingKey", { length: 64 }).notNull().unique(),
  settingValue: varchar("settingValue", { length: 255 }).notNull(),
  description: text("description"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RentalSetting = typeof rentalSettings.$inferSelect;
export type InsertRentalSetting = typeof rentalSettings.$inferInsert;


/**
 * Rental Bundles - Link main rental products with accessories for "Frequently Rented Together"
 */
export const rentalBundles = mysqlTable("rental_bundles", {
  id: int("id").autoincrement().primaryKey(),
  mainProductId: int("mainProductId").notNull(), // FK to rental_products.id (main rental item like radar gun)
  accessoryProductId: int("accessoryProductId").notNull(), // FK to products.id (accessory like tripod)
  accessoryDailyRate: decimal("accessoryDailyRate", { precision: 10, scale: 2 }).notNull(), // Daily rental rate for accessory
  accessoryWeeklyRate: decimal("accessoryWeeklyRate", { precision: 10, scale: 2 }).notNull(), // Weekly rental rate for accessory
  displayOrder: int("displayOrder").default(0).notNull(), // Order in which accessories appear
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RentalBundle = typeof rentalBundles.$inferSelect;
export type InsertRentalBundle = typeof rentalBundles.$inferInsert;


/**
 * Company Settings - Editable company information stored in database
 * Replaces hardcoded COMPANY_INFO for dynamic updates
 */
export const companySettings = mysqlTable("company_settings", {
  id: int("id").autoincrement().primaryKey(),
  // Basic Info
  companyName: varchar("companyName", { length: 255 }).notNull(),
  tagline: varchar("tagline", { length: 500 }),
  website: varchar("website", { length: 255 }),
  logoUrl: varchar("logoUrl", { length: 500 }),
  founded: varchar("founded", { length: 10 }),
  
  // Address
  addressStreet: varchar("addressStreet", { length: 255 }),
  addressCity: varchar("addressCity", { length: 128 }),
  addressCounty: varchar("addressCounty", { length: 128 }),
  addressState: varchar("addressState", { length: 64 }),
  addressStateFullName: varchar("addressStateFullName", { length: 128 }),
  addressZip: varchar("addressZip", { length: 20 }),
  addressCountry: varchar("addressCountry", { length: 64 }).default("USA"),
  
  // Contact
  phone: varchar("phone", { length: 32 }),
  phoneFormatted: varchar("phoneFormatted", { length: 32 }),
  
  // Legal/Jurisdiction
  jurisdictionState: varchar("jurisdictionState", { length: 128 }),
  jurisdictionCounty: varchar("jurisdictionCounty", { length: 128 }),
  
  // Social Media (JSON object)
  socialLinks: text("socialLinks"), // JSON: { facebook, twitter, instagram, linkedin, youtube }
  
  // Email signature
  emailSignature: varchar("emailSignature", { length: 255 }),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CompanySetting = typeof companySettings.$inferSelect;
export type InsertCompanySetting = typeof companySettings.$inferInsert;

/**
 * Company Emails - Multiple email addresses with purpose assignment
 */
export const companyEmails = mysqlTable("company_emails", {
  id: int("id").autoincrement().primaryKey(),
  purpose: varchar("purpose", { length: 64 }).notNull().unique(), // info, admin, support, sales, rentals, orders, noreply
  email: varchar("email", { length: 320 }).notNull(),
  displayName: varchar("displayName", { length: 255 }), // e.g., "Sports Radar Support"
  description: varchar("description", { length: 500 }), // e.g., "Used for customer support inquiries"
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CompanyEmail = typeof companyEmails.$inferSelect;
export type InsertCompanyEmail = typeof companyEmails.$inferInsert;


/**
 * Email Templates - Customizable email templates for all business communications
 */
export const emailTemplates = mysqlTable("email_templates", {
  id: int("id").autoincrement().primaryKey(),
  templateId: varchar("templateId", { length: 64 }).notNull().unique(), // e.g., "order_confirmation"
  name: varchar("name", { length: 128 }).notNull(), // Human-readable name
  description: text("description"), // What this template is used for
  category: varchar("category", { length: 32 }).notNull(), // order, rental, customer, admin
  subject: varchar("subject", { length: 255 }).notNull(), // Email subject line with {{variables}}
  bodyHtml: text("bodyHtml").notNull(), // HTML body content with {{variables}}
  headerHtml: text("headerHtml"), // Optional custom header
  footerHtml: text("footerHtml"), // Optional custom footer
  variables: text("variables"), // JSON array of available variables
  senderPurpose: varchar("senderPurpose", { length: 64 }), // Which company email to use (orders, rentals, support, etc.)
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type InsertEmailTemplate = typeof emailTemplates.$inferInsert;


/**
 * Customer Purchase History - Tracks items purchased by customers (for marketing and rebranding notifications)
 */
export const customerPurchaseHistory = mysqlTable("customer_purchase_history", {
  id: int("id").autoincrement().primaryKey(),
  customerId: int("customerId"), // Link to customers table if they exist
  customerEmail: varchar("customerEmail", { length: 320 }).notNull(),
  customerName: varchar("customerName", { length: 255 }),
  companyName: varchar("companyName", { length: 255 }),
  itemPurchased: varchar("itemPurchased", { length: 512 }), // Product name/SKU
  purchaseDate: timestamp("purchaseDate"),
  itemCount: int("itemCount").default(0),
  totalPurchases: decimal("totalPurchases", { precision: 10, scale: 2 }).default("0"),
  emailMarketingOptIn: boolean("emailMarketingOptIn").default(true).notNull(),
  source: varchar("source", { length: 64 }).default("vendio"), // Where the data came from (vendio, website, manual)
  lastMarketingEmailSent: timestamp("lastMarketingEmailSent"), // Track when last marketing email was sent (for 2-week frequency limit)
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CustomerPurchaseHistory = typeof customerPurchaseHistory.$inferSelect;
export type InsertCustomerPurchaseHistory = typeof customerPurchaseHistory.$inferInsert;

/**
 * Marketing Email Queue - Queue for marketing emails with daily send limits
 */
export const marketingEmailQueue = mysqlTable("marketing_email_queue", {
  id: int("id").autoincrement().primaryKey(),
  customerId: int("customerId"), // Link to customers table if they exist
  customerEmail: varchar("customerEmail", { length: 320 }).notNull(),
  customerName: varchar("customerName", { length: 255 }),
  emailType: varchar("emailType", { length: 64 }).notNull(), // sale_announcement, rebranding, newsletter, etc.
  subject: varchar("subject", { length: 255 }).notNull(),
  htmlContent: text("htmlContent").notNull(),
  metadata: text("metadata"), // Additional metadata as JSON
  status: mysqlEnum("status", ["pending", "sent", "failed", "cancelled"]).default("pending").notNull(),
  priority: int("priority").default(0), // Higher priority = sent first
  scheduledFor: timestamp("scheduledFor"), // When to send (null = ASAP within daily limit)
  sentAt: timestamp("sentAt"),
  failureReason: text("failureReason"),
  retryCount: int("retryCount").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  includeUnsubscribe: boolean("includeUnsubscribe").default(true).notNull(), // Whether to include unsubscribe link
});

export type MarketingEmailQueue = typeof marketingEmailQueue.$inferSelect;
export type InsertMarketingEmailQueue = typeof marketingEmailQueue.$inferInsert;

/**
 * Email Send Tracking - Tracks daily email send counts to prevent blacklisting
 */
export const emailSendTracking = mysqlTable("email_send_tracking", {
  id: int("id").autoincrement().primaryKey(),
  date: varchar("date", { length: 10 }).notNull().unique(), // YYYY-MM-DD format
  sendCount: int("sendCount").default(0).notNull(),
  dailyLimit: int("dailyLimit").default(100).notNull(), // Safe daily limit
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EmailSendTracking = typeof emailSendTracking.$inferSelect;
export type InsertEmailSendTracking = typeof emailSendTracking.$inferInsert;

/**
 * Marketing Email Settings - Global settings for marketing emails
 */
export const marketingEmailSettings = mysqlTable("marketing_email_settings", {
  id: int("id").autoincrement().primaryKey(),
  settingKey: varchar("settingKey", { length: 64 }).notNull().unique(),
  settingValue: text("settingValue").notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MarketingEmailSettings = typeof marketingEmailSettings.$inferSelect;
export type InsertMarketingEmailSettings = typeof marketingEmailSettings.$inferInsert;


/**
 * Frequently Bought Together - Product relationships for cross-selling
 * Links products that are commonly purchased together
 */
export const frequentlyBoughtTogether = mysqlTable("frequently_bought_together", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // The main product
  relatedProductId: int("relatedProductId").notNull(), // The related product
  displayOrder: int("displayOrder").default(0).notNull(), // Order in which related products appear
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FrequentlyBoughtTogether = typeof frequentlyBoughtTogether.$inferSelect;
export type InsertFrequentlyBoughtTogether = typeof frequentlyBoughtTogether.$inferInsert;


/**
 * Flagged Payments - Track payments flagged for fraud risk or holds
 * Allows admin to review and take action on suspicious payments
 */
export const flaggedPayments = mysqlTable("flagged_payments", {
  id: int("id").autoincrement().primaryKey(),
  squarePaymentId: varchar("squarePaymentId", { length: 128 }).notNull().unique(),
  orderId: int("orderId"), // Link to orders table if applicable
  orderNumber: varchar("orderNumber", { length: 64 }),
  orderType: mysqlEnum("orderType", ["purchase", "rental"]).default("purchase").notNull(),
  customerEmail: varchar("customerEmail", { length: 320 }),
  customerName: varchar("customerName", { length: 255 }),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  
  // Risk evaluation fields
  riskLevel: mysqlEnum("riskLevel", ["PENDING", "NORMAL", "MODERATE", "HIGH"]),
  riskEvaluatedAt: timestamp("riskEvaluatedAt"),
  
  // Payment hold fields
  isHeld: boolean("isHeld").default(false).notNull(),
  delayedUntil: timestamp("delayedUntil"),
  delayAction: varchar("delayAction", { length: 32 }), // CANCEL, COMPLETE
  
  // Payment status from Square
  paymentStatus: varchar("paymentStatus", { length: 32 }).notNull(), // APPROVED, COMPLETED, CANCELED, FAILED
  
  // Admin review fields
  reviewStatus: mysqlEnum("reviewStatus", ["pending", "approved", "voided", "refunded", "monitoring"]).default("pending").notNull(),
  reviewedBy: int("reviewedBy"), // Admin user ID who reviewed
  reviewedAt: timestamp("reviewedAt"),
  reviewNotes: text("reviewNotes"),
  
  // Action taken
  actionTaken: mysqlEnum("actionTaken", ["none", "approved", "voided", "refunded", "partial_refund"]),
  refundAmount: decimal("refundAmount", { precision: 10, scale: 2 }),
  refundId: varchar("refundId", { length: 128 }),
  
  // Notification tracking
  adminNotifiedAt: timestamp("adminNotifiedAt"),
  notificationSent: boolean("notificationSent").default(false).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FlaggedPayment = typeof flaggedPayments.$inferSelect;
export type InsertFlaggedPayment = typeof flaggedPayments.$inferInsert;


/**
 * Square Webhook Events - Log all incoming Square webhook events
 * Provides visibility into all Square activity for admin monitoring
 */
export const squareWebhookEvents = mysqlTable("square_webhook_events", {
  id: int("id").autoincrement().primaryKey(),
  eventId: varchar("eventId", { length: 128 }).notNull().unique(), // Square event ID
  eventType: varchar("eventType", { length: 64 }).notNull(), // e.g., payment.created, dispute.created
  eventCategory: varchar("eventCategory", { length: 32 }).notNull(), // payment, dispute, terminal, subscription, payout, refund
  
  // Event data
  merchantId: varchar("merchantId", { length: 64 }),
  locationId: varchar("locationId", { length: 64 }),
  objectId: varchar("objectId", { length: 128 }), // ID of the object (payment_id, dispute_id, etc.)
  
  // Financial data (if applicable)
  amount: decimal("amount", { precision: 10, scale: 2 }),
  currency: varchar("currency", { length: 3 }),
  
  // Status tracking
  status: varchar("status", { length: 64 }), // Status of the object at time of event
  
  // Full payload storage
  payload: text("payload").notNull(), // Full JSON payload for reference
  
  // Processing status
  processed: boolean("processed").default(true).notNull(),
  processingError: text("processingError"),
  
  // Timestamps
  eventCreatedAt: timestamp("eventCreatedAt"), // When Square created the event
  receivedAt: timestamp("receivedAt").defaultNow().notNull(), // When we received it
});

export type SquareWebhookEvent = typeof squareWebhookEvents.$inferSelect;
export type InsertSquareWebhookEvent = typeof squareWebhookEvents.$inferInsert;


/**
 * API Credentials table - stores database credentials, API keys, and other sensitive configuration
 * This allows admin to securely store and manage credentials for various services
 */
export const apiCredentials = mysqlTable("api_credentials", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(), // Friendly name for the credential (e.g., "Production Database", "Stripe API")
  type: mysqlEnum("type", ["database", "api_key", "oauth", "smtp", "webhook", "custom"]).notNull(),
  
  // For database credentials
  dbHost: varchar("dbHost", { length: 255 }),
  dbPort: int("dbPort"),
  dbName: varchar("dbName", { length: 255 }),
  dbUsername: varchar("dbUsername", { length: 255 }),
  dbPassword: text("dbPassword"), // Encrypted/stored securely
  dbSslEnabled: boolean("dbSslEnabled").default(false),
  
  // For API keys
  apiKey: text("apiKey"),
  apiSecret: text("apiSecret"),
  apiEndpoint: varchar("apiEndpoint", { length: 512 }),
  
  // For OAuth credentials
  clientId: varchar("clientId", { length: 255 }),
  clientSecret: text("clientSecret"),
  authUrl: varchar("authUrl", { length: 512 }),
  tokenUrl: varchar("tokenUrl", { length: 512 }),
  scopes: text("scopes"), // JSON array of scopes
  
  // For SMTP credentials
  smtpHost: varchar("smtpHost", { length: 255 }),
  smtpPort: int("smtpPort"),
  smtpUsername: varchar("smtpUsername", { length: 255 }),
  smtpPassword: text("smtpPassword"),
  smtpSecure: boolean("smtpSecure").default(true),
  
  // For webhooks
  webhookUrl: varchar("webhookUrl", { length: 512 }),
  webhookSecret: text("webhookSecret"),
  
  // Custom fields for any other credentials
  customFields: text("customFields"), // JSON object for flexible storage
  
  // Metadata
  notes: text("notes"), // Admin notes about this credential
  environment: mysqlEnum("environment", ["production", "staging", "development", "test"]).default("production"),
  isActive: boolean("isActive").default(true).notNull(),
  lastUsedAt: timestamp("lastUsedAt"),
  lastVerifiedAt: timestamp("lastVerifiedAt"), // When the credential was last tested/verified
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ApiCredential = typeof apiCredentials.$inferSelect;
export type InsertApiCredential = typeof apiCredentials.$inferInsert;


/**
 * Health Check History - stores historical health check results
 */
export const healthCheckHistory = mysqlTable("health_check_history", {
  id: int("id").autoincrement().primaryKey(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  overallStatus: mysqlEnum("overallStatus", ["healthy", "unhealthy", "warning"]).notNull(),
  totalServices: int("totalServices").notNull(),
  healthyCount: int("healthyCount").notNull(),
  unhealthyCount: int("unhealthyCount").notNull(),
  warningCount: int("warningCount").notNull(),
  averageResponseTime: int("averageResponseTime"), // in milliseconds
  slowestService: varchar("slowestService", { length: 64 }),
  slowestResponseTime: int("slowestResponseTime"), // in milliseconds
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type HealthCheckHistory = typeof healthCheckHistory.$inferSelect;
export type InsertHealthCheckHistory = typeof healthCheckHistory.$inferInsert;

/**
 * Service Response Times - stores individual service response times for trend analysis
 */
export const serviceResponseTimes = mysqlTable("service_response_times", {
  id: int("id").autoincrement().primaryKey(),
  serviceName: varchar("serviceName", { length: 64 }).notNull(),
  status: mysqlEnum("status", ["healthy", "unhealthy", "warning"]).notNull(),
  responseTime: int("responseTime"), // in milliseconds
  message: text("message"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  healthCheckId: int("healthCheckId"), // Reference to health_check_history
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ServiceResponseTime = typeof serviceResponseTimes.$inferSelect;
export type InsertServiceResponseTime = typeof serviceResponseTimes.$inferInsert;

/**
 * Health Alerts - stores alert history for system issues
 */
export const healthAlerts = mysqlTable("health_alerts", {
  id: int("id").autoincrement().primaryKey(),
  alertType: mysqlEnum("alertType", ["service_down", "slow_response", "recovery", "warning"]).notNull(),
  serviceName: varchar("serviceName", { length: 64 }),
  severity: mysqlEnum("severity", ["critical", "warning", "info"]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  details: text("details"), // JSON object with additional details
  acknowledged: boolean("acknowledged").default(false).notNull(),
  acknowledgedBy: int("acknowledgedBy"), // User ID who acknowledged
  acknowledgedAt: timestamp("acknowledgedAt"),
  resolvedAt: timestamp("resolvedAt"),
  emailSent: boolean("emailSent").default(false).notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type HealthAlert = typeof healthAlerts.$inferSelect;
export type InsertHealthAlert = typeof healthAlerts.$inferInsert;

/**
 * Uptime Records - stores daily uptime statistics
 */
export const uptimeRecords = mysqlTable("uptime_records", {
  id: int("id").autoincrement().primaryKey(),
  date: date("date").notNull(),
  serviceName: varchar("serviceName", { length: 64 }).notNull(),
  totalChecks: int("totalChecks").default(0).notNull(),
  successfulChecks: int("successfulChecks").default(0).notNull(),
  failedChecks: int("failedChecks").default(0).notNull(),
  uptimePercentage: decimal("uptimePercentage", { precision: 5, scale: 2 }), // e.g., 99.95
  averageResponseTime: int("averageResponseTime"), // in milliseconds
  minResponseTime: int("minResponseTime"),
  maxResponseTime: int("maxResponseTime"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UptimeRecord = typeof uptimeRecords.$inferSelect;
export type InsertUptimeRecord = typeof uptimeRecords.$inferInsert;


/**
 * RMA Requests - Return Merchandise Authorization requests from customers
 */
export const rmaRequests = mysqlTable("rma_requests", {
  id: int("id").autoincrement().primaryKey(),
  rmaNumber: varchar("rmaNumber", { length: 32 }).notNull().unique(), // e.g., "RMA-2026-00001"
  customerId: int("customerId"), // References customers.id if existing customer
  userId: int("userId"), // References users.id if logged in
  
  // Contact Information
  email: varchar("email", { length: 320 }).notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  
  // Billing Address
  billingName: varchar("billingName", { length: 255 }).notNull(),
  billingAddress1: varchar("billingAddress1", { length: 255 }).notNull(),
  billingAddress2: varchar("billingAddress2", { length: 255 }),
  billingCity: varchar("billingCity", { length: 128 }).notNull(),
  billingState: varchar("billingState", { length: 64 }).notNull(),
  billingZip: varchar("billingZip", { length: 16 }).notNull(),
  billingCountry: varchar("billingCountry", { length: 64 }).default("USA").notNull(),
  
  // Shipping Address (return address for repaired items)
  shippingName: varchar("shippingName", { length: 255 }).notNull(),
  shippingAddress1: varchar("shippingAddress1", { length: 255 }).notNull(),
  shippingAddress2: varchar("shippingAddress2", { length: 255 }),
  shippingCity: varchar("shippingCity", { length: 128 }).notNull(),
  shippingState: varchar("shippingState", { length: 64 }).notNull(),
  shippingZip: varchar("shippingZip", { length: 16 }).notNull(),
  shippingCountry: varchar("shippingCountry", { length: 64 }).default("USA").notNull(),
  
  // Status tracking
  status: mysqlEnum("status", [
    "submitted",           // Customer submitted RMA request
    "received",            // Company received the product
    "evaluating",          // Technician evaluating the issue
    "pending_payment",     // Waiting for customer payment (non-warranty)
    "paid",                // Customer paid for repairs
    "repairing",           // Repair in progress
    "completed",           // Repair completed
    "shipping",            // Being shipped back to customer
    "delivered",           // Delivered to customer
    "cancelled"            // RMA cancelled
  ]).default("submitted").notNull(),
  
  // Warranty information
  isWarrantyCovered: boolean("isWarrantyCovered"), // null = not yet determined
  warrantyNotes: text("warrantyNotes"), // Admin notes about warranty decision
  
  // Charges (for non-warranty repairs)
  repairCharges: decimal("repairCharges", { precision: 10, scale: 2 }).default("0.00"),
  partsCharges: decimal("partsCharges", { precision: 10, scale: 2 }).default("0.00"),
  returnShippingCharges: decimal("returnShippingCharges", { precision: 10, scale: 2 }).default("0.00"),
  totalCharges: decimal("totalCharges", { precision: 10, scale: 2 }).default("0.00"),
  chargesDescription: text("chargesDescription"), // Itemized description of charges
  
  // Payment tracking
  paymentStatus: mysqlEnum("paymentStatus", ["not_required", "pending", "paid", "refunded"]).default("not_required"),
  squarePaymentId: varchar("squarePaymentId", { length: 128 }),
  squareInvoiceId: varchar("squareInvoiceId", { length: 128 }),
  squarePaymentLinkId: varchar("squarePaymentLinkId", { length: 128 }),
  squareOrderId: varchar("squareOrderId", { length: 128 }),
  paymentDate: timestamp("paymentDate"),
  paidAt: timestamp("paidAt"),
  paymentLink: varchar("paymentLink", { length: 512 }), // Link sent to customer to pay
  paymentUrl: varchar("paymentUrl", { length: 512 }), // Invoice or payment link URL
  
  // Customer return tracking (customer sending product to us)
  customerReturnTrackingNumber: varchar("customerReturnTrackingNumber", { length: 128 }),
  customerReturnCarrier: varchar("customerReturnCarrier", { length: 64 }),
  customerReturnShippedDate: timestamp("customerReturnShippedDate"),
  
  // Selected return shipping option (customer selection at submission)
  selectedReturnShippingCarrier: varchar("selectedReturnShippingCarrier", { length: 64 }),
  selectedReturnShippingService: varchar("selectedReturnShippingService", { length: 128 }),
  selectedReturnShippingCost: decimal("selectedReturnShippingCost", { precision: 10, scale: 2 }),
  selectedReturnShippingEstimatedDays: int("selectedReturnShippingEstimatedDays"),
  selectedReturnShippingGuaranteed: boolean("selectedReturnShippingGuaranteed").default(false),
  
  // Shipping tracking (return to customer)
  veeqoOrderId: varchar("veeqoOrderId", { length: 128 }),
  trackingNumber: varchar("trackingNumber", { length: 128 }),
  trackingCarrier: varchar("trackingCarrier", { length: 64 }),
  shippingLabelUrl: varchar("shippingLabelUrl", { length: 512 }),
  shippedDate: timestamp("shippedDate"),
  deliveredDate: timestamp("deliveredDate"),
  
  // Repair warranty (90 days from completion)
  repairWarrantyExpires: timestamp("repairWarrantyExpires"),
  
  // Admin notes
  adminNotes: text("adminNotes"),
  evaluationNotes: text("evaluationNotes"),
  repairNotes: text("repairNotes"),
  
  // Timestamps
  receivedAt: timestamp("receivedAt"), // When product was physically received
  evaluatedAt: timestamp("evaluatedAt"), // When evaluation was completed
  repairedAt: timestamp("repairedAt"), // When repair was completed
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RmaRequest = typeof rmaRequests.$inferSelect;
export type InsertRmaRequest = typeof rmaRequests.$inferInsert;

/**
 * RMA Items - Individual products included in an RMA request
 */
export const rmaItems = mysqlTable("rma_items", {
  id: int("id").autoincrement().primaryKey(),
  rmaId: int("rmaId").notNull(), // References rmaRequests.id
  
  // Product identification
  productType: mysqlEnum("productType", ["registered", "other"]).notNull(),
  registrableProductId: int("registrableProductId"), // References registrableProducts.id if known product
  modelNumber: varchar("modelNumber", { length: 128 }).notNull(), // Model number (from list or entered)
  serialNumber: varchar("serialNumber", { length: 128 }), // Serial number if available
  quantity: int("quantity").default(1).notNull(),
  
  // For "other" products not in registrable list
  customProductName: varchar("customProductName", { length: 255 }),
  customShippingWeight: int("customShippingWeight"), // in lbs
  customPackageLength: int("customPackageLength"), // in inches
  customPackageWidth: int("customPackageWidth"), // in inches
  customPackageHeight: int("customPackageHeight"), // in inches
  customHsCode: varchar("customHsCode", { length: 20 }), // HS code for customs
  
  // Problem description
  problemDescription: text("problemDescription").notNull(),
  
  // Individual item status and charges
  itemStatus: mysqlEnum("itemStatus", ["pending", "evaluated", "repaired", "replaced", "unrepairable"]).default("pending"),
  itemCharges: decimal("itemCharges", { precision: 10, scale: 2 }).default("0.00"),
  itemNotes: text("itemNotes"),
  
  // Item received tracking
  itemReceived: boolean("itemReceived").default(false),
  itemReceivedAt: timestamp("itemReceivedAt"),
  itemReceivedNotes: text("itemReceivedNotes"), // Notes about condition when received
  itemReceivedCondition: mysqlEnum("itemReceivedCondition", ["as_described", "different_than_described", "damaged_in_shipping"]),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RmaItem = typeof rmaItems.$inferSelect;
export type InsertRmaItem = typeof rmaItems.$inferInsert;

/**
 * RMA Images - Photos uploaded by customer showing the issue
 */
export const rmaImages = mysqlTable("rma_images", {
  id: int("id").autoincrement().primaryKey(),
  rmaId: int("rmaId").notNull(), // References rmaRequests.id
  rmaItemId: int("rmaItemId"), // References rmaItems.id (optional, can be general RMA images)
  
  imageUrl: varchar("imageUrl", { length: 512 }).notNull(), // S3 URL
  imageKey: varchar("imageKey", { length: 512 }).notNull(), // S3 key
  fileName: varchar("fileName", { length: 255 }),
  fileSize: int("fileSize"), // in bytes
  mimeType: varchar("mimeType", { length: 64 }),
  description: text("description"), // Optional description of what the image shows
  
  uploadedBy: mysqlEnum("uploadedBy", ["customer", "admin"]).default("customer"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RmaImage = typeof rmaImages.$inferSelect;
export type InsertRmaImage = typeof rmaImages.$inferInsert;

/**
 * RMA Status History - Track all status changes for audit trail
 */
export const rmaStatusHistory = mysqlTable("rma_status_history", {
  id: int("id").autoincrement().primaryKey(),
  rmaId: int("rmaId").notNull(), // References rmaRequests.id
  
  previousStatus: varchar("previousStatus", { length: 32 }),
  newStatus: varchar("newStatus", { length: 32 }).notNull(),
  changedBy: int("changedBy"), // User ID who made the change (null for system)
  notes: text("notes"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RmaStatusHistory = typeof rmaStatusHistory.$inferSelect;
export type InsertRmaStatusHistory = typeof rmaStatusHistory.$inferInsert;

/**
 * RMA Email Log - Track all emails sent related to RMA
 */
export const rmaEmailLog = mysqlTable("rma_email_log", {
  id: int("id").autoincrement().primaryKey(),
  rmaId: int("rmaId").notNull(), // References rmaRequests.id
  
  emailType: varchar("emailType", { length: 64 }).notNull(), // e.g., "rma_confirmation", "payment_request", "shipped", "delivered"
  recipientEmail: varchar("recipientEmail", { length: 320 }).notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  sentAt: timestamp("sentAt").defaultNow().notNull(),
  status: mysqlEnum("status", ["sent", "failed", "bounced"]).default("sent"),
  errorMessage: text("errorMessage"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RmaEmailLog = typeof rmaEmailLog.$inferSelect;
export type InsertRmaEmailLog = typeof rmaEmailLog.$inferInsert;

/**
 * Custom Products - Store custom product info entered during RMA for future reference
 */
export const customRmaProducts = mysqlTable("custom_rma_products", {
  id: int("id").autoincrement().primaryKey(),
  modelNumber: varchar("modelNumber", { length: 128 }).notNull().unique(),
  productName: varchar("productName", { length: 255 }),
  shippingWeight: int("shippingWeight"), // in lbs
  packageLength: int("packageLength"), // in inches
  packageWidth: int("packageWidth"), // in inches
  packageHeight: int("packageHeight"), // in inches
  hsCode: varchar("hsCode", { length: 20 }), // HS code for customs
  notes: text("notes"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CustomRmaProduct = typeof customRmaProducts.$inferSelect;
export type InsertCustomRmaProduct = typeof customRmaProducts.$inferInsert;


/**
 * RMA Charge Line Items - Itemized charges for repairs (parts, labor, etc.)
 * References master_repair_items for reusable charge items
 */
export const rmaChargeItems = mysqlTable("rma_charge_items", {
  id: int("id").autoincrement().primaryKey(),
  rmaId: int("rmaId").notNull(), // References rmaRequests.id
  rmaItemId: int("rmaItemId"), // References rmaItems.id (optional, can be general charge)
  masterRepairItemId: int("masterRepairItemId"), // References master_repair_items.id (null if custom entry)
  
  itemNumber: varchar("itemNumber", { length: 32 }).notNull(), // From master list or custom
  chargeType: mysqlEnum("chargeType", ["labor", "parts", "shipping", "other"]).notNull(),
  description: varchar("description", { length: 255 }).notNull(), // e.g., "Replace battery", "1 hour labor"
  quantity: int("quantity").default(1).notNull(),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }).notNull(), // Can override master price
  totalPrice: decimal("totalPrice", { precision: 10, scale: 2 }).notNull(), // quantity * unitPrice
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RmaChargeItem = typeof rmaChargeItems.$inferSelect;
export type InsertRmaChargeItem = typeof rmaChargeItems.$inferInsert;


/**
 * Master Repair Items - Reusable repair charge items with item numbers
 */
export const masterRepairItems = mysqlTable("master_repair_items", {
  id: int("id").autoincrement().primaryKey(),
  itemNumber: varchar("itemNumber", { length: 32 }).notNull().unique(), // e.g., "LABOR-001", "PART-BAT-001"
  category: mysqlEnum("category", ["labor", "parts", "shipping", "other"]).notNull(),
  description: varchar("description", { length: 255 }).notNull(), // e.g., "Battery Replacement", "1 Hour Labor"
  defaultPrice: decimal("defaultPrice", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  notes: text("notes"), // Internal notes about this item
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MasterRepairItem = typeof masterRepairItems.$inferSelect;
export type InsertMasterRepairItem = typeof masterRepairItems.$inferInsert;


/**
 * RMA Shipping Packages - Multiple packages for return shipping
 * Admin can configure one or more packages with custom dimensions
 */
export const rmaShippingPackages = mysqlTable("rma_shipping_packages", {
  id: int("id").autoincrement().primaryKey(),
  rmaId: int("rmaId").notNull(), // References rmaRequests.id
  
  packageNumber: int("packageNumber").default(1).notNull(), // Package 1, 2, 3, etc.
  description: varchar("description", { length: 255 }), // e.g., "SR3600 + Tripod", "Accessories"
  
  // Dimensions (in inches)
  length: int("length").notNull(),
  width: int("width").notNull(),
  height: int("height").notNull(),
  
  // Weight (in lbs)
  weight: int("weight").notNull(),
  
  // Source of dimensions
  dimensionSource: mysqlEnum("dimensionSource", ["product", "manual"]).default("manual").notNull(),
  sourceProductId: int("sourceProductId"), // If using product dimensions, reference to products.id
  
  // Veeqo integration - each package is a separate Veeqo order
  veeqoOrderId: varchar("veeqoOrderId", { length: 128 }),
  veeqoShipmentId: varchar("veeqoShipmentId", { length: 128 }),
  
  // Tracking (after label generated)
  trackingNumber: varchar("trackingNumber", { length: 128 }),
  trackingCarrier: varchar("trackingCarrier", { length: 64 }),
  labelUrl: varchar("labelUrl", { length: 512 }),
  shippedAt: timestamp("shippedAt"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RmaShippingPackage = typeof rmaShippingPackages.$inferSelect;
export type InsertRmaShippingPackage = typeof rmaShippingPackages.$inferInsert;


/**
 * Order Tracking Packages - Support multiple tracking numbers per order (multi-box shipments)
 */
export const orderTrackingPackages = mysqlTable("order_tracking_packages", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(), // FK to orders.id
  packageNumber: int("packageNumber").default(1).notNull(), // Package 1, 2, 3, etc.
  
  // Package dimensions and weight
  weight: decimal("weight", { precision: 6, scale: 2 }), // lbs
  length: int("length"), // inches
  width: int("width"), // inches
  height: int("height"), // inches
  
  // Tracking info
  trackingNumber: varchar("trackingNumber", { length: 128 }),
  trackingCarrier: varchar("trackingCarrier", { length: 64 }), // UPS, USPS, FedEx, DHL
  trackingUrl: varchar("trackingUrl", { length: 512 }),
  
  // Shipping label
  labelUrl: varchar("labelUrl", { length: 512 }), // S3 URL to label PDF
  labelCost: decimal("labelCost", { precision: 10, scale: 2 }),
  
  // Status
  status: mysqlEnum("status", ["pending", "label_created", "shipped", "in_transit", "delivered"]).default("pending").notNull(),
  shippedAt: timestamp("shippedAt"),
  deliveredAt: timestamp("deliveredAt"),
  
  // Veeqo integration
  veeqoShipmentId: varchar("veeqoShipmentId", { length: 128 }),
  
  // Label voiding/refund tracking
  isVoided: boolean("isVoided").default(false).notNull(),
  voidedAt: timestamp("voidedAt"),
  voidReason: text("voidReason"), // Why the label was voided
  refundRequested: boolean("refundRequested").default(false).notNull(),
  refundRequestedAt: timestamp("refundRequestedAt"),
  refundAmount: decimal("refundAmount", { precision: 10, scale: 2 }),
  refundStatus: mysqlEnum("refundStatus", ["pending", "approved", "denied", "completed"]),
  replacedByPackageId: int("replacedByPackageId"), // FK to new package if this was replaced
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type OrderTrackingPackage = typeof orderTrackingPackages.$inferSelect;
export type InsertOrderTrackingPackage = typeof orderTrackingPackages.$inferInsert;

/**
 * Rental Tracking Packages - Support multiple tracking numbers per rental order (multi-box shipments)
 * Handles both outbound (to customer) and return (from customer) packages
 */
export const rentalTrackingPackages = mysqlTable("rental_tracking_packages", {
  id: int("id").autoincrement().primaryKey(),
  rentalOrderId: int("rentalOrderId").notNull(), // FK to rental_orders.id
  packageNumber: int("packageNumber").default(1).notNull(), // Package 1, 2, 3, etc.
  packageType: mysqlEnum("packageType", ["outbound", "return"]).notNull(), // Outbound to customer or return from customer
  
  // Package dimensions and weight
  weight: decimal("weight", { precision: 6, scale: 2 }), // lbs
  length: int("length"), // inches
  width: int("width"), // inches
  height: int("height"), // inches
  
  // Tracking info
  trackingNumber: varchar("trackingNumber", { length: 128 }),
  trackingCarrier: varchar("trackingCarrier", { length: 64 }), // UPS, USPS, FedEx, DHL
  trackingUrl: varchar("trackingUrl", { length: 512 }),
  
  // Shipping label
  labelUrl: varchar("labelUrl", { length: 512 }), // S3 URL to label PDF
  labelCost: decimal("labelCost", { precision: 10, scale: 2 }),
  
  // Status
  status: mysqlEnum("status", ["pending", "label_created", "shipped", "in_transit", "delivered"]).default("pending").notNull(),
  shippedAt: timestamp("shippedAt"),
  deliveredAt: timestamp("deliveredAt"),
  
  // Veeqo integration
  veeqoShipmentId: varchar("veeqoShipmentId", { length: 128 }),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RentalTrackingPackage = typeof rentalTrackingPackages.$inferSelect;
export type InsertRentalTrackingPackage = typeof rentalTrackingPackages.$inferInsert;


/**
 * SEO Verification Codes - Store verification codes for search engines
 */
export const seoVerificationCodes = mysqlTable("seo_verification_codes", {
  id: int("id").autoincrement().primaryKey(),
  searchEngine: varchar("searchEngine", { length: 64 }).notNull().unique(), // bing, google, yahoo, yandex, duckduckgo, etc.
  verificationCode: varchar("verificationCode", { length: 255 }).notNull(),
  metaTagName: varchar("metaTagName", { length: 128 }).notNull(), // e.g., "msvalidate.01", "google-site-verification"
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type SeoVerificationCode = typeof seoVerificationCodes.$inferSelect;
export type InsertSeoVerificationCode = typeof seoVerificationCodes.$inferInsert;

/**
 * SEO Backlinks - Hidden links for SEO purposes (visible to crawlers, hidden from users)
 */
export const seoBacklinks = mysqlTable("seo_backlinks", {
  id: int("id").autoincrement().primaryKey(),
  url: varchar("url", { length: 512 }).notNull(),
  anchorText: varchar("anchorText", { length: 255 }).notNull(),
  description: text("description"), // Internal note about this backlink
  category: varchar("category", { length: 64 }), // partner, supplier, industry, etc.
  isActive: boolean("isActive").default(true).notNull(),
  displayOrder: int("displayOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type SeoBacklink = typeof seoBacklinks.$inferSelect;
export type InsertSeoBacklink = typeof seoBacklinks.$inferInsert;

/**
 * FAQ Category Orders - Store display order for FAQ categories
 */
export const faqCategoryOrders = mysqlTable("faq_category_orders", {
  id: int("id").autoincrement().primaryKey(),
  category: varchar("category", { length: 128 }).notNull().unique(),
  displayOrder: int("displayOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type FaqCategoryOrder = typeof faqCategoryOrders.$inferSelect;
export type InsertFaqCategoryOrder = typeof faqCategoryOrders.$inferInsert;

/**
 * Company Policies - Store editable policies (returns, warranty, etc.)
 */
export const companyPolicies = mysqlTable("company_policies", {
  id: int("id").autoincrement().primaryKey(),
  policyType: varchar("policyType", { length: 64 }).notNull().unique(), // returns, warranty, shipping, privacy
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(), // HTML or Markdown content
  lastUpdatedBy: varchar("lastUpdatedBy", { length: 255 }),
  isPublished: boolean("isPublished").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CompanyPolicy = typeof companyPolicies.$inferSelect;
export type InsertCompanyPolicy = typeof companyPolicies.$inferInsert;

/**
 * Company Holidays - Store company holiday schedule
 */
export const companyHolidays = mysqlTable("company_holidays", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  date: timestamp("date").notNull(), // The holiday date
  isRecurring: boolean("isRecurring").default(false).notNull(), // Repeats yearly
  affectsShipping: boolean("affectsShipping").default(true).notNull(), // Affects shipping estimates
  showNotice: boolean("showNotice").default(true).notNull(), // Show notice on checkout
  noticeMessage: text("noticeMessage"), // Custom message to display
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type CompanyHoliday = typeof companyHolidays.$inferSelect;
export type InsertCompanyHoliday = typeof companyHolidays.$inferInsert;

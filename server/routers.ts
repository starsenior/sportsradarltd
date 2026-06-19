import { ENV } from "./_core/env";
import { getSessionCookieOptions } from "./_core/cookies";
import { COOKIE_NAME } from "@shared/const";
import { systemRouter } from "./_core/systemRouter";
import { authRouter } from "./auth-router";
import { COMPANY_INFO } from '../shared/constants';

import { videoAnalyticsRouter } from "./video-analytics-router";
import { analyticsRouter } from "./analytics-router";
import { marketingRouter } from "./marketing-router";
import { webhookRouter } from "./webhook-router";
import { youtubeRouter } from "./youtube-router";
import { addressesRouter } from "./addresses-router";
import { salesAnalyticsRouter } from "./sales-analytics-router";
import { rentalRouter } from "./rental-router";
import { rentalPaymentRouter } from "./rental-payment-router";
import { flaggedPaymentsRouter } from "./flagged-payments-router";
import { alertSettingsRouter } from "./alert-settings-router";
import { squareWebhookEventsRouter } from "./square-webhook-events-router";
import { apiStatusRouter } from "./api-status-router";
import { healthCheckRouter } from "./health-check-router";
import { healthDashboardRouter } from "./health-dashboard-router";
import { rmaRouter } from "./rma-router";
import { EMAIL_TEMPLATES, generateTemplatePreview } from "./emailTemplates";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from '@trpc/server';
import * as db from "./db";
import { sendOrderConfirmationEmail, sendAdminOrderNotification, sendShippingUpdateEmail } from "./email";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";
import sharp from "sharp";
import { validatePassword } from "@shared/passwordValidation";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required');
  }
  return next({ ctx });
});

// Helper function to calculate sale price
function calculateSalePrice(originalPrice: string | number, sale: any): number | null {
  if (!sale) return null;
  
  const price = typeof originalPrice === 'string' ? parseFloat(originalPrice) : originalPrice;
  
  // Use fixed sale price if provided
  if (sale.salePrice) {
    return typeof sale.salePrice === 'string' ? parseFloat(sale.salePrice) : sale.salePrice;
  }
  
  // Calculate from discount percent
  if (sale.discountPercent) {
    const discountPercent = typeof sale.discountPercent === 'string' ? parseFloat(sale.discountPercent) : sale.discountPercent;
    return price * (1 - discountPercent / 100);
  }
  
  return null;
}

export const appRouter = router({
  system: systemRouter,
  auth: authRouter,
  videoAnalytics: videoAnalyticsRouter,
  analytics: analyticsRouter,
  marketing: marketingRouter,
  rental: rentalRouter,
  rentalPayment: rentalPaymentRouter,
  flaggedPayments: flaggedPaymentsRouter,
  alertSettings: alertSettingsRouter,
  squareWebhookEvents: squareWebhookEventsRouter,
  apiStatus: apiStatusRouter,
  healthCheck: healthCheckRouter,
  healthDashboard: healthDashboardRouter,
  rma: rmaRouter,
  
  // Email templates management
  email: router({
    getTemplates: adminProcedure.query(async () => {
      return EMAIL_TEMPLATES;
    }),
    getTemplatePreview: adminProcedure
      .input(z.object({ templateId: z.string(), useLiveCompanyData: z.boolean().optional() }))
      .mutation(async ({ input }) => {
        // If useLiveCompanyData is true, fetch from database
        let companyData = null;
        if (input.useLiveCompanyData) {
          companyData = await db.getCompanySettings();
        }
        const html = generateTemplatePreview(input.templateId, companyData);
        return { html };
      }),
  }),
  
  // Sport descriptions
  sportDescriptions: router({
    get: publicProcedure
      .input(z.object({ sportName: z.string() }))
      .query(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        return await sportDescriptionsDb.getSportDescription(input.sportName);
      }),
      
    getAll: publicProcedure.query(async () => {
      const sportDescriptionsDb = await import('./sport-descriptions-db');
      return await sportDescriptionsDb.getAllSportDescriptions();
    }),
    
    upsert: adminProcedure
      .input(z.object({
        sportName: z.string(),
        description: z.string(),
      }))
      .mutation(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        const existing = await sportDescriptionsDb.getSportDescription(input.sportName);
        if (existing) {
          await sportDescriptionsDb.updateSportDescription(input.sportName, input.description);
        } else {
          await sportDescriptionsDb.createSportDescription(input);
        }
        return { success: true };
      }),
      
    delete: adminProcedure
      .input(z.object({ sportName: z.string() }))
      .mutation(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        await sportDescriptionsDb.deleteSportDescription(input.sportName);
        return { success: true };
      }),
      
    updateSEO: adminProcedure
      .input(z.object({
        sportName: z.string(),
        seoH1: z.string().optional(),
        seoMetaTitle: z.string().optional(),
        seoMetaDescription: z.string().optional(),
        seoPrimaryKeyword: z.string().optional(),
        seoSecondaryKeywords: z.string().optional(),
        seoLongTailKeywords: z.string().optional(),
        seoHiddenKeywords: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        await sportDescriptionsDb.updateSportSEO(input);
        return { success: true };
      }),
      
    // Sport SEO Sections
    getSections: publicProcedure
      .input(z.object({ sportDescriptionId: z.number() }))
      .query(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        return await sportDescriptionsDb.getSportSEOSections(input.sportDescriptionId);
      }),
      
    createSection: adminProcedure
      .input(z.object({
        sportDescriptionId: z.number(),
        heading: z.string(),
        content: z.string(),
        sectionOrder: z.number(),
      }))
      .mutation(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        return await sportDescriptionsDb.createSportSEOSection(input);
      }),
      
    updateSection: adminProcedure
      .input(z.object({
        id: z.number(),
        heading: z.string().optional(),
        content: z.string().optional(),
        sectionOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        await sportDescriptionsDb.updateSportSEOSection(input);
        return { success: true };
      }),
      
    deleteSection: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        await sportDescriptionsDb.deleteSportSEOSection(input.id);
        return { success: true };
      }),
      
    reorderSections: adminProcedure
      .input(z.object({
        sections: z.array(z.object({ id: z.number(), sectionOrder: z.number() })),
      }))
      .mutation(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        await sportDescriptionsDb.reorderSportSEOSections(input.sections);
        return { success: true };
      }),

    reorder: adminProcedure
      .input(z.object({
        items: z.array(z.object({
          id: z.number(),
          displayOrder: z.number(),
        })),
      }))
      .mutation(async ({ input }) => {
        const sportDescriptionsDb = await import('./sport-descriptions-db');
        // Update display order for each sport
        for (const item of input.items) {
          await sportDescriptionsDb.updateSportDisplayOrder(item.id, item.displayOrder);
        }
        return { success: true };
      }),
  }),
  webhooks: webhookRouter,
  addresses: addressesRouter,
  salesAnalytics: salesAnalyticsRouter,
  youtube: youtubeRouter,
  
  // Contact form endpoint
  contact: router({
    submit: publicProcedure
      .input(z.object({
        name: z.string().min(1),
        email: z.string().email(),
        message: z.string().min(1),
        captchaToken: z.string(),
      }))
      .mutation(async ({ input }) => {
        // Verify Turnstile token with Cloudflare
        const turnstileSecret = ENV.turnstileSecretKey;
        
        if (!turnstileSecret) {
          throw new Error("Turnstile secret key not configured");
        }
        
        const verifyResponse = await fetch(
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              secret: turnstileSecret,
              response: input.captchaToken,
            }),
          }
        );
        
        const verifyData = await verifyResponse.json();
        
        if (!verifyData.success) {
          throw new Error("CAPTCHA verification failed");
        }
        
        // TODO: Send email notification or save to database
        // For now, just log and return success
        console.log("Contact form submission:", {
          name: input.name,
          email: input.email,
          message: input.message,
        });
        
        return { success: true };
      }),
  }),
  
  // Square configuration endpoint
  square: router({
    getConfig: publicProcedure.query(() => {
      return {
        applicationId: process.env.VITE_SQUARE_APPLICATION_ID || "",
      };
    }),
  }),

  // Product endpoints
  products: router({
    getAll: publicProcedure.query(async () => {
      const products = await db.getAllProducts();
      const productsWithSales = await Promise.all(
        products.map(async (p) => {
          const sale = await db.getActiveSalePrice(p.id);
          return {
            ...p,
            features: p.features ? JSON.parse(p.features) : [],
            specifications: p.specifications ? JSON.parse(p.specifications) : {},
            images: p.images ? JSON.parse(p.images) : [],
            salePrice: calculateSalePrice(p.price, sale),
            discountPercent: sale?.discountPercent || null,
          };
        })
      );
      return productsWithSales;
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const product = await db.getProductById(input.id);
        if (!product) return null;
        const sale = await db.getActiveSalePrice(product.id);
        return {
          ...product,
          features: product.features ? JSON.parse(product.features) : [],
          specifications: product.specifications ? JSON.parse(product.specifications) : {},
          images: product.images ? JSON.parse(product.images) : [],
          videos: product.videos ? JSON.parse(product.videos) : [],
          salePrice: calculateSalePrice(product.price, sale),
          discountPercent: sale?.discountPercent || null,
        };
      }),

    getByProductId: publicProcedure
      .input(z.object({ productId: z.string() }))
      .query(async ({ input }) => {
        const product = await db.getProductByProductId(input.productId);
        if (!product) return null;
        const sale = await db.getActiveSalePrice(product.id);
        return {
          ...product,
          features: product.features ? JSON.parse(product.features) : [],
          specifications: product.specifications ? JSON.parse(product.specifications) : {},
          images: product.images ? JSON.parse(product.images) : [],
          videos: product.videos ? JSON.parse(product.videos) : [],
          salePrice: calculateSalePrice(product.price, sale),
          discountPercent: sale?.discountPercent || null,
        };
      }),

    getByCategory: publicProcedure
      .input(z.object({ category: z.string() }))
      .query(async ({ input }) => {
        const products = await db.getProductsByCategory(input.category);
        const productsWithSales = await Promise.all(
          products.map(async (p) => {
            const sale = await db.getActiveSalePrice(p.id);
            return {
              ...p,
              features: p.features ? JSON.parse(p.features) : [],
              specifications: p.specifications ? JSON.parse(p.specifications) : {},
              images: p.images ? JSON.parse(p.images) : [],
              salePrice: calculateSalePrice(p.price, sale),
              discountPercent: sale?.discountPercent || null,
            };
          })
        );
        return productsWithSales;
      }),

    getFeatured: publicProcedure.query(async () => {
      const products = await db.getFeaturedProducts();
      const productsWithSales = await Promise.all(
        products.map(async (p) => {
          const sale = await db.getActiveSalePrice(p.id);
          return {
            ...p,
            features: p.features ? JSON.parse(p.features) : [],
            specifications: p.specifications ? JSON.parse(p.specifications) : {},
            images: p.images ? JSON.parse(p.images) : [],
            salePrice: calculateSalePrice(p.price, sale),
            discountPercent: sale?.discountPercent || null,
          };
        })
      );
      return productsWithSales;
    }),

    getSportsWithProducts: publicProcedure.query(async () => {
      const allProducts = await db.getAllProducts();
      const sportsSet = new Set<string>();
      
      // Collect all unique sports from products that have sports assigned
      // Note: We check if products exist with this sport, regardless of stock status
      allProducts.forEach((p) => {
        if (p.sports) {
          try {
            const sports = typeof p.sports === 'string' ? JSON.parse(p.sports) : p.sports;
            if (Array.isArray(sports) && sports.length > 0) {
              sports.forEach((sport) => sportsSet.add(sport));
            }
          } catch (e) {
            // Skip invalid JSON
          }
        }
      });
      
      // Return sorted array of sports
      return Array.from(sportsSet).sort();
    }),

    getBySport: publicProcedure
      .input(z.object({ sport: z.string() }))
      .query(async ({ input }) => {
        const allProducts = await db.getAllProducts();
        const filteredProducts = allProducts.filter((p) => {
          if (!p.sports) return false;
          try {
            const sports = typeof p.sports === 'string' ? JSON.parse(p.sports) : p.sports;
            return Array.isArray(sports) && sports.includes(input.sport);
          } catch (e) {
            return false;
          }
        });
        
        // Add sale prices to filtered products
        const productsWithSales = await Promise.all(
          filteredProducts.map(async (p) => {
            const sale = await db.getActiveSalePrice(p.id);
            return {
              ...p,
              features: p.features ? JSON.parse(p.features) : [],
              specifications: p.specifications ? JSON.parse(p.specifications) : {},
              images: p.images ? JSON.parse(p.images) : [],
              salePrice: calculateSalePrice(p.price, sale),
              discountPercent: sale?.discountPercent || null,
            };
          })
        );
        return productsWithSales;
      }),

    getOnSale: publicProcedure.query(async () => {
      const products = await db.getAllProducts();
      const productsWithActiveSales = await Promise.all(
        products.map(async (p) => {
          const sale = await db.getActiveSalePrice(p.id);
          if (!sale) return null;
          
          // Calculate sale price
          const originalPrice = typeof p.price === 'string' ? parseFloat(p.price) : p.price;
          let calculatedSalePrice = null;
          
          if (sale.salePrice) {
            // Use fixed sale price if provided
            calculatedSalePrice = typeof sale.salePrice === 'string' ? parseFloat(sale.salePrice) : sale.salePrice;
          } else if (sale.discountPercent) {
            // Calculate from percentage discount
            const discountPercent = typeof sale.discountPercent === 'string' ? parseFloat(sale.discountPercent) : sale.discountPercent;
            calculatedSalePrice = originalPrice * (1 - discountPercent / 100);
          }
          
          return {
            ...p,
            features: p.features ? JSON.parse(p.features) : [],
            specifications: p.specifications ? JSON.parse(p.specifications) : {},
            images: p.images ? JSON.parse(p.images) : [],
            salePrice: calculatedSalePrice,
            discountPercent: sale?.discountPercent || null,
          };
        })
      );
      // Filter out products without active sales
      return productsWithActiveSales.filter((p) => p !== null);
    }),

    // Admin endpoints
    create: adminProcedure
      .input(z.object({
        productId: z.string(),
        name: z.string(),
        category: z.string(),
        subcategory: z.string().optional(),
        price: z.number(),
        inStock: z.boolean(),
        featured: z.boolean().optional(),
        freeShipping: z.boolean().optional(),
        shortDescription: z.string(),
        fullDescription: z.string(),
        features: z.array(z.string()),
        specifications: z.record(z.string(), z.string()),
        images: z.array(z.string()),
        shippingWeight: z.number(),
        boxSize: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.createProduct({
          productId: input.productId,
          name: input.name,
          category: input.category,
          subcategory: input.subcategory || null,
          price: input.price.toString(),
          inStock: input.inStock,
          featured: input.featured || false,
          freeShipping: input.freeShipping || false,
          shortDescription: input.shortDescription,
          fullDescription: input.fullDescription,
          features: JSON.stringify(input.features),
          specifications: JSON.stringify(input.specifications),
          images: JSON.stringify(input.images),
          shippingWeight: input.shippingWeight,
          boxSize: input.boxSize || null,
        });
        
        // Auto-add to registrable products
        try {
          await db.createRegistrableProduct({
            modelNumber: input.productId,
            category: input.category,
            warrantyYears: 2,
            warrantyMonths: 0,
          });
        } catch (error) {
          // Ignore if already exists
          console.log('Registrable product may already exist:', error);
        }
        
        // Log activity
        await db.logAdminActivity({
          adminId: ctx.user.id,
          adminName: ctx.user.name || undefined,
          adminEmail: ctx.user.email || undefined,
          action: 'product_created',
          entityType: 'product',
          entityName: input.name,
          details: { productId: input.productId, category: input.category },
        });
        
        return { success: true };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          name: z.string().optional(),
          upc: z.string().nullable().optional(),
          price: z.number().optional(),
          inStock: z.boolean().optional(),
          stockStatus: z.enum(['in_stock', 'low_stock', 'out_of_stock', 'pre_order']).optional(),
          leadTimeDays: z.number().nullable().optional(),
          shortDescription: z.string().optional(),
          fullDescription: z.string().optional(),
          features: z.array(z.string()).optional(),
          specifications: z.record(z.string(), z.string()).optional(),
          images: z.string().optional(), // JSON stringified array
          videos: z.string().optional(), // JSON stringified array
          sports: z.string().optional(), // JSON stringified array
          hsCode: z.string().nullable().optional(), // HS code for customs
          countryOfOrigin: z.string().nullable().optional(), // ISO 2-letter country code
        }),
      }))
      .mutation(async ({ input, ctx }) => {
        const updateData: any = { ...input.data };
        if (updateData.price) updateData.price = updateData.price.toString();
        if (updateData.features) updateData.features = JSON.stringify(updateData.features);
        if (updateData.specifications) updateData.specifications = JSON.stringify(updateData.specifications);
        
        await db.updateProduct(input.id, updateData);
        
        // Log activity
        const product = await db.getProductById(input.id);
        await db.logAdminActivity({
          adminId: ctx.user.id,
          adminName: ctx.user.name || undefined,
          adminEmail: ctx.user.email || undefined,
          action: 'product_updated',
          entityType: 'product',
          entityId: input.id,
          entityName: product?.name,
          details: { updatedFields: Object.keys(input.data) },
        });
        
        return { success: true };
      }),

    uploadImage: adminProcedure
      .input(z.object({
        fileName: z.string(),
        fileData: z.string(), // base64 encoded
        contentType: z.string(),
      }))
      .mutation(async ({ input }) => {
        // Remove base64 prefix if present
        const base64Data = input.fileData.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        
        // Resize image to max 800x800 while maintaining aspect ratio
        const MAX_SIZE = 800;
        let processedBuffer: Buffer;
        let outputContentType = input.contentType;
        
        try {
          const image = sharp(buffer);
          const metadata = await image.metadata();
          
          // Only resize if image is larger than MAX_SIZE
          if (metadata.width && metadata.height && 
              (metadata.width > MAX_SIZE || metadata.height > MAX_SIZE)) {
            processedBuffer = await image
              .resize(MAX_SIZE, MAX_SIZE, {
                fit: 'inside',
                withoutEnlargement: true
              })
              .jpeg({ quality: 85 })
              .toBuffer();
            outputContentType = 'image/jpeg';
          } else {
            // Keep original if already within size limits
            processedBuffer = buffer;
          }
        } catch (err) {
          // If sharp fails, use original buffer
          console.error('Image processing failed, using original:', err);
          processedBuffer = buffer;
        }
        
        // Generate unique filename
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(7);
        const ext = outputContentType === 'image/jpeg' ? 'jpg' : input.fileName.split('.').pop();
        const fileKey = `products/${timestamp}-${randomStr}.${ext}`;
        
        // Upload to S3
        const { url } = await storagePut(fileKey, processedBuffer, outputContentType);
        
        return { url };
      }),

    uploadVideo: adminProcedure
      .input(z.object({
        fileName: z.string(),
        fileData: z.string(), // base64 encoded
        contentType: z.string(),
        fileSize: z.number(), // file size in bytes
      }))
      .mutation(async ({ input, ctx }) => {
        // Remove base64 prefix if present
        const base64Data = input.fileData.replace(/^data:video\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        
        // Generate unique filename
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(7);
        const ext = input.fileName.split('.').pop();
        const fileKey = `videos/${timestamp}-${randomStr}.${ext}`;
        
        // Upload to S3 storage
        const { url } = await storagePut(fileKey, buffer, input.contentType);
        
        // Note: Video metadata will be saved when product is created/updated
        // This endpoint just handles the file upload and returns the URL
        
        return { url };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        // Get product name before deletion
        const product = await db.getProductById(input.id);
        
        await db.deleteProduct(input.id);
        
        // Log activity
        await db.logAdminActivity({
          adminId: ctx.user.id,
          adminName: ctx.user.name || undefined,
          adminEmail: ctx.user.email || undefined,
          action: 'product_deleted',
          entityType: 'product',
          entityId: input.id,
          entityName: product?.name,
        });
        
        return { success: true };
      }),

    reorder: adminProcedure
      .input(z.object({
        items: z.array(z.object({
          id: z.number(),
          displayOrder: z.number(),
        })),
      }))
      .mutation(async ({ input }) => {
        // Update display order for each product
        for (const item of input.items) {
          await db.updateProductDisplayOrder(item.id, item.displayOrder);
        }
        return { success: true };
      }),
  }),

  // Media Library endpoints
  mediaLibrary: router({    getAllMedia: adminProcedure.query(async () => {
      return await db.getAllMediaLibraryItems();
    }),

    uploadToLibrary: adminProcedure
      .input(z.object({
        fileName: z.string(),
        fileData: z.string(),
        contentType: z.string(),
        size: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const base64Data = input.fileData.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(7);
        const ext = input.fileName.split('.').pop();
        const fileKey = `media-library/${timestamp}-${randomStr}.${ext}`;
        
        const { url } = await storagePut(fileKey, buffer, input.contentType);
        
        await db.createMediaLibraryItem({
          url,
          filename: input.fileName,
          contentType: input.contentType,
          size: input.size,
          uploadedBy: ctx.user.id,
        });
        
        return { url };
      }),

    deleteFromLibrary: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteMediaLibraryItem(input.id);
        return { success: true };
      }),
  }),

  // Customer endpoints
  customers: router({
    create: publicProcedure
      .input(z.object({
        email: z.string().email(),
        name: z.string(),
        phone: z.string().optional(),
        emailMarketingOptIn: z.boolean(),
        referralSource: z.string().optional(),
        referralSourceOther: z.string().optional(),
        userId: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const result = await db.createCustomer({
          ...input,
          phone: input.phone || null,
          referralSource: input.referralSource || null,
          referralSourceOther: input.referralSourceOther || null,
          userId: input.userId || null,
        });
        return { success: true, customerId: result[0].insertId };
      }),

    getByEmail: publicProcedure
      .input(z.object({ email: z.string().email() }))
      .query(async ({ input }) => {
        return await db.getCustomerByEmail(input.email);
      }),

    updateMarketingPreference: publicProcedure
      .input(z.object({
        customerId: z.number(),
        optIn: z.boolean(),
      }))
      .mutation(async ({ input }) => {
        await db.updateCustomerMarketingPreference(input.customerId, input.optIn);
        return { success: true };
      }),

    // Admin only
    getAll: adminProcedure.query(async () => {
      return await db.getAllCustomers();
    }),
    
    update: adminProcedure
      .input(z.object({
        customerId: z.number(),
        name: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        billingAddress1: z.string().optional(),
        billingAddress2: z.string().optional(),
        billingCity: z.string().optional(),
        billingState: z.string().optional(),
        billingZip: z.string().optional(),
        billingCountry: z.string().optional(),
        shippingAddress1: z.string().optional(),
        shippingAddress2: z.string().optional(),
        shippingCity: z.string().optional(),
        shippingState: z.string().optional(),
        shippingZip: z.string().optional(),
        shippingCountry: z.string().optional(),
        emailMarketingOptIn: z.boolean().optional(),
        referralSource: z.string().optional(),
        referralSourceOther: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { customerId, ...updateData } = input;
        await db.updateCustomer(customerId, updateData);
        return { success: true };
      }),
    
    delete: adminProcedure
      .input(z.object({ customerId: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteCustomer(input.customerId);
        return { success: true };
      }),
    
    bulkDelete: adminProcedure
      .input(z.object({ customerIds: z.array(z.number()) }))
      .mutation(async ({ input }) => {
        const result = await db.bulkDeleteCustomers(input.customerIds);
        return { success: true, count: result.count };
      }),
  }),

  // Order endpoints
  orders: router({
    processPayment: publicProcedure
      .input(z.object({
        paymentToken: z.string(),
        customerEmail: z.string(),
        customerName: z.string(),
        customerPhone: z.string(),
        shippingAddress: z.string(),
        items: z.array(z.object({
          productId: z.number(),
          productName: z.string(),
          productPrice: z.number(),
          quantity: z.number(),
        })),
        subtotal: z.number(),
        shipping: z.number(),
        tax: z.number(),
        promoCode: z.string().optional(),
        promoDiscount: z.number().optional(),
        total: z.number(),
        hearAboutUs: z.string(),
        emailMarketingOptIn: z.boolean(),
        shippingCarrier: z.string(),
        shippingService: z.string(),
        shippingGuaranteed: z.boolean(),
        estimatedDeliveryDays: z.number().optional(),
        signatureRequired: z.boolean(),
        insurancePurchased: z.boolean(),
        insuranceAmount: z.number(),
        insuranceCost: z.number(),
        taxId: z.string().optional(),
        // Tracking fields
        utmSource: z.string().optional(),
        utmMedium: z.string().optional(),
        utmCampaign: z.string().optional(),
        utmTerm: z.string().optional(),
        utmContent: z.string().optional(),
        referrer: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { processSquarePayment } = await import("./square-payment");
        const { nanoid } = await import("nanoid");
        
        // Process Square payment first
        const paymentResult = await processSquarePayment({
          sourceId: input.paymentToken,
          amountMoney: {
            amount: Math.round(input.total * 100), // Convert to cents
            currency: "USD",
          },
          idempotencyKey: nanoid(),
        });

        if (!paymentResult.success) {
          throw new Error(paymentResult.error || "Payment failed");
        }

        const orderNumber = `SR-${Date.now()}-${nanoid(6)}`;
        const squarePaymentId = paymentResult.payment?.id || "";
        
        // Check for fraud risk and payment holds - notify admin if flagged
        if (paymentResult.payment) {
          const { checkPaymentAndNotify } = await import("./square-payment");
          const riskCheck = await checkPaymentAndNotify(
            paymentResult.payment,
            orderNumber,
            input.customerEmail
          );
          
          if (riskCheck.hasRisk || riskCheck.isHeld) {
            console.log(`[PAYMENT ALERT] Order ${orderNumber}: Risk=${riskCheck.riskLevel || 'none'}, Held=${riskCheck.isHeld}`);
          }
        }
        
        // Create or get customer
        let customer = await db.getCustomerByEmail(input.customerEmail);
        if (!customer) {
          const customerResult = await db.createCustomer({
            email: input.customerEmail,
            name: input.customerName,
            phone: input.customerPhone,
            emailMarketingOptIn: input.emailMarketingOptIn,
            referralSource: input.hearAboutUs,
          });
          const customerId = customerResult[0].insertId;
          customer = await db.getCustomerByEmail(input.customerEmail);
        } else if (customer.isImported && !customer.convertedAt) {
          // Mark imported customer as converted when they make a purchase
          await db.markCustomerConverted(customer.id);
        }
        
        const orderResult = await db.createOrder({
          orderNumber,
          customerId: customer!.id,
          userId: null,
          status: "processing",
          subtotal: input.subtotal.toString(),
          shippingCost: input.shipping.toString(),
          tax: input.tax.toString(),
          total: input.total.toString(),
          shippingMethod: input.shippingService,
          shippingName: input.customerName,
          shippingAddress1: input.shippingAddress,
          shippingAddress2: null,
          shippingCity: "",
          shippingState: "",
          shippingZip: "",
          shippingCountry: "USA",
          squarePaymentId,
          paymentStatus: "paid",
          shippingService: input.shippingService,
          shippingServiceType: input.shippingCarrier,
          deliveryGuaranteed: input.shippingGuaranteed,
          estimatedDeliveryDays: input.estimatedDeliveryDays || null,
          signatureRequired: input.signatureRequired,
          insurancePurchased: input.insurancePurchased,
          insuranceAmount: input.insuranceAmount.toString(),
          insuranceCost: input.insuranceCost.toString(),
          taxId: input.taxId || null,
          utmSource: input.utmSource || null,
          utmMedium: input.utmMedium || null,
          utmCampaign: input.utmCampaign || null,
          utmTerm: input.utmTerm || null,
          utmContent: input.utmContent || null,
          referrer: input.referrer || null,
        });

        const orderId = orderResult[0].insertId;

        // Create order items
        for (const item of input.items) {
          await db.createOrderItem({
            orderId,
            productId: item.productId,
            productName: item.productName,
            productPrice: item.productPrice.toString(),
            quantity: item.quantity,
            subtotal: (item.productPrice * item.quantity).toString(),
          });
        }

        // Mark review discount as used if applicable
        if (input.promoCode && input.promoCode.toUpperCase().startsWith('REVIEW')) {
          await db.markReviewDiscountUsed(customer!.id);
        }
        
        // Get order details for Veeqo
        const order = await db.getOrderById(orderId);
        const orderItems = await db.getOrderItems(orderId);

        // Send order to Veeqo for fulfillment
        try {
          const { createOrderInVeeqo } = await import("./veeqo");
          const veeqoOrder = await createOrderInVeeqo(order, orderItems);
          
          if (veeqoOrder) {
            console.log(`Order ${orderNumber} successfully sent to Veeqo (ID: ${veeqoOrder.id})`);
            // Optionally store Veeqo order ID in database for future reference
          } else {
            console.error(`Failed to send order ${orderNumber} to Veeqo`);
          }
        } catch (error) {
          console.error(`Error sending order ${orderNumber} to Veeqo:`, error);
          // Don't fail the order if Veeqo submission fails - log and continue
        }

        // Send email notifications
        await sendOrderConfirmationEmail({
          customerEmail: input.customerEmail,
          customerName: input.customerName,
          orderNumber,
          items: input.items.map(item => ({
            productName: item.productName,
            quantity: item.quantity,
            price: item.productPrice
          })),
          subtotal: input.subtotal,
          shipping: input.shipping,
          tax: input.tax,
          total: input.total,
          shippingAddress: input.shippingAddress
        });

        await sendAdminOrderNotification({
          orderNumber,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          total: input.total,
          items: input.items.map(item => ({
            productName: item.productName,
            quantity: item.quantity,
            price: item.productPrice
          })),
          hearAboutUs: input.hearAboutUs,
          shippingAddress: input.shippingAddress
        });

        return { success: true, orderNumber, orderId, paymentId: squarePaymentId };
      }),

    create: publicProcedure
      .input(z.object({
        customerEmail: z.string(),
        customerName: z.string(),
        customerPhone: z.string(),
        shippingAddress: z.string(),
        items: z.array(z.object({
          productId: z.number(),
          productName: z.string(),
          productPrice: z.number(),
          quantity: z.number(),
        })),
        subtotal: z.number(),
        shipping: z.number(),
        tax: z.number(),
        promoCode: z.string().optional(),
        promoDiscount: z.number().optional(),
        total: z.number(),
        hearAboutUs: z.string(),
        emailMarketingOptIn: z.boolean(),
        shippingCarrier: z.string(),
        shippingService: z.string(),
        shippingGuaranteed: z.boolean(),
        estimatedDeliveryDays: z.number().optional(),
        signatureRequired: z.boolean(),
        insurancePurchased: z.boolean(),
        insuranceAmount: z.number(),
        insuranceCost: z.number(),
        taxId: z.string().optional(),
        // Tracking fields
        utmSource: z.string().optional(),
        utmMedium: z.string().optional(),
        utmCampaign: z.string().optional(),
        utmTerm: z.string().optional(),
        utmContent: z.string().optional(),
        referrer: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const orderNumber = `SR-${Date.now()}-${nanoid(6)}`;
        
        // Create or get customer
        let customer = await db.getCustomerByEmail(input.customerEmail);
        if (!customer) {
          const customerResult = await db.createCustomer({
            email: input.customerEmail,
            name: input.customerName,
            phone: input.customerPhone,
            emailMarketingOptIn: input.emailMarketingOptIn,
            referralSource: input.hearAboutUs,
          });
          const customerId = customerResult[0].insertId;
          customer = await db.getCustomerByEmail(input.customerEmail);
        } else if (customer.isImported && !customer.convertedAt) {
          // Mark imported customer as converted when they make a purchase
          await db.markCustomerConverted(customer.id);
        }
        
        const orderResult = await db.createOrder({
          orderNumber,
          customerId: customer!.id,
          userId: null,
          status: "pending",
          subtotal: input.subtotal.toString(),
          shippingCost: input.shipping.toString(),
          tax: input.tax.toString(),
          total: input.total.toString(),
          shippingMethod: "Ground",
          shippingName: input.customerName,
          shippingAddress1: input.shippingAddress,
          shippingAddress2: null,
          shippingCity: "",
          shippingState: "",
          shippingZip: "",
          shippingCountry: "USA",
          squarePaymentId: "",
          paymentStatus: "pending",
          utmSource: input.utmSource || null,
          utmMedium: input.utmMedium || null,
          utmCampaign: input.utmCampaign || null,
          utmTerm: input.utmTerm || null,
          utmContent: input.utmContent || null,
          referrer: input.referrer || null,
        });

        const orderId = orderResult[0].insertId;

        // Create order items
        for (const item of input.items) {
          await db.createOrderItem({
            orderId,
            productId: item.productId,
            productName: item.productName,
            productPrice: item.productPrice.toString(),
            quantity: item.quantity,
            subtotal: (item.productPrice * item.quantity).toString(),
          });
        }

        // Mark review discount as used if applicable
        if (input.promoCode && input.promoCode.toUpperCase().startsWith('REVIEW')) {
          await db.markReviewDiscountUsed(customer!.id);
        }
        
        // Get order details for Veeqo
        const order = await db.getOrderById(orderId);
        const orderItems = await db.getOrderItems(orderId);

        // Send order to Veeqo for fulfillment
        try {
          const { createOrderInVeeqo } = await import("./veeqo");
          const veeqoOrder = await createOrderInVeeqo(order, orderItems);
          
          if (veeqoOrder) {
            console.log(`Order ${orderNumber} successfully sent to Veeqo (ID: ${veeqoOrder.id})`);
            // Optionally store Veeqo order ID in database for future reference
          } else {
            console.error(`Failed to send order ${orderNumber} to Veeqo`);
          }
        } catch (error) {
          console.error(`Error sending order ${orderNumber} to Veeqo:`, error);
          // Don't fail the order if Veeqo submission fails - log and continue
        }

        // Send email notifications
        await sendOrderConfirmationEmail({
          customerEmail: input.customerEmail,
          customerName: input.customerName,
          orderNumber,
          items: input.items.map(item => ({
            productName: item.productName,
            quantity: item.quantity,
            price: item.productPrice
          })),
          subtotal: input.subtotal,
          shipping: input.shipping,
          tax: input.tax,
          total: input.total,
          shippingAddress: input.shippingAddress
        });

        await sendAdminOrderNotification({
          orderNumber,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          total: input.total,
          items: input.items.map(item => ({
            productName: item.productName,
            quantity: item.quantity,
            price: item.productPrice
          })),
          hearAboutUs: input.hearAboutUs,
          shippingAddress: input.shippingAddress
        });

        return { success: true, orderNumber, orderId };
      }),

    getByOrderNumber: publicProcedure
      .input(z.object({ orderNumber: z.string() }))
      .query(async ({ input }) => {
        const order = await db.getOrderByOrderNumber(input.orderNumber);
        if (!order) return null;
        
        const items = await db.getOrderItems(order.id);
        return { ...order, items };
      }),

    getByUser: protectedProcedure.query(async ({ ctx }) => {
      return await db.getOrdersByUserId(ctx.user.id);
    }),

    getOrderItems: publicProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrderItems(input.orderId);
      }),

    getByCustomer: publicProcedure
      .input(z.object({ customerId: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrdersByCustomerId(input.customerId);
      }),
    
    // Public endpoint to get tracking packages for an order (customer-facing)
    getOrderTrackingPackages: publicProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrderTrackingPackages(input.orderId);
      }),

    // Admin only
    getAll: adminProcedure.query(async () => {
      return await db.getAllOrders();
    }),

    getById: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrderById(input.orderId);
      }),

    updateTracking: adminProcedure
      .input(z.object({
        orderId: z.number(),
        trackingNumber: z.string(),
        trackingCarrier: z.string(),
      }))
      .mutation(async ({ input }) => {
        await db.updateOrderTracking(input.orderId, input.trackingNumber, input.trackingCarrier);
        
        // Get order details to send email
        const order = await db.getOrderById(input.orderId);
        if (order) {
          const customer = await db.getCustomerByEmail(order.shippingName); // Using shippingName as fallback
          if (customer) {
            await sendShippingUpdateEmail({
              customerEmail: customer.email,
              customerName: order.shippingName,
              orderNumber: order.orderNumber,
              trackingNumber: input.trackingNumber,
              trackingCarrier: input.trackingCarrier
            });
          }
        }
        
        return { success: true };
      }),

    updateStatus: adminProcedure
      .input(z.object({
        orderId: z.number(),
        status: z.enum(["pending", "processing", "shipped", "delivered", "cancelled"]),
      }))
      .mutation(async ({ input }) => {
        await db.updateOrderStatus(input.orderId, input.status);
        return { success: true };
      }),
    
    // Multi-package tracking endpoints
    getTrackingPackages: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrderTrackingPackages(input.orderId);
      }),
    
    addTrackingPackage: adminProcedure
      .input(z.object({
        orderId: z.number(),
        trackingNumber: z.string().min(1),
        trackingCarrier: z.string().min(1),
        weight: z.number().optional(),
        length: z.number().optional(),
        width: z.number().optional(),
        height: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { orderId, trackingNumber, trackingCarrier, ...dimensions } = input;
        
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
        
        const { insertId } = await db.addOrderTrackingPackage({
          orderId,
          trackingNumber,
          trackingCarrier,
          trackingUrl,
          status: 'shipped',
          shippedAt: new Date(),
          ...dimensions,
        });
        
        // Update order status to shipped if not already
        const order = await db.getOrderById(orderId);
        if (order && order.status !== 'shipped' && order.status !== 'delivered') {
          await db.updateOrderStatus(orderId, 'shipped');
        }
        
        return { id: insertId, success: true };
      }),
    
    updateTrackingPackage: adminProcedure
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
        
        await db.updateOrderTrackingPackage(id, data as any);
        return { success: true };
      }),
    
    // Void a tracking package (soft delete) and request refund
    voidTrackingPackage: adminProcedure
      .input(z.object({ 
        id: z.number(),
        reason: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const pkg = await db.getOrderTrackingPackageById(input.id);
        if (!pkg) {
          throw new Error("Tracking package not found");
        }
        
        // Mark as voided and request refund
        await db.updateOrderTrackingPackage(input.id, {
          isVoided: true,
          voidedAt: new Date(),
          voidReason: input.reason || "Label voided by admin",
          refundRequested: true,
          refundRequestedAt: new Date(),
          refundAmount: pkg.labelCost ? parseFloat(pkg.labelCost as string) : null,
          refundStatus: "pending",
        } as any);
        
        return { success: true };
      }),
    
    // Void a label and add replacement tracking in one operation
    voidAndReplaceTrackingPackage: adminProcedure
      .input(z.object({ 
        id: z.number(), // ID of package to void
        voidReason: z.string().optional(),
        newTrackingNumber: z.string().min(1),
        newTrackingCarrier: z.enum(['UPS', 'USPS', 'FEDEX', 'DHL']), // Admin selects carrier
      }))
      .mutation(async ({ input }) => {
        const { sendLabelReplacementEmail } = await import("./order-emails");
        
        const pkg = await db.getOrderTrackingPackageById(input.id);
        if (!pkg) {
          throw new Error("Tracking package not found");
        }
        
        const order = await db.getOrderById(pkg.orderId);
        if (!order) {
          throw new Error("Order not found");
        }
        
        // Get customer info
        const customer = await db.getCustomerById(order.customerId);
        if (!customer) {
          throw new Error("Customer not found");
        }
        
        // Void the old package
        await db.updateOrderTrackingPackage(input.id, {
          isVoided: true,
          voidedAt: new Date(),
          voidReason: input.voidReason || "Label replaced",
          refundRequested: true,
          refundRequestedAt: new Date(),
          refundAmount: pkg.labelCost ? parseFloat(pkg.labelCost as string) : null,
          refundStatus: "pending",
        } as any);
        
        // Generate tracking URL for new package (admin-selected carrier)
        const carrier = input.newTrackingCarrier;
        let trackingUrl = '';
        switch (carrier) {
          case 'UPS':
            trackingUrl = `https://www.ups.com/track?tracknum=${input.newTrackingNumber}`;
            break;
          case 'USPS':
            trackingUrl = `https://tools.usps.com/go/TrackConfirmAction?tLabels=${input.newTrackingNumber}`;
            break;
          case 'FEDEX':
            trackingUrl = `https://www.fedex.com/fedextrack/?trknbr=${input.newTrackingNumber}`;
            break;
          case 'DHL':
            trackingUrl = `https://www.dhl.com/en/express/tracking.html?AWB=${input.newTrackingNumber}`;
            break;
        }
        
        // Add new tracking package
        const { insertId } = await db.addOrderTrackingPackage({
          orderId: pkg.orderId,
          trackingNumber: input.newTrackingNumber,
          trackingCarrier: carrier,
          trackingUrl,
          status: 'shipped',
          shippedAt: new Date(),
        });
        
        // Link the voided package to its replacement
        await db.updateOrderTrackingPackage(input.id, {
          replacedByPackageId: insertId,
        } as any);
        
        // Send label replacement email to customer
        try {
          await sendLabelReplacementEmail({
            customerEmail: customer.email,
            customerName: customer.name,
            orderNumber: order.orderNumber,
            oldTrackingNumber: pkg.trackingNumber || '',
            newTrackingNumber: input.newTrackingNumber,
            trackingCarrier: carrier,
            trackingUrl,
          });
        } catch (emailError) {
          console.error('Failed to send label replacement email:', emailError);
          // Don't fail the operation if email fails
        }
        
        return { success: true, newPackageId: insertId };
      }),
    
    markItemShipped: adminProcedure
      .input(z.object({ 
        orderItemId: z.number(),
        trackingNumber: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await db.markOrderItemShipped(input.orderItemId, input.trackingNumber);
        return { success: true };
      }),
    
    cancelLineItem: adminProcedure
      .input(z.object({ 
        orderItemId: z.number(),
        reason: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { issueSquareRefund } = await import("./_core/squareRefund");
        const { sendCancellationEmail } = await import("./order-emails");
        
        // Get order item details
        const orderItem = await db.getOrderItemById(input.orderItemId);
        if (!orderItem) {
          throw new Error("Order item not found");
        }
        
        // Get order details
        const order = await db.getOrderById(orderItem.orderId);
        if (!order) {
          throw new Error("Order not found");
        }
        
        // Calculate refund amount (item subtotal + proportional tax + proportional shipping)
        const orderTotal = parseFloat(order.total);
        const itemSubtotal = parseFloat(orderItem.subtotal);
        const orderSubtotal = parseFloat(order.subtotal);
        const proportionalTax = (itemSubtotal / orderSubtotal) * parseFloat(order.tax);
        const proportionalShipping = (itemSubtotal / orderSubtotal) * parseFloat(order.shippingCost);
        const refundAmount = itemSubtotal + proportionalTax + proportionalShipping;
        
        let refundId = null;
        
        // Issue refund if order was paid
        if (order.squarePaymentId && order.paymentStatus === "paid") {
          const refundResult = await issueSquareRefund(
            order.squarePaymentId,
            Math.round(refundAmount * 100), // Convert to cents
            `Line item cancellation: ${orderItem.productName}`
          );
          refundId = refundResult.refundId;
        }
        
        // Mark item as cancelled
        await db.cancelOrderItem(input.orderItemId, input.reason, refundAmount, refundId);
        
        // Check if all items are cancelled - if so, cancel the entire order
        const allItems = await db.getOrderItems(order.id);
        const allCancelled = allItems.every(item => 
          item.id === input.orderItemId || item.cancelled
        );
        
        if (allCancelled) {
          await db.updateOrderStatus(order.id, "cancelled");
        }
        
        // Send email notification
        const customer = await db.getCustomerById(order.customerId);
        if (customer) {
          await sendCancellationEmail({
            customerEmail: customer.email,
            customerName: customer.name,
            orderNumber: order.orderNumber,
            cancelledItems: [{
              productName: orderItem.productName,
              quantity: orderItem.quantity,
              price: parseFloat(orderItem.productPrice),
            }],
            refundAmount,
            reason: input.reason,
          });
        }
        
        return { success: true, refundAmount, refundId };
      }),
    
    cancelOrder: adminProcedure
      .input(z.object({ 
        orderId: z.number(),
        reason: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { issueSquareRefund } = await import("./_core/squareRefund");
        const { sendCancellationEmail } = await import("./order-emails");
        
        // Get order details
        const order = await db.getOrderById(input.orderId);
        if (!order) {
          throw new Error("Order not found");
        }
        
        const refundAmount = parseFloat(order.total);
        let refundId = null;
        
        // Issue full refund if order was paid
        if (order.squarePaymentId && order.paymentStatus === "paid") {
          const refundResult = await issueSquareRefund(
            order.squarePaymentId,
            Math.round(refundAmount * 100), // Convert to cents
            `Full order cancellation: ${order.orderNumber}`
          );
          refundId = refundResult.refundId;
        }
        
        // Update order status and refund info
        await db.cancelOrder(input.orderId, input.reason, refundAmount, refundId);
        
        // Mark all order items as cancelled
        const orderItems = await db.getOrderItems(input.orderId);
        for (const item of orderItems) {
          if (!item.cancelled) {
            const itemRefund = parseFloat(item.subtotal);
            await db.cancelOrderItem(item.id, input.reason, itemRefund, null);
          }
        }
        
        // Send email notification
        const customer = await db.getCustomerById(order.customerId);
        if (customer) {
          await sendCancellationEmail({
            customerEmail: customer.email,
            customerName: customer.name,
            orderNumber: order.orderNumber,
            cancelledItems: orderItems.map(item => ({
              productName: item.productName,
              quantity: item.quantity,
              price: parseFloat(item.price),
            })),
            refundAmount,
            reason: input.reason,
          });
        }
        
        return { success: true, refundAmount, refundId };
      }),
    
    delete: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteOrder(input.orderId);
        return { success: true };
      }),

    generateInvoice: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .mutation(async ({ input }) => {
        const { generateInvoice } = await import("./invoiceGenerator");
        
        // Get order details
        const order = await db.getOrderById(input.orderId);
        if (!order) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
        }
        
        // Get customer details
        const customer = await db.getCustomerById(order.customerId);
        if (!customer) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Customer not found' });
        }
        
        // Get order items
        const items = await db.getOrderItems(order.id);
        
        // Generate PDF
        const pdfBuffer = await generateInvoice({ order, customer, items });
        
        // Upload to S3
        const fileKey = `invoices/${order.orderNumber}-invoice-${Date.now()}.pdf`;
        const { url } = await storagePut(fileKey, pdfBuffer, "application/pdf");
        
        return { success: true, url };
      }),

    generatePackingSlip: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .mutation(async ({ input }) => {
        const { generatePackingSlip } = await import("./packingSlipGenerator");
        
        // Get order details
        const order = await db.getOrderById(input.orderId);
        if (!order) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
        }
        
        // Get customer details
        const customer = await db.getCustomerById(order.customerId);
        if (!customer) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Customer not found' });
        }
        
        // Get order items
        const items = await db.getOrderItems(order.id);
        
        // Generate PDF
        const pdfBuffer = await generatePackingSlip({ order, customer, items });
        
        // Upload to S3
        const fileKey = `packing-slips/${order.orderNumber}-packing-slip-${Date.now()}.pdf`;
        const { url } = await storagePut(fileKey, pdfBuffer, "application/pdf");
        
        return { success: true, url };
      }),

    emailInvoice: adminProcedure
      .input(z.object({ 
        orderId: z.number(),
        includePackingSlip: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { generateInvoice } = await import("./invoiceGenerator");
        const { generatePackingSlip } = await import("./packingSlipGenerator");
        const { sendEmail } = await import("./smtp-email");
        
        // Get order details
        const order = await db.getOrderById(input.orderId);
        if (!order) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
        }
        
        // Get customer details
        const customer = await db.getCustomerById(order.customerId);
        if (!customer) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Customer not found' });
        }
        
        // Get order items
        const items = await db.getOrderItems(order.id);
        
        // Generate invoice PDF
        const invoiceBuffer = await generateInvoice({ order, customer, items });
        const invoiceKey = `invoices/${order.orderNumber}-invoice-${Date.now()}.pdf`;
        const { url: invoiceUrl } = await storagePut(invoiceKey, invoiceBuffer, "application/pdf");
        
        const attachments: Array<{ filename: string; href: string }> = [
          { filename: `Invoice-${order.orderNumber}.pdf`, href: invoiceUrl }
        ];
        
        // Generate packing slip if requested
        let packingSlipUrl = null;
        if (input.includePackingSlip) {
          const packingSlipBuffer = await generatePackingSlip({ order, customer, items });
          const packingSlipKey = `packing-slips/${order.orderNumber}-packing-slip-${Date.now()}.pdf`;
          const result = await storagePut(packingSlipKey, packingSlipBuffer, "application/pdf");
          packingSlipUrl = result.url;
          attachments.push({ filename: `Packing-Slip-${order.orderNumber}.pdf`, href: packingSlipUrl });
        }
        
        // Send email
        await sendEmail({
          to: customer.email,
          subject: `Invoice for Order ${order.orderNumber}`,
          html: `
            <h2>Thank you for your order!</h2>
            <p>Dear ${customer.name},</p>
            <p>Please find attached your invoice${input.includePackingSlip ? ' and packing slip' : ''} for order <strong>${order.orderNumber}</strong>.</p>
            ${order.trackingNumber ? `
              <p><strong>Tracking Information:</strong><br>
              Carrier: ${order.trackingCarrier || 'N/A'}<br>
              Tracking Number: ${order.trackingNumber}</p>
            ` : ''}
            <p>If you have any questions, please don't hesitate to contact us.</p>
            <p>Best regards,<br>
            Sports Radar Ltd<br>
            ${COMPANY_INFO.phone}<br>
            ${COMPANY_INFO.emails.info}</p>
          `,
          attachments,
        });
        
        return { success: true, invoiceUrl, packingSlipUrl };
      }),

    sendDeliveryNotification: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .mutation(async ({ input }) => {
        const { generateDeliveryNotificationEmail } = await import("./email-templates/deliveryNotification");
        const { sendEmail } = await import("./smtp-email");
        
        // Get order details
        const order = await db.getOrderById(input.orderId);
        if (!order) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
        }
        
        // Get customer details
        const customer = await db.getCustomerById(order.customerId);
        if (!customer) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Customer not found' });
        }
        
        if (!order.trackingNumber || !order.trackingCarrier) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Order does not have tracking information' });
        }
        
        if (!order.deliveredAt) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Order is not marked as delivered' });
        }
        
        // Generate email HTML
        const emailHtml = generateDeliveryNotificationEmail({
          customerName: customer.name,
          orderNumber: order.orderNumber,
          trackingNumber: order.trackingNumber,
          trackingCarrier: order.trackingCarrier,
          deliveredDate: order.deliveredAt.toLocaleDateString(),
          orderUrl: `${process.env.VITE_APP_URL || 'https://sportsradarltd.com'}/account/orders/${order.id}`,
        });
        
        // Send email
        await sendEmail({
          to: customer.email,
          subject: `Your Order ${order.orderNumber} Has Been Delivered`,
          html: emailHtml,
        });
        
        return { success: true };
      }),

    checkDeliveryStatus: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .mutation(async ({ input }) => {
        const { checkTrackingStatus } = await import("./trackingChecker");
        
        // Get order details
        const order = await db.getOrderById(input.orderId);
        if (!order) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
        }
        
        if (!order.trackingNumber || !order.trackingCarrier) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Order does not have tracking information' });
        }
        
        // Check tracking status
        const trackingStatus = await checkTrackingStatus(order.trackingNumber, order.trackingCarrier);
        
        // If delivered, update order and send notification
        if (trackingStatus.delivered && trackingStatus.deliveredDate) {
          await db.markOrderDelivered(order.id, trackingStatus.deliveredDate);
          
          // Send delivery notification email
          const { generateDeliveryNotificationEmail } = await import("./email-templates/deliveryNotification");
          const { sendEmail } = await import("./smtp-email");
          
          const customer = await db.getCustomerById(order.customerId);
          if (customer) {
            const emailHtml = generateDeliveryNotificationEmail({
              customerName: customer.name,
              orderNumber: order.orderNumber,
              trackingNumber: order.trackingNumber,
              trackingCarrier: order.trackingCarrier,
              deliveredDate: trackingStatus.deliveredDate.toLocaleDateString(),
              orderUrl: `${process.env.VITE_APP_URL || 'https://sportsradarltd.com'}/account/orders/${order.id}`,
            });
            
            await sendEmail({
              to: customer.email,
              subject: `Your Order ${order.orderNumber} Has Been Delivered`,
              html: emailHtml,
            });
          }
        }
        
        return {
          success: true,
          delivered: trackingStatus.delivered,
          deliveredDate: trackingStatus.deliveredDate,
          status: trackingStatus.status,
        };
      }),
  }),

  // Sale prices
  sales: router({
    getActiveForProduct: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        return await db.getActiveSalePrice(input.productId);
      }),

    create: adminProcedure
      .input(z.object({
        productId: z.number(),
        salePrice: z.number(),
        startDate: z.date(),
        endDate: z.date(),
      }))
      .mutation(async ({ input }) => {
        await db.createSalePrice({
          ...input,
          salePrice: input.salePrice.toString(),
          active: true,
        });
        return { success: true };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        salePrice: z.number().optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        active: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const updateData: any = { ...data };
        if (updateData.salePrice) updateData.salePrice = updateData.salePrice.toString();
        
        await db.updateSalePrice(id, updateData);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteSalePrice(input.id);
        return { success: true };
      }),
  }),

  // Product reviews
  reviews: router({
    getByProduct: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        const reviews = await reviewsDb.getApprovedReviewsByProduct(input.productId);
        return reviews.map(r => ({
          ...r,
          media: r.media ? JSON.parse(r.media) : []
        }));
      }),

    getAverageRating: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        return await reviewsDb.getAverageRating(input.productId);
      }),

    getForHome: publicProcedure
      .query(async () => {
        const reviewsDb = await import('./reviews-db');
        const reviews = await reviewsDb.getReviewsForHome();
        return reviews.map(r => ({
          ...r,
          media: r.media ? JSON.parse(r.media) : []
        }));
      }),

    getApproved: publicProcedure
      .query(async () => {
        const reviewsDb = await import('./reviews-db');
        const reviews = await reviewsDb.getAllApprovedReviews();
        return reviews.map(r => ({
          ...r,
          media: r.media ? JSON.parse(r.media) : [],
          displayLocations: r.displayLocations ? JSON.parse(r.displayLocations) : []
        }));
      }),

    // Admin creates a manual review (auto-approved)
    createManual: adminProcedure
      .input(z.object({
        productId: z.string(),
        rating: z.number().min(1).max(5),
        title: z.string(),
        comment: z.string(),
        reviewerName: z.string(),
        reviewerEmail: z.string().email().optional(),
      }))
      .mutation(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        
        // Find product by productId string
        const product = await db.getProductByProductId(input.productId);
        if (!product) {
          throw new Error('Product not found');
        }
        
        const result = await reviewsDb.createReview({
          productId: product.id,
          rating: input.rating,
          title: input.title,
          comment: input.comment,
          reviewerName: input.reviewerName,
          reviewerEmail: input.reviewerEmail || null,
          media: null,
          approved: true, // Auto-approve manual reviews
          verifiedPurchase: false,
          helpful: 0,
          captionCertification: null,
          audienceSetting: null,
          ageRestriction: 'none',
        });
        return { success: true, reviewId: result };
      }),

    submit: publicProcedure
      .input(z.object({
        productId: z.number(),
        rating: z.number().min(1).max(5),
        title: z.string(),
        comment: z.string(),
        reviewerName: z.string(),
        reviewerEmail: z.string().email(),
        media: z.array(z.string()).optional(),
        captionCertification: z.boolean().nullable().optional(),
        audienceSetting: z.enum(['made_for_kids', 'not_made_for_kids']).nullable().optional(),
        ageRestriction: z.enum(['none', 'age_18_plus']).optional(),
      }))
      .mutation(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        
        // Check if customer has purchased this product
        let verifiedPurchase = false;
        try {
          const customer = await db.getCustomerByEmail(input.reviewerEmail);
          if (customer) {
            // Check if customer has any orders with this product
            const orders = await db.getOrdersByCustomerId(customer.id);
            for (const order of orders) {
              const orderItems = await db.getOrderItems(order.id);
              const hasPurchased = orderItems.some(item => item.productId === input.productId);
              if (hasPurchased) {
                verifiedPurchase = true;
                break;
              }
            }
          }
        } catch (error) {
          console.error('[reviews.submit] Error checking verified purchase:', error);
          // Continue with verifiedPurchase = false
        }
        
        const result = await reviewsDb.createReview({
          productId: input.productId,
          rating: input.rating,
          title: input.title,
          comment: input.comment,
          reviewerName: input.reviewerName,
          reviewerEmail: input.reviewerEmail,
          media: input.media ? JSON.stringify(input.media) : null,
          approved: false,
          verifiedPurchase,
          helpful: 0,
          captionCertification: input.captionCertification ?? null,
          audienceSetting: input.audienceSetting ?? null,
          ageRestriction: input.ageRestriction ?? 'none',
        });
        
        // Send admin notification via email
        const { sendEmail } = await import('./smtp-email');
        const reviewId = result[0].insertId;
        const product = await db.getProductById(input.productId);
        
        await sendEmail({
          to: COMPANY_INFO.emails.admin,
          subject: `🌟 New Review: ${input.title} (${input.rating} stars)`,
          html: `
            <h2>New Product Review Submitted</h2>
            <p><strong>Product:</strong> ${product?.name || `#${input.productId}`}</p>
            <p><strong>Rating:</strong> ${'⭐'.repeat(input.rating)} (${input.rating}/5)</p>
            <p><strong>Reviewer:</strong> ${input.reviewerName}</p>
            <p><strong>Title:</strong> ${input.title}</p>
            <p><strong>Comment:</strong></p>
            <blockquote style="border-left: 3px solid #ddd; padding-left: 15px; color: #555;">${input.comment}</blockquote>
            <p style="margin-top: 20px;"><a href="https://www.sportsradarltd.com/admin/reviews" style="background: #1e40af; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Review in Admin Panel</a></p>
          `,
        });
        
        return { success: true, reviewId };
      }),

    approve: publicProcedure
      .input(z.object({ 
        reviewId: z.number(),
        youtubePrivacy: z.enum(['private', 'unlisted', 'public']).optional()
      }))
      .mutation(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        await reviewsDb.approveReview(input.reviewId, input.youtubePrivacy || 'private');
        return { success: true };
      }),

    getPending: adminProcedure.query(async () => {
      const reviewsDb = await import('./reviews-db');
      const reviews = await reviewsDb.getPendingReviews();
      return reviews.map(r => ({
        ...r,
        media: r.media ? JSON.parse(r.media) : [],
        displayLocations: r.displayLocations ? JSON.parse(r.displayLocations) : [],
        videoCaption: r.videoCaption || ''
      }));
    }),

    delete: adminProcedure
      .input(z.object({ reviewId: z.number() }))
      .mutation(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        await reviewsDb.deleteReview(input.reviewId);
        return { success: true };
      }),

    // Get all approved reviews (for admin management)
    getAllApproved: adminProcedure.query(async () => {
      const reviewsDb = await import('./reviews-db');
      const reviews = await reviewsDb.getAllApprovedReviews();
      return reviews.map(r => ({
        ...r,
        media: r.media ? JSON.parse(r.media) : [],
        displayLocations: r.displayLocations ? JSON.parse(r.displayLocations) : []
      }));
    }),

    // Update review settings (featured, priority, verified purchase, etc.)
    updateSettings: adminProcedure
      .input(z.object({
        reviewId: z.number(),
        displayLocations: z.array(z.string()).optional(),
        displayOrder: z.number().optional(),
        isMostHelpful: z.boolean().optional(),
        verifiedPurchase: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          const reviewsDb = await import('./reviews-db');
          const { reviewId, ...data } = input;
          const updateData: any = {};
          
          console.log('[updateSettings] Input:', JSON.stringify(input));
          
          if (data.displayLocations !== undefined) {
            // Ensure we're working with an array
            const locationsArray = Array.isArray(data.displayLocations) 
              ? data.displayLocations 
              : [data.displayLocations];
            updateData.displayLocations = JSON.stringify(locationsArray);
            console.log('[updateSettings] Stringified displayLocations:', updateData.displayLocations);
          }
          if (data.displayOrder !== undefined) {
            updateData.displayOrder = data.displayOrder;
          }
          if (data.isMostHelpful !== undefined) {
            updateData.isMostHelpful = data.isMostHelpful;
          }
          if (data.verifiedPurchase !== undefined) {
            updateData.verifiedPurchase = data.verifiedPurchase;
          }
          
          console.log('[updateSettings] Update data:', JSON.stringify(updateData));
          const result = await reviewsDb.updateReviewSettings(reviewId, updateData);
          console.log('[updateSettings] Result:', JSON.stringify(result));
          
          return { success: true };
        } catch (error) {
          console.error('[updateSettings] Error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update review settings',
          });
        }
      }),

    // Add admin response to review
    addResponse: adminProcedure
      .input(z.object({
        reviewId: z.number(),
        response: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const reviewsDb = await import('./reviews-db');
        await reviewsDb.updateReviewSettings(input.reviewId, {
          adminResponse: input.response,
          adminResponseAt: new Date(),
          adminResponderId: ctx.user.id,
        });
        return { success: true };
      }),

    // Vote review as helpful
    voteHelpful: publicProcedure
      .input(z.object({
        reviewId: z.number(),
        isHelpful: z.boolean(),
      }))
      .mutation(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        await reviewsDb.voteHelpful(input.reviewId, input.isHelpful);
        return { success: true };
      }),

    // Get filtered reviews (for customer filtering)
    getFiltered: publicProcedure
      .input(z.object({
        rating: z.number().optional(),
        productId: z.string().optional(),
        sortBy: z.enum(['date', 'helpful', 'rating']).optional(),
      }))
      .query(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        const reviews = await reviewsDb.getApprovedReviewsWithFilters(input);
        return reviews.map(r => ({
          ...r,
          media: r.media ? JSON.parse(r.media) : [],
          displayLocations: r.displayLocations ? JSON.parse(r.displayLocations) : []
        }));
      }),

    uploadMedia: publicProcedure
      .input(z.object({
        fileName: z.string(),
        fileData: z.string(),
        contentType: z.string(),
      }))
      .mutation(async ({ input }) => {
        // Convert base64 to buffer
        const base64Data = input.fileData.split(',')[1];
        const buffer = Buffer.from(base64Data, 'base64');
        
        // Check if it's a video file
        const isVideo = input.contentType.startsWith('video/');
        
        if (isVideo) {
          // Upload videos to YouTube as Private
          const { uploadVideoToYouTube } = await import('./youtube');
          const { siteSettings } = await import('../drizzle/schema');
          const { eq } = await import('drizzle-orm');
          
          // Get YouTube credentials from database
          const db = await getDb();
          if (!db) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Database not available' });
          
          const clientIdSettings = await db.select().from(siteSettings).where(eq(siteSettings.settingKey, 'youtube_client_id')).limit(1);
          const clientSecretSettings = await db.select().from(siteSettings).where(eq(siteSettings.settingKey, 'youtube_client_secret')).limit(1);
          const accessTokenSettings = await db.select().from(siteSettings).where(eq(siteSettings.settingKey, 'youtube_access_token')).limit(1);
          const refreshTokenSettings = await db.select().from(siteSettings).where(eq(siteSettings.settingKey, 'youtube_refresh_token')).limit(1);
          
          const clientId = clientIdSettings[0]?.settingValue;
          const clientSecret = clientSecretSettings[0]?.settingValue;
          const accessToken = accessTokenSettings[0]?.settingValue;
          const refreshToken = refreshTokenSettings[0]?.settingValue;
          
          if (!clientId || !clientSecret || !accessToken || !refreshToken) {
            throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'YouTube not configured. Please configure YouTube API in admin panel.' });
          }
          
          const credentials = {
            clientId,
            clientSecret,
            redirectUri: 'https://www.sportsradarltd.com/api/youtube/callback',
            accessToken,
            refreshToken,
          };
          
          // Upload to YouTube as Private
          const result = await uploadVideoToYouTube(credentials, buffer, {
            title: `Customer Review Video - ${input.fileName}`,
            description: 'Customer review video for Sports Radar Ltd product',
            tags: ['Sports Radar Ltd', 'customer review'],
            privacyStatus: 'private',
          });
          
          return { url: result.videoUrl, videoId: result.videoId, type: 'youtube' };
        } else {
          // Save images to local public folder
          const fs = await import('fs');
          const path = await import('path');
          
          // Generate unique filename
          const timestamp = Date.now();
          const randomSuffix = Math.random().toString(36).substring(7);
          const ext = input.fileName.split('.').pop();
          const fileName = `${timestamp}-${randomSuffix}.${ext}`;
          
          // Create uploads directory if it doesn't exist
          const uploadsDir = path.join(process.cwd(), 'client', 'public', 'uploads', 'reviews');
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }
          
          // Save file to local filesystem
          const filePath = path.join(uploadsDir, fileName);
          fs.writeFileSync(filePath, buffer);
          
          // Return URL relative to public folder
          const url = `/uploads/reviews/${fileName}`;
          
          return { url, type: 'image' };
        }
      }),

    addMediaToReview: adminProcedure
      .input(z.object({
        reviewId: z.number(),
        mediaUrl: z.string(),
      }))
      .mutation(async ({ input }) => {
        const reviewsDb = await import('./reviews-db');
        await reviewsDb.addMediaToReview(input.reviewId, input.mediaUrl);
        return { success: true };
      }),
  }),

  // Abandoned cart recovery
  abandonedCarts: router({
    getAll: adminProcedure.query(async () => {
      const carts = await db.getAllAbandonedCarts();
      return carts.map(cart => ({
        ...cart,
        cartItems: JSON.parse(cart.cartItems),
      }));
    }),

    sendFollowUpEmail: adminProcedure
      .input(z.object({
        cartId: z.number(),
        emailType: z.enum(["second", "third"]),
      }))
      .mutation(async ({ input }) => {
        const { sendAbandonedCartEmail } = await import("./abandoned-cart");
        const success = await sendAbandonedCartEmail(input.cartId, input.emailType);
        return { success };
      }),
  }),

  // Promo codes
  promoCodes: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllPromoCodes();
    }),

    create: adminProcedure
      .input(z.object({
        code: z.string().min(1).max(50),
        description: z.string().optional(),
        discountType: z.enum(["percentage", "fixed"]),
        discountValue: z.number().positive(),
        minOrderAmount: z.number().optional(),
        maxDiscount: z.number().optional(),
        usageLimit: z.number().optional(),
        validFrom: z.date().optional(),
        validUntil: z.date().optional(),
      }))
      .mutation(async ({ input }) => {
        await db.createPromoCode({
          ...input,
          code: input.code.toUpperCase(), // Always uppercase
          discountValue: input.discountValue.toString(),
          minOrderAmount: input.minOrderAmount?.toString(),
          maxDiscount: input.maxDiscount?.toString(),
          active: true,
          usageCount: 0,
        });
        return { success: true };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        code: z.string().min(1).max(50).optional(),
        description: z.string().optional(),
        discountType: z.enum(["percentage", "fixed"]).optional(),
        discountValue: z.number().positive().optional(),
        minOrderAmount: z.number().optional(),
        maxDiscount: z.number().optional(),
        usageLimit: z.number().optional(),
        active: z.boolean().optional(),
        validFrom: z.date().optional(),
        validUntil: z.date().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const updateData: any = { ...data };
        if (updateData.code) {
          updateData.code = updateData.code.toUpperCase();
        }
        // Convert numbers to strings for decimal fields
        if (updateData.discountValue !== undefined) {
          updateData.discountValue = updateData.discountValue.toString();
        }
        if (updateData.minOrderAmount !== undefined) {
          updateData.minOrderAmount = updateData.minOrderAmount.toString();
        }
        if (updateData.maxDiscount !== undefined) {
          updateData.maxDiscount = updateData.maxDiscount.toString();
        }
        await db.updatePromoCode(id, updateData);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deletePromoCode(input.id);
        return { success: true };
      }),

    validate: publicProcedure
      .input(z.object({
        code: z.string(),
        orderAmount: z.number(),
        customerEmail: z.string().optional(), // For review discount validation
      }))
      .query(async ({ input }) => {
        const codeUpper = input.code.toUpperCase();
        
        // Check if it's a review discount code (format: REVIEW20-XXXXXXXX)
        if (codeUpper.startsWith('REVIEW')) {
          if (!input.customerEmail) {
            return { valid: false, error: "Email required for review discount code" };
          }
          
          // Find customer by email
          const customer = await db.getCustomerByEmail(input.customerEmail);
          if (!customer) {
            return { valid: false, error: "Customer not found" };
          }
          
          // Check if code matches customer's review discount code
          if (customer.reviewDiscountCode !== codeUpper) {
            return { valid: false, error: "Invalid review discount code" };
          }
          
          // Check if already used
          if (customer.reviewDiscountUsed) {
            return { valid: false, error: "This review discount code has already been used" };
          }
          
          // Check expiration
          if (!customer.reviewDiscountExpiresAt || new Date(customer.reviewDiscountExpiresAt) < new Date()) {
            return { valid: false, error: "This review discount code has expired" };
          }
          
          // Get discount percentage from site settings
          const settings = await db.getSiteSettings();
          const discountPercent = settings?.reviewDiscountPercent || 15;
          const discountAmount = (input.orderAmount * discountPercent) / 100;
          
          return {
            valid: true,
            isReviewDiscount: true,
            promoCode: {
              id: 0, // Review discounts don't have IDs
              code: codeUpper,
              discountType: 'percentage' as const,
              discountValue: discountPercent,
              discountAmount: parseFloat(discountAmount.toFixed(2)),
            },
          };
        }
        
        // Regular promo code validation
        const promoCode = await db.getPromoCodeByCode(codeUpper);
        
        if (!promoCode) {
          return { valid: false, error: "Invalid promo code" };
        }
        
        if (!promoCode.active) {
          return { valid: false, error: "This promo code is no longer active" };
        }
        
        // Check expiration
        if (promoCode.validUntil && new Date(promoCode.validUntil) < new Date()) {
          return { valid: false, error: "This promo code has expired" };
        }
        
        // Check usage limit
        if (promoCode.usageLimit && (promoCode.usageCount || 0) >= promoCode.usageLimit) {
          return { valid: false, error: "This promo code has reached its usage limit" };
        }
        
        // Check minimum order amount
        if (promoCode.minOrderAmount && input.orderAmount < parseFloat(promoCode.minOrderAmount.toString())) {
          return {
            valid: false,
            error: `Minimum order amount of $${parseFloat(promoCode.minOrderAmount.toString()).toFixed(2)} required`,
          };
        }
        
        // Calculate discount
        let discountAmount = 0;
        const discountValue = parseFloat(promoCode.discountValue.toString());
        
        if (promoCode.discountType === "percentage") {
          discountAmount = (input.orderAmount * discountValue) / 100;
          // Apply max discount if set
          if (promoCode.maxDiscount) {
            const maxDiscount = parseFloat(promoCode.maxDiscount.toString());
            discountAmount = Math.min(discountAmount, maxDiscount);
          }
        } else {
          // Fixed amount
          discountAmount = Math.min(discountValue, input.orderAmount);
        }
        
        return {
          valid: true,
          promoCode: {
            id: promoCode.id,
            code: promoCode.code,
            discountType: promoCode.discountType,
            discountValue: discountValue,
            discountAmount: parseFloat(discountAmount.toFixed(2)),
          },
        };
      }),
  }),

  // Shipping rate calculation
  shipping: router({
    getRates: publicProcedure
      .input(z.object({
        destinationZip: z.string(),
        destinationCountry: z.string(),
        destinationState: z.string(),
        destinationCity: z.string(),
        customerPhone: z.string().optional(), // Required for international
        customerEmail: z.string().optional(), // Required for international
        cartItems: z.array(z.object({
          productId: z.number(),
          quantity: z.number(),
        })),
        orderTotal: z.number(), // For insurance calculation
      }))
      .query(async ({ input }) => {
        const { getAllShippingRates } = await import("./shipping-rates");
        
        // Map country names to ISO codes for shipping APIs
        const countryCodeMap: Record<string, string> = {
          "United States": "US",
          "Canada": "CA",
          "United Kingdom": "GB",
          "Australia": "AU",
          "Germany": "DE",
          "France": "FR",
          "Japan": "JP",
        };
        
        // Convert country name to code, or use as-is if already a code
        const countryCode = countryCodeMap[input.destinationCountry] || input.destinationCountry;
        
        // Check if cart qualifies for free bundle shipping (domestic only)
        const isDomestic = input.destinationCountry === "US" || input.destinationCountry === "United States";
        let hasRadarGunOrDisplay = false;
        
        // Get product details to calculate package dimensions and handling time
        const packages: Array<{
          weight: number;
          length: number;
          width: number;
          height: number;
        }> = [];
        
        // Track max handling days across all products
        let maxHandlingDays = 2; // Default 2-day handling for in-stock orders
        let hasBuildToOrder = false;
        
        for (const item of input.cartItems) {
          const product = await db.getProductById(item.productId);
          if (!product) continue;
          
          // Check if product is a radar gun or display
          if (product.category === 'radar-guns' || product.category === 'displays') {
            hasRadarGunOrDisplay = true;
          }
          
          // Track handling days (use product-specific or default 2 days)
          const productHandlingDays = product.handlingDays || 2;
          if (productHandlingDays > maxHandlingDays) {
            maxHandlingDays = productHandlingDays;
          }
          
          // Check for build-to-order items (leadTimeDays > 0 or stockStatus is pre_order)
          if ((product.leadTimeDays && product.leadTimeDays > 0) || product.stockStatus === 'pre_order') {
            hasBuildToOrder = true;
            // For build-to-order, use lead time as handling time
            const leadTime = product.leadTimeDays || 5;
            if (leadTime > maxHandlingDays) {
              maxHandlingDays = leadTime;
            }
          }
          
          // Add package for each quantity
          for (let i = 0; i < item.quantity; i++) {
            packages.push({
              weight: parseFloat(String(product.shippingWeight || "1")),
              length: parseFloat(String(product.packageLength || "12")),
              width: parseFloat(String(product.packageWidth || "12")),
              height: parseFloat(String(product.packageHeight || "12")),
            });
          }
        }
        
        // If no packages, return empty array
        if (packages.length === 0) {
          return [];
        }
        
        // Determine if multiple packages will ship
        const hasMultiplePackages = packages.length > 1;
        
        // If cart qualifies for free bundle shipping (domestic + has radar gun/display), return free shipping option
        if (isDomestic && hasRadarGunOrDisplay && input.cartItems.length > 1) {
          const totalDeliveryDays = maxHandlingDays + 5; // handling + transit
          return [{
            carrier: "Bundle",
            service: "Free Shipping",
            serviceName: "Free Shipping",
            rate: 0,
            cost: 0,
            deliveryDays: 5,
            estimatedDays: 5,
            guaranteed: false,
            isGuaranteed: false,
            insuranceCost: input.orderTotal * 0.009 < 2.70 ? 2.70 : input.orderTotal * 0.009,
            // Shipping info for UI display
            handlingDays: maxHandlingDays,
            totalDeliveryDays,
            hasBuildToOrder,
            hasMultiplePackages,
            packageCount: packages.length,
          }];
        }
        
        const rates = await getAllShippingRates(
          {
            originZip: "34446",
            destinationZip: input.destinationZip,
            destinationCountry: countryCode,
            destinationState: input.destinationState,
            destinationCity: input.destinationCity,
            customerPhone: input.customerPhone, // Required for international
            customerEmail: input.customerEmail, // Required for international
            packages,
          },
          input.orderTotal
        );
        
        // Map backend fields to frontend expected fields and add handling time info
        return rates.map(rate => {
          const transitDays = rate.deliveryDays || 5;
          const totalDeliveryDays = maxHandlingDays + transitDays;
          return {
            ...rate,
            estimatedDays: rate.deliveryDays,
            isGuaranteed: rate.guaranteed,
            // Shipping info for UI display
            handlingDays: maxHandlingDays,
            totalDeliveryDays,
            hasBuildToOrder,
            hasMultiplePackages,
            packageCount: packages.length,
          };
        });
      }),
  }),

  // Product Bundles (Frequently Bought Together)
  bundles: router({
    getAll: adminProcedure
      .query(async () => {
        const bundles = await db.getAllProductBundles();
        
        // Get product details for each bundle
        const bundlesWithProducts = await Promise.all(
          bundles.map(async (bundle) => {
            const mainProduct = await db.getProductById(bundle.mainProductId);
            const bundleProduct = await db.getProductById(bundle.bundleProductId);
            return {
              ...bundle,
              mainProduct,
              bundleProduct,
            };
          })
        );
        
        return bundlesWithProducts;
      }),

    getByProduct: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        const bundles = await db.getProductBundlesByMainProduct(input.productId);
        
        // Get product details for each bundle with sale price info
        const bundlesWithProducts = await Promise.all(
          bundles.filter(b => b.active).map(async (bundle) => {
            const product = await db.getProductById(bundle.bundleProductId);
            if (!product) return null;
            
            // Get sale price for bundle product
            const sale = await db.getActiveSalePrice(product.id);
            
            return {
              ...bundle,
              product: {
                ...product,
                features: product.features ? JSON.parse(product.features) : [],
                specifications: product.specifications ? JSON.parse(product.specifications) : {},
                images: product.images ? JSON.parse(product.images) : [],
                salePrice: calculateSalePrice(product.price, sale),
                discountPercent: sale?.discountPercent || null,
              },
            };
          })
        );
        
        return bundlesWithProducts.filter(b => b !== null && b.product !== null);
      }),

    create: adminProcedure
      .input(z.object({
        mainProductId: z.number(),
        bundleProductId: z.number(),
        displayOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        await db.createProductBundle({
          mainProductId: input.mainProductId,
          bundleProductId: input.bundleProductId,
          displayOrder: input.displayOrder || 1,
          active: true,
        });
        return { success: true };
      }),

    updateDiscount: adminProcedure
      .input(z.object({
        bundleId: z.number(),
        discountPercent: z.number().min(0).max(100),
      }))
      .mutation(async ({ input }) => {
        await db.updateProductBundleDiscount(input.bundleId, input.discountPercent);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteProductBundle(input.id);
        return { success: true };
      }),

    reorder: adminProcedure
      .input(z.object({
        items: z.array(z.object({
          id: z.number(),
          displayOrder: z.number(),
        })),
      }))
      .mutation(async ({ input }) => {
        // Update display order for each bundle
        for (const item of input.items) {
          await db.updateProductBundleDisplayOrder(item.id, item.displayOrder);
        }
        return { success: true };
      }),
  }),

  // Product Views (for Customers Also Viewed)
  productViews: router({
    trackView: publicProcedure
      .input(z.object({ productId: z.number() }))
      .mutation(async ({ input }) => {
        // Generate a simple session ID if not provided (could be enhanced with cookies/localStorage)
        const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        await db.trackProductView(input.productId, sessionId);
        return { success: true };
      }),

    getRelatedProducts: publicProcedure
      .input(z.object({ productId: z.number(), limit: z.number().optional() }))
      .query(async ({ input }) => {
        const relatedProductIds = await db.getRelatedProductsByViews(input.productId, input.limit || 6);
        
        // Get product details for related products
        const relatedProducts = await Promise.all(
          relatedProductIds.map(async (id) => await db.getProductById(id))
        );
        
        return relatedProducts.filter(p => p !== null);
      }),
  }),

  // Product Registrations
  registrations: router({
    create: publicProcedure
      .input(z.object({
        firstName: z.string().min(1),
        lastName: z.string().min(1),
        email: z.string().email(),
        phone: z.string().min(1),
        address: z.string().min(1),
        city: z.string().min(1),
        state: z.string().min(1),
        zipCode: z.string().min(1),
        password: z.string().min(6).optional(), // For new customers
        modelNumber: z.string().min(1),
        serialNumber: z.string().optional().nullable(),
        purchaseDate: z.string(),
        purchaseLocation: z.string().min(1),
        orderNumber: z.string().min(1),
        primaryUse: z.string().min(1),
        marketingOptIn: z.boolean(),
        proofOfPurchase: z.any().optional(), // File upload handled separately
        proofOfPurchaseData: z.string().optional(), // Base64 file data
        proofOfPurchaseFileName: z.string().optional(),
        proofOfPurchaseContentType: z.string().optional(),
        confirmNewAccount: z.boolean().optional(), // User confirmed they want to create new account
      }))
      .mutation(async ({ input }) => {
        const bcrypt = await import("bcryptjs");
        
        // Check if customer exists
        let customer = await db.getCustomerByEmail(input.email);
        let accountStatus: 'existing_match' | 'existing_wrong_password' | 'new_account' = 'new_account';
        
        console.log('[REGISTRATION DEBUG] Email:', input.email);
        console.log('[REGISTRATION DEBUG] Customer exists:', !!customer);
        console.log('[REGISTRATION DEBUG] Password provided:', !!input.password);
        
        if (customer) {
          // Customer exists - verify password if provided
          if (input.password) {
            const user = await db.getUserByEmail(input.email);
            console.log('[REGISTRATION DEBUG] User found:', !!user);
            console.log('[REGISTRATION DEBUG] Has passwordHash:', !!(user && user.passwordHash));
            if (user && user.passwordHash) {
              const passwordMatch = await bcrypt.compare(input.password, user.passwordHash);
              if (passwordMatch) {
                accountStatus = 'existing_match';
              } else {
                accountStatus = 'existing_wrong_password';
                // Return status without creating registration
                return { 
                  success: false, 
                  accountStatus,
                  message: 'An account with this email already exists. Please log in first to register this product.'
                };
              }
            } else {
              // User exists but has no password hash - require login
              accountStatus = 'existing_wrong_password';
              return { 
                success: false, 
                accountStatus,
                message: 'An account with this email already exists. Please log in first to register this product.'
              };
            }
          } else {
            // No password provided but customer exists
            accountStatus = 'existing_wrong_password';
            return { 
              success: false, 
              accountStatus,
              message: 'An account with this email already exists. Please log in first to register this product.'
            };
          }
        } else {
          // Customer doesn't exist - check if user confirmed new account creation
          if (!input.confirmNewAccount) {
            // First time - ask for confirmation
            return {
              success: false,
              accountStatus: 'new_account',
              message: 'No account found with this email. Would you like to create a new account or change your email address?'
            };
          }
          // User confirmed - but double-check email still doesn't exist
          // (in case they clicked "Create New Account" on wrong password dialog)
          const existingCustomer = await db.getCustomerByEmail(input.email);
          if (existingCustomer) {
            return {
              success: false,
              accountStatus: 'existing_wrong_password',
              message: 'An account with this email already exists. Please log in first to register this product.'
            };
          }
          // User confirmed - proceed with account creation
          if (!input.password) {
            throw new Error('Password required to create new account');
          }
          
          // Validate password strength
          const passwordValidation = validatePassword(input.password);
          if (!passwordValidation.isValid) {
            throw new Error(`Password does not meet requirements: ${passwordValidation.errors.join(', ')}`);
          }
        }
        
        // At this point, customer exists with correct password
        // Mark imported customer as converted when they register a product
        if (customer && customer.isImported && !customer.convertedAt) {
          await db.markCustomerConverted(customer.id);
        }
        
        if (!customer) {
          // Create new customer
          
          const passwordHash = await bcrypt.hash(input.password, 10);
          
          // Create user account first
          const userResult = await db.createUser({
            name: `${input.firstName} ${input.lastName}`,
            email: input.email,
            phone: input.phone,
            passwordHash,
            role: "user",
          });
          
          // Then create customer record
          const customerResult = await db.createCustomer({
            name: `${input.firstName} ${input.lastName}`,
            email: input.email,
            phone: input.phone,
            userId: userResult.insertId,
            emailMarketingOptIn: input.marketingOptIn,
          });
          
          customer = await db.getCustomerByEmail(input.email);
          if (!customer) throw new Error("Failed to create customer");
        }
        
        // Generate registration number
        const registrationNumber = `REG-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;
        
        // Create registration
        const registration = await db.createProductRegistration({
          customerId: customer.id,
          modelNumber: input.modelNumber,
          serialNumber: input.serialNumber || null,
          purchaseDate: input.purchaseDate,
          purchaseLocation: input.purchaseLocation,
          orderNumber: input.orderNumber,
          primaryUse: input.primaryUse,
          registrationNumber,
        });
        
        // createProductRegistration now returns the full registration object with ID
        const registrationId = (registration as any).id;
        console.log('[REGISTRATION DEBUG] Registration ID:', registrationId);
        
        if (!registrationId) {
          throw new Error('Failed to get registration ID from database');
        }
        
        // If proof of purchase was provided, upload it now
        if (input.proofOfPurchaseData && input.proofOfPurchaseFileName) {
          const { storagePut } = await import("./storage");
          
          // Extract base64 data
          const base64Data = input.proofOfPurchaseData.split(',')[1] || input.proofOfPurchaseData;
          const buffer = Buffer.from(base64Data, 'base64');
          
          // Generate unique file key
          const fileKey = `registrations/${customer.id}/${registrationNumber}/${input.proofOfPurchaseFileName}`;
          
          // Upload to S3
          const { url } = await storagePut(
            fileKey,
            buffer,
            input.proofOfPurchaseContentType || 'application/octet-stream'
          );
          
          // Update registration with proof URL
          await db.updateRegistrationProof(registrationId, url, fileKey);
        }
        
        // Send confirmation email to customer
        const { sendEmail } = await import("./smtp-email");
        const isComplete = !!input.proofOfPurchaseData;
        
        await sendEmail({
          to: input.email,
          subject: isComplete ? `Product Registration Complete - ${registrationNumber}` : `Product Registration Confirmed - ${registrationNumber}`,
          html: isComplete ? `
            <h2>Thank you for registering your Sports Radar Ltd product!</h2>
            <p><strong>Registration Number:</strong> ${registrationNumber}</p>
            <p><strong>Product:</strong> ${input.modelNumber}</p>
            <p>Your registration is now complete and your warranty is fully activated!</p>
            <p>If you have any questions, please contact us at ${COMPANY_INFO.emails.admin}</p>
          ` : `
            <h2>Thank you for registering your ${COMPANY_INFO.name} product!</h2>
            <p><strong>Registration Number:</strong> ${registrationNumber}</p>
            <p><strong>Product:</strong> ${input.modelNumber}</p>
            <p>Your registration has been received. Please upload your proof of purchase to complete your warranty registration.</p>
            <p>If you have any questions, please contact us at ${COMPANY_INFO.emails.admin}</p>
          `,
        });
        
        // Send notification to admin
        await sendEmail({
          to: COMPANY_INFO.emails.admin,
          subject: `New Product Registration - ${input.firstName} ${input.lastName} - ${input.modelNumber}`,
          html: `
            <h2>New Product Registration</h2>
            <p><strong>Registration Number:</strong> ${registrationNumber}</p>
            <p><strong>Customer:</strong> ${input.firstName} ${input.lastName}</p>
            <p><strong>Email:</strong> ${input.email}</p>
            <p><strong>Phone:</strong> ${input.phone}</p>
            <p><strong>Address:</strong> ${input.address}, ${input.city}, ${input.state} ${input.zipCode}</p>
            <hr>
            <p><strong>Product:</strong> ${input.modelNumber}</p>
            ${input.serialNumber ? `<p><strong>Serial Number:</strong> ${input.serialNumber}</p>` : ""}
            <p><strong>Purchase Date:</strong> ${input.purchaseDate}</p>
            <p><strong>Purchase Location:</strong> ${input.purchaseLocation}</p>
            <p><strong>Primary Use:</strong> ${input.primaryUse}</p>
            <hr>
            <p><strong>Status:</strong> ${isComplete ? 'Complete (proof of purchase uploaded)' : 'Incomplete (awaiting proof of purchase)'}</p>
          `,
        });
        
        // Don't return accountStatus on success - only return it when there's an issue
        return { success: true, registrationNumber, customerId: customer.id, registrationId };
      }),

    uploadProof: publicProcedure
      .input(z.object({
        registrationId: z.number(),
        fileData: z.string(), // base64
        fileName: z.string(),
        contentType: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { storagePut } = await import("./storage");
        
        // Convert base64 to buffer
        const base64Data = input.fileData.split(',')[1];
        const buffer = Buffer.from(base64Data, 'base64');
        
        // Generate unique filename
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substring(7);
        const ext = input.fileName.split('.').pop();
        const key = `registrations/${timestamp}-${randomSuffix}.${ext}`;
        
        // Upload to S3
        const result = await storagePut(key, buffer, input.contentType);
        
        // Update registration
        await db.updateRegistrationProof(input.registrationId, result.url, key);
        
        // Get registration details
        const registration = await db.getRegistrationById(input.registrationId);
        if (!registration) throw new Error("Registration not found");
        
        // Send completion email to customer
        const customer = await db.getCustomerByEmail(registration.customerEmail || "");
        const { sendEmail } = await import("./smtp-email");
        
        if (customer && customer.email) {
          await sendEmail({
            to: customer.email,
            subject: `Product Registration Complete - ${registration.registrationNumber}`,
            html: `
              <h2>Your product registration is now complete!</h2>
              <p>Hi ${customer.name},</p>
              <p><strong>Registration Number:</strong> ${registration.registrationNumber}</p>
              <p><strong>Product:</strong> ${registration.modelNumber}</p>
              <p><strong>Serial Number:</strong> ${registration.serialNumber || 'N/A'}</p>
              <p><strong>Purchase Date:</strong> ${new Date(registration.purchaseDate).toLocaleDateString()}</p>
              <p>Your warranty is now fully activated. Thank you for choosing Sports Radar Ltd!</p>
              <p>You can view your registered products anytime by logging into your account.</p>
            `,
          });
        }
        
        // Send notification email to admin
        await sendEmail({
          to: COMPANY_INFO.emails.admin,
          subject: `New Product Registration Completed - ${registration.registrationNumber}`,
          html: `
            <h2>Product Registration Completed</h2>
            <p><strong>Registration Number:</strong> ${registration.registrationNumber}</p>
            <p><strong>Customer:</strong> ${customer?.name || 'Unknown'} (${customer?.email || 'Unknown'})</p>
            <p><strong>Product:</strong> ${registration.modelNumber}</p>
            <p><strong>Serial Number:</strong> ${registration.serialNumber || 'N/A'}</p>
            <p><strong>Purchase Date:</strong> ${new Date(registration.purchaseDate).toLocaleDateString()}</p>
            <p><strong>Purchase Location:</strong> ${registration.purchaseLocation}</p>
            <p><strong>Primary Use:</strong> ${registration.primaryUse}</p>
            <p><strong>Proof of Purchase:</strong> <a href="${result.url}">View Document</a></p>
            <p>The customer's warranty has been fully activated.</p>
          `,
        });
        
        return { success: true, url: result.url };
      }),

    getByCustomer: protectedProcedure
      .query(async ({ ctx }) => {
        if (!ctx.user?.email) return [];
        const customer = await db.getCustomerByEmail(ctx.user.email);
        if (!customer) return [];
        
        return await db.getRegistrationsByCustomerId(customer.id);
      }),

    getAll: adminProcedure
      .query(async () => {
        return await db.getAllRegistrations();
      }),

    delete: adminProcedure
      .input(z.object({ registrationId: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteRegistration(input.registrationId);
        return { success: true };
      }),
  }),

  // Documents (Manuals & Application Notes)
  documents: router({  
    getManuals: publicProcedure
      .query(async () => {
        return await db.getDocumentsByType('manual');
      }),

    getApplicationNotes: publicProcedure
      .query(async () => {
        return await db.getDocumentsByType('application_note');
      }),

    getAll: publicProcedure
      .query(async () => {
        return await db.getAllDocuments();
      }),

    create: adminProcedure
      .input(z.object({
        title: z.string(),
        description: z.string().optional(),
        type: z.enum(['manual', 'application_note']),
        productModel: z.string().optional(),
        category: z.string().optional(),
        fileUrl: z.string(), // base64 data from frontend
        fileKey: z.string(),
        fileName: z.string(),
        fileSize: z.number().optional(),
        mimeType: z.string().optional(),
        displayOrder: z.number().default(0),
      }))
      .mutation(async ({ input }) => {
        const { storagePut } = await import('./storage');
        
        // Convert base64 to buffer
        const base64Data = input.fileUrl.split(',')[1] || input.fileUrl;
        const buffer = Buffer.from(base64Data, 'base64');
        
        // Upload to S3
        const { url } = await storagePut(
          input.fileKey,
          buffer,
          input.mimeType || 'application/pdf'
        );
        
        // Save to database with S3 URL
        return await db.createDocument({
          ...input,
          fileUrl: url // Replace base64 with S3 URL
        });
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteDocument(input.id);
        return { success: true };
      }),

    reorder: adminProcedure
      .input(z.object({ id: z.number(), displayOrder: z.number() }))
      .mutation(async ({ input }) => {
        await db.updateDocumentOrder(input.id, input.displayOrder);
        return { success: true };
      }),
  }),

  // SEO Manager
  seo: router({
    // Get SEO data for a product
    getProductSEO: adminProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        return await db.getProductSEO(input.productId);
      }),

    // Update product SEO data
    updateProductSEO: adminProcedure
      .input(z.object({
        productId: z.number(),
        seoH1: z.string().optional(),
        seoMetaTitle: z.string().optional(),
        seoMetaDescription: z.string().optional(),
        seoPrimaryKeyword: z.string().optional(),
        seoSecondaryKeywords: z.union([z.array(z.string()), z.string()]).optional(),
        seoLongTailKeywords: z.union([z.array(z.string()), z.string()]).optional(),
        seoHiddenKeywords: z.union([z.array(z.string()), z.string()]).optional(),
        images: z.string().optional(),
        videos: z.union([z.array(z.string()), z.string()]).optional(),
      }))
      .mutation(async ({ input }) => {
        await db.updateProductSEO(input);
        return { success: true };
      }),

    // Get SEO sections for a product
    getSections: adminProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        return await db.getSEOSections(input.productId);
      }),

    // Create SEO section
    createSection: adminProcedure
      .input(z.object({
        productId: z.number(),
        heading: z.string(),
        content: z.string(),
        sectionOrder: z.number(),
      }))
      .mutation(async ({ input }) => {
        return await db.createSEOSection(input);
      }),

    // Update SEO section
    updateSection: adminProcedure
      .input(z.object({
        id: z.number(),
        heading: z.string().optional(),
        content: z.string().optional(),
        sectionOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        await db.updateSEOSection(input);
        return { success: true };
      }),

    // Delete SEO section
    deleteSection: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteSEOSection(input.id);
        return { success: true };
      }),

    // Reorder sections
    reorderSections: adminProcedure
      .input(z.object({
        sections: z.array(z.object({ id: z.number(), sectionOrder: z.number() })),
      }))
      .mutation(async ({ input }) => {
        await db.reorderSEOSections(input.sections);
        return { success: true };
      }),

    // Get static page SEO data
    getStaticPageSEO: adminProcedure
      .input(z.object({ pageSlug: z.string() }))
      .query(async ({ input }) => {
        return await db.getStaticPageSEO(input.pageSlug);
      }),

    // Update static page SEO data
    updateStaticPageSEO: adminProcedure
      .input(z.object({
        pageSlug: z.string(),
        seoH1: z.string().optional(),
        seoMetaTitle: z.string().optional(),
        seoMetaDescription: z.string().optional(),
        seoPrimaryKeyword: z.string().optional(),
        seoSecondaryKeywords: z.union([z.array(z.string()), z.string()]).optional(),
        seoLongTailKeywords: z.union([z.array(z.string()), z.string()]).optional(),
        seoHiddenKeywords: z.union([z.array(z.string()), z.string()]).optional(),
      }))
      .mutation(async ({ input }) => {
        await db.updateStaticPageSEO(input);
        return { success: true };
      }),
  }),

  // Hidden keywords for SEO
  keywords: router({
    get: publicProcedure
      .input(z.object({ page: z.string() }))
      .query(async ({ input }) => {
        const result = await db.getHiddenKeywords(input.page);
        // Return empty object if no keywords exist to prevent undefined error
        return result || { page: input.page, keywords: "", updatedAt: new Date() };
      }),

    upsert: adminProcedure
      .input(z.object({
        page: z.string(),
        keywords: z.string(),
      }))
      .mutation(async ({ input }) => {
        await db.upsertHiddenKeywords(input.page, input.keywords);
        return { success: true };
      }),
  }),

  // Veeqo Integration
  veeqo: router({
    // Check if product exists in Veeqo by SKU
    checkProduct: adminProcedure
      .input(z.object({ sku: z.string() }))
      .query(async ({ input }) => {
        const { findProductBySKU } = await import("./veeqo");
        const veeqoProduct = await findProductBySKU(input.sku);
        return {
          exists: !!veeqoProduct,
          sellableId: veeqoProduct?.id || null,
          title: veeqoProduct?.full_title || null,
        };
      }),

    // Sync single product to Veeqo
    syncProduct: adminProcedure
      .input(z.object({ productId: z.number() }))
      .mutation(async ({ input }) => {
        const { getOrCreateVeeqoProduct } = await import("./veeqo");
        
        // Get product from database
        const product = await db.getProductById(input.productId);
        if (!product) {
          throw new Error("Product not found");
        }

        // Sync to Veeqo
        const sellableId = await getOrCreateVeeqoProduct({
          name: product.name,
          sku: product.productId,
          price: parseFloat(product.price),
          weight_lbs: product.shippingWeight || 1,
          length_inches: product.packageLength || undefined,
          width_inches: product.packageWidth || undefined,
          height_inches: product.packageHeight || undefined,
        });

        if (!sellableId) {
          throw new Error("Failed to sync product to Veeqo");
        }

        return {
          success: true,
          sellableId,
        };
      }),

    // Sync all products to Veeqo
    syncAllProducts: adminProcedure
      .mutation(async () => {
        const { getOrCreateVeeqoProduct } = await import("./veeqo");
        
        // Get all products from database
        const products = await db.getAllProducts();
        
        const results = [];
        for (const product of products) {
          try {
            const sellableId = await getOrCreateVeeqoProduct({
              name: product.name,
              sku: product.productId,
              price: parseFloat(product.price),
              weight_lbs: product.shippingWeight || 1,
              length_inches: product.packageLength || undefined,
              width_inches: product.packageWidth || undefined,
              height_inches: product.packageHeight || undefined,
            });

            results.push({
              productId: product.id,
              sku: product.productId,
              name: product.name,
              success: !!sellableId,
              sellableId,
            });
          } catch (error) {
            results.push({
              productId: product.id,
              sku: product.productId,
              name: product.name,
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            });
          }
        }

        return {
          total: products.length,
          successful: results.filter(r => r.success).length,
          failed: results.filter(r => !r.success).length,
          results,
        };
      }),

    // Get sync status for all products
    getSyncStatus: adminProcedure
      .query(async () => {
        const { findProductBySKU } = await import("./veeqo");
        
        // Get all products from database
        const products = await db.getAllProducts();
        
        const statusList = [];
        for (const product of products) {
          const veeqoProduct = await findProductBySKU(product.productId);
          statusList.push({
            id: product.id,
            sku: product.productId,
            name: product.name,
            price: product.price,
            weight: product.shippingWeight,
            synced: !!veeqoProduct,
            veeqoSellableId: veeqoProduct?.id || null,
          });
        }

        return statusList;
      }),

    // Manual tracking sync from Veeqo
    syncTracking: adminProcedure
      .mutation(async () => {
        const { syncTrackingFromVeeqo } = await import("./tracking-sync-service");
        
        // Sync orders updated in the last 24 hours
        const updatedCount = await syncTrackingFromVeeqo(1440);
        
        return {
          success: true,
          updatedCount,
          message: updatedCount > 0 
            ? `Updated tracking for ${updatedCount} order(s)` 
            : "No tracking updates found",
        };
      }),

    // Get tracking scheduler status
    getSchedulerStatus: adminProcedure
      .query(async () => {
        const { getSchedulerStatus } = await import("./tracking-scheduler");
        return getSchedulerStatus();
      }),
  }),

  // Applications CMS
  applicationNotes: router({  
    // Get all applications (admin)
    getAll: adminProcedure
      .query(async () => {
        return await db.getAllApplicationNotes();
      }),

    // Get published applications (public)
    getPublished: publicProcedure
      .query(async () => {
        return await db.getPublishedApplicationNotes();
      }),

    // Get single application by ID (admin)
    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getApplicationNoteById(input.id);
      }),

    // Get single application by slug (public)
    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        const note = await db.getApplicationNoteBySlug(input.slug);
        if (!note || note.status !== 'published') {
          throw new Error('Application not found');
        }
        return note;
      }),

    // Get recommended products for an application
    getProducts: publicProcedure
      .input(z.object({ applicationNoteId: z.number() }))
      .query(async ({ input }) => {
        const products = await db.getApplicationNoteProducts(input.applicationNoteId);
        
        // Add sale price information to each product
        const productsWithSales = await Promise.all(
          products.map(async (p) => {
            if (!p || !p.id || !p.price) return p;
            
            const sale = await db.getActiveSalePrice(p.id);
            
            // Calculate sale price
            const originalPrice = typeof p.price === 'string' ? parseFloat(p.price) : p.price;
            let calculatedSalePrice = null;
            
            if (sale) {
              if (sale.salePrice) {
                calculatedSalePrice = typeof sale.salePrice === 'string' ? parseFloat(sale.salePrice) : sale.salePrice;
              } else if (sale.discountPercent) {
                const discountPercent = typeof sale.discountPercent === 'string' ? parseFloat(sale.discountPercent) : sale.discountPercent;
                calculatedSalePrice = originalPrice * (1 - discountPercent / 100);
              }
            }
            
            return {
              ...p,
              salePrice: calculatedSalePrice,
              discountPercent: sale?.discountPercent || null,
            };
          })
        );
        
        return productsWithSales;
      }),

    // Create application
    create: adminProcedure
      .input(z.object({
        title: z.string().min(1),
        slug: z.string().min(1),
        excerpt: z.string().optional(),
        content: z.string().min(1),
        featuredImage: z.string().optional(),
        status: z.enum(['draft', 'published']),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        metaKeywords: z.string().optional(),
        productIds: z.array(z.number()).optional(),
        sections: z.array(z.object({
          id: z.number().optional(),
          content: z.string(),
          image: z.string().optional(),
          displayOrder: z.number(),
          productIds: z.array(z.number()),
        })).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { productIds, sections, ...noteData } = input;
        
        // Create the note
        const result = await db.createApplicationNote({
          ...noteData,
          publishedAt: input.status === 'published' ? new Date() : null,
          createdBy: ctx.user.id,
        });
        
        // Get the inserted ID
        const insertId = (result as any).insertId || (result as any)[0]?.insertId;
        
        // Link products if provided
        if (productIds && productIds.length > 0 && insertId) {
          await db.setApplicationNoteProducts(insertId, productIds);
        }
        
        // Create sections if provided
        if (sections && sections.length > 0 && insertId) {
          for (const section of sections) {
            const { productIds: sectionProductIds, ...sectionData } = section;
            const sectionResult = await db.createApplicationNoteSection({
              applicationNoteId: insertId,
              ...sectionData,
            });
            const sectionId = (sectionResult as any).insertId || (sectionResult as any)[0]?.insertId;
            
            // Link section products
            if (sectionProductIds && sectionProductIds.length > 0 && sectionId) {
              await db.setApplicationNoteSectionProducts(sectionId, sectionProductIds);
            }
          }
        }
        
        return { success: true, id: insertId };
      }),

    // Update application
    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        slug: z.string().min(1).optional(),
        excerpt: z.string().optional(),
        content: z.string().min(1).optional(),
        featuredImage: z.string().optional(),
        status: z.enum(['draft', 'published']).optional(),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        metaKeywords: z.string().optional(),
        productIds: z.array(z.number()).optional(),
        sections: z.array(z.object({
          id: z.number().optional(),
          content: z.string(),
          image: z.string().optional(),
          displayOrder: z.number(),
          productIds: z.array(z.number()),
        })).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, productIds, sections, ...noteData } = input;
        
        // Update the note
        await db.updateApplicationNote(id, noteData);
        
        // Update linked products if provided
        if (productIds !== undefined) {
          await db.setApplicationNoteProducts(id, productIds);
        }
        
        // Update sections if provided
        if (sections !== undefined) {
          // Delete existing sections
          await db.deleteApplicationNoteSections(id);
          
          // Create new sections
          for (const section of sections) {
            const { productIds: sectionProductIds, ...sectionData } = section;
            const sectionResult = await db.createApplicationNoteSection({
              applicationNoteId: id,
              ...sectionData,
            });
            const sectionId = (sectionResult as any).insertId || (sectionResult as any)[0]?.insertId;
            
            // Link section products
            if (sectionProductIds && sectionProductIds.length > 0 && sectionId) {
              await db.setApplicationNoteSectionProducts(sectionId, sectionProductIds);
            }
          }
        }
        
        return { success: true };
      }),

    // Delete application
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteApplicationNote(input.id);
        return { success: true };
      }),

    reorder: adminProcedure
      .input(z.object({
        items: z.array(z.object({
          id: z.number(),
          displayOrder: z.number(),
        })),
      }))
      .mutation(async ({ input }) => {
        // Update display order for each application
        for (const item of input.items) {
          await db.updateApplicationNoteDisplayOrder(item.id, item.displayOrder);
        }
        return { success: true };
      }),

    // Upload featured image
    uploadImage: adminProcedure
      .input(z.object({
        filename: z.string(),
        contentType: z.string(),
        data: z.string(), // base64
      }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.data, 'base64');
        const key = `application-notes/${nanoid()}-${input.filename}`;
        const result = await storagePut(key, buffer, input.contentType);
        return { url: result.url, key };
      }),

    // Section Management
    getSections: publicProcedure
      .input(z.object({ applicationNoteId: z.number() }))
      .query(async ({ input }) => {
        return await db.getApplicationNoteSections(input.applicationNoteId);
      }),

    createSection: adminProcedure
      .input(z.object({
        applicationNoteId: z.number(),
        title: z.string().optional(),
        content: z.string().min(1),
        image: z.string().optional(),
        displayOrder: z.number(),
        productIds: z.array(z.number()).optional(),
      }))
      .mutation(async ({ input }) => {
        const { productIds, ...sectionData } = input;
        const result = await db.createApplicationNoteSection(sectionData);
        const insertId = (result as any).insertId || (result as any)[0]?.insertId;
        
        // Link products if provided
        if (productIds && productIds.length > 0 && insertId) {
          await db.setSectionProducts(insertId, productIds);
        }
        
        return { success: true, id: insertId };
      }),

    updateSection: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        content: z.string().optional(),
        image: z.string().optional(),
        displayOrder: z.number().optional(),
        productIds: z.array(z.number()).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, productIds, ...sectionData } = input;
        await db.updateApplicationNoteSection(id, sectionData);
        
        // Update linked products if provided
        if (productIds !== undefined) {
          await db.setSectionProducts(id, productIds);
        }
        
        return { success: true };
      }),

    deleteSection: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteApplicationNoteSection(input.id);
        return { success: true };
      }),

    getSectionProducts: publicProcedure
      .input(z.object({ sectionId: z.number() }))
      .query(async ({ input }) => {
        return await db.getSectionProducts(input.sectionId);
      }),

    uploadSectionImage: adminProcedure
      .input(z.object({
        filename: z.string(),
        contentType: z.string(),
        data: z.string(), // base64
      }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.data, 'base64');
        const key = `application-sections/${nanoid()}-${input.filename}`;
        const result = await storagePut(key, buffer, input.contentType);
        return { url: result.url, key };
      }),
  }),

  // Backup management
  backups: router({
    // Get all backups
    getAll: adminProcedure
      .query(async () => {
        return await db.getAllBackups();
      }),

    // Get recent backups
    getRecent: adminProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await db.getRecentBackups(input.limit);
      }),

    // Get backup by ID
    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getBackupById(input.id);
      }),

    // Trigger manual backup
    triggerBackup: adminProcedure
      .mutation(async () => {
        const { performBackup } = await import('./backup');
        const result = await performBackup();
        return result;
      }),

    // Download database as SQL
    downloadDatabaseSQL: adminProcedure
      .mutation(async () => {        const { execSync } = await import('child_process');
        const fs = await import('fs');
        const path = await import('path');
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `database-backup-${timestamp}.sql`;
        const tempPath = path.join('/tmp', filename);
        
        try {
          // Use mysqldump to create SQL backup
          const dbUrl = process.env.DATABASE_URL || '';
          const urlMatch = dbUrl.match(/mysql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
          
          if (!urlMatch) {
            throw new Error('Invalid DATABASE_URL format');
          }
          
          const [, user, password, host, port, database] = urlMatch;
          
          execSync(
            `mysqldump -h ${host} -P ${port} -u ${user} -p'${password}' ${database} > ${tempPath}`,
            { stdio: 'pipe' }
          );
          
          const fileBuffer = fs.readFileSync(tempPath);
          const base64Data = fileBuffer.toString('base64');
          
          fs.unlinkSync(tempPath);
          
          return {
            filename,
            data: base64Data,
            size: fileBuffer.length,
          };
        } catch (error: any) {
          throw new Error(`Failed to create database backup: ${error.message}`);
        }
      }),

    // Download complete data export as JSON
    downloadDataJSON: adminProcedure
      .mutation(async () => {
        const { exportAllData } = await import('./data-migration');
        const exportData = await exportAllData();
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `data-export-${timestamp}.json`;
        
        const jsonString = JSON.stringify(exportData, null, 2);
        const base64Data = Buffer.from(jsonString).toString('base64');
        
        return {
          filename,
          data: base64Data,
          size: jsonString.length,
        };
      }),

    // Download site code as ZIP
    downloadSiteCode: adminProcedure
      .mutation(async () => {
        const { execSync } = await import('child_process');
        const fs = await import('fs');
        const path = await import('path');
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `site-code-${timestamp}.zip`;
        const tempPath = path.join('/tmp', filename);
        const projectPath = '/home/ubuntu/sportsradarltd-website';
        
        try {
          // Create ZIP archive excluding node_modules, .git, and other build artifacts
          execSync(
            `cd ${projectPath} && zip -r ${tempPath} . -x "node_modules/*" ".git/*" "dist/*" ".env" "*.log"`,
            { stdio: 'pipe' }
          );
          
          const fileBuffer = fs.readFileSync(tempPath);
          const base64Data = fileBuffer.toString('base64');
          
          fs.unlinkSync(tempPath);
          
          return {
            filename,
            data: base64Data,
            size: fileBuffer.length,
          };
        } catch (error: any) {
          throw new Error(`Failed to create site code archive: ${error.message}`);
        }
      }),

    // Download backup file (proxied from FTP)
    downloadBackup: adminProcedure
      .input(z.object({ filename: z.string() }))
      .query(async ({ input }) => {
        const { Client: FTPClient } = await import('basic-ftp');
        const client = new FTPClient();
        
        try {
          await client.access({
            host: 'sportsradarltd.com',
            user: process.env.FTP_USERNAME || 'trina@sportsradarltd.com',
            password: process.env.FTP_PASSWORD || '$2a8Q#d*!msr',
            secure: false,
          });
          
          await client.ensureDir('public_html/Backups');
          
          // Download file to temp location
          const fs = await import('fs');
          const path = await import('path');
          const tempPath = path.join('/tmp', input.filename);
          
          await client.downloadTo(tempPath, input.filename);
          
          // Read file and convert to base64
          const fileBuffer = fs.readFileSync(tempPath);
          const base64Data = fileBuffer.toString('base64');
          
          // Clean up temp file
          fs.unlinkSync(tempPath);
          
          return {
            filename: input.filename,
            data: base64Data,
            size: fileBuffer.length,
          };
        } catch (error: any) {
          throw new Error(`Failed to download backup: ${error.message}`);
        } finally {
          client.close();
        }
      }),
  }),

  // User management endpoints
  users: router({
    // Get all users with their roles
    getAll: adminProcedure.query(async () => {
      return await db.getAllUsers();
    }),

    // Change user role (promote/demote)
    changeRole: adminProcedure
      .input(z.object({
        userId: z.number(),
        newRole: z.enum(['admin', 'user']),
      }))
      .mutation(async ({ input, ctx }) => {
        // Prevent demoting yourself
        if (input.userId === ctx.user.id) {
          throw new Error('Cannot change your own role');
        }

        // Check if this is the last admin
        if (input.newRole === 'user') {
          const allUsers = await db.getAllUsers();
          const adminCount = allUsers.filter(u => u.role === 'admin').length;
          if (adminCount <= 1) {
            throw new Error('Cannot demote the last admin');
          }
        }

        await db.updateUserRole(input.userId, input.newRole);
        return { success: true };
      }),

    // Delete user (admin only)
    delete: adminProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        // Prevent deleting yourself
        if (input.userId === ctx.user.id) {
          throw new Error('Cannot delete your own account');
        }

        // Check if this is the last admin
        const user = await db.getUserById(input.userId);
        if (user?.role === 'admin') {
          const allUsers = await db.getAllUsers();
          const adminCount = allUsers.filter(u => u.role === 'admin').length;
          if (adminCount <= 1) {
            throw new Error('Cannot delete the last admin');
          }
        }

        await db.deleteUser(input.userId);
        return { success: true };
      }),
  }),

  // Activity log endpoints
  activityLog: router({
    // Get all activity logs with optional filtering
    getAll: adminProcedure
      .input(z.object({
        entityType: z.string().optional(),
        adminId: z.number().optional(),
        limit: z.number().optional(),
        offset: z.number().optional(),
      }).optional())
      .query(async ({ input }) => {
        return await db.getAdminActivityLogs(input || {});
      }),
  }),

  // Site Settings endpoints
  settings: router({
    // Public get for settings like shipping policy that need to be displayed on public pages
    get: publicProcedure
      .input(z.object({ key: z.string() }))
      .query(async ({ input }) => {
        return await db.getSiteSetting(input.key);
      }),

    update: adminProcedure
      .input(z.object({
        key: z.string(),
        value: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await db.updateSiteSetting(input.key, input.value, input.description);
      }),

    // Get storage usage with breakdown
    getStorageUsage: adminProcedure.query(async () => {
      return await db.getStorageUsage();
    }),

    // Update storage allocation
    updateStorageAllocation: adminProcedure
      .input(z.object({ allocationGB: z.number().min(1).max(1000) }))
      .mutation(async ({ input }) => {
        await db.updateSiteSetting(
          'storage_allocation_gb',
          input.allocationGB.toString(),
          'Total storage allocation in GB for uploads and backups'
        );
        return await db.getStorageUsage();
      }),
  }),

  // Video Metadata endpoints (admin only)
  videoMetadata: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllVideoMetadata();
    }),

    getByProduct: adminProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        return await db.getVideoMetadataByProduct(input.productId);
      }),

    getExceedingLimit: adminProcedure
      .input(z.object({ limitMb: z.number() }))
      .query(async ({ input }) => {
        return await db.getVideosExceedingLimit(input.limitMb);
      }),

    create: adminProcedure
      .input(z.object({
        productId: z.number(),
        videoUrl: z.string(),
        videoType: z.enum(['youtube', 'vimeo', 'direct']),
        fileSizeMb: z.number().optional(),
        fileName: z.string().optional(),
        uploadedBy: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        // Convert fileSizeMb to string for database
        const data = {
          ...input,
          fileSizeMb: input.fileSizeMb ? input.fileSizeMb.toString() : null,
        };
        return await db.createVideoMetadata(data);
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteVideoMetadata(input.id);
        return { success: true };
      }),
  }),

  // Sales management endpoints (admin only)
  salesManagement: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllSales();
    }),

    getActive: publicProcedure.query(async () => {
      return await db.getActiveSales();
    }),

    getByProduct: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        return await db.getActiveSaleByProductId(input.productId);
      }),

    create: adminProcedure
      .input(z.object({
        productId: z.number(),
        salePrice: z.number().nullable(),
        discountPercent: z.number().nullable(),
        startDate: z.string(),
        endDate: z.string(),
        active: z.boolean(),
      }))
      .mutation(async ({ input }) => {
        const data = {
          ...input,
          salePrice: input.salePrice ? input.salePrice.toString() : null,
          discountPercent: input.discountPercent ? input.discountPercent.toString() : null,
          startDate: new Date(input.startDate),
          endDate: new Date(input.endDate),
        };
        return await db.createSale(data);
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        productId: z.number().optional(),
        salePrice: z.number().nullable().optional(),
        discountPercent: z.number().nullable().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        active: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...rest } = input;
        const data: any = {};
        if (rest.productId !== undefined) data.productId = rest.productId;
        if (rest.salePrice !== undefined) data.salePrice = rest.salePrice ? rest.salePrice.toString() : null;
        if (rest.discountPercent !== undefined) data.discountPercent = rest.discountPercent ? rest.discountPercent.toString() : null;
        if (rest.startDate) data.startDate = new Date(rest.startDate);
        if (rest.endDate) data.endDate = new Date(rest.endDate);
        if (rest.active !== undefined) data.active = rest.active;
        
        await db.updateSale(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteSale(input.id);
        return { success: true };
      }),
  }),

  // Registrable Products endpoints
  registrableProducts: router({
    // Public endpoint for registration page dropdown
    getAll: publicProcedure.query(async () => {
      return await db.getAllRegistrableProducts();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getRegistrableProductById(input.id);
      }),

    create: adminProcedure
      .input(z.object({
        modelNumber: z.string().min(1),
        category: z.string().min(1),
        warrantyYears: z.number().min(0).max(5).default(1),
        warrantyMonths: z.number().min(0).max(12).default(0),
      }))
      .mutation(async ({ input }) => {
        return await db.createRegistrableProduct(input);
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        modelNumber: z.string().min(1).optional(),
        category: z.string().min(1).optional(),
        warrantyYears: z.number().min(0).max(5).optional(),
        warrantyMonths: z.number().min(0).max(12).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateRegistrableProduct(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteRegistrableProduct(input.id);
        return { success: true };
      }),
  }),

  // Customer import procedures
  customerImport: router({
    // Parse CSV file and return preview
    parseCSV: adminProcedure
      .input(z.object({ csvContent: z.string() }))
      .mutation(async ({ input }) => {
        const lines = input.csvContent.trim().split('\n');
        if (lines.length === 0) {
          throw new Error('CSV file is empty');
        }

        // Parse header row
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        
        // Parse data rows (limit preview to first 100)
        const rows = lines.slice(1, 101).map(line => {
          const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
          const row: Record<string, string> = {};
          headers.forEach((header, index) => {
            row[header] = values[index] || '';
          });
          return row;
        });

        return {
          headers,
          rows,
          totalRows: lines.length - 1,
          previewRows: rows.length
        };
      }),

    // Import customers with field mapping
    importCustomers: adminProcedure
      .input(z.object({
        csvContent: z.string(),
        fieldMapping: z.object({
          email: z.string(),
          name: z.string(),
          phone: z.string().optional(),
          emailMarketingOptIn: z.string().optional(),
        }),
        skipDuplicates: z.boolean().default(true),
      }))
      .mutation(async ({ input, ctx }) => {
        const lines = input.csvContent.trim().split('\n');
        if (lines.length === 0) {
          throw new Error('CSV file is empty');
        }

        // Parse CSV
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const rows = lines.slice(1).map(line => {
          const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
          const row: Record<string, string> = {};
          headers.forEach((header, index) => {
            row[header] = values[index] || '';
          });
          return row;
        });

        let imported = 0;
        let skipped = 0;
        let errors: string[] = [];

        for (const row of rows) {
          try {
            const email = row[input.fieldMapping.email]?.trim();
            const name = row[input.fieldMapping.name]?.trim();
            const phone = input.fieldMapping.phone ? row[input.fieldMapping.phone]?.trim() : undefined;
            const marketingOptIn = input.fieldMapping.emailMarketingOptIn 
              ? row[input.fieldMapping.emailMarketingOptIn]?.toLowerCase() === 'true' || row[input.fieldMapping.emailMarketingOptIn] === '1'
              : true;

            // Validate email
            if (!email || !email.includes('@')) {
              errors.push(`Invalid email: ${email || 'empty'}`);
              skipped++;
              continue;
            }

            // Validate name
            if (!name || name.length === 0) {
              errors.push(`Missing name for email: ${email}`);
              skipped++;
              continue;
            }

            // Check for duplicates
            if (input.skipDuplicates) {
              const existing = await db.getCustomerByEmail(email);
              if (existing) {
                skipped++;
                continue;
              }
            }

            // Insert customer as imported
            await db.createCustomer({
              email,
              name,
              phone: phone || undefined,
              emailMarketingOptIn: marketingOptIn,
              isImported: true,
              importedAt: new Date(),
            });
            imported++;
          } catch (error) {
            errors.push(`Error importing row: ${JSON.stringify(row).substring(0, 100)}`);
            skipped++;
          }
        }

        return {
          imported,
          skipped,
          total: rows.length,
          errors: errors.slice(0, 10), // Return first 10 errors
        };
      }),
  }),

  // Package Bundles
  packageBundles: router({
    // Get all bundles (admin)
    getAll: adminProcedure.query(async () => {
      return db.getAllPackageBundles();
    }),

    // Get active bundles (public)
    getActive: publicProcedure.query(async () => {
      return db.getActivePackageBundles();
    }),

    // Get bundle by ID with products
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getPackageBundleWithProducts(input.id);
      }),

    // Get bundle by bundleId with products
    getByBundleId: publicProcedure
      .input(z.object({ bundleId: z.string() }))
      .query(async ({ input }) => {
        return db.getPackageBundleWithProductsByBundleId(input.bundleId);
      }),

    // Create bundle
    create: adminProcedure
      .input(z.object({
        bundleId: z.string(),
        name: z.string(),
        description: z.string(),
        shortDescription: z.string().optional(),
        images: z.array(z.string()).optional(),
        category: z.string(),
        featured: z.boolean().optional(),
        active: z.boolean().optional(),
        pricingType: z.enum(['fixed', 'percentage']),
        bundlePrice: z.number().optional(),
        discountPercent: z.number().optional(),
        displayOrder: z.number().optional(),
        seoTitle: z.string().optional(),
        seoDescription: z.string().optional(),
        seoKeywords: z.string().optional(),
        applicationIds: z.array(z.number()).optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createPackageBundle({
          ...input,
          images: input.images ? JSON.stringify(input.images) : null,
          applicationIds: input.applicationIds ? JSON.stringify(input.applicationIds) : null,
        });
        return { id };
      }),

    // Update bundle
    update: adminProcedure
      .input(z.object({
        id: z.number(),
        bundleId: z.string().optional(),
        name: z.string().optional(),
        description: z.string().optional(),
        shortDescription: z.string().optional(),
        images: z.array(z.string()).optional(),
        category: z.string().optional(),
        featured: z.boolean().optional(),
        active: z.boolean().optional(),
        pricingType: z.enum(['fixed', 'percentage']).optional(),
        bundlePrice: z.number().optional(),
        discountPercent: z.number().optional(),
        displayOrder: z.number().optional(),
        seoTitle: z.string().optional(),
        seoDescription: z.string().optional(),
        seoKeywords: z.string().optional(),
        applicationIds: z.array(z.number()).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, images, applicationIds, ...rest } = input;
        await db.updatePackageBundle(id, {
          ...rest,
          images: images ? JSON.stringify(images) : undefined,
          applicationIds: applicationIds !== undefined ? JSON.stringify(applicationIds) : undefined,
        });
        return { success: true };
      }),

    // Delete bundle
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deletePackageBundle(input.id);
        return { success: true };
      }),

    // Add product to bundle
    addItem: adminProcedure
      .input(z.object({
        bundleId: z.number(),
        productId: z.number(),
        quantity: z.number(),
        displayOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.addPackageBundleItem(input);
        return { id };
      }),

    // Remove product from bundle
    removeItem: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.removePackageBundleItem(input.id);
        return { success: true };
      }),

    // Get bundles for a specific application (public)
    getByApplicationId: publicProcedure
      .input(z.object({ applicationId: z.number() }))
      .query(async ({ input }) => {
        return db.getPackageBundlesByApplicationId(input.applicationId);
      }),
  }),

  // Review Requests Management
  reviewRequests: router({    // Get customers eligible for manual review requests
    getEligibleCustomers: adminProcedure.query(async () => {      const customers = await db.getAllCustomers();
      const reviewsDb = await import('./reviews-db');
      
      // Get all reviews to check who has left reviews
      const allReviews = await reviewsDb.getAllReviews();
      
      // Map customers with review status
      const customersWithStatus = customers.map(customer => {
        const hasLeftReview = allReviews.some(r => 
          r.reviewerEmail?.toLowerCase() === customer.email.toLowerCase()
        );
        
        const lastEmailSent = customer.reviewRequestSent 
          ? new Date(customer.reviewRequestSent)
          : null;
        
        const emailedWithin30Days = lastEmailSent 
          ? (new Date().getTime() - lastEmailSent.getTime()) < (30 * 24 * 60 * 60 * 1000)
          : false;
        
        return {
          ...customer,
          hasLeftReview,
          emailedWithin30Days,
          lastEmailSent,
        };
      });
      
      return customersWithStatus;
    }),

    // Send manual review requests to selected customers
    sendManualRequests: adminProcedure
      .input(z.object({
        customerIds: z.array(z.number()),
      }))
      .mutation(async ({ input }) => {
        const { processAutomatedReviewRequests } = await import('./review-requests');
        const results = {
          sent: 0,
          failed: 0,
          errors: [] as string[],
        };
        
        for (const customerId of input.customerIds) {
          try {
            const customer = await db.getCustomerById(customerId);
            if (!customer) {
              results.failed++;
              results.errors.push(`Customer ${customerId} not found`);
              continue;
            }
            
            // Get customer's most recent order (optional for imported customers)
            const orders = await db.getOrdersByCustomerId(customerId);
            const latestOrder = orders[0]; // Assuming orders are sorted by date desc
            
            // Use order number if available, otherwise use generic identifier
            const orderNumber = latestOrder?.orderNumber || `IMPORTED-${customer.id}`;
            
            await processAutomatedReviewRequests({
              customerId: customer.id,
              customerEmail: customer.email,
              customerName: customer.name,
              orderNumber,
            });
            
            results.sent++;
          } catch (error) {
            results.failed++;
            results.errors.push(
              `Error sending to customer ${customerId}: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
          }
        }
        
        return results;
      }),
  }),

  // ============================================================================
  // Case Studies
  // ============================================================================
  caseStudies: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllCaseStudies();
    }),

    getPublished: publicProcedure.query(async () => {
      return await db.getPublishedCaseStudies();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getCaseStudyById(input.id);
      }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return await db.getCaseStudyBySlug(input.slug);
      }),

    create: adminProcedure
      .input(z.object({
        title: z.string(),
        slug: z.string(),
        summary: z.string().optional(),
        content: z.string(),
        featuredImage: z.string().optional(),
        customerName: z.string().optional(),
        industry: z.string().optional(),
        products: z.string().optional(), // JSON array
        isPublished: z.boolean().optional(),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        metaKeywords: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createCaseStudy({
          ...input,
          createdBy: ctx.user.id,
          publishedAt: input.isPublished ? new Date() : null,
        });
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        slug: z.string().optional(),
        summary: z.string().optional(),
        content: z.string().optional(),
        featuredImage: z.string().optional(),
        customerName: z.string().optional(),
        industry: z.string().optional(),
        products: z.string().optional(),
        isPublished: z.boolean().optional(),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        metaKeywords: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        // Set publishedAt when publishing for first time
        if (data.isPublished) {
          const existing = await db.getCaseStudyById(id);
          if (existing && !existing.publishedAt) {
            (data as any).publishedAt = new Date();
          }
        }
        await db.updateCaseStudy(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteCaseStudy(input.id);
        return { success: true };
      }),
  }),

  // ============================================================================
  // Rental Services
  // ============================================================================
  rentalServices: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllRentalServices();
    }),

    getPublished: publicProcedure.query(async () => {
      return await db.getPublishedRentalServices();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getRentalServiceById(input.id);
      }),

    create: adminProcedure
      .input(z.object({
        title: z.string(),
        description: z.string(),
        shortDescription: z.string().optional(),
        products: z.string().optional(), // JSON array
        pricingInfo: z.string().optional(), // JSON object
        terms: z.string().optional(),
        featuredImage: z.string().optional(),
        displayOrder: z.number().optional(),
        isPublished: z.boolean().optional(),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        metaKeywords: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createRentalService({
          ...input,
          createdBy: ctx.user.id,
          publishedAt: input.isPublished ? new Date() : null,
        });
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        shortDescription: z.string().optional(),
        products: z.string().optional(),
        pricingInfo: z.string().optional(),
        terms: z.string().optional(),
        featuredImage: z.string().optional(),
        displayOrder: z.number().optional(),
        isPublished: z.boolean().optional(),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        metaKeywords: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        if (data.isPublished) {
          const existing = await db.getRentalServiceById(id);
          if (existing && !existing.publishedAt) {
            (data as any).publishedAt = new Date();
          }
        }
        await db.updateRentalService(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteRentalService(input.id);
        return { success: true };
      }),
  }),

  // ============================================================================
  // Rental Requests
  // ============================================================================
  rentalRequests: router({    getAll: adminProcedure.query(async () => {
      return await db.getAllRentalRequests();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getRentalRequestById(input.id);
      }),

    create: publicProcedure
      .input(z.object({
        customerName: z.string(),
        customerEmail: z.string().email(),
        customerPhone: z.string().optional(),
        companyName: z.string().optional(),
        productIds: z.string().optional(), // JSON array
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        duration: z.string().optional(),
        message: z.string().optional(),
        deliveryAddress: z.string().optional(),
        deliveryCity: z.string().optional(),
        deliveryState: z.string().optional(),
        deliveryZip: z.string().optional(),
        deliveryCountry: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createRentalRequest({
          ...input,
          startDate: input.startDate ? new Date(input.startDate) : null,
          endDate: input.endDate ? new Date(input.endDate) : null,
        });
        
        // Send admin notification email
        try {
          const { sendRentalInquiryNotification } = await import('./email');
          let products: Array<{ productId: string; productName: string; quantity: number; duration: string }> = [];
          if (input.productIds) {
            try {
              products = JSON.parse(input.productIds);
            } catch {
              // If not valid JSON, treat as simple product ID list
              products = [{ productId: input.productIds, productName: input.productIds, quantity: 1, duration: input.duration || 'Not specified' }];
            }
          }
          await sendRentalInquiryNotification({
            customerName: input.customerName,
            customerEmail: input.customerEmail,
            customerPhone: input.customerPhone,
            companyName: input.companyName,
            products,
            neededByDate: input.startDate,
            message: input.message,
          });
        } catch (error) {
          console.error('Failed to send rental inquiry notification:', error);
          // Don't fail the request if notification fails
        }
        
        return { success: true, id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["pending", "contacted", "quoted", "confirmed", "active", "completed", "cancelled"]).optional(),
        adminNotes: z.string().optional(),
        quotedPrice: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateRentalRequest(id, data);
        return { success: true };
      }),

    updateStatus: adminProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["pending", "contacted", "quoted", "confirmed", "active", "completed", "cancelled"]),
      }))
      .mutation(async ({ input }) => {
        await db.updateRentalRequestStatus(input.id, input.status);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteRentalRequest(input.id);
        return { success: true };
      }),
  }),

  // ============================================================================
  // Blog Posts
  // ============================================================================
  blogPosts: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllBlogPosts();
    }),

    getPublished: publicProcedure.query(async () => {
      return await db.getPublishedBlogPosts();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getBlogPostById(input.id);
      }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return await db.getBlogPostBySlug(input.slug);
      }),

    getByCategory: publicProcedure
      .input(z.object({ category: z.string() }))
      .query(async ({ input }) => {
        return await db.getBlogPostsByCategory(input.category);
      }),

    create: adminProcedure
      .input(z.object({
        title: z.string(),
        slug: z.string(),
        excerpt: z.string().optional(),
        content: z.string(),
        featuredImage: z.string().optional(),
        author: z.string().optional(),
        category: z.string().optional(),
        tags: z.string().optional(), // JSON array
        isPublished: z.boolean().optional(),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        metaKeywords: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createBlogPost({
          ...input,
          authorId: ctx.user.id,
          publishedAt: input.isPublished ? new Date() : null,
        });
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        slug: z.string().optional(),
        excerpt: z.string().optional(),
        content: z.string().optional(),
        featuredImage: z.string().optional(),
        author: z.string().optional(),
        category: z.string().optional(),
        tags: z.string().optional(),
        isPublished: z.boolean().optional(),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        metaKeywords: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        if (data.isPublished) {
          const existing = await db.getBlogPostById(id);
          if (existing && !existing.publishedAt) {
            (data as any).publishedAt = new Date();
          }
        }
        await db.updateBlogPost(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteBlogPost(input.id);
        return { success: true };
      }),
  }),

  // ============================================================================
  // Social Media Links
  // ============================================================================
  socialMediaLinks: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllSocialMediaLinks();
    }),

    getActive: publicProcedure.query(async () => {
      return await db.getActiveSocialMediaLinks();
    }),

    create: adminProcedure
      .input(z.object({
        platform: z.string(),
        url: z.string(),
        icon: z.string(),
        displayOrder: z.number().optional(),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createSocialMediaLink(input);
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        platform: z.string().optional(),
        url: z.string().optional(),
        icon: z.string().optional(),
        displayOrder: z.number().optional(),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateSocialMediaLink(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteSocialMediaLink(input.id);
        return { success: true };
      }),

    reorder: adminProcedure
      .input(z.object({
        links: z.array(z.object({
          id: z.number(),
          displayOrder: z.number(),
        })),
      }))
      .mutation(async ({ input }) => {
        await db.reorderSocialMediaLinks(input.links);
        return { success: true };
      }),
  }),

  // ============================================================================
  // Static Pages SEO
  // ============================================================================
  staticPagesSeo: router({
    get: publicProcedure
      .input(z.object({ pageSlug: z.string() }))
      .query(async ({ input }) => {
        return await db.getStaticPageSeo(input.pageSlug);
      }),

    getAll: adminProcedure.query(async () => {
      return await db.getAllStaticPagesSeo();
    }),

    upsert: adminProcedure
      .input(z.object({
        pageSlug: z.string(),
        pageName: z.string(),
        seoH1: z.string().optional(),
        seoMetaTitle: z.string().optional(),
        seoMetaDescription: z.string().optional(),
        seoPrimaryKeyword: z.string().optional(),
        seoSecondaryKeywords: z.string().optional(),
        seoLongTailKeywords: z.string().optional(),
        seoHiddenKeywords: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.upsertStaticPageSeo(input);
        return { id };
      }),
  }),

  // FAQ Management
  faqs: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllFAQs();
    }),

    getPublished: publicProcedure.query(async () => {
      return await db.getPublishedFAQs();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getFAQById(input.id);
      }),

    create: adminProcedure
      .input(z.object({
        category: z.string(),
        question: z.string(),
        answer: z.string(),
        displayOrder: z.number().default(0),
        isPublished: z.boolean().default(true),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createFAQ(input);
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        category: z.string().optional(),
        question: z.string().optional(),
        answer: z.string().optional(),
        displayOrder: z.number().optional(),
        isPublished: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateFAQ(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteFAQ(input.id);
        return { success: true };
      }),

    reorder: adminProcedure
      .input(z.object({
        updates: z.array(z.object({
          id: z.number(),
          displayOrder: z.number(),
        })),
      }))
      .mutation(async ({ input }) => {
        for (const update of input.updates) {
          await db.updateFAQ(update.id, { displayOrder: update.displayOrder });
        }
        return { success: true };
      }),

    // FAQ Analytics
    trackView: publicProcedure
      .input(z.object({ faqId: z.number() }))
      .mutation(async ({ input }) => {
        await db.trackFAQView(input.faqId);
        return { success: true };
      }),

    getAnalytics: adminProcedure.query(async () => {
      return await db.getFAQAnalytics();
    }),

    getAnalyticsByCategory: adminProcedure
      .input(z.object({ category: z.string() }))
      .query(async ({ input }) => {
        return await db.getFAQAnalyticsByCategory(input.category);
      }),

    getTopViewed: adminProcedure
      .input(z.object({ limit: z.number().default(10) }))
      .query(async ({ input }) => {
        return await db.getTopViewedFAQs(input.limit);
      }),
  }),

  // Company Settings Management
  companySettings: router({
    get: publicProcedure.query(async () => {
      return await db.getCompanySettings();
    }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        companyName: z.string().optional(),
        tagline: z.string().optional(),
        website: z.string().optional(),
        logoUrl: z.string().optional(),
        founded: z.string().optional(),
        addressStreet: z.string().optional(),
        addressCity: z.string().optional(),
        addressCounty: z.string().optional(),
        addressState: z.string().optional(),
        addressStateFullName: z.string().optional(),
        addressZip: z.string().optional(),
        addressCountry: z.string().optional(),
        phone: z.string().optional(),
        phoneFormatted: z.string().optional(),
        jurisdictionState: z.string().optional(),
        jurisdictionCounty: z.string().optional(),
        socialLinks: z.string().optional(),
        emailSignature: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return await db.updateCompanySettings(id, data);
      }),

    uploadLogo: adminProcedure
      .input(z.object({
        filename: z.string(),
        contentType: z.string(),
        data: z.string(), // base64 encoded
      }))
      .mutation(async ({ input }) => {
        const { storagePut } = await import('./storage');
        
        // Generate unique filename
        const ext = input.filename.split('.').pop() || 'png';
        const uniqueFilename = `company-logo-${Date.now()}.${ext}`;
        const key = `logos/${uniqueFilename}`;
        
        // Convert base64 to buffer
        const buffer = Buffer.from(input.data, 'base64');
        
        // Upload to S3
        const result = await storagePut(key, buffer, input.contentType);
        
        return { url: result.url, key: result.key };
      }),
  }),

  // Company Emails Management
  companyEmails: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllCompanyEmails();
    }),

    getActive: publicProcedure.query(async () => {
      return await db.getActiveCompanyEmails();
    }),

    getByPurpose: publicProcedure
      .input(z.object({ purpose: z.string() }))
      .query(async ({ input }) => {
        return await db.getCompanyEmailByPurpose(input.purpose);
      }),

    create: adminProcedure
      .input(z.object({
        purpose: z.string(),
        email: z.string().email(),
        displayName: z.string().optional(),
        description: z.string().optional(),
        isActive: z.boolean().default(true),
      }))
      .mutation(async ({ input }) => {
        return await db.createCompanyEmail(input);
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        purpose: z.string().optional(),
        email: z.string().email().optional(),
        displayName: z.string().optional(),
        description: z.string().optional(),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return await db.updateCompanyEmail(id, data);
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await db.deleteCompanyEmail(input.id);
      }),
  }),

  // Email Templates Management
  emailTemplates: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllEmailTemplates();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getEmailTemplateById(input.id);
      }),

    getByTemplateId: publicProcedure
      .input(z.object({ templateId: z.string() }))
      .query(async ({ input }) => {
        return await db.getEmailTemplateByTemplateId(input.templateId);
      }),

    getByCategory: adminProcedure
      .input(z.object({ category: z.string() }))
      .query(async ({ input }) => {
        return await db.getEmailTemplatesByCategory(input.category);
      }),

    getActive: publicProcedure.query(async () => {
      return await db.getActiveEmailTemplates();
    }),

    create: adminProcedure
      .input(z.object({
        templateId: z.string(),
        name: z.string(),
        description: z.string().optional(),
        category: z.string(),
        subject: z.string(),
        bodyHtml: z.string(),
        headerHtml: z.string().optional(),
        footerHtml: z.string().optional(),
        variables: z.string().optional(),
        senderPurpose: z.string().optional(),
        isActive: z.boolean().default(true),
      }))
      .mutation(async ({ input }) => {
        return await db.createEmailTemplate(input);
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        templateId: z.string().optional(),
        name: z.string().optional(),
        description: z.string().optional(),
        category: z.string().optional(),
        subject: z.string().optional(),
        bodyHtml: z.string().optional(),
        headerHtml: z.string().optional(),
        footerHtml: z.string().optional(),
        variables: z.string().optional(),
        senderPurpose: z.string().optional(),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return await db.updateEmailTemplate(id, data);
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await db.deleteEmailTemplate(input.id);
      }),

    resetToDefault: adminProcedure
      .input(z.object({
        id: z.number(),
        defaultSubject: z.string(),
        defaultBodyHtml: z.string(),
        defaultHeaderHtml: z.string().optional(),
        defaultFooterHtml: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, defaultSubject, defaultBodyHtml, defaultHeaderHtml, defaultFooterHtml } = input;
        return await db.resetEmailTemplateToDefault(id, {
          subject: defaultSubject,
          bodyHtml: defaultBodyHtml,
          headerHtml: defaultHeaderHtml,
          footerHtml: defaultFooterHtml,
        });
      }),

    seedDefaults: adminProcedure
      .mutation(async () => {
        const { seedEmailTemplates } = await import('./seedEmailTemplates');
        return await seedEmailTemplates();
      }),
  }),

  // Marketing Email Management
  marketingEmail: router({
    // Get customer purchase history
    getCustomerPurchaseHistory: adminProcedure
      .query(async () => {
        return await db.getCustomerPurchaseHistory();
      }),

    // Import customers from JSON data
    importCustomers: adminProcedure
      .input(z.object({
        customers: z.array(z.object({
          email: z.string().email(),
          name: z.string().nullable().optional(),
          company: z.string().nullable().optional(),
          item_purchased: z.string().nullable().optional(),
          purchase_date: z.string().nullable().optional(),
          item_count: z.number().optional(),
          total_purchases: z.number().optional(),
          marketing_opt_in: z.boolean(),
        })),
      }))
      .mutation(async ({ input }) => {
        const { customers } = input;
        let imported = 0;
        let skipped = 0;
        
        for (const customer of customers) {
          // Check if already exists
          const existing = await db.getCustomerPurchaseHistoryByEmail(customer.email);
          if (existing.length > 0) {
            skipped++;
            continue;
          }
          
          await db.createCustomerPurchaseHistory({
            customerEmail: customer.email,
            customerName: customer.name || null,
            companyName: customer.company || null,
            itemPurchased: customer.item_purchased || null,
            purchaseDate: customer.purchase_date ? new Date(customer.purchase_date) : null,
            itemCount: customer.item_count || 0,
            totalPurchases: customer.total_purchases?.toString() || '0',
            emailMarketingOptIn: customer.marketing_opt_in,
            source: 'vendio',
          });
          imported++;
        }
        
        return { imported, skipped, total: customers.length };
      }),

    // Get customers who purchased affected products (for rebranding email)
    getAffectedProductCustomers: adminProcedure
      .query(async () => {
        return await db.getCustomersWithAffectedProducts();
      }),

    // Queue rebranding emails
    queueRebrandingEmails: adminProcedure
      .mutation(async () => {
        const { queueRebrandingEmails } = await import('./marketing-email');
        return await queueRebrandingEmails();
      }),

    // Get email queue status
    getQueueStatus: adminProcedure
      .query(async () => {
        const { getQueueStatus } = await import('./marketing-email');
        return await getQueueStatus();
      }),

    // Get email queue items
    getQueueItems: adminProcedure
      .input(z.object({
        status: z.enum(['pending', 'sent', 'failed', 'cancelled']).optional(),
        limit: z.number().optional().default(100),
      }))
      .query(async ({ input }) => {
        const items = await db.getMarketingEmailQueue(input.status);
        return items.slice(0, input.limit);
      }),

    // Process email queue manually
    processQueue: adminProcedure
      .mutation(async () => {
        const { processMarketingEmailQueue } = await import('./marketing-email');
        return await processMarketingEmailQueue();
      }),

    // Cancel pending emails
    cancelPendingEmails: adminProcedure
      .input(z.object({
        emailType: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await db.cancelPendingMarketingEmails(input.emailType);
      }),

    // Get marketing email settings
    getSettings: adminProcedure
      .query(async () => {
        const { getMarketingEmailSettings } = await import('./marketing-email');
        return await getMarketingEmailSettings();
      }),

    // Update marketing email setting
    updateSetting: adminProcedure
      .input(z.object({
        key: z.string(),
        value: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { updateMarketingEmailSetting } = await import('./marketing-email');
        await updateMarketingEmailSetting(input.key, input.value);
        return { success: true };
      }),

    // Update customer marketing opt-in
    updateCustomerOptIn: adminProcedure
      .input(z.object({
        email: z.string().email(),
        optIn: z.boolean(),
      }))
      .mutation(async ({ input }) => {
        return await db.updateCustomerMarketingOptIn(input.email, input.optIn);
      }),

    // Get recent email send tracking
    getRecentSendTracking: adminProcedure
      .input(z.object({
        days: z.number().optional().default(7),
      }))
      .query(async ({ input }) => {
        return await db.getRecentEmailSendTracking(input.days);
      }),

    // Get single email preview
    getEmailPreview: adminProcedure
      .input(z.object({
        emailId: z.number(),
      }))
      .query(async ({ input }) => {
        const items = await db.getMarketingEmailQueue();
        const email = items.find(e => e.id === input.emailId);
        if (!email) throw new TRPCError({ code: 'NOT_FOUND', message: 'Email not found' });
        return email;
      }),

    // Send a single queued email manually
    sendSingleEmail: adminProcedure
      .input(z.object({
        emailId: z.number(),
      }))
      .mutation(async ({ input }) => {
        const { sendEmail } = await import('./smtp-email');
        const { marketingEmailQueue } = await import('../drizzle/schema');
        const { eq, sql } = await import('drizzle-orm');
        
        const items = await db.getMarketingEmailQueue();
        const email = items.find(e => e.id === input.emailId);
        
        if (!email) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Email not found' });
        }
        
        if (email.status !== 'pending') {
          throw new TRPCError({ code: 'BAD_REQUEST', message: `Email is already ${email.status}` });
        }
        
        try {
          const success = await sendEmail({
            to: email.customerEmail,
            subject: email.subject,
            html: email.htmlContent,
          });
          
          if (success) {
            await db.updateMarketingEmailStatus(input.emailId, 'sent');
            return { success: true, message: `Email sent to ${email.customerEmail}` };
          } else {
            await db.updateMarketingEmailStatus(input.emailId, 'failed', 'Email send returned false');
            throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to send email' });
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          await db.updateMarketingEmailStatus(input.emailId, 'failed', errorMessage);
          throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: errorMessage });
        }
      }),

    // Preview rebranding email HTML
    previewRebrandingEmail: adminProcedure
      .input(z.object({
        customerName: z.string().optional(),
      }))
      .query(async ({ input }) => {
        const { generateRebrandingEmailHTML } = await import('./marketing-email');
        return {
          html: generateRebrandingEmailHTML(input.customerName || 'Valued Customer'),
          subject: 'Important Product Update - Sports Radar Ltd Product Names',
        };
      }),

    // Update email content (subject, htmlContent, includeUnsubscribe)
    updateEmailContent: adminProcedure
      .input(z.object({
        emailId: z.number(),
        subject: z.string().optional(),
        htmlContent: z.string().optional(),
        includeUnsubscribe: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { emailId, ...updates } = input;
        return await db.updateMarketingEmailContent(emailId, updates);
      }),

    // Send multiple selected emails (respects daily limit)
    sendSelectedEmails: adminProcedure
      .input(z.object({
        emailIds: z.array(z.number()),
      }))
      .mutation(async ({ input }) => {
        const { sendEmail } = await import('./smtp-email');
        const { getRemainingEmailSendsToday, addUnsubscribeFooter } = await import('./marketing-email');
        
        const remaining = await getRemainingEmailSendsToday();
        const toSend = input.emailIds.slice(0, remaining);
        
        if (toSend.length === 0) {
          throw new TRPCError({ 
            code: 'BAD_REQUEST', 
            message: `Daily email limit reached. ${remaining} emails remaining today.` 
          });
        }
        
        const items = await db.getMarketingEmailQueue();
        let sent = 0;
        let failed = 0;
        const results: Array<{ id: number; success: boolean; error?: string }> = [];
        
        for (const emailId of toSend) {
          const email = items.find(e => e.id === emailId);
          if (!email || email.status !== 'pending') {
            results.push({ id: emailId, success: false, error: 'Not found or not pending' });
            continue;
          }
          
          try {
            // Apply unsubscribe footer based on email setting
            let htmlToSend = email.htmlContent;
            if (email.includeUnsubscribe) {
              htmlToSend = await addUnsubscribeFooter(email.htmlContent, email.customerEmail);
            }
            
            const success = await sendEmail({
              to: email.customerEmail,
              subject: email.subject,
              html: htmlToSend,
            });
            
            if (success) {
              await db.updateMarketingEmailStatus(emailId, 'sent');
              sent++;
              results.push({ id: emailId, success: true });
            } else {
              await db.updateMarketingEmailStatus(emailId, 'failed', 'Email send returned false');
              failed++;
              results.push({ id: emailId, success: false, error: 'Send failed' });
            }
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            await db.updateMarketingEmailStatus(emailId, 'failed', errorMessage);
            failed++;
            results.push({ id: emailId, success: false, error: errorMessage });
          }
        }
        
        const skipped = input.emailIds.length - toSend.length;
        return { 
          sent, 
          failed, 
          skipped,
          message: skipped > 0 
            ? `Sent ${sent}, failed ${failed}, skipped ${skipped} (daily limit)` 
            : `Sent ${sent}, failed ${failed}`,
          results 
        };
      }),

    // Get today's send count and limit
    getTodaySendStatus: adminProcedure
      .query(async () => {
        const { getRemainingEmailSendsToday, getQueueStatus } = await import('./marketing-email');
        const remaining = await getRemainingEmailSendsToday();
        const status = await getQueueStatus();
        return {
          todaySent: status.todaySent,
          todayLimit: status.todayLimit,
          todayRemaining: remaining,
        };
      }),
  }),

  // SEO Verification Codes Management
  seoVerification: router({
    getAll: adminProcedure.query(async () => {
      return await db.getSeoVerificationCodes();
    }),

    getActive: publicProcedure.query(async () => {
      return await db.getActiveSeoVerificationCodes();
    }),

    upsert: adminProcedure
      .input(z.object({
        searchEngine: z.string(),
        verificationCode: z.string(),
        metaTagName: z.string(),
        isActive: z.boolean().default(true),
      }))
      .mutation(async ({ input }) => {
        return await db.upsertSeoVerificationCode(
          input.searchEngine,
          input.verificationCode,
          input.metaTagName,
          input.isActive
        );
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteSeoVerificationCode(input.id);
        return { success: true };
      }),
  }),

  // SEO Backlinks Management
  seoBacklinks: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllSeoBacklinks();
    }),

    getActive: publicProcedure.query(async () => {
      return await db.getActiveSeoBacklinks();
    }),

    create: adminProcedure
      .input(z.object({
        url: z.string(),
        anchorText: z.string(),
        description: z.string().optional(),
        category: z.string().optional(),
        isActive: z.boolean().default(true),
        displayOrder: z.number().default(0),
      }))
      .mutation(async ({ input }) => {
        return await db.createSeoBacklink(input);
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        url: z.string().optional(),
        anchorText: z.string().optional(),
        description: z.string().optional(),
        category: z.string().optional(),
        isActive: z.boolean().optional(),
        displayOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateSeoBacklink(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteSeoBacklink(input.id);
        return { success: true };
      }),
  }),

  // FAQ Category Ordering
  faqCategoryOrders: router({
    getAll: publicProcedure.query(async () => {
      return await db.getFaqCategoryOrders();
    }),

    update: adminProcedure
      .input(z.object({
        orders: z.array(z.object({
          category: z.string(),
          displayOrder: z.number(),
        })),
      }))
      .mutation(async ({ input }) => {
        for (const order of input.orders) {
          await db.updateFaqCategoryOrder(order.category, order.displayOrder);
        }
        return { success: true };
      }),
  }),

  // Company Policies Management
  policies: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllPolicies();
    }),

    getPublished: publicProcedure.query(async () => {
      return await db.getPublishedPolicies();
    }),

    getByType: publicProcedure
      .input(z.object({ policyType: z.string() }))
      .query(async ({ input }) => {
        return await db.getPolicyByType(input.policyType);
      }),

    upsert: adminProcedure
      .input(z.object({
        policyType: z.string(),
        title: z.string(),
        content: z.string(),
        lastUpdatedBy: z.string().optional(),
        isPublished: z.boolean().default(true),
      }))
      .mutation(async ({ input, ctx }) => {
        return await db.upsertPolicy(
          input.policyType,
          input.title,
          input.content,
          input.lastUpdatedBy || ctx.user?.name,
          input.isPublished
        );
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deletePolicy(input.id);
        return { success: true };
      }),
  }),

  // Company Holidays Management
  holidays: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllHolidays();
    }),

    getUpcoming: publicProcedure
      .input(z.object({ daysAhead: z.number().default(30) }).optional())
      .query(async ({ input }) => {
        return await db.getUpcomingHolidays(input?.daysAhead || 30);
      }),

    getAffectingShipping: publicProcedure.query(async () => {
      return await db.getHolidaysAffectingShipping();
    }),

    create: adminProcedure
      .input(z.object({
        name: z.string(),
        date: z.string().transform(s => new Date(s)),
        isRecurring: z.boolean().default(false),
        affectsShipping: z.boolean().default(true),
        showNotice: z.boolean().default(true),
        noticeMessage: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await db.createHoliday(input);
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        date: z.string().transform(s => new Date(s)).optional(),
        isRecurring: z.boolean().optional(),
        affectsShipping: z.boolean().optional(),
        showNotice: z.boolean().optional(),
        noticeMessage: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateHoliday(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteHoliday(input.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;

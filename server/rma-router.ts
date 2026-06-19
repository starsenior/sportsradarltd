/**
 * RMA Router - tRPC endpoints for Return Merchandise Authorization management
 */

import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from './_core/trpc';
import { TRPCError } from '@trpc/server';
import * as db from './db';
import { storagePut } from './storage';
import { nanoid } from 'nanoid';
import * as rmaSquare from './rmaSquare';
import * as rmaVeeqo from './rmaVeeqo';
import { generateRMAPdf, generateRMALabel } from './rmaPdfGenerator';
import * as rmaEmail from './rmaEmail';

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

export const rmaRouter = router({
  // ============================================================================
  // Public/Customer Endpoints
  // ============================================================================

  // Get registrable products for dropdown
  getRegistrableProducts: publicProcedure.query(async () => {
    // Get products from the registrable_products table
    const registrableProducts = await db.getAllRegistrableProducts();
    // Map to the format expected by the RMA form
    return registrableProducts.map(p => ({
      id: p.id,
      modelNumber: p.modelNumber,
      productName: p.modelNumber, // registrable_products only has modelNumber, no separate name
      category: p.category,
    }));
  }),

  // Submit RMA request (customer-facing)
  submitRequest: publicProcedure
    .input(z.object({
      // Contact info
      email: z.string().email(),
      phone: z.string().min(10),
      
      // Billing address
      billingName: z.string().min(1),
      billingAddress1: z.string().min(1),
      billingAddress2: z.string().optional(),
      billingCity: z.string().min(1),
      billingState: z.string().min(1),
      billingZip: z.string().min(1),
      billingCountry: z.string().default('USA'),
      
      // Shipping address (return address)
      shippingName: z.string().min(1),
      shippingAddress1: z.string().min(1),
      shippingAddress2: z.string().optional(),
      shippingCity: z.string().min(1),
      shippingState: z.string().min(1),
      shippingZip: z.string().min(1),
      shippingCountry: z.string().default('USA'),
      
      // Items
      items: z.array(z.object({
        productType: z.enum(['registered', 'other']),
        registrableProductId: z.number().optional(),
        modelNumber: z.string().min(1),
        serialNumber: z.string().optional(),
        quantity: z.number().min(1).default(1),
        problemDescription: z.string().min(10),
        // For "other" products
        customProductName: z.string().optional(),
        customShippingWeight: z.number().optional(),
        customPackageLength: z.number().optional(),
        customPackageWidth: z.number().optional(),
        customPackageHeight: z.number().optional(),
        customHsCode: z.string().optional(),
      })).min(1),
      
      // Return shipping selection
      returnShippingCarrier: z.string().optional(),
      returnShippingService: z.string().optional(),
      returnShippingCost: z.number().optional(),
      returnShippingEstimatedDays: z.number().optional(),
      returnShippingGuaranteed: z.boolean().optional(),
    }))
    .mutation(async ({ input }) => {
      const { items, ...requestData } = input;
      
      // Check if customer exists and mark as converted if imported
      const existingCustomer = await db.getCustomerByEmail(input.email);
      if (existingCustomer && existingCustomer.isImported && !existingCustomer.convertedAt) {
        await db.markCustomerConverted(existingCustomer.id);
      }
      
      // Create RMA request
      const { insertId, rmaNumber } = await db.createRmaRequest(requestData as any);
      
      // Add items
      for (const item of items) {
        await db.addRmaItem({
          rmaId: insertId,
          ...item,
        } as any);
        
        // If "other" product, save to custom products for future reference
        if (item.productType === 'other' && item.customProductName) {
          await db.upsertCustomRmaProduct({
            modelNumber: item.modelNumber,
            productName: item.customProductName,
            shippingWeight: item.customShippingWeight,
            packageLength: item.customPackageLength,
            packageWidth: item.customPackageWidth,
            packageHeight: item.customPackageHeight,
            hsCode: item.customHsCode,
          });
        }
      }
      
      // Send confirmation emails
      try {
        await rmaEmail.sendRmaConfirmationEmail({
          rmaId: insertId,
          rmaNumber,
          customerEmail: requestData.email,
          customerName: requestData.billingName,
          items: items.map(i => ({
            modelNumber: i.modelNumber,
            problemDescription: i.problemDescription,
          })),
        });
        
        await rmaEmail.sendAdminRmaNotification({
          rmaId: insertId,
          rmaNumber,
          customerName: requestData.billingName,
          customerEmail: requestData.email,
          customerPhone: requestData.phone,
          items: items.map(i => ({
            modelNumber: i.modelNumber,
            problemDescription: i.problemDescription,
          })),
        });
      } catch (emailError) {
        console.error('Failed to send RMA confirmation emails:', emailError);
      }
      
      return { rmaNumber, rmaId: insertId };
    }),

  // Upload image for RMA
  uploadImage: publicProcedure
    .input(z.object({
      rmaId: z.number(),
      rmaItemId: z.number().optional(),
      fileName: z.string(),
      fileData: z.string(), // Base64 encoded
      mimeType: z.string(),
      description: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { rmaId, rmaItemId, fileName, fileData, mimeType, description } = input;
      
      // Decode base64
      const buffer = Buffer.from(fileData, 'base64');
      
      // Generate unique key
      const ext = fileName.split('.').pop() || 'jpg';
      const key = `rma/${rmaId}/${nanoid()}.${ext}`;
      
      // Upload to S3
      const { url } = await storagePut(key, buffer, mimeType);
      
      // Save to database
      const { insertId } = await db.addRmaImage({
        rmaId,
        rmaItemId,
        imageUrl: url,
        imageKey: key,
        fileName,
        fileSize: buffer.length,
        mimeType,
        description,
        uploadedBy: 'customer',
      });
      
      return { id: insertId, url };
    }),

  // Get RMA status (customer can check their RMA)
  getStatus: publicProcedure
    .input(z.object({
      rmaNumber: z.string(),
      email: z.string().email(),
    }))
    .query(async ({ input }) => {
      const rma = await db.getRmaRequestByNumber(input.rmaNumber);
      
      if (!rma || rma.email.toLowerCase() !== input.email.toLowerCase()) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      const items = await db.getRmaItemsByRmaId(rma.id);
      const statusHistory = await db.getRmaStatusHistory(rma.id);
      
      return {
        rmaNumber: rma.rmaNumber,
        status: rma.status,
        isWarrantyCovered: rma.isWarrantyCovered,
        totalCharges: rma.totalCharges,
        paymentStatus: rma.paymentStatus,
        trackingNumber: rma.trackingNumber,
        trackingCarrier: rma.trackingCarrier,
        customerReturnTrackingNumber: rma.customerReturnTrackingNumber,
        customerReturnCarrier: rma.customerReturnCarrier,
        items: items.map(item => ({
          modelNumber: item.modelNumber,
          quantity: item.quantity,
          problemDescription: item.problemDescription,
          itemStatus: item.itemStatus,
        })),
        statusHistory: statusHistory.map(h => ({
          status: h.newStatus,
          date: h.createdAt,
          notes: h.notes,
        })),
        createdAt: rma.createdAt,
      };
    }),

  // Update customer return tracking (customer can add their tracking number)
  updateCustomerTracking: publicProcedure
    .input(z.object({
      rmaNumber: z.string(),
      email: z.string().email(),
      trackingNumber: z.string().min(1),
      carrier: z.string().min(1),
    }))
    .mutation(async ({ input }) => {
      const rma = await db.getRmaRequestByNumber(input.rmaNumber);
      
      if (!rma || rma.email.toLowerCase() !== input.email.toLowerCase()) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      await db.updateRmaRequest(rma.id, {
        customerReturnTrackingNumber: input.trackingNumber,
        customerReturnCarrier: input.carrier,
        customerReturnShippedDate: new Date(),
      });
      
      return { success: true };
    }),

  // Get all RMAs for logged-in customer
  getMyRmas: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user.email) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Please log in to view your RMAs' });
    }
    
    const rmas = await db.getRmaRequestsByEmail(ctx.user.email);
    
    // Get items for each RMA
    const rmasWithItems = await Promise.all(rmas.map(async (rma) => {
      const items = await db.getRmaItemsByRmaId(rma.id);
      const chargeItems = await db.getRmaChargeItemsByRmaId(rma.id);
      return {
        id: rma.id,
        rmaNumber: rma.rmaNumber,
        status: rma.status,
        isWarrantyCovered: rma.isWarrantyCovered,
        warrantyNotes: rma.warrantyNotes,
        totalCharges: rma.totalCharges,
        paymentStatus: rma.paymentStatus,
        paymentUrl: rma.paymentUrl,
        trackingNumber: rma.trackingNumber,
        trackingCarrier: rma.trackingCarrier,
        customerReturnTrackingNumber: rma.customerReturnTrackingNumber,
        customerReturnCarrier: rma.customerReturnCarrier,
        evaluationNotes: rma.evaluationNotes,
        evaluatedAt: rma.evaluatedAt,
        receivedAt: rma.receivedAt,
        repairedAt: rma.repairedAt,
        shippedDate: rma.shippedDate,
        deliveredDate: rma.deliveredDate,
        createdAt: rma.createdAt,
        items: items.map(item => ({
          modelNumber: item.modelNumber,
          quantity: item.quantity,
          problemDescription: item.problemDescription,
          itemStatus: item.itemStatus,
          itemCharges: item.itemCharges,
          itemNotes: item.itemNotes,
        })),
        chargeItems: chargeItems.map(ci => ({
          description: ci.description,
          chargeType: ci.chargeType,
          quantity: ci.quantity,
          unitPrice: ci.unitPrice,
          totalPrice: ci.totalPrice,
        })),
      };
    }));
    
    return rmasWithItems;
  }),

  // ============================================================================
  // Admin Endpoints
  // ============================================================================

  // Get all RMA requests
  adminGetAll: adminProcedure
    .input(z.object({
      status: z.string().optional(),
      limit: z.number().optional(),
      offset: z.number().optional(),
    }).optional())
    .query(async ({ input }) => {
      return await db.getAllRmaRequests(input);
    }),

  // Get single RMA with all details
  adminGetById: adminProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const rma = await db.getRmaRequestById(input.id);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      const items = await db.getRmaItemsByRmaId(rma.id);
      const images = await db.getRmaImagesByRmaId(rma.id);
      const chargeItems = await db.getRmaChargeItemsByRmaId(rma.id);
      const statusHistory = await db.getRmaStatusHistory(rma.id);
      const emailLogs = await db.getRmaEmailLogs(rma.id);
      const shippingPackages = await db.getRmaShippingPackages(rma.id);
      
      return {
        ...rma,
        items,
        images,
        chargeItems,
        statusHistory,
        emailLogs,
        shippingPackages,
      };
    }),

  // Update RMA status
  adminUpdateStatus: adminProcedure
    .input(z.object({
      id: z.number(),
      status: z.enum([
        'submitted', 'received', 'evaluating', 'pending_payment',
        'paid', 'repairing', 'completed', 'shipping', 'delivered', 'cancelled'
      ]),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, status, notes } = input;
      
      const updateData: any = { status };
      
      // Set timestamps based on status
      const now = new Date();
      switch (status) {
        case 'received':
          updateData.receivedAt = now;
          break;
        case 'evaluating':
          updateData.evaluatedAt = now;
          break;
        case 'completed':
          updateData.repairedAt = now;
          // Set 90-day repair warranty
          const warrantyExpires = new Date(now);
          warrantyExpires.setDate(warrantyExpires.getDate() + 90);
          updateData.repairWarrantyExpires = warrantyExpires;
          break;
        case 'shipping':
          updateData.shippedDate = now;
          break;
        case 'delivered':
          updateData.deliveredDate = now;
          break;
      }
      
      await db.updateRmaRequest(id, updateData, ctx.user.id);
      
      // Add notes to status history if provided
      if (notes) {
        const rma = await db.getRmaRequestById(id);
        // Notes are added via the updateRmaRequest function
      }
      
      return { success: true };
    }),

  // Update warranty status
  adminUpdateWarranty: adminProcedure
    .input(z.object({
      id: z.number(),
      isWarrantyCovered: z.boolean(),
      warrantyNotes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, isWarrantyCovered, warrantyNotes } = input;
      
      const updateData: any = {
        isWarrantyCovered,
        warrantyNotes,
      };
      
      // If warranty covered, no payment required
      if (isWarrantyCovered) {
        updateData.paymentStatus = 'not_required';
      }
      
      await db.updateRmaRequest(id, updateData, ctx.user.id);
      
      return { success: true };
    }),

  // Update admin notes/diagnosis
  adminUpdateNotes: adminProcedure
    .input(z.object({
      id: z.number(),
      adminNotes: z.string().optional(),
      evaluationNotes: z.string().optional(),
      repairNotes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...notes } = input;
      await db.updateRmaRequest(id, notes, ctx.user.id);
      return { success: true };
    }),

  // Update RMA item status
  adminUpdateItem: adminProcedure
    .input(z.object({
      id: z.number(),
      itemStatus: z.enum(['pending', 'evaluated', 'repaired', 'replaced', 'unrepairable']).optional(),
      itemCharges: z.string().optional(),
      itemNotes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateRmaItem(id, data as any);
      return { success: true };
    }),

  // Mark item as received with optional email notification
  adminMarkItemReceived: adminProcedure
    .input(z.object({
      itemId: z.number(),
      condition: z.enum(['as_described', 'different_than_described', 'damaged_in_shipping']),
      notes: z.string().optional(),
      sendEmail: z.boolean().default(true),
    }))
    .mutation(async ({ input }) => {
      // Get the item and its RMA
      const item = await db.getRmaItemById(input.itemId);
      if (!item) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });
      }
      
      const rma = await db.getRmaRequestById(item.rmaId);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      // Update the item as received
      await db.updateRmaItem(input.itemId, {
        itemReceived: true,
        itemReceivedAt: new Date(),
        itemReceivedCondition: input.condition,
        itemReceivedNotes: input.notes || null,
      });
      
      // Check if all items are now received
      const allItems = await db.getRmaItemsByRmaId(item.rmaId);
      const allReceived = allItems.every(i => i.id === input.itemId || i.itemReceived);
      
      // If all items received, update RMA status to 'received'
      if (allReceived && rma.status === 'submitted') {
        await db.updateRmaRequest(item.rmaId, { status: 'received', receivedAt: new Date() });
        await db.createRmaStatusHistory({
          rmaId: item.rmaId,
          previousStatus: 'submitted',
          newStatus: 'received',
          notes: 'All items received',
        });
      }
      
      // Send email notification if requested
      let emailSent = false;
      if (input.sendEmail) {
        try {
          await rmaEmail.sendItemReceivedEmail({
            rmaNumber: rma.rmaNumber,
            customerEmail: rma.email,
            customerName: rma.billingName,
            itemModelNumber: item.modelNumber,
            condition: input.condition,
            conditionNotes: input.notes,
            allItemsReceived: allReceived,
          });
          emailSent = true;
        } catch (error) {
          console.error('Failed to send item received email:', error);
        }
      }
      
      return { success: true, emailSent, allItemsReceived: allReceived };
    }),

  // ============================================================================
  // Shipping Packages Management
  // ============================================================================

  // Get shipping packages for RMA
  adminGetShippingPackages: adminProcedure
    .input(z.object({ rmaId: z.number() }))
    .query(async ({ input }) => {
      return await db.getRmaShippingPackages(input.rmaId);
    }),

  // Add shipping package
  adminAddShippingPackage: adminProcedure
    .input(z.object({
      rmaId: z.number(),
      description: z.string().optional(),
      length: z.number().min(1),
      width: z.number().min(1),
      height: z.number().min(1),
      weight: z.number().min(1),
      dimensionSource: z.enum(['product', 'manual']).default('manual'),
      sourceProductId: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      const { insertId } = await db.addRmaShippingPackage(input as any);
      return { id: insertId };
    }),

  // Update shipping package
  adminUpdateShippingPackage: adminProcedure
    .input(z.object({
      id: z.number(),
      description: z.string().optional(),
      length: z.number().min(1).optional(),
      width: z.number().min(1).optional(),
      height: z.number().min(1).optional(),
      weight: z.number().min(1).optional(),
      trackingNumber: z.string().optional(),
      trackingCarrier: z.string().optional(),
      labelUrl: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateRmaShippingPackage(id, data as any);
      return { success: true };
    }),

  // Delete shipping package
  adminDeleteShippingPackage: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteRmaShippingPackage(input.id);
      return { success: true };
    }),

  // Add package from product dimensions
  adminAddPackageFromProduct: adminProcedure
    .input(z.object({
      rmaId: z.number(),
      productId: z.number(),
      description: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      // Get product dimensions
      const product = await db.getProductById(input.productId);
      if (!product) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      }
      
      const { insertId } = await db.addRmaShippingPackage({
        rmaId: input.rmaId,
        description: input.description || product.name,
        length: product.packageLength || 12,
        width: product.packageWidth || 10,
        height: product.packageHeight || 6,
        weight: product.shippingWeight || 5,
        dimensionSource: 'product',
        sourceProductId: product.id,
      } as any);
      
      return { id: insertId };
    }),

  // ============================================================================
  // Charge Items Management
  // ============================================================================

  // Add charge item to RMA
  adminAddChargeItem: adminProcedure
    .input(z.object({
      rmaId: z.number(),
      rmaItemId: z.number().optional(),
      masterRepairItemId: z.number().optional(),
      itemNumber: z.string(),
      chargeType: z.enum(['labor', 'parts', 'shipping', 'other']),
      description: z.string(),
      quantity: z.number().min(1).default(1),
      unitPrice: z.string(),
    }))
    .mutation(async ({ input }) => {
      const { rmaId, quantity, unitPrice, ...rest } = input;
      
      const unitPriceNum = parseFloat(unitPrice);
      const totalPrice = (quantity * unitPriceNum).toFixed(2);
      
      const { insertId } = await db.addRmaChargeItem({
        rmaId,
        quantity,
        unitPrice,
        totalPrice,
        ...rest,
      } as any);
      
      // Recalculate totals
      await db.calculateRmaTotalCharges(rmaId);
      
      return { id: insertId };
    }),

  // Update charge item
  adminUpdateChargeItem: adminProcedure
    .input(z.object({
      id: z.number(),
      rmaId: z.number(),
      quantity: z.number().min(1).optional(),
      unitPrice: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, rmaId, quantity, unitPrice } = input;
      
      const updateData: any = {};
      
      if (quantity !== undefined) {
        updateData.quantity = quantity;
      }
      if (unitPrice !== undefined) {
        updateData.unitPrice = unitPrice;
      }
      
      // Recalculate total if quantity or price changed
      if (quantity !== undefined || unitPrice !== undefined) {
        const existing = await db.getRmaChargeItemsByRmaId(rmaId);
        const item = existing.find(i => i.id === id);
        if (item) {
          const qty = quantity ?? item.quantity;
          const price = unitPrice ? parseFloat(unitPrice) : parseFloat(item.unitPrice?.toString() || '0');
          updateData.totalPrice = (qty * price).toFixed(2);
        }
      }
      
      await db.updateRmaChargeItem(id, updateData);
      
      // Recalculate RMA totals
      await db.calculateRmaTotalCharges(rmaId);
      
      return { success: true };
    }),

  // Delete charge item
  adminDeleteChargeItem: adminProcedure
    .input(z.object({
      id: z.number(),
      rmaId: z.number(),
    }))
    .mutation(async ({ input }) => {
      await db.deleteRmaChargeItem(input.id);
      
      // Recalculate totals
      await db.calculateRmaTotalCharges(input.rmaId);
      
      return { success: true };
    }),

  // ============================================================================
  // Master Repair Items Management
  // ============================================================================

  // Get all master repair items
  getMasterRepairItems: adminProcedure.query(async () => {
    return await db.getAllMasterRepairItems();
  }),

  // Get active master repair items (for dropdown)
  getActiveMasterRepairItems: adminProcedure.query(async () => {
    return await db.getMasterRepairItems();
  }),

  // Create master repair item
  adminCreateMasterRepairItem: adminProcedure
    .input(z.object({
      itemNumber: z.string().min(1),
      category: z.enum(['labor', 'parts', 'shipping', 'other']),
      description: z.string().min(1),
      defaultPrice: z.string(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { insertId } = await db.createMasterRepairItem(input as any);
      return { id: insertId };
    }),

  // Update master repair item
  adminUpdateMasterRepairItem: adminProcedure
    .input(z.object({
      id: z.number(),
      itemNumber: z.string().optional(),
      category: z.enum(['labor', 'parts', 'shipping', 'other']).optional(),
      description: z.string().optional(),
      defaultPrice: z.string().optional(),
      isActive: z.boolean().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateMasterRepairItem(id, data as any);
      return { success: true };
    }),

  // Delete master repair item (soft delete)
  adminDeleteMasterRepairItem: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteMasterRepairItem(input.id);
      return { success: true };
    }),

  // ============================================================================
  // Image Management
  // ============================================================================

  // Admin upload image
  adminUploadImage: adminProcedure
    .input(z.object({
      rmaId: z.number(),
      rmaItemId: z.number().optional(),
      fileName: z.string(),
      fileData: z.string(), // Base64 encoded
      mimeType: z.string(),
      description: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { rmaId, rmaItemId, fileName, fileData, mimeType, description } = input;
      
      // Decode base64
      const buffer = Buffer.from(fileData, 'base64');
      
      // Generate unique key
      const ext = fileName.split('.').pop() || 'jpg';
      const key = `rma/${rmaId}/admin-${nanoid()}.${ext}`;
      
      // Upload to S3
      const { url } = await storagePut(key, buffer, mimeType);
      
      // Save to database
      const { insertId } = await db.addRmaImage({
        rmaId,
        rmaItemId,
        imageUrl: url,
        imageKey: key,
        fileName,
        fileSize: buffer.length,
        mimeType,
        description,
        uploadedBy: 'admin',
      });
      
      return { id: insertId, url };
    }),

  // Delete image
  adminDeleteImage: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteRmaImage(input.id);
      return { success: true };
    }),

  // ============================================================================
  // Custom Products
  // ============================================================================

  // Get custom RMA products
  getCustomProducts: adminProcedure.query(async () => {
    return await db.getCustomRmaProducts();
  }),

  // ============================================================================
  // Payment Processing
  // ============================================================================

  // Create payment link for RMA charges
  adminCreatePaymentLink: adminProcedure
    .input(z.object({
      rmaId: z.number(),
    }))
    .mutation(async ({ input }) => {
      // Get RMA details
      const rma = await db.getRmaById(input.rmaId);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      const totalCharges = parseFloat(rma.totalCharges || '0');
      if (totalCharges <= 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'No charges to pay' });
      }
      
      // Get charge items for line items
      const chargeItems = await db.getRmaChargeItems(input.rmaId);
      
      // Create Square invoice
      const result = await rmaSquare.createRMAInvoice({
        rmaId: input.rmaId,
        rmaNumber: rma.rmaNumber,
        customerEmail: rma.email,
        customerName: rma.billingName || 'Customer',
        lineItems: chargeItems.map(item => ({
          itemNumber: item.itemNumber || '',
          description: item.description || '',
          quantity: item.quantity || 1,
          unitPrice: parseFloat(item.unitPrice || '0'),
        })),
        sendEmail: true,
      });
      
      if (!result.success) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: result.error || 'Failed to create invoice' });
      }
      
      // Update RMA with payment info
      await db.updateRmaRequest(input.rmaId, {
        paymentStatus: 'pending',
        squareInvoiceId: result.invoiceId,
        paymentUrl: result.invoiceUrl,
      });
      
      // Update status to pending_payment
      await db.updateRmaStatus(input.rmaId, 'pending_payment');
      
      // Send payment required email
      try {
        await rmaEmail.sendRmaPaymentRequiredEmail({
          rmaId: input.rmaId,
          rmaNumber: rma.rmaNumber,
          customerEmail: rma.email,
          customerName: rma.billingName || 'Customer',
          diagnosisNotes: rma.diagnosisNotes || undefined,
          charges: chargeItems.map(item => ({
            description: item.description || '',
            quantity: item.quantity || 1,
            unitPrice: parseFloat(item.unitPrice || '0'),
            totalPrice: parseFloat(item.totalPrice || '0'),
          })),
          totalCharges: totalCharges,
          paymentUrl: result.invoiceUrl || '',
        });
      } catch (emailError) {
        console.error('Failed to send payment required email:', emailError);
      }
      
      return {
        success: true,
        invoiceId: result.invoiceId,
        invoiceNumber: result.invoiceNumber,
        invoiceUrl: result.invoiceUrl,
      };
    }),

  // Check payment status
  adminCheckPaymentStatus: adminProcedure
    .input(z.object({ rmaId: z.number() }))
    .mutation(async ({ input }) => {
      const rma = await db.getRmaById(input.rmaId);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      if (!rma.squareInvoiceId) {
        return { status: 'no_invoice' };
      }
      
      const result = await rmaSquare.checkRMAPaymentStatus({
        invoiceId: rma.squareInvoiceId,
      });
      
      if (result.status === 'paid' && rma.paymentStatus !== 'paid') {
        // Update RMA payment status
        await db.updateRmaRequest(input.rmaId, {
          paymentStatus: 'paid',
          paidAt: result.paidAt || new Date(),
        });
        await db.updateRmaStatus(input.rmaId, 'paid');
        
        // Send payment received email
        try {
          await rmaEmail.sendRmaPaymentReceivedEmail({
            rmaId: input.rmaId,
            rmaNumber: rma.rmaNumber,
            customerEmail: rma.email,
            customerName: rma.billingName || 'Customer',
            amountPaid: parseFloat(rma.totalCharges || '0'),
          });
        } catch (emailError) {
          console.error('Failed to send payment received email:', emailError);
        }
      }
      
      return result;
    }),

  // Mark as paid manually (for cash/check payments)
  adminMarkAsPaid: adminProcedure
    .input(z.object({
      rmaId: z.number(),
      paymentMethod: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const rma = await db.getRmaById(input.rmaId);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      await db.updateRmaRequest(input.rmaId, {
        paymentStatus: 'paid',
        paidAt: new Date(),
      });
      await db.updateRmaStatus(input.rmaId, 'paid', input.notes);
      
      // Send payment received email
      try {
        await rmaEmail.sendRmaPaymentReceivedEmail({
          rmaId: input.rmaId,
          rmaNumber: rma.rmaNumber,
          customerEmail: rma.email,
          customerName: rma.billingName || 'Customer',
          amountPaid: parseFloat(rma.totalCharges || '0'),
        });
      } catch (emailError) {
        console.error('Failed to send payment received email:', emailError);
      }
      
      return { success: true };
    }),

  // Process warranty repair (no charges, move to shipping)
  adminProcessWarrantyRepair: adminProcedure
    .input(z.object({ rmaId: z.number() }))
    .mutation(async ({ input }) => {
      const rma = await db.getRmaById(input.rmaId);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      if (!rma.isWarrantyCovered) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'RMA is not covered under warranty' });
      }
      
      // Update status to completed (ready for shipping)
      await db.updateRmaRequest(input.rmaId, {
        paymentStatus: 'not_required',
      });
      await db.updateRmaStatus(input.rmaId, 'completed', 'Warranty repair - no charges');
      
      // Send warranty approved email
      try {
        await rmaEmail.sendRmaWarrantyApprovedEmail({
          rmaId: input.rmaId,
          rmaNumber: rma.rmaNumber,
          customerEmail: rma.email,
          customerName: rma.billingName || 'Customer',
          diagnosisNotes: rma.diagnosisNotes || undefined,
        });
      } catch (emailError) {
        console.error('Failed to send warranty approved email:', emailError);
      }
      
      return { success: true };
    }),

  // ============================================================================
  // Veeqo Shipping Integration
  // ============================================================================

  // Send RMA to Veeqo for shipping (creates order for each package)
  adminSendToVeeqo: adminProcedure
    .input(z.object({ rmaId: z.number() }))
    .mutation(async ({ input }) => {
      const rma = await db.getRmaById(input.rmaId);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      // Check if RMA is ready for shipping
      const totalCharges = parseFloat(rma.totalCharges || '0');
      if (totalCharges > 0 && rma.paymentStatus !== 'paid' && rma.paymentStatus !== 'not_required') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Payment required before shipping' });
      }
      
      // Get shipping packages
      const packages = await db.getRmaShippingPackages(input.rmaId);
      if (!packages || packages.length === 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'No shipping packages configured' });
      }
      
      // Determine if international
      const isInternational = rma.shippingCountry !== 'USA' && rma.shippingCountry !== 'US';
      
      // Get HS code from first RMA item if available
      const items = await db.getRmaItems(input.rmaId);
      const hsCode = items[0]?.customHsCode || undefined;
      
      // Create Veeqo order for each package
      const results = [];
      for (let i = 0; i < packages.length; i++) {
        const pkg = packages[i];
        
        const result = await rmaVeeqo.createRMAOrderInVeeqo({
          rmaNumber: rma.rmaNumber,
          rmaId: input.rmaId,
          packageInfo: {
            id: pkg.id,
            rmaId: input.rmaId,
            description: pkg.description || undefined,
            length: pkg.length || 12,
            width: pkg.width || 10,
            height: pkg.height || 6,
            weight: pkg.weight || 5,
          },
          customer: {
            email: rma.email,
            phone: rma.phone || undefined,
            name: rma.shippingName || rma.billingName || 'Customer',
            address1: rma.shippingAddress1 || '',
            address2: rma.shippingAddress2 || undefined,
            city: rma.shippingCity || '',
            state: rma.shippingState || '',
            zip: rma.shippingZip || '',
            country: rma.shippingCountry || 'USA',
          },
          packageIndex: i,
          totalPackages: packages.length,
          isInternational,
          hsCode,
        });
        
        if (result.success && result.veeqoOrderId) {
          // Update package with Veeqo order ID
          await db.updateRmaShippingPackage(pkg.id, {
            veeqoOrderId: result.veeqoOrderId,
            veeqoOrderNumber: result.veeqoOrderNumber,
          });
        }
        
        results.push({
          packageId: pkg.id,
          ...result,
        });
      }
      
      // Update RMA status
      await db.updateRmaStatus(input.rmaId, 'shipped', 'Sent to Veeqo for shipping');
      
      return { success: true, results };
    }),

  // Sync tracking from Veeqo
  adminSyncTracking: adminProcedure
    .input(z.object({ rmaId: z.number() }))
    .mutation(async ({ input }) => {
      const packages = await db.getRmaShippingPackages(input.rmaId);
      if (!packages || packages.length === 0) {
        return { success: true, updated: 0 };
      }
      
      let updated = 0;
      const trackingNumbers: Array<{ trackingNumber: string; carrier: string }> = [];
      
      for (const pkg of packages) {
        if (!pkg.veeqoOrderId) continue;
        
        const tracking = await rmaVeeqo.getVeeqoOrderTracking(pkg.veeqoOrderId);
        if (tracking.success && tracking.trackingNumber && tracking.trackingNumber !== pkg.trackingNumber) {
          await db.updateRmaShippingPackage(pkg.id, {
            trackingNumber: tracking.trackingNumber,
            trackingCarrier: tracking.carrier,
            shippedAt: tracking.shippedAt ? new Date(tracking.shippedAt) : new Date(),
          });
          trackingNumbers.push({
            trackingNumber: tracking.trackingNumber,
            carrier: tracking.carrier || 'Unknown',
          });
          updated++;
        }
      }
      
      // Send shipping notification email if we got new tracking numbers
      if (trackingNumbers.length > 0) {
        const rma = await db.getRmaById(input.rmaId);
        if (rma) {
          try {
            await rmaEmail.sendRmaShippedEmail({
              rmaId: input.rmaId,
              rmaNumber: rma.rmaNumber,
              customerEmail: rma.email,
              customerName: rma.billingName || 'Customer',
              trackingNumbers,
            });
          } catch (emailError) {
            console.error('Failed to send RMA shipped email:', emailError);
          }
        }
      }
      
      return { success: true, updated };
    }),

  // Get tracking info for all packages
  getTrackingInfo: publicProcedure
    .input(z.object({ rmaNumber: z.string() }))
    .query(async ({ input }) => {
      const rma = await db.getRmaByNumber(input.rmaNumber);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      const packages = await db.getRmaShippingPackages(rma.id);
      
      return packages.map(pkg => ({
        packageId: pkg.id,
        description: pkg.description,
        trackingNumber: pkg.trackingNumber,
        carrier: pkg.trackingCarrier,
        shippedAt: pkg.shippedAt,
      }));
    }),

  // ============================================================================
  // PDF Generation
  // ============================================================================

  // Generate and download RMA form PDF (customer-facing)
  downloadRmaForm: publicProcedure
    .input(z.object({ rmaNumber: z.string() }))
    .mutation(async ({ input }) => {
      const rma = await db.getRmaByNumber(input.rmaNumber);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      const items = await db.getRmaItems(rma.id);
      
      // Generate PDF
      const pdfBuffer = await generateRMAPdf({
        rmaNumber: rma.rmaNumber,
        createdAt: rma.createdAt || new Date(),
        email: rma.email,
        phone: rma.phone || '',
        billingName: rma.billingName || '',
        billingAddress1: rma.billingAddress1 || '',
        billingAddress2: rma.billingAddress2 || undefined,
        billingCity: rma.billingCity || '',
        billingState: rma.billingState || '',
        billingZip: rma.billingZip || '',
        billingCountry: rma.billingCountry || 'USA',
        shippingName: rma.shippingName || '',
        shippingAddress1: rma.shippingAddress1 || '',
        shippingAddress2: rma.shippingAddress2 || undefined,
        shippingCity: rma.shippingCity || '',
        shippingState: rma.shippingState || '',
        shippingZip: rma.shippingZip || '',
        shippingCountry: rma.shippingCountry || 'USA',
        items: items.map(item => ({
          modelNumber: item.modelNumber || '',
          serialNumber: item.serialNumber || undefined,
          quantity: item.quantity || 1,
          problemDescription: item.problemDescription || '',
          productName: item.customProductName || undefined,
        })),
      });
      
      // Upload to S3
      const fileKey = `rma-forms/${rma.rmaNumber}-form-${Date.now()}.pdf`;
      const { url } = await storagePut(fileKey, pdfBuffer, 'application/pdf');
      
      return { success: true, url, rmaNumber: rma.rmaNumber };
    }),

  // Generate RMA shipping label (4x6 label for box)
  downloadRmaLabel: publicProcedure
    .input(z.object({ rmaNumber: z.string() }))
    .mutation(async ({ input }) => {
      const rma = await db.getRmaByNumber(input.rmaNumber);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      // Generate label PDF
      const pdfBuffer = await generateRMALabel({
        rmaNumber: rma.rmaNumber,
        customerName: rma.billingName || 'Customer',
      });
      
      // Upload to S3
      const fileKey = `rma-labels/${rma.rmaNumber}-label-${Date.now()}.pdf`;
      const { url } = await storagePut(fileKey, pdfBuffer, 'application/pdf');
      
      return { success: true, url, rmaNumber: rma.rmaNumber };
    }),

  // Admin: Generate RMA form with charges (invoice-style)
  adminGenerateRmaInvoice: adminProcedure
    .input(z.object({ rmaId: z.number() }))
    .mutation(async ({ input }) => {
      const rma = await db.getRmaById(input.rmaId);
      if (!rma) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'RMA not found' });
      }
      
      const items = await db.getRmaItems(input.rmaId);
      const charges = await db.getRmaChargeItems(input.rmaId);
      
      // Generate PDF with charges
      const pdfBuffer = await generateRMAPdf({
        rmaNumber: rma.rmaNumber,
        createdAt: rma.createdAt || new Date(),
        email: rma.email,
        phone: rma.phone || '',
        billingName: rma.billingName || '',
        billingAddress1: rma.billingAddress1 || '',
        billingAddress2: rma.billingAddress2 || undefined,
        billingCity: rma.billingCity || '',
        billingState: rma.billingState || '',
        billingZip: rma.billingZip || '',
        billingCountry: rma.billingCountry || 'USA',
        shippingName: rma.shippingName || '',
        shippingAddress1: rma.shippingAddress1 || '',
        shippingAddress2: rma.shippingAddress2 || undefined,
        shippingCity: rma.shippingCity || '',
        shippingState: rma.shippingState || '',
        shippingZip: rma.shippingZip || '',
        shippingCountry: rma.shippingCountry || 'USA',
        items: items.map(item => ({
          modelNumber: item.modelNumber || '',
          serialNumber: item.serialNumber || undefined,
          quantity: item.quantity || 1,
          problemDescription: item.problemDescription || '',
          productName: item.customProductName || undefined,
        })),
        diagnosisNotes: rma.diagnosisNotes || undefined,
        repairNotes: rma.repairNotes || undefined,
        isWarrantyCovered: rma.isWarrantyCovered || false,
        charges: charges.map(c => ({
          itemNumber: c.itemNumber || '',
          description: c.description || '',
          quantity: c.quantity || 1,
          unitPrice: parseFloat(c.unitPrice || '0'),
          totalPrice: parseFloat(c.totalPrice || '0'),
        })),
        totalCharges: parseFloat(rma.totalCharges || '0'),
      });
      
      // Upload to S3
      const fileKey = `rma-invoices/${rma.rmaNumber}-invoice-${Date.now()}.pdf`;
      const { url } = await storagePut(fileKey, pdfBuffer, 'application/pdf');
      
      return { success: true, url, rmaNumber: rma.rmaNumber };
    }),

  // Delete RMA image (admin only)
  adminDeleteImage: adminProcedure
    .input(z.object({ imageId: z.number() }))
    .mutation(async ({ input }) => {
      const { imageId } = input;
      
      // Get image info first
      const image = await db.getRmaImageById(imageId);
      if (!image) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Image not found' });
      }
      
      // Delete from storage
      try {
        const { storageDelete } = await import('./storage');
        await storageDelete(image.imageKey);
      } catch (error) {
        console.error('Failed to delete image from storage:', error);
        // Continue to delete from database even if storage delete fails
      }
      
      // Delete from database
      await db.deleteRmaImage(imageId);
      
      return { success: true };
    }),
});

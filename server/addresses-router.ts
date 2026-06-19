import { router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";

export const addressesRouter = router({
  // Get all addresses for the current user
  list: protectedProcedure.query(async ({ ctx }) => {
    return await db.getUserAddresses(ctx.user.id);
  }),

  // Get a specific address by ID
  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const address = await db.getAddressById(input.id);
      if (!address || address.userId !== ctx.user.id) {
        throw new Error("Address not found");
      }
      return address;
    }),

  // Get default billing address
  getDefaultBilling: protectedProcedure.query(async ({ ctx }) => {
    return await db.getDefaultBillingAddress(ctx.user.id);
  }),

  // Get default shipping address
  getDefaultShipping: protectedProcedure.query(async ({ ctx }) => {
    return await db.getDefaultShippingAddress(ctx.user.id);
  }),

  // Create a new address
  create: protectedProcedure
    .input(z.object({
      type: z.enum(["billing", "shipping", "both"]),
      isDefaultBilling: z.boolean().default(false),
      isDefaultShipping: z.boolean().default(false),
      label: z.string().optional(),
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      company: z.string().optional(),
      addressLine1: z.string().min(1),
      addressLine2: z.string().optional(),
      city: z.string().min(1),
      state: z.string().min(1),
      zipCode: z.string().min(1),
      country: z.string().length(2).default("US"),
      phone: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await db.createAddress({
        ...input,
        userId: ctx.user.id,
      });
      return result;
    }),

  // Update an existing address
  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      type: z.enum(["billing", "shipping", "both"]).optional(),
      isDefaultBilling: z.boolean().optional(),
      isDefaultShipping: z.boolean().optional(),
      label: z.string().optional(),
      firstName: z.string().min(1).optional(),
      lastName: z.string().min(1).optional(),
      company: z.string().optional(),
      addressLine1: z.string().min(1).optional(),
      addressLine2: z.string().optional(),
      city: z.string().min(1).optional(),
      state: z.string().min(1).optional(),
      zipCode: z.string().min(1).optional(),
      country: z.string().length(2).optional(),
      phone: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      await db.updateAddress(id, ctx.user.id, data);
      return { success: true };
    }),

  // Delete an address
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await db.deleteAddress(input.id, ctx.user.id);
      return { success: true };
    }),
});

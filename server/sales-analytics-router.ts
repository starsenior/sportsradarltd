import { router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { getSalesAnalytics, getTopPerformingSales } from "./sales-analytics-db";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required');
  }
  return next({ ctx });
});

export const salesAnalyticsRouter = router({
  /**
   * Get sales performance analytics for a date range
   */
  getAnalytics: adminProcedure
    .input(z.object({
      startDate: z.string(), // ISO date string
      endDate: z.string(), // ISO date string
    }))
    .query(async ({ input }) => {
      const startDate = new Date(input.startDate);
      const endDate = new Date(input.endDate);
      
      return await getSalesAnalytics(startDate, endDate);
    }),

  /**
   * Get top performing sales
   */
  getTopPerforming: adminProcedure
    .input(z.object({
      limit: z.number().optional().default(10),
    }))
    .query(async ({ input }) => {
      return await getTopPerformingSales(input.limit);
    }),
});

/**
 * Square Webhook Events Router
 * Admin endpoints for viewing and managing Square webhook event logs
 */

import { z } from "zod";
import { router, adminProcedure } from "./_core/trpc";
import {
  getSquareWebhookEvents,
  getSquareWebhookEventById,
  getSquareWebhookEventStats,
  deleteSquareWebhookEvent,
  deleteOldSquareWebhookEvents,
} from "./db";

export const squareWebhookEventsRouter = router({
  // Get list of webhook events with filtering
  list: adminProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
        eventCategory: z.string().optional(),
        eventType: z.string().optional(),
        eventTypes: z.array(z.string()).optional(), // Support multiple event types
        startDate: z.string().optional(), // ISO date string
        endDate: z.string().optional(), // ISO date string
      }).optional()
    )
    .query(async ({ input }) => {
      const options = input ? {
        limit: input.limit,
        offset: input.offset,
        eventCategory: input.eventCategory,
        eventType: input.eventType,
        eventTypes: input.eventTypes,
        startDate: input.startDate ? new Date(input.startDate) : undefined,
        endDate: input.endDate ? new Date(input.endDate) : undefined,
      } : undefined;
      
      return await getSquareWebhookEvents(options);
    }),

  // Get single event by ID
  getById: adminProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return await getSquareWebhookEventById(input.id);
    }),

  // Get event statistics
  stats: adminProcedure.query(async () => {
    return await getSquareWebhookEventStats();
  }),

  // Delete single event
  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteSquareWebhookEvent(input.id);
      return { success: true };
    }),

  // Delete old events (cleanup)
  deleteOld: adminProcedure
    .input(z.object({ olderThanDays: z.number().min(1).max(365) }))
    .mutation(async ({ input }) => {
      const deletedCount = await deleteOldSquareWebhookEvents(input.olderThanDays);
      return { success: true, deletedCount };
    }),

  // Get available event types and categories for filtering
  getFilterOptions: adminProcedure.query(async () => {
    const events = await getSquareWebhookEvents({ limit: 1000 });
    
    const categories = [...new Set(events.map(e => e.eventCategory))].sort();
    const types = [...new Set(events.map(e => e.eventType))].sort();
    
    return { categories, types };
  }),
});

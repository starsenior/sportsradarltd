import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "./_core/trpc";
import {
  trackVideoView,
  getVideoAnalytics,
  getAllVideoAnalytics,
  getTopVideos,
  getVideoViewTrends,
} from "./db";

export const videoAnalyticsRouter = router({
  // Track a video view (public - can be called from product pages)
  trackView: publicProcedure
    .input(
      z.object({
        productId: z.number(),
        videoUrl: z.string(),
        sessionId: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Get user agent and IP from request
      const userAgent = ctx.req?.headers["user-agent"];
      const ipAddress = 
        (ctx.req?.headers["x-forwarded-for"] as string)?.split(",")[0] ||
        (ctx.req?.headers["x-real-ip"] as string) ||
        ctx.req?.socket?.remoteAddress;

      await trackVideoView({
        productId: input.productId,
        videoUrl: input.videoUrl,
        sessionId: input.sessionId,
        userId: ctx.user?.id,
        userAgent,
        ipAddress,
      });

      return { success: true };
    }),

  // Get analytics for a specific product (admin only)
  getProductAnalytics: protectedProcedure
    .input(z.object({ productId: z.number() }))
    .query(async ({ input }) => {
      const analytics = await getVideoAnalytics(input.productId);
      return analytics;
    }),

  // Get all video analytics (admin only)
  getAllAnalytics: protectedProcedure.query(async () => {
    const analytics = await getAllVideoAnalytics();
    return analytics;
  }),

  // Get top performing videos (admin only)
  getTopVideos: protectedProcedure
    .input(z.object({ limit: z.number().optional().default(10) }))
    .query(async ({ input }) => {
      const topVideos = await getTopVideos(input.limit);
      return topVideos;
    }),

  // Get view trends for a specific video (admin only)
  getViewTrends: protectedProcedure
    .input(
      z.object({
        productId: z.number(),
        videoUrl: z.string(),
        days: z.number().optional().default(30),
      })
    )
    .query(async ({ input }) => {
      const trends = await getVideoViewTrends(
        input.productId,
        input.videoUrl,
        input.days
      );
      return trends;
    }),
});

import { z } from "zod";
import { router, adminProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { orders, customers, orderItems } from "../drizzle/schema";
import { sql, desc, eq, and, gte, lte } from "drizzle-orm";

export const analyticsRouter = router({
  /**
   * Get customer registration trends over time
   */
  getCustomerTrends: adminProcedure
    .input(z.object({
      startDate: z.string(),
      endDate: z.string(),
      groupBy: z.enum(["day", "week", "month"]).default("day"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const start = new Date(input.startDate);
      const end = new Date(input.endDate);

      // SQL date format based on grouping
      let dateFormat: any;
      switch (input.groupBy) {
        case "day":
          dateFormat = sql`DATE_FORMAT(createdAt, '%Y-%m-%d')`;
          break;
        case "week":
          dateFormat = sql`DATE_FORMAT(createdAt, '%Y-%u')`;
          break;
        case "month":
          dateFormat = sql`DATE_FORMAT(createdAt, '%Y-%m')`;
          break;
      }

      const results = await db
        .select({
          date: dateFormat,
          count: sql<number>`COUNT(*)`,
        })
        .from(customers)
        .where(
          and(
            gte(customers.createdAt, start),
            lte(customers.createdAt, end)
          )
        )
        .groupBy(dateFormat)
        .orderBy(dateFormat);

      return results;
    }),

  /**
   * Get top selling products with revenue
   */
  getTopProducts: adminProcedure
    .input(z.object({
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      limit: z.number().default(10),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      let query = db
        .select({
          productId: orderItems.productId,
          productName: orderItems.productName,
          totalQuantity: sql<number>`SUM(${orderItems.quantity})`,
          totalRevenue: sql<number>`SUM(${orderItems.subtotal})`,
          orderCount: sql<number>`COUNT(DISTINCT ${orderItems.orderId})`,
        })
        .from(orderItems);

      // Add date filtering if provided
      if (input.startDate && input.endDate) {
        const start = new Date(input.startDate);
        const end = new Date(input.endDate);
        
        query = query
          .innerJoin(orders, eq(orderItems.orderId, orders.id))
          .where(
            and(
              gte(orders.createdAt, start),
              lte(orders.createdAt, end)
            )
          ) as any;
      }

      const results = await query
        .groupBy(orderItems.productId, orderItems.productName)
        .orderBy(desc(sql`SUM(${orderItems.subtotal})`))
        .limit(input.limit);

      return results;
    }),

  /**
   * Get sales by source (UTM source and referrer)
   */
  getSalesBySource: adminProcedure
    .input(z.object({
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      let conditions = [];
      if (input.startDate && input.endDate) {
        const start = new Date(input.startDate);
        const end = new Date(input.endDate);
        conditions.push(gte(orders.createdAt, start));
        conditions.push(lte(orders.createdAt, end));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      // Get sales by UTM source
      const utmSourceResults = await db
        .select({
          source: orders.utmSource,
          orderCount: sql<number>`COUNT(*)`,
          totalRevenue: sql<number>`SUM(${orders.total})`,
        })
        .from(orders)
        .where(whereClause)
        .groupBy(orders.utmSource)
        .orderBy(desc(sql`SUM(${orders.total})`));

      // Get sales by referrer (for organic traffic)
      const referrerResults = await db
        .select({
          referrer: orders.referrer,
          orderCount: sql<number>`COUNT(*)`,
          totalRevenue: sql<number>`SUM(${orders.total})`,
        })
        .from(orders)
        .where(whereClause)
        .groupBy(orders.referrer)
        .orderBy(desc(sql`SUM(${orders.total})`));

      // Combine and format results
      const sourceMap = new Map<string, { orderCount: number; totalRevenue: number }>();

      // Add UTM sources
      for (const row of utmSourceResults) {
        const source = row.source || "Direct";
        if (!sourceMap.has(source)) {
          sourceMap.set(source, { orderCount: 0, totalRevenue: 0 });
        }
        const existing = sourceMap.get(source)!;
        existing.orderCount += Number(row.orderCount);
        existing.totalRevenue += Number(row.totalRevenue);
      }

      // Add referrers (only if no UTM source)
      for (const row of referrerResults) {
        if (row.referrer) {
          const source = row.referrer;
          if (!sourceMap.has(source)) {
            sourceMap.set(source, { orderCount: 0, totalRevenue: 0 });
          }
          const existing = sourceMap.get(source)!;
          existing.orderCount += Number(row.orderCount);
          existing.totalRevenue += Number(row.totalRevenue);
        }
      }

      // Convert to array and sort by revenue
      const results = Array.from(sourceMap.entries())
        .map(([source, data]) => ({
          source,
          orderCount: data.orderCount,
          totalRevenue: data.totalRevenue,
        }))
        .sort((a, b) => b.totalRevenue - a.totalRevenue);

      return results;
    }),

  /**
   * Get overall statistics
   */
  getOverallStats: adminProcedure
    .input(z.object({
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      let conditions = [];
      if (input.startDate && input.endDate) {
        const start = new Date(input.startDate);
        const end = new Date(input.endDate);
        conditions.push(gte(orders.createdAt, start));
        conditions.push(lte(orders.createdAt, end));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [stats] = await db
        .select({
          totalOrders: sql<number>`COUNT(*)`,
          totalRevenue: sql<number>`SUM(${orders.total})`,
          averageOrderValue: sql<number>`AVG(${orders.total})`,
        })
        .from(orders)
        .where(whereClause);

      // Get customer count
      let customerConditions = [];
      if (input.startDate && input.endDate) {
        const start = new Date(input.startDate);
        const end = new Date(input.endDate);
        customerConditions.push(gte(customers.createdAt, start));
        customerConditions.push(lte(customers.createdAt, end));
      }

      const customerWhereClause = customerConditions.length > 0 ? and(...customerConditions) : undefined;

      const [customerStats] = await db
        .select({
          totalCustomers: sql<number>`COUNT(*)`,
        })
        .from(customers)
        .where(customerWhereClause);

      return {
        totalOrders: Number(stats.totalOrders || 0),
        totalRevenue: Number(stats.totalRevenue || 0),
        averageOrderValue: Number(stats.averageOrderValue || 0),
        totalCustomers: Number(customerStats.totalCustomers || 0),
      };
    }),
});

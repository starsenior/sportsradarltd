import { getDb } from "./db";
import { salePrices, products, orderItems, orders } from "../drizzle/schema";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";

/**
 * Get sales performance analytics for a date range
 */
export async function getSalesAnalytics(startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");
  
  // Get all sales in the date range
  const salesList = await db
    .select({
      id: salePrices.id,
      productId: salePrices.productId,
      productName: products.name,
      originalPrice: products.price,
      salePrice: salePrices.salePrice,
      discountPercent: salePrices.discountPercent,
      startDate: salePrices.startDate,
      endDate: salePrices.endDate,
      active: salePrices.active,
    })
    .from(salePrices)
    .leftJoin(products, eq(salePrices.productId, products.id))
    .where(
      and(
        gte(salePrices.startDate, startDate),
        lte(salePrices.endDate, endDate)
      )
    )
    .orderBy(desc(salePrices.createdAt));

  // For each sale, calculate performance metrics
  const salesPerformance = await Promise.all(
    salesList.map(async (sale) => {
      if (!sale.productId) return null;

      // Calculate effective sale price
      const originalPrice = parseFloat(sale.originalPrice?.toString() || "0");
      let effectiveSalePrice = originalPrice;
      
      if (sale.salePrice) {
        effectiveSalePrice = parseFloat(sale.salePrice.toString());
      } else if (sale.discountPercent) {
        const discount = parseFloat(sale.discountPercent.toString());
        effectiveSalePrice = originalPrice * (1 - discount / 100);
      }

      // Get orders containing this product during the sale period
      const saleOrders = await db
        .select({
          orderId: orderItems.orderId,
          quantity: orderItems.quantity,
          subtotal: orderItems.subtotal,
          orderDate: orders.createdAt,
        })
        .from(orderItems)
        .leftJoin(orders, eq(orderItems.orderId, orders.id))
        .where(
          and(
            eq(orderItems.productId, sale.productId),
            gte(orders.createdAt, sale.startDate),
            lte(orders.createdAt, sale.endDate),
            eq(orderItems.cancelled, false)
          )
        );

      // Calculate metrics
      const unitsSold = saleOrders.reduce((sum: number, order: any) => sum + (order.quantity || 0), 0);
      const revenue = saleOrders.reduce((sum: number, order: any) => sum + parseFloat(order.subtotal?.toString() || "0"), 0);
      const discountAmount = (originalPrice - effectiveSalePrice) * unitsSold;
      const revenueWithoutSale = originalPrice * unitsSold;

      return {
        saleId: sale.id,
        productId: sale.productId,
        productName: sale.productName || "Unknown Product",
        originalPrice,
        salePrice: effectiveSalePrice,
        discountPercent: sale.discountPercent ? parseFloat(sale.discountPercent.toString()) : null,
        startDate: sale.startDate,
        endDate: sale.endDate,
        active: sale.active,
        unitsSold,
        revenue,
        revenueWithoutSale,
        discountAmount,
        conversionRate: 0, // Would need page view data to calculate
      };
    })
  );

  // Filter out null values
  const validSales = salesPerformance.filter((s) => s !== null);

  // Calculate overview metrics
  const totalRevenue = validSales.reduce((sum, s) => sum + s.revenue, 0);
  const totalDiscountAmount = validSales.reduce((sum, s) => sum + s.discountAmount, 0);
  const totalUnitsSold = validSales.reduce((sum, s) => sum + s.unitsSold, 0);
  const activeSalesCount = validSales.filter((s) => s.active).length;
  const avgDiscountPercent =
    validSales.length > 0
      ? validSales.reduce((sum, s) => {
          if (s.discountPercent) return sum + s.discountPercent;
          return sum + ((s.originalPrice - s.salePrice) / s.originalPrice) * 100;
        }, 0) / validSales.length
      : 0;

  return {
    overview: {
      totalRevenue,
      totalDiscountAmount,
      totalUnitsSold,
      activeSalesCount,
      totalSalesCount: validSales.length,
      avgDiscountPercent,
    },
    sales: validSales,
  };
}

/**
 * Get top performing sales by revenue
 */
export async function getTopPerformingSales(limit: number = 10) {
  const db = await getDb();
  if (!db) throw new Error("Database connection failed");
  
  // Get all active sales
  const activeSales = await db
    .select({
      id: salePrices.id,
      productId: salePrices.productId,
      productName: products.name,
      originalPrice: products.price,
      salePrice: salePrices.salePrice,
      discountPercent: salePrices.discountPercent,
      startDate: salePrices.startDate,
      endDate: salePrices.endDate,
    })
    .from(salePrices)
    .leftJoin(products, eq(salePrices.productId, products.id))
    .where(eq(salePrices.active, true));

  // Calculate revenue for each sale
  const salesWithRevenue = await Promise.all(
    activeSales.map(async (sale) => {
      if (!sale.productId) return null;

      const saleOrders = await db
        .select({
          quantity: orderItems.quantity,
          subtotal: orderItems.subtotal,
        })
        .from(orderItems)
        .leftJoin(orders, eq(orderItems.orderId, orders.id))
        .where(
          and(
            eq(orderItems.productId, sale.productId),
            gte(orders.createdAt, sale.startDate),
            lte(orders.createdAt, sale.endDate),
            eq(orderItems.cancelled, false)
          )
        );

      const revenue = saleOrders.reduce((sum: number, order: any) => sum + parseFloat(order.subtotal?.toString() || "0"), 0);
      const unitsSold = saleOrders.reduce((sum: number, order: any) => sum + (order.quantity || 0), 0);

      return {
        saleId: sale.id,
        productName: sale.productName || "Unknown Product",
        revenue,
        unitsSold,
        startDate: sale.startDate,
        endDate: sale.endDate,
      };
    })
  );

  // Filter and sort by revenue
  return salesWithRevenue
    .filter((s): s is NonNullable<typeof s> => s !== null && s.revenue > 0)
    .sort((a: any, b: any) => b.revenue - a.revenue)
    .slice(0, limit);
}

import { z } from "zod";
import { router, publicProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { orders, customers } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { sendDeliveryConfirmationEmail } from "./email";

/**
 * Webhook router for external service integrations
 * 
 * This handles webhooks from:
 * - Veeqo (order fulfillment, shipping, delivery)
 * - Carrier APIs (UPS, USPS, FedEx tracking updates)
 */
export const webhookRouter = router({
  /**
   * Veeqo delivery webhook
   * 
   * Configure in Veeqo: Settings → Webhooks → Add Webhook
   * URL: https://yourdomain.com/api/trpc/webhooks.veeqoDelivery
   * Event: shipment.delivered
   */
  veeqoDelivery: publicProcedure
    .input(z.object({
      event: z.string(), // e.g., "shipment.delivered"
      order_number: z.string(),
      tracking_number: z.string().optional(),
      delivered_at: z.string(), // ISO date string
      shipment_id: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      console.log("Received Veeqo delivery webhook:", input);

      // Find order by order number
      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, input.order_number))
        .limit(1);

      if (!order) {
        console.error(`Order not found: ${input.order_number}`);
        return { success: false, error: "Order not found" };
      }

      // Update order status to delivered
      await db
        .update(orders)
        .set({
          status: "delivered",
          deliveredAt: new Date(input.delivered_at),
        })
        .where(eq(orders.id, order.id));

      // Get customer email
      const [customer] = await db
        .select({ email: customers.email, name: customers.name })
        .from(customers)
        .where(eq(customers.id, order.customerId))
        .limit(1);

      if (!customer) {
        console.error(`Customer not found for order ${order.orderNumber}`);
        return { success: true }; // Order status updated, but can't send email
      }

      // Send delivery confirmation email to customer
      try {
        await sendDeliveryConfirmationEmail({
          customerEmail: customer.email,
          customerName: customer.name,
          orderNumber: order.orderNumber,
          trackingNumber: input.tracking_number,
          deliveryDate: new Date(input.delivered_at),
        });
        console.log(`Delivery confirmation email sent for order ${order.orderNumber}`);
      } catch (error) {
        console.error("Failed to send delivery confirmation email:", error);
        // Don't fail the webhook - order status was updated successfully
      }

      return { success: true };
    }),

  /**
   * Generic carrier tracking webhook
   * 
   * Can be used with UPS, USPS, FedEx tracking webhooks
   */
  carrierTracking: publicProcedure
    .input(z.object({
      carrier: z.enum(["ups", "usps", "fedex"]),
      tracking_number: z.string(),
      status: z.string(), // e.g., "delivered", "in_transit", "out_for_delivery"
      status_date: z.string(), // ISO date string
      location: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      console.log("Received carrier tracking webhook:", input);

      // Find order by tracking number
      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.trackingNumber, input.tracking_number))
        .limit(1);

      if (!order) {
        console.error(`Order not found for tracking number: ${input.tracking_number}`);
        return { success: false, error: "Order not found" };
      }

      // Only process if status is "delivered"
      if (input.status.toLowerCase() === "delivered") {
        // Update order status
        await db
          .update(orders)
          .set({
            status: "delivered",
            deliveredAt: new Date(input.status_date),
          })
          .where(eq(orders.id, order.id));

        // Get customer email
        const [customer] = await db
          .select({ email: customers.email, name: customers.name })
          .from(customers)
          .where(eq(customers.id, order.customerId))
          .limit(1);

        if (!customer) {
          console.error(`Customer not found for order ${order.orderNumber}`);
          return { success: true };
        }

        // Send delivery confirmation email
        try {
          await sendDeliveryConfirmationEmail({
            customerEmail: customer.email,
            customerName: customer.name,
            orderNumber: order.orderNumber,
            trackingNumber: input.tracking_number,
            deliveryDate: new Date(input.status_date),
          });
          console.log(`Delivery confirmation email sent for order ${order.orderNumber}`);
        } catch (error) {
          console.error("Failed to send delivery confirmation email:", error);
        }
      }

      return { success: true };
    }),

  /**
   * Manual delivery notification trigger (for testing or manual processing)
   */
  manualDeliveryNotification: publicProcedure
    .input(z.object({
      orderNumber: z.string(),
      deliveryDate: z.string().optional(), // ISO date string, defaults to now
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // Find order
      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, input.orderNumber))
        .limit(1);

      if (!order) {
        throw new Error("Order not found");
      }

      const deliveryDate = input.deliveryDate ? new Date(input.deliveryDate) : new Date();

      // Update order status
      await db
        .update(orders)
        .set({
          status: "delivered",
          deliveredAt: deliveryDate,
        })
        .where(eq(orders.id, order.id));

      // Get customer email
      const [customer] = await db
        .select({ email: customers.email, name: customers.name })
        .from(customers)
        .where(eq(customers.id, order.customerId))
        .limit(1);

      if (!customer) {
        throw new Error("Customer not found");
      }

      // Send delivery confirmation email
      await sendDeliveryConfirmationEmail({
        customerEmail: customer.email,
        customerName: customer.name,
        orderNumber: order.orderNumber,
        trackingNumber: order.trackingNumber || undefined,
        deliveryDate,
      });

      return { success: true, message: "Delivery notification sent" };
    }),
});

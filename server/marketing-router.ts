import { z } from "zod";
import { router, adminProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { customers, products, customerPurchaseHistory } from "../drizzle/schema";
import { eq, and, inArray, isNull, or, lt, sql } from "drizzle-orm";
import { sendMarketingEmail } from "./email";

// 2 weeks in milliseconds
const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

export const marketingRouter = router({
  /**
   * Get all customers who opted in for marketing emails from WEBSITE customers table
   */
  getMarketingSubscribers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const subscribers = await db
      .select({
        id: customers.id,
        email: customers.email,
        name: customers.name,
        createdAt: customers.createdAt,
        lastMarketingEmailSent: customers.lastMarketingEmailSent,
      })
      .from(customers)
      .where(eq(customers.emailMarketingOptIn, true));

    return subscribers;
  }),

  /**
   * Get all customers who opted in for marketing emails from IMPORTED customers table
   */
  getImportedSubscribers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const subscribers = await db
      .select({
        id: customerPurchaseHistory.id,
        email: customerPurchaseHistory.customerEmail,
        name: customerPurchaseHistory.customerName,
        companyName: customerPurchaseHistory.companyName,
        itemPurchased: customerPurchaseHistory.itemPurchased,
        source: customerPurchaseHistory.source,
        createdAt: customerPurchaseHistory.createdAt,
        lastMarketingEmailSent: customerPurchaseHistory.lastMarketingEmailSent,
      })
      .from(customerPurchaseHistory)
      .where(eq(customerPurchaseHistory.emailMarketingOptIn, true));

    return subscribers;
  }),

  /**
   * Get subscribers with 2-week frequency filter applied
   * Returns only customers who haven't received a marketing email in the last 2 weeks
   */
  getEligibleSubscribers: adminProcedure
    .input(z.object({
      source: z.enum(["website", "imported"]),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const twoWeeksAgo = new Date(Date.now() - TWO_WEEKS_MS);

      if (input.source === "website") {
        const subscribers = await db
          .select({
            id: customers.id,
            email: customers.email,
            name: customers.name,
            createdAt: customers.createdAt,
            lastMarketingEmailSent: customers.lastMarketingEmailSent,
          })
          .from(customers)
          .where(
            and(
              eq(customers.emailMarketingOptIn, true),
              or(
                isNull(customers.lastMarketingEmailSent),
                lt(customers.lastMarketingEmailSent, twoWeeksAgo)
              )
            )
          );

        return {
          subscribers,
          total: subscribers.length,
          source: "website" as const,
        };
      } else {
        const subscribers = await db
          .select({
            id: customerPurchaseHistory.id,
            email: customerPurchaseHistory.customerEmail,
            name: customerPurchaseHistory.customerName,
            companyName: customerPurchaseHistory.companyName,
            itemPurchased: customerPurchaseHistory.itemPurchased,
            source: customerPurchaseHistory.source,
            createdAt: customerPurchaseHistory.createdAt,
            lastMarketingEmailSent: customerPurchaseHistory.lastMarketingEmailSent,
          })
          .from(customerPurchaseHistory)
          .where(
            and(
              eq(customerPurchaseHistory.emailMarketingOptIn, true),
              or(
                isNull(customerPurchaseHistory.lastMarketingEmailSent),
                lt(customerPurchaseHistory.lastMarketingEmailSent, twoWeeksAgo)
              )
            )
          );

        return {
          subscribers,
          total: subscribers.length,
          source: "imported" as const,
        };
      }
    }),

  /**
   * Get subscriber counts for both sources
   */
  getSubscriberCounts: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const twoWeeksAgo = new Date(Date.now() - TWO_WEEKS_MS);

    // Website customers counts
    const websiteTotal = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(customers)
      .where(eq(customers.emailMarketingOptIn, true));

    const websiteEligible = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(customers)
      .where(
        and(
          eq(customers.emailMarketingOptIn, true),
          or(
            isNull(customers.lastMarketingEmailSent),
            lt(customers.lastMarketingEmailSent, twoWeeksAgo)
          )
        )
      );

    // Imported customers counts
    const importedTotal = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(customerPurchaseHistory)
      .where(eq(customerPurchaseHistory.emailMarketingOptIn, true));

    const importedEligible = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(customerPurchaseHistory)
      .where(
        and(
          eq(customerPurchaseHistory.emailMarketingOptIn, true),
          or(
            isNull(customerPurchaseHistory.lastMarketingEmailSent),
            lt(customerPurchaseHistory.lastMarketingEmailSent, twoWeeksAgo)
          )
        )
      );

    return {
      website: {
        total: Number(websiteTotal[0]?.count || 0),
        eligible: Number(websiteEligible[0]?.count || 0),
      },
      imported: {
        total: Number(importedTotal[0]?.count || 0),
        eligible: Number(importedEligible[0]?.count || 0),
      },
    };
  }),

  /**
   * Get all products for selection in marketing emails
   */
  getProductsForMarketing: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const allProducts = await db
      .select({
        id: products.id,
        name: products.name,
        images: products.images,
        price: products.price,
      })
      .from(products)
      .where(eq(products.inStock, true));

    return allProducts;
  }),

  /**
   * Send marketing email to subscribers with 2-week frequency enforcement
   */
  sendMarketingEmail: adminProcedure
    .input(z.object({
      subject: z.string().min(1, "Subject is required"),
      message: z.string().min(1, "Message is required"),
      promoCode: z.string().optional(),
      productIds: z.array(z.number()).optional(),
      source: z.enum(["website", "imported"]),
      subscriberIds: z.array(z.number()), // Required: specific subscriber IDs
      enforceFrequencyLimit: z.boolean().default(true), // Whether to enforce 2-week limit
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const twoWeeksAgo = new Date(Date.now() - TWO_WEEKS_MS);
      let recipients: { email: string; id: number }[] = [];
      let skippedDueToFrequency = 0;

      if (input.source === "website") {
        // Get emails for specific subscriber IDs from customers table
        const selectedSubscribers = await db
          .select({ 
            id: customers.id,
            email: customers.email,
            lastMarketingEmailSent: customers.lastMarketingEmailSent,
          })
          .from(customers)
          .where(
            and(
              eq(customers.emailMarketingOptIn, true),
              inArray(customers.id, input.subscriberIds)
            )
          );

        // Filter by frequency limit if enabled
        for (const sub of selectedSubscribers) {
          if (input.enforceFrequencyLimit && sub.lastMarketingEmailSent && sub.lastMarketingEmailSent > twoWeeksAgo) {
            skippedDueToFrequency++;
          } else {
            recipients.push({ email: sub.email, id: sub.id });
          }
        }
      } else {
        // Get emails for specific subscriber IDs from customer_purchase_history table
        const selectedSubscribers = await db
          .select({ 
            id: customerPurchaseHistory.id,
            email: customerPurchaseHistory.customerEmail,
            lastMarketingEmailSent: customerPurchaseHistory.lastMarketingEmailSent,
          })
          .from(customerPurchaseHistory)
          .where(
            and(
              eq(customerPurchaseHistory.emailMarketingOptIn, true),
              inArray(customerPurchaseHistory.id, input.subscriberIds)
            )
          );

        // Filter by frequency limit if enabled
        for (const sub of selectedSubscribers) {
          if (input.enforceFrequencyLimit && sub.lastMarketingEmailSent && sub.lastMarketingEmailSent > twoWeeksAgo) {
            skippedDueToFrequency++;
          } else {
            recipients.push({ email: sub.email, id: sub.id });
          }
        }
      }

      if (recipients.length === 0) {
        if (skippedDueToFrequency > 0) {
          throw new Error(`All ${skippedDueToFrequency} selected subscribers have received a marketing email within the last 2 weeks. Please wait or disable the frequency limit.`);
        }
        throw new Error("No recipients found");
      }

      // Get product images if product IDs provided
      let productImages: { name: string; imageUrl: string }[] = [];
      if (input.productIds && input.productIds.length > 0) {
        const selectedProducts = await db
          .select({
            name: products.name,
            images: products.images,
          })
          .from(products)
          .where(inArray(products.id, input.productIds));

        productImages = selectedProducts.map(p => {
          const imagesArray = p.images ? JSON.parse(p.images as string) : [];
          return {
            name: p.name,
            imageUrl: imagesArray[0] || '',
          };
        });
      }

      // Send emails
      const result = await sendMarketingEmail({
        recipients: recipients.map(r => r.email),
        subject: input.subject,
        message: input.message,
        promoCode: input.promoCode,
        productImages: productImages.length > 0 ? productImages : undefined,
        logoUrl: process.env.VITE_APP_LOGO,
      });

      // Update lastMarketingEmailSent for successfully sent emails
      const now = new Date();
      const successfulIds = recipients.map(r => r.id);

      if (input.source === "website") {
        await db
          .update(customers)
          .set({ lastMarketingEmailSent: now })
          .where(inArray(customers.id, successfulIds));
      } else {
        await db
          .update(customerPurchaseHistory)
          .set({ lastMarketingEmailSent: now })
          .where(inArray(customerPurchaseHistory.id, successfulIds));
      }

      return {
        ...result,
        skippedDueToFrequency,
      };
    }),

  /**
   * Preview marketing email (returns HTML)
   */
  previewMarketingEmail: adminProcedure
    .input(z.object({
      subject: z.string(),
      message: z.string(),
      promoCode: z.string().optional(),
      productIds: z.array(z.number()).optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // Get product images if product IDs provided
      let productImages: { name: string; imageUrl: string }[] = [];
      if (input.productIds && input.productIds.length > 0) {
        const selectedProducts = await db
          .select({
            name: products.name,
            images: products.images,
          })
          .from(products)
          .where(inArray(products.id, input.productIds));

        productImages = selectedProducts.map(p => {
          const imagesArray = p.images ? JSON.parse(p.images as string) : [];
          return {
            name: p.name,
            imageUrl: imagesArray[0] || '',
          };
        });
      }

      // Generate preview HTML (same as actual email but for preview)
      const productImagesHtml = productImages.length > 0
        ? `
          <div style="margin: 30px 0;">
            <h3 style="color: #1e3a8a; margin-bottom: 20px;">Featured Products</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 20px;">
              ${productImages.map(product => `
                <div style="text-align: center;">
                  <img src="${product.imageUrl}" alt="${product.name}" style="width: 100%; max-width: 180px; height: auto; border-radius: 8px; margin: 0 auto 10px; display: block;" />
                  <p style="font-weight: 600; color: #1e3a8a; margin: 0; font-size: 14px;">${product.name}</p>
                </div>
              `).join('')}
            </div>
          </div>
        `
        : '';

      const promoCodeHtml = input.promoCode
        ? `
          <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 30px 0;">
            <p style="margin: 0 0 10px 0; font-size: 18px; font-weight: 600;">Use Promo Code:</p>
            <p style="margin: 0; font-size: 32px; font-weight: bold; letter-spacing: 3px;">${input.promoCode}</p>
          </div>
        `
        : '';

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${input.subject}</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
          <table role="presentation" style="width: 100%; border-collapse: collapse;">
            <tr>
              <td align="center" style="padding: 40px 0;">
                <table role="presentation" style="width: 600px; max-width: 100%; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                  <tr>
                    <td style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 40px 20px; text-align: center;">
                      <h1 style="color: white; margin: 0;">Sports Radar Ltd</h1>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 40px 30px;">
                      <div style="color: #374151; font-size: 16px; line-height: 1.6;">
                        ${input.message.split('\n').map(line => `<p style="margin: 0 0 15px 0;">${line}</p>`).join('')}
                      </div>
                      ${productImagesHtml}
                      ${promoCodeHtml}
                      <div style="text-align: center; margin: 30px 0;">
                        <a href="https://sportsradarltd.com/products" style="display: inline-block; background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                          Shop Now
                        </a>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                      <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;">
                        Sports Radar Ltd - Professional Speed Measurement Systems
                      </p>
                      <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 12px;">
                        EST. 1987 | Phone: (416) 667-8600
                      </p>
                      <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                        <a href="https://sportsradarltd.com/unsubscribe" style="color: #9ca3af; text-decoration: underline;">Unsubscribe from marketing emails</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;

      return { html };
    }),
});

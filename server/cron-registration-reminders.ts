/**
 * Cron job to send registration proof upload reminders
 * Run this every hour to check for registrations needing reminders
 */

import { getDb } from "./db";
import { sendEmail } from "./smtp-email";
import { sql } from "drizzle-orm";
import { COMPANY_INFO } from '../shared/constants';

export async function sendRegistrationReminders() {
  const db = await getDb();
  if (!db) {
    console.error("[Cron] Database not available");
    return;
  }

  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // Find incomplete registrations
  const result = await db.execute(sql.raw(`
    SELECT 
      pr.*,
      c.email as customerEmail,
      c.name as customerName
    FROM product_registrations pr
    JOIN customers c ON pr.customerId = c.id
    WHERE pr.status = 'incomplete'
    AND pr.proofOfPurchaseUrl IS NULL
  `));

  const registrations = (result[0] as unknown) as any[];

  for (const reg of registrations) {
    const createdAt = new Date(reg.createdAt);
    const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);

    // Send 1-hour reminder
    if (hoursSinceCreation >= 1 && !reg.reminderSent1Hour) {
      try {
        await sendEmail({
          to: reg.customerEmail,
          subject: `Reminder: Complete Your Product Registration - ${reg.registrationNumber}`,
          html: `
            <h2>Complete Your Product Registration</h2>
            <p>Hi ${reg.customerName},</p>
            <p>You started registering your <strong>${reg.modelNumber}</strong> but haven't uploaded your proof of purchase yet.</p>
            <p><strong>Registration Number:</strong> ${reg.registrationNumber}</p>
            <p>To complete your registration and activate your warranty, please upload your receipt, invoice, or sales confirmation.</p>
            <p>You can reply to this email with your proof of purchase, or contact us at ${COMPANY_INFO.emails.admin} with your registration number.</p>
            <p>Thank you for choosing ${COMPANY_INFO.name}!</p>
          `,
        });

        await db.execute(
          sql.raw(`UPDATE product_registrations SET reminderSent1Hour = TRUE WHERE id = ${reg.id}`)
        );

        console.log(`[Cron] Sent 1-hour reminder for registration ${reg.registrationNumber}`);
      } catch (error) {
        console.error(`[Cron] Failed to send 1-hour reminder for ${reg.registrationNumber}:`, error);
      }
    }

    // Send 1-day reminder
    if (hoursSinceCreation >= 24 && !reg.reminderSent1Day) {
      try {
        await sendEmail({
          to: reg.customerEmail,
          subject: `Final Reminder: Upload Proof of Purchase - ${reg.registrationNumber}`,
          html: `
            <h2>Final Reminder: Complete Your Warranty Registration</h2>
            <p>Hi ${reg.customerName},</p>
            <p>This is a final reminder to complete your product registration for <strong>${reg.modelNumber}</strong>.</p>
            <p><strong>Registration Number:</strong> ${reg.registrationNumber}</p>
            <p><strong>What's missing:</strong> Proof of purchase (receipt, invoice, or sales confirmation)</p>
            <p>Your warranty cannot be fully activated until we receive your proof of purchase.</p>
            <p><strong>How to complete:</strong></p>
            <ul>
              <li>Reply to this email with your proof of purchase attached, OR</li>
              <li>Contact us at ${COMPANY_INFO.emails.admin} with your registration number</li>
            </ul>
            <p>Need help? Contact our support team at ${COMPANY_INFO.emails.admin}</p>
            <p>Thank you for choosing ${COMPANY_INFO.name}!</p>
          `,
        });

        await db.execute(
          sql.raw(`UPDATE product_registrations SET reminderSent1Day = TRUE WHERE id = ${reg.id}`)
        );

        console.log(`[Cron] Sent 1-day reminder for registration ${reg.registrationNumber}`);
      } catch (error) {
        console.error(`[Cron] Failed to send 1-day reminder for ${reg.registrationNumber}:`, error);
      }
    }
  }

  console.log(`[Cron] Processed ${registrations.length} incomplete registrations`);
}

// If run directly
if (require.main === module) {
  sendRegistrationReminders()
    .then(() => {
      console.log("[Cron] Registration reminders completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("[Cron] Registration reminders failed:", error);
      process.exit(1);
    });
}

/**
 * Alert Settings Router
 * Admin endpoints for configuring fraud alert notifications
 */

import { z } from "zod";
import { router, protectedProcedure } from "./_core/trpc";
import {
  getAlertSettings,
  saveAlertSettings,
  isValidEmail,
  isValidPhoneNumber,
  AlertSettings,
} from "./alert-settings";

export const alertSettingsRouter = router({
  /**
   * Get current alert settings
   */
  get: protectedProcedure.query(async () => {
    return await getAlertSettings();
  }),

  /**
   * Update alert settings
   */
  update: protectedProcedure
    .input(
      z.object({
        emailAlertsEnabled: z.boolean().optional(),
        emailRecipients: z.array(z.string()).optional(),
        smsAlertsEnabled: z.boolean().optional(),
        smsRecipients: z.array(z.string()).optional(),
        smsProvider: z.enum(["twilio", "none"]).optional(),
        alertOnModerateRisk: z.boolean().optional(),
        alertOnHighRisk: z.boolean().optional(),
        alertOnPaymentHold: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      // Validate email recipients
      if (input.emailRecipients) {
        const invalidEmails = input.emailRecipients.filter((e) => !isValidEmail(e));
        if (invalidEmails.length > 0) {
          throw new Error(`Invalid email addresses: ${invalidEmails.join(", ")}`);
        }
      }

      // Validate phone numbers
      if (input.smsRecipients) {
        const invalidPhones = input.smsRecipients.filter((p) => !isValidPhoneNumber(p));
        if (invalidPhones.length > 0) {
          throw new Error(
            `Invalid phone numbers (must be E.164 format, e.g., +1234567890): ${invalidPhones.join(", ")}`
          );
        }
      }

      return await saveAlertSettings(input);
    }),

  /**
   * Add an email recipient
   */
  addEmailRecipient: protectedProcedure
    .input(z.object({ email: z.string() }))
    .mutation(async ({ input }) => {
      if (!isValidEmail(input.email)) {
        throw new Error("Invalid email address");
      }

      const settings = await getAlertSettings();
      if (settings.emailRecipients.includes(input.email)) {
        throw new Error("Email already in recipients list");
      }

      return await saveAlertSettings({
        emailRecipients: [...settings.emailRecipients, input.email],
      });
    }),

  /**
   * Remove an email recipient
   */
  removeEmailRecipient: protectedProcedure
    .input(z.object({ email: z.string() }))
    .mutation(async ({ input }) => {
      const settings = await getAlertSettings();
      const newRecipients = settings.emailRecipients.filter((e) => e !== input.email);

      if (newRecipients.length === 0) {
        throw new Error("Cannot remove last email recipient");
      }

      return await saveAlertSettings({
        emailRecipients: newRecipients,
      });
    }),

  /**
   * Add an SMS recipient
   */
  addSmsRecipient: protectedProcedure
    .input(z.object({ phone: z.string() }))
    .mutation(async ({ input }) => {
      if (!isValidPhoneNumber(input.phone)) {
        throw new Error("Invalid phone number (must be E.164 format, e.g., +1234567890)");
      }

      const settings = await getAlertSettings();
      if (settings.smsRecipients.includes(input.phone)) {
        throw new Error("Phone number already in recipients list");
      }

      return await saveAlertSettings({
        smsRecipients: [...settings.smsRecipients, input.phone],
      });
    }),

  /**
   * Remove an SMS recipient
   */
  removeSmsRecipient: protectedProcedure
    .input(z.object({ phone: z.string() }))
    .mutation(async ({ input }) => {
      const settings = await getAlertSettings();
      return await saveAlertSettings({
        smsRecipients: settings.smsRecipients.filter((p) => p !== input.phone),
      });
    }),

  /**
   * Test email alert
   */
  testEmailAlert: protectedProcedure.mutation(async () => {
    const { sendEmail } = await import("./smtp-email");
    const { COMPANY_INFO } = await import("../shared/constants");
    const settings = await getAlertSettings();

    if (!settings.emailAlertsEnabled || settings.emailRecipients.length === 0) {
      throw new Error("Email alerts not configured");
    }

    const timestamp = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });

    for (const recipient of settings.emailRecipients) {
      await sendEmail({
        to: recipient,
        subject: "🧪 Test Alert: Fraud Notification System",
        emailType: "admin",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">🧪 Test Alert</h2>
            
            <div style="background: #dbeafe; border-left: 4px solid #2563eb; padding: 15px; margin: 15px 0;">
              <p style="margin: 0;">This is a test notification from the fraud alert system.</p>
              <p style="margin: 5px 0 0 0;">If you received this email, your alert settings are configured correctly.</p>
            </div>
            
            <h3>Current Settings</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Email Alerts:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${settings.emailAlertsEnabled ? "Enabled" : "Disabled"}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>SMS Alerts:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${settings.smsAlertsEnabled ? "Enabled" : "Disabled"}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Alert on Moderate Risk:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${settings.alertOnModerateRisk ? "Yes" : "No"}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Alert on High Risk:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${settings.alertOnHighRisk ? "Yes" : "No"}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Alert on Payment Hold:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${settings.alertOnPaymentHold ? "Yes" : "No"}</td></tr>
              <tr><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Test Sent At:</strong></td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${timestamp} EST</td></tr>
            </table>
            
            <p style="margin-top: 20px; color: #6b7280; font-size: 12px;">
              This test notification was triggered from the ${COMPANY_INFO.name} admin panel.
            </p>
          </div>
        `,
      });
    }

    return { success: true, message: `Test email sent to ${settings.emailRecipients.length} recipient(s)` };
  }),

  /**
   * Test SMS alert
   */
  testSmsAlert: protectedProcedure.mutation(async () => {
    const { sendSmsAlert, shouldSendSmsAlert } = await import("./alert-settings");
    const settings = await getAlertSettings();

    if (!shouldSendSmsAlert(settings)) {
      throw new Error("SMS alerts not configured. Please enable SMS alerts and add phone numbers.");
    }

    const result = await sendSmsAlert(
      settings,
      "🧪 Test Alert: This is a test notification from the Sports Radar Ltd fraud alert system. If you received this, SMS alerts are working correctly."
    );

    if (!result.success) {
      throw new Error(result.error || "Failed to send test SMS");
    }

    return { success: true, message: `Test SMS sent to ${settings.smsRecipients.length} recipient(s)` };
  }),

  /**
   * Check Twilio configuration status
   */
  getTwilioStatus: protectedProcedure.query(async () => {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const phoneNumber = process.env.TWILIO_PHONE_NUMBER;

    return {
      configured: !!(accountSid && authToken && phoneNumber),
      hasAccountSid: !!accountSid,
      hasAuthToken: !!authToken,
      hasPhoneNumber: !!phoneNumber,
      phoneNumber: phoneNumber ? `${phoneNumber.slice(0, 4)}****${phoneNumber.slice(-4)}` : null,
    };
  }),

  /**
   * Check Square webhook configuration status
   */
  getWebhookStatus: protectedProcedure.query(async () => {
    const signatureKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;

    return {
      configured: !!signatureKey,
      webhookUrl: "/api/square/webhooks",
      healthCheckUrl: "/api/square/webhooks/health",
    };
  }),
});

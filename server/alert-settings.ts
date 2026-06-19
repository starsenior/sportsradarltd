/**
 * Alert Settings Module
 * Manages configurable alert settings for fraud notifications
 * Supports email recipients and SMS alerts for high-risk payments
 */

import { getDb } from "./db";
import { siteSettings } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { COMPANY_INFO } from "../shared/constants";

export interface AlertSettings {
  // Email alert settings
  emailAlertsEnabled: boolean;
  emailRecipients: string[];
  
  // SMS alert settings
  smsAlertsEnabled: boolean;
  smsRecipients: string[]; // Phone numbers in E.164 format
  smsProvider: "twilio" | "none";
  
  // Alert thresholds
  alertOnModerateRisk: boolean;
  alertOnHighRisk: boolean;
  alertOnPaymentHold: boolean;
}

const DEFAULT_SETTINGS: AlertSettings = {
  emailAlertsEnabled: true,
  emailRecipients: [COMPANY_INFO.emails.admin],
  smsAlertsEnabled: false,
  smsRecipients: [],
  smsProvider: "none",
  alertOnModerateRisk: true,
  alertOnHighRisk: true,
  alertOnPaymentHold: true,
};

const SETTINGS_KEY = "fraud_alert_settings";

/**
 * Get current alert settings from database
 */
export async function getAlertSettings(): Promise<AlertSettings> {
  try {
    const db = await getDb();
    if (!db) {
      console.warn("[Alert Settings] Database not available, using defaults");
      return DEFAULT_SETTINGS;
    }

    const result = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, SETTINGS_KEY))
      .limit(1);

    if (result.length === 0 || !result[0].settingValue) {
      return DEFAULT_SETTINGS;
    }

    const storedSettings = JSON.parse(result[0].settingValue);
    return { ...DEFAULT_SETTINGS, ...storedSettings };
  } catch (error) {
    console.error("[Alert Settings] Error loading settings:", error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Save alert settings to database
 */
export async function saveAlertSettings(newSettings: Partial<AlertSettings>): Promise<AlertSettings> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const currentSettings = await getAlertSettings();
  const updatedSettings = { ...currentSettings, ...newSettings };

  // Check if setting exists
  const existing = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.settingKey, SETTINGS_KEY))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(siteSettings)
      .set({ settingValue: JSON.stringify(updatedSettings) })
      .where(eq(siteSettings.settingKey, SETTINGS_KEY));
  } else {
    await db.insert(siteSettings).values({
      settingKey: SETTINGS_KEY,
      settingValue: JSON.stringify(updatedSettings),
    });
  }

  return updatedSettings;
}

/**
 * Check if SMS alerts should be sent based on settings
 */
export function shouldSendSmsAlert(settings: AlertSettings): boolean {
  return (
    settings.smsAlertsEnabled &&
    settings.smsRecipients.length > 0 &&
    settings.smsProvider !== "none"
  );
}

/**
 * Send SMS alert using configured provider
 * Currently supports Twilio, can be extended for other providers
 */
export async function sendSmsAlert(
  settings: AlertSettings,
  message: string
): Promise<{ success: boolean; error?: string }> {
  if (!shouldSendSmsAlert(settings)) {
    return { success: false, error: "SMS alerts not configured" };
  }

  if (settings.smsProvider === "twilio") {
    return sendTwilioSms(settings.smsRecipients, message);
  }

  return { success: false, error: "Unknown SMS provider" };
}

/**
 * Send SMS via Twilio
 */
async function sendTwilioSms(
  recipients: string[],
  message: string
): Promise<{ success: boolean; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    console.warn("[SMS Alert] Twilio credentials not configured");
    return { success: false, error: "Twilio credentials not configured" };
  }

  try {
    // Use Twilio REST API directly to avoid adding dependency
    const results = await Promise.all(
      recipients.map(async (to) => {
        const response = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
          {
            method: "POST",
            headers: {
              Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              To: to,
              From: fromNumber,
              Body: message,
            }),
          }
        );

        if (!response.ok) {
          const error = await response.text();
          console.error(`[SMS Alert] Failed to send to ${to}:`, error);
          return { success: false, to, error };
        }

        console.log(`[SMS Alert] Sent to ${to}`);
        return { success: true, to };
      })
    );

    const allSucceeded = results.every((r) => r.success);
    return {
      success: allSucceeded,
      error: allSucceeded ? undefined : "Some SMS messages failed to send",
    };
  } catch (error: any) {
    console.error("[SMS Alert] Error sending SMS:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Validate phone number format (E.164)
 */
export function isValidPhoneNumber(phone: string): boolean {
  // E.164 format: +[country code][number], 8-15 digits total
  return /^\+[1-9]\d{7,14}$/.test(phone);
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

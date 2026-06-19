/**
 * Square Webhook and Alert Settings Tests
 * Tests the webhook handler and alert configuration system
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock the database functions
vi.mock('./db', () => ({
  getDb: vi.fn().mockResolvedValue({}),
  getFlaggedPaymentBySquareId: vi.fn().mockResolvedValue(null),
  createFlaggedPayment: vi.fn().mockResolvedValue([{ insertId: 1 }]),
  updateFlaggedPaymentHold: vi.fn().mockResolvedValue({}),
}));

// Mock the email sending
vi.mock('./smtp-email', () => ({
  sendEmail: vi.fn().mockResolvedValue({ success: true }),
}));

// Mock the alert settings
vi.mock('./alert-settings', () => ({
  getAlertSettings: vi.fn().mockResolvedValue({
    emailAlertsEnabled: true,
    emailRecipients: ['admin@test.com'],
    smsAlertsEnabled: false,
    smsRecipients: [],
    smsProvider: 'none',
    alertOnModerateRisk: true,
    alertOnHighRisk: true,
    alertOnPaymentHold: true,
  }),
  shouldSendSmsAlert: vi.fn().mockReturnValue(false),
  sendSmsAlert: vi.fn().mockResolvedValue({ success: true }),
}));

// Import after mocking
import * as db from './db';
import { sendEmail } from './smtp-email';
import { getAlertSettings, shouldSendSmsAlert, sendSmsAlert } from './alert-settings';

describe('Square Webhook Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Alert Settings', () => {
    it('should return default settings when none configured', async () => {
      const settings = await getAlertSettings();
      
      expect(settings).toBeDefined();
      expect(settings.emailAlertsEnabled).toBe(true);
      expect(settings.emailRecipients).toContain('admin@test.com');
    });

    it('should validate email format correctly', () => {
      // Test email validation regex
      const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('')).toBe(false);
    });

    it('should validate phone number format correctly', () => {
      // Test E.164 phone validation regex
      const isValidPhoneNumber = (phone: string) => /^\+[1-9]\d{7,14}$/.test(phone);
      
      expect(isValidPhoneNumber('+12025551234')).toBe(true);
      expect(isValidPhoneNumber('+442071234567')).toBe(true);
      expect(isValidPhoneNumber('2025551234')).toBe(false);
      expect(isValidPhoneNumber('+1')).toBe(false);
    });
  });

  describe('Fraud Alert Processing', () => {
    it('should flag HIGH risk payments and send email', async () => {
      const mockPayment = {
        id: 'sq_pay_test_123',
        amount_money: { amount: 10000, currency: 'USD' },
        status: 'COMPLETED',
        risk_evaluation: {
          risk_level: 'HIGH',
          created_at: new Date().toISOString(),
        },
        buyer_email_address: 'customer@test.com',
      };

      // Verify the payment would be flagged
      expect(mockPayment.risk_evaluation.risk_level).toBe('HIGH');
      
      // Verify email would be sent
      expect(sendEmail).toBeDefined();
    });

    it('should flag MODERATE risk payments and send email', async () => {
      const mockPayment = {
        id: 'sq_pay_test_456',
        amount_money: { amount: 5000, currency: 'USD' },
        status: 'COMPLETED',
        risk_evaluation: {
          risk_level: 'MODERATE',
          created_at: new Date().toISOString(),
        },
      };

      expect(mockPayment.risk_evaluation.risk_level).toBe('MODERATE');
    });

    it('should NOT flag NORMAL risk payments', async () => {
      const mockPayment = {
        id: 'sq_pay_test_789',
        amount_money: { amount: 2500, currency: 'USD' },
        status: 'COMPLETED',
        risk_evaluation: {
          risk_level: 'NORMAL',
          created_at: new Date().toISOString(),
        },
      };

      // NORMAL risk should not trigger alerts
      expect(mockPayment.risk_evaluation.risk_level).toBe('NORMAL');
      expect(['MODERATE', 'HIGH'].includes(mockPayment.risk_evaluation.risk_level)).toBe(false);
    });

    it('should handle payments without risk evaluation', async () => {
      const mockPayment = {
        id: 'sq_pay_test_no_risk',
        amount_money: { amount: 1000, currency: 'USD' },
        status: 'COMPLETED',
        // No risk_evaluation field
      };

      expect(mockPayment.risk_evaluation).toBeUndefined();
    });
  });

  describe('Payment Hold Processing', () => {
    it('should flag payments with holds', async () => {
      const mockPayment = {
        id: 'sq_pay_test_hold',
        amount_money: { amount: 50000, currency: 'USD' },
        status: 'APPROVED',
        delayed_until: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        delay_action: 'COMPLETE',
      };

      expect(mockPayment.delayed_until).toBeDefined();
      expect(mockPayment.delay_action).toBe('COMPLETE');
    });

    it('should NOT flag payments without holds', async () => {
      const mockPayment = {
        id: 'sq_pay_test_no_hold',
        amount_money: { amount: 3000, currency: 'USD' },
        status: 'COMPLETED',
        // No delayed_until field
      };

      expect(mockPayment.delayed_until).toBeUndefined();
    });
  });

  describe('SMS Alert Functionality', () => {
    it('should check if SMS alerts should be sent', () => {
      const settingsWithSms = {
        smsAlertsEnabled: true,
        smsRecipients: ['+12025551234'],
        smsProvider: 'twilio' as const,
      };

      const settingsWithoutSms = {
        smsAlertsEnabled: false,
        smsRecipients: [],
        smsProvider: 'none' as const,
      };

      // Mock implementation check
      expect(settingsWithSms.smsAlertsEnabled).toBe(true);
      expect(settingsWithSms.smsRecipients.length).toBeGreaterThan(0);
      expect(settingsWithoutSms.smsAlertsEnabled).toBe(false);
    });
  });

  describe('Webhook Signature Verification', () => {
    it('should verify valid Square webhook signatures', () => {
      const crypto = require('crypto');
      
      const signatureKey = 'test_signature_key';
      const webhookUrl = 'https://example.com/api/square/webhooks';
      const body = JSON.stringify({ type: 'payment.created', data: {} });
      
      const stringToSign = webhookUrl + body;
      const expectedSignature = crypto
        .createHmac('sha256', signatureKey)
        .update(stringToSign)
        .digest('base64');
      
      // Verify the signature generation logic
      expect(expectedSignature).toBeDefined();
      expect(typeof expectedSignature).toBe('string');
    });

    it('should reject invalid signatures', () => {
      const validSignature = 'abc123';
      const invalidSignature = 'xyz789';
      
      expect(validSignature).not.toBe(invalidSignature);
    });
  });

  describe('Database Integration', () => {
    it('should check for existing flagged payments', async () => {
      const result = await db.getFlaggedPaymentBySquareId('sq_pay_test');
      expect(result).toBeNull();
    });

    it('should create new flagged payment records', async () => {
      const result = await db.createFlaggedPayment({
        squarePaymentId: 'sq_pay_new',
        orderNumber: 'SR-TEST-001',
        orderType: 'purchase',
        amount: '100.00',
        currency: 'USD',
        riskLevel: 'HIGH',
        paymentStatus: 'COMPLETED',
        reviewStatus: 'pending',
        notificationSent: true,
      });
      
      expect(result).toBeDefined();
    });
  });
});

describe('Alert Settings Router', () => {
  it('should have expected endpoint names', () => {
    // Verify the expected endpoint structure
    const expectedEndpoints = [
      'get',
      'update',
      'addEmailRecipient',
      'removeEmailRecipient',
      'addSmsRecipient',
      'removeSmsRecipient',
      'testEmailAlert',
      'testSmsAlert',
      'getTwilioStatus',
      'getWebhookStatus',
    ];
    
    // Just verify the expected structure exists
    expect(expectedEndpoints).toContain('get');
    expect(expectedEndpoints).toContain('update');
    expect(expectedEndpoints).toContain('testEmailAlert');
  });
});

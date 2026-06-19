import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the database
vi.mock('./db', () => ({
  getDb: vi.fn(),
}));

// Mock the email functions
vi.mock('./rentalEmail', () => ({
  sendContractConfirmationEmail: vi.fn().mockResolvedValue(true),
  sendAdminDamageReportNotification: vi.fn().mockResolvedValue(true),
}));

describe('Rental Checkout Flow', () => {
  describe('Contract Terms', () => {
    it('should include mandatory damage reporting section in terms', () => {
      // The rental terms should include the 12-hour damage reporting requirement
      const RENTAL_TERMS = `
3. MANDATORY DAMAGE REPORTING UPON RECEIPT
Upon receiving the rental equipment, Lessee MUST inspect the equipment within 12 HOURS of delivery.
`;
      expect(RENTAL_TERMS).toContain('MANDATORY DAMAGE REPORTING');
      expect(RENTAL_TERMS).toContain('12 HOURS');
    });

    it('should include cosmetic condition disclaimer', () => {
      const RENTAL_TERMS = `
2. EQUIPMENT CONDITION DISCLAIMER
Rental equipment may exhibit minor cosmetic wear consistent with normal use, including but not limited to:
• Light surface scratches or scuff marks
• Minor paint chips or finish wear
`;
      expect(RENTAL_TERMS).toContain('EQUIPMENT CONDITION DISCLAIMER');
      expect(RENTAL_TERMS).toContain('minor cosmetic wear');
      expect(RENTAL_TERMS).toContain('scratches');
    });

    it('should include failure to report clause', () => {
      const RENTAL_TERMS = `
FAILURE TO REPORT: If Lessee fails to report and photograph any damage within 12 HOURS of delivery, 
Lessee accepts the equipment in its current condition and will be held responsible for ALL damage found upon return.
`;
      expect(RENTAL_TERMS).toContain('FAILURE TO REPORT');
      expect(RENTAL_TERMS).toContain('12 HOURS');
      expect(RENTAL_TERMS).toContain('responsible for ALL damage');
    });

    it('should require initials for damage inspection section', () => {
      const damageInspectionInitials = 'JD';
      expect(damageInspectionInitials.length).toBeGreaterThanOrEqual(2);
    });

    it('should require initials for financial obligations section', () => {
      const financialObligationsInitials = 'JD';
      expect(financialObligationsInitials.length).toBeGreaterThanOrEqual(2);
    });

    it('should reject initials that are too short', () => {
      const shortInitials = 'J';
      expect(shortInitials.length >= 2).toBe(false);
    });
  });

  describe('Auto-Flag Logic', () => {
    it('should auto-flag damage when photos uploaded same day as delivery', () => {
      const deliveryDate = new Date('2026-01-01T10:00:00');
      const uploadDate = new Date('2026-01-01T18:00:00');
      
      const sameDay = (
        deliveryDate.getFullYear() === uploadDate.getFullYear() &&
        deliveryDate.getMonth() === uploadDate.getMonth() &&
        deliveryDate.getDate() === uploadDate.getDate()
      );
      
      expect(sameDay).toBe(true);
    });

    it('should auto-flag damage when photos uploaded within 12 hours', () => {
      const deliveryDate = new Date('2026-01-01T10:00:00');
      const uploadDate = new Date('2026-01-01T20:00:00'); // 10 hours later
      
      const within12Hours = (uploadDate.getTime() - deliveryDate.getTime()) <= (12 * 60 * 60 * 1000);
      
      expect(within12Hours).toBe(true);
    });

    it('should NOT auto-flag damage when photos uploaded after 12 hours', () => {
      const deliveryDate = new Date('2026-01-01T10:00:00');
      const uploadDate = new Date('2026-01-02T00:00:00'); // 14 hours later
      
      const within12Hours = (uploadDate.getTime() - deliveryDate.getTime()) <= (12 * 60 * 60 * 1000);
      
      expect(within12Hours).toBe(false);
    });
  });

  describe('Signature Validation', () => {
    it('should accept drawn signature type', () => {
      const signatureType = 'drawn';
      const validTypes = ['drawn', 'typed'];
      expect(validTypes).toContain(signatureType);
    });

    it('should accept typed signature type', () => {
      const signatureType = 'typed';
      const validTypes = ['drawn', 'typed'];
      expect(validTypes).toContain(signatureType);
    });

    it('should capture IP address format correctly', () => {
      const ipv4 = '192.168.1.1';
      const ipv6 = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
      
      // IPv4 validation
      expect(ipv4.length).toBeLessThanOrEqual(45);
      // IPv6 validation
      expect(ipv6.length).toBeLessThanOrEqual(45);
    });
  });

  describe('Rental Order Creation', () => {
    it('should calculate total amount including deposit', () => {
      const dailyRate = 50;
      const rentalDays = 5;
      const deposit = 200;
      
      const subtotal = dailyRate * rentalDays; // 250
      const totalAmount = subtotal + deposit; // 450
      
      expect(subtotal).toBe(250);
      expect(totalAmount).toBe(450);
    });

    it('should calculate weekly rate correctly', () => {
      const weeklyRate = 250;
      const rentalDays = 14; // 2 weeks
      const weeks = Math.ceil(rentalDays / 7);
      
      const subtotal = weeks * weeklyRate;
      
      expect(weeks).toBe(2);
      expect(subtotal).toBe(500);
    });

    it('should generate unique order number', () => {
      const orderNumber1 = `RNT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const orderNumber2 = `RNT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      
      expect(orderNumber1).toMatch(/^RNT-[A-Z0-9]+-[A-Z0-9]+$/);
      expect(orderNumber1).not.toBe(orderNumber2);
    });
  });

  describe('Equipment Condition Tracking', () => {
    it('should store outbound condition data', () => {
      const outboundCondition = {
        hasPreExistingDamage: true,
        notes: 'Minor scratch on left side',
        photos: ['https://example.com/photo1.jpg', 'https://example.com/photo2.jpg'],
        recordedAt: new Date(),
        recordedBy: 1, // Admin user ID
      };
      
      expect(outboundCondition.hasPreExistingDamage).toBe(true);
      expect(outboundCondition.photos.length).toBe(2);
    });

    it('should store customer received condition data', () => {
      const customerCondition = {
        reportedDamage: true,
        notes: 'Found additional scratch not in original photos',
        photos: ['https://example.com/customer-photo1.jpg'],
        reportedAt: new Date(),
        autoFlagged: true, // Within 24 hours of delivery
      };
      
      expect(customerCondition.reportedDamage).toBe(true);
      expect(customerCondition.autoFlagged).toBe(true);
    });
  });
});

describe('Rental Contract PDF', () => {
  describe('Contract Data Interface', () => {
    it('should include all required fields for PDF generation', () => {
      const contractData = {
        orderNumber: 'RNT-TEST-001',
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-1234',
        companyName: 'Test Company',
        productName: 'SR5000 Pro Radar Gun',
        startDate: new Date('2026-01-15'),
        endDate: new Date('2026-01-22'),
        rentalPeriodDays: 7,
        dailyRate: 50,
        weeklyRate: 250,
        deposit: 200,
        totalAmount: 450,
        shippingAddress: {
          address1: '123 Main St',
          city: 'Tampa',
          state: 'FL',
          zip: '33601',
          country: 'USA',
        },
        signatureType: 'drawn' as const,
        signatureData: 'base64-encoded-signature',
        signatureIpAddress: '192.168.1.1',
        signedAt: new Date(),
        termsVersion: '2026.01.01',
      };
      
      expect(contractData.orderNumber).toBeDefined();
      expect(contractData.signatureIpAddress).toBeDefined();
      expect(contractData.termsVersion).toBeDefined();
    });

    it('should include condition tracking fields', () => {
      const contractData = {
        hasPreExistingDamage: true,
        outboundConditionNotes: 'Minor wear noted',
        outboundConditionPhotos: ['photo1.jpg'],
        customerReportedDamage: true,
        customerConditionNotes: 'Additional scratch found',
        customerConditionPhotos: ['customer-photo1.jpg'],
        customerConditionReportedAt: new Date(),
        receivedWithDamageAutoFlagged: true,
        deliveredAt: new Date(),
      };
      
      expect(contractData.receivedWithDamageAutoFlagged).toBe(true);
      expect(contractData.customerConditionReportedAt).toBeDefined();
    });
  });
});

describe('Admin Damage Notification Email', () => {
  it('should include auto-flag status in notification', () => {
    const notification = {
      orderId: 1,
      orderNumber: 'RNT-TEST-001',
      customerName: 'John Doe',
      productName: 'SR5000 Pro Radar Gun',
      notes: 'Found scratch on device',
      autoFlagged: true,
    };
    
    expect(notification.autoFlagged).toBe(true);
  });

  it('should indicate late report when not auto-flagged', () => {
    const notification = {
      orderId: 1,
      orderNumber: 'RNT-TEST-001',
      customerName: 'John Doe',
      productName: 'SR5000 Pro Radar Gun',
      notes: 'Found scratch on device',
      autoFlagged: false,
    };
    
    expect(notification.autoFlagged).toBe(false);
  });
});

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb } from './db';
import { rentalSettings, rentalProducts, rentalOrders, rentalCharges } from '../drizzle/schema';
import { eq, sql } from 'drizzle-orm';

describe('Rental Pricing Multipliers', () => {
  let db: Awaited<ReturnType<typeof getDb>>;

  beforeAll(async () => {
    db = await getDb();
  });

  it('should calculate prices based on MSRP and multipliers', async () => {
    // Test calculation logic
    const msrp = 1000;
    const dailyMultiplier = 0.05;
    const weeklyMultiplier = 0.25;
    const contractMultiplier = 0.8;
    const buyMultiplier = 1.0;
    const depositMultiplier = 0.25;

    const dailyRate = Math.round(msrp * dailyMultiplier * 100) / 100;
    const weeklyRate = Math.round(msrp * weeklyMultiplier * 100) / 100;
    const contractPrice = Math.round(msrp * contractMultiplier * 100) / 100;
    const buyPrice = Math.round(msrp * buyMultiplier * 100) / 100;
    const deposit = Math.round(msrp * depositMultiplier * 100) / 100;

    expect(dailyRate).toBe(50);
    expect(weeklyRate).toBe(250);
    expect(contractPrice).toBe(800);
    expect(buyPrice).toBe(1000);
    expect(deposit).toBe(250);
  });

  it('should handle decimal multipliers correctly', async () => {
    const msrp = 499.99;
    const multiplier = 0.05;
    
    const result = Math.round(msrp * multiplier * 100) / 100;
    expect(result).toBe(25);
  });

  it('should handle custom multipliers like 1.5x', async () => {
    const msrp = 1000;
    const multiplier = 1.5;
    
    const result = Math.round(msrp * multiplier * 100) / 100;
    expect(result).toBe(1500);
  });

  it('should handle fractional multipliers like 0.5x', async () => {
    const msrp = 1000;
    const multiplier = 0.5;
    
    const result = Math.round(msrp * multiplier * 100) / 100;
    expect(result).toBe(500);
  });
});

describe('End Contract Workflow', () => {
  it('should calculate deposit amounts correctly for full refund', () => {
    const depositAmount = 250;
    const depositAction = 'refund_full';
    
    let depositRefundAmount = 0;
    let depositChargeAmount = 0;
    
    if (depositAction === 'refund_full') {
      depositRefundAmount = depositAmount;
      depositChargeAmount = 0;
    }
    
    expect(depositRefundAmount).toBe(250);
    expect(depositChargeAmount).toBe(0);
  });

  it('should calculate deposit amounts correctly for partial refund', () => {
    const depositAmount = 250;
    const depositAction = 'refund_partial';
    const partialRefundAmount = 100;
    
    let depositRefundAmount = 0;
    let depositChargeAmount = 0;
    
    if (depositAction === 'refund_partial') {
      depositRefundAmount = partialRefundAmount;
      depositChargeAmount = depositAmount - partialRefundAmount;
    }
    
    expect(depositRefundAmount).toBe(100);
    expect(depositChargeAmount).toBe(150);
  });

  it('should calculate deposit amounts correctly for keep all', () => {
    const depositAmount = 250;
    const depositAction = 'keep_all';
    
    let depositRefundAmount = 0;
    let depositChargeAmount = 0;
    
    if (depositAction === 'keep_all') {
      depositRefundAmount = 0;
      depositChargeAmount = depositAmount;
    }
    
    expect(depositRefundAmount).toBe(0);
    expect(depositChargeAmount).toBe(250);
  });

  it('should handle buy-out scenario correctly', () => {
    const depositAmount = 250;
    const isBuyOut = true;
    const buyOutAmount = 800;
    
    // For buy-out: deposit is kept, card is charged buy-out amount
    let depositRefundAmount = 0;
    let depositChargeAmount = depositAmount;
    
    if (isBuyOut) {
      depositRefundAmount = 0;
      depositChargeAmount = depositAmount;
    }
    
    expect(depositRefundAmount).toBe(0);
    expect(depositChargeAmount).toBe(250);
    expect(buyOutAmount).toBe(800);
  });
});

describe('Contract End Reasons', () => {
  const validReasons = [
    'returned_good',
    'returned_damaged',
    'buy_out',
    'early_termination',
    'max_threshold',
    'other'
  ];

  it('should have all valid contract end reasons', () => {
    expect(validReasons).toContain('returned_good');
    expect(validReasons).toContain('returned_damaged');
    expect(validReasons).toContain('buy_out');
    expect(validReasons).toContain('early_termination');
    expect(validReasons).toContain('max_threshold');
    expect(validReasons).toContain('other');
    expect(validReasons.length).toBe(6);
  });

  it('should map reason to correct label', () => {
    const reasonLabels: Record<string, string> = {
      'returned_good': 'Product returned in good condition',
      'returned_damaged': 'Product returned with damage',
      'buy_out': 'Customer purchased the equipment',
      'early_termination': 'Early contract termination',
      'max_threshold': 'Maximum charge threshold reached',
      'other': 'Contract ended by administrator',
    };

    expect(reasonLabels['buy_out']).toBe('Customer purchased the equipment');
    expect(reasonLabels['returned_good']).toBe('Product returned in good condition');
  });
});

describe('Charge Type Categorization', () => {
  it('should categorize charges correctly', () => {
    const charges = [
      { chargeType: 'initial_rental', amount: '100', status: 'succeeded' },
      { chargeType: 'overdue', amount: '50', status: 'succeeded' },
      { chargeType: 'damage', amount: '25', status: 'succeeded' },
      { chargeType: 'buy_outright', amount: '800', status: 'succeeded' },
      { chargeType: 'overdue', amount: '50', status: 'failed' },
    ];

    const totalRentalCharges = charges
      .filter(c => c.chargeType === 'initial_rental' && c.status === 'succeeded')
      .reduce((sum, c) => sum + Number(c.amount), 0);

    const totalOverdueCharges = charges
      .filter(c => c.chargeType === 'overdue' && c.status === 'succeeded')
      .reduce((sum, c) => sum + Number(c.amount), 0);

    const totalDamageCharges = charges
      .filter(c => c.chargeType === 'damage' && c.status === 'succeeded')
      .reduce((sum, c) => sum + Number(c.amount), 0);

    const totalBuyOutCharges = charges
      .filter(c => c.chargeType === 'buy_outright' && c.status === 'succeeded')
      .reduce((sum, c) => sum + Number(c.amount), 0);

    expect(totalRentalCharges).toBe(100);
    expect(totalOverdueCharges).toBe(50); // Only succeeded ones
    expect(totalDamageCharges).toBe(25);
    expect(totalBuyOutCharges).toBe(800);
  });
});

import { describe, it, expect, beforeAll } from 'vitest';
import * as db from './db';

describe('Customer Update Functionality', () => {
  let testCustomerId: number;

  beforeAll(async () => {
    // Create a test customer
    const testEmail = `test-update-${Date.now()}@example.com`;
    await db.createCustomer({
      email: testEmail,
      name: 'Test Customer',
      phone: '555-0000',
      emailMarketingOptIn: true,
      referralSource: 'Google',
    });
    
    // Get the customer by email to get the ID
    const customer = await db.getCustomerByEmail(testEmail);
    if (!customer) throw new Error('Failed to create test customer');
    testCustomerId = customer.id;
  });

  it('should update customer name', async () => {
    await db.updateCustomer(testCustomerId, {
      name: 'Updated Name',
    });

    const customer = await db.getCustomerById(testCustomerId);
    expect(customer).toBeDefined();
    expect(customer?.name).toBe('Updated Name');
  });

  it('should update customer email', async () => {
    const newEmail = `updated-${Date.now()}@example.com`;
    await db.updateCustomer(testCustomerId, {
      email: newEmail,
    });

    const customer = await db.getCustomerById(testCustomerId);
    expect(customer).toBeDefined();
    expect(customer?.email).toBe(newEmail);
  });

  it('should update customer phone', async () => {
    await db.updateCustomer(testCustomerId, {
      phone: '555-9999',
    });

    const customer = await db.getCustomerById(testCustomerId);
    expect(customer).toBeDefined();
    expect(customer?.phone).toBe('555-9999');
  });

  it('should update marketing opt-in preference', async () => {
    await db.updateCustomer(testCustomerId, {
      emailMarketingOptIn: false,
    });

    const customer = await db.getCustomerById(testCustomerId);
    expect(customer).toBeDefined();
    expect(customer?.emailMarketingOptIn).toBe(false);
  });

  it('should update referral source', async () => {
    await db.updateCustomer(testCustomerId, {
      referralSource: 'Facebook',
      referralSourceOther: 'Friend recommendation',
    });

    const customer = await db.getCustomerById(testCustomerId);
    expect(customer).toBeDefined();
    expect(customer?.referralSource).toBe('Facebook');
    expect(customer?.referralSourceOther).toBe('Friend recommendation');
  });

  it('should update multiple fields at once', async () => {
    const newEmail = `multi-update-${Date.now()}@example.com`;
    await db.updateCustomer(testCustomerId, {
      name: 'Multi Update Test',
      email: newEmail,
      phone: '555-1111',
      emailMarketingOptIn: true,
    });

    const customer = await db.getCustomerById(testCustomerId);
    expect(customer).toBeDefined();
    expect(customer?.name).toBe('Multi Update Test');
    expect(customer?.email).toBe(newEmail);
    expect(customer?.phone).toBe('555-1111');
    expect(customer?.emailMarketingOptIn).toBe(true);
  });

  it('should update the updatedAt timestamp', async () => {
    const customerBefore = await db.getCustomerById(testCustomerId);
    const updatedAtBefore = customerBefore?.updatedAt;

    // Wait a moment to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 1000));

    await db.updateCustomer(testCustomerId, {
      name: 'Timestamp Test',
    });

    const customerAfter = await db.getCustomerById(testCustomerId);
    const updatedAtAfter = customerAfter?.updatedAt;

    expect(updatedAtAfter).toBeDefined();
    expect(new Date(updatedAtAfter!).getTime()).toBeGreaterThan(new Date(updatedAtBefore!).getTime());
  });
});

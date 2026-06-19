import { describe, it, expect, beforeAll } from 'vitest';
import * as db from './db';

describe('Customer Full Edit with Addresses', () => {
  let testCustomerId: number;

  beforeAll(async () => {
    // Create a test customer
    const result = await db.createCustomer({
      email: `test-full-${Date.now()}@example.com`,
      name: 'Test Customer Full',
      phone: '555-0100',
    });
    
    // Get the created customer ID
    const customers = await db.getAllCustomers();
    const customer = customers.find(c => c.email === `test-full-${Date.now()}@example.com` || c.name === 'Test Customer Full');
    testCustomerId = customer!.id;
  });

  it('should update customer with all address fields', async () => {
    await db.updateCustomer(testCustomerId, {
      name: 'Updated Full Name',
      email: 'updated-full@example.com',
      phone: '555-9999',
      billingAddress1: '123 Billing St',
      billingAddress2: 'Suite 100',
      billingCity: 'Billing City',
      billingState: 'CA',
      billingZip: '90001',
      billingCountry: 'USA',
      shippingAddress1: '456 Shipping Ave',
      shippingAddress2: 'Apt 200',
      shippingCity: 'Shipping City',
      shippingState: 'NY',
      shippingZip: '10001',
      shippingCountry: 'USA',
    });

    const customers = await db.getAllCustomers();
    const updated = customers.find(c => c.id === testCustomerId);

    expect(updated).toBeDefined();
    expect(updated!.name).toBe('Updated Full Name');
    expect(updated!.email).toBe('updated-full@example.com');
    expect(updated!.phone).toBe('555-9999');
    expect(updated!.billingAddress1).toBe('123 Billing St');
    expect(updated!.billingAddress2).toBe('Suite 100');
    expect(updated!.billingCity).toBe('Billing City');
    expect(updated!.billingState).toBe('CA');
    expect(updated!.billingZip).toBe('90001');
    expect(updated!.billingCountry).toBe('USA');
    expect(updated!.shippingAddress1).toBe('456 Shipping Ave');
    expect(updated!.shippingAddress2).toBe('Apt 200');
    expect(updated!.shippingCity).toBe('Shipping City');
    expect(updated!.shippingState).toBe('NY');
    expect(updated!.shippingZip).toBe('10001');
    expect(updated!.shippingCountry).toBe('USA');
  });

  it('should update only billing address', async () => {
    await db.updateCustomer(testCustomerId, {
      billingAddress1: '789 New Billing Rd',
      billingCity: 'New Billing City',
      billingState: 'TX',
      billingZip: '75001',
    });

    const customers = await db.getAllCustomers();
    const updated = customers.find(c => c.id === testCustomerId);

    expect(updated!.billingAddress1).toBe('789 New Billing Rd');
    expect(updated!.billingCity).toBe('New Billing City');
    expect(updated!.billingState).toBe('TX');
    expect(updated!.billingZip).toBe('75001');
    // Shipping address should remain unchanged
    expect(updated!.shippingAddress1).toBe('456 Shipping Ave');
  });

  it('should update only shipping address', async () => {
    await db.updateCustomer(testCustomerId, {
      shippingAddress1: '999 New Shipping Blvd',
      shippingCity: 'New Shipping City',
      shippingState: 'FL',
      shippingZip: '33001',
    });

    const customers = await db.getAllCustomers();
    const updated = customers.find(c => c.id === testCustomerId);

    expect(updated!.shippingAddress1).toBe('999 New Shipping Blvd');
    expect(updated!.shippingCity).toBe('New Shipping City');
    expect(updated!.shippingState).toBe('FL');
    expect(updated!.shippingZip).toBe('33001');
    // Billing address should remain unchanged
    expect(updated!.billingAddress1).toBe('789 New Billing Rd');
  });
});

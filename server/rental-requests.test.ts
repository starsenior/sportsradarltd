import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { appRouter } from './routers';
import * as db from './db';

describe('Rental Requests', () => {
  let testRequestId: number;
  let adminContext: any;

  beforeAll(async () => {
    // Create admin context for testing
    adminContext = {
      user: {
        id: 1,
        openId: 'test-admin',
        name: 'Test Admin',
        email: 'admin@test.com',
        role: 'admin',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
    
    // Create a test rental request that will be used by all tests
    const caller = appRouter.createCaller({ user: null });
    const result = await caller.rentalRequests.create({
      customerName: 'John Doe',
      customerEmail: 'john@example.com',
      customerPhone: '555-1234',
      companyName: 'Test Company',
      startDate: '2025-02-01',
      endDate: '2025-02-15',
      duration: '2 weeks',
      message: 'Need radar equipment for event',
      deliveryAddress: '123 Main St',
      deliveryCity: 'New York',
      deliveryState: 'NY',
      deliveryZip: '10001',
      deliveryCountry: 'US',
    });
    testRequestId = result.id;
  });

  it('should create a rental request', async () => {
    expect(testRequestId).toBeDefined();
    expect(testRequestId).toBeGreaterThan(0);
  });

  it('should retrieve all rental requests (admin only)', async () => {
    
    const caller = appRouter.createCaller(adminContext);
    
    const requests = await caller.rentalRequests.getAll();
    
    expect(Array.isArray(requests)).toBe(true);
    expect(requests.length).toBeGreaterThan(0);
    
    const testRequest = requests.find((r: any) => r.id === testRequestId);
    expect(testRequest).toBeDefined();
    expect(testRequest?.customerName).toBe('John Doe');
    expect(testRequest?.status).toBe('pending');
  });

  it('should retrieve a specific rental request by id', async () => {
    
    const caller = appRouter.createCaller(adminContext);
    
    const request = await caller.rentalRequests.getById({ id: testRequestId });
    
    expect(request).toBeDefined();
    expect(request?.customerName).toBe('John Doe');
    expect(request?.customerEmail).toBe('john@example.com');
    expect(request?.companyName).toBe('Test Company');
  });

  it('should update rental request status and notes', async () => {
    
    const caller = appRouter.createCaller(adminContext);
    
    const result = await caller.rentalRequests.update({
      id: testRequestId,
      status: 'contacted',
      adminNotes: 'Called customer to discuss requirements',
      quotedPrice: 1500.00,
    });

    expect(result.success).toBe(true);
    
    // Verify the update
    const updated = await caller.rentalRequests.getById({ id: testRequestId });
    expect(updated?.status).toBe('contacted');
    expect(updated?.adminNotes).toBe('Called customer to discuss requirements');
    expect(parseFloat(updated?.quotedPrice || '0')).toBe(1500.00);
  });

  it('should update only the status', async () => {
    
    const caller = appRouter.createCaller(adminContext);
    
    const result = await caller.rentalRequests.updateStatus({
      id: testRequestId,
      status: 'quoted',
    });

    expect(result.success).toBe(true);
    
    // Verify the status update
    const updated = await caller.rentalRequests.getById({ id: testRequestId });
    expect(updated?.status).toBe('quoted');
  });

  it('should test all status transitions', async () => {
    
    const caller = appRouter.createCaller(adminContext);
    const statuses: Array<'pending' | 'contacted' | 'quoted' | 'confirmed' | 'active' | 'completed' | 'cancelled'> = [
      'confirmed',
      'active',
      'completed',
    ];

    for (const status of statuses) {
      const result = await caller.rentalRequests.updateStatus({
        id: testRequestId,
        status,
      });
      expect(result.success).toBe(true);
      
      const updated = await caller.rentalRequests.getById({ id: testRequestId });
      expect(updated?.status).toBe(status);
    }
  });

  it('should delete a rental request', async () => {
    
    const caller = appRouter.createCaller(adminContext);
    
    const result = await caller.rentalRequests.delete({ id: testRequestId });
    expect(result.success).toBe(true);
    
    // Verify deletion
    const deleted = await caller.rentalRequests.getById({ id: testRequestId });
    expect(deleted).toBeNull();
  });

  it('should reject unauthorized access to admin endpoints', async () => {
    const caller = appRouter.createCaller({ user: null });
    
    await expect(async () => {
      await caller.rentalRequests.getAll();
    }).rejects.toThrow();
  });

  afterAll(async () => {
    // Clean up any remaining test data
    try {
      const caller = appRouter.createCaller(adminContext);
      await caller.rentalRequests.delete({ id: testRequestId });
    } catch (error) {
      // Ignore if already deleted
    }
  });
});

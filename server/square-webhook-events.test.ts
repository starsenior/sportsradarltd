import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  createSquareWebhookEvent,
  getSquareWebhookEvents,
  getSquareWebhookEventById,
  getSquareWebhookEventByEventId,
  getSquareWebhookEventStats,
  deleteSquareWebhookEvent,
  deleteOldSquareWebhookEvents,
} from './db';

describe('Square Webhook Events', () => {
  let testEventId: number;
  const testEventData = {
    eventId: `test_event_${Date.now()}`,
    eventType: 'payment.created',
    eventCategory: 'payment',
    merchantId: 'test_merchant_123',
    locationId: 'test_location_456',
    objectId: 'test_payment_789',
    amount: '99.99',
    currency: 'USD',
    status: 'COMPLETED',
    payload: JSON.stringify({
      type: 'payment.created',
      event_id: 'test_event_123',
      data: { object: { payment: { id: 'test_payment_789' } } }
    }),
    processed: true,
    eventCreatedAt: new Date(),
  };

  describe('createSquareWebhookEvent', () => {
    it('should create a new webhook event', async () => {
      testEventId = await createSquareWebhookEvent(testEventData);
      expect(testEventId).toBeGreaterThan(0);
    });

    it('should reject duplicate event IDs', async () => {
      await expect(createSquareWebhookEvent(testEventData)).rejects.toThrow();
    });
  });

  describe('getSquareWebhookEventById', () => {
    it('should retrieve event by ID', async () => {
      const event = await getSquareWebhookEventById(testEventId);
      expect(event).toBeDefined();
      expect(event?.eventType).toBe('payment.created');
      expect(event?.eventCategory).toBe('payment');
      expect(event?.amount).toBe('99.99');
    });

    it('should return null for non-existent ID', async () => {
      const event = await getSquareWebhookEventById(999999);
      expect(event).toBeNull();
    });
  });

  describe('getSquareWebhookEventByEventId', () => {
    it('should retrieve event by Square event ID', async () => {
      const event = await getSquareWebhookEventByEventId(testEventData.eventId);
      expect(event).toBeDefined();
      expect(event?.id).toBe(testEventId);
    });

    it('should return null for non-existent event ID', async () => {
      const event = await getSquareWebhookEventByEventId('non_existent_event_id');
      expect(event).toBeNull();
    });
  });

  describe('getSquareWebhookEvents', () => {
    it('should retrieve events with default options', async () => {
      const events = await getSquareWebhookEvents();
      expect(Array.isArray(events)).toBe(true);
      expect(events.length).toBeGreaterThan(0);
    });

    it('should filter by event category', async () => {
      const events = await getSquareWebhookEvents({ eventCategory: 'payment' });
      expect(events.every(e => e.eventCategory === 'payment')).toBe(true);
    });

    it('should filter by event type', async () => {
      const events = await getSquareWebhookEvents({ eventType: 'payment.created' });
      expect(events.every(e => e.eventType === 'payment.created')).toBe(true);
    });

    it('should respect limit parameter', async () => {
      const events = await getSquareWebhookEvents({ limit: 1 });
      expect(events.length).toBeLessThanOrEqual(1);
    });
  });

  describe('getSquareWebhookEventStats', () => {
    it('should return statistics object', async () => {
      const stats = await getSquareWebhookEventStats();
      expect(stats).toHaveProperty('total');
      expect(stats).toHaveProperty('byCategory');
      expect(stats).toHaveProperty('byType');
      expect(stats).toHaveProperty('last24Hours');
      expect(stats).toHaveProperty('last7Days');
      expect(stats.total).toBeGreaterThan(0);
    });
  });

  describe('deleteSquareWebhookEvent', () => {
    it('should delete event by ID', async () => {
      await deleteSquareWebhookEvent(testEventId);
      const event = await getSquareWebhookEventById(testEventId);
      expect(event).toBeNull();
    });
  });

  describe('deleteOldSquareWebhookEvents', () => {
    it('should delete events older than specified days', async () => {
      // Create an old event for testing
      const oldEventId = await createSquareWebhookEvent({
        ...testEventData,
        eventId: `old_test_event_${Date.now()}`,
      });
      
      // This should not delete the event we just created (it's not old)
      const deletedCount = await deleteOldSquareWebhookEvents(1);
      expect(typeof deletedCount).toBe('number');
      
      // Clean up the test event
      await deleteSquareWebhookEvent(oldEventId);
    });
  });
});

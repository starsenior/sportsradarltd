import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { checkTrackingStatus, TrackingStatus } from "./trackingChecker";

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe("trackingChecker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("checkTrackingStatus", () => {
    it("should return error for unsupported carrier", async () => {
      const result = await checkTrackingStatus("123456789", "unknown_carrier");
      
      expect(result.delivered).toBe(false);
      expect(result.status).toBe("unknown");
      expect(result.error).toContain("Unsupported carrier");
    });

    it("should route UPS tracking numbers to UPS handler", async () => {
      // Mock UPS OAuth token response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: "test_token",
          expires_in: 3600,
        }),
      });

      // Mock UPS tracking response - delivered
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          trackResponse: {
            shipment: [{
              package: [{
                currentStatus: {
                  code: "011",
                  description: "Delivered",
                  location: {
                    address: { city: "New York" }
                  }
                },
                deliveryDate: [{ date: "2026-01-02" }],
                activity: []
              }]
            }]
          }
        }),
      });

      const result = await checkTrackingStatus("1Z999AA10123456784", "UPS");
      
      expect(result.delivered).toBe(true);
      expect(result.status).toBe("011");
      expect(result.statusDescription).toBe("Delivered");
    });

    it("should route USPS tracking numbers to USPS handler", async () => {
      // Mock USPS OAuth token response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: "test_token",
          expires_in: "28800",
        }),
      });

      // Mock USPS tracking response - in transit
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          statusCategory: "In Transit",
          status: "In Transit to Next Facility",
          destinationCity: "Los Angeles",
          trackingEvents: []
        }),
      });

      const result = await checkTrackingStatus("9400111899223033005011", "USPS");
      
      expect(result.delivered).toBe(false);
      expect(result.status).toBe("In Transit");
    });

    it("should route FedEx tracking numbers to FedEx handler", async () => {
      // Mock FedEx OAuth token response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: "test_token",
          expires_in: 3600,
        }),
      });

      // Mock FedEx tracking response - delivered
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          output: {
            completeTrackResults: [{
              trackResults: [{
                latestStatusDetail: {
                  code: "DL",
                  statusByLocale: "Delivered",
                  scanLocation: { city: "Miami" }
                },
                dateAndTimes: [
                  { type: "ACTUAL_DELIVERY", dateTime: "2026-01-02T14:30:00Z" }
                ],
                scanEvents: []
              }]
            }]
          }
        }),
      });

      // Set FedEx credentials for test
      process.env.FEDEX_CLIENT_ID = "test_client_id";
      process.env.FEDEX_CLIENT_SECRET = "test_client_secret";

      const result = await checkTrackingStatus("794644790138", "FedEx");
      
      expect(result.delivered).toBe(true);
      expect(result.status).toBe("DL");
      expect(result.statusDescription).toBe("Delivered");

      // Clean up
      delete process.env.FEDEX_CLIENT_ID;
      delete process.env.FEDEX_CLIENT_SECRET;
    });

    it("should route DHL tracking numbers to DHL handler", async () => {
      // Mock DHL tracking response - in transit
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          shipments: [{
            id: "1234567890",
            status: {
              statusCode: "transit",
              status: "In Transit",
              timestamp: "2026-01-02T10:00:00Z",
              location: {
                address: { addressLocality: "Frankfurt" }
              }
            },
            events: []
          }]
        }),
      });

      // Set DHL API key for test
      process.env.DHL_API_KEY = "test_api_key";

      const result = await checkTrackingStatus("1234567890", "DHL");
      
      expect(result.delivered).toBe(false);
      expect(result.status).toBe("transit");
      expect(result.statusDescription).toBe("In Transit");

      // Clean up
      delete process.env.DHL_API_KEY;
    });

    it("should handle DHL delivered status", async () => {
      // Mock DHL tracking response - delivered
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          shipments: [{
            id: "1234567890",
            status: {
              statusCode: "delivered",
              status: "Delivered",
              timestamp: "2026-01-02T14:00:00Z",
              location: {
                address: { addressLocality: "Berlin" }
              }
            },
            events: []
          }]
        }),
      });

      // Set DHL API key for test
      process.env.DHL_API_KEY = "test_api_key";

      const result = await checkTrackingStatus("1234567890", "DHL");
      
      expect(result.delivered).toBe(true);
      expect(result.status).toBe("delivered");
      expect(result.deliveredDate).toBeDefined();

      // Clean up
      delete process.env.DHL_API_KEY;
    });

    it("should return not_configured error when DHL API key missing", async () => {
      // Ensure DHL API key is not set
      delete process.env.DHL_API_KEY;

      const result = await checkTrackingStatus("1234567890", "DHL");
      
      expect(result.delivered).toBe(false);
      expect(result.status).toBe("not_configured");
      expect(result.error).toContain("API key not configured");
    });

    it("should handle shipment not found", async () => {
      // Mock UPS OAuth token response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: "test_token",
          expires_in: 3600,
        }),
      });

      // Mock UPS tracking response - no shipment
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          trackResponse: {
            shipment: []
          }
        }),
      });

      const result = await checkTrackingStatus("1Z999AA10123456784", "UPS");
      
      expect(result.delivered).toBe(false);
      expect(result.status).toBe("not_found");
      expect(result.error).toContain("not found");
    });

    it("should handle UPS API errors gracefully", async () => {
      // Mock UPS OAuth token response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: "test_token",
          expires_in: 3600,
        }),
      });

      // Mock UPS tracking API error
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => "Internal Server Error",
      });

      const result = await checkTrackingStatus("1Z999AA10123456784", "UPS");
      
      expect(result.delivered).toBe(false);
      // The error handler returns "error" status
      expect(result.error).toBeDefined();
    });

    it("should handle DHL API 404 not found", async () => {
      // Set DHL API key for test
      process.env.DHL_API_KEY = "test_api_key";

      // Mock DHL tracking API 404 response
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => "Not Found",
      });

      const result = await checkTrackingStatus("invalid_tracking", "DHL");
      
      expect(result.delivered).toBe(false);
      expect(result.status).toBe("not_found");
      expect(result.error).toContain("not found");

      // Clean up
      delete process.env.DHL_API_KEY;
    });
  });
});

/**
 * Veeqo Tracking Sync Module
 * 
 * This module polls Veeqo API for order tracking updates and syncs them back to the website.
 * Since Veeqo doesn't support webhooks, we use scheduled polling to check for updates.
 */

const VEEQO_API_BASE = "https://api.veeqo.com";
const VEEQO_API_KEY = process.env.VEEQO_API_KEY;

if (!VEEQO_API_KEY) {
  console.warn("VEEQO_API_KEY is not set. Tracking sync will not work.");
}

export interface VeeqoShipment {
  id: number;
  tracking_number: string;
  carrier: string;
  shipped_at: string;
  delivery_method_name?: string;
  tracking_url?: string;
}

export interface VeeqoOrderWithTracking {
  id: number;
  number: string; // Our order number (e.g., ORD-xxx)
  shipments: VeeqoShipment[] | null;
  updated_at: string;
}

/**
 * Fetch orders from Veeqo that have been updated recently
 * 
 * @param sinceDate - Only fetch orders updated after this date
 * @returns Array of orders with shipment info
 */
export async function fetchRecentVeeqoOrders(sinceDate: Date): Promise<VeeqoOrderWithTracking[]> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot fetch Veeqo orders: VEEQO_API_KEY is not configured");
    return [];
  }

  try {
    const updatedSince = sinceDate.toISOString();
    const orders: VeeqoOrderWithTracking[] = [];
    let page = 1;
    const pageSize = 100;
    let hasMore = true;

    // Fetch all pages of orders updated since the given date
    while (hasMore) {
      const response = await fetch(
        `${VEEQO_API_BASE}/orders?page=${page}&page_size=${pageSize}&updated_at_min=${encodeURIComponent(updatedSince)}`,
        {
          method: "GET",
          headers: {
            "x-api-key": VEEQO_API_KEY,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Failed to fetch Veeqo orders (page ${page}):`, response.status, errorText);
        break;
      }

      const pageOrders = await response.json();
      
      if (!pageOrders || pageOrders.length === 0) {
        hasMore = false;
        break;
      }

      // Filter orders that have our custom order number format (ORD-xxx)
      const ourOrders = pageOrders.filter((order: any) => 
        order.number && order.number.startsWith("ORD-")
      );

      orders.push(...ourOrders);

      // Check if there are more pages
      if (pageOrders.length < pageSize) {
        hasMore = false;
      } else {
        page++;
      }
    }

    console.log(`📦 Fetched ${orders.length} orders from Veeqo updated since ${updatedSince}`);
    return orders;
  } catch (error) {
    console.error("Error fetching Veeqo orders:", error);
    return [];
  }
}

/**
 * Fetch a single order from Veeqo by order number
 * 
 * @param orderNumber - Our order number (e.g., ORD-xxx)
 * @returns Order with shipment info or null if not found
 */
export async function fetchVeeqoOrderByNumber(orderNumber: string): Promise<VeeqoOrderWithTracking | null> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot fetch Veeqo order: VEEQO_API_KEY is not configured");
    return null;
  }

  try {
    // Search for order by number
    const response = await fetch(
      `${VEEQO_API_BASE}/orders?query=${encodeURIComponent(orderNumber)}`,
      {
        method: "GET",
        headers: {
          "x-api-key": VEEQO_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to search Veeqo orders:", response.status, errorText);
      return null;
    }

    const orders = await response.json();
    
    // Find exact match
    const order = orders.find((o: any) => o.number === orderNumber);
    
    if (!order) {
      console.log(`Order ${orderNumber} not found in Veeqo`);
      return null;
    }

    return order;
  } catch (error) {
    console.error("Error fetching Veeqo order:", error);
    return null;
  }
}

/**
 * Extract tracking information from Veeqo shipments
 * 
 * @param shipments - Array of Veeqo shipments
 * @returns Formatted tracking info
 */
export function extractTrackingInfo(shipments: VeeqoShipment[] | null): {
  trackingNumber: string | null;
  carrier: string | null;
  shippedAt: Date | null;
  trackingUrl: string | null;
} {
  if (!shipments || shipments.length === 0) {
    return {
      trackingNumber: null,
      carrier: null,
      shippedAt: null,
      trackingUrl: null,
    };
  }

  // Get the most recent shipment
  const latestShipment = shipments[shipments.length - 1];

  return {
    trackingNumber: latestShipment.tracking_number || null,
    carrier: latestShipment.carrier || latestShipment.delivery_method_name || null,
    shippedAt: latestShipment.shipped_at ? new Date(latestShipment.shipped_at) : null,
    trackingUrl: latestShipment.tracking_url || null,
  };
}

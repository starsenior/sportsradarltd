/**
 * RMA Veeqo Integration
 * Handles shipping label generation and tracking for RMA returns
 * 
 * Each shipping package is sent as a separate order to Veeqo
 * since Veeqo handles one package at a time.
 */

const VEEQO_API_BASE = "https://api.veeqo.com";
const VEEQO_API_KEY = process.env.VEEQO_API_KEY;
const VEEQO_CHANNEL_ID = 869666; // Sports Radar Ltd website channel

// IMPORTANT: Set VEEQO_ENABLED=true in production to enable Veeqo order creation
// This prevents test orders from being created in Veeqo during development
const VEEQO_ENABLED = process.env.VEEQO_ENABLED === 'true';

import { COMPANY_INFO } from '../shared/constants';

if (!VEEQO_API_KEY) {
  console.warn("VEEQO_API_KEY is not set. Veeqo RMA integration will not work.");
}

if (!VEEQO_ENABLED) {
  console.warn("VEEQO_ENABLED is not set to 'true'. Veeqo RMA order creation is DISABLED.");
}

interface RMAShippingPackage {
  id: number;
  rmaId: number;
  description?: string;
  length: number;
  width: number;
  height: number;
  weight: number;
}

interface RMACustomerInfo {
  email: string;
  phone?: string;
  name: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

interface VeeqoCustomer {
  id: number;
  email: string;
}

interface VeeqoOrder {
  id: number;
  number: string;
  status: string;
  shipments?: Array<{
    id: number;
    tracking_number?: string;
    carrier?: string;
    shipped_at?: string;
  }>;
}

/**
 * Create or find a customer in Veeqo
 */
async function getOrCreateVeeqoCustomer(customer: RMACustomerInfo): Promise<VeeqoCustomer | null> {
  if (!VEEQO_API_KEY) {
    console.error("VEEQO_API_KEY not configured");
    return null;
  }

  try {
    // Search for existing customer by email
    const searchResponse = await fetch(
      `${VEEQO_API_BASE}/customers?email=${encodeURIComponent(customer.email)}`,
      {
        method: "GET",
        headers: {
          "x-api-key": VEEQO_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    if (searchResponse.ok) {
      const customers = await searchResponse.json();
      if (customers && customers.length > 0) {
        console.log(`Found existing Veeqo customer: ${customers[0].id}`);
        return customers[0];
      }
    }

    // Create new customer
    const nameParts = customer.name.split(' ');
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || '';

    const createResponse = await fetch(`${VEEQO_API_BASE}/customers`, {
      method: "POST",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        customer: {
          email: customer.email,
          first_name: firstName,
          last_name: lastName,
          phone: customer.phone,
          billing_address_attributes: {
            first_name: firstName,
            last_name: lastName,
            address1: customer.address1,
            address2: customer.address2,
            city: customer.city,
            state: customer.state,
            zip: customer.zip,
            country: customer.country,
            phone: customer.phone,
          },
        },
      }),
    });

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error("Failed to create Veeqo customer:", createResponse.status, errorText);
      return null;
    }

    const newCustomer = await createResponse.json();
    console.log(`Created new Veeqo customer: ${newCustomer.id}`);
    return newCustomer;
  } catch (error) {
    console.error("Error in getOrCreateVeeqoCustomer:", error);
    return null;
  }
}

/**
 * Create an RMA return order in Veeqo for a single package
 * 
 * @param rmaNumber - Our RMA number
 * @param packageInfo - Package dimensions and weight
 * @param customer - Customer shipping info (where to ship TO)
 * @param packageIndex - Index of this package (for multi-package RMAs)
 * @param totalPackages - Total number of packages in this RMA
 * @returns Veeqo order object or null if failed
 */
export async function createRMAOrderInVeeqo(params: {
  rmaNumber: string;
  rmaId: number;
  packageInfo: RMAShippingPackage;
  customer: RMACustomerInfo;
  packageIndex: number;
  totalPackages: number;
  isInternational: boolean;
  hsCode?: string;
  taxId?: string;
}): Promise<{ success: boolean; veeqoOrderId?: number; veeqoOrderNumber?: string; error?: string }> {
  // Check if Veeqo is enabled - prevents test orders from being created
  if (!VEEQO_ENABLED) {
    console.log(`[Veeqo RMA] Order creation SKIPPED (VEEQO_ENABLED=${VEEQO_ENABLED}). RMA: ${params.rmaNumber}`);
    console.log(`[Veeqo RMA] To enable Veeqo order creation, set VEEQO_ENABLED=true in environment variables.`);
    return { success: false, error: "Veeqo is disabled (VEEQO_ENABLED not set to 'true')" };
  }
  
  if (!VEEQO_API_KEY) {
    return { success: false, error: "VEEQO_API_KEY not configured" };
  }

  try {
    // Get or create customer
    const veeqoCustomer = await getOrCreateVeeqoCustomer(params.customer);
    if (!veeqoCustomer) {
      return { success: false, error: "Failed to create/find customer in Veeqo" };
    }

    const nameParts = params.customer.name.split(' ');
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || '';

    // Create order number with package suffix for multi-package
    const orderNumber = params.totalPackages > 1 
      ? `${params.rmaNumber}-PKG${params.packageIndex + 1}`
      : params.rmaNumber;

    // Build notes
    const notes = [
      `RMA Return Shipment - ${params.rmaNumber}`,
      params.totalPackages > 1 ? `Package ${params.packageIndex + 1} of ${params.totalPackages}` : '',
      `Package: ${params.packageInfo.description || 'RMA Return'}`,
      `Dimensions: ${params.packageInfo.length}" x ${params.packageInfo.width}" x ${params.packageInfo.height}"`,
      `Weight: ${params.packageInfo.weight} lbs`,
      '',
      `Ship FROM (Sports Radar Ltd):`,
      `${COMPANY_INFO.address.street}`,
      `${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}`,
      `${COMPANY_INFO.address.country}`,
      '',
      `Ship TO (Customer):`,
      `${params.customer.name}`,
      `${params.customer.address1}${params.customer.address2 ? ' ' + params.customer.address2 : ''}`,
      `${params.customer.city}, ${params.customer.state} ${params.customer.zip}`,
      `${params.customer.country}`,
    ];

    if (params.isInternational) {
      notes.push('');
      notes.push('INTERNATIONAL SHIPMENT');
      if (params.hsCode) notes.push(`HS Code: ${params.hsCode}`);
      if (params.taxId) notes.push(`Tax ID: ${params.taxId}`);
    }

    // Create order in Veeqo
    const orderResponse = await fetch(`${VEEQO_API_BASE}/orders`, {
      method: "POST",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        order: {
          channel_id: VEEQO_CHANNEL_ID,
          customer_id: veeqoCustomer.id,
          number: orderNumber,
          deliver_to_attributes: {
            first_name: firstName,
            last_name: lastName,
            address1: params.customer.address1,
            address2: params.customer.address2,
            city: params.customer.city,
            state: params.customer.state,
            zip: params.customer.zip,
            country: params.customer.country,
            phone: params.customer.phone,
            customer_id: veeqoCustomer.id,
          },
          line_items_attributes: [
            {
              // Use a generic "RMA Return" product or create one
              // For now, we'll use notes to describe the package
              sellable_id: null, // Will need to be configured
              quantity: 1,
              price_per_unit: 0, // RMA returns don't have a price
            },
          ],
          notes: notes.filter(Boolean).join('\n'),
          total: 0,
          subtotal: 0,
          delivery_cost: 0,
        },
      }),
    });

    if (!orderResponse.ok) {
      const errorText = await orderResponse.text();
      console.error("Failed to create RMA order in Veeqo:", orderResponse.status, errorText);
      return { success: false, error: `Veeqo API error: ${errorText}` };
    }

    const veeqoOrder = await orderResponse.json();
    console.log(`Created RMA order in Veeqo: ${veeqoOrder.id} (${veeqoOrder.number})`);

    // Mark as paid (no payment required for returns)
    const paymentResponse = await fetch(`${VEEQO_API_BASE}/payments`, {
      method: "POST",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        payment_attributes: {
          payment_type: 'other',
          order_id: veeqoOrder.id,
          reference_number: params.rmaNumber,
          card_number: 'RMA',
        },
        amount: 0,
      }),
    });

    if (!paymentResponse.ok) {
      console.warn("Failed to mark RMA order as paid in Veeqo, order will need manual processing");
    }

    return {
      success: true,
      veeqoOrderId: veeqoOrder.id,
      veeqoOrderNumber: veeqoOrder.number,
    };
  } catch (error: any) {
    console.error("Error creating RMA order in Veeqo:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get tracking info for a Veeqo order
 */
export async function getVeeqoOrderTracking(veeqoOrderId: number): Promise<{
  success: boolean;
  trackingNumber?: string;
  carrier?: string;
  shippedAt?: string;
  error?: string;
}> {
  if (!VEEQO_API_KEY) {
    return { success: false, error: "VEEQO_API_KEY not configured" };
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/orders/${veeqoOrderId}`, {
      method: "GET",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `Veeqo API error: ${errorText}` };
    }

    const order: VeeqoOrder = await response.json();
    
    // Get tracking from first shipment
    const shipment = order.shipments?.[0];
    if (shipment?.tracking_number) {
      return {
        success: true,
        trackingNumber: shipment.tracking_number,
        carrier: shipment.carrier,
        shippedAt: shipment.shipped_at,
      };
    }

    return { success: true }; // No tracking yet
  } catch (error: any) {
    console.error("Error getting Veeqo order tracking:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all tracking info for multiple Veeqo orders (for multi-package RMAs)
 */
export async function getMultiPackageTracking(veeqoOrderIds: number[]): Promise<Array<{
  veeqoOrderId: number;
  trackingNumber?: string;
  carrier?: string;
  shippedAt?: string;
}>> {
  const results = [];
  
  for (const orderId of veeqoOrderIds) {
    const tracking = await getVeeqoOrderTracking(orderId);
    results.push({
      veeqoOrderId: orderId,
      trackingNumber: tracking.trackingNumber,
      carrier: tracking.carrier,
      shippedAt: tracking.shippedAt,
    });
  }
  
  return results;
}

/**
 * Check if an order has been shipped in Veeqo
 */
export async function isVeeqoOrderShipped(veeqoOrderId: number): Promise<boolean> {
  const tracking = await getVeeqoOrderTracking(veeqoOrderId);
  return !!tracking.trackingNumber;
}

/**
 * Get Veeqo order status
 */
export async function getVeeqoOrderStatus(veeqoOrderId: number): Promise<{
  success: boolean;
  status?: string;
  error?: string;
}> {
  if (!VEEQO_API_KEY) {
    return { success: false, error: "VEEQO_API_KEY not configured" };
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/orders/${veeqoOrderId}`, {
      method: "GET",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `Veeqo API error: ${errorText}` };
    }

    const order: VeeqoOrder = await response.json();
    return { success: true, status: order.status };
  } catch (error: any) {
    console.error("Error getting Veeqo order status:", error);
    return { success: false, error: error.message };
  }
}

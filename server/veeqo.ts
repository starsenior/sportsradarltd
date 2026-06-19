/**
 * Veeqo API Integration
 * 
 * This module handles communication with the Veeqo API for order fulfillment.
 * Documentation: https://github.com/VeeqoAPI/api-docs
 * 
 * IMPORTANT: This integration uses a 4-step process:
 * 1. Create customer in Veeqo (to get customer_id)
 * 2. Update customer with billing address (Veeqo API requirement)
 * 3. Create order with deliver_to_attributes (for shipping address)
 * 4. Create payment (to mark order as paid and move to "Ready To Ship")
 * 
 * Note: Billing address must be set on customer BEFORE creating order,
 * as Veeqo doesn't support setting it directly in order creation.
 */

const VEEQO_API_BASE = "https://api.veeqo.com";
const VEEQO_API_KEY = process.env.VEEQO_API_KEY;
const VEEQO_CHANNEL_ID = 869666; // Sports Radar Ltd website channel

// IMPORTANT: Set VEEQO_ENABLED=true in production to enable Veeqo order creation
// This prevents test orders from being created in Veeqo during development
const VEEQO_ENABLED = process.env.VEEQO_ENABLED === 'true';

if (!VEEQO_API_KEY) {
  console.warn("VEEQO_API_KEY is not set. Veeqo integration will not work.");
}

if (!VEEQO_ENABLED) {
  console.warn("VEEQO_ENABLED is not set to 'true'. Veeqo order creation is DISABLED.");
}

export interface VeeqoOrderLineItem {
  sellable_id?: number; // Product ID in Veeqo (if known)
  quantity: number;
  price_per_unit: number;
  product_title?: string;
  sku?: string;
}

export interface VeeqoCustomer {
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  billing_address?: VeeqoAddress;
}

export interface VeeqoAddress {
  first_name: string;
  last_name: string;
  address1: string;
  address2?: string;
  city: string;
  state?: string;
  zip: string;
  country: string;
  phone?: string;
  customer_id?: number; // Required in deliver_to_attributes
}

export interface VeeqoOrderData {
  channel_id: number;
  customer_id: number; // Required for Phone channel
  number?: string; // Custom order number (uses our order number)
  deliver_to_attributes: VeeqoAddress; // Note: _attributes suffix is required!
  line_items_attributes: VeeqoOrderLineItem[];
  notes?: string;
  total_discounts?: number;
  delivery_cost?: number;
  subtotal?: number;
  total?: number;
}

export interface VeeqoPaymentData {
  payment_attributes: {
    payment_type: string;
    order_id: number;
    reference_number: string;
    card_number: string;
  };
  amount: number;
}

/**
 * Search for a product in Veeqo by SKU
 * 
 * @param sku - Product SKU to search for
 * @returns Veeqo product object or null if not found
 */
export async function findProductBySKU(sku: string): Promise<any | null> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot search Veeqo products: VEEQO_API_KEY is not configured");
    return null;
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/products?query=${encodeURIComponent(sku)}`, {
      method: "GET",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to search Veeqo products:", response.status, errorText);
      return null;
    }

    const products = await response.json();
    
    // Search through products and their variants for matching SKU
    for (const product of products) {
      if (product.variants) {
        for (const variant of product.variants) {
          if (variant.sku_code === sku) {
            console.log(`Found product in Veeqo: ${variant.full_title} (sellable_id: ${variant.id})`);
            return variant;
          }
        }
      }
    }

    console.log(`Product with SKU ${sku} not found in Veeqo`);
    return null;
  } catch (error) {
    console.error("Error searching Veeqo products:", error);
    return null;
  }
}

/**
 * Create a product in Veeqo with weight and dimensions
 * 
 * @param productData - Product data including name, SKU, price, weight, dimensions
 * @returns Veeqo product variant (sellable) object or null if failed
 */
export async function createVeeqoProduct(productData: {
  title: string;
  sku: string;
  price: number;
  weight_lbs: number;
  length_inches?: number;
  width_inches?: number;
  height_inches?: number;
}): Promise<any | null> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot create Veeqo product: VEEQO_API_KEY is not configured");
    return null;
  }

  try {
    // Convert weight from lbs to ounces for Veeqo
    const weightOz = productData.weight_lbs * 16;

    // Step 1: Create the product with variant
    const createResponse = await fetch(`${VEEQO_API_BASE}/products`, {
      method: "POST",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        product: {
          title: productData.title,
          variants_attributes: [
            {
              sku_code: productData.sku,
              price: productData.price,
              weight: weightOz,
              weight_unit: "oz",
              measurement_attributes: productData.length_inches && productData.width_inches && productData.height_inches ? {
                width: productData.width_inches,
                height: productData.height_inches,
                depth: productData.length_inches,
                dimensions_unit: "inches",
              } : undefined,
            },
          ],
        },
      }),
    });

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error("Failed to create Veeqo product:", createResponse.status, errorText);
      return null;
    }

    const veeqoProduct = await createResponse.json();
    console.log(`✅ Product created with ID ${veeqoProduct.id}: ${veeqoProduct.title}`);
    
    // Step 2: Get warehouses to create stock allocation
    const warehousesResponse = await fetch(`${VEEQO_API_BASE}/warehouses`, {
      method: "GET",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!warehousesResponse.ok) {
      console.error("Failed to fetch warehouses");
      return null;
    }

    const warehouses = await warehousesResponse.json();
    if (!warehouses || warehouses.length === 0) {
      console.error("No warehouses found");
      return null;
    }

    const warehouseId = warehouses[0].id;
    console.log(`📦 Using warehouse ID: ${warehouseId}`);

    // Step 3: Wait a moment for Veeqo to process the product
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Step 4: Fetch the product to get the sellable ID
    const fetchResponse = await fetch(`${VEEQO_API_BASE}/products/${veeqoProduct.id}`, {
      method: "GET",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!fetchResponse.ok) {
      console.error("Failed to fetch product after creation");
      return null;
    }

    const fullProduct = await fetchResponse.json();
    const sellable = fullProduct.sellables?.[0];

    if (!sellable) {
      console.error("Product created but no sellable found, trying to create allocation anyway");
      // Try to find sellable by searching
      const searchResponse = await fetch(`${VEEQO_API_BASE}/products?sku_code=${productData.sku}`, {
        method: "GET",
        headers: {
          "x-api-key": VEEQO_API_KEY,
          "Content-Type": "application/json",
        },
      });

      if (searchResponse.ok) {
        const searchResults = await searchResponse.json();
        if (searchResults && searchResults.length > 0) {
          const foundProduct = searchResults[0];
          if (foundProduct.sellables && foundProduct.sellables.length > 0) {
            const foundSellable = foundProduct.sellables[0];
            console.log(`Found sellable via search: ${foundSellable.id}`);
            
            // Step 5: Create stock allocation with quantity 100
            const allocationResponse = await fetch(`${VEEQO_API_BASE}/allocations`, {
              method: "POST",
              headers: {
                "x-api-key": VEEQO_API_KEY,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                allocation: {
                  sellable_id: foundSellable.id,
                  warehouse_id: warehouseId,
                  physical_stock_level: 100,
                },
              }),
            });

            if (allocationResponse.ok) {
              console.log(`✅ Stock allocation created: 100 units for sellable ${foundSellable.id}`);
              return foundSellable;
            } else {
              const allocError = await allocationResponse.text();
              console.error("Failed to create stock allocation:", allocError);
              return foundSellable; // Return sellable even if allocation fails
            }
          }
        }
      }
      return null;
    }

    console.log(`✅ Found sellable ID: ${sellable.id}`);

    // Step 5: Create stock allocation with quantity 100
    const allocationResponse = await fetch(`${VEEQO_API_BASE}/allocations`, {
      method: "POST",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        allocation: {
          sellable_id: sellable.id,
          warehouse_id: warehouseId,
          physical_stock_level: 100,
        },
      }),
    });

    if (allocationResponse.ok) {
      console.log(`✅ Stock allocation created: 100 units for sellable ${sellable.id}`);
    } else {
      const allocError = await allocationResponse.text();
      console.error("Failed to create stock allocation:", allocError);
    }

    return sellable;
  } catch (error) {
    console.error("Error creating Veeqo product:", error);
    return null;
  }
}

/**
 * Get or create a product in Veeqo by SKU
 * 
 * @param productData - Product data from our database
 * @returns sellable_id or null if failed
 */
export async function getOrCreateVeeqoProduct(productData: {
  name: string;
  sku: string;
  price: number;
  weight_lbs: number;
  length_inches?: number;
  width_inches?: number;
  height_inches?: number;
}): Promise<number | null> {
  // First, try to find existing product by SKU
  const existingProduct = await findProductBySKU(productData.sku);
  if (existingProduct) {
    return existingProduct.id;
  }

  // If not found, create new product
  console.log(`Creating new product in Veeqo: ${productData.name} (${productData.sku})`);
  const newProduct = await createVeeqoProduct({
    title: productData.name,
    sku: productData.sku,
    price: productData.price,
    weight_lbs: productData.weight_lbs,
    length_inches: productData.length_inches,
    width_inches: productData.width_inches,
    height_inches: productData.height_inches,
  });

  return newProduct?.id || null;
}

/**
 * Test Veeqo API connection by fetching current user info
 */
export async function testVeeqoConnection(): Promise<boolean> {
  if (!VEEQO_API_KEY) {
    throw new Error("VEEQO_API_KEY is not configured");
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/current_user`, {
      method: "GET",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Veeqo API test failed:", response.status, errorText);
      return false;
    }

    const data = await response.json();
    console.log("Veeqo API connection successful:", data);
    return true;
  } catch (error) {
    console.error("Veeqo API connection error:", error);
    return false;
  }
}

/**
 * Update a customer's billing address in Veeqo
 * 
 * @param customerId - Veeqo customer ID
 * @param billingAddress - Billing address data
 * @returns Updated customer object or null if failed
 */
export async function updateVeeqoCustomerBillingAddress(
  customerId: number,
  billingAddress: VeeqoAddress
): Promise<any | null> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot update Veeqo customer: VEEQO_API_KEY is not configured");
    return null;
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/customers/${customerId}`, {
      method: "PUT",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        customer: {
          billing_address_attributes: billingAddress,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to update Veeqo customer billing address:", response.status, errorText);
      return null;
    }

    const updatedCustomer = await response.json();
    console.log("Successfully updated customer billing address:", customerId);
    return updatedCustomer;
  } catch (error) {
    console.error("Error updating Veeqo customer billing address:", error);
    return null;
  }
}

/**
 * Create a customer in Veeqo
 * 
 * @param customerData - Customer data to send to Veeqo
 * @returns Veeqo customer object with ID or null if failed
 */
export async function createVeeqoCustomer(customerData: VeeqoCustomer): Promise<any | null> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot create Veeqo customer: VEEQO_API_KEY is not configured");
    return null;
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/customers`, {
      method: "POST",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ customer: customerData }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to create Veeqo customer:", response.status, errorText);
      return null;
    }

    const veeqoCustomer = await response.json();
    console.log("Successfully created Veeqo customer:", veeqoCustomer.id);
    return veeqoCustomer;
  } catch (error) {
    console.error("Error creating Veeqo customer:", error);
    return null;
  }
}

/**
 * Create an order in Veeqo
 * 
 * @param orderData - Order data to send to Veeqo
 * @returns Veeqo order object or null if failed
 */
export async function createVeeqoOrder(orderData: VeeqoOrderData): Promise<any | null> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot create Veeqo order: VEEQO_API_KEY is not configured");
    return null;
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/orders`, {
      method: "POST",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ order: orderData }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to create Veeqo order:", response.status, errorText);
      return null;
    }

    const veeqoOrder = await response.json();
    console.log("Successfully created Veeqo order:", veeqoOrder.number);
    return veeqoOrder;
  } catch (error) {
    console.error("Error creating Veeqo order:", error);
    return null;
  }
}

/**
 * Create a payment for an order in Veeqo
 * 
 * This marks the order as paid and moves it from "Payment Required" to "Ready To Ship" status.
 * 
 * @param paymentData - Payment data to send to Veeqo
 * @returns Veeqo payment object or null if failed
 */
export async function createVeeqoPayment(paymentData: VeeqoPaymentData): Promise<any | null> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot create Veeqo payment: VEEQO_API_KEY is not configured");
    return null;
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/payments`, {
      method: "POST",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to create Veeqo payment:", response.status, errorText);
      return null;
    }

    const veeqoPayment = await response.json();
    console.log("Successfully created Veeqo payment:", veeqoPayment.id);
    return veeqoPayment;
  } catch (error) {
    console.error("Error creating Veeqo payment:", error);
    return null;
  }
}

/**
 * Get Veeqo order by ID
 * 
 * @param orderId - Veeqo order ID
 * @returns Veeqo order object or null if not found
 */
export async function getVeeqoOrder(orderId: number): Promise<any | null> {
  if (!VEEQO_API_KEY) {
    console.error("Cannot get Veeqo order: VEEQO_API_KEY is not configured");
    return null;
  }

  try {
    const response = await fetch(`${VEEQO_API_BASE}/orders/${orderId}`, {
      method: "GET",
      headers: {
        "x-api-key": VEEQO_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to get Veeqo order:", response.status, errorText);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error("Error getting Veeqo order:", error);
    return null;
  }
}

/**
 * Convert our order data to Veeqo format and create customer + order + payment
 * 
 * This function implements a 4-step process:
 * 1. Create customer in Veeqo (to get customer_id)
 * 2. Update customer with billing address (Veeqo requirement)
 * 3. Create order with customer_id and deliver_to_attributes
 * 4. Create payment to mark order as paid
 * 
 * IMPORTANT: 
 * - Must use deliver_to_attributes (not deliver_to) for addresses to populate correctly
 * - Billing address must be set on customer BEFORE creating order (Veeqo API limitation)
 * 
 * @param order - Our order object from database
 * @param orderItems - Order items from database
 * @returns Veeqo order object or null if failed
 */
export async function createOrderInVeeqo(
  order: any,
  orderItems: any[]
): Promise<any | null> {
  // Check if Veeqo is enabled - prevents test orders from being created
  if (!VEEQO_ENABLED) {
    console.log(`[Veeqo] Order creation SKIPPED (VEEQO_ENABLED=${VEEQO_ENABLED}). Order: ${order.orderNumber}`);
    console.log(`[Veeqo] To enable Veeqo order creation, set VEEQO_ENABLED=true in environment variables.`);
    return null;
  }
  
  // Step 1: Create customer in Veeqo with billing address
  const customerData: VeeqoCustomer = {
    email: order.email,
    first_name: order.firstName,
    last_name: order.lastName,
    phone: order.phone || undefined,
    billing_address: {
      first_name: order.firstName,
      last_name: order.lastName,
      address1: order.billingAddress1,
      address2: order.billingAddress2 || undefined,
      city: order.billingCity,
      state: order.billingState || undefined,
      zip: order.billingZip,
      country: order.billingCountry,
      phone: order.phone || undefined,
    },
  };

  const veeqoCustomer = await createVeeqoCustomer(customerData);
  if (!veeqoCustomer) {
    console.error("Failed to create customer in Veeqo, cannot create order");
    return null;
  }

  // Step 1.5: Update customer with billing address
  // IMPORTANT: Veeqo requires billing address to be set on customer BEFORE creating order
  // The order will then inherit the billing address from the customer
  const billingAddress: VeeqoAddress = {
    first_name: order.firstName,
    last_name: order.lastName,
    address1: order.billingAddress1,
    address2: order.billingAddress2 || undefined,
    city: order.billingCity,
    state: order.billingState || undefined,
    zip: order.billingZip,
    country: order.billingCountry,
    phone: order.phone || undefined,
  };

  const updatedCustomer = await updateVeeqoCustomerBillingAddress(veeqoCustomer.id, billingAddress);
  if (!updatedCustomer) {
    console.warn("Failed to set billing address on customer in Veeqo, continuing anyway");
    // Don't fail the order creation - billing address is nice to have but not critical
  }

  // Step 2: Get or create products in Veeqo and get sellable_ids
  const lineItemsWithSellableIds = [];
  
  for (const item of orderItems) {
    if (!item.sku) {
      console.warn(`Order item missing SKU: ${item.productName}`);
      continue;
    }

    // Get or create product in Veeqo
    const sellableId = await getOrCreateVeeqoProduct({
      name: item.productName,
      sku: item.sku,
      price: parseFloat(item.price),
      weight_lbs: item.shippingWeight || 1, // Default to 1 lb if not specified
      length_inches: item.packageLength,
      width_inches: item.packageWidth,
      height_inches: item.packageHeight,
    });

    if (!sellableId) {
      console.error(`Failed to get/create product in Veeqo: ${item.sku}`);
      return null;
    }

    lineItemsWithSellableIds.push({
      sellable_id: sellableId,
      quantity: item.quantity,
      price_per_unit: parseFloat(item.price),
    });
  }

  if (lineItemsWithSellableIds.length === 0) {
    console.error("No valid line items to create order");
    return null;
  }

  // Step 3: Create order with customer_id and deliver_to_attributes
  const orderData: VeeqoOrderData = {
    channel_id: VEEQO_CHANNEL_ID,
    customer_id: veeqoCustomer.id,
    number: order.orderNumber, // Use our order number in Veeqo
    // CRITICAL: Must use deliver_to_attributes (not deliver_to) for address to populate
    deliver_to_attributes: {
      first_name: order.firstName,
      last_name: order.lastName,
      address1: order.shippingAddress1,
      address2: order.shippingAddress2 || undefined,
      city: order.shippingCity,
      state: order.shippingState || undefined,
      zip: order.shippingZip,
      country: order.shippingCountry,
      phone: order.phone || undefined,
      customer_id: veeqoCustomer.id, // Include customer_id in address
    },
    line_items_attributes: lineItemsWithSellableIds,
    notes: [
      `Order #${order.orderNumber} from Sports Radar Ltd website`,
      `Customer: ${order.firstName} ${order.lastName}`,
      `Email: ${order.email}`,
      `Phone: ${order.phone || 'N/A'}`,
      ``,
      `BILLING ADDRESS:`,
      `${order.billingAddress1}${order.billingAddress2 ? ' ' + order.billingAddress2 : ''}`,
      `${order.billingCity}, ${order.billingState} ${order.billingZip}`,
      `${order.billingCountry}`,
      ``,
      `SHIPPING ADDRESS:`,
      `${order.shippingAddress1}${order.shippingAddress2 ? ' ' + order.shippingAddress2 : ''}`,
      `${order.shippingCity}, ${order.shippingState} ${order.shippingZip}`,
      `${order.shippingCountry}`,
      ``,
      `SHIPPING DETAILS:`,
      `Service: ${order.shippingService}`,
      `Signature Required: ${order.signatureRequired ? 'YES' : 'NO'}`,
      order.insurancePurchased ? `Insurance: $${parseFloat(order.insuranceAmount).toFixed(2)} (Declared Value)` : null,
      order.deliveryGuaranteed ? 'Guaranteed Delivery Service' : null,
      order.estimatedDeliveryDays ? `Estimated Delivery: ${order.estimatedDeliveryDays} business days` : null,
    ].filter(Boolean).join('\n'),
    delivery_cost: parseFloat(order.shippingCost),
    subtotal: parseFloat(order.subtotal),
    total: parseFloat(order.total),
  };

  const veeqoOrder = await createVeeqoOrder(orderData);
  if (!veeqoOrder) {
    console.error("Failed to create order in Veeqo");
    return null;
  }

  // Step 4: Create payment to mark order as paid
  // This moves the order from "Payment Required" to "Ready To Ship" status
  const paymentData: VeeqoPaymentData = {
    payment_attributes: {
      payment_type: 'credit_card',
      order_id: veeqoOrder.id,
      reference_number: order.orderNumber,
      card_number: '****', // Masked card number (we don't store full card numbers)
    },
    amount: parseFloat(order.total),
  };

  const veeqoPayment = await createVeeqoPayment(paymentData);
  if (!veeqoPayment) {
    console.error("Failed to create payment in Veeqo, order will show as 'Payment Required'");
    // Don't fail the whole process - order was created, just needs manual payment marking
  }

  return veeqoOrder;
}

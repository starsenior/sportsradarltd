// Square Refunds API integration

interface RefundPaymentRequest {
  paymentId: string;
  amountMoney: {
    amount: number; // Amount in cents
    currency: string;
  };
  reason?: string;
}

interface RefundPaymentResponse {
  refund: {
    id: string;
    status: string;
    amount_money: {
      amount: number;
      currency: string;
    };
    payment_id: string;
    created_at: string;
  };
}

/**
 * Issue a refund via Square Payments API
 * @param paymentId - The Square payment ID to refund
 * @param amountCents - Amount to refund in cents (e.g., 1050 for $10.50)
 * @param reason - Optional reason for the refund
 * @returns Refund details including refund ID
 */
export async function issueSquareRefund(
  paymentId: string,
  amountCents: number,
  reason?: string
): Promise<{ refundId: string; status: string; amount: number }> {
  const accessToken = process.env.SQUARE_ACCESS_TOKEN;
  
  if (!accessToken) {
    throw new Error("Square access token not configured");
  }

  const requestBody: RefundPaymentRequest = {
    paymentId,
    amountMoney: {
      amount: amountCents,
      currency: "USD",
    },
  };

  if (reason) {
    requestBody.reason = reason;
  }

  const response = await fetch("https://connect.squareup.com/v2/refunds", {
    method: "POST",
    headers: {
      "Square-Version": "2024-12-18",
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      `Square refund failed: ${response.status} - ${JSON.stringify(errorData)}`
    );
  }

  const data: RefundPaymentResponse = await response.json();

  return {
    refundId: data.refund.id,
    status: data.refund.status,
    amount: data.refund.amount_money.amount,
  };
}

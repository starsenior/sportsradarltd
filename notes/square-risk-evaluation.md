# Square Risk Evaluation API Notes

## RiskEvaluation Object

When you take a payment through Square's Payments API (using the `CreatePayment` endpoint), Square evaluates it and assigns a risk level to the payment.

### Properties

1. **created_at** (string, read-only)
   - Timestamp when payment risk was evaluated, in RFC 3339 format

2. **risk_level** (string)
   - The risk level associated with the payment
   - Values from `RiskEvaluationRiskLevel` enum:
     - **PENDING** - Indicates Square is still evaluating the payment
     - **NORMAL** - Indicates payment risk is within the normal range
     - **MODERATE** - Indicates elevated risk level associated with the payment
     - **HIGH** - Indicates significantly elevated risk level with the payment

## Implementation Plan

When processing payments, check the `risk_evaluation` field in the payment response:
- If `risk_level` is `MODERATE` or `HIGH`, notify the owner
- The notification should include payment details and risk level

## Payment Object Fields to Check

The Payment object contains:
- `risk_evaluation` - The RiskEvaluation object (only for sellers opted into risk evaluations)
- `delayed_until` - If payment is delayed/held

## Notification Triggers

1. **Fraud Flag**: When `risk_evaluation.risk_level` is `MODERATE` or `HIGH`
2. **Funds Held**: When payment status indicates funds are being held for review

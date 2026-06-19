# Automated Review Request Cron Job Setup

## Overview

The automated review request system sends emails to customers 10-14 days after their order is delivered, offering them a discount code in exchange for leaving a review.

## Files

- `cron-review-requests.mjs` - The cron job script that runs daily
- `server/review-requests.ts` - Review request processing logic
- `server/db.ts` - Database functions for customer discount tracking

## How It Works

1. **Daily Check**: The cron job runs once per day (recommended: 9 AM)
2. **Find Eligible Orders**: Queries for orders with status "delivered" from 10-14 days ago
3. **Filter Customers**: Only processes customers who haven't received a review request yet
4. **Generate Discount Code**: Creates unique code in format `REVIEW20-XXXXXXXX`
5. **Send Email**: Sends review request email with discount code
6. **Track Status**: Updates customer record with discount code and expiration date

## Setup Instructions

### Option 1: System Cron (Production)

1. Open crontab editor:
   ```bash
   crontab -e
   ```

2. Add this line to run daily at 9 AM:
   ```
   0 9 * * * cd /home/ubuntu/sportsradarltd-website && /usr/bin/node cron-review-requests.mjs >> /var/log/review-requests.log 2>&1
   ```

3. Save and exit

4. Verify cron job is scheduled:
   ```bash
   crontab -l
   ```

### Option 2: Manual Testing

Run the script manually to test:

```bash
cd /home/ubuntu/sportsradarltd-website
node cron-review-requests.mjs
```

### Option 3: PM2 (Alternative Scheduler)

If using PM2 for process management:

```bash
pm2 start cron-review-requests.mjs --cron "0 9 * * *" --no-autorestart
```

## Configuration

### Discount Percentage

The discount percentage is configurable in the admin panel under **Settings → Review Requests**.

Default: 20%
Range: 5-50%

### Expiration Period

Discount codes expire 30 days after being sent.
This is hardcoded in `server/review-requests.ts` but can be made configurable if needed.

### Eligibility Window

Orders are eligible for review requests 10-14 days after delivery.
This ensures customers have had time to use the product but the experience is still fresh.

## Monitoring

### Check Logs

View cron job execution logs:

```bash
tail -f /var/log/review-requests.log
```

### Database Queries

Check customers who received review requests:

```sql
SELECT 
  email, 
  reviewDiscountCode, 
  reviewRequestSent, 
  reviewDiscountExpiresAt,
  reviewDiscountUsed
FROM customers 
WHERE reviewRequestSent IS NOT NULL
ORDER BY reviewRequestSent DESC;
```

Check pending eligible orders:

```sql
SELECT 
  o.orderNumber,
  o.status,
  o.deliveredAt,
  c.email,
  c.reviewRequestSent
FROM orders o
JOIN customers c ON o.customerId = c.id
WHERE o.status = 'delivered'
  AND o.deliveredAt >= DATE_SUB(NOW(), INTERVAL 14 DAY)
  AND o.deliveredAt <= DATE_SUB(NOW(), INTERVAL 10 DAY)
  AND c.reviewRequestSent IS NULL;
```

## Troubleshooting

### No emails being sent

1. Check that orders have `status = 'delivered'` and `deliveredAt` is set
2. Verify `DATABASE_URL` environment variable is set
3. Check email service configuration in `server/email.ts`
4. Review cron logs for errors

### Customers receiving multiple requests

The system prevents duplicates by checking `reviewRequestSent` field.
If a customer receives multiple requests, check database for duplicate customer records.

### Discount codes not working at checkout

1. Verify code format matches `REVIEW20-XXXXXXXX` pattern
2. Check `reviewDiscountExpiresAt` hasn't passed
3. Ensure `reviewDiscountUsed` is `false`
4. Confirm customer email matches at checkout

## Email Template Customization

Edit the email template in `server/review-requests.ts` function `sendReviewRequestEmail()`.

Key elements:
- Subject line
- Discount percentage display
- Call-to-action button URL
- Expiration date formatting
- Company branding

## Future Enhancements

- [ ] Add reminder email if customer doesn't use discount within 7 days
- [ ] Track click-through rates on review links
- [ ] A/B test different email templates
- [ ] Send follow-up email after review is submitted
- [ ] Adjust discount percentage based on order value

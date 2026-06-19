# Product Dimensions Guide

This guide explains how to populate product package dimensions in the database to enable accurate real-time shipping rate calculations from UPS and USPS.

## Why Product Dimensions Are Needed

The website now uses real-time carrier rate calculations instead of flat-rate shipping. To get accurate quotes from UPS and USPS, each product needs:

- **Shipping Weight** (in pounds)
- **Package Length** (in inches)
- **Package Width** (in inches)
- **Package Height** (in inches)

These dimensions represent the **shipping box size**, not the product itself.

## How to Add Dimensions

### Method 1: Database UI (Recommended)

1. Click the **Management UI** button in the top-right corner of the website
2. Navigate to the **Database** panel in the left sidebar
3. Select the **products** table
4. For each product, click the edit icon and fill in:
   - `shippingWeight` - Weight in pounds (e.g., 2.5)
   - `packageLength` - Length in inches (e.g., 12)
   - `packageWidth` - Width in inches (e.g., 8)
   - `packageHeight` - Height in inches (e.g., 6)
5. Click **Save** for each product

### Method 2: SQL Query

You can also update dimensions using SQL in the Database UI's SQL tab:

```sql
UPDATE products 
SET 
  shippingWeight = 2.5,
  packageLength = 12,
  packageWidth = 8,
  packageHeight = 6
WHERE id = 1;
```

## Dimension Guidelines

### Measuring Your Packages

1. **Use the actual shipping box dimensions** - not the product dimensions
2. **Measure in inches** - length x width x height
3. **Weigh the packaged product** - include box, padding, and all packing materials
4. **Round up** - it's better to slightly overestimate than underestimate

### Typical Package Sizes

Here are some common box sizes to help you estimate:

**Small Items (Accessories, Cables)**
- Box: 6" x 4" x 2"
- Weight: 0.5 - 1 lb

**Medium Items (Radar Guns)**
- Box: 12" x 8" x 6"
- Weight: 2 - 4 lbs

**Large Items (LED Displays)**
- Box: 24" x 18" x 12"
- Weight: 15 - 30 lbs

**Complete Kits**
- Box: 24" x 20" x 14"
- Weight: 20 - 40 lbs

## Product List (21 Products)

Below is the complete list of products that need dimensions:

### Radar Guns
1. SR3800 Radar Gun
2. SR3600 Radar Gun
3. SR3200 Radar Gun
4. SR1000 Radar Gun

### LED Speed Displays
5. SRDL4-5000 LED Display
6. SRDL4-4000 LED Display
7. SRDL4-3000 LED Display
8. SRDL3-3000 LED Display

### Software
9. SpeedClock Video Analysis Software

### Accessories
10. Tripod Mount
11. Carrying Case
12. Rechargeable Battery Pack
13. AC Adapter
14. Vehicle Power Adapter
15. Remote Control
16. Solar Panel Kit
17. Wireless Data Logger
18. Calibration Certificate
19. Extended Warranty (1 Year)
20. Extended Warranty (2 Years)

### Complete Kits
21. SRDL4-4000-KIT Complete Kit
22. SRDL4-5000-KIT Complete Kit

## What Happens After Adding Dimensions

Once dimensions are populated:

1. **Checkout page** will display real-time shipping rates from UPS and USPS
2. **Customers** can choose from multiple carrier options with different speeds and prices
3. **Insurance costs** are automatically calculated (0.9% of order value, $2.70 minimum)
4. **Signature requirements** are displayed (required for all orders)
5. **Delivery estimates** show guaranteed vs estimated delivery times

## Testing Shipping Rates

After adding dimensions, test the checkout flow:

1. Add a product to cart
2. Go to checkout
3. Enter a shipping address
4. Verify that shipping options appear with carrier names, costs, and delivery times
5. Test with different addresses (domestic and international)

## Troubleshooting

**No shipping rates appearing?**
- Check that all four dimension fields are filled in (weight, length, width, height)
- Verify dimensions are greater than 0
- Check browser console for any error messages

**Rates seem too high/low?**
- Double-check your weight and dimensions
- Remember: dimensions should be for the shipping box, not the product
- UPS and USPS have minimum sizes and weights

**International shipping not working?**
- Ensure package weight is under carrier limits (typically 70 lbs for most services)
- Very large or heavy items may not be eligible for all international services

## Support

If you need help with dimensions or shipping rates:
- Contact UPS/USPS to get actual shipping box dimensions from your fulfillment center
- Check your Veeqo account for product package dimensions
- Test with estimated dimensions first, then refine based on actual shipping costs

## Database Schema Reference

The `products` table has these shipping-related fields:

```typescript
{
  shippingWeight: number | null,    // Weight in pounds
  packageLength: number | null,     // Length in inches
  packageWidth: number | null,      // Width in inches  
  packageHeight: number | null      // Height in inches
}
```

All fields accept decimal values (e.g., 2.5 lbs, 10.5 inches).

## Next Steps

1. ✅ Gather actual package dimensions from your fulfillment center or shipping records
2. ✅ Open Database UI and navigate to products table
3. ✅ Update all 21 products with accurate dimensions
4. ✅ Test checkout flow with real addresses
5. ✅ Verify shipping rates are reasonable and accurate
6. ✅ Monitor first few orders to ensure dimensions are correct

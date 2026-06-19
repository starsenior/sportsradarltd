SELECT id, name, category, shippingWeight, packageLength, packageWidth, packageHeight 
FROM products 
WHERE id IN (10001, 10014)
LIMIT 5;

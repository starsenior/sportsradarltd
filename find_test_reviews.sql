SELECT id, productId, customerName, customerEmail, rating, comment 
FROM reviews 
WHERE comment LIKE '%Test Review for Helpful Voting%' 
OR customerName LIKE '%Test%';

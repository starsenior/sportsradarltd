import mysql from 'mysql2/promise';

const connection = await mysql.createConnection({
  host: 'gateway01.us-east-1.prod.aws.tidbcloud.com',
  port: 4000,
  user: '4Tqx6Kp3xMCPJKM.root',
  password: '1nJxLSRvqFqKv5Wy',
  database: 'sportsradarltd_website',
  ssl: { rejectUnauthorized: true }
});

// Check rental bundles
const [bundles] = await connection.execute(`
  SELECT rb.id, rb.mainProductId, rb.accessoryProductId, rb.isActive, 
         rp.productId as rentalProductProductId, rp.id as rentalProductId,
         p.name as mainProductName, ap.name as accessoryName 
  FROM rental_bundles rb 
  LEFT JOIN rental_products rp ON rb.mainProductId = rp.id 
  LEFT JOIN products p ON rp.productId = p.id
  LEFT JOIN products ap ON rb.accessoryProductId = ap.id
`);
console.log('Rental Bundles:');
console.table(bundles);

// Check rental products
const [rentalProducts] = await connection.execute(`
  SELECT rp.id, rp.productId, p.name, rp.isActive, rp.availableStandalone
  FROM rental_products rp
  LEFT JOIN products p ON rp.productId = p.id
`);
console.log('\nRental Products:');
console.table(rentalProducts);

await connection.end();

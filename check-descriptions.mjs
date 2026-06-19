import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { products, packageBundles, rentalServices } from './drizzle/schema.js';

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

// Check products
const allProducts = await db.select().from(products);
console.log('=== PRODUCTS WITH MISSING SHORT DESCRIPTIONS ===');
const productsWithoutDesc = allProducts.filter(p => !p.shortDescription || p.shortDescription.trim() === '');
if (productsWithoutDesc.length === 0) {
  console.log('✓ All products have short descriptions');
} else {
  productsWithoutDesc.forEach(p => {
    console.log(`- ${p.name} (ID: ${p.id})`);
  });
}

// Check bundles
const allBundles = await db.select().from(packageBundles);
console.log('\n=== BUNDLES WITH MISSING SHORT DESCRIPTIONS ===');
const bundlesWithoutDesc = allBundles.filter(b => !b.shortDescription || b.shortDescription.trim() === '');
if (bundlesWithoutDesc.length === 0) {
  console.log('✓ All bundles have short descriptions');
} else {
  bundlesWithoutDesc.forEach(b => {
    console.log(`- ${b.name} (ID: ${b.id})`);
  });
}

// Check rental services
const allRentals = await db.select().from(rentalServices);
console.log('\n=== RENTAL SERVICES WITH MISSING SHORT DESCRIPTIONS ===');
const rentalsWithoutDesc = allRentals.filter(r => !r.shortDescription || r.shortDescription.trim() === '');
if (rentalsWithoutDesc.length === 0) {
  console.log('✓ All rental services have short descriptions');
} else {
  rentalsWithoutDesc.forEach(r => {
    console.log(`- ${r.title} (ID: ${r.id})`);
  });
}

console.log('\n=== SUMMARY ===');
console.log(`Products missing descriptions: ${productsWithoutDesc.length}`);
console.log(`Bundles missing descriptions: ${bundlesWithoutDesc.length}`);
console.log(`Rental services missing descriptions: ${rentalsWithoutDesc.length}`);

await connection.end();

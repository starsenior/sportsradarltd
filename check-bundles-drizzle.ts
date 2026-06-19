import { drizzle } from 'drizzle-orm/mysql2';
import { rentalBundles, rentalProducts, products } from './drizzle/schema';
import { eq, sql } from 'drizzle-orm';

async function main() {
  const db = drizzle(process.env.DATABASE_URL!);
  
  // Get all rental bundles
  const bundles = await db.select().from(rentalBundles);
  console.log('Rental Bundles:', JSON.stringify(bundles, null, 2));
  
  // Get all rental products
  const rentals = await db.select().from(rentalProducts);
  console.log('\nRental Products:', JSON.stringify(rentals, null, 2));
  
  // Get products
  const prods = await db.select().from(products);
  console.log('\nProducts count:', prods.length);
  console.log('Products:', prods.map(p => ({ id: p.id, productId: p.productId, name: p.name })));
  
  process.exit(0);
}

main().catch(console.error);

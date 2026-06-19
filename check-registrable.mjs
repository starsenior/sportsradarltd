import { db } from './server/db.ts';
import { products } from './drizzle/schema.ts';
import { eq } from 'drizzle-orm';

const allProducts = await db.select().from(products).where(eq(products.requiresRegistration, true));
console.log('Registrable products:', JSON.stringify(allProducts, null, 2));
process.exit(0);

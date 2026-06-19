#!/usr/bin/env node

/**
 * Populate Registrable Products
 * 
 * This script adds all radar guns, displays, and kits to the registrable_products table.
 * Accessories are excluded as they are not registrable.
 */

import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { products, registrableProducts } from './drizzle/schema.ts';

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL environment variable is not set');
  process.exit(1);
}

async function main() {
  console.log('Connecting to database...');
  const connection = await mysql.createConnection(DATABASE_URL);
  const db = drizzle(connection);

  try {
    // Get all products
    const allProducts = await db.select().from(products);
    console.log(`Found ${allProducts.length} total products`);

    // Filter for radar guns, displays, and kits (exclude accessories)
    const registrableCategories = ['radar-guns', 'displays', 'kits'];
    const productsToRegister = allProducts.filter(p => 
      registrableCategories.includes(p.category)
    );

    console.log(`\nProducts to register by category:`);
    console.log(`- Radar Guns: ${productsToRegister.filter(p => p.category === 'radar-guns').length}`);
    console.log(`- Displays: ${productsToRegister.filter(p => p.category === 'displays').length}`);
    console.log(`- Kits: ${productsToRegister.filter(p => p.category === 'kits').length}`);
    console.log(`Total: ${productsToRegister.length}`);

    // Get existing registrable products
    const existing = await db.select().from(registrableProducts);
    const existingModelNumbers = new Set(existing.map(rp => rp.modelNumber));

    console.log(`\nCurrently registered: ${existing.length} products`);

    // Find products that need to be added
    const toAdd = productsToRegister.filter(p => !existingModelNumbers.has(p.productId));
    
    if (toAdd.length === 0) {
      console.log('\n✓ All eligible products are already registered!');
      await connection.end();
      return;
    }

    console.log(`\nAdding ${toAdd.length} new registrable products:`);
    
    // Add each product
    for (const product of toAdd) {
      try {
        await db.insert(registrableProducts).values({
          modelNumber: product.productId,
          category: product.category,
          warrantyYears: 1, // Default 1 year warranty
          warrantyMonths: 0,
          active: true,
        });
        console.log(`  ✓ Added: ${product.name} (${product.category})`);
      } catch (error) {
        console.error(`  ✗ Failed to add ${product.name}:`, error.message);
      }
    }

    console.log(`\n✓ Successfully added ${toAdd.length} registrable products!`);

    // Show final count
    const final = await db.select().from(registrableProducts);
    console.log(`\nFinal total: ${final.length} registrable products`);

  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

main().catch(console.error);

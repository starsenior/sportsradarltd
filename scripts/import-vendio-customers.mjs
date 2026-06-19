#!/usr/bin/env node
/**
 * Import Vendio customers from JSON file into database
 */

import fs from 'fs';
import mysql from 'mysql2/promise';

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL environment variable is required');
  process.exit(1);
}

async function main() {
  // Parse DATABASE_URL
  const url = new URL(DATABASE_URL);
  const connection = await mysql.createConnection({
    host: url.hostname,
    port: parseInt(url.port) || 3306,
    user: url.username,
    password: url.password,
    database: url.pathname.slice(1),
    ssl: {
      rejectUnauthorized: false
    }
  });

  console.log('Connected to database');

  // Read the JSON file
  const jsonPath = '/home/ubuntu/vendio_customers.json';
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  
  console.log(`Importing ${data.customers.length} customers...`);
  console.log(`Stats: ${JSON.stringify(data.stats)}`);

  let imported = 0;
  let skipped = 0;
  let errors = 0;

  for (const customer of data.customers) {
    try {
      // Check if customer already exists
      const [existing] = await connection.execute(
        'SELECT id FROM customer_purchase_history WHERE customerEmail = ?',
        [customer.email]
      );

      if (existing.length > 0) {
        skipped++;
        continue;
      }

      // Insert customer
      await connection.execute(
        `INSERT INTO customer_purchase_history 
         (customerEmail, customerName, companyName, itemPurchased, purchaseDate, itemCount, totalPurchases, emailMarketingOptIn, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'vendio')`,
        [
          customer.email,
          customer.name || null,
          customer.company || null,
          customer.item_purchased || null,
          customer.purchase_date || null,
          customer.item_count || 0,
          customer.total_purchases || 0,
          customer.marketing_opt_in ? 1 : 0
        ]
      );
      imported++;
    } catch (err) {
      console.error(`Error importing ${customer.email}:`, err.message);
      errors++;
    }
  }

  console.log(`\nImport complete:`);
  console.log(`  Imported: ${imported}`);
  console.log(`  Skipped (already exists): ${skipped}`);
  console.log(`  Errors: ${errors}`);

  await connection.end();
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});

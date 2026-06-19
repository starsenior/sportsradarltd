#!/usr/bin/env node
/**
 * Direct database import for Vendio customers
 * This script runs directly against the database, bypassing the API auth
 */

import fs from 'fs';
import mysql from 'mysql2/promise';

// Read database URL from environment or use a default for local dev
const DATABASE_URL = process.env.DATABASE_URL;

async function main() {
  if (!DATABASE_URL) {
    console.error('DATABASE_URL not set. Please run with: DATABASE_URL=... node scripts/import-vendio-direct.mjs');
    process.exit(1);
  }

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
        [customer.email.toLowerCase()]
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
          customer.email.toLowerCase(),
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
      
      if (imported % 50 === 0) {
        console.log(`  Progress: ${imported} imported...`);
      }
    } catch (err) {
      console.error(`Error importing ${customer.email}:`, err.message);
      errors++;
    }
  }

  console.log(`\nImport complete:`);
  console.log(`  Imported: ${imported}`);
  console.log(`  Skipped (already exists): ${skipped}`);
  console.log(`  Errors: ${errors}`);

  // Verify import
  const [countResult] = await connection.execute('SELECT COUNT(*) as count FROM customer_purchase_history');
  console.log(`\nTotal records in customer_purchase_history: ${countResult[0].count}`);

  // Count marketing opt-in
  const [optInResult] = await connection.execute('SELECT COUNT(*) as count FROM customer_purchase_history WHERE emailMarketingOptIn = 1');
  console.log(`Marketing opt-in: ${optInResult[0].count}`);

  await connection.end();
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});

import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  const db = drizzle(connection);
  
  const result = await db.execute(sql`SELECT COUNT(*) as total FROM customers`);
  console.log('Total customers:', result[0][0].total);
  
  // Check if there are any imported customers (those with lastItemPurchased or lastPurchaseDate)
  const imported = await db.execute(sql`SELECT COUNT(*) as imported FROM customers WHERE lastItemPurchased IS NOT NULL OR lastPurchaseDate IS NOT NULL`);
  console.log('Imported customers (with purchase history):', imported[0][0].imported);
  
  // Check customers by source
  const bySource = await db.execute(sql`SELECT referralSource, COUNT(*) as count FROM customers GROUP BY referralSource`);
  console.log('Customers by source:', bySource[0]);
  
  await connection.end();
}

main().catch(console.error);

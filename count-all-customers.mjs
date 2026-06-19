import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  const db = drizzle(connection);
  
  // Count in customers table
  const customersResult = await db.execute(sql`SELECT COUNT(*) as total FROM customers`);
  console.log('Customers table count:', customersResult[0][0].total);
  
  // Count in customer_purchase_history table
  const purchaseHistoryResult = await db.execute(sql`SELECT COUNT(*) as total FROM customer_purchase_history`);
  console.log('Customer Purchase History table count:', purchaseHistoryResult[0][0].total);
  
  // Check unique emails in customer_purchase_history
  const uniqueEmails = await db.execute(sql`SELECT COUNT(DISTINCT customerEmail) as unique_emails FROM customer_purchase_history`);
  console.log('Unique emails in purchase history:', uniqueEmails[0][0].unique_emails);
  
  // Check how many purchase history customers are NOT in the customers table
  const notInCustomers = await db.execute(sql`
    SELECT COUNT(*) as count FROM customer_purchase_history cph 
    WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.email = cph.customerEmail)
  `);
  console.log('Purchase history customers NOT in customers table:', notInCustomers[0][0].count);
  
  await connection.end();
}

main().catch(console.error);

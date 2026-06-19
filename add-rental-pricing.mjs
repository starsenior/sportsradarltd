import mysql from 'mysql2/promise';

async function addColumns() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  
  try {
    // Check existing columns first
    const [columns] = await connection.execute('SHOW COLUMNS FROM rental_services');
    const columnNames = columns.map(c => c.Field);
    
    if (!columnNames.includes('dailyRate')) {
      await connection.execute('ALTER TABLE rental_services ADD COLUMN dailyRate DECIMAL(10, 2) AFTER pricingInfo');
      console.log('✅ Added dailyRate column');
    } else {
      console.log('ℹ️  dailyRate column already exists');
    }
    
    if (!columnNames.includes('depositAmount')) {
      await connection.execute('ALTER TABLE rental_services ADD COLUMN depositAmount DECIMAL(10, 2) AFTER dailyRate');
      console.log('✅ Added depositAmount column');
    } else {
      console.log('ℹ️  depositAmount column already exists');
    }
    
    console.log('✅ Pricing columns migration complete');
  } catch (error) {
    console.error('❌ Migration error:', error.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

addColumns();

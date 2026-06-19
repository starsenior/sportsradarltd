import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('DATABASE_URL not set');
    process.exit(1);
  }

  // Parse DATABASE_URL
  const url = new URL(databaseUrl);
  const connection = await mysql.createConnection({
    host: url.hostname,
    port: parseInt(url.port) || 3306,
    user: url.username,
    password: url.password,
    database: url.pathname.slice(1),
    multipleStatements: true,
    ssl: { rejectUnauthorized: false }
  });

  console.log('Connected to database');

  // Read migration file
  const migrationPath = path.join(__dirname, 'drizzle/migrations/rental_system_complete.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  // Split by semicolons and execute each statement
  const statements = sql.split(';').filter(s => s.trim().length > 0);
  
  for (const statement of statements) {
    const trimmed = statement.trim();
    if (trimmed.length === 0 || trimmed.startsWith('--')) continue;
    
    try {
      await connection.query(trimmed);
      console.log('✓ Executed:', trimmed.substring(0, 60) + '...');
    } catch (err) {
      // Ignore "column already exists" and "table already exists" errors
      if (err.code === 'ER_DUP_FIELDNAME' || err.code === 'ER_TABLE_EXISTS_ERROR' || err.code === 'ER_DUP_KEYNAME') {
        console.log('⊘ Skipped (already exists):', trimmed.substring(0, 60) + '...');
      } else if (err.message.includes('Duplicate column') || err.message.includes('Duplicate entry') || err.message.includes('already exists')) {
        console.log('⊘ Skipped (duplicate):', trimmed.substring(0, 60) + '...');
      } else {
        console.error('✗ Error:', err.message);
        console.error('  Statement:', trimmed.substring(0, 100));
      }
    }
  }

  await connection.end();
  console.log('\\nMigration complete!');
}

runMigration().catch(console.error);

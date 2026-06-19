import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from '../drizzle/schema.js';

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection, { schema, mode: 'default' });

const pages = await db.select().from(schema.staticPagesSeo);
console.log(JSON.stringify(pages, null, 2));
await connection.end();

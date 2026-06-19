import { getDb } from './server/db.ts';
import { users } from './drizzle/schema.ts';
import { eq } from 'drizzle-orm';

const db = await getDb();
const [user] = await db.select().from(users).where(eq(users.email, 'admin@sportsradarltd.com')).limit(1);
console.log('2FA Code:', user?.twoFactorCode);
console.log('Expiry:', user?.twoFactorExpiry);

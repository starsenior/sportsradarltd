import { getDb } from "../server/db.ts";
import bcrypt from "bcryptjs";

async function createAdmin() {
  const db = await getDb();
  if (!db) {
    console.error("Database not available");
    process.exit(1);
  }

  const email = "nevin@ecmsales.com";
  const password = "NJenkins1234!";
  const name = "Nevin Jenkins";
  
  // Hash the password
  const passwordHash = await bcrypt.hash(password, 10);
  
  // Check if user already exists
  const [existing] = await db.execute(
    "SELECT * FROM users WHERE email = ?",
    [email]
  );
  
  if (existing.length > 0) {
    console.log(`User ${email} already exists. Updating to admin role...`);
    await db.execute(
      "UPDATE users SET role = 'admin', name = ?, passwordHash = ? WHERE email = ?",
      [name, passwordHash, email]
    );
    console.log(`✓ User ${email} updated to admin with new password`);
  } else {
    console.log(`Creating new admin user: ${email}`);
    await db.execute(
      "INSERT INTO users (email, name, passwordHash, role, createdAt, updatedAt) VALUES (?, ?, ?, 'admin', NOW(), NOW())",
      [email, name, passwordHash]
    );
    console.log(`✓ Admin user ${email} created successfully`);
  }
  
  console.log("\nAdmin credentials:");
  console.log(`Email: ${email}`);
  console.log(`Password: ${password}`);
  console.log(`Role: admin`);
  
  process.exit(0);
}

createAdmin().catch((error) => {
  console.error("Error creating admin:", error);
  process.exit(1);
});

import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

async function resetAdminPassword() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  
  try {
    // Hash the password
    const password = "Admin2024!Sports";
    const passwordHash = await bcrypt.hash(password, 10);
    
    console.log("New password hash:", passwordHash);
    
    // Update all admin users with this email
    const [result] = await connection.execute(
      "UPDATE users SET passwordHash = ? WHERE email = ?",
      [passwordHash, "admin@sportsradarltd.com"]
    );
    
    console.log(`Updated ${result.affectedRows} admin user(s)`);
    
    // Verify the update
    const [users] = await connection.execute(
      "SELECT id, email, name, role FROM users WHERE email = ?",
      ["admin@sportsradarltd.com"]
    );
    
    console.log("Admin users:", users);
    
  } finally {
    await connection.end();
  }
}

resetAdminPassword().catch(console.error);

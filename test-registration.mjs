import bcrypt from "bcryptjs";
import * as db from "./server/db.ts";

async function testRegistration() {
  try {
    console.log("Testing product registration creation...");
    
    const testData = {
      firstName: "Test",
      lastName: "User",
      email: "testuser2@example.com",
      phone: "555-1234",
      address: "123 Main St",
      city: "Boston",
      state: "MA",
      zipCode: "02101",
      password: "Pass123!",
      modelNumber: "SR3000",
      serialNumber: null,
      purchaseDate: "2025-11-15",
      purchaseLocation: "Amazon",
      primaryUse: "Law enforcement",
      marketingOptIn: true,
    };
    
    console.log("1. Checking if customer exists...");
    let customer = await db.getCustomerByEmail(testData.email);
    console.log("Customer found:", customer);
    
    if (!customer) {
      console.log("2. Creating new user account...");
      const passwordHash = await bcrypt.hash(testData.password, 10);
      
      const userResult = await db.createUser({
        name: `${testData.firstName} ${testData.lastName}`,
        email: testData.email,
        phone: testData.phone,
        passwordHash,
        role: "user",
      });
      console.log("User created with ID:", userResult.insertId);
      
      console.log("3. Creating customer record...");
      const customerResult = await db.createCustomer({
        name: `${testData.firstName} ${testData.lastName}`,
        email: testData.email,
        phone: testData.phone,
        userId: userResult.insertId,
        emailMarketingOptIn: testData.marketingOptIn,
      });
      console.log("Customer created:", customerResult);
      
      customer = await db.getCustomerByEmail(testData.email);
      console.log("Customer retrieved:", customer);
    }
    
    console.log("4. Creating product registration...");
    const registrationNumber = `REG-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;
    
    const regResult = await db.createProductRegistration({
      customerId: customer.id,
      modelNumber: testData.modelNumber,
      serialNumber: testData.serialNumber,
      purchaseDate: testData.purchaseDate,
      purchaseLocation: testData.purchaseLocation,
      primaryUse: testData.primaryUse,
      registrationNumber,
    });
    
    console.log("✅ Registration created successfully!");
    console.log("Registration number:", registrationNumber);
    console.log("Result:", regResult);
    
  } catch (error) {
    console.error("❌ Error:", error.message);
    console.error("Stack:", error.stack);
  }
  
  process.exit(0);
}

testRegistration();

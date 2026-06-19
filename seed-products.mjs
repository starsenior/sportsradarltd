import fs from 'fs';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './drizzle/schema.js';

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL environment variable is not set');
  process.exit(1);
}

const connection = await mysql.createConnection(DATABASE_URL);
const db = drizzle(connection, { schema, mode: 'default' });

// Read product data
const productData = JSON.parse(
  fs.readFileSync('/home/ubuntu/upload/sports-radar-deployment/public/product_data.json', 'utf-8')
);

console.log(`Loading ${productData.length} products...`);

for (const product of productData) {
  try {
    // Determine free shipping based on category
    const freeShipping = ['radar-guns', 'displays'].includes(product.category);
    
    // Insert product
    await db.insert(schema.products).values({
      productId: product.id,
      name: product.name,
      category: product.category,
      subcategory: product.subcategory || null,
      price: product.price.toString(),
      inStock: product.inStock !== false,
      featured: product.featured || false,
      freeShipping,
      shortDescription: product.shortDescription || null,
      fullDescription: product.description || null,
      features: JSON.stringify(product.features || []),
      specifications: JSON.stringify(product.specifications || {}),
      images: JSON.stringify(product.images || []),
      shippingWeight: product.shippingWeight || 5,
      boxSize: product.boxSize || null,
      handlingDays: 2,
      seoTitle: product.name,
      seoDescription: product.shortDescription || product.description || null,
      seoKeywords: product.seoKeywords || '',
    });
    
    console.log(`✓ Loaded: ${product.name}`);
  } catch (error) {
    console.error(`✗ Error loading ${product.name}:`, error.message);
  }
}

await connection.end();
console.log('Done!');

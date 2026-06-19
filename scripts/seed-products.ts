import { readFileSync } from 'fs';
import { join } from 'path';
import { getDb } from '../server/db';
import { products } from '../drizzle/schema';

async function seedProducts() {
  const db = await getDb();
  if (!db) {
    console.error('Database not available');
    process.exit(1);
  }

  // Read product data from JSON file
  const productDataPath = join(process.cwd(), 'client', 'public', 'product_data.json');
  const data = JSON.parse(readFileSync(productDataPath, 'utf-8'));
  const productData = data.products || data;

  console.log(`Loading ${productData.length} products...`);

  for (const product of productData) {
    try {
      await db.insert(products).values({
        productId: product.id,
        name: product.name,
        category: product.category,
        subcategory: product.subcategory || null,
        price: product.price.toString(),
        inStock: product.inStock,
        featured: product.featured || false,
        freeShipping: product.freeShipping || false,
        shortDescription: product.shortDescription,
        fullDescription: product.fullDescription,
        features: JSON.stringify(product.features),
        specifications: JSON.stringify(product.specifications),
        images: JSON.stringify(product.images),
        shippingWeight: product.shippingWeight || 5,
        boxSize: product.boxSize || null,
        handlingDays: 2,
        seoTitle: product.seoTitle || product.name,
        seoDescription: product.seoDescription || product.shortDescription,
        seoKeywords: product.seoKeywords || '',
      }).onDuplicateKeyUpdate({
        set: {
          name: product.name,
          price: product.price.toString(),
          inStock: product.inStock,
          shortDescription: product.shortDescription,
          fullDescription: product.fullDescription,
          features: JSON.stringify(product.features),
          specifications: JSON.stringify(product.specifications),
        }
      });
      
      console.log(`✓ Loaded: ${product.name}`);
    } catch (error) {
      console.error(`✗ Failed to load ${product.name}:`, error);
    }
  }

  console.log('Product seeding complete!');
  process.exit(0);
}

seedProducts();

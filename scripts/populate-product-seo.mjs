import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from '../drizzle/schema.js';
import { eq } from 'drizzle-orm';

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection, { schema, mode: 'default' });

const productSEOData = [
  {
    productId: 'sr5000',
    seoH1: 'SR5000 Pro Radar Gun - Professional Speed Measurement',
    seoMetaTitle: 'SR5000 Pro Radar Gun | Professional Speed Measurement',
    seoMetaDescription: 'Professional SR5000 radar gun for accurate speed measurement across sports and industrial applications. Advanced features, rugged design, trusted since 1991.',
    seoPrimaryKeyword: 'SR5000 radar gun',
    seoSecondaryKeywords: JSON.stringify(['professional radar gun', 'speed measurement device', 'SR5000 pro', 'sports radar gun']),
    seoLongTailKeywords: JSON.stringify(['SR5000 professional speed measurement', 'SR5000 radar gun for sports', 'advanced radar gun system']),
    seoHiddenKeywords: JSON.stringify(['velocity measurement', 'speed tracking', 'radar technology'])
  },
  {
    productId: 'swivel-mount',
    seoH1: 'Universal Swivel Mount for Radar Guns',
    seoMetaTitle: 'Universal Swivel Mount | Radar Gun Mounting System',
    seoMetaDescription: 'Universal swivel mount for secure radar gun positioning. Adjustable angles, durable construction, compatible with all Sports Radar Ltd radar guns.',
    seoPrimaryKeyword: 'radar gun mount',
    seoSecondaryKeywords: JSON.stringify(['swivel mount', 'radar mounting system', 'universal mount', 'adjustable mount']),
    seoLongTailKeywords: JSON.stringify(['universal radar gun swivel mount', 'adjustable radar gun mounting system', 'professional radar mount']),
    seoHiddenKeywords: JSON.stringify(['mounting bracket', 'radar accessory', 'tripod mount'])
  },
  {
    productId: 'cable-25',
    seoH1: 'CAT5 Cable 25 Feet - Radar Display Connection',
    seoMetaTitle: 'CAT5 Cable 25ft | Radar Display Connection Cable',
    seoMetaDescription: '25-foot CAT5 cable for connecting radar guns to LED displays. High-quality construction, reliable data transmission, weather-resistant.',
    seoPrimaryKeyword: 'radar cable',
    seoSecondaryKeywords: JSON.stringify(['CAT5 cable', 'display connection cable', '25 foot cable', 'radar gun cable']),
    seoLongTailKeywords: JSON.stringify(['25 foot radar display cable', 'CAT5 radar gun connection', 'professional radar cable']),
    seoHiddenKeywords: JSON.stringify(['network cable', 'ethernet cable', 'data cable'])
  },
  {
    productId: 'cable-50',
    seoH1: 'CAT5 Cable 50 Feet - Extended Radar Connection',
    seoMetaTitle: 'CAT5 Cable 50ft | Extended Radar Display Cable',
    seoMetaDescription: '50-foot CAT5 cable for extended radar-to-display connections. Professional grade, reliable signal transmission, outdoor rated.',
    seoPrimaryKeyword: 'radar cable 50ft',
    seoSecondaryKeywords: JSON.stringify(['CAT5 cable', 'extended connection cable', '50 foot cable', 'long radar cable']),
    seoLongTailKeywords: JSON.stringify(['50 foot radar display cable', 'extended CAT5 radar connection', 'long distance radar cable']),
    seoHiddenKeywords: JSON.stringify(['network cable', 'ethernet cable', 'data transmission'])
  },
  {
    productId: 'coupler',
    seoH1: 'RJ45 CAT5 Coupler - Cable Extension Connector',
    seoMetaTitle: 'RJ45 CAT5 Coupler | Radar Cable Extension',
    seoMetaDescription: 'RJ45 CAT5 coupler for extending radar display cables. Reliable connection, maintains signal integrity, easy installation.',
    seoPrimaryKeyword: 'CAT5 coupler',
    seoSecondaryKeywords: JSON.stringify(['RJ45 coupler', 'cable connector', 'cable extender', 'network coupler']),
    seoLongTailKeywords: JSON.stringify(['RJ45 CAT5 cable coupler', 'radar cable extension connector', 'professional cable coupler']),
    seoHiddenKeywords: JSON.stringify(['ethernet coupler', 'inline connector', 'cable joiner'])
  },
  {
    productId: 'splitter',
    seoH1: 'RJ45 CAT5 Splitter - Multi-Display Connection',
    seoMetaTitle: 'RJ45 CAT5 Splitter | Multiple Display Connector',
    seoMetaDescription: 'RJ45 CAT5 splitter for connecting multiple displays to one radar gun. Professional grade, maintains signal quality.',
    seoPrimaryKeyword: 'CAT5 splitter',
    seoSecondaryKeywords: JSON.stringify(['RJ45 splitter', 'multi-display connector', 'cable splitter', 'network splitter']),
    seoLongTailKeywords: JSON.stringify(['RJ45 CAT5 cable splitter', 'radar multi-display splitter', 'professional cable splitter']),
    seoHiddenKeywords: JSON.stringify(['ethernet splitter', 'signal splitter', 'dual display'])
  },
  {
    productId: 'carry-case',
    seoH1: 'Radar Gun Hard Case - Protective Storage',
    seoMetaTitle: 'Radar Gun Hard Case | Protective Carrying Case',
    seoMetaDescription: 'Protective hard case for radar guns. Impact-resistant, foam-padded interior, secure latches, weather-resistant construction.',
    seoPrimaryKeyword: 'radar gun case',
    seoSecondaryKeywords: JSON.stringify(['hard case', 'protective case', 'carrying case', 'storage case']),
    seoLongTailKeywords: JSON.stringify(['radar gun protective hard case', 'professional radar carrying case', 'impact-resistant radar case']),
    seoHiddenKeywords: JSON.stringify(['equipment case', 'transport case', 'storage solution'])
  },
  {
    productId: 'carry-case-2',
    seoH1: 'Complete System Hard Case - Full Kit Storage',
    seoMetaTitle: 'Complete System Hard Case | Full Radar Kit Storage',
    seoMetaDescription: 'Large hard case for complete radar systems. Stores radar gun, displays, cables, and accessories. Professional-grade protection.',
    seoPrimaryKeyword: 'radar system case',
    seoSecondaryKeywords: JSON.stringify(['complete system case', 'large hard case', 'kit storage', 'equipment case']),
    seoLongTailKeywords: JSON.stringify(['complete radar system hard case', 'full kit protective case', 'professional system storage']),
    seoHiddenKeywords: JSON.stringify(['transport case', 'equipment storage', 'system protection'])
  },
  {
    productId: 'tripod-50',
    seoH1: 'Lightweight Tripod 50" - Portable Radar Stand',
    seoMetaTitle: 'Lightweight Tripod 50" | Portable Radar Stand',
    seoMetaDescription: '50-inch lightweight tripod for radar guns and displays. Portable, stable, adjustable height, quick setup for field use.',
    seoPrimaryKeyword: 'radar tripod',
    seoSecondaryKeywords: JSON.stringify(['lightweight tripod', '50 inch tripod', 'portable stand', 'radar stand']),
    seoLongTailKeywords: JSON.stringify(['50 inch lightweight radar tripod', 'portable radar gun stand', 'adjustable radar tripod']),
    seoHiddenKeywords: JSON.stringify(['camera tripod', 'equipment stand', 'field tripod'])
  },
  {
    productId: 'tripod-hd',
    seoH1: 'Heavy-Duty Tripod 70" - Professional Radar Stand',
    seoMetaTitle: 'Heavy-Duty Tripod 70" | Professional Radar Stand',
    seoMetaDescription: '70-inch heavy-duty tripod for radar systems. Maximum stability, extended height, professional-grade construction.',
    seoPrimaryKeyword: 'heavy duty tripod',
    seoSecondaryKeywords: JSON.stringify(['professional tripod', '70 inch tripod', 'radar stand', 'stable tripod']),
    seoLongTailKeywords: JSON.stringify(['70 inch heavy duty radar tripod', 'professional radar system stand', 'stable radar tripod']),
    seoHiddenKeywords: JSON.stringify(['equipment stand', 'professional stand', 'tall tripod'])
  },
  {
    productId: 'sandbag-3',
    seoH1: 'Heavy Duty Tripod Sandbag - Stability Weight',
    seoMetaTitle: 'Heavy Duty Tripod Sandbag | Stability Weight',
    seoMetaDescription: 'Heavy-duty sandbag for tripod stability. Prevents tipping, wind-resistant, durable construction, essential for outdoor use.',
    seoPrimaryKeyword: 'tripod sandbag',
    seoSecondaryKeywords: JSON.stringify(['stability weight', 'tripod weight', 'sandbag weight', 'ballast bag']),
    seoLongTailKeywords: JSON.stringify(['heavy duty tripod sandbag', 'tripod stability weight bag', 'professional sandbag weight']),
    seoHiddenKeywords: JSON.stringify(['counterweight', 'ballast', 'stabilizer'])
  }
];

console.log('Starting product SEO data population...');

for (const product of productSEOData) {
  try {
    // Update existing product with SEO data
    const result = await db
      .update(schema.products)
      .set({
        seoH1: product.seoH1,
        seoMetaTitle: product.seoMetaTitle,
        seoMetaDescription: product.seoMetaDescription,
        seoPrimaryKeyword: product.seoPrimaryKeyword,
        seoSecondaryKeywords: product.seoSecondaryKeywords,
        seoLongTailKeywords: product.seoLongTailKeywords,
        seoHiddenKeywords: product.seoHiddenKeywords,
        updatedAt: new Date()
      })
      .where(eq(schema.products.productId, product.productId));
    
    console.log(`✓ Updated SEO data for ${product.productId}`);
  } catch (error) {
    console.error(`✗ Failed to update ${product.productId}:`, error.message);
  }
}

console.log('\nProduct SEO data population complete!');
await connection.end();

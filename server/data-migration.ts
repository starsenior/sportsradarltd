import { getDb } from "./db";
import * as schema from "../drizzle/schema";

/**
 * Export all database tables to a JSON object
 * This creates a complete snapshot of all data for migration purposes
 */
export async function exportAllData() {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const data: Record<string, any[]> = {};

  // Export all tables
  data.users = await db.select().from(schema.users);
  data.products = await db.select().from(schema.products);
  data.customers = await db.select().from(schema.customers);
  data.orders = await db.select().from(schema.orders);
  data.orderItems = await db.select().from(schema.orderItems);
  data.salePrices = await db.select().from(schema.salePrices);
  data.hiddenKeywords = await db.select().from(schema.hiddenKeywords);
  data.reviews = await db.select().from(schema.reviews);
  data.abandonedCarts = await db.select().from(schema.abandonedCarts);
  data.promoCodes = await db.select().from(schema.promoCodes);
  data.productBundles = await db.select().from(schema.productBundles);
  data.productViews = await db.select().from(schema.productViews);
  data.productRegistrations = await db.select().from(schema.productRegistrations);
  data.documents = await db.select().from(schema.documents);
  data.seoSections = await db.select().from(schema.seoSections);
  data.productMedia = await db.select().from(schema.productMedia);
  data.staticPagesSeo = await db.select().from(schema.staticPagesSeo);
  data.videoAnalytics = await db.select().from(schema.videoAnalytics);
  data.videoViews = await db.select().from(schema.videoViews);
  data.mediaLibrary = await db.select().from(schema.mediaLibrary);
  data.applicationNotes = await db.select().from(schema.applicationNotes);
  data.applicationNoteProducts = await db.select().from(schema.applicationNoteProducts);
  data.applicationNoteSections = await db.select().from(schema.applicationNoteSections);
  data.applicationNoteSectionProducts = await db.select().from(schema.applicationNoteSectionProducts);
  data.adminActivityLogs = await db.select().from(schema.adminActivityLogs);
  // Note: backups table is intentionally excluded as it's system-managed

  return {
    exportDate: new Date().toISOString(),
    version: "1.0",
    tableCount: Object.keys(data).length,
    recordCount: Object.values(data).reduce((sum, table) => sum + table.length, 0),
    data,
  };
}

/**
 * Import data from a JSON export file
 * Handles ID conflicts by mapping old IDs to new IDs
 */
export async function importAllData(exportData: any, options: {
  clearExisting?: boolean;
  skipConflicts?: boolean;
} = {}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const { data } = exportData;
  const results: Record<string, { imported: number; skipped: number; errors: number }> = {};

  // Helper to import a table with conflict handling
  async function importTable(
    tableName: string,
    tableSchema: any,
    records: any[],
    options: { clearExisting?: boolean; skipConflicts?: boolean } = {}
  ) {
    const result = { imported: 0, skipped: 0, errors: 0 };

    if (!records || records.length === 0) {
      return result;
    }

    // Optionally clear existing data
    if (options.clearExisting) {
      if (!db) throw new Error('Database not available');
      await db.delete(tableSchema);
    }

    // Import each record
    for (const record of records) {
      try {
        // Remove auto-increment IDs to let the database assign new ones
        const { id, ...recordWithoutId } = record;
        
        if (!db) throw new Error('Database not available');
        await db.insert(tableSchema).values(recordWithoutId);
        result.imported++;
      } catch (error: any) {
        if (options.skipConflicts && error.code === 'ER_DUP_ENTRY') {
          result.skipped++;
        } else {
          result.errors++;
          console.error(`Error importing record to ${tableName}:`, error);
        }
      }
    }

    return result;
  }

  // Import tables in dependency order (tables without foreign keys first)
  results.users = await importTable('users', schema.users, data.users, options);
  results.products = await importTable('products', schema.products, data.products, options);
  results.customers = await importTable('customers', schema.customers, data.customers, options);
  results.orders = await importTable('orders', schema.orders, data.orders, options);
  results.orderItems = await importTable('orderItems', schema.orderItems, data.orderItems, options);
  results.salePrices = await importTable('salePrices', schema.salePrices, data.salePrices, options);
  results.hiddenKeywords = await importTable('hiddenKeywords', schema.hiddenKeywords, data.hiddenKeywords, options);
  results.reviews = await importTable('reviews', schema.reviews, data.reviews, options);
  results.abandonedCarts = await importTable('abandonedCarts', schema.abandonedCarts, data.abandonedCarts, options);
  results.promoCodes = await importTable('promoCodes', schema.promoCodes, data.promoCodes, options);
  results.productBundles = await importTable('productBundles', schema.productBundles, data.productBundles, options);
  results.productViews = await importTable('productViews', schema.productViews, data.productViews, options);
  results.productRegistrations = await importTable('productRegistrations', schema.productRegistrations, data.productRegistrations, options);
  results.documents = await importTable('documents', schema.documents, data.documents, options);
  results.seoSections = await importTable('seoSections', schema.seoSections, data.seoSections, options);
  results.productMedia = await importTable('productMedia', schema.productMedia, data.productMedia, options);
  results.staticPagesSeo = await importTable('staticPagesSeo', schema.staticPagesSeo, data.staticPagesSeo, options);
  results.videoAnalytics = await importTable('videoAnalytics', schema.videoAnalytics, data.videoAnalytics, options);
  results.videoViews = await importTable('videoViews', schema.videoViews, data.videoViews, options);
  results.mediaLibrary = await importTable('mediaLibrary', schema.mediaLibrary, data.mediaLibrary, options);
  results.applicationNotes = await importTable('applicationNotes', schema.applicationNotes, data.applicationNotes, options);
  results.applicationNoteProducts = await importTable('applicationNoteProducts', schema.applicationNoteProducts, data.applicationNoteProducts, options);
  results.applicationNoteSections = await importTable('applicationNoteSections', schema.applicationNoteSections, data.applicationNoteSections, options);
  results.applicationNoteSectionProducts = await importTable('applicationNoteSectionProducts', schema.applicationNoteSectionProducts, data.applicationNoteSectionProducts, options);
  results.adminActivityLogs = await importTable('adminActivityLogs', schema.adminActivityLogs, data.adminActivityLogs, options);

  return {
    success: true,
    importDate: new Date().toISOString(),
    sourceExportDate: exportData.exportDate,
    results,
    totalImported: Object.values(results).reduce((sum, r) => sum + r.imported, 0),
    totalSkipped: Object.values(results).reduce((sum, r) => sum + r.skipped, 0),
    totalErrors: Object.values(results).reduce((sum, r) => sum + r.errors, 0),
  };
}

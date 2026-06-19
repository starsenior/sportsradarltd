import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./trpc";
import { testDatabaseConnection, getSiteSetting, updateSiteSetting } from "../db";
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const readdir = promisify(fs.readdir);
const stat = promisify(fs.stat);

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required');
  }
  return next({ ctx });
});

/**
 * Recursively calculate directory size
 */
async function getDirectorySize(dirPath: string): Promise<{ size: number; count: number }> {
  let totalSize = 0;
  let fileCount = 0;
  
  try {
    const files = await readdir(dirPath);
    
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      try {
        const stats = await stat(filePath);
        
        if (stats.isDirectory()) {
          const subResult = await getDirectorySize(filePath);
          totalSize += subResult.size;
          fileCount += subResult.count;
        } else {
          totalSize += stats.size;
          fileCount++;
        }
      } catch (error) {
        // Skip files we can't access
        continue;
      }
    }
  } catch (error) {
    // Directory doesn't exist or can't be read
    return { size: 0, count: 0 };
  }
  
  return { size: totalSize, count: fileCount };
}

export const systemRouter = router({
  health: publicProcedure
    .input(
      z.object({
        timestamp: z.number().min(0, "timestamp cannot be negative"),
      })
    )
    .query(() => ({
      ok: true,
    })),

  // Test database connection - admin only
  testDatabaseConnection: protectedProcedure
    .mutation(async ({ ctx }) => {
      // Only allow admins to test database connection
      if (ctx.user.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }
      
      return await testDatabaseConnection();
    }),

  // Get storage statistics
  getStorageStats: adminProcedure.query(async () => {
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    
    // Get sizes for different categories
    const [uploadsResult, rmaResult, backupsResult] = await Promise.all([
      getDirectorySize(uploadsDir),
      getDirectorySize(path.join(uploadsDir, 'rma')),
      getDirectorySize(path.join(uploadsDir, 'backups')),
    ]);
    
    // Calculate other files (uploads minus rma and backups)
    const otherSize = Math.max(0, uploadsResult.size - rmaResult.size - backupsResult.size);
    
    return {
      uploads: uploadsResult.size,
      uploadCount: uploadsResult.count,
      rmaImages: rmaResult.size,
      rmaImageCount: rmaResult.count,
      backups: backupsResult.size,
      backupCount: backupsResult.count,
      other: otherSize,
      totalUsed: uploadsResult.size,
    };
  }),

  // Get storage settings
  getStorageSettings: adminProcedure.query(async () => {
    const [allocatedSetting, retentionSetting] = await Promise.all([
      getSiteSetting('storage_allocated_gb'),
      getSiteSetting('image_retention_days'),
    ]);
    
    return {
      allocatedSpaceGB: allocatedSetting ? parseFloat(allocatedSetting.settingValue) : 10,
      imageRetentionDays: retentionSetting ? parseInt(retentionSetting.settingValue, 10) : 365,
    };
  }),

  // Update storage settings
  updateStorageSettings: adminProcedure
    .input(z.object({
      allocatedSpaceGB: z.number().min(1),
      imageRetentionDays: z.number().min(30),
    }))
    .mutation(async ({ input }) => {
      await Promise.all([
        updateSiteSetting(
          'storage_allocated_gb',
          input.allocatedSpaceGB.toString(),
          'Total storage space allocated for hosting (in GB)'
        ),
        updateSiteSetting(
          'image_retention_days',
          input.imageRetentionDays.toString(),
          'Number of days to retain RMA images before auto-deletion'
        ),
      ]);
      
      return { success: true };
    }),

  // Run image cleanup manually
  runImageCleanup: adminProcedure.mutation(async () => {
    const { runImageCleanup } = await import('../image-cleanup-scheduler');
    return await runImageCleanup();
  }),
});

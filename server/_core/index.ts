import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import uploadImageRouter from "../upload-image-router";
import { handleYouTubeCallback } from "../youtube-callback";
import { initializeTrackingScheduler } from '../tracking-scheduler';
import { startBackupScheduler } from '../backup-scheduler';
import { initHealthCheckScheduler } from '../health-check-scheduler';
import { startImageCleanupScheduler } from '../image-cleanup-scheduler';
import { initializeStorage } from "../storage";
import squareWebhookRouter from "../square-webhook-router";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // OAuth callback disabled - using custom authentication
  // registerOAuthRoutes(app);
  // Serve uploaded files from /public/uploads directory
  app.use("/uploads", express.static("public/uploads"));
  
  // Image upload API
  app.use("/api", uploadImageRouter);
  // YouTube OAuth callback
  app.get("/api/youtube/callback", handleYouTubeCallback);
  // Square webhook endpoint (must be before body parser for raw body access)
  app.use("/api/square", squareWebhookRouter);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  // Global error handler for Express
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[Server Error]', err);
    
    // Send error notification
    import('../error-notifications').then(({ logCriticalError }) => {
      logCriticalError('general', err.message || 'Unknown server error', err, {
        url: req.url,
        method: req.method,
        ip: req.ip,
      }).catch(console.error);
    });
    
    res.status(500).json({ error: 'Internal server error' });
  });

  server.listen(port, async () => {
    console.log(`Server running on http://localhost:${port}/`);
    
    // Initialize local file storage
    await initializeStorage();
    
    // Initialize tracking sync scheduler
    initializeTrackingScheduler();
    
    // Initialize backup scheduler (9 PM EST daily)
    startBackupScheduler();
    
    // Initialize health check scheduler (website: 5 min, APIs: 10 min)
    initHealthCheckScheduler();
    
    // Initialize image cleanup scheduler (3 AM EST daily)
    startImageCleanupScheduler();
  });
  
  // Handle uncaught exceptions
  process.on('uncaughtException', (error) => {
    console.error('[Uncaught Exception]', error);
    import('../error-notifications').then(({ logCriticalError }) => {
      logCriticalError('general', 'Uncaught exception', error).catch(console.error);
    });
  });
  
  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason: any) => {
    console.error('[Unhandled Rejection]', reason);
    import('../error-notifications').then(({ logCriticalError }) => {
      logCriticalError('general', 'Unhandled promise rejection', reason).catch(console.error);
    });
  });
}

startServer().catch(async (error) => {
  console.error('[Server Start Error]', error);
  const { logCriticalError } = await import('../error-notifications');
  await logCriticalError('general', 'Failed to start server', error);
  process.exit(1);
});

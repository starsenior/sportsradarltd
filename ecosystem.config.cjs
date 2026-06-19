/**
 * PM2 Ecosystem Configuration for Sports Radar Ltd Website
 * HostGator Snappy 4000 VPS (AlmaLinux 9, 4 vCPU, 8GB RAM)
 * 
 * Usage:
 *   pm2 start ecosystem.config.cjs
 *   pm2 start ecosystem.config.cjs --env production
 *   pm2 reload ecosystem.config.cjs
 *   pm2 stop all
 *   pm2 delete all
 */

module.exports = {
  apps: [
    {
      // Main Application
      name: 'sportsradar-web',
      script: 'dist/index.js',
      cwd: '/home/sportsradar/app',
      
      // Process Management
      instances: 2,                    // Use 2 of 4 vCPUs for web server
      exec_mode: 'cluster',            // Enable cluster mode for load balancing
      max_memory_restart: '1500M',     // Restart if memory exceeds 1.5GB
      
      // Environment
      node_args: '--max-old-space-size=2048',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      
      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/home/sportsradar/logs/pm2/error.log',
      out_file: '/home/sportsradar/logs/pm2/out.log',
      merge_logs: true,
      log_type: 'json',
      
      // Restart Behavior
      autorestart: true,
      watch: false,
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 4000,
      
      // Graceful Shutdown
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 10000,
      
      // Health Monitoring
      exp_backoff_restart_delay: 100
    },
    
    {
      // Cron Job: Review Request Emails (runs daily at 2 AM EST)
      name: 'sportsradar-cron-reviews',
      script: 'cron-review-requests.mjs',
      cwd: '/home/sportsradar/app',
      
      // Run as cron job
      cron_restart: '0 2 * * *',       // Daily at 2:00 AM
      autorestart: false,              // Don't auto-restart after completion
      
      // Environment
      env_production: {
        NODE_ENV: 'production'
      },
      
      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/home/sportsradar/logs/cron/review-requests-error.log',
      out_file: '/home/sportsradar/logs/cron/review-requests.log',
      merge_logs: true
    },
    
    {
      // Cron Job: Database Backup (runs daily at 9 PM EST)
      name: 'sportsradar-cron-backup',
      script: 'server/backup.ts',
      cwd: '/home/sportsradar/app',
      interpreter: '/usr/bin/npx',
      interpreter_args: 'tsx',
      
      // Run as cron job
      cron_restart: '0 21 * * *',      // Daily at 9:00 PM
      autorestart: false,
      
      // Environment
      env_production: {
        NODE_ENV: 'production'
      },
      
      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/home/sportsradar/logs/cron/backup-error.log',
      out_file: '/home/sportsradar/logs/cron/backup.log',
      merge_logs: true
    },
    
    {
      // Cron Job: Tracking Sync (runs every 15 min during business hours)
      name: 'sportsradar-cron-tracking',
      script: 'server/tracking-sync-cron.ts',
      cwd: '/home/sportsradar/app',
      interpreter: '/usr/bin/npx',
      interpreter_args: 'tsx',
      
      // Run every 15 minutes (PM2 will handle the schedule)
      cron_restart: '*/15 7-20 * * 1-5',  // Every 15 min, 7AM-8PM, Mon-Fri
      autorestart: false,
      
      // Environment
      env_production: {
        NODE_ENV: 'production'
      },
      
      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/home/sportsradar/logs/cron/tracking-error.log',
      out_file: '/home/sportsradar/logs/cron/tracking.log',
      merge_logs: true
    },
    
    {
      // Cron Job: Health Check (runs every 5 minutes)
      name: 'sportsradar-cron-health',
      script: 'server/health-check-scheduler.ts',
      cwd: '/home/sportsradar/app',
      interpreter: '/usr/bin/npx',
      interpreter_args: 'tsx',
      
      cron_restart: '*/5 * * * *',     // Every 5 minutes
      autorestart: false,
      
      // Environment
      env_production: {
        NODE_ENV: 'production'
      },
      
      // Logging
      error_file: '/home/sportsradar/logs/cron/health-error.log',
      out_file: '/home/sportsradar/logs/cron/health.log',
      merge_logs: true
    },
    
    {
      // Cron Job: Rental Scheduler (runs hourly)
      name: 'sportsradar-cron-rental',
      script: 'server/rentalScheduler.ts',
      cwd: '/home/sportsradar/app',
      interpreter: '/usr/bin/npx',
      interpreter_args: 'tsx',
      
      cron_restart: '0 * * * *',       // Every hour at minute 0
      autorestart: false,
      
      // Environment
      env_production: {
        NODE_ENV: 'production'
      },
      
      // Logging
      error_file: '/home/sportsradar/logs/cron/rental-error.log',
      out_file: '/home/sportsradar/logs/cron/rental.log',
      merge_logs: true
    },
    
    {
      // Cron Job: Delivery Scheduler (runs every 30 minutes)
      name: 'sportsradar-cron-delivery',
      script: 'server/delivery-scheduler.ts',
      cwd: '/home/sportsradar/app',
      interpreter: '/usr/bin/npx',
      interpreter_args: 'tsx',
      
      cron_restart: '*/30 * * * *',    // Every 30 minutes
      autorestart: false,
      
      // Environment
      env_production: {
        NODE_ENV: 'production'
      },
      
      // Logging
      error_file: '/home/sportsradar/logs/cron/delivery-error.log',
      out_file: '/home/sportsradar/logs/cron/delivery.log',
      merge_logs: true
    },
    
    {
      // Cron Job: Image Cleanup (runs daily at 3 AM)
      name: 'sportsradar-cron-cleanup',
      script: 'server/image-cleanup-scheduler.ts',
      cwd: '/home/sportsradar/app',
      interpreter: '/usr/bin/npx',
      interpreter_args: 'tsx',
      
      cron_restart: '0 3 * * *',       // Daily at 3:00 AM
      autorestart: false,
      
      // Environment
      env_production: {
        NODE_ENV: 'production'
      },
      
      // Logging
      error_file: '/home/sportsradar/logs/cron/cleanup-error.log',
      out_file: '/home/sportsradar/logs/cron/cleanup.log',
      merge_logs: true
    }
  ],
  
  // Deployment Configuration (for pm2 deploy)
  deploy: {
    production: {
      user: 'sportsradar',
      host: ['your-hostgator-ip'],
      ref: 'origin/main',
      repo: 'git@github.com:yourusername/sportsradarltd-website.git',
      path: '/home/sportsradar/app',
      'pre-deploy-local': '',
      'post-deploy': 'pnpm install && pnpm build && pm2 reload ecosystem.config.cjs --env production',
      'pre-setup': ''
    }
  }
};

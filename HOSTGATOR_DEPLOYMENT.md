# Sports Radar Ltd - HostGator Deployment Guide

This guide provides step-by-step instructions for deploying the Sports Radar Ltd website to HostGator hosting with Node.js support.

## Prerequisites

1. **HostGator VPS or Dedicated Hosting** with Node.js support
2. **SSH Access** via PuTTY or terminal
3. **MySQL Database** (or access to TiDB Cloud)
4. **Domain**: sportsradarltd.com configured to point to your HostGator server

## Server Requirements

- **Node.js**: v18.x or higher (v22.x recommended)
- **npm/pnpm**: Package manager
- **MySQL**: 8.0+ (or TiDB Cloud connection)
- **Disk Space**: At least 2GB for application and uploads
- **RAM**: Minimum 1GB recommended

## Step 1: Connect to Your Server

```bash
# Using PuTTY or terminal
ssh username@your-server-ip
```

## Step 2: Install Node.js (if not already installed)

```bash
# Install Node.js using nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 22
nvm use 22

# Verify installation
node --version  # Should show v22.x.x
npm --version
```

## Step 3: Install pnpm

```bash
npm install -g pnpm
```

## Step 4: Upload Project Files

### Option A: Using Git (Recommended)
```bash
# Clone from your repository
cd /home/username
git clone https://github.com/your-repo/sportsradarltd-website.git
cd sportsradarltd-website
```

### Option B: Using SFTP/SCP
Upload all project files to `/home/username/sportsradarltd-website/`

## Step 5: Create Environment File

Create a `.env` file in the project root:

```bash
cd /home/username/sportsradarltd-website
nano .env
```

Add the following environment variables:

```env
# Server Configuration
NODE_ENV=production
PORT=3000
BASE_URL=https://www.sportsradarltd.com

# Database Configuration
DATABASE_URL=mysql://username:password@host:port/database_name

# Authentication
JWT_SECRET=your-secure-random-string-at-least-32-characters

# Cloudflare Turnstile (for CAPTCHA)
TURNSTILE_SECRET_KEY=your-turnstile-secret-key

# UPS Shipping Integration
UPS_CLIENT_ID=your-ups-client-id
UPS_CLIENT_SECRET=your-ups-client-secret
UPS_ACCOUNT_NUMBER=your-ups-account-number

# USPS Shipping Integration
USPS_CONSUMER_KEY=your-usps-consumer-key
USPS_CONSUMER_SECRET=your-usps-consumer-secret

# Veeqo Integration (Order Management)
VEEQO_API_KEY=your-veeqo-api-key

# Square Payment Processing
SQUARE_APPLICATION_ID=your-square-app-id
SQUARE_ACCESS_TOKEN=your-square-access-token
SQUARE_WEBHOOK_SIGNATURE_KEY=your-square-webhook-key

# SMTP Email Configuration
SMTP_HOST=smtp.your-email-provider.com
SMTP_PORT=587
SMTP_USER=your-email@sportsradarltd.com
SMTP_PASSWORD=your-email-password
```

**Important**: Replace all placeholder values with your actual credentials.

## Step 6: Install Dependencies

```bash
cd /home/username/sportsradarltd-website
pnpm install
```

## Step 7: Build the Application

```bash
pnpm build
```

This creates:
- `dist/` - Compiled server code
- `client/dist/` - Built frontend assets

## Step 8: Database Setup

### If using TiDB Cloud (Current Setup):
Your database is already configured. Just ensure the `DATABASE_URL` in `.env` points to your TiDB instance.

### If using local MySQL:
```bash
# Create database
mysql -u root -p
CREATE DATABASE sportsradarltd;
CREATE USER 'sportsradar'@'localhost' IDENTIFIED BY 'your-password';
GRANT ALL PRIVILEGES ON sportsradarltd.* TO 'sportsradar'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# Run migrations
pnpm db:push
```

## Step 9: Create Upload Directories

```bash
mkdir -p public/uploads/{products,media-library,reviews,registrations,application-notes,application-sections,product-images,generated,invoices,packing-slips}
chmod -R 755 public/uploads
```

## Step 10: Start the Application

### For Testing:
```bash
pnpm start
```

### For Production (using PM2):
```bash
# Install PM2 globally
npm install -g pm2

# Start the application
pm2 start dist/index.js --name sportsradarltd

# Save PM2 configuration
pm2 save

# Set PM2 to start on boot
pm2 startup
```

## Step 11: Configure Reverse Proxy (Apache/Nginx)

### Apache Configuration
Create or edit `/etc/apache2/sites-available/sportsradarltd.conf`:

```apache
<VirtualHost *:80>
    ServerName sportsradarltd.com
    ServerAlias www.sportsradarltd.com
    
    ProxyPreserveHost On
    ProxyPass / http://localhost:3000/
    ProxyPassReverse / http://localhost:3000/
    
    # Redirect HTTP to HTTPS
    RewriteEngine On
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</VirtualHost>

<VirtualHost *:443>
    ServerName sportsradarltd.com
    ServerAlias www.sportsradarltd.com
    
    SSLEngine on
    SSLCertificateFile /path/to/certificate.crt
    SSLCertificateKeyFile /path/to/private.key
    SSLCertificateChainFile /path/to/chain.crt
    
    ProxyPreserveHost On
    ProxyPass / http://localhost:3000/
    ProxyPassReverse / http://localhost:3000/
    
    # WebSocket support
    RewriteEngine On
    RewriteCond %{HTTP:Upgrade} websocket [NC]
    RewriteCond %{HTTP:Connection} upgrade [NC]
    RewriteRule ^/?(.*) ws://localhost:3000/$1 [P,L]
</VirtualHost>
```

Enable the site and required modules:
```bash
sudo a2enmod proxy proxy_http proxy_wstunnel rewrite ssl
sudo a2ensite sportsradarltd
sudo systemctl restart apache2
```

### Nginx Configuration (Alternative)
```nginx
server {
    listen 80;
    server_name sportsradarltd.com www.sportsradarltd.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name sportsradarltd.com www.sportsradarltd.com;
    
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Serve uploaded files directly
    location /uploads {
        alias /home/username/sportsradarltd-website/public/uploads;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

## Step 12: SSL Certificate Setup

### Using Let's Encrypt (Free):
```bash
sudo apt install certbot python3-certbot-apache  # For Apache
# OR
sudo apt install certbot python3-certbot-nginx   # For Nginx

sudo certbot --apache -d sportsradarltd.com -d www.sportsradarltd.com
# OR
sudo certbot --nginx -d sportsradarltd.com -d www.sportsradarltd.com
```

## Step 13: Configure Firewall

```bash
# Allow HTTP and HTTPS
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

## Step 14: Set Up Log Rotation

Create `/etc/logrotate.d/sportsradarltd`:
```
/home/username/.pm2/logs/*.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0640 username username
}
```

## Maintenance Commands

### View Application Logs
```bash
pm2 logs sportsradarltd
```

### Restart Application
```bash
pm2 restart sportsradarltd
```

### Update Application
```bash
cd /home/username/sportsradarltd-website
git pull  # If using git
pnpm install
pnpm build
pm2 restart sportsradarltd
```

### Check Application Status
```bash
pm2 status
```

## Troubleshooting

### Application Won't Start
1. Check logs: `pm2 logs sportsradarltd`
2. Verify `.env` file exists and has correct values
3. Ensure database is accessible
4. Check port 3000 is not in use: `lsof -i :3000`

### Database Connection Issues
1. Verify `DATABASE_URL` format
2. Check database server is running
3. Ensure firewall allows database port
4. For TiDB Cloud, ensure SSL is enabled

### File Upload Issues
1. Check `public/uploads` directory exists
2. Verify write permissions: `chmod -R 755 public/uploads`
3. Check disk space: `df -h`

### SSL Certificate Issues
1. Verify certificate paths in Apache/Nginx config
2. Check certificate expiration: `certbot certificates`
3. Renew if needed: `sudo certbot renew`

## Important URLs

After deployment, your site will be available at:
- **Main Site**: https://www.sportsradarltd.com
- **Admin Panel**: https://www.sportsradarltd.com/admin
- **API Endpoints**: https://www.sportsradarltd.com/api/trpc/*

## YouTube API Configuration

The YouTube API credentials are stored in the database. After deployment:
1. Log in to the admin panel
2. Go to Settings > API Settings
3. Your YouTube credentials should already be configured
4. The redirect URI is set to: `https://www.sportsradarltd.com/api/youtube/callback`

Make sure this redirect URI is added to your Google Cloud Console OAuth 2.0 credentials.

## Support

For technical issues with the deployment, review the PM2 logs and Apache/Nginx error logs:
```bash
pm2 logs sportsradarltd
sudo tail -f /var/log/apache2/error.log  # For Apache
sudo tail -f /var/log/nginx/error.log    # For Nginx
```

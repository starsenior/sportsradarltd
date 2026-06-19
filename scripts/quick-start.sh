#!/bin/bash
# ============================================================
# Sports Radar Ltd - Quick Start Script
# ============================================================
# Run this script after uploading files to HostGator VPS
# This assumes Node.js, pnpm, PM2, and Nginx are already installed
# 
# Usage:
#   chmod +x quick-start.sh
#   ./quick-start.sh
# ============================================================

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}============================================================${NC}"
echo -e "${BLUE}Sports Radar Ltd - Quick Start${NC}"
echo -e "${BLUE}============================================================${NC}"
echo ""

# Check if .env exists
if [ ! -f ".env" ]; then
    echo -e "${RED}ERROR: .env file not found!${NC}"
    echo "Please copy .env.hostgator.example to .env and configure it first."
    echo ""
    echo "  cp .env.hostgator.example .env"
    echo "  nano .env  # Edit with your credentials"
    echo ""
    exit 1
fi

echo -e "${BLUE}[1/5]${NC} Installing dependencies..."
pnpm install --frozen-lockfile
echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

echo -e "${BLUE}[2/5]${NC} Building application..."
pnpm build
echo -e "${GREEN}✓ Application built${NC}"
echo ""

echo -e "${BLUE}[3/5]${NC} Running database migrations..."
pnpm db:push
echo -e "${GREEN}✓ Database migrations complete${NC}"
echo ""

echo -e "${BLUE}[4/5]${NC} Starting application with PM2..."
pm2 start ecosystem.config.cjs --env production
echo -e "${GREEN}✓ Application started${NC}"
echo ""

echo -e "${BLUE}[5/5]${NC} Saving PM2 process list..."
pm2 save
echo -e "${GREEN}✓ PM2 process list saved${NC}"
echo ""

echo -e "${GREEN}============================================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}============================================================${NC}"
echo ""
echo "Application Status:"
pm2 status
echo ""
echo "Useful Commands:"
echo "  pm2 logs              - View all logs"
echo "  pm2 logs sportsradar-web - View web server logs"
echo "  pm2 restart all       - Restart all processes"
echo "  pm2 stop all          - Stop all processes"
echo "  pm2 monit             - Monitor processes"
echo ""
echo "Your website should now be accessible at your domain!"
echo ""

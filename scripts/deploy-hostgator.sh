#!/bin/bash
# ============================================================
# Sports Radar Ltd - HostGator VPS Deployment Script
# ============================================================
# This script automates the deployment process for HostGator
# Snappy 4000 VPS running AlmaLinux 9
# 
# Usage:
#   chmod +x deploy-hostgator.sh
#   ./deploy-hostgator.sh
# ============================================================

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_USER="sportsradar"
APP_DIR="/home/${APP_USER}/app"
LOG_DIR="/home/${APP_USER}/logs"
NODE_VERSION="20"

# Functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
check_root() {
    if [[ $EUID -ne 0 ]]; then
        log_error "This script must be run as root (use sudo)"
        exit 1
    fi
}

# Create application user
create_user() {
    log_info "Creating application user: ${APP_USER}"
    
    if id "${APP_USER}" &>/dev/null; then
        log_warning "User ${APP_USER} already exists"
    else
        useradd -m -s /bin/bash ${APP_USER}
        log_success "User ${APP_USER} created"
    fi
}

# Install Node.js via NodeSource
install_nodejs() {
    log_info "Installing Node.js ${NODE_VERSION}.x"
    
    if command -v node &> /dev/null; then
        CURRENT_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
        if [[ "$CURRENT_VERSION" -ge "$NODE_VERSION" ]]; then
            log_warning "Node.js $(node -v) already installed"
            return
        fi
    fi
    
    # Install NodeSource repository
    curl -fsSL https://rpm.nodesource.com/setup_${NODE_VERSION}.x | bash -
    dnf install -y nodejs
    
    log_success "Node.js $(node -v) installed"
}

# Install pnpm package manager
install_pnpm() {
    log_info "Installing pnpm package manager"
    
    if command -v pnpm &> /dev/null; then
        log_warning "pnpm already installed: $(pnpm -v)"
    else
        npm install -g pnpm
        log_success "pnpm $(pnpm -v) installed"
    fi
}

# Install PM2 process manager
install_pm2() {
    log_info "Installing PM2 process manager"
    
    if command -v pm2 &> /dev/null; then
        log_warning "PM2 already installed: $(pm2 -v)"
    else
        npm install -g pm2
        log_success "PM2 $(pm2 -v) installed"
    fi
    
    # Setup PM2 startup script
    pm2 startup systemd -u ${APP_USER} --hp /home/${APP_USER}
}

# Install Nginx
install_nginx() {
    log_info "Installing Nginx"
    
    if command -v nginx &> /dev/null; then
        log_warning "Nginx already installed"
    else
        dnf install -y nginx
        systemctl enable nginx
        systemctl start nginx
        log_success "Nginx installed and started"
    fi
}

# Install Certbot for SSL
install_certbot() {
    log_info "Installing Certbot for Let's Encrypt SSL"
    
    if command -v certbot &> /dev/null; then
        log_warning "Certbot already installed"
    else
        dnf install -y certbot python3-certbot-nginx
        log_success "Certbot installed"
    fi
}

# Install MySQL client (server should be provided by HostGator)
install_mysql_client() {
    log_info "Installing MySQL client"
    
    if command -v mysql &> /dev/null; then
        log_warning "MySQL client already installed"
    else
        dnf install -y mysql
        log_success "MySQL client installed"
    fi
}

# Create directory structure
create_directories() {
    log_info "Creating directory structure"
    
    mkdir -p ${APP_DIR}
    mkdir -p ${LOG_DIR}/{pm2,nginx,cron}
    
    chown -R ${APP_USER}:${APP_USER} /home/${APP_USER}
    
    log_success "Directories created"
}

# Setup Nginx configuration
setup_nginx() {
    log_info "Setting up Nginx configuration"
    
    # Create nginx log directory
    mkdir -p ${LOG_DIR}/nginx
    chown -R ${APP_USER}:${APP_USER} ${LOG_DIR}/nginx
    
    # Copy nginx config if exists
    if [[ -f "${APP_DIR}/nginx/sportsradar.conf" ]]; then
        cp ${APP_DIR}/nginx/sportsradar.conf /etc/nginx/conf.d/
        nginx -t && systemctl reload nginx
        log_success "Nginx configuration applied"
    else
        log_warning "Nginx config not found. Please copy manually after uploading files."
    fi
}

# Setup SSL certificate
setup_ssl() {
    log_info "Setting up SSL certificate"
    
    read -p "Enter your domain name (e.g., sportsradarltd.com): " DOMAIN
    read -p "Enter your email for Let's Encrypt notifications: " EMAIL
    
    # Create webroot directory for ACME challenge
    mkdir -p /var/www/certbot
    
    # Obtain certificate
    certbot --nginx -d ${DOMAIN} -d www.${DOMAIN} --email ${EMAIL} --agree-tos --non-interactive
    
    # Setup auto-renewal
    echo "0 0,12 * * * root certbot renew --quiet" > /etc/cron.d/certbot-renew
    
    log_success "SSL certificate obtained and auto-renewal configured"
}

# Configure firewall
setup_firewall() {
    log_info "Configuring firewall"
    
    # Check if firewalld is running
    if systemctl is-active --quiet firewalld; then
        firewall-cmd --permanent --add-service=http
        firewall-cmd --permanent --add-service=https
        firewall-cmd --reload
        log_success "Firewall configured"
    else
        log_warning "Firewalld not running. Skipping firewall configuration."
    fi
}

# Install application dependencies
install_dependencies() {
    log_info "Installing application dependencies"
    
    cd ${APP_DIR}
    
    # Install dependencies as app user
    sudo -u ${APP_USER} pnpm install --frozen-lockfile
    
    log_success "Dependencies installed"
}

# Build application
build_application() {
    log_info "Building application"
    
    cd ${APP_DIR}
    
    # Build as app user
    sudo -u ${APP_USER} pnpm build
    
    log_success "Application built"
}

# Run database migrations
run_migrations() {
    log_info "Running database migrations"
    
    cd ${APP_DIR}
    
    # Run migrations as app user
    sudo -u ${APP_USER} pnpm db:push
    
    log_success "Database migrations complete"
}

# Start application with PM2
start_application() {
    log_info "Starting application with PM2"
    
    cd ${APP_DIR}
    
    # Start with PM2 as app user
    sudo -u ${APP_USER} pm2 start ecosystem.config.cjs --env production
    
    # Save PM2 process list
    sudo -u ${APP_USER} pm2 save
    
    log_success "Application started"
}

# Print status
print_status() {
    echo ""
    echo "============================================================"
    echo -e "${GREEN}Deployment Complete!${NC}"
    echo "============================================================"
    echo ""
    echo "Application Status:"
    sudo -u ${APP_USER} pm2 status
    echo ""
    echo "Nginx Status:"
    systemctl status nginx --no-pager -l | head -5
    echo ""
    echo "Next Steps:"
    echo "1. Upload your application files to ${APP_DIR}"
    echo "2. Copy .env.hostgator.example to .env and configure"
    echo "3. Run: sudo -u ${APP_USER} pnpm install"
    echo "4. Run: sudo -u ${APP_USER} pnpm build"
    echo "5. Run: sudo -u ${APP_USER} pnpm db:push"
    echo "6. Run: sudo -u ${APP_USER} pm2 start ecosystem.config.cjs --env production"
    echo ""
    echo "Useful Commands:"
    echo "  pm2 status          - Check application status"
    echo "  pm2 logs            - View application logs"
    echo "  pm2 restart all     - Restart all processes"
    echo "  nginx -t            - Test nginx configuration"
    echo "  systemctl reload nginx - Reload nginx"
    echo ""
}

# Main deployment function
main() {
    echo "============================================================"
    echo "Sports Radar Ltd - HostGator VPS Deployment"
    echo "============================================================"
    echo ""
    
    check_root
    
    log_info "Starting deployment process..."
    
    create_user
    install_nodejs
    install_pnpm
    install_pm2
    install_nginx
    install_certbot
    install_mysql_client
    create_directories
    setup_firewall
    
    echo ""
    read -p "Do you want to setup SSL certificate now? (y/n): " SETUP_SSL
    if [[ "$SETUP_SSL" =~ ^[Yy]$ ]]; then
        setup_ssl
    fi
    
    print_status
}

# Run main function
main "$@"

#!/bin/bash

# PersonalOS Server Installation Script
# Automated setup for Raspberry Pi

set -e

echo "========================================="
echo "PersonalOS Server Installation"
echo "========================================="
echo ""

# Check if running with sudo for systemd setup
if [ "$EUID" -ne 0 ]; then 
  echo "⚠️  Note: Some steps may require sudo privileges"
  echo ""
fi

# Check for Node.js
echo "🔍 Checking for Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed!"
    echo ""
    echo "Please install Node.js first:"
    echo "  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -"
    echo "  sudo apt-get install -y nodejs"
    echo ""
    exit 1
fi

NODE_VERSION=$(node --version)
echo "✅ Node.js found: $NODE_VERSION"
echo ""

# Check for npm
echo "🔍 Checking for npm..."
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed!"
    exit 1
fi

NPM_VERSION=$(npm --version)
echo "✅ npm found: $NPM_VERSION"
echo ""

# Determine installation directory
INSTALL_DIR="/home/pi/personalos-server"

# If running from git clone, use current directory
if [ -f "package.json" ] && grep -q "personalos-server" package.json; then
    echo "📁 Using current directory for installation"
    INSTALL_DIR=$(pwd)
else
    # Clone or use existing directory
    if [ -d "$INSTALL_DIR" ]; then
        echo "📁 Using existing directory: $INSTALL_DIR"
        cd "$INSTALL_DIR"
    else
        echo "📦 Directory not found. Please clone the repository first:"
        echo "  git clone https://github.com/your-org/personalos-server.git $INSTALL_DIR"
        exit 1
    fi
fi

cd "$INSTALL_DIR"
echo "📍 Working directory: $(pwd)"
echo ""

# Install dependencies
echo "📦 Installing npm dependencies..."
npm install --production
echo "✅ Dependencies installed"
echo ""

# Create data and logs directories
echo "📂 Creating data and logs directories..."
mkdir -p data
mkdir -p logs
echo "✅ Directories created"
echo ""

# Setup .env file
if [ ! -f ".env" ]; then
    echo "⚙️  Creating .env file from template..."
    if [ -f ".env.example" ]; then
        cp .env.example .env
        echo "✅ .env file created"
        echo ""
        echo "⚠️  IMPORTANT: Edit .env file with your configuration:"
        echo "   nano .env"
        echo ""
        echo "   Required settings:"
        echo "   - TELEGRAM_BOT_TOKEN (get from @BotFather)"
        echo "   - TELEGRAM_ALLOWED_USER_ID (your Telegram user ID)"
        echo "   - API_SECRET (generate a secure random string)"
        echo ""
    else
        echo "❌ .env.example not found!"
        exit 1
    fi
else
    echo "✅ .env file already exists"
    echo ""
fi

# Setup systemd service
echo "🔧 Setting up systemd service..."

if [ "$EUID" -eq 0 ] || sudo -n true 2>/dev/null; then
    # Update service file with correct paths
    SERVICE_FILE="personalos-server.service"
    
    if [ -f "$SERVICE_FILE" ]; then
        # Copy service file to systemd
        sudo cp "$SERVICE_FILE" /etc/systemd/system/
        echo "✅ Service file installed"
        
        # Reload systemd
        sudo systemctl daemon-reload
        echo "✅ systemd reloaded"
        
        # Enable service
        sudo systemctl enable personalos-server
        echo "✅ Service enabled (will start on boot)"
        
        echo ""
        echo "To start the service now:"
        echo "  sudo systemctl start personalos-server"
        echo ""
        echo "To check service status:"
        echo "  sudo systemctl status personalos-server"
        echo ""
        echo "To view logs:"
        echo "  sudo journalctl -u personalos-server -f"
        echo ""
    else
        echo "❌ Service file not found: $SERVICE_FILE"
    fi
else
    echo "⚠️  Skipping systemd setup (requires sudo)"
    echo ""
    echo "To install systemd service manually:"
    echo "  sudo cp personalos-server.service /etc/systemd/system/"
    echo "  sudo systemctl daemon-reload"
    echo "  sudo systemctl enable personalos-server"
    echo "  sudo systemctl start personalos-server"
    echo ""
fi

# Final instructions
echo "========================================="
echo "✅ Installation Complete!"
echo "========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Edit configuration:"
echo "   nano $INSTALL_DIR/.env"
echo ""
echo "2. Start the server:"
echo "   sudo systemctl start personalos-server"
echo ""
echo "3. Check health:"
echo "   curl http://localhost:3001/health"
echo ""
echo "4. View logs:"
echo "   sudo journalctl -u personalos-server -f"
echo ""
echo "For Tailscale setup:"
echo "  curl -fsSL https://tailscale.com/install.sh | sh"
echo "  sudo tailscale up"
echo ""

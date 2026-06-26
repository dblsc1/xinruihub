#!/bin/bash
# XinruiHub Backend Deploy Script for Ubuntu ECS (8.136.126.183)
# Run this on the ECS server

set -e

echo "=== XinruiHub Backend Deploy ==="

# 1. Install dependencies
echo "[1/5] Installing system packages..."
sudo apt update
sudo apt install -y python3 python3-pip python3-venv nginx certbot python3-certbot-nginx

# 2. Setup app directory
echo "[2/5] Setting up application..."
APP_DIR=/opt/xinruihub
sudo mkdir -p $APP_DIR
sudo cp server.py $APP_DIR/
sudo cp requirements.txt $APP_DIR/
sudo mkdir -p $APP_DIR/db

# Copy users.json only if it does not exist (preserve existing data)
if [ ! -f $APP_DIR/db/users.json ]; then
    sudo cp db/users.json $APP_DIR/db/
fi

cd $APP_DIR
sudo python3 -m venv venv
sudo $APP_DIR/venv/bin/pip install -r requirements.txt

# 3. Create environment file
echo "[3/5] Setting up environment..."
if [ ! -f $APP_DIR/.env ]; then
    cat << 'ENV' | sudo tee $APP_DIR/.env
XINRUI_SECRET=change-this-to-a-random-string
CLOSEAI_API_KEY=your-closeai-api-key-here
OPENROUTER_API_KEY=your-openrouter-api-key-here
ENV
    echo ">>> IMPORTANT: Edit $APP_DIR/.env with your actual API keys!"
fi

# 4. Create systemd service
echo "[4/5] Creating systemd service..."
sudo tee /etc/systemd/system/xinruihub.service << 'SERVICE'
[Unit]
Description=XinruiHub Backend API
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/xinruihub
EnvironmentFile=/opt/xinruihub/.env
ExecStart=/opt/xinruihub/venv/bin/python server.py
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
SERVICE

sudo systemctl daemon-reload
sudo systemctl enable xinruihub
sudo systemctl restart xinruihub

# 5. Setup Nginx
echo "[5/5] Configuring Nginx..."
sudo cp nginx-aimergent.conf /etc/nginx/sites-available/aimergent.cn

if [ ! -L /etc/nginx/sites-enabled/aimergent.cn ]; then
    sudo ln -s /etc/nginx/sites-available/aimergent.cn /etc/nginx/sites-enabled/
fi

# Get SSL cert (skip if already exists)
if [ ! -d /etc/letsencrypt/live/aimergent.cn ]; then
    echo "Getting SSL certificate..."
    sudo certbot --nginx -d aimergent.cn -d www.aimergent.cn --non-interactive --agree-tos -m admin@aimergent.cn
fi

sudo nginx -t && sudo systemctl reload nginx

echo ""
echo "=== Deploy Complete ==="
echo "Backend running at https://aimergent.cn/api/"
echo ""
echo "Next steps:"
echo "  1. Edit /opt/xinruihub/.env with your actual API keys"
echo "  2. sudo systemctl restart xinruihub"
echo "  3. Test: curl https://aimergent.cn/api/health"
echo "  4. Add students: see admin API endpoints"

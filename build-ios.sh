#!/bin/bash
set -e

# Auto-detect Mac's current LAN/hotspot IP and build for iOS
IP=$(ipconfig getifaddr en0 2>/dev/null \
  || ipconfig getifaddr en1 2>/dev/null \
  || ipconfig getifaddr en2 2>/dev/null \
  || ifconfig | grep -E 'inet [0-9]+\.[0-9]+\.[0-9]+\.[0-9]+' | grep -v '127\.0\.0\.1' | awk '{print $2}' | head -1)

if [ -z "$IP" ]; then
  echo "ERROR: No se pudo detectar la IP de esta Mac."
  exit 1
fi

echo "Red detectada: $IP"
echo "VITE_API_URL=http://$IP:3001" > .env.local

npm run build

# Deploy to Capacitor iOS
rm -rf ios/App/App/public/assets
mkdir -p ios/App/App/public/assets
cp -r dist/assets/. ios/App/App/public/assets/
cp dist/index.html ios/App/App/public/index.html

echo ""
echo "✓ Deploy completo → http://$IP:3001"
echo "  Abre Xcode y presiona ▶ Run"

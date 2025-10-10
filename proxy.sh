#!/bin/bash

# Simple proxy to forward HTTPS to HTTP
# This creates a temporary solution until Traefik is properly configured

# Check if socat is installed
if ! command -v socat &> /dev/null; then
    echo "Installing socat..."
    apt-get update > /dev/null 2>&1
    apt-get install -y socat > /dev/null 2>&1
fi

# Kill any existing processes on port 443
fuser -k 443/tcp 2>/dev/null || true

# Start HTTPS proxy
echo "Starting HTTPS proxy for frontend on port 443 -> 3002"
socat OPENSSL-LISTEN:443,cert=/etc/ssl/certs/ssl-cert-snakeoil.pem,key=/etc/ssl/private/ssl-cert-snakeoil.key,verify=0,fork,reuseaddr TCP:localhost:3002 &

echo "Frontend is now available at:"
echo "  http://nomina.agentesia.cloud:3002"
echo "  https://nomina.agentesia.cloud (through proxy)"
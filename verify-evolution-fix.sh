#!/bin/bash

echo "🔍 Evolution API Status Check"
echo "============================"

# Check if containers are running
echo "📦 Container Status:"
docker ps | grep evolution

echo ""
echo "🔧 Configuration Check:"
docker exec evolution-api env | grep CONFIG_SESSION_PHONE_VERSION

echo ""
echo "📋 Service Logs (last 3 lines):"
docker logs evolution-api --tail 3

echo ""
echo "🌐 Manager Interface:"
curl -s -o /dev/null -w "HTTP Status: %{http_code}\n" http://localhost:8088/manager

echo ""
echo "📄 Fetch Instances:"
curl -s -H "apikey: ${EVOLUTION_AUTH_KEY:-local-dev-key}" http://localhost:8088/instance/fetchInstances | jq . 2>/dev/null || curl -s -H "apikey: ${EVOLUTION_AUTH_KEY:-local-dev-key}" http://localhost:8088/instance/fetchInstances

echo ""
echo "🔔 Webhook (v2 get):"
curl -s -H "apikey: ${EVOLUTION_AUTH_KEY:-local-dev-key}" http://localhost:8088/v2/api/webhook/get | jq . 2>/dev/null || curl -s -H "apikey: ${EVOLUTION_AUTH_KEY:-local-dev-key}" http://localhost:8088/v2/api/webhook/get

echo ""
echo "✅ If all checks show good status, your QR code fix is working!"
echo "🌐 Access your manager at: http://localhost:8088/manager"

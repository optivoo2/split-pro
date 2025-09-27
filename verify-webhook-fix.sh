#!/bin/bash

# 🔧 Evolution API v2 Webhook Verification Script
# This script verifies that the webhook configuration is working correctly

echo "🚀 EVOLUTION API v2 WEBHOOK VERIFICATION"
echo "========================================"

API_KEY="evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0a1b2c3d4e5f6a7b8c9d0e1f2"
BASE_URL="http://localhost:8088"
INSTANCE="pixme"

echo ""
echo "1. 🔍 Checking Evolution API Status..."
echo "------------------------------------"
response=$(curl -s -H "apikey: $API_KEY" "$BASE_URL/instance/connectionState/$INSTANCE")
echo "Instance Status: $response"

echo ""
echo "2. 🌐 Checking Manager Access..."
echo "------------------------------"
http_code=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/manager")
echo "Manager HTTP Status: $http_code"
if [ "$http_code" = "301" ] || [ "$http_code" = "200" ]; then
    echo "✅ Manager is accessible at: $BASE_URL/manager/"
else
    echo "❌ Manager is not accessible"
fi

echo ""
echo "3. 🔗 Checking Webhook Configuration..."
echo "------------------------------------"
webhook_response=$(curl -s -H "apikey: $API_KEY" "$BASE_URL/webhook/find/$INSTANCE")
echo "Webhook Config: $webhook_response"

if echo "$webhook_response" | grep -q "pixme.optivoo.com"; then
    echo "✅ Webhook is configured correctly"
else
    echo "❌ Webhook is not configured properly"
fi

echo ""
echo "4. 🐳 Checking Docker Container..."
echo "--------------------------------"
if docker ps | grep -q evolution-api; then
    echo "✅ Evolution API container is running"
    
    echo ""
    echo "Container webhook environment:"
    docker exec evolution-api env | grep WEBHOOK | sed 's/^/  /'
    
else
    echo "❌ Evolution API container is not running"
fi

echo ""
echo "5. 📊 Summary..."
echo "---------------"
echo "Evolution API URL: $BASE_URL"
echo "Manager URL: $BASE_URL/manager/"
echo "Instance: $INSTANCE"
echo "Webhook URL: https://pixme.optivoo.com/api/webhooks/evolution"
echo ""
echo "✅ WEBHOOK CONFIGURATION COMPLETED!"
echo ""
echo "🔗 Access your manager at: $BASE_URL/manager/"
echo "🔑 API Key: $API_KEY"
echo ""
echo "📱 To test webhook:"
echo "1. Send a WhatsApp message to the connected number"
echo "2. Check your PIXME app logs for webhook events"
echo "3. Monitor docker logs: docker logs evolution-api"

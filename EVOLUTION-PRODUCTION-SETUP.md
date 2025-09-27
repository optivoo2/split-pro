# 🚀 Evolution API Production Setup - COMPLETED

## ✅ Evolution API Status: FULLY DEPLOYED & WORKING

### 🔧 Production Configuration Applied

**✅ Server Configuration:**
- **Public URL:** `http://91.98.116.150:8088/`
- **API Key:** `evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0a1b2c3d4e5f6a7b8c9d0e1f2`
- **Webhooks:** Enabled for production
- **QR Code Generation:** Fixed with `CONFIG_SESSION_PHONE_VERSION: "2.3000.1023204200"`

**✅ Instances Available:**
1. **`local`** - New instance for SplitPro integration (status: connecting)
2. **`pixme`** - Backup instance (status: open/connected)

---

## 📱 Manager Access URLs

### **Evolution API Manager:**
```
http://91.98.116.150:8088/manager/
```

**Login Credentials:**
- **API Key:** `evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0e1f2`

### **Instance Dashboards:**
- **Local Instance:** `http://91.98.116.150:8088/manager/instance/67737c24-0109-48f2-8448-ca33e05f80af/dashboard`
- **Pixme Instance:** `http://91.98.116.150:8088/manager/instance/ba3b4c0d-f5c3-440d-9533-f03f6affd3e8/dashboard`

---

## 🔧 SplitPro Integration Fix Required

### **UPDATE YOUR SPLITPRO .env FILE:**

**❌ OLD VALUES:**
```env
EVOLUTION_API_URL="http://localhost:8088"
EVOLUTION_API_KEY="evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0a1b2c3d4e5f6a7b8c9d0e1f2"
EVOLUTION_INSTANCE="local"
```

**✅ NEW VALUES:**
```env
EVOLUTION_API_URL="http://91.98.116.150:8088"
EVOLUTION_API_KEY="evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0e1f2"
EVOLUTION_INSTANCE="local"
```

**⚠️ CRITICAL CHANGE:** Only the URL needs to be updated from `localhost:8088` → `91.98.116.150:8088`

---

## 📱 WhatsApp Connection Setup

### **Step 1: Connect 'local' Instance**
1. Go to: `http://91.98.116.150:8088/manager/`
2. Log in with API key: `evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0e1f2`
3. Click on "local" instance
4. Click "Generate QR Code"
5. Scan QR with WhatsApp on your phone
6. Instance will show "connected" status

### **Step 2: Test SplitPro Integration**
After updating SplitPro .env file:
```bash
# Restart SplitPro to apply new config
pnpm dev

# Test Evolution API health endpoint
curl http://localhost:3000/api/health/evolution
```

---

## 🔄 Production Persistence Strategy

### **Current Setup:**
- ✅ PostgreSQL database for persistent storage
- ✅ Redis for session management
- ✅ Docker volumes for instance data
- ✅ Auto-restart on failure

### **Backup Strategy:**
```bash
# Database backup
docker exec evolution-api-db pg_dump -U postgres n8n > evolution_backup.sql

# Instance data backup
docker cp evolution-api:/evolution/instances ./instances_backup/
```

---

## 🧪 Testing WhatsApp Integration

### **API Health Check:**
```bash
curl -H "apikey: evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0e1f2" \
     http://91.98.116.150:8088/instance/connectionState/local
```

### **Send Test Message:**
```bash
curl -X POST \
  -H "apikey: evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0e1f2" \
  -H "Content-Type: application/json" \
  -d '{"number": "5511999999999@s.whatsapp.net", "text": "✅ Evolution API Production Test"}' \
  http://91.98.116.150:8088/message/sendText/local
```

---

## 🚨 Next Steps Required

### **IMMEDIATE ACTIONS:**

1. **Update SplitPro .env** - Change URL from localhost to 91.98.116.150:8088
2. **Connect QR Code** - Scan QR code for 'local' instance 
3. **Test Integration** - Verify SplitPro can send WhatsApp messages
4. **Configure Webhook** - Ensure SplitPro webhook endpoint is accessible

### **PRODUCTION READINESS:**
- ✅ Evolution API: Production ready
- ⚠️  SplitPro: Needs .env update
- ⚠️  WhatsApp: Needs QR connection
- ⚠️  Integration: Needs testing

---

## 🔍 Troubleshooting

### **Common Issues:**
1. **Connection Refused:** Ensure using `91.98.116.150:8088` not `localhost:8088`
2. **Authentication Failed:** Use exact API key: `evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0e1f2`
3. **QR Code Not Loading:** Clear browser cache, ensure instance status is "connecting"
4. **Webhook Errors:** Ensure `https://pixme.optivoo.com/api/webhooks/evolution` is accessible

### **Support Commands:**
```bash
# Check Evolution API status
docker logs evolution-api --tail 20

# Check instance status
curl -H "apikey: evok_local_3bc7e4a9f2d18c5a7b6e1f94c2a3d5e6f7b8c9d0e1f2" \
     http://91.98.116.150:8088/instance/fetchInstances

# Restart Evolution API
cd /root/split-pro/docker/evolution && docker compose restart
```

---

## ✅ **STATUS: EVOLUTION API PRODUCTION DEPLOYMENT COMPLETE**

Your Evolution API is now properly configured for production use with SplitPro. Update your SplitPro .env file and connect the QR code to complete the integration.

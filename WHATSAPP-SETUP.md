# WhatsApp Integration Setup - PIXME

## 🚀 Quick Setup

### 1. Webhook URL Configuration

Your webhook URL for Evolution API is:
```
https://pixme.optivoo.com/api/webhooks/evolution
```

### 2. Configure Webhook in Evolution API

Run this to set up the webhook (v2 preferred). Replace placeholders with your values:

```bash
curl -X POST https://YOUR-EVOLUTION-URL/v2/api/webhook/set \
  -H "apikey: YOUR-EVOLUTION-API-KEY" \
  -H "Content-Type: application/json" \
  -H "authorization: Bearer YOUR-WEBHOOK-SECRET" \
  -d '{
    "url": "https://pixme.optivoo.com/api/webhooks/evolution",
    "events": ["messages.upsert", "messages.update", "connection.update", "qrcode.updated"]
  }'
```

### 3. Environment Variables

Add to your `.env` file:

```env
# Evolution API Configuration (no secrets committed)
EVOLUTION_API_URL=https://your-evolution-url
EVOLUTION_API_KEY=your-evolution-api-key
EVOLUTION_INSTANCE=your-instance-name
EVOLUTION_WEBHOOK_SECRET=your-strong-shared-secret
EVOLUTION_API_VERSION=2
WHATSAPP_ENABLED=true
```

### 4. Database Migration

Run the migration to add WhatsApp tables:

```bash
npx prisma migrate dev --name add-whatsapp-support
```

### 5. Test Webhook

Test if the webhook is working:

```bash
# Send a test message to your WhatsApp number
# v2 send text
curl -X POST https://YOUR-EVOLUTION-URL/v2/api/message-controller/send-text \
  -H "apikey: YOUR-EVOLUTION-API-KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "to": "5511999999999",
    "text": "✅ PIXME WhatsApp integration is working!"
  }'
```

## 📱 WhatsApp Commands

Users can send these commands to the bot:

- **"saldo"** or **"balance"** - Get current balances
- **"ajuda"** or **"help"** - Get help information
- **"parar"** or **"stop"** - Opt-out of notifications

## 🔄 Integration Flow

1. **User Registration**:
   - User adds their WhatsApp number in settings
   - System sends verification code
   - User confirms to opt-in

2. **Notifications**:
   - New expense added → WhatsApp notification
   - Payment due → WhatsApp with PIX button
   - Settlement → Confirmation message

3. **PIX Integration**:
   - QR code sent as image in WhatsApp
   - Payment link as button
   - Automatic balance update on payment

## 🛠️ Troubleshooting

### Check Connection Status

```bash
curl https://YOUR-EVOLUTION-URL/instance/connectionState/YOUR-INSTANCE \
  -H "apikey: YOUR-EVOLUTION-API-KEY"
```

### View Webhook Logs

Check your application logs:
```bash
# In production
pm2 logs pixme

# In development
npm run dev
# Check console for [Evolution Webhook] messages
```

### Common Issues

1. **WhatsApp Disconnected**:
   - Check QR code: `https://YOUR-EVOLUTION-URL/instance/qrcode/YOUR-INSTANCE`
   - Rescan with WhatsApp

2. **Messages Not Sending**:
   - Verify phone number format (must be Brazilian)
   - Check connection status
   - Review failed notifications in database

3. **Webhook Not Receiving**:
   - Verify webhook URL is accessible
   - Check Evolution API webhook configuration
   - Review server logs for incoming POST requests

## 📊 Monitoring

### Database Queries

```sql
-- Check WhatsApp connection status
SELECT * FROM "WhatsAppSettings" WHERE "instanceName" = 'arthur';

-- View recent messages
SELECT * FROM "WhatsAppMessage" ORDER BY "createdAt" DESC LIMIT 10;

-- Check failed notifications
SELECT * FROM "FailedNotification" WHERE service = 'whatsapp' AND retried = false;

-- User opt-in status
SELECT u.name, uw.* 
FROM "UserWhatsApp" uw 
JOIN "User" u ON u.id = uw."userId"
WHERE uw."optIn" = true;
```

## 🔐 Security Notes

1. **API Key**: Keep Evolution API key secure; never commit secrets
2. **Webhook auth**: Set `EVOLUTION_WEBHOOK_SECRET` and require `Authorization: Bearer <secret>` on webhooks
3. **Phone Numbers**: Store encrypted in production
4. **Rate Limiting**: Implement rate limits on webhook endpoint
5. **Validation**: Always validate webhook signatures

## 📱 Business WhatsApp Setup

For production, consider:

1. **Dedicated Number**: Use a business phone number
2. **Profile Picture**: Add PIXME logo
3. **Business Name**: Set as "PIXME - Divisão de Despesas"
4. **Status**: "💰 Divida despesas com PIX"

## 🚀 Next Steps

1. ✅ Configure webhook URL in Evolution API
2. ✅ Test with a real message
3. ✅ Add WhatsApp number in user settings
4. ✅ Send test expense notification
5. ✅ Monitor logs for any issues

## 📞 Support

- Evolution API Docs: https://doc.evolution-api.com/
- PIXME Support: support@pixme.optivoo.com
- WhatsApp Business: https://business.whatsapp.com/

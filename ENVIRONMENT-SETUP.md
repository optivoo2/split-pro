# PIXME Environment Configuration Guide

This document outlines all environment variables required to run PIXME in production.

## 🔒 CRITICAL: Non-Custodial Configuration

**PIXME operates as a payment COORDINATOR, not a processor.**

### Production Requirements (NON-CUSTODIAL):
- ✅ **MERCADOPAGO_ACCESS_TOKEN**: **MUST BE UNSET** in production
- ✅ **MERCADOPAGO_PUBLIC_KEY**: **MUST BE UNSET** in production  
- ✅ All payments go **DIRECT** from payer to receiver via static PIX
- ✅ PIXME **NEVER touches the money**
- ✅ WhatsApp notifications work via Evolution API

### Development Only (CUSTODIAL WARNING):
- ⚠️ Mercado Pago tokens may be set for testing
- ⚠️ Payments in dev mode go through PIXME's MP account
- ⚠️ **NEVER use real money in development mode**

---

## Required Environment Variables

### Database Configuration
```bash
DATABASE_URL="postgresql://username:password@host:port/database"
```

### Authentication (NextAuth.js)
```bash
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="https://pixme.optivoo.com"
```

### PIX Integration (NON-CUSTODIAL)
```bash
# 🔒 PRODUCTION: LEAVE THESE UNSET FOR NON-CUSTODIAL MODE
# MERCADOPAGO_ACCESS_TOKEN=""  # UNSET - Static PIX only
# MERCADOPAGO_PUBLIC_KEY=""    # UNSET - Static PIX only

# 🚧 DEVELOPMENT ONLY: For testing MP integration
# MERCADOPAGO_ACCESS_TOKEN="TEST-your-access-token"
# MERCADOPAGO_PUBLIC_KEY="TEST-your-public-key"
```

**🔒 CRITICAL - Non-Custodial Model**: 
- **Production**: Leave Mercado Pago tokens **UNSET** to ensure non-custodial operation
- **Result**: All payments use static PIX codes that go **DIRECT** to receiver
- **Security**: PIXME never receives or processes money
- **Development**: MP tokens may be set for testing (webhook disabled in production)

### WhatsApp Integration (Evolution API)
```bash
EVOLUTION_API_URL="https://evolutionapi.optivoo.com"
EVOLUTION_API_KEY="your-evolution-api-key"
EVOLUTION_INSTANCE="arthur"
WHATSAPP_ENABLED="true"
```

**Important**:
- Evolution API instance must be created and configured
- Webhook URL should be: `https://pixme.optivoo.com/api/webhooks/evolution`
- Instance name should match EVOLUTION_INSTANCE value

## Optional Environment Variables

### Email Configuration (SMTP)
Use Resend SMTP with your verified domain (optivoo.com):
```bash
FROM_EMAIL="noreply@optivoo.com"
EMAIL_SERVER_HOST="smtp.resend.com"
EMAIL_SERVER_PORT="465"
EMAIL_SERVER_USER="resend"
EMAIL_SERVER_PASSWORD="<your-resend-api-key>"
RESEND_API_KEY="<your-resend-api-key>" # HTTP API, used by default for emails
```
Run a connectivity check locally:
```bash
pnpm smtp:verify you@optivoo.com
```

### OAuth Providers
```bash
# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Generic OIDC Provider
OIDC_NAME="your-provider-name"
OIDC_CLIENT_ID="your-oidc-client-id"
OIDC_CLIENT_SECRET="your-oidc-client-secret"
OIDC_WELL_KNOWN_URL="https://your-provider.com/.well-known/openid-configuration"
```

### File Storage (S3 Compatible)
```bash
R2_ACCESS_KEY="your-r2-access-key"
R2_SECRET_KEY="your-r2-secret-key"
R2_BUCKET="pixme"
# Cloudflare R2 S3 endpoint (use your account ID)
# Example: https://<accountid>.r2.cloudflarestorage.com
R2_URL="https://xxxxxxxxxxxx.r2.cloudflarestorage.com"

# Public base URL for reading receipts in the browser.
# Example (Public Bucket): https://pub-<accountid>.r2.dev/<bucket>
# Example (Custom domain): https://assets.yourdomain.com
R2_PUBLIC_URL="https://pub-xxxxxxxxxxxx.r2.dev/pixme"
```

#### Cloudflare R2: step‑by‑step
- Create a bucket (e.g., `pixme`).
- Create an Access Key (S3 API) and note Access Key ID + Secret.
- Set `R2_URL` to your S3 endpoint: `https://<accountid>.r2.cloudflarestorage.com`.
- Enable public access for reads:
  - Use Public Buckets and copy the base URL (`https://pub-<accountid>.r2.dev/<bucket>`) OR
  - Set up a custom domain via Cloudflare and point it to the bucket. Use that as `R2_PUBLIC_URL`.
- Configure CORS on the bucket to allow browser uploads with presigned URLs:

  Allowed origins: your app domains (e.g., `https://pixme.optivoo.com`, `http://localhost:3000`)
  Allowed methods: `PUT`
  Allowed headers: `Content-Type`

  This is required because uploads happen directly from the browser to R2.

#### Verify configuration
- Backend: `isStorageConfigured()` returns true when `R2_URL`, `R2_ACCESS_KEY`, `R2_SECRET_KEY`, and `R2_BUCKET` are set.
- Uploads: on the Add Expense page, select a file; the app requests a presigned URL and uploads with `PUT` including `Content-Type`.
- Reads: expense details render the receipt image using `R2_PUBLIC_URL/<fileKey>`.

### Push Notifications
```bash
WEB_PUSH_EMAIL="mailto:admin@pixme.optivoo.com"
WEB_PUSH_PRIVATE_KEY="your-web-push-private-key"
WEB_PUSH_PUBLIC_KEY="your-web-push-public-key"
```

Generate keys with: `npx web-push generate-vapid-keys --json`

### Application Settings
```bash
DEFAULT_HOMEPAGE="/balances"
ENABLE_SENDING_INVITES="true"
DISABLE_EMAIL_SIGNUP="false"
INVITE_ONLY="false"
```

### Feedback & Monitoring
```bash
FEEDBACK_EMAIL="feedback@pixme.optivoo.com"
DISCORD_WEBHOOK_URL="your-discord-webhook-for-errors"
```

## Deployment Checklist

### Before Deployment (NON-CUSTODIAL)
- [ ] Database is created and accessible
- [ ] All required environment variables are set
- [ ] **CRITICAL**: `MERCADOPAGO_ACCESS_TOKEN` is **UNSET** (non-custodial mode)
- [ ] **CRITICAL**: `MERCADOPAGO_PUBLIC_KEY` is **UNSET** (non-custodial mode)
- [ ] Evolution API instance is running and configured
- [ ] SSL certificates are configured for HTTPS

### After Deployment (VALIDATION)
- [ ] **CRITICAL**: Test static PIX generation (no Mercado Pago)
- [ ] **CRITICAL**: Verify payments go DIRECT to receiver (not PIXME)
- [ ] **CRITICAL**: Confirm disclaimers appear before payment
- [ ] Test WhatsApp message sending
- [ ] Check database migrations are applied
- [ ] Test user registration and authentication
- [ ] Verify webhook endpoints return proper responses

## Security Notes

1. **Never commit environment variables to version control**
2. **Use strong, unique secrets for production**
3. **Regularly rotate API keys and secrets**
4. **Ensure webhook endpoints use HTTPS**
5. **Validate all webhook payloads**

## Troubleshooting

### PIX Payments Not Working
- Check MERCADOPAGO_ACCESS_TOKEN is valid
- Verify webhook URL is reachable from Mercado Pago
- Check webhook endpoint logs

### WhatsApp Not Sending
- Verify Evolution API instance is connected
- Check EVOLUTION_API_KEY is correct
- Ensure webhook URL is configured in Evolution API
- Check Evolution API logs

### Database Connection Issues
- Verify DATABASE_URL format and credentials
- Check database server accessibility
- Ensure database exists and migrations are applied

## Environment File Example

Create a `.env` file in the project root:

```bash
# Copy from .env.example and fill in your values
cp .env.example .env
```

Then edit `.env` with your actual values.

## Evolution API (WhatsApp) — Local Isolated Instance

To run an isolated Evolution API locally (for WhatsApp integration), a ready compose stack is included.

1) Start the stack

```
docker compose -f docker/evolution/compose.yml up -d
```

This starts:
- Postgres (evolution-api-db)
- Redis (evolution-api-redis)
- Evolution API (evolution-api) listening on http://localhost:8088

Auth key defaults to `local-dev-key`. Override via env var:

```
EVOLUTION_AUTH_KEY=your-strong-key docker compose -f docker/evolution/compose.yml up -d
```

2) Configure the app to talk to the local instance

Set these in `.env` (or your shell):

```
WHATSAPP_ENABLED=true
EVOLUTION_API_VERSION=2
EVOLUTION_API_URL=http://localhost:8088
EVOLUTION_API_KEY=local-dev-key   # or your override
EVOLUTION_INSTANCE=local          # choose any instance name you will create
```

3) Create and connect a WhatsApp instance

Visit http://localhost:8088 and create an instance (e.g., name `local`). Scan the QR code with WhatsApp to connect. Alternatively, use the API endpoints provided by the server UI.

4) (Optional) Webhook back to this app

If your Next.js app runs on the host machine at http://localhost:3000, set:

```
WEBHOOK_GLOBAL_ENABLED=true
WEBHOOK_GLOBAL_URL=http://host.docker.internal:3000/api/webhooks/evolution
```

in the evolution container (edit docker/evolution/compose.yml and restart), so button replies and message events arrive at this app.

5) Troubleshooting

- Mixed buttons (URL + reply) are not supported by v1 endpoints; our integration splits them automatically when falling back to v1.
- If v2 endpoints are not exposed by your Evolution build, the client automatically falls back to v1.
- Ensure the instance state is `open` before sending messages.
H2 Troubleshooting

### PIX Payments Not Working
- Check MERCADOPAGO_ACCESS_TOKEN is valid
- Verify webhook URL is reachable from Mercado Pago
- Check webhook endpoint logs

### WhatsApp Not Sending
- Verify Evolution API instance is connected
- Check EVOLUTION_API_KEY is correct
- Ensure webhook URL is configured in Evolution API
- Check Evolution API logs

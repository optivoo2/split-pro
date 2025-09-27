# 🔍 Authentication Options Research - PIXME SaaS

**Research Date**: September 26, 2025  
**Research Method**: Brave Search + Context7 MCP  
**Requirement**: Enable users to login/logout with minimal code changes

---

## 🎯 **3 RECOMMENDED OPTIONS (RANKED BY SIMPLICITY)**

### **🥇 OPTION 1: Resend (RECOMMENDED)**

**Source**: [Resend NextAuth Integration](https://resend.com/docs/send-with-nextauth-smtp)

**✅ Why It's Best:**
- **Free Tier**: 3,000 emails/month, 100 emails/day
- **NextAuth Ready**: Built specifically for NextAuth integration
- **Minimal Changes**: Only need to update 4 environment variables
- **Professional**: Used by major companies, high deliverability

**🔧 Setup (5 minutes):**
```env
EMAIL_SERVER_HOST=smtp.resend.com
EMAIL_SERVER_PORT=465
EMAIL_SERVER_USER=resend
EMAIL_SERVER_PASSWORD=YOUR_RESEND_API_KEY
EMAIL_FROM=onboarding@yourdomain.com
```

**📋 Steps:**
1. Sign up at resend.com (free)
2. Get API key from dashboard
3. Replace 4 variables in .env
4. Users can login immediately

**🎯 Automation Script:**
```bash
# Auto-setup script
curl -X POST https://api.resend.com/domains \
  -H "Authorization: Bearer $RESEND_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name": "pixme.optivoo.com"}'
```

---

### **🥈 OPTION 2: Brevo (Sendinblue)**

**Source**: [Brevo Free SMTP](https://www.brevo.com/free-smtp-server/)

**✅ Advantages:**
- **Free Tier**: 300 emails/day (generous for auth)
- **Established**: Trusted by 500k+ businesses
- **Easy Setup**: Standard SMTP configuration
- **EU-Based**: Good for privacy compliance

**🔧 Setup (10 minutes):**
```env
EMAIL_SERVER_HOST=smtp-relay.brevo.com
EMAIL_SERVER_PORT=587
EMAIL_SERVER_USER=your-email@domain.com
EMAIL_SERVER_PASSWORD=YOUR_BREVO_SMTP_KEY
EMAIL_FROM=noreply@pixme.com
```

**📋 Steps:**
1. Sign up at brevo.com
2. Generate SMTP key in settings
3. Update .env variables
4. Test email sending

**🎯 Automation:**
- Dashboard API for automated setup
- 300 emails/day = ~10 users/day can register

---

### **🥉 OPTION 3: SMTP2GO**

**Source**: [SMTP2GO Free Plan](https://support.smtp2go.com/hc/en-gb/articles/223087947-Free-Plan)

**✅ Benefits:**
- **Free Tier**: 1,000 emails/month, 200/day
- **Developer Focused**: Built for applications
- **Multiple Ports**: Flexible configuration
- **API Integration**: RESTful API available

**🔧 Setup (15 minutes):**
```env
EMAIL_SERVER_HOST=mail.smtp2go.com
EMAIL_SERVER_PORT=587
EMAIL_SERVER_USER=your-smtp-username
EMAIL_SERVER_PASSWORD=your-smtp-password
EMAIL_FROM=auth@pixme.com
```

**📋 Steps:**
1. Register at smtp2go.com
2. Create SMTP user in dashboard
3. Configure credentials
4. Verify domain (optional but recommended)

---

## 🤖 **AUTOMATION SCRIPT OPTION**

### **Development Bypass Script (No Service Needed)**

**🎯 For Testing/Development Only:**

```bash
#!/bin/bash
# auto-login.sh - Creates instant login for development

USER_EMAIL="$1"
if [ -z "$USER_EMAIL" ]; then
  echo "Usage: ./auto-login.sh user@example.com"
  exit 1
fi

echo "🔧 Creating instant login for $USER_EMAIL..."

# Generate session token
SESSION_TOKEN=$(openssl rand -hex 32)

# Create user if not exists
docker exec splitpro-db psql -U splitpro -d splitpro -c "
INSERT INTO \"User\" (name, email, \"emailVerified\", currency) 
VALUES ('User', '$USER_EMAIL', NOW(), 'BRL')
ON CONFLICT (email) DO NOTHING;"

# Get user ID
USER_ID=$(docker exec splitpro-db psql -U splitpro -d splitpro -t -c "SELECT id FROM \"User\" WHERE email = '$USER_EMAIL';" | xargs)

# Create session
docker exec splitpro-db psql -U splitpro -d splitpro -c "
INSERT INTO \"Session\" (id, \"sessionToken\", \"userId\", expires) 
VALUES (gen_random_uuid(), '$SESSION_TOKEN', $USER_ID, NOW() + INTERVAL '30 days');"

echo "✅ Login created!"
echo "🔗 Add cookie: next-auth.session-token=$SESSION_TOKEN"
echo "🌍 Then go to: http://91.98.116.150:3000"
```

**Usage**: `./auto-login.sh any-email@domain.com`

---

## 💰 **COST COMPARISON**

| Service | Free Emails/Month | Free Emails/Day | Setup Time | Code Changes |
|---------|-------------------|-----------------|------------|--------------|
| **Resend** | 3,000 | 100 | 5 min | None |
| **Brevo** | 9,000 | 300 | 10 min | None |
| **SMTP2GO** | 1,000 | 200 | 15 min | None |
| **Script Bypass** | Unlimited | Unlimited | 2 min | None |

---

## 🎯 **RECOMMENDATION SUMMARY**

### **For Production SaaS**: 
**Resend** - Built for developers, NextAuth-ready, excellent free tier

### **For Development/Testing**: 
**Automation Script** - Instant user creation, no external dependencies

### **For High Volume**: 
**Brevo** - 300 emails/day, very generous free tier

---

## 🔧 **IMPLEMENTATION PRIORITY**

1. **Immediate**: Use automation script for current testing
2. **Production**: Set up Resend (5 minutes, no code changes)
3. **Scale**: Monitor usage, upgrade if needed

**All options require ZERO code changes** - only environment variable updates.

---

*Research Sources: [Resend Docs](https://resend.com/docs/send-with-nextauth-smtp), [Brevo SMTP](https://www.brevo.com/free-smtp-server/), [SMTP2GO](https://support.smtp2go.com/hc/en-gb/articles/223087947-Free-Plan)*

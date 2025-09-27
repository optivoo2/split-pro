#!/bin/bash

# 🚀 PIXME Auto-Login Script
# Creates instant login for any user - perfect for testing and development

USER_EMAIL="$1"
USER_NAME="${2:-Test User}"

if [ -z "$USER_EMAIL" ]; then
  echo "📧 Usage: ./auto-login.sh user@example.com [\"User Name\"]"
  echo ""
  echo "Examples:"
  echo "  ./auto-login.sh admin@pixme.com \"Admin User\""
  echo "  ./auto-login.sh test@example.com"
  echo ""
  exit 1
fi

echo "🔧 Creating instant login for: $USER_EMAIL"
echo "👤 Name: $USER_NAME"
echo ""

# Generate secure session token
SESSION_TOKEN=$(openssl rand -hex 32)

echo "1. Creating/updating user in database..."
# Create user if not exists (with all required fields)
docker exec splitpro-db psql -U splitpro -d splitpro -c "
INSERT INTO \"User\" (name, email, \"emailVerified\", currency, \"preferredLanguage\", plan, \"onboardingCompleted\") 
VALUES ('$USER_NAME', '$USER_EMAIL', NOW(), 'BRL', 'pt', 'beta-free', true)
ON CONFLICT (email) DO UPDATE SET 
  \"emailVerified\" = NOW(),
  \"onboardingCompleted\" = true,
  plan = 'beta-free';" > /dev/null

echo "✅ User created/updated"

echo "2. Getting user ID..."
# Get user ID
USER_ID=$(docker exec splitpro-db psql -U splitpro -d splitpro -t -c "SELECT id FROM \"User\" WHERE email = '$USER_EMAIL';" | xargs)

if [ -z "$USER_ID" ]; then
  echo "❌ Failed to create user"
  exit 1
fi

echo "✅ User ID: $USER_ID"

echo "3. Creating session..."
# Delete any existing sessions for this user
docker exec splitpro-db psql -U splitpro -d splitpro -c "DELETE FROM \"Session\" WHERE \"userId\" = $USER_ID;" > /dev/null

# Create new session
docker exec splitpro-db psql -U splitpro -d splitpro -c "
INSERT INTO \"Session\" (id, \"sessionToken\", \"userId\", expires) 
VALUES (gen_random_uuid(), '$SESSION_TOKEN', $USER_ID, NOW() + INTERVAL '30 days');" > /dev/null

echo "✅ Session created (valid for 30 days)"
echo ""

echo "🎉 LOGIN READY!"
echo "=============="
echo ""
echo "📱 METHOD 1 - Browser Cookie (Easiest):"
echo "1. Go to: http://91.98.116.150:3000"
echo "2. Open DevTools (F12) → Application → Cookies"
echo "3. Add cookie:"
echo "   Name: next-auth.session-token"
echo "   Value: $SESSION_TOKEN"
echo "   Domain: 91.98.116.150"
echo "   Path: /"
echo "4. Refresh page → Logged in!"
echo ""

echo "📱 METHOD 2 - Direct URL:"
echo "Copy this and paste in browser:"
echo "javascript:document.cookie='next-auth.session-token=$SESSION_TOKEN;domain=91.98.116.150;path=/';location.reload();"
echo ""

echo "👤 You'll be logged in as:"
echo "   Name: $USER_NAME"
echo "   Email: $USER_EMAIL"
echo "   Plan: beta-free"
echo "   Currency: BRL"
echo ""

echo "🎯 Perfect for testing all PIXME features!"
echo ""
echo "💡 To create more users, run:"
echo "   ./auto-login.sh another@email.com \"Another User\""

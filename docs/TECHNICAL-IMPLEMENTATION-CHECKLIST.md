# 🔧 Technical Implementation Checklist
**Actionable tasks for PIXME SaaS MVP**

## ✅ Immediate Fixes (Day 1)

### Localization Issues
- [ ] Replace all PT-PT with PT-BR in `/public/locales/pt/`
- [ ] Fix "gratuito" mixed language on homepage
- [ ] Update `src/pages/home.tsx` hero text
- [ ] Remove language picker from Account page
- [ ] Set `defaultLocale: 'pt-BR'` in i18n config

### Critical Bug Fixes
- [ ] Fix serialization error in expenses (already done ✅)
- [ ] Move test files out of pages directory (already done ✅)
- [ ] Add null checks for R2_PUBLIC_URL
- [ ] Fix onboarding flow error handling

---

## 📱 WhatsApp Integration Tasks

### Backend Changes
```typescript
// src/server/api/routers/group.ts
- [ ] Add `inviteViaWhatsApp()` mutation
- [ ] Collect phone numbers in `addMembers()`
- [ ] Generate invite deeplinks

// src/server/api/services/whatsAppService.v2.ts
- [ ] Create template: GROUP_INVITE
- [ ] Create template: EXPENSE_ADDED
- [ ] Create template: PAYMENT_REMINDER
- [ ] Create template: RECURRING_EXECUTED
```

### Frontend Changes
```typescript
// src/components/group/AddMembers.tsx
- [ ] Add phone number input field
- [ ] Toggle email/WhatsApp mode
- [ ] Phone number validation (libphonenumber-js)

// src/components/Onboarding/OnboardingChat.tsx
- [ ] Make WhatsApp primary, email secondary
- [ ] Add country code selector
- [ ] Show WhatsApp connection status
```

---

## 🔄 Recurring Expenses Implementation

### Database Migration
```sql
-- prisma/migrations/add_recurring_expenses.sql
CREATE TABLE "RecurringExpense" (
    "id" TEXT NOT NULL,
    "groupId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BRL',
    "splitType" "SplitType" NOT NULL DEFAULT 'EQUAL',
    "frequency" TEXT NOT NULL, -- DAILY, WEEKLY, MONTHLY, YEARLY
    "dayOfMonth" INTEGER,
    "dayOfWeek" INTEGER,
    "nextRun" TIMESTAMP NOT NULL,
    "lastRun" TIMESTAMP,
    "isActive" BOOLEAN DEFAULT true,
    "createdById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "RecurringExpense_pkey" PRIMARY KEY ("id")
);
```

### Worker Service
```typescript
// worker/recurring.ts
- [ ] Create daily cron job
- [ ] Query due recurring expenses
- [ ] Generate actual expenses
- [ ] Update balances
- [ ] Send WhatsApp notifications
- [ ] Handle failures gracefully
```

### UI Components
```typescript
// src/components/AddExpense/RecurringOptions.tsx
- [ ] Frequency selector (Monthly/Weekly)
- [ ] Day picker (1-31 or Mon-Sun)
- [ ] End date (optional)
- [ ] Preview next 3 occurrences

// src/pages/groups/[groupId]/recurring.tsx
- [ ] List all recurring expenses
- [ ] Pause/Resume/Delete actions
- [ ] Edit recurring parameters
- [ ] Show execution history
```

---

## 📱 Mobile-First UI Tasks

### Navigation
```typescript
// src/components/Layout/BottomNav.tsx
- [ ] Create bottom navigation component
- [ ] Icons: Balances, Groups, Add(+), Activity, Account
- [ ] Active state styling
- [ ] Badge for notifications

// src/components/Layout/MainLayout.tsx
- [ ] Detect mobile vs desktop
- [ ] Show BottomNav on mobile
- [ ] Hide sidebar on mobile
```

### Floating Action Button
```typescript
// src/components/ui/FAB.tsx
- [ ] Position: bottom-right, 16px margin
- [ ] Primary action: Add Expense
- [ ] Secondary actions on long press
- [ ] Animate on scroll
```

### Mobile Optimizations
- [ ] Touch targets minimum 44px
- [ ] Increase font sizes on mobile
- [ ] Remove hover states on touch
- [ ] Add pull-to-refresh
- [ ] Implement swipe gestures

---

## 🎯 Onboarding Improvements

### Progress Indicator
```typescript
// src/components/Onboarding/ProgressBar.tsx
- [ ] Show steps 1-5
- [ ] Highlight current step
- [ ] Allow going back
- [ ] Show time estimate (2 min)
```

### Smart Defaults
- [ ] Pre-select BRL currency
- [ ] Suggest common group names
- [ ] Auto-detect phone country code
- [ ] Skip PIX if not in Brazil

### First-Use Tooltips
```typescript
// Using react-joyride
- [ ] "Tap here to add your first expense"
- [ ] "Swipe left to see more options"
- [ ] "Long press to settle up"
```

---

## 👨‍💼 Admin Dashboard

### Schema Updates
```prisma
model User {
  // ... existing fields
  role String @default("user") // "user" | "admin" | "super_admin"
}
```

### Admin Routes
```typescript
// src/pages/admin/index.tsx
- [ ] Require admin role
- [ ] Show key metrics
- [ ] User growth chart
- [ ] Active groups count
- [ ] Daily expenses volume

// src/pages/admin/users.tsx
- [ ] User list with search
- [ ] User details modal
- [ ] Suspend/Activate actions
- [ ] Reset password link

// src/pages/admin/monitoring.tsx
- [ ] WhatsApp queue status
- [ ] Failed notifications
- [ ] Error logs
- [ ] Performance metrics
```

---

## 🔐 Security & Performance

### Security Hardening
- [ ] Add rate limiting to tRPC procedures
- [ ] Implement CSRF protection
- [ ] Add Content Security Policy headers
- [ ] Sanitize all user inputs
- [ ] Implement proper session management

### Performance Optimization
- [ ] Add database indexes for common queries
- [ ] Implement Redis caching
- [ ] Optimize images with next/image
- [ ] Lazy load components
- [ ] Implement virtual scrolling for lists

### Monitoring Setup
```typescript
// src/instrumentation.ts
- [ ] Add Sentry error tracking
- [ ] Add performance monitoring
- [ ] Custom error boundaries
- [ ] User session replay
```

---

## 🧪 Testing Requirements

### Critical User Paths
- [ ] Sign up with WhatsApp
- [ ] Create first group
- [ ] Add first expense
- [ ] Invite friend via WhatsApp
- [ ] Settle balance with PIX
- [ ] Create recurring expense

### Test Coverage Goals
```yaml
Unit Tests: 70%+ coverage
- tRPC routers
- Utility functions
- React components

E2E Tests: Critical paths
- Onboarding flow
- Expense creation
- Payment flow

Integration Tests:
- WhatsApp API
- Database operations
- Authentication
```

---

## 🚀 Deployment Checklist

### Environment Setup
```bash
# Production .env
- [ ] DATABASE_URL (Supabase)
- [ ] NEXTAUTH_URL (https://pixme.com.br)
- [ ] EVOLUTION_API_URL
- [ ] GOOGLE_CLIENT_ID & SECRET
- [ ] MERCADOPAGO tokens
- [ ] Monitoring keys
```

### Pre-Launch
- [ ] Domain setup (pixme.com.br)
- [ ] SSL certificates
- [ ] CDN configuration
- [ ] Database migrations
- [ ] Seed data for demo
- [ ] Load testing (100 concurrent users)

### Launch Day
- [ ] Enable monitoring
- [ ] Check all integrations
- [ ] Test payment flow
- [ ] Verify WhatsApp templates
- [ ] Support team ready
- [ ] Backup system verified

---

## 📅 Daily Standup Questions

1. **What did you complete yesterday?**
2. **What will you work on today?**
3. **Are there any blockers?**
4. **Any discoveries that affect the roadmap?**

---

## 🎉 Definition of Done

A feature is DONE when:
- [ ] Code reviewed and approved
- [ ] Unit tests written and passing
- [ ] Manually tested on mobile
- [ ] Portuguese translations added
- [ ] Documentation updated
- [ ] No console errors
- [ ] Performance acceptable on 3G
- [ ] Deployed to staging
- [ ] Product owner approved

---

**Last Updated**: December 2024  
**Team**: PIXME Development

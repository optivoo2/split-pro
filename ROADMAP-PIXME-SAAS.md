# 🚀 PIXME SaaS Roadmap
**From MVP to Production-Ready Brazilian Expense Splitting Platform**

## 📋 Executive Summary

PIXME evolves from an open-source Splitwise clone to a Brazil-focused SaaS platform leveraging WhatsApp as primary communication channel, PIX for instant payments, and mobile-first design.

**Core Value Proposition**: 
- 🇧🇷 **Brazil-First**: PIX + WhatsApp native integration
- 📱 **Mobile-First**: PWA optimized for mobile use
- 💬 **WhatsApp-Centric**: No email required for most users
- 🔄 **Recurring Expenses**: Automate monthly bills
- 💰 **Non-Custodial**: We never hold user funds

---

## 🎯 Phase 1: MVP Essentials (4-6 weeks)

### 1.1 WhatsApp-First Communication ✅ Priority: CRITICAL
**What**: Replace email with WhatsApp for all notifications
**Why**: 98% of Brazilians use WhatsApp daily

| Task | Effort | Using Existing |
|------|--------|----------------|
| Adicionar membros por WhatsApp (número BR) com opt‑in duplo | 3d | `UserWhatsApp`, webhook Evolution |
| Busca de contatos (grupos passados, WA cadastrados, e‑mails convidados) | 2d | Novas queries tRPC |
| Notificar ao adicionar membro (WA/e‑mail/link) | 2d | `notificationService` |
| Gerar deep links (convites) | 1d | `publicId` do grupo |
| Templates de mensagens Evolution (v2 fallback v1) | 2d | `whatsAppService.v2` |
| Fallback para e‑mail (quando habilitado) | 2d | `ENABLE_SENDING_INVITES` |
| Rate limiting e validação BR | 1d | Middleware/edge tRPC |
| Enforce `EVOLUTION_WEBHOOK_SECRET` em produção | 0.5d | Admin setup endpoint |

**Potential Issues**:
- ⚠️ Evolution API stability - need monitoring
- ⚠️ WhatsApp Business approval for templates
- ⚠️ Phone number validation complexity

### 1.1.1 Papéis e Permissões (Admin) ✅
**What**: Garantir governança de grupos
**Why**: Fluxos de gestão consistentes

| Task | Effort | Details |
|------|--------|---------|
| Admin do grupo pode: renomear, adicionar/remover membros (sem saldos), arquivar, simplificar dívidas, recalcular saldos, confirmar PIX | 1d | Revisão de telas/rotas |
| Convidados são membros padrão (não admin) | 0.5d | Regras/Copy |
| Usuários podem criar seus próprios grupos e tornam‑se Admin desses grupos | 0.5d | Documentação/Copy |

### 1.2 Recurring Expenses Engine 🔄 Priority: HIGH
**What**: Auto-generate monthly expenses (rent, utilities, subscriptions)
**Why**: 60% of shared expenses are recurring

```typescript
// New Schema
model RecurringExpense {
  id          String @id
  groupId     Int
  name        String // "Aluguel"
  amount      BigInt
  splitType   SplitType
  frequency   Frequency // MONTHLY, WEEKLY
  dayOfMonth  Int // 1-31
  nextRun     DateTime
  isActive    Boolean
}
```

| Task | Effort | Using Existing |
|------|--------|----------------|
| Database schema for recurring expenses | 1d | Prisma migrations |
| Worker service (cron job) | 2d | Existing worker/ folder |
| UI for creating recurring expenses | 3d | AddExpense components |
| Dashboard to manage recurring | 2d | New page |
| WhatsApp notification on execution | 1d | Evolution API |

**Potential Issues**:
- ⚠️ Timezone handling for global users
- ⚠️ Failed recurring expense recovery
- ⚠️ Month-end date handling (31st on Feb?)

### 1.3 Mobile-First UI/UX Overhaul 📱 Priority: HIGH
**What**: Optimize for mobile usage patterns
**Why**: 85% of users access via mobile

| Task | Effort | Using Existing |
|------|--------|----------------|
| Bottom navigation bar (iOS/Android style) | 2d | Tailwind CSS |
| Floating Action Button for "Add Expense" | 1d | ShadcnUI |
| Swipe gestures for actions | 3d | React Touch libs |
| Progressive disclosure in forms | 2d | Existing forms |
| Voice input for expense description | 2d | Web Speech API |
| Haptic feedback on actions | 1d | Vibration API |

### 1.6 Consistência de Exibição (Nomes e Moeda) ✅ Priority: HIGH
**What**: Eliminar inconsistências visuais
**Why**: Clareza e confiança

| Task | Effort | Using Existing |
|------|--------|----------------|
| Fallback de nomes com `displayName` em todas as telas | 1d | `useTranslationWithUtils` |
| BRL com símbolo “R$” usando `formatCurrency` | 1d | `src/utils/numbers.ts` |

**Potential Issues**:
- ⚠️ iOS Safari compatibility
- ⚠️ Gesture conflicts with browser defaults
- ⚠️ Performance on low-end devices

### 1.4 Smart Onboarding Assistant 🤖 Priority: HIGH
**What**: Guided setup with contextual help
**Why**: 40% drop-off during onboarding

| Task | Effort | Using Existing |
|------|--------|----------------|
| Progress indicator (Steps 1-5) | 1d | OnboardingChat |
| Skip options for non-essential steps | 1d | Existing flow |
| Interactive tooltips on first use | 2d | React Joyride |
| Pre-fill common expense categories | 1d | Category constants |
| Quick group templates (Casa, Trabalho) | 2d | Group creation |

### 1.5 Admin Dashboard & Controls 👨‍💼 Priority: MEDIUM
**What**: Basic admin panel for monitoring
**Why**: Need visibility for support and growth

| Task | Effort | Using Existing |
|------|--------|----------------|
| Admin role in User model | 1d | Prisma schema |
| Protected admin routes | 1d | NextAuth + tRPC |
| User metrics dashboard | 2d | React Charts |
| Group activity monitor | 2d | Existing queries |
| WhatsApp message queue viewer | 2d | FailedNotification |
| Feature flags management | 2d | Environment vars |

---

## 🚀 Phase 2: Growth Features (4-6 weeks)

### 2.1 PIX Recurring Payments 💳
**What**: Auto-schedule monthly PIX payments
**Why**: Reduce friction for regular payments

| Task | Effort | Details |
|------|--------|---------|
| Scheduled PIX QR generation | 3d | Mercado Pago API |
| Payment reminders via WhatsApp | 2d | Evolution API |
| Payment history tracking | 2d | New model |
| Auto-reconciliation | 3d | Complex logic |

### 2.2 Group Intelligence 🧠
**What**: Smart suggestions and automation
**Why**: Reduce manual work

| Task | Effort | Details |
|------|--------|---------|
| Suggest split based on history | 3d | ML patterns |
| Auto-categorize expenses | 2d | NLP basics |
| Predict who owes whom | 2d | Historical data |
| Fair split recommendations | 2d | Algorithm |

### 2.3 Business Accounts 💼
**What**: Companies managing team expenses
**Why**: B2B revenue stream

| Task | Effort | Details |
|------|--------|---------|
| Workspace/Organization model | 3d | Multi-tenancy |
| Bulk invite via WhatsApp | 2d | Batch API |
| Expense approval workflow | 4d | New feature |
| Export for accounting | 2d | CSV/PDF |
| SAML SSO | 5d | Enterprise auth |

---

## 💰 Phase 3: Monetization (2-3 weeks)

### 3.1 Freemium Tiers
```yaml
Free:
  - 3 groups
  - 10 members per group
  - 50 expenses/month
  - Basic WhatsApp notifications

Pro (R$9.90/month):
  - Unlimited groups
  - Unlimited members
  - Recurring expenses
  - Priority WhatsApp
  - Export data
  
Business (R$29.90/user/month):
  - Everything in Pro
  - Admin dashboard
  - Approval workflows
  - API access
  - Priority support
```

### 3.2 Payment Integration
| Provider | Why | Effort |
|----------|-----|--------|
| Stripe | International cards | 3d |
| PagSeguro | Brazilian cards | 2d |
| PIX via MP | Direct bank transfer | 1d |

---

## 🛠️ Technical Debt & Infrastructure

### Critical Fixes Needed
1. **TypeScript Strict Mode**: Currently has anys and type issues
2. **Test Coverage**: Currently <20%, need 70%+ 
3. **Error Boundaries**: Prevent white screens
4. **Rate Limiting**: Protect APIs
5. **Monitoring**: Sentry + Datadog
6. **Database Indexes**: Optimize slow queries
7. **Caching Layer**: Redis for sessions/rates

### Infrastructure Improvements
```yaml
Current:
  - Single server deployment
  - PostgreSQL local
  - No CDN
  - No backup strategy

Target:
  - Vercel/Railway deployment
  - Supabase PostgreSQL
  - Cloudflare CDN
  - Daily automated backups
  - Multi-region (São Paulo + Virginia)
```

---

## 🚨 Risk Analysis & Mitigation

### High-Risk Items
| Risk | Impact | Mitigation |
|------|--------|------------|
| WhatsApp API changes | CRITICAL | Dual channel (SMS backup) |
| Evolution API downtime | HIGH | Queue + retry mechanism |
| PIX integration issues | HIGH | Manual fallback option |
| Data loss | CRITICAL | Hourly backups + WAL |
| Regulatory compliance | HIGH | Legal review + terms update |

### Security Considerations
- [ ] LGPD compliance audit
- [ ] Penetration testing
- [ ] OAuth token rotation
- [ ] SQL injection prevention
- [ ] XSS protection
- [ ] Rate limiting per user

---

## 📊 Success Metrics

### MVP Success Criteria
- [ ] 100 active users in first month
- [ ] 500 expenses created
- [ ] <2% error rate
- [ ] <3s page load on 3G
- [ ] 70% onboarding completion
- [ ] 4.5+ app store rating

### Post-MVP Targets
- [ ] 1,000 MAU by month 3
- [ ] 10% paid conversion
- [ ] <1% churn rate
- [ ] 50% weekly retention
- [ ] R$10k MRR by month 6

---

## 🗓️ Timeline Overview

```mermaid
gantt
    title PIXME SaaS Development Timeline
    dateFormat  YYYY-MM-DD
    section MVP
    WhatsApp Integration    :2025-01-01, 7d
    Recurring Expenses      :7d
    Mobile UI/UX           :14d
    Onboarding Assistant   :5d
    Admin Dashboard        :5d
    section Growth
    PIX Recurring          :2025-02-01, 7d
    Group Intelligence     :7d
    Business Accounts      :10d
    section Monetization
    Payment Integration    :2025-03-01, 5d
    Billing System        :5d
    Launch Campaign       :5d
```

---

## 🎯 Quick Wins (Do First!)

1. **Fix Portuguese Localization** (2h)
   - Change PT-PT to PT-BR completely
   - Fix mixed language on homepage

2. **Add WhatsApp to Onboarding** (4h)
   - Make it the default option
   - Hide email unless requested

3. **Mobile FAB Button** (2h)
   - Floating "Add Expense" button
   - Always visible, thumb-reachable

4. **Group Templates** (4h)
   - "Casa", "Trabalho", "Viagem"
   - Pre-configured split rules

5. **PWA Install Prompt** (2h)
   - Detect mobile browser
   - Show install banner

---

## 📝 Implementation Notes

### DO ✅
- Leverage existing Evolution API setup
- Use current Prisma models as base
- Keep tRPC for type safety
- Maintain non-custodial approach
- Focus on Brazilian market needs

### DON'T ❌
- Over-engineer early features
- Add email requirements
- Hold user funds
- Build native apps (PWA is enough)
- Ignore LGPD compliance

---

## 🏁 Next Steps

1. **Week 1**: Fix localization, add WhatsApp to onboarding
2. **Week 2**: Build recurring expense engine
3. **Week 3**: Mobile UI improvements
4. **Week 4**: Admin dashboard
5. **Week 5**: Testing and bug fixes
6. **Week 6**: Soft launch to 100 beta users

---

**Document Version**: 1.0  
**Last Updated**: December 2024  
**Owner**: PIXME Development Team

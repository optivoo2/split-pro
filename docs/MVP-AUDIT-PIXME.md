# PIXME MVP Audit, Decisions & Recommendations

Status: Draft for internal use • Date: 2025-09-26

## 1) Executive Summary
- Portuguese-only experience: Configured and enforced. i18n set to `pt` with middleware locale redirect. Some strings still use PT-PT or English phrasing; needs PT-BR copy pass.
- PIX payments: Service in place with Mercado Pago and static EMV Pix fallback. Current MP flow credits the MP merchant tied to our access token, which may contradict the “no custody” model unless we implement an MP marketplace/receiver account model.
- WhatsApp (Evolution API): Integration implemented (service, webhook, settings UI, retry store). Command handlers exist but saldo/ajuda are TODOs and parar lacks reply.
- Data model: Prisma models for PIX and WhatsApp exist and migrations included.
- Tests: Good coverage for split logic and number formatting. No tests for PIX, Mercado Pago webhook, or WhatsApp flows.

Outcome: MVP is close, but to faithfully meet the “coordinator/no-custody” model, we must default to static EMV Pix (direct to receiver) and complete WhatsApp command paths, add deterministic tests, and finalize PT-BR copy.

---

## 2) Product Decisions (MVP Lock)
1. Payment model – non-custodial:
   - For MVP, default to static EMV “Pix Copia e Cola” that pays directly to the receiver’s Pix key. Do not rely on a generic Mercado Pago access token that belongs to us.
   - Keep Mercado Pago code-path available behind configuration for future marketplace/integration; disabled by default in production.
2. WhatsApp commands:
   - Implement saldo and ajuda replies; confirm parar with an acknowledgement message and set opt-out.
3. Language & branding:
   - PT-BR copy as the single locale. Replace residual EN/PT-PT phrasing and ensure PIXME branding consistently.
4. Tests & safety:
   - Add unit/integration-style tests for PIX/MP webhook/WhatsApp. Reduce verbose webhook logging in production.
5. Operations:
   - Provide a simple checklist for enabling WhatsApp and validating webhooks; document required env vars centrally.

---

## 3) Gaps & Remediation Plan (Prioritized)

Priority P0 – Must for MVP sign‑off
- Enforce non‑custodial payments by default
  - Decision: In production, only generate static EMV Pix payloads to the receiver’s chave Pix.
  - Configuration: Do not set `MERCADOPAGO_ACCESS_TOKEN` in prod until we adopt a marketplace or receiver-onboarding approach. If set for dev/test, clearly label and avoid processing real funds.
  - Tech note: Current `Payment.create` (Mercado Pago) will direct funds to the account that owns the access token; this breaks “no custody” unless using marketplace + receiver as collector.

Priority P1 – High
- WhatsApp command completion
  - Implement: saldo (balance summary), ajuda (help menu), parar (opt-out + confirmation message).
  - Ensure messages are PT-BR and user-friendly; include a link to balances and app home.
- Tests for core flows
  - PIX service: EMV payload construction + CRC16, static QR generation, manual confirmation, settlement expense creation.
  - Mercado Pago webhook: signature verification branches; approved-only path; id lookups; non-payment/no-op cases.
  - WhatsApp service: phone formatting; sendMessage success/failure storing FailedNotification; expense notification buttons.
  - Evolution webhook: messages.upsert storage + command routing; connection/qrcode upserts.
- PT-BR copy pass
  - Review `/public/locales/pt/*.json` for PT-BR tone; remove remaining English phrases.
- Logging & security hygiene
  - Remove body/header dumps from webhooks in production; use concise structured logs. Ensure no API keys are printed.

Priority P2 – Operational polish
- Env & setup docs
  - Centralize env examples in `.env.example` for `MERCADOPAGO_*`, `EVOLUTION_*`, `WHATSAPP_ENABLED` with brief descriptions.
  - Cross-link `ENVIRONMENT-SETUP.md`, `PIXME-SETUP.md`, `WHATSAPP-SETUP.md`.
- Runbook & smoke tests
  - WhatsApp: connection check, webhook registration, send test message.
  - PIX: create payment → render QR → simulate webhook approved → balances/settlement entry verified.

Priority P3 – Monetization (post-MVP)
- If we plan subscription gating (freemium limits), define soft gates (e.g., group size) and manual toggles. Full billing rails can be a separate track.

---

## 4) Test Plan (Deterministic)

Unit
- PixPaymentService
  - buildPixPayload: validates EMV field structure, BRL currency, merchant fields, CRC16 correctness (stable vectors).
  - calculateCRC16: known vectors; uppercased hex, 4 chars.
  - generateStaticPixQR: returns data URL for QR with given payload; test the payload text embedding.
  - confirmPaymentManually: authorization; state transitions to AWAITING_RECEIVER_CONFIRMATION.
  - createSettlementExpense: called on confirmed payments; asserts expense creation with two participants and BRL.
- Mercado Pago webhook handler
  - Signature valid/invalid branches; returns 401 on invalid when signature headers present.
  - Non-payment or non-approved: processed=false path.
- WhatsApp service
  - formatPhoneNumber: Brazilian numbers variants (with/without 55 and 9); invalid throws.
  - sendMessage: ok path stores outbound message; non-ok stores FailedNotification.
  - sendExpenseNotification: adds buttons, payment button only when userShare > 0.
- Evolution webhook
  - messages.upsert: stores inbound message; finds user by last 11 digits; routes saldo/ajuda/parar.
  - connection.update & qrcode.updated: upsert settings.

Integration-ish (mocked boundaries)
- “Create Pix + Webhook Approved → Settlement”
  - Mock `mercadopago.Payment.get` to return approved; assert PixPayment status to CONFIRMED and resulting settlement expense.
- Notification fanout
  - Expense triggers push + WhatsApp (mock both) and handles failures via FailedNotification.

---

## 5) Configuration & Security
- Production defaults
  - `MERCADOPAGO_ACCESS_TOKEN`: UNSET for MVP to enforce non‑custodial behavior (static EMV Pix only). If set for dev, add banners in logs.
  - `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`: required to enable WhatsApp; keep in server env only.
  - `WHATSAPP_ENABLED`: gate UI/actions in future if needed.
- Logging
  - Remove/guard verbose webhook logs (headers/body). Use event summaries and ids.
- Secrets
  - No hardcoded keys in code or scripts. Ensure `scripts/test-whatsapp.js` reads from env for API URL/KEY/INSTANCE.

---

## 6) Acceptance Criteria (MVP)
- App runs fully in PT-BR; no language selection UI; all copy reviewed for Brazilian tone.
- “Pagar com PIX” flow generates QR and/or chave Pix that pays directly to the receiver; no funds flow through PIXME.
- Mercado Pago webhook processing does not alter balances in production unless marketplace receiver-onboarding is implemented and enabled by config.
- WhatsApp: 
  - Users can opt-in/out, save number, send test message.
  - saldo/ajuda/parar work; expense notifications send with buttons.
  - Failed sends are queued and retried when connected.
- Deterministic tests cover the above critical paths and pass in CI.

---

## 7) Risks & Mitigations
- Risk: Accidental custody via MP Payments.
  - Mitigation: Disable MP path by env in prod; rely on static EMV Pix; document clearly.
- Risk: WhatsApp connectivity depends on Evolution API session.
  - Mitigation: Add admin surface for status; cron retry for failed notifications; alerts on disconnect (future).
- Risk: Copy/locale inconsistencies.
  - Mitigation: Dedicated PT-BR pass; smoke of key screens.

---

## 8) Timeline (Focused)
- P0 (0–1 day): Payment model enforcement (config decision, doc & toggles), log tightening.
- P1 (1–3 days):
  - WhatsApp commands (saldo/ajuda/parar) and PT-BR pass of translations.
  - Tests for PIX/MP/WA/webhooks.
  - WhatsApp “comprovante” flow (ask payer to reply with receipt/E2EID; auto-parse and auto-confirm on strong match).
- P2 (1–3 days):
  - Env examples, runbooks, smoke scripts validation.
  - Optional Open Finance (read-only) integration plan & spike (Belvo/Pluggy) for automatic credit matching (opt-in by admin).
  - Wire reminder scheduler for pending PixPayment (24h re-notify via WhatsApp) and use existing retry queue.

---

## 9) File Inventory (for implementers)
- PIX: `src/server/services/pixPaymentService.ts`, `src/server/api/routers/pix.ts`, `src/pages/api/webhooks/mercadopago.ts`.
- WhatsApp: `src/server/services/whatsAppService.ts`, `src/pages/api/webhooks/evolution.ts`, `src/components/Account/WhatsAppSettings.tsx`, `src/server/api/routers/user.ts` (WhatsApp mutations).
- UI: `src/components/Pix/PixPaymentButton.tsx`, `src/components/Pix/PixPaymentModal.tsx`, balances UI uses PIX button.
- i18n: `next-i18next.config.js`, `src/utils/i18n/server.ts`, `public/locales/pt/*.json`.
- DB: `prisma/schema.prisma`, migrations including `20250926141507_add_pix_whatsapp_integration`.

---

## 10) Out of Scope (Post‑MVP)
- Subscription billing rails and pricing UI.
- Mercado Pago marketplace or other PSP onboarding for receivers.
- WhatsApp advanced commands (create expense via chat, group sync) per roadmap.

---

## 11) Next Actions (Owner • Effort)
- Lock non‑custodial behavior by config defaults; document MP disabled in prod. • Eng • P0
- Implement WhatsApp saldo/ajuda/parar handlers + replies. • Eng • P1
- Add tests for PIX/MP/WA/webhooks; wire into CI. • Eng • P1
- PT‑BR copy pass of translations. • PM/Content • P1
- Trim webhook logs; audit code/scripts for any hardcoded secrets. • Eng • P1
- Update `.env.example` with all integration vars. • Eng • P2
- Validate smoke tests in a staging env. • Eng • P2

---

Appendix: Notes on “no custody” compliance with Mercado Pago
- Using `Payment.create` with our access token directs funds to our MP account, conflicting with the coordinator model. To preserve “no custody”, either:
  1) Always generate static EMV Pix payloads to the receiver’s chave Pix (recommended for MVP), or
  2) Implement MP marketplace/collector onboarding so the receiver is the collector for each payment (more complex; post‑MVP).

---

## 12) Evolution API Scope (Context7)
- Evolution API is a WhatsApp messaging/automation API. It does not process payments or Pix.
- Useful capabilities for our flow:
  - Send text/media (attach QR base64) and interactive buttons (reply and URL): `POST /message/sendButtons/{instance}`, `POST /message/sendMedia/{instance}`, `POST /message/sendText/{instance}`.
  - Receive user replies via `messages.upsert` webhook to capture “Já paguei” responses or commands.
- Who receives the money: always the receiver (admin) via Pix; Evolution just delivers messages.

## 13) Non‑Custodial Auto‑Confirm Options (2025)
- Option 1 (fastest): WhatsApp “comprovante/E2EID” auto‑parse
  - Ask payer to reply with receipt or Pix E2E identifier after paying; parse amount/receiver/timestamp/E2EID; auto‑confirm on strong match. No PSP onboarding.
- Option 2 (near‑term): Open Finance read‑only connection (Belvo/Pluggy)
  - Admin grants read‑only consent; we receive webhooks for incoming credits, match by amount/window/txid; auto‑confirm. Still non‑custodial.
- Option 3 (later): PSP with Pix API (Efí/OpenPix/Pagar.me)
  - Admin onboards to PSP; we create charges and receive approval webhooks. Money flows directly to admin. More setup, most robust.

## 14) SaaS Commercialization Readiness
- License: MIT (commercial use allowed). Keep the copyright/notice.
- WhatsApp compliance: Evolution API is unofficial; add an alternative path with WhatsApp Cloud API for compliant customers, or disclose risk.
- Privacy/LGPD: Update Privacy/Terms (PT‑BR), consent for WhatsApp, data retention, DSR (access/export/delete). Avoid logging PII; encrypt sensitive fields (Pix keys, phone numbers) or encrypt at rest.
- Multi‑tenant: Add Organizations/tenants, data scoping, per‑tenant rate limits/quotas.
- Billing: SaaS subscriptions (Stripe/Pagar.me/Iugu/Asaas) for plan gating; not per‑transaction Pix.
- Ops: Scheduler for 24h reminders, webhook signature checks, secrets management, backups, monitoring/dashboards.

## 15) WhatsApp Reminder Flow (Plan)
- Create PixPayment with `correlationId` and `expiresAt = now + 24h`.
- Notify payer on WhatsApp with QR image and buttons: [💳 Pagar via PIX (URL)], [✅ Já paguei (reply id = correlationId)].
- On reply “Já paguei”: mark awaiting/confirm; notify receiver; on confirm, create settlement expense.
- At 24h if still pending: send reminder with same buttons; optional second reminder; then escalate to receiver for manual confirm.

## 16) Timeline Update (Incremental)
- Immediate: lock non‑custodial defaults, WhatsApp commands + PT‑BR, tests, “comprovante” auto‑parse, webhook hardening, reminder scheduler.
- Near‑term: Open Finance (read‑only) opt‑in for fully automatic confirmation.
- Later: PSP integration option and WhatsApp Cloud API path for compliance‑sensitive customers.

# PIXME Reminders Job (Ops)

Purpose
- Send WhatsApp reminders for pending Pix payments at +24h and optionally +48h, skipping quiet hours.

Quiet Hours
- Time zone: America/Recife
- Do not send messages between 22:00 and 08:00; schedule the run for 08:05.

Cron Setup (example)
- Linux (systemd timer or crontab):
```
# Run daily at 08:05 Recife time
TZ=America/Recife 5 8 * * * cd /app && pnpm reminders:run >> /var/log/pixme-reminders.log 2>&1
```

Worker
- Entry: `worker/reminders.ts`
- Command: `pnpm reminders:run`

What it does
- Finds `PixPayment` with status in PENDING / AWAITING_RECEIVER_CONFIRMATION and createdAt in the 24h/48h windows.
- Re-sends the Pix payment request with QR/Key and action buttons to the payer (WhatsApp).
- Logs counts and skips entirely during quiet hours.

Error Handling
- Let process exit non-zero on fatal errors so cron surfaces failures (mail or alert).
- Keep logs; rotate weekly.

Security & Rate limits
- WhatsApp: keep reminders low (max 2 total per payment) and skip if user opt-out.
- Future: add audit metrics (counts, per-tenant caps) and observable alerts.


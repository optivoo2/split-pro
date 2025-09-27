# Agendadores (CRON) — Recorrentes e Lembretes

Este guia explica como agendar os workers do PIXME em produção.

## Scripts disponíveis

- `pnpm recurring:run` — executa despesas recorrentes vencidas e agenda a próxima execução
- `pnpm reminders:run` — envia lembretes de pagamentos pendentes (24h/48h), respeitando horário de silêncio (America/Recife 22:00–08:00)

## Linux (crontab)

Abra o crontab do usuário que executa a aplicação e adicione:

```
*/15 * * * * cd /var/www/pixme && /usr/bin/pnpm recurring:run >> logs/recurring.log 2>&1
0 * * * * cd /var/www/pixme && /usr/bin/pnpm reminders:run >> logs/reminders.log 2>&1
```

- Recorrentes a cada 15 minutos (ajuste conforme o SLA desejado)
- Lembretes a cada hora

## PM2 (process manager)

Crie processos one-shot gerenciados pelo PM2 para acionar em intervalos:

```
pm2 start --name pixme-recurring --interpreter node --interpreter-args "--loader tsx" worker/recurring.ts --no-autorestart
pm2 start --name pixme-reminders --interpreter node --interpreter-args "--loader tsx" worker/reminders.ts --no-autorestart
```

Use o `pm2 start` via cron para disparar:

```
*/15 * * * * pm2 start pixme-recurring
0 * * * * pm2 start pixme-reminders
```

## Observabilidade

- Registre saídas em arquivos (ex.: `logs/recurring.log`) e monitore erros.
- Considere configurar Sentry/Datadog para alertas.

## Cuidados

- Garanta que `NEXTAUTH_URL`, `EVOLUTION_*` e conexões de banco estejam configurados no ambiente dos jobs.
- Evite concorrência múltipla (dois cron jobs simultâneos). O intervalo recomendado de 15 minutos reduz colisões.
- Faça `prisma migrate deploy` antes de agendar jobs após alterações de schema.

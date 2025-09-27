# 🚀 PIXME - Setup e Configuração

## 📋 O que foi implementado

### ✅ Integração Mercado Pago PIX
- **SEM custódia de fundos** - Dinheiro vai DIRETO para o administrador do grupo
- **Webhooks automáticos** - Confirmação automática de pagamentos
- **QR Code estático** - Fallback quando Mercado Pago não disponível
- **Disclaimer claro** - Usuários entendem que NÃO processamos pagamentos

### 🏗️ Arquitetura Implementada

```
Usuário → Paga PIX → Banco do Admin (DIRETO)
                ↓
         Mercado Pago
                ↓
         Webhook → PIXME (apenas atualiza saldos)
```

## 🔧 Configuração

### 1. Variáveis de Ambiente

Adicione ao seu `.env`:

```env
# Mercado Pago (TESTE - use suas credenciais de produção)
MERCADOPAGO_ACCESS_TOKEN=TEST-YOUR-ACCESS-TOKEN
MERCADOPAGO_PUBLIC_KEY=TEST-YOUR-PUBLIC-KEY

# Webhook URL (configure no painel do Mercado Pago)
WEBHOOK_URL=https://seu-dominio.com/api/webhooks/mercadopago
```

### 2. Banco de Dados

Execute as migrações para criar as novas tabelas:

```bash
npx prisma migrate dev --name add-pix-support
npx prisma generate
```

### 3. Configurar Webhook no Mercado Pago

1. Acesse: https://www.mercadopago.com.br/developers/panel
2. Vá em "Webhooks" 
3. Adicione URL: `https://seu-dominio.com/api/webhooks/mercadopago`
4. Selecione eventos: `payment.created`, `payment.updated`

## 📱 Como Funciona para o Usuário

### Para o Administrador do Grupo:
1. Cadastra sua chave PIX no perfil
2. Cria grupo e adiciona membros
3. Adiciona despesas compartilhadas
4. Recebe pagamentos DIRETO na sua conta

### Para Membros do Grupo:
1. Veem saldos pendentes
2. Clicam "Pagar com PIX"
3. Veem disclaimer: **"Dinheiro vai DIRETO para o admin"**
4. Pagam via QR Code ou chave PIX
5. App atualiza saldos automaticamente

## 🔒 Segurança e Transparência

### Disclaimers Implementados:
- ✅ Modal de pagamento mostra claramente que não processamos dinheiro
- ✅ Checkbox de confirmação obrigatório
- ✅ Mensagens em português brasileiro
- ✅ Notificações transparentes sobre fluxo de dinheiro

### Modelo de Negócio:
- **NÃO cobramos taxa de transação**
- **NÃO retemos fundos**
- **NÃO precisamos de licença de IP (Instituição de Pagamento)**
- Receita via assinatura premium (futuro)

## 🧪 Testando

### 1. Modo Desenvolvimento

```bash
npm run dev
```

### 2. Criar Conta Teste no Mercado Pago

1. Acesse: https://www.mercadopago.com.br/developers/panel/test-users
2. Crie usuário vendedor (recebedor)
3. Crie usuário comprador (pagador)
4. Use credenciais de teste

### 3. Fluxo de Teste

1. **Admin cria grupo**: 
   - Login → Grupos → Criar Grupo
   - Adiciona chave PIX nas configurações

2. **Adiciona despesa**:
   - Valor: R$ 100,00
   - Divide entre 4 pessoas = R$ 25 cada

3. **Membro paga**:
   - Vê saldo: "Você deve R$ 25"
   - Clica "Pagar com PIX"
   - Lê disclaimer
   - Paga via QR Code
   - Clica "Já paguei"

4. **Confirmação**:
   - Webhook confirma pagamento
   - Saldos atualizados automaticamente

## 📊 Arquivos Criados/Modificados

### Novos Arquivos:
- `/src/server/services/pixPaymentService.ts` - Serviço PIX
- `/src/pages/api/webhooks/mercadopago.ts` - Webhook handler
- `/src/components/Pix/PixPaymentModal.tsx` - Modal com disclaimer
- `/src/components/Pix/PixPaymentButton.tsx` - Botão de pagamento
- `/src/server/api/routers/pix.ts` - API routes

### Modificados:
- `/prisma/schema.prisma` - Novos modelos: UserPixKey, PixPayment
- `/src/env.ts` - Variáveis Mercado Pago
- `/public/locales/pt/common.json` - Traduções PIX
- `/PRD-PIXME.md` - Documentação atualizada

## 🚨 Importante

### Este app NÃO:
- ❌ Processa pagamentos
- ❌ Retém fundos
- ❌ Precisa de conta bancária
- ❌ Requer licença financeira

### Este app APENAS:
- ✅ Coordena pagamentos entre amigos
- ✅ Gera QR codes PIX
- ✅ Atualiza saldos
- ✅ Envia notificações

## 📞 Suporte

Para dúvidas sobre a implementação:
- Revise este documento
- Verifique logs em `/api/webhooks/mercadopago`
- Teste com credenciais de sandbox primeiro

## 🎯 Próximos Passos

1. **Configurar Mercado Pago Produção**
2. **Adicionar mais formas de pagamento** (PIX Copia e Cola)
3. **Implementar PIX Automático** (quando lançar em junho/2025)
4. **Adicionar notificações WhatsApp**

---

**Lembre-se**: PIXME é um **coordenador de pagamentos**, não um processador. 
O dinheiro sempre vai DIRETO do pagador para o recebedor!

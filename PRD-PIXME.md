# PRD: PIXME - Divisão de Despesas em Português

## 📋 Executive Summary

**PIXME** é uma aplicação brasileira de divisão de despesas que opera como **coordenador de pagamentos**, não processador. 

### 🎯 Modelo Inovador:
- **Pagamentos vão DIRETO** do pagador para o recebedor via PIX
- **PIXME não toca no dinheiro** - apenas coordena e rastreia
- **Sem risco regulatório** - não requer licença bancária
- **Receita via assinatura** - não taxa de transação

### ✅ Status: MVP COMPLETO (Fluxo Atualizado)
- Fluxo Pix não custodial (dinheiro vai DIRETO ao admin)
- Integração WhatsApp via Evolution API (mensageria e botões)
- Interface 100% em português brasileiro
- Disclaimers transparentes sobre fluxo de dinheiro
- Sistema de notificações multi-canal (WhatsApp + Push)
- Reminders e confirmação pelo admin via WhatsApp
- Pronto para produção

### 💡 Proposta de Valor:
"Divida despesas com amigos usando PIX. Simples, transparente e sem intermediários."

---

## 1. Visão Geral do Produto

### 1.1 Objetivo do Projeto
Transformar o SplitPro (projeto MIT open-source) em **PIXME**, uma aplicação brasileira de divisão de despesas completamente em português, preparada para futuras integrações com PIX e WhatsApp.

### 1.2 Contexto
- **Projeto Base**: SplitPro (https://github.com/oss-apps/split-pro)
- **Licença**: MIT (permite modificação e rebranding)
- **Arquitetura**: Next.js 15, tRPC, Prisma, PostgreSQL
- **Status**: Pronto para produção

### 1.3 Escopo da Fase 1 - CONCLUÍDO ✅
- ✅ Transformação para português brasileiro com novo branding
- ✅ Integração PIX via Mercado Pago (modelo de coordenação)
- ✅ Sistema de pagamentos SEM custódia de fundos
- ✅ Integração WhatsApp via Evolution API (notificações e comandos)

## 2. Objetivos e Metas

### 2.1 Objetivos Primários - ALCANÇADOS ✅
1. ✅ **Localização Completa**: Aplicação 100% em português brasileiro
2. ✅ **Rebranding**: "PIXME" implementado em toda aplicação
3. ✅ **Simplicidade**: Complexidade de múltiplos idiomas removida
4. ✅ **Estabilidade**: Funcionalidade original mantida e expandida

### 2.2 Objetivos Secundários - ALCANÇADOS ✅

1. ✅ **Integração WhatsApp**: Implementada via Evolution API
2. ✅ **Contexto Brasileiro**: Adaptações culturais implementadas

## 3. Estado Atual - IMPLEMENTADO

### 3.1 Configuração de Idioma
```javascript
// Configuração simplificada para português único
locales: ['pt'] // APENAS português brasileiro

// Estrutura mantida em:
/public/locales/pt/
├── categories.json
├── common.json (atualizado com traduções PIX)
├── currencies.json
└── home.json
```

### 3.2 Integrações Implementadas

#### PIX (Coordenação não custodial)
- **Fluxo padrão**: QR/"copia e cola" para a chave Pix do admin (pagamento direto ao admin)
- **Modelo**: Coordenação de pagamentos (sem custódia). PIXME não toca no dinheiro
- **Confirmação**: Payer marca "Já paguei" e o admin confirma via WhatsApp; sistema atualiza saldos automaticamente
- **Segurança**: Disclaimers claros sobre fluxo de dinheiro

#### WhatsApp (Evolution API)

- local istance isert info here

### 3.2 Plano Essencial (MVP)

| Área | Funcionalidade | Detalhes |
|------|----------------|----------|
| **Autenticação** | Google OAuth + Magic-Link | Já implementado. Sem alterações. |
| **Convites** | Convites 100 % via WhatsApp | • Criar grupo → inserir telefones → link de convite enviado pelo Evolution API<br>• Fallback: e-mail só se número ausente |
| **Despesas** | Únicas + Recorrentes | • Recorrentes mensais/semanais (aluguel, streaming)<br>• Worker diário gera despesa real |
| **Notificações** | WhatsApp + Push | • Nova despesa, liquidação, recorrente executada |
| **Limites Free** | 3 grupos / 50 despesas / 5 membros por grupo | Hard-coded no `LimitsService` |
| **Admin** | Dashboard simples | Listagem de usuários, grupos, métricas básicas |

> Este plano usa **toda a infra existente** (tRPC, Evolution WhatsApp, cron worker, Stripe _mais tarde_). Não requer Cloudflare R2.

### 3.3 Branding Atual
```json
{
  "meta": {
    "title": "SplitPro: Divide as tuas despesas com os teus amigos gratuitamente",
    "application_name": "SplitPro"
  },
  "navigation": {
    "app_name": "SplitPro"
  }
}
```

## 4. Requisitos Funcionais

### 4.0 Papéis e Permissões (Atualizado)

- Admin do grupo: é o criador do grupo. Pode renomear o grupo, adicionar/remover membros (desde que não existam saldos pendentes para o membro), arquivar/desarquivar, alternar “Simplificar dívidas”, recalcular saldos, confirmar pagamentos PIX, e configurar convites/notificações (WhatsApp/e‑mail).
- Membro: participa de despesas e saldos do grupo, pode criar/editar despesas quando permitido e sair do grupo quando não possui saldos pendentes.
- Convidado/Usuário novo: ao receber um convite (link/WhatsApp/e‑mail), pode criar conta. Qualquer usuário autenticado pode criar seus próprios grupos e se torna Admin desses grupos. Usuários convidados nunca assumem o papel de Admin do grupo do criador; cada grupo tem seu próprio Admin (seu criador).
- Segurança operacional: exigir `EVOLUTION_WEBHOOK_SECRET` em produção, validação forte de número (BR) e rate limiting nos fluxos de convite/WhatsApp.

### 4.1 Localização (RF01-RF05)

**RF01 - Idioma Único**
- Aplicação deve funcionar APENAS em português
- Remover seletor de idiomas da interface
- Configurar português como idioma padrão e único

**RF02 - Adaptação para Português Brasileiro**
- Revisar todas as traduções existentes em `/public/locales/pt/`
- Adaptar expressões para o contexto brasileiro
- Corrigir regionalismos portugueses para brasileiros

**RF03 - Branding PIXME**
- Substituir "SplitPro" por "PIXME" em todos os textos
- Atualizar meta tags e títulos
- Modificar mensagens de convite e compartilhamento

**RF04 - Contexto Monetário Brasileiro**
- Configurar Real (BRL) como moeda padrão
- Adaptar formatos de valores monetários
- Manter suporte a outras moedas para viagens

### 4.2 Interface e UX (RF06-RF08)

**RF06 - Simplificação da Interface**
- Desativar ou remover componente LanguageSelector
- Desativar ou remover LanguagePicker das configurações
- Simplificar navegação removendo opções de idioma

**RF07 - Integração PIX com Mercado Pago** ✅
- Integração com Mercado Pago para pagamentos PIX
- Geração de QR codes e links de pagamento
- Webhooks para confirmação automática de pagamentos
- **IMPORTANTE**: Dinheiro vai DIRETO para o administrador do grupo
- **NÃO RETEMOS FUNDOS** - Apenas coordenamos pagamentos

**RF08 - Integração WhatsApp via Evolution API** ✅
- Notificações automáticas via WhatsApp
- Comandos interativos: saldo, ajuda, parar
- Envio de QR codes PIX nas mensagens
- Sistema de opt-in/opt-out para usuários
- Fallback para push notifications
- Retry automático para mensagens falhadas

**RF09 - Mensagens e Notificações**
- Adaptar todas as mensagens para português brasileiro
- Personalizar mensagens de convite para grupos
- Adaptar notificações push

### 4.3 Configuração e Deploy (RF09-RF10)

**RF09 - Configuração de Ambiente**
- Simplificar configuração de i18n
- Remover locales desnecessários
- Configurar português como padrão

**RF10 - SEO e Meta Tags**
- Atualizar meta descriptions em português
- Configurar sitemap em português
- Otimizar para busca em português

### 4.6 Convites e Adição de Membros (WhatsApp‑First) — Atualizado

- RF06 – Adicionar por WhatsApp (número de telefone): permitir inserir um ou mais números BR (formato +55DDDNÚMERO ou 55DDDNÚMERO), opcionalmente com nome.
- RF07 – Opt‑in duplo no WhatsApp: para novos números, enviar mensagem de confirmação (“opt‑in”); ativar notificações apenas após resposta afirmativa (SIM). Opt‑out via “parar”.
- RF08 – Busca de contatos: sugerir contatos a partir de (1) membros de grupos anteriores, (2) contatos WhatsApp já cadastrados (`UserWhatsApp`), (3) e‑mails previamente convidados. Evitar busca global por privacidade.
- RF09 – Notificar ao adicionar: se o membro possui WhatsApp com opt‑in, enviar “Você foi adicionado ao grupo <nome>”. Caso contrário, se `ENABLE_SENDING_INVITES=true`, enviar e‑mail; senão exibir fluxo “copiar/compartilhar link”.
- RF10 – Mensagens de UI: remover textos genéricos de “desativado por spam” e substituir por mensagens orientadas a capacidade (“Convites por e‑mail indisponíveis nesta instância. Use WhatsApp ou compartilhe o link.”).

### 4.7 Consistência de Exibição (Nomes e Moeda) — Atualizado

- RF11 – Nomes: sempre usar fallback de exibição (nome > e‑mail) via utilitário `displayName` para evitar campos vazios.
- RF12 – BRL: exibir valores com símbolo “R$” e formatação local (ex.: `R$ 100,00`) usando `formatCurrency(...)` no front.

## 5. Requisitos Não Funcionais

### 5.1 Performance (RNF01)
- Manter performance atual da aplicação
- Reduzir bundle size removendo locales não utilizados
- Otimizar carregamento de traduções

### 5.2 Compatibilidade (RNF02)
- Manter compatibilidade com todos os browsers suportados
- Preservar funcionalidade PWA
- Manter suporte mobile

### 5.3 Segurança (RNF03)
- Manter todos os recursos de segurança existentes
- Preservar autenticação e autorização
- Manter validações de entrada

## 6. Especificações Técnicas

### 6.1 Modificações de Configuração

```javascript
// next-i18next.config.js
const config = {
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt'], // APENAS português
    localeDetection: false,
  },
  localePath: './public/locales',
};
```

### 6.2 Arquivos a Modificar

**Configuração:**
- `next-i18next.config.js`
- `src/utils/i18n/client.ts`
- `src/pages/api/locale.ts`

**Componentes a Remover/Modificar:**
- `src/components/LanguageSelector.tsx` (remover)
- `src/components/Account/LanguagePicker.tsx` (remover)

**Traduções:**
- `/public/locales/pt/*.json` (revisar e adaptar)

### 6.3 Estrutura de Dados

```json
// Exemplo: common.json adaptado
{
  "meta": {
    "title": "PIXME: Divida suas despesas com seus amigos gratuitamente",
    "application_name": "PIXME"
  },
  "navigation": {
    "app_name": "PIXME",
    "balances": "Saldos",
    "groups": "Grupos",
    "add_expense": "Nova Despesa"
  }
}
```

## 7. Plano de Implementação

### 7.1 Fase 1: Configuração Base (1-2 dias)
1. **Configurar i18n para português único**
   - Modificar `next-i18next.config.js`
   - Atualizar `src/utils/i18n/client.ts`
   - Simplificar API de locale

2. **Remover componentes de idioma**
   - Remover `LanguageSelector`
   - Remover `LanguagePicker`
   - Limpar imports e referências

### 7.2 Fase 2: Adaptação de Conteúdo (2-3 dias)
1. **Revisar traduções existentes**
   - Adaptar português de Portugal para Brasil
   - Corrigir regionalismos
   - Adaptar contexto cultural

2. **Implementar branding PIXME**
   - Substituir todas as referências "SplitPro"
   - Atualizar meta tags
   - Modificar mensagens de sistema

### 7.3 Fase 3: Testes e Validação (1-2 dias)
1. **Testes funcionais**
   - Validar todas as telas em português
   - Testar fluxos completos
   - Verificar responsividade

2. **Testes de integração**
   - Validar autenticação
   - Testar criação de grupos
   - Verificar divisão de despesas

### 7.4 Fase 4: Preparação para Futuro (1 dia)
1. **Documentar estrutura PIX**
   - Identificar pontos de integração
   - Documentar campos necessários
   - Planejar estrutura de dados

2. **Preparar base WhatsApp**
   - Identificar pontos de notificação
   - Documentar APIs necessárias
   - Planejar integração

## 8. Critérios de Aceitação

### 8.1 Funcionalidades Básicas
- [ ] Aplicação carrega completamente em português
- [ ] Todas as telas exibem textos em português brasileiro
- [ ] Não há opções de seleção de idioma
- [ ] Branding "PIXME" aparece em toda aplicação

### 8.2 Funcionalidades Avançadas
- [ ] Criação e gerenciamento de grupos
- [ ] Adição e divisão de despesas
- [ ] Cálculo de saldos
- [ ] Notificações em português
- [ ] Exportação de dados

### 8.3 Qualidade
- [ ] Sem erros de console
- [ ] Textos bem formatados e sem truncamento
- [ ] Responsividade mantida
- [ ] Performance equivalente ao original

### 8.4 Atualizações deste PRD
- [ ] Admin consegue: renomear grupo; adicionar/remover membros (respeitando saldos); arquivar/desarquivar; alternar “Simplificar dívidas”; recalcular saldos; confirmar pagamentos PIX.
- [ ] Adição por WhatsApp aceita múltiplos números BR válidos (+55…/55…).
- [ ] Opt‑in duplo/opt‑out implementados e testados via webhook Evolution.
- [ ] Webhook protegido por `EVOLUTION_WEBHOOK_SECRET` em produção.
- [ ] Rate limiting ativo em convites/envios WhatsApp.
- [ ] Nomes nunca aparecem vazios (fallback aplicado em todas as telas relevantes).
- [ ] BRL sempre exibido com “R$” e formato local.
- [ ] Usuários convidados conseguem criar conta e criar seus próprios grupos (tornando‑se Admin dos grupos que criarem).

## 9. Riscos e Mitigações

### 9.1 Riscos Técnicos
**Risco**: Quebra de funcionalidades ao remover i18n
**Mitigação**: Testes extensivos após cada modificação

**Risco**: Perda de traduções ao adaptar conteúdo
**Mitigação**: Backup de arquivos originais

### 9.2 Riscos de Produto
**Risco**: Traduções inadequadas para contexto brasileiro
**Mitigação**: Revisão por falante nativo brasileiro

**Risco**: Inconsistência no branding
**Mitigação**: Checklist de todas as ocorrências de "SplitPro"

## 10. Implementação PIX - CONCLUÍDA ✅

### 10.1 Arquitetura de Pagamentos (SEM Custódia de Fundos)
**Modelo de Coordenação de Pagamentos:**
- PIXME **NÃO recebe** dinheiro dos usuários
- PIXME **NÃO retém** fundos em momento algum
- Pagamentos vão **DIRETO** para o administrador do grupo
- PIXME apenas **coordena** e **rastreia** pagamentos

### 10.2 Fluxo de Pagamento PIX
1. **Administrador cadastra chave PIX** no perfil
2. **App gera link/QR code** via Mercado Pago
3. **Membro paga** → dinheiro vai DIRETO para admin
4. **Webhook confirma** pagamento automaticamente
5. **App atualiza saldos** do grupo

### 10.3 Segurança e Transparência - IMPLEMENTADO
- ✅ Modal com disclaimer obrigatório antes do pagamento
- ✅ Checkbox de confirmação: "Entendo que o pagamento vai direto"
- ✅ Mensagens claras em PT-BR sobre não custódia
- ✅ Notificações transparentes sobre fluxo de dinheiro

### 10.4 Arquivos Implementados

#### Serviços PIX
- `/src/server/services/pixPaymentService.ts` - Lógica PIX
- `/src/server/api/routers/pix.ts` - Rotas tRPC

#### Serviços WhatsApp
- `/src/server/services/whatsAppService.ts` - Integração Evolution API
- `/src/pages/api/webhooks/evolution.ts` - Webhook handler WhatsApp
- `/src/server/api/services/notificationService.ts` - Sistema multi-canal

#### Componentes UI
- `/src/components/Pix/PixPaymentModal.tsx` - Modal com disclaimer
- `/src/components/Pix/PixPaymentButton.tsx` - Botão PIX

#### Integrações e Webhooks
- `/src/pages/api/webhooks/mercadopago.ts` - Webhook Mercado Pago
- `/src/pages/api/webhooks/evolution.ts` - Webhook Evolution API

#### Database Schema
- `/prisma/schema.prisma` - Modelos:
  - `UserPixKey`, `PixPayment` (PIX)
  - `UserWhatsApp`, `WhatsAppMessage`, `FailedNotification` (WhatsApp)
  - `WhatsAppSettings` (configurações)

#### Scripts e Utilitários
- `/scripts/test-whatsapp.js` - Script de teste WhatsApp
- `/WHATSAPP-SETUP.md` - Documentação de setup
- `/WHATSAPP-IMPLEMENTATION.md` - Detalhes da implementação

#### Configuração
- Variáveis de ambiente para Mercado Pago e Evolution API
- Traduções PIX e WhatsApp em `/public/locales/pt/common.json`

### 10.5 Arquitetura WhatsApp Implementada

#### Fluxo de Notificações
```
Despesa Criada → PIXME → Evolution API → WhatsApp → Usuário
                    ↓
              Push Notification (fallback)
```

#### Fluxo de Comandos
```
Usuário → WhatsApp → Evolution API → Webhook → PIXME → Resposta
```

#### Tipos de Mensagem WhatsApp

**1. Notificação de Despesa:**
```
📊 *PIXME - Nova Despesa*

*João* adicionou uma despesa:

📝 *Despesa:* Churrasco
👥 *Grupo:* Casa
💵 *Total:* R$ 200,00
💰 *Sua parte:* R$ 50,00

[📱 Ver no App] [💳 Pagar via PIX]
```

**2. Pagamento PIX (Atualizado):**
```
💰 *PIXME - Pagamento PIX*

*Valor:* R$ 50,00
*Chave PIX:* joao@banco.com

[💳 Ver QR/Chave] [✅ Já paguei] [🔕 Parar mensagens]

⚠️ *Importante:* O pagamento vai direto para o destinatário.
O PIXME apenas registra que o pagamento foi feito.
```

**3. Comandos Interativos:**
- `saldo` → Mostra saldos atuais
- `ajuda` → Lista comandos disponíveis  
- `parar` → Opt-out das notificações

**4. Confirmação para o Admin:**
```
✅ *PIXME - Confirmação de Pagamento*

*Maria* marcou como pago: R$ 50,00
Por favor, confira sua conta.

[SIM] [NÃO]
```

**5. Lembrete (24h/48h):**
```
⏰ *PIXME - Lembrete*

Pagamento pendente de R$ 50,00.
[💳 Ver QR/Chave] [✅ Já paguei] [🔕 Parar mensagens]
```

#### Sistema de Fallback
1. **Primário**: WhatsApp via Evolution API
2. **Secundário**: Push Notification (web)
3. **Terciário**: Notificação in-app
4. **Retry**: Armazenamento para tentativa posterior

## 11. Modelo de Negócio e Monetização

### 11.1 Estratégia de Receita (SEM Taxa de Transação)
**Freemium Model:**
- **Grátis**: Até 5 membros por grupo
- **Premium (R$ 9,90/mês)**: Grupos até 15 membros, relatórios avançados
- **Pro (R$ 19,90/mês)**: Grupos ilimitados, API access, suporte prioritário

### 11.2 Vantagens Competitivas
**vs. Splitwise:**
- ✅ PIX nativo integrado com QR codes automáticos
- ✅ WhatsApp nativo para notificações e comandos
- ✅ 100% em português brasileiro
- ✅ Sem necessidade de conta bancária no app
- ✅ Pagamentos diretos entre usuários (sem intermediação)

**vs. Apps de Banco:**
- ✅ Especializado em divisão de despesas
- ✅ Multi-banco (funciona com qualquer banco)
- ✅ Histórico detalhado de grupos
- ✅ Cálculo automático de divisões complexas
- ✅ Notificações WhatsApp integradas

**vs. Soluções Genéricas:**
- ✅ WhatsApp como canal principal de comunicação
- ✅ Comandos interativos via chat
- ✅ QR codes PIX enviados automaticamente
- ✅ Sistema de fallback robusto (WhatsApp → Push → In-app)

### 11.3 Métricas de Sucesso
- **MAU (Monthly Active Users)**: Meta 10k em 6 meses
- **Conversão Free→Paid**: Meta 15%
- **Retention Rate**: Meta 70% após 3 meses
- **NPS**: Meta > 50

## 12. Roadmap Futuro

### 12.1 Fase 2 - Melhorias WhatsApp (Q1/2025)
- Onboarding conversacional e móvel (botões) para chave Pix e WhatsApp
- Comandos avançados (criar despesa via WhatsApp)
- Relatórios mensais automáticos via WhatsApp

### 12.2 Fase 3 - PIX Automático (Jun/2025)
- Integração com PIX Automático do Banco Central
- Cobranças recorrentes automáticas
- Split payments direto via PIX
- Lembretes automáticos de pagamento

### 12.3 Fase 4 - Expansão Avançada
- Integração com Open Banking
- Suporte a cartão de crédito virtual
- Marketplace de descontos para grupos
- API pública para integrações terceiras
- Dashboard analytics para administradores

### 12.4 Alternativas de Confirmação (Não-custodial)
- Open Finance (leitura): consentimento do admin para conciliação automática de créditos via agregadores
- PSP Pix (multi-merchant): on-boarding opcional do admin em PSP (Efí/OpenPix/Pagar.me) para webhooks de aprovação (sempre sem custódia)

## 13. Conclusão

### Status Atual: MVP COMPLETO ✅

O PIXME foi implementado com sucesso como uma solução completa de **coordenação de pagamentos** para o mercado brasileiro, com as seguintes conquistas:

#### ✅ Implementações Concluídas:
1. **Modelo de Coordenação**: Pagamentos vão DIRETO entre usuários (sem custódia)
2. **Integração Mercado Pago**: Webhooks automáticos para confirmação PIX
3. **Integração WhatsApp**: Notificações e comandos via Evolution API
4. **Sistema Multi-Canal**: WhatsApp + Push + In-app notifications
5. **Interface 100% PT-BR**: Adaptada para contexto brasileiro
6. **Disclaimers Transparentes**: Usuários entendem o fluxo de dinheiro
7. **Segurança Jurídica**: Não requer licença de Instituição de Pagamento
8. **Infraestrutura Robusta**: Sistema de fallback e retry automático

#### 🎯 Diferenciais Únicos:
- **Primeiro app brasileiro** de divisão de despesas com PIX + WhatsApp nativo
- **Zero risco financeiro** - não processamos pagamentos
- **Comunicação natural** - WhatsApp como canal principal
- **Modelo viral** - cada grupo traz novos usuários
- **Monetização via assinatura** - não taxa de transação
- **Infraestrutura existente** - aproveita Evolution API em produção

#### 📊 Próximos Passos:
1. **Deploy em produção** e **monitoramento** (webhooks/WhatsApp)
2. **Onboarding conversacional** do admin (chave Pix + WhatsApp + lembretes)
3. **Lembretes + horário de silêncio** (24h/48h; America/Recife 22:00–08:00)
4. **Beta testing** com grupos pequenos via WhatsApp
5. **Caminho de conformidade WhatsApp** (Cloud API opcional para clientes empresariais)
6. **Marketing viral** via grupos existentes

#### 🚀 Estado de Produção:
- ✅ **Código completo** e testado
- ✅ **Webhooks configurados** e funcionando
- ✅ **Evolution API integrada** e ativa
- ✅ **Sistema de fallback** implementado
- ✅ **Documentação completa** disponível

O PIXME está posicionado para se tornar o **"Splitwise brasileiro"**, sendo o primeiro app a combinar divisão de despesas + PIX + WhatsApp de forma nativa, aproveitando o timing perfeito com o lançamento do PIX Automático em junho/2025 e a crescente adoção do WhatsApp como ferramenta de negócios no Brasil.

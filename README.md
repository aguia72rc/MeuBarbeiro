# ✂ MeuBarbeiro

App de **agendamento para barbearia** com login de cliente, escolha de horário,
perfil de um único barbeiro e **pagamento integrado**.

Feito com **Next.js 14 (App Router) + TypeScript**, **Prisma + SQLite** e
**Stripe** (com modo de demonstração embutido, sem precisar de chaves).

---

## Funcionalidades

- 👤 **Login e cadastro de clientes** (sessão via JWT em cookie httpOnly, senha com bcrypt)
- 🧔 **Perfil do barbeiro** — foto, bio, endereço, contato, horário de funcionamento
- 💈 **Serviços** com preço e duração (corte, barba, combo, etc.)
- 🗓️ **Escolha de horário** — agenda gerada a partir do expediente do barbeiro,
  respeitando a duração do serviço e **evitando conflitos/duplo agendamento**
- 💳 **Pagamento integrado** via Stripe Checkout
  - Sem chaves configuradas, entra em **modo demonstração** (pagamento simulado e aprovado)
- 📋 **Meus horários** — cliente vê, paga pendências e cancela agendamentos

---

## Como rodar

```bash
# 1. Instale as dependências
npm install

# 2. Configure o ambiente
cp .env.example .env
#   (o padrão já funciona com SQLite + modo demonstração de pagamento)

# 3. Crie o banco e popule os dados iniciais
npm run setup      # prisma db push + seed

# 4. Suba a aplicação
npm run dev
```

Acesse http://localhost:3000

### Conta de demonstração

| E-mail            | Senha    |
| ----------------- | -------- |
| cliente@demo.com  | demo1234 |

---

## Pagamento

Por padrão o app roda em **modo demonstração**: ao clicar em *pagar*, o
pagamento é simulado e o agendamento é confirmado — ótimo para testar o fluxo
completo sem cartão.

Para usar o **Stripe de verdade** (modo de teste), preencha no `.env`:

```env
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
# opcional, para confirmação automática via webhook:
STRIPE_WEBHOOK_SECRET="whsec_..."
```

Cartão de teste do Stripe: `4242 4242 4242 4242`, validade futura, qualquer CVC.

O webhook (opcional) fica em `POST /api/webhook`.

---

## Estrutura

```
prisma/
  schema.prisma     # User, Barber, Service, Booking
  seed.ts           # barbeiro + serviços + cliente demo
src/
  app/
    page.tsx                    # perfil do barbeiro + serviços
    login/ cadastro/            # autenticação do cliente
    agendar/                    # fluxo de agendamento (serviço -> data -> hora -> pagar)
    meus-agendamentos/          # histórico do cliente
    pagamento/sucesso|cancelado # retorno do checkout
    api/                        # auth, availability, bookings, checkout, payment, webhook
  components/                   # Header, BookingFlow, BookingList
  lib/                          # prisma, session (JWT), availability, payment, format
```

## Ajustes rápidos

- **Dados do barbeiro / serviços / expediente:** edite `prisma/seed.ts` e rode
  `npm run setup`, ou altere direto no banco.
- **Horário de funcionamento e dias de trabalho:** campos `openHour`,
  `closeHour`, `slotMinutes` e `workingDays` no modelo `Barber`.

# ✂ MeuBarbeiro

App de **agendamento para barbearia** com login de cliente, escolha de horário,
perfil de um único barbeiro e **pagamento integrado**.

Feito com **Next.js 14 (App Router) + TypeScript**, **Prisma + PostgreSQL** e
**Stripe** (com modo de demonstração embutido, sem precisar de chaves).

---

## Deploy na Vercel (1 clique)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Faguia72rc%2FMeuBarbeiro&project-name=meubarbeiro&repository-name=meubarbeiro&env=AUTH_SECRET,NEXT_PUBLIC_APP_URL&envDescription=AUTH_SECRET%3A%20chave%20aleatoria%20para%20assinar%20a%20sessao%20(openssl%20rand%20-base64%2032).%20NEXT_PUBLIC_APP_URL%3A%20a%20URL%20do%20deploy.&stores=%5B%7B%22type%22%3A%22postgres%22%7D%5D)

Passos:

1. Clique no botão acima (ou em **vercel.com/new** importe o repositório).
2. Quando pedir **Storage**, adicione **Postgres (Neon)** — a Vercel injeta
   `POSTGRES_PRISMA_URL` e `POSTGRES_URL_NON_POOLING` automaticamente.
3. Preencha as variáveis:
   - `AUTH_SECRET` — chave aleatória (`openssl rand -base64 32`)
   - `NEXT_PUBLIC_APP_URL` — a URL do seu deploy (ex.: `https://meubarbeiro.vercel.app`)
   - _(opcional)_ chaves do **Stripe** para pagamento real; sem elas, roda em modo demonstração
4. **Deploy.** No build, o app roda `prisma migrate deploy` + seed automaticamente
   (script `vercel-build`), então já sobe com o barbeiro e os serviços cadastrados.

> O cliente de demonstração **não** é criado em produção. Para criá-lo mesmo
> assim, defina `SEED_DEMO_USER=true`. Caso contrário, basta se cadastrar pelo app.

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

Para rodar local você precisa de um **PostgreSQL**. O jeito mais rápido é criar
um banco gratuito no [Neon](https://neon.tech) e usar a mesma URL nas duas
variáveis `POSTGRES_*`. (Também funciona um Postgres via Docker.)

```bash
# 1. Instale as dependências
npm install

# 2. Configure o ambiente
cp .env.example .env
#   edite o .env e cole a URL do seu Postgres em POSTGRES_PRISMA_URL
#   e POSTGRES_URL_NON_POOLING (pode ser a mesma)

# 3. Aplique as migrations e popule os dados iniciais
npm run setup      # prisma migrate deploy + seed

# 4. Suba a aplicação
npm run dev
```

Acesse http://localhost:3000. Fora de produção, o seed cria uma conta de
demonstração (abaixo) e o pagamento roda em modo demonstração.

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

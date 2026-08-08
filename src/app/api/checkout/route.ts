import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { stripe, isDemoMode, appUrl } from "@/lib/payment";

const schema = z.object({ bookingId: z.string().min(1) });

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: parsed.data.bookingId },
    include: { service: true },
  });
  if (!booking || booking.userId !== session.userId) {
    return NextResponse.json(
      { error: "Agendamento não encontrado" },
      { status: 404 }
    );
  }
  if (booking.payment === "PAID") {
    return NextResponse.json(
      { error: "Este agendamento já foi pago." },
      { status: 400 }
    );
  }

  // ---- Modo demonstracao (sem chaves do Stripe) ----
  if (isDemoMode || !stripe) {
    return NextResponse.json({
      demo: true,
      url: `${appUrl()}/pagamento/sucesso?booking=${booking.id}&demo=1`,
    });
  }

  // ---- Stripe Checkout (modo de teste) ----
  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "brl",
          unit_amount: booking.priceCents,
          product_data: {
            name: booking.service.name,
            description: "Agendamento na barbearia MeuBarbeiro",
          },
        },
      },
    ],
    metadata: { bookingId: booking.id },
    success_url: `${appUrl()}/pagamento/sucesso?booking=${booking.id}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl()}/pagamento/cancelado?booking=${booking.id}`,
  });

  await prisma.booking.update({
    where: { id: booking.id },
    data: { paymentRef: checkout.id },
  });

  return NextResponse.json({ url: checkout.url });
}

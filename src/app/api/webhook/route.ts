import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/payment";

/**
 * Webhook do Stripe (opcional). Confirma o pagamento de forma assíncrona.
 * Configure STRIPE_WEBHOOK_SECRET e aponte o Stripe CLI/painel para /api/webhook.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ error: "Webhook não configurado" }, { status: 400 });
  }

  const sig = req.headers.get("stripe-signature");
  const payload = await req.text();

  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, sig ?? "", secret);
  } catch (err) {
    return NextResponse.json(
      { error: `Assinatura inválida: ${(err as Error).message}` },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const cs = event.data.object as { metadata?: { bookingId?: string } };
    const bookingId = cs.metadata?.bookingId;
    if (bookingId) {
      await prisma.booking.updateMany({
        where: { id: bookingId },
        data: { payment: "PAID", status: "CONFIRMED" },
      });
    }
  }

  return NextResponse.json({ received: true });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { stripe, isDemoMode } from "@/lib/payment";

const schema = z.object({
  bookingId: z.string().min(1),
  sessionId: z.string().optional(),
  demo: z.boolean().optional(),
});

/**
 * Confirma o pagamento de um agendamento.
 * - Modo demo: aprova diretamente.
 * - Modo Stripe: valida a sessao de checkout antes de confirmar.
 */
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
  });
  if (!booking || booking.userId !== session.userId) {
    return NextResponse.json(
      { error: "Agendamento não encontrado" },
      { status: 404 }
    );
  }
  if (booking.payment === "PAID") {
    return NextResponse.json({ ok: true, alreadyPaid: true });
  }

  let approved = false;

  if (isDemoMode || parsed.data.demo || !stripe) {
    approved = true;
  } else if (parsed.data.sessionId) {
    try {
      const cs = await stripe.checkout.sessions.retrieve(parsed.data.sessionId);
      approved =
        cs.payment_status === "paid" &&
        cs.metadata?.bookingId === booking.id;
    } catch {
      approved = false;
    }
  }

  if (!approved) {
    return NextResponse.json(
      { error: "Pagamento não confirmado." },
      { status: 402 }
    );
  }

  await prisma.booking.update({
    where: { id: booking.id },
    data: { payment: "PAID", status: "CONFIRMED" },
  });

  return NextResponse.json({ ok: true });
}

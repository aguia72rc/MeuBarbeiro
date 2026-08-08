import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const schema = z.object({
  serviceId: z.string().min(1),
  startsAt: z.string().datetime(),
});

// Lista os agendamentos do cliente logado
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const bookings = await prisma.booking.findMany({
    where: { userId: session.userId },
    include: { service: true, barber: true },
    orderBy: { startsAt: "desc" },
  });

  return NextResponse.json({ bookings });
}

// Cria um agendamento (status PENDENTE, aguardando pagamento)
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

  const { serviceId, startsAt } = parsed.data;
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || !service.active) {
    return NextResponse.json(
      { error: "Serviço indisponível" },
      { status: 404 }
    );
  }

  const start = new Date(startsAt);
  if (start.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "Escolha um horário futuro." },
      { status: 400 }
    );
  }
  const end = new Date(start.getTime() + service.durationMin * 60000);

  // Verificacao anti sobreposicao + criacao atomica
  try {
    const booking = await prisma.$transaction(async (tx) => {
      const conflict = await tx.booking.findFirst({
        where: {
          barberId: service.barberId,
          status: { not: "CANCELLED" },
          startsAt: { lt: end },
          endsAt: { gt: start },
        },
      });
      if (conflict) {
        throw new Error("SLOT_TAKEN");
      }

      return tx.booking.create({
        data: {
          userId: session.userId,
          barberId: service.barberId,
          serviceId: service.id,
          startsAt: start,
          endsAt: end,
          priceCents: service.priceCents,
          status: "PENDING",
          payment: "UNPAID",
        },
      });
    });

    return NextResponse.json({ ok: true, bookingId: booking.id });
  } catch (e) {
    if (e instanceof Error && e.message === "SLOT_TAKEN") {
      return NextResponse.json(
        { error: "Este horário acabou de ser reservado. Escolha outro." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Não foi possível agendar. Tente novamente." },
      { status: 500 }
    );
  }
}

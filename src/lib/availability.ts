import { prisma } from "@/lib/prisma";

export type Slot = {
  /** ISO string do inicio do horario */
  startsAt: string;
  /** rotulo "HH:MM" */
  label: string;
  available: boolean;
};

/**
 * Monta uma data local (fuso do servidor) a partir de ano/mes/dia + hora/min.
 */
function buildDate(y: number, m: number, d: number, h: number, min: number) {
  return new Date(y, m, d, h, min, 0, 0);
}

/**
 * Calcula os horarios disponiveis do barbeiro para um dado dia (YYYY-MM-DD)
 * e uma duracao de servico (em minutos).
 */
export async function getAvailableSlots(
  dateStr: string,
  durationMin: number
): Promise<{ slots: Slot[]; closed: boolean }> {
  const barber = await prisma.barber.findFirst();
  if (!barber) return { slots: [], closed: true };

  const [y, mo, d] = dateStr.split("-").map(Number);
  if (!y || !mo || !d) return { slots: [], closed: true };

  const dayDate = buildDate(y, mo - 1, d, 0, 0);
  const weekday = dayDate.getDay();

  const workingDays = barber.workingDays
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => !Number.isNaN(n));

  if (!workingDays.includes(weekday)) {
    return { slots: [], closed: true };
  }

  // Agendamentos existentes do dia que ocupam a agenda
  const dayStart = buildDate(y, mo - 1, d, 0, 0);
  const dayEnd = buildDate(y, mo - 1, d, 23, 59);
  const existing = await prisma.booking.findMany({
    where: {
      barberId: barber.id,
      startsAt: { gte: dayStart, lte: dayEnd },
      status: { not: "CANCELLED" },
    },
    select: { startsAt: true, endsAt: true },
  });

  const now = new Date();
  const slots: Slot[] = [];

  for (
    let minutes = barber.openHour * 60;
    minutes + durationMin <= barber.closeHour * 60;
    minutes += barber.slotMinutes
  ) {
    const h = Math.floor(minutes / 60);
    const min = minutes % 60;
    const start = buildDate(y, mo - 1, d, h, min);
    const end = new Date(start.getTime() + durationMin * 60000);

    // Passado nao esta disponivel
    let available = start.getTime() > now.getTime();

    // Conflito com agendamento existente (sobreposicao de intervalos)
    if (available) {
      for (const b of existing) {
        const bs = new Date(b.startsAt).getTime();
        const be = new Date(b.endsAt).getTime();
        if (start.getTime() < be && end.getTime() > bs) {
          available = false;
          break;
        }
      }
    }

    slots.push({
      startsAt: start.toISOString(),
      label: `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`,
      available,
    });
  }

  return { slots, closed: false };
}

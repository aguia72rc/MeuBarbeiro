import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { BookingFlow } from "@/components/BookingFlow";

export const dynamic = "force-dynamic";

export default async function AgendarPage() {
  const [barber, session] = await Promise.all([
    prisma.barber.findFirst({
      include: {
        services: { where: { active: true }, orderBy: { priceCents: "asc" } },
      },
    }),
    getSession(),
  ]);

  if (!barber) {
    return (
      <main className="container section">
        <div className="card empty">Barbearia não configurada.</div>
      </main>
    );
  }

  const services = barber.services.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    priceCents: s.priceCents,
    durationMin: s.durationMin,
  }));

  return (
    <main className="container section">
      <h1 className="section-title">Agendar horário</h1>
      <p className="section-sub">
        Com {barber.name} · {barber.openHour}h às {barber.closeHour}h
      </p>
      <BookingFlow services={services} loggedIn={!!session} />
    </main>
  );
}

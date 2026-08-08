import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { BookingList } from "@/components/BookingList";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=/meus-agendamentos");
  }

  const bookings = await prisma.booking.findMany({
    where: { userId: session.userId },
    include: { service: true },
    orderBy: { startsAt: "desc" },
  });

  const items = bookings.map((b) => ({
    id: b.id,
    serviceName: b.service.name,
    startsAt: b.startsAt.toISOString(),
    status: b.status,
    payment: b.payment,
    priceCents: b.priceCents,
  }));

  return (
    <main className="container section">
      <h1 className="section-title">Meus horários</h1>
      <p className="section-sub">Olá, {session.name.split(" ")[0]} 👋</p>
      <BookingList items={items} />
    </main>
  );
}

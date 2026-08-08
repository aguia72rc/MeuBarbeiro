import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatBRL } from "@/lib/format";
import { weekdayName } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const barber = await prisma.barber.findFirst({
    include: {
      services: {
        where: { active: true },
        orderBy: { priceCents: "asc" },
      },
    },
  });

  if (!barber) {
    return (
      <main className="container section">
        <div className="card empty">
          Barbearia ainda não configurada. Rode <code>npm run setup</code> para
          popular os dados.
        </div>
      </main>
    );
  }

  const workingDays = barber.workingDays
    .split(",")
    .map((d) => weekdayName(Number(d)))
    .filter(Boolean)
    .join(", ");

  return (
    <main>
      {/* Perfil do barbeiro */}
      <section className="container">
        <div className="hero">
          {barber.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="hero-photo" src={barber.photoUrl} alt={barber.name} />
          ) : (
            <div className="hero-photo" style={{ display: "grid", placeItems: "center", fontSize: "3rem" }}>
              ✂
            </div>
          )}
          <div>
            <h1>{barber.name}</h1>
            <p className="title">{barber.title}</p>
            <p className="bio">{barber.bio}</p>
            <div className="meta">
              {barber.address && <span>📍 {barber.address}</span>}
              {barber.phone && <span>📞 {barber.phone}</span>}
              {barber.instagram && <span>📸 {barber.instagram}</span>}
            </div>
            <div className="spacer" />
            <div className="meta">
              <span>
                🕒 {barber.openHour}h às {barber.closeHour}h · {workingDays}
              </span>
            </div>
            <div className="spacer" />
            <Link href="/agendar" className="btn btn-primary btn-lg">
              Agendar horário
            </Link>
          </div>
        </div>
      </section>

      {/* Servicos */}
      <section className="container section">
        <h2 className="section-title">Serviços</h2>
        <p className="section-sub">
          Escolha o serviço na hora de agendar. Preços à vista.
        </p>
        <div className="grid services">
          {barber.services.map((s) => (
            <div className="card service" key={s.id}>
              <div>
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                <span className="dur">⏱ {s.durationMin} min</span>
              </div>
              <div className="price">{formatBRL(s.priceCents)}</div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

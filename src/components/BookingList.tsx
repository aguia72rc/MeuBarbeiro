"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatBRL } from "@/lib/format";

type Item = {
  id: string;
  serviceName: string;
  startsAt: string;
  status: string; // PENDING | CONFIRMED | CANCELLED
  payment: string; // UNPAID | PAID | REFUNDED
  priceCents: number;
};

function statusBadge(item: Item) {
  if (item.status === "CANCELLED")
    return <span className="badge badge-cancelled">Cancelado</span>;
  if (item.payment === "PAID")
    return <span className="badge badge-paid">Confirmado · Pago</span>;
  return <span className="badge badge-pending">Aguardando pagamento</span>;
}

export function BookingList({ items }: { items: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function pay(id: string) {
    setBusy(id);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId: id }),
    });
    const data = await res.json();
    if (res.ok && data.url) {
      window.location.href = data.url;
    } else {
      setBusy(null);
      alert(data.error || "Falha ao iniciar pagamento.");
    }
  }

  async function cancel(id: string) {
    if (!confirm("Deseja realmente cancelar este agendamento?")) return;
    setBusy(id);
    const res = await fetch(`/api/bookings/${id}`, { method: "DELETE" });
    setBusy(null);
    if (res.ok) router.refresh();
    else alert("Não foi possível cancelar.");
  }

  if (items.length === 0) {
    return (
      <div className="card empty">
        <p>Você ainda não tem agendamentos.</p>
        <Link href="/agendar" className="btn btn-primary">
          Agendar agora
        </Link>
      </div>
    );
  }

  return (
    <div className="grid">
      {items.map((it) => {
        const past = new Date(it.startsAt).getTime() < Date.now();
        const canPay =
          it.status !== "CANCELLED" && it.payment !== "PAID" && !past;
        const canCancel = it.status !== "CANCELLED" && !past;
        return (
          <div className="card booking-item" key={it.id}>
            <div>
              <h3 style={{ margin: "0 0 4px" }}>{it.serviceName}</h3>
              <div className="when">
                {new Date(it.startsAt).toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "2-digit",
                  month: "long",
                })}{" "}
                às{" "}
                {new Date(it.startsAt).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
              <div style={{ marginTop: 8 }}>{statusBadge(it)}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="price" style={{ color: "var(--accent)", fontWeight: 800, marginBottom: 10 }}>
                {formatBRL(it.priceCents)}
              </div>
              {canPay && (
                <button
                  className="btn btn-primary"
                  onClick={() => pay(it.id)}
                  disabled={busy === it.id}
                  style={{ marginRight: 8 }}
                >
                  {busy === it.id ? "..." : "Pagar"}
                </button>
              )}
              {canCancel && (
                <button
                  className="btn btn-danger"
                  onClick={() => cancel(it.id)}
                  disabled={busy === it.id}
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

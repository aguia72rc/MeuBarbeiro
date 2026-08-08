"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatBRL } from "@/lib/format";

type Service = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  durationMin: number;
};

type Slot = { startsAt: string; label: string; available: boolean };

function nextDays(count: number) {
  const days: { value: string; day: string; weekday: string }[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
    days.push({
      value,
      day: String(d.getDate()),
      weekday: d
        .toLocaleDateString("pt-BR", { weekday: "short" })
        .replace(".", ""),
    });
  }
  return days;
}

export function BookingFlow({
  services,
  loggedIn,
}: {
  services: Service[];
  loggedIn: boolean;
}) {
  const router = useRouter();
  const days = useMemo(() => nextDays(14), []);

  const [service, setService] = useState<Service | null>(null);
  const [date, setDate] = useState<string>(days[0].value);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [closed, setClosed] = useState(false);
  const [slot, setSlot] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Carrega horarios sempre que servico ou data mudam
  useEffect(() => {
    if (!service) return;
    setSlot(null);
    setLoadingSlots(true);
    fetch(`/api/availability?date=${date}&serviceId=${service.id}`)
      .then((r) => r.json())
      .then((data) => {
        setSlots(data.slots || []);
        setClosed(!!data.closed);
      })
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [service, date]);

  async function confirm() {
    if (!service || !slot) return;
    setError("");

    if (!loggedIn) {
      router.push("/login?next=/agendar");
      return;
    }

    setSubmitting(true);
    // 1) cria o agendamento (pendente)
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: service.id, startsAt: slot }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSubmitting(false);
      setError(data.error || "Não foi possível agendar.");
      // recarrega horarios em caso de conflito
      if (res.status === 409 && service) {
        setLoadingSlots(true);
        const r = await fetch(
          `/api/availability?date=${date}&serviceId=${service.id}`
        );
        const d = await r.json();
        setSlots(d.slots || []);
        setLoadingSlots(false);
      }
      return;
    }

    // 2) inicia o checkout de pagamento
    const pay = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId: data.bookingId }),
    });
    const payData = await pay.json();
    setSubmitting(false);
    if (!pay.ok || !payData.url) {
      setError(payData.error || "Falha ao iniciar o pagamento.");
      return;
    }
    window.location.href = payData.url;
  }

  const stepService = !!service;
  const stepTime = !!slot;

  return (
    <div>
      <div className="steps">
        <div className={`step ${!stepService ? "active" : ""}`}>
          <b>PASSO 1</b>
          Escolha o serviço
        </div>
        <div className={`step ${stepService && !stepTime ? "active" : ""}`}>
          <b>PASSO 2</b>
          Data e horário
        </div>
        <div className={`step ${stepTime ? "active" : ""}`}>
          <b>PASSO 3</b>
          Confirmar e pagar
        </div>
      </div>

      {/* Passo 1 - servico */}
      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>1. Qual serviço você quer?</h3>
        <div className="grid option-grid">
          {services.map((s) => (
            <button
              key={s.id}
              className={`option ${service?.id === s.id ? "selected" : ""}`}
              onClick={() => setService(s)}
            >
              <h4>{s.name}</h4>
              <small>
                {formatBRL(s.priceCents)} · {s.durationMin} min
              </small>
            </button>
          ))}
        </div>
      </div>

      {/* Passo 2 - data e hora */}
      {service && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>2. Escolha a data</h3>
          <div className="dates">
            {days.map((d) => (
              <button
                key={d.value}
                className={`date-chip ${date === d.value ? "selected" : ""}`}
                onClick={() => setDate(d.value)}
              >
                <small>{d.weekday}</small>
                <b>{d.day}</b>
              </button>
            ))}
          </div>

          <div className="spacer" />
          <h3>Horários disponíveis</h3>
          {loadingSlots ? (
            <p className="muted-link">Carregando horários...</p>
          ) : closed ? (
            <div className="alert alert-info">
              A barbearia não abre neste dia. Escolha outra data.
            </div>
          ) : slots.filter((s) => s.available).length === 0 ? (
            <div className="alert alert-info">
              Nenhum horário livre nesta data. Tente outro dia.
            </div>
          ) : (
            <div className="slots">
              {slots.map((s) => (
                <button
                  key={s.startsAt}
                  className={`slot ${slot === s.startsAt ? "selected" : ""}`}
                  disabled={!s.available}
                  onClick={() => setSlot(s.startsAt)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Passo 3 - resumo */}
      {service && slot && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>3. Confirmação</h3>
          <div className="summary-row">
            <span className="k">Serviço</span>
            <span>{service.name}</span>
          </div>
          <div className="summary-row">
            <span className="k">Data e hora</span>
            <span style={{ textTransform: "capitalize" }}>
              {new Date(slot).toLocaleDateString("pt-BR", {
                weekday: "long",
                day: "2-digit",
                month: "long",
              })}{" "}
              às{" "}
              {new Date(slot).toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <div className="summary-row">
            <span className="k">Duração</span>
            <span>{service.durationMin} min</span>
          </div>
          <div className="summary-row">
            <span className="k">Total</span>
            <span className="summary-total">{formatBRL(service.priceCents)}</span>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginTop: 14 }}>
              {error}
            </div>
          )}

          {!loggedIn && (
            <div className="alert alert-info" style={{ marginTop: 14 }}>
              Você precisará entrar na sua conta para concluir o pagamento.
            </div>
          )}

          <div className="spacer" />
          <button
            className="btn btn-primary btn-block btn-lg"
            onClick={confirm}
            disabled={submitting}
          >
            {submitting
              ? "Processando..."
              : `Ir para o pagamento · ${formatBRL(service.priceCents)}`}
          </button>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function SuccessInner() {
  const params = useSearchParams();
  const bookingId = params.get("booking");
  const sessionId = params.get("session_id") || undefined;
  const demo = params.get("demo") === "1";

  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!bookingId) {
      setState("error");
      setMessage("Agendamento não informado.");
      return;
    }
    fetch("/api/payment/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, sessionId, demo }),
    })
      .then(async (r) => {
        const data = await r.json();
        if (r.ok) {
          setState("ok");
        } else {
          setState("error");
          setMessage(data.error || "Não foi possível confirmar o pagamento.");
        }
      })
      .catch(() => {
        setState("error");
        setMessage("Erro de rede ao confirmar o pagamento.");
      });
  }, [bookingId, sessionId, demo]);

  if (state === "loading") {
    return (
      <div className="center-page">
        <div>
          <div className="icon-badge icon-warn">⏳</div>
          <h1>Confirmando pagamento...</h1>
          <p className="section-sub">Só um instante.</p>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="center-page">
        <div>
          <div className="icon-badge icon-warn">⚠️</div>
          <h1>Ops!</h1>
          <p className="section-sub">{message}</p>
          <Link href="/meus-agendamentos" className="btn btn-primary">
            Ver meus horários
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="center-page">
      <div>
        <div className="icon-badge icon-success">✅</div>
        <h1>Pagamento confirmado!</h1>
        <p className="section-sub">
          {demo
            ? "Pagamento simulado (modo demonstração) aprovado. Seu horário está reservado!"
            : "Seu horário está reservado. Nos vemos em breve! ✂"}
        </p>
        <Link href="/meus-agendamentos" className="btn btn-primary btn-lg">
          Ver meus horários
        </Link>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={null}>
      <SuccessInner />
    </Suspense>
  );
}

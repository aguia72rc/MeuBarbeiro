import Link from "next/link";

export default function CancelledPage() {
  return (
    <div className="center-page">
      <div>
        <div className="icon-badge icon-warn">↩️</div>
        <h1>Pagamento cancelado</h1>
        <p className="section-sub">
          Seu horário ficou como <b>aguardando pagamento</b>. Você pode concluir
          o pagamento a qualquer momento em “Meus horários”.
        </p>
        <Link href="/meus-agendamentos" className="btn btn-primary">
          Ver meus horários
        </Link>
      </div>
    </div>
  );
}

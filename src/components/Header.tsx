"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export function Header({ user }: { user: { name: string } | null }) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="header">
      <div className="container header-inner">
        <Link href="/" className="brand">
          <span className="logo">✂</span>
          Meu<em>Barbeiro</em>
        </Link>
        <nav className="nav">
          <Link href="/agendar" className="btn btn-ghost">
            Agendar
          </Link>
          {user ? (
            <>
              <Link href="/meus-agendamentos" className="btn btn-ghost">
                Meus horários
              </Link>
              <button className="btn" onClick={logout}>
                Sair
              </button>
            </>
          ) : (
            <Link href="/login" className="btn btn-primary">
              Entrar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

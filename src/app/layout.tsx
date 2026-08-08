import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "MeuBarbeiro — Agende seu horário",
  description:
    "Agendamento online na barbearia: escolha o serviço, o horário e pague de forma segura.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <html lang="pt-BR">
      <body>
        <Header user={session ? { name: session.name } : null} />
        {children}
        <footer className="footer">
          <div className="container">
            MeuBarbeiro © {new Date().getFullYear()} · Agendamento online para
            barbearia
          </div>
        </footer>
      </body>
    </html>
  );
}

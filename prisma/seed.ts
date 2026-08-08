import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // ---- Barbeiro unico ----
  let barber = await prisma.barber.findFirst();
  if (!barber) {
    barber = await prisma.barber.create({
      data: {
        name: "Rafael Nunes",
        title: "Barbeiro & Especialista em Barba",
        bio: "Há mais de 10 anos transformando cortes em confiança. Atendimento personalizado, ambiente climatizado e aquele café por conta da casa. Agende seu horário e venha renovar o visual.",
        photoUrl:
          "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=400&q=80",
        phone: "(11) 90000-0000",
        address: "Rua das Tesouras, 123 - Centro, São Paulo/SP",
        instagram: "@rafael.barbearia",
        openHour: 9,
        closeHour: 19,
        slotMinutes: 30,
        workingDays: "1,2,3,4,5,6", // seg a sab
      },
    });
    console.log("Barbeiro criado:", barber.name);
  }

  // ---- Servicos ----
  const count = await prisma.service.count({ where: { barberId: barber.id } });
  if (count === 0) {
    await prisma.service.createMany({
      data: [
        {
          barberId: barber.id,
          name: "Corte de Cabelo",
          description: "Corte na máquina e tesoura, finalização e styling.",
          priceCents: 5000,
          durationMin: 30,
        },
        {
          barberId: barber.id,
          name: "Barba Completa",
          description: "Toalha quente, navalha e hidratação.",
          priceCents: 4000,
          durationMin: 30,
        },
        {
          barberId: barber.id,
          name: "Corte + Barba",
          description: "O combo completo para renovar o visual.",
          priceCents: 8000,
          durationMin: 60,
        },
        {
          barberId: barber.id,
          name: "Pezinho / Acabamento",
          description: "Retoque rápido de contornos e pezinho.",
          priceCents: 2500,
          durationMin: 30,
        },
      ],
    });
    console.log("Servicos criados.");
  }

  // ---- Cliente de demonstracao ----
  // Por seguranca, o cliente demo NAO e criado em producao (evita uma
  // credencial conhecida no site publicado). Para criar mesmo em producao,
  // defina SEED_DEMO_USER=true.
  const seedDemo =
    process.env.SEED_DEMO_USER === "true" ||
    process.env.NODE_ENV !== "production";

  if (seedDemo) {
    const demoEmail = "cliente@demo.com";
    const existing = await prisma.user.findUnique({
      where: { email: demoEmail },
    });
    if (!existing) {
      await prisma.user.create({
        data: {
          name: "Cliente Demo",
          email: demoEmail,
          phone: "(11) 91111-1111",
          password: await bcrypt.hash("demo1234", 10),
        },
      });
      console.log("Cliente demo criado -> cliente@demo.com / demo1234");
    }
  } else {
    console.log("Producao: cliente demo nao criado (SEED_DEMO_USER!=true).");
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

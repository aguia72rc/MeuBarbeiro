import { NextResponse } from "next/server";
import { getAvailableSlots } from "@/lib/availability";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date"); // YYYY-MM-DD
  const serviceId = searchParams.get("serviceId");

  if (!date) {
    return NextResponse.json({ error: "Data obrigatória" }, { status: 400 });
  }

  let durationMin = 30;
  if (serviceId) {
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (service) durationMin = service.durationMin;
  }

  const { slots, closed } = await getAvailableSlots(date, durationMin);
  return NextResponse.json({ slots, closed });
}

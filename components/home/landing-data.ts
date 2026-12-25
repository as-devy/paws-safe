import "server-only";
import { prisma } from "@/lib/prisma";
import { normalizeCategory } from "@/lib/pets";

export async function loadLandingPets() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const pets = await Promise.race([
      prisma.pets.findMany({
        where: { requested: false },
        orderBy: [{ emergency: "desc" }, { created_at: "desc" }, { id: "desc" }],
        take: 3,
        select: { id: true, name: true, category: true, city: true, img: true, status: true, emergency: true },
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Featured pets query timed out")), 4500);
      }),
    ]);
    return pets.map((pet) => ({ ...pet, category: normalizeCategory(pet.category) }));
  } catch {
    console.warn("[home] featured pets temporarily unavailable");
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

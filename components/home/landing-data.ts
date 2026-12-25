import "server-only";
import { prisma } from "@/lib/prisma";
import { normalizeCategory } from "@/lib/pets";

async function optionalLandingQuery<T>(label: string, query: () => Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      query(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Landing page query timed out")), 4500);
      }),
    ]);
  } catch {
    console.warn(`[home] ${label} temporarily unavailable`);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function loadLandingPets() {
  const pets = await optionalLandingQuery("featured pets", () => prisma.pets.findMany({
    where: { requested: false },
    orderBy: [{ emergency: "desc" }, { created_at: "desc" }, { id: "desc" }],
    take: 3,
    select: { id: true, name: true, category: true, city: true, img: true, status: true, emergency: true },
  }));
  return pets?.map((pet) => ({ ...pet, category: normalizeCategory(pet.category) })) ?? null;
}

export async function loadLandingCategories() {
  const groups = await optionalLandingQuery("browse categories", () => prisma.pets.groupBy({
    by: ["category", "status"],
    where: { requested: false },
  }));
  return groups?.map((group) => ({ category: normalizeCategory(group.category), status: group.status })) ?? [];
}

import "server-only";
import { prisma } from "@/lib/prisma";
import { normalizeCategory } from "@/lib/pets";

async function optionalLiveData<T>(label: string, query: () => Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      query(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Live data timed out")), 4500);
      }),
    ]);
  } catch {
    console.warn(`[home] ${label} temporarily unavailable`);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function loadLandingData() {
  const [pets, groups] = await Promise.all([
    optionalLiveData("featured pets", () => prisma.pets.findMany({
      where: { requested: false },
      orderBy: [{ emergency: "desc" }, { created_at: "desc" }, { id: "desc" }],
      take: 3,
      select: { id: true, name: true, category: true, city: true, img: true, status: true, emergency: true },
    })),
    optionalLiveData("community counts", () => prisma.pets.groupBy({
      by: ["status", "requested"],
      _count: { _all: true },
    })),
  ]);

  const counts = groups?.reduce((totals, group) => {
    const key = !group.requested ? "waiting" : group.status === "adoption" ? "adoption" : "foster";
    totals[key] += group._count._all;
    return totals;
  }, { waiting: 0, adoption: 0, foster: 0 }) ?? null;

  return {
    pets: pets?.map((pet) => ({ ...pet, category: normalizeCategory(pet.category) })) ?? null,
    counts,
  };
}

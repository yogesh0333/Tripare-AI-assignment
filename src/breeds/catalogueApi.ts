import { CatalogueBreed } from "./CatalogueContext";
const API = "https://dogapi.dog/api/v2";
type Page = {
  data?: CatalogueBreed[];
  meta?: { pagination?: { last?: number } };
};
async function retry<T>(request: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await request();
    } catch (error) {
      lastError = error;
      if (attempt < 2)
        await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** attempt));
    }
  }
  throw lastError;
}
export async function loadCatalogue(): Promise<CatalogueBreed[]> {
  const page = (number: number) =>
    retry(async () => {
      const response = await fetch(
        `${API}/breeds?page[number]=${number}&page[size]=48`,
      );
      if (!response.ok) throw new Error(`Sync failed (${response.status})`);
      return response.json() as Promise<Page>;
    });
  const [first, groupsResponse] = await Promise.all([
    page(1),
    retry(async () => {
      const response = await fetch(`${API}/groups`);
      if (!response.ok) throw new Error(`Groups failed (${response.status})`);
      return response.json() as Promise<{
        data: { id: string; attributes: { name: string } }[];
      }>;
    }),
  ]);
  const last = first.meta?.pagination?.last ?? 1;
  const pages = [first];
  for (let start = 2; start <= last; start += 3)
    pages.push(
      ...(await Promise.all(
        Array.from({ length: Math.min(3, last - start + 1) }, (_, index) =>
          page(start + index),
        ),
      )),
    );
  const groups = new Map(
    groupsResponse.data.map((group) => [group.id, group.attributes.name]),
  );
  const indexed = new Map<string, CatalogueBreed>();
  pages
    .flatMap((result) => result.data ?? [])
    .forEach((breed) => {
      const id = breed.relationships?.group?.data?.id;
      indexed.set(breed.id, {
        ...breed,
        attributes: {
          ...breed.attributes,
          group: id ? groups.get(id) : undefined,
        },
      });
    });
  if (!indexed.size) throw new Error("No breeds returned");
  return [...indexed.values()].sort((a, b) =>
    a.attributes.name.localeCompare(b.attributes.name),
  );
}

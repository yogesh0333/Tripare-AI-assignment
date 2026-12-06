export function sizeBand(weight: number | undefined): string;
export function normalize<T extends { id: string }>(
  records: T[],
): Record<string, T>;
export function encodeCache<
  T extends {
    id: string;
    relationships?: { group?: { data?: { id: string } } };
    attributes: { group?: string };
  },
>(
  records: T[],
  savedAt: number,
): {
  version: number;
  breeds: Record<string, T>;
  groups: Record<string, string>;
  savedAt: number;
};
export function decodeCache<T>(cache: unknown): { data: T[]; savedAt: number };
export function selectEvictions(files: {uri: string; size: number; modified: number}[], limit: number, protectedUri: string): string[];
export function matchesBreed(breed: import('./breeds/CatalogueContext').CatalogueBreed, query: string, groups: string[], filters: import('./Filters').Filters): boolean;
export function createReconnectMonitor(sync: () => void, skipInitialSync?: boolean): (online: boolean) => void;

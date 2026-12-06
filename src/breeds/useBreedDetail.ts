import { useEffect, useState } from "react";
import { breedRepository } from "./repository";
import { BreedDetail } from "./types";

export function useBreedDetail(id: string) {
  const [breed, setBreed] = useState<BreedDetail>();
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const cached = await breedRepository.readDetail(id);
        if (active && cached) setBreed(cached);
      } catch {
        /* A network refresh can still provide data. */
      }
      try {
        const fresh = await breedRepository.refreshDetail(id);
        if (active) setBreed(fresh);
      } catch {
        /* Keep the cached detail. */
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);
  return breed;
}

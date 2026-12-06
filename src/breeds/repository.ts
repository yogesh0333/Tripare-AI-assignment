import AsyncStorage from "@react-native-async-storage/async-storage";
import { decodeCache } from "../domain";
import { BreedDetail } from "./types";

const catalogueKey = "tripare/breeds/v1";
const detailKey = (id: string) => `tripare/detail/${id}`;

/** Storage and network access are kept outside the screen so they can evolve independently. */
export const breedRepository = {
  async readDetail(id: string): Promise<BreedDetail | undefined> {
    const [raw, detail] = await Promise.all([
      AsyncStorage.getItem(catalogueKey),
      AsyncStorage.getItem(detailKey(id)),
    ]);
    if (detail) return JSON.parse(detail) as BreedDetail;
    return raw
      ? decodeCache<BreedDetail>(JSON.parse(raw)).data.find(
          (breed) => breed.id === id,
        )
      : undefined;
  },
  async refreshDetail(id: string): Promise<BreedDetail> {
    const response = await fetch(
      `https://dogapi.dog/api/v2/breeds/${encodeURIComponent(id)}`,
    );
    if (!response.ok)
      throw new Error(`Detail request failed (${response.status})`);
    const body = (await response.json()) as { data: BreedDetail };
    await AsyncStorage.setItem(detailKey(id), JSON.stringify(body.data));
    return body.data;
  },
};

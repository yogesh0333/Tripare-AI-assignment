import AsyncStorage from "@react-native-async-storage/async-storage";
import { decodeCache, encodeCache } from "../domain";
import type { CatalogueBreed } from './CatalogueContext';
import { BreedDetail, photoPreview } from "./types";

const catalogueKey = "tripare/breeds/v1";
const indexKey = 'tripare/breeds/list/v1';
const detailKey = (id: string) => `tripare/detail/${id}`;

function listEntry({ id, relationships, attributes }: CatalogueBreed): CatalogueBreed {
  const { name, description, group, other_names, image, images, male_weight,
    female_weight, hypoallergenic, coat, traits } = attributes;
  const first = images?.[0];
  const scores = traits && typeof traits === 'object'
    ? Object.fromEntries(Object.entries(traits).filter(([key]) => key.startsWith('good_with_')))
    : undefined;
  return {
    id, relationships,
    attributes: {
      name, description, group, other_names, male_weight, female_weight, hypoallergenic, coat,
      traits: scores,
      image: { url: first?.thumb ?? image?.url ?? first?.medium ?? first?.url },
    },
  };
}

/** Storage and network access are kept outside the screen so they can evolve independently. */
export const breedRepository = {
  async readCatalogue() {
    const raw = await AsyncStorage.getItem(catalogueKey);
    return raw ? decodeCache<CatalogueBreed>(JSON.parse(raw)) : undefined;
  },
  async cataloguePhotoUris() {
    const catalogue = await this.readCatalogue();
    return (catalogue?.data ?? []).flatMap(({ attributes }) => {
      const photos = attributes.images ?? [];
      const first = photos[0];
      const listImage = first?.thumb ?? attributes.image?.url ?? first?.medium ?? first?.url;
      return [listImage, ...photos.map(photoPreview)].filter((uri): uri is string => Boolean(uri));
    });
  },
  async readIndex() {
    const index = await AsyncStorage.getItem(indexKey);
    if (index) return decodeCache<CatalogueBreed>(JSON.parse(index));
    const full = await this.readCatalogue();
    if (!full) return undefined;
    const data = full.data.map(listEntry);
    await AsyncStorage.setItem(indexKey, JSON.stringify(encodeCache(data, full.savedAt)));
    return { ...full, data };
  },
  async saveCatalogue(data: CatalogueBreed[], savedAt: number) {
    const index = data.map(listEntry);
    await AsyncStorage.multiSet([
      [catalogueKey, JSON.stringify(encodeCache(data, savedAt))],
      [indexKey, JSON.stringify(encodeCache(index, savedAt))],
    ]);
    return index;
  },
  async readDetail(id: string): Promise<BreedDetail | undefined> {
    const detail = await AsyncStorage.getItem(detailKey(id));
    if (detail) return JSON.parse(detail) as BreedDetail;
    const raw = await AsyncStorage.getItem(catalogueKey);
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

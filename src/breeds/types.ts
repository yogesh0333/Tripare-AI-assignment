export type Range = { min?: number; max?: number };
export type Photo = {
  id?: string;
  url?: string;
  thumb?: string;
  medium?: string;
  attribution?: {
    author?: string;
    license?: string;
    source?: string;
    source_url?: string;
  };
};

export function photoPreview(photo: Photo) {
  return photo.thumb ?? photo.medium ?? photo.url;
}
export type BreedDetail = {
  id: string;
  attributes: {
    name: string;
    description?: string;
    life?: Range;
    male_weight?: Range;
    female_weight?: Range;
    male_height?: Range;
    female_height?: Range;
    origin?: { country?: string; region?: string; era?: string };
    other_names?: string[];
    recognized_by?: string[];
    traits?: Record<string, number | string[]>;
    images?: Photo[];
  };
};

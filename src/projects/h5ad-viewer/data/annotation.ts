// The one annotation every scene agrees on: a lasso around a small follicle,
// written into obs["cell_type"] as a new category.
import { CELL_TYPES, countBy, getAtlas, lassoAround, lassoMask } from "./atlas";

export const OBS_KEY = "cell_type";
export const NEW_CATEGORY = "Antral granulosa";

export interface AnnotationScene {
  follicle: ReturnType<typeof getAtlas>["follicles"][number];
  poly: [number, number][];
  mask: Uint8Array;
  count: number;
  before: number[];
  after: number[];
}

let shared: AnnotationScene | null = null;

export function getAnnotationScene(): AnnotationScene {
  if (shared) return shared;
  const atlas = getAtlas();
  const follicle = [...atlas.follicles].sort((a, b) => Math.abs(a.r - 0.1) - Math.abs(b.r - 0.1))[0];
  const poly = lassoAround(follicle);
  const mask = lassoMask(atlas.spatial, atlas.n, poly);
  const keep = new Uint8Array(atlas.n);
  let count = 0;
  for (let i = 0; i < atlas.n; i++) {
    count += mask[i];
    keep[i] = mask[i] ? 0 : 1;
  }
  shared = {
    follicle,
    poly,
    mask,
    count,
    before: countBy(atlas.cellType, CELL_TYPES.length),
    after: countBy(atlas.cellType, CELL_TYPES.length, keep),
  };
  return shared;
}

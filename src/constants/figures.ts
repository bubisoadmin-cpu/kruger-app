// The animals that stand on the maps. Each one is cut out of a real photo (see /credits).
// An animal without a figure shows as a round photo on the map.
// `size` is how big it is drawn next to the others, from 0 to 1.
export type Figure = { source: number; size: number };

const FIGURES: Record<string, Figure> = {
};

export const figureOf = (species: string): Figure | undefined => FIGURES[species];

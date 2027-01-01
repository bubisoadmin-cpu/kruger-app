// In the real app every photo is its own file, so there is nothing to unpack.
export type Source = number | { uri: string };
export const isPacked = (_source: Source) => false;
export const unpack = async (source: Source): Promise<Source> => source;

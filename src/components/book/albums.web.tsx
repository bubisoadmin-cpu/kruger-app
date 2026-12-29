// A web page can't look into the albums of a phone, only at photos you pick yourself.
import type { AlbumsProps } from '@/components/book/albums';

export const canOpenAlbums = false;
export const Albums = (_props: AlbumsProps) => null;

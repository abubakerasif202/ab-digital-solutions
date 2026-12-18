import images from "./photos.json";

export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: string;
  srcSet?: string;
}

export const photos: Readonly<Record<string, Photo | undefined>> = images;

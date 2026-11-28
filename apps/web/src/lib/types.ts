export interface CaptureInput {
  url: string;
  title: string;
  categoryId: string | null;
  note?: string;
  tags: string[];
  faviconUrl?: string;
  isFavorite: boolean;
}

export interface CaptureData extends CaptureInput {
  normalizedUrl: string;
  domain: string;
  isFavorite: boolean;
}
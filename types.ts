
export type AppState = 'uploading' | 'generating' | 'results';

export interface UploadedFile {
  id: string;
  file: File;
  base64: string;
  mimeType: string;
}

export type GeneratedAdStatus = 'pending' | 'success' | 'error' | 'cancelled';

export interface GeneratedAd {
  id: string;
  originalFurnitureFile: File;
  generatedImageURL: string | null;
  status: GeneratedAdStatus;
  errorMessage: string | null;
}

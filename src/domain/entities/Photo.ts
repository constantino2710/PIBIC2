import { Analysis } from "./Analysis";

export interface Photo {
  id: string;
  inspectionId: string;
  storagePath: string;
  originalFilename: string;
  widthPx?: number;
  heightPx?: number;
  createdAt: string;
  analysis?: Analysis | null;
}

export interface CreatePhotoInput {
  inspectionId: string;
  storagePath: string;
  originalFilename: string;
  widthPx?: number;
  heightPx?: number;
}

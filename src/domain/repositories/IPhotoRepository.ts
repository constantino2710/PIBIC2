import { Photo, CreatePhotoInput } from "../entities/Photo";

export interface IPhotoRepository {
  findByInspectionId(inspectionId: string): Promise<Photo[]>;
  findById(id: string): Promise<Photo | null>;
  create(input: CreatePhotoInput): Promise<Photo>;
  delete(id: string): Promise<void>;
  getPublicUrl(storagePath: string): string;
}

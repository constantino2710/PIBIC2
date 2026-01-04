import { Photo } from "../entities/Photo";
import { IPhotoRepository } from "../repositories/IPhotoRepository";
import { IStorageRepository } from "../repositories/IStorageRepository";

export interface UploadPhotoInput {
  inspectionId: string;
  file: File;
  userId: string;
}

export class UploadPhotoUseCase {
  constructor(
    private readonly photoRepository: IPhotoRepository,
    private readonly storageRepository: IStorageRepository
  ) {}

  async execute(input: UploadPhotoInput): Promise<Photo> {
    const { inspectionId, file, userId } = input;
    
    const fileExt = file.name.split(".").pop();
    const fileName = `${userId}/${inspectionId}/${crypto.randomUUID()}.${fileExt}`;

    await this.storageRepository.upload("photos", fileName, file);

    const dimensions = await this.getImageDimensions(file);

    return this.photoRepository.create({
      inspectionId,
      storagePath: fileName,
      originalFilename: file.name,
      widthPx: dimensions.width,
      heightPx: dimensions.height,
    });
  }

  private getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => {
        resolve({ width: 0, height: 0 });
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(file);
    });
  }
}

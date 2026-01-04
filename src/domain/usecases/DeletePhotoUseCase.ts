import { IPhotoRepository } from "../repositories/IPhotoRepository";
import { IStorageRepository } from "../repositories/IStorageRepository";

export class DeletePhotoUseCase {
  constructor(
    private readonly photoRepository: IPhotoRepository,
    private readonly storageRepository: IStorageRepository
  ) {}

  async execute(photoId: string, storagePath: string): Promise<void> {
    try {
      await this.storageRepository.delete("photos", storagePath);
    } catch (error) {
      console.error("Storage delete error:", error);
    }

    await this.photoRepository.delete(photoId);
  }
}

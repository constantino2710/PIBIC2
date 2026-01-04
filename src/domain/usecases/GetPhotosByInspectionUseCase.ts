import { Photo } from "../entities/Photo";
import { IPhotoRepository } from "../repositories/IPhotoRepository";

export class GetPhotosByInspectionUseCase {
  constructor(private readonly photoRepository: IPhotoRepository) {}

  async execute(inspectionId: string): Promise<Photo[]> {
    return this.photoRepository.findByInspectionId(inspectionId);
  }
}

import { Inspection } from "../entities/Inspection";
import { IInspectionRepository } from "../repositories/IInspectionRepository";

export class GetOrCreateInspectionUseCase {
  constructor(private readonly inspectionRepository: IInspectionRepository) {}

  async execute(projectId: string): Promise<Inspection> {
    const existing = await this.inspectionRepository.findByProjectId(projectId);
    
    if (existing) {
      return existing;
    }

    return this.inspectionRepository.create({
      projectId,
      environmentType: "geral",
      status: "draft",
    });
  }
}

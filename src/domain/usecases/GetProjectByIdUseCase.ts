import { Project } from "../entities/Project";
import { IProjectRepository } from "../repositories/IProjectRepository";

export class GetProjectByIdUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(projectId: string): Promise<Project | null> {
    return this.projectRepository.findById(projectId);
  }
}

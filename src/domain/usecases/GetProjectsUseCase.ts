import { Project } from "../entities/Project";
import { IProjectRepository } from "../repositories/IProjectRepository";

export class GetProjectsUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(): Promise<Project[]> {
    return this.projectRepository.findAll();
  }
}

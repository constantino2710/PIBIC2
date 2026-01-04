import { Project, CreateProjectInput } from "../entities/Project";
import { IProjectRepository } from "../repositories/IProjectRepository";

export class CreateProjectUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(input: CreateProjectInput): Promise<Project> {
    if (!input.title.trim()) {
      throw new Error("Project title is required");
    }
    return this.projectRepository.create(input);
  }
}

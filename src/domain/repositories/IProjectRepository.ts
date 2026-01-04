import { Project, CreateProjectInput } from "../entities/Project";

export interface IProjectRepository {
  findAll(): Promise<Project[]>;
  findById(id: string): Promise<Project | null>;
  create(input: CreateProjectInput): Promise<Project>;
  delete(id: string): Promise<void>;
}

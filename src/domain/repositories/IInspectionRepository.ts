import { Inspection, CreateInspectionInput } from "../entities/Inspection";

export interface IInspectionRepository {
  findByProjectId(projectId: string): Promise<Inspection | null>;
  create(input: CreateInspectionInput): Promise<Inspection>;
}

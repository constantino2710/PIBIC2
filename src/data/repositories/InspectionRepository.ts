import { Inspection, CreateInspectionInput } from "@/domain/entities/Inspection";
import { IInspectionRepository } from "@/domain/repositories/IInspectionRepository";
import { ISupabaseDataSource } from "../datasources/SupabaseDataSource";

export class InspectionRepository implements IInspectionRepository {
  constructor(private readonly dataSource: ISupabaseDataSource) {}

  async findByProjectId(projectId: string): Promise<Inspection | null> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("inspections")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return this.mapToEntity(data);
  }

  async create(input: CreateInspectionInput): Promise<Inspection> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("inspections")
      .insert({
        project_id: input.projectId,
        environment_type: input.environmentType,
        status: input.status,
      })
      .select()
      .single();

    if (error) throw error;

    return this.mapToEntity(data);
  }

  private mapToEntity(row: any): Inspection {
    return {
      id: row.id,
      projectId: row.project_id,
      inspectionDate: row.inspection_date,
      environmentType: row.environment_type,
      status: row.status,
      generalNotes: row.general_notes,
      createdAt: row.created_at,
    };
  }
}

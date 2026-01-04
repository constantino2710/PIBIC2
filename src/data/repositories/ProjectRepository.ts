import { Project, CreateProjectInput } from "@/domain/entities/Project";
import { IProjectRepository } from "@/domain/repositories/IProjectRepository";
import { ISupabaseDataSource } from "../datasources/SupabaseDataSource";

export class ProjectRepository implements IProjectRepository {
  constructor(private readonly dataSource: ISupabaseDataSource) {}

  async findAll(): Promise<Project[]> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (data || []).map(this.mapToEntity);
  }

  async findById(id: string): Promise<Project | null> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("projects")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return this.mapToEntity(data);
  }

  async create(input: CreateProjectInput): Promise<Project> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("projects")
      .insert({
        title: input.title,
        address: input.address || null,
        city: input.city || null,
        state_uf: input.stateUf || null,
        notes: input.notes || null,
        owner_id: input.ownerId,
      })
      .select()
      .single();

    if (error) throw error;

    return this.mapToEntity(data);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.dataSource
      .getClient()
      .from("projects")
      .delete()
      .eq("id", id);

    if (error) throw error;
  }

  private mapToEntity(row: any): Project {
    return {
      id: row.id,
      title: row.title,
      address: row.address,
      city: row.city,
      stateUf: row.state_uf,
      notes: row.notes,
      createdAt: row.created_at,
      ownerId: row.owner_id,
    };
  }
}

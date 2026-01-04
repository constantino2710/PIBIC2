import { Profile } from "@/domain/entities/Profile";
import { IProfileRepository } from "@/domain/repositories/IProfileRepository";
import { ISupabaseDataSource } from "../datasources/SupabaseDataSource";

export class ProfileRepository implements IProfileRepository {
  constructor(private readonly dataSource: ISupabaseDataSource) {}

  async findById(userId: string): Promise<Profile | null> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return this.mapToEntity(data);
  }

  async hasAdminRole(userId: string): Promise<boolean> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (error) throw error;

    return !!data;
  }

  private mapToEntity(row: any): Profile {
    return {
      id: row.id,
      name: row.name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

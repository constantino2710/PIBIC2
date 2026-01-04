import { Photo, CreatePhotoInput } from "@/domain/entities/Photo";
import { IPhotoRepository } from "@/domain/repositories/IPhotoRepository";
import { ISupabaseDataSource } from "../datasources/SupabaseDataSource";

export class PhotoRepository implements IPhotoRepository {
  constructor(private readonly dataSource: ISupabaseDataSource) {}

  async findByInspectionId(inspectionId: string): Promise<Photo[]> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("photos")
      .select(`
        *,
        analyses (
          id,
          summary,
          severity_overall,
          risk_overall,
          created_at
        )
      `)
      .eq("inspection_id", inspectionId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (data || []).map((row) => this.mapToEntity(row, row.analyses?.[0]));
  }

  async findById(id: string): Promise<Photo | null> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("photos")
      .select(`
        *,
        analyses (
          id,
          summary,
          severity_overall,
          risk_overall,
          created_at
        )
      `)
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return this.mapToEntity(data, data.analyses?.[0]);
  }

  async create(input: CreatePhotoInput): Promise<Photo> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("photos")
      .insert({
        inspection_id: input.inspectionId,
        storage_path: input.storagePath,
        original_filename: input.originalFilename,
        width_px: input.widthPx,
        height_px: input.heightPx,
      })
      .select()
      .single();

    if (error) throw error;

    return this.mapToEntity(data);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.dataSource
      .getClient()
      .from("photos")
      .delete()
      .eq("id", id);

    if (error) throw error;
  }

  getPublicUrl(storagePath: string): string {
    const { data } = this.dataSource
      .getClient()
      .storage.from("photos")
      .getPublicUrl(storagePath);

    return data.publicUrl;
  }

  private mapToEntity(row: any, analysisRow?: any): Photo {
    return {
      id: row.id,
      inspectionId: row.inspection_id,
      storagePath: row.storage_path,
      originalFilename: row.original_filename,
      widthPx: row.width_px,
      heightPx: row.height_px,
      createdAt: row.created_at,
      analysis: analysisRow
        ? {
            id: analysisRow.id,
            photoId: row.id,
            summary: analysisRow.summary,
            severityOverall: analysisRow.severity_overall,
            riskOverall: analysisRow.risk_overall,
            createdAt: analysisRow.created_at,
          }
        : null,
    };
  }
}

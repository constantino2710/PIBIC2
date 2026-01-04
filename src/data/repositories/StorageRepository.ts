import { IStorageRepository } from "@/domain/repositories/IStorageRepository";
import { ISupabaseDataSource } from "../datasources/SupabaseDataSource";

export class StorageRepository implements IStorageRepository {
  constructor(private readonly dataSource: ISupabaseDataSource) {}

  async upload(bucket: string, path: string, file: File): Promise<string> {
    const { error } = await this.dataSource
      .getClient()
      .storage.from(bucket)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) throw error;

    return path;
  }

  async delete(bucket: string, path: string): Promise<void> {
    const { error } = await this.dataSource
      .getClient()
      .storage.from(bucket)
      .remove([path]);

    if (error) throw error;
  }

  getPublicUrl(bucket: string, path: string): string {
    const { data } = this.dataSource
      .getClient()
      .storage.from(bucket)
      .getPublicUrl(path);

    return data.publicUrl;
  }
}

import { SupabaseClient } from "@supabase/supabase-js";

export interface ISupabaseDataSource {
  getClient(): SupabaseClient;
}

export class SupabaseDataSource implements ISupabaseDataSource {
  constructor(private readonly client: SupabaseClient) {}

  getClient(): SupabaseClient {
    return this.client;
  }
}

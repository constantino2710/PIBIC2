export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      analyses: {
        Row: {
          created_at: string
          id: string
          model: string
          photo_id: string
          prompt_version: string
          raw_json: Json | null
          risk_overall: Database["public"]["Enums"]["risk_level"] | null
          severity_overall: Database["public"]["Enums"]["severity_level"] | null
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          model: string
          photo_id: string
          prompt_version?: string
          raw_json?: Json | null
          risk_overall?: Database["public"]["Enums"]["risk_level"] | null
          severity_overall?:
            | Database["public"]["Enums"]["severity_level"]
            | null
          summary?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          model?: string
          photo_id?: string
          prompt_version?: string
          raw_json?: Json | null
          risk_overall?: Database["public"]["Enums"]["risk_level"] | null
          severity_overall?:
            | Database["public"]["Enums"]["severity_level"]
            | null
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analyses_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: false
            referencedRelation: "photos"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_items: {
        Row: {
          budget_id: string
          cost_item_code: string | null
          created_at: string
          description: string
          id: string
          notes: string | null
          quantity_confidence: number | null
          quantity_estimated: number
          subtotal_brl: number | null
          unit: string
          unit_price_brl: number | null
        }
        ComputedFields: never
        Insert: {
          budget_id: string
          cost_item_code?: string | null
          created_at?: string
          description: string
          id?: string
          notes?: string | null
          quantity_confidence?: number | null
          quantity_estimated: number
          subtotal_brl?: number | null
          unit: string
          unit_price_brl?: number | null
        }
        Update: {
          budget_id?: string
          cost_item_code?: string | null
          created_at?: string
          description?: string
          id?: string
          notes?: string | null
          quantity_confidence?: number | null
          quantity_estimated?: number
          subtotal_brl?: number | null
          unit?: string
          unit_price_brl?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_items_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
        ]
      }
      budgets: {
        Row: {
          analysis_id: string
          assumptions: string[] | null
          created_at: string
          currency: string
          id: string
          total: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          assumptions?: string[] | null
          created_at?: string
          currency?: string
          id?: string
          total?: number | null
          updated_at?: string
        }
        Update: {
          analysis_id?: string
          assumptions?: string[] | null
          created_at?: string
          currency?: string
          id?: string
          total?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budgets_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      cost_items: {
        Row: {
          code: string
          created_at: string
          description: string
          id: string
          source: string | null
          state_uf: string | null
          unit: Database["public"]["Enums"]["cost_unit"]
          unit_price_brl: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description: string
          id?: string
          source?: string | null
          state_uf?: string | null
          unit: Database["public"]["Enums"]["cost_unit"]
          unit_price_brl: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          id?: string
          source?: string | null
          state_uf?: string | null
          unit?: Database["public"]["Enums"]["cost_unit"]
          unit_price_brl?: number
          updated_at?: string
        }
        Relationships: []
      }
      findings: {
        Row: {
          analysis_id: string
          bbox: Json | null
          category: Database["public"]["Enums"]["pathology_category"]
          confidence: number | null
          created_at: string
          evidences: string[] | null
          field_validations: string[] | null
          id: string
          probable_causes: string[] | null
          risk: Database["public"]["Enums"]["risk_level"]
          severity: Database["public"]["Enums"]["severity_level"]
          subtype: string | null
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          bbox?: Json | null
          category: Database["public"]["Enums"]["pathology_category"]
          confidence?: number | null
          created_at?: string
          evidences?: string[] | null
          field_validations?: string[] | null
          id?: string
          probable_causes?: string[] | null
          risk: Database["public"]["Enums"]["risk_level"]
          severity: Database["public"]["Enums"]["severity_level"]
          subtype?: string | null
        }
        Update: {
          analysis_id?: string
          bbox?: Json | null
          category?: Database["public"]["Enums"]["pathology_category"]
          confidence?: number | null
          created_at?: string
          evidences?: string[] | null
          field_validations?: string[] | null
          id?: string
          probable_causes?: string[] | null
          risk?: Database["public"]["Enums"]["risk_level"]
          severity?: Database["public"]["Enums"]["severity_level"]
          subtype?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "findings_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      inspections: {
        Row: {
          created_at: string
          environment_type: string
          general_notes: string | null
          id: string
          inspection_date: string
          project_id: string
          status: Database["public"]["Enums"]["inspection_status"]
          updated_at: string
          weather_notes: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment_type: string
          general_notes?: string | null
          id?: string
          inspection_date?: string
          project_id: string
          status?: Database["public"]["Enums"]["inspection_status"]
          updated_at?: string
          weather_notes?: string | null
        }
        Update: {
          created_at?: string
          environment_type?: string
          general_notes?: string | null
          id?: string
          inspection_date?: string
          project_id?: string
          status?: Database["public"]["Enums"]["inspection_status"]
          updated_at?: string
          weather_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inspections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      photos: {
        Row: {
          created_at: string
          height_px: number | null
          id: string
          inspection_id: string
          original_filename: string
          storage_path: string
          taken_at: string | null
          width_px: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height_px?: number | null
          id?: string
          inspection_id: string
          original_filename: string
          storage_path: string
          taken_at?: string | null
          width_px?: number | null
        }
        Update: {
          created_at?: string
          height_px?: number | null
          id?: string
          inspection_id?: string
          original_filename?: string
          storage_path?: string
          taken_at?: string | null
          width_px?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "photos_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          id: string
          notes: string | null
          owner_id: string
          state_uf: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          owner_id: string
          state_uf?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          owner_id?: string
          state_uf?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_plans: {
        Row: {
          analysis_id: string
          category_related: Database["public"]["Enums"]["pathology_category"]
          created_at: string
          equipment: string[] | null
          execution_risks: string[] | null
          id: string
          materials: string[] | null
          objective: string
          steps: string[] | null
          when_to_call_pro: string | null
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          category_related: Database["public"]["Enums"]["pathology_category"]
          created_at?: string
          equipment?: string[] | null
          execution_risks?: string[] | null
          id?: string
          materials?: string[] | null
          objective: string
          steps?: string[] | null
          when_to_call_pro?: string | null
        }
        Update: {
          analysis_id?: string
          category_related?: Database["public"]["Enums"]["pathology_category"]
          created_at?: string
          equipment?: string[] | null
          execution_risks?: string[] | null
          id?: string
          materials?: string[] | null
          objective?: string
          steps?: string[] | null
          when_to_call_pro?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_plans_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      cost_unit: "m2" | "m" | "un" | "kg" | "l" | "h" | "dia" | "outro"
      inspection_status: "draft" | "processing" | "done" | "error"
      pathology_category:
        | "corrosao"
        | "fissura"
        | "umidade"
        | "vegetacao"
        | "bolor"
      risk_level: "baixo" | "medio" | "alto"
      severity_level: "leve" | "moderada" | "grave"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      cost_unit: ["m2", "m", "un", "kg", "l", "h", "dia", "outro"],
      inspection_status: ["draft", "processing", "done", "error"],
      pathology_category: [
        "corrosao",
        "fissura",
        "umidade",
        "vegetacao",
        "bolor",
      ],
      risk_level: ["baixo", "medio", "alto"],
      severity_level: ["leve", "moderada", "grave"],
    },
  },
} as const

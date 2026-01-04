import { PathologyCategory } from "./Finding";

export interface RepairPlan {
  id: string;
  analysisId: string;
  categoryRelated: PathologyCategory;
  objective: string;
  steps: string[] | null;
  materials: string[] | null;
  equipment: string[] | null;
  executionRisks: string[] | null;
  whenToCallPro: string | null;
}

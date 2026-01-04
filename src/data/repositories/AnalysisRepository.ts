import { Analysis } from "@/domain/entities/Analysis";
import { Finding, BBox } from "@/domain/entities/Finding";
import { RepairPlan } from "@/domain/entities/RepairPlan";
import { Budget, BudgetItem } from "@/domain/entities/Budget";
import { IAnalysisRepository, AnalysisDetails } from "@/domain/repositories/IAnalysisRepository";
import { ISupabaseDataSource } from "../datasources/SupabaseDataSource";

export class AnalysisRepository implements IAnalysisRepository {
  constructor(private readonly dataSource: ISupabaseDataSource) {}

  async findByPhotoId(photoId: string): Promise<Analysis | null> {
    const { data, error } = await this.dataSource
      .getClient()
      .from("analyses")
      .select("*")
      .eq("photo_id", photoId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return this.mapAnalysisToEntity(data);
  }

  async getDetails(analysisId: string): Promise<AnalysisDetails | null> {
    const client = this.dataSource.getClient();

    const [analysisResult, findingsResult, plansResult, budgetResult] = await Promise.all([
      client.from("analyses").select("*").eq("id", analysisId).maybeSingle(),
      client.from("findings").select("*").eq("analysis_id", analysisId),
      client.from("repair_plans").select("*").eq("analysis_id", analysisId),
      client.from("budgets").select("*, budget_items (*)").eq("analysis_id", analysisId).maybeSingle(),
    ]);

    if (analysisResult.error) throw analysisResult.error;
    if (!analysisResult.data) return null;

    const analysis = this.mapAnalysisToEntity(analysisResult.data);
    const findings = (findingsResult.data || []).map(this.mapFindingToEntity);
    const repairPlans = (plansResult.data || []).map(this.mapRepairPlanToEntity);
    const budget = budgetResult.data ? this.mapBudgetToEntity(budgetResult.data) : null;

    return { analysis, findings, repairPlans, budget };
  }

  async triggerAnalysis(photoId: string): Promise<{ analysisId: string }> {
    const { data, error } = await this.dataSource
      .getClient()
      .functions.invoke("analyze-photo", {
        body: { photoId },
      });

    if (error) throw error;

    return { analysisId: data.analysisId };
  }

  private mapAnalysisToEntity(row: any): Analysis {
    return {
      id: row.id,
      photoId: row.photo_id,
      summary: row.summary,
      severityOverall: row.severity_overall,
      riskOverall: row.risk_overall,
      createdAt: row.created_at,
    };
  }

  private mapFindingToEntity(row: any): Finding {
    return {
      id: row.id,
      analysisId: row.analysis_id,
      category: row.category,
      subtype: row.subtype,
      confidence: row.confidence,
      severity: row.severity,
      risk: row.risk,
      evidences: row.evidences,
      probableCauses: row.probable_causes,
      fieldValidations: row.field_validations,
      bbox: row.bbox as BBox | null,
    };
  }

  private mapRepairPlanToEntity(row: any): RepairPlan {
    return {
      id: row.id,
      analysisId: row.analysis_id,
      categoryRelated: row.category_related,
      objective: row.objective,
      steps: row.steps,
      materials: row.materials,
      equipment: row.equipment,
      executionRisks: row.execution_risks,
      whenToCallPro: row.when_to_call_pro,
    };
  }

  private mapBudgetToEntity(row: any): Budget {
    return {
      id: row.id,
      analysisId: row.analysis_id,
      currency: row.currency,
      assumptions: row.assumptions,
      total: row.total,
      items: (row.budget_items || []).map(this.mapBudgetItemToEntity),
    };
  }

  private mapBudgetItemToEntity(row: any): BudgetItem {
    return {
      id: row.id,
      budgetId: row.budget_id,
      description: row.description,
      unit: row.unit,
      quantityEstimated: row.quantity_estimated,
      quantityConfidence: row.quantity_confidence,
      unitPriceBrl: row.unit_price_brl,
      subtotalBrl: row.subtotal_brl,
      notes: row.notes,
    };
  }
}

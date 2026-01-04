import { Analysis } from "../entities/Analysis";
import { Finding } from "../entities/Finding";
import { RepairPlan } from "../entities/RepairPlan";
import { Budget } from "../entities/Budget";

export interface AnalysisDetails {
  analysis: Analysis;
  findings: Finding[];
  repairPlans: RepairPlan[];
  budget: Budget | null;
}

export interface IAnalysisRepository {
  findByPhotoId(photoId: string): Promise<Analysis | null>;
  getDetails(analysisId: string): Promise<AnalysisDetails | null>;
  triggerAnalysis(photoId: string): Promise<{ analysisId: string }>;
}

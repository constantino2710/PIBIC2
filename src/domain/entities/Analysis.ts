export type SeverityLevel = "leve" | "moderada" | "grave";
export type RiskLevel = "baixo" | "medio" | "alto";

export interface Analysis {
  id: string;
  photoId: string;
  summary: string | null;
  severityOverall: SeverityLevel | null;
  riskOverall: RiskLevel | null;
  createdAt: string;
}

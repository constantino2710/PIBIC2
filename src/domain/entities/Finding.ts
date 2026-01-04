export type PathologyCategory = "corrosao" | "fissura" | "umidade" | "vegetacao" | "bolor";

export interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Finding {
  id: string;
  analysisId: string;
  category: PathologyCategory;
  subtype: string | null;
  confidence: number | null;
  severity: string;
  risk: string;
  evidences: string[] | null;
  probableCauses: string[] | null;
  fieldValidations: string[] | null;
  bbox: BBox | null;
}

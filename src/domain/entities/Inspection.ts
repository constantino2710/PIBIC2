export type InspectionStatus = "draft" | "processing" | "done" | "error";

export interface Inspection {
  id: string;
  projectId: string;
  inspectionDate: string;
  environmentType: string;
  status: InspectionStatus;
  generalNotes: string | null;
  createdAt: string;
}

export interface CreateInspectionInput {
  projectId: string;
  environmentType: string;
  status: InspectionStatus;
}

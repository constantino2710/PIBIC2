export interface Project {
  id: string;
  title: string;
  address: string | null;
  city: string | null;
  stateUf: string | null;
  notes: string | null;
  createdAt: string;
  ownerId?: string;
  inspectionCount?: number;
}

export interface CreateProjectInput {
  title: string;
  address?: string | null;
  city?: string | null;
  stateUf?: string | null;
  notes?: string | null;
  ownerId: string;
}

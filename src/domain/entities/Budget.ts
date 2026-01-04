export interface BudgetItem {
  id: string;
  budgetId: string;
  description: string;
  unit: string;
  quantityEstimated: number;
  quantityConfidence: number | null;
  unitPriceBrl: number | null;
  subtotalBrl: number | null;
  notes: string | null;
}

export interface Budget {
  id: string;
  analysisId: string;
  currency: string;
  assumptions: string[] | null;
  total: number | null;
  items: BudgetItem[];
}

import { useState, useEffect } from "react";
import { 
  X, 
  AlertTriangle, 
  CheckCircle2,
  Sparkles,
  Loader2,
  FileText,
  Wrench,
  DollarSign,
  Eye,
  Target,
  Shield
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AnalyzedImageOverlay } from "./AnalyzedImageOverlay";
import { FindingsList } from "./FindingsList";
import { RepairPlanList } from "./RepairPlanList";
import { BudgetSection } from "./BudgetSection";

interface Analysis {
  id: string;
  summary: string | null;
  severity_overall: "leve" | "moderada" | "grave" | null;
  risk_overall: "baixo" | "medio" | "alto" | null;
  created_at: string;
}

interface Photo {
  id: string;
  storage_path: string;
  original_filename: string;
  created_at: string;
  inspection_id: string;
  width_px?: number;
  height_px?: number;
  analysis?: Analysis | null;
}

interface PhotoAnalysisDialogProps {
  photo: Photo;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAnalysisComplete: () => void;
}

interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Finding {
  id: string;
  category: string;
  subtype: string | null;
  confidence: number | null;
  severity: string;
  risk: string;
  evidences: string[] | null;
  probable_causes: string[] | null;
  field_validations: string[] | null;
  bbox: BBox | null;
}

interface RepairPlan {
  id: string;
  category_related: string;
  objective: string;
  steps: string[] | null;
  materials: string[] | null;
  equipment: string[] | null;
  execution_risks: string[] | null;
  when_to_call_pro: string | null;
}

interface Budget {
  id: string;
  currency: string;
  assumptions: string[] | null;
  total: number | null;
  items: BudgetItem[];
}

interface BudgetItem {
  id: string;
  description: string;
  unit: string;
  quantity_estimated: number;
  quantity_confidence: number | null;
  unit_price_brl: number | null;
  subtotal_brl: number | null;
  notes: string | null;
}

export function PhotoAnalysisDialog({ 
  photo, 
  open, 
  onOpenChange,
  onAnalysisComplete 
}: PhotoAnalysisDialogProps) {
  const [imageUrl, setImageUrl] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisData, setAnalysisData] = useState<Analysis | null>(photo.analysis || null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [repairPlans, setRepairPlans] = useState<RepairPlan[]>([]);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    const { data } = supabase.storage
      .from("photos")
      .getPublicUrl(photo.storage_path);
    setImageUrl(data.publicUrl);
  }, [photo.storage_path]);

  useEffect(() => {
    if (photo.analysis?.id) {
      fetchAnalysisDetails(photo.analysis.id);
    }
  }, [photo.analysis?.id]);

  const fetchAnalysisDetails = async (analysisId: string) => {
    setIsLoading(true);
    try {
      // Fetch findings
      const { data: findingsData, error: findingsError } = await supabase
        .from("findings")
        .select("*")
        .eq("analysis_id", analysisId);

      if (findingsError) throw findingsError;
      const mappedFindings: Finding[] = (findingsData || []).map((f) => ({
        ...f,
        bbox: f.bbox as unknown as BBox | null,
      }));
      setFindings(mappedFindings);

      // Fetch repair plans
      const { data: plansData, error: plansError } = await supabase
        .from("repair_plans")
        .select("*")
        .eq("analysis_id", analysisId);

      if (plansError) throw plansError;
      setRepairPlans(plansData || []);

      // Fetch budget with items
      const { data: budgetData, error: budgetError } = await supabase
        .from("budgets")
        .select(`
          *,
          budget_items (*)
        `)
        .eq("analysis_id", analysisId)
        .maybeSingle();

      if (budgetError) throw budgetError;
      if (budgetData) {
        setBudget({
          ...budgetData,
          items: budgetData.budget_items || []
        });
      }

    } catch (error) {
      console.error("Error fetching analysis details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-photo", {
        body: { photoId: photo.id },
      });

      if (error) throw error;

      toast({ title: "Análise concluída com sucesso!" });
      
      // Refetch analysis
      const { data: analysisResult, error: analysisError } = await supabase
        .from("analyses")
        .select("*")
        .eq("photo_id", photo.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (analysisError) throw analysisError;
      
      if (analysisResult) {
        setAnalysisData(analysisResult);
        await fetchAnalysisDetails(analysisResult.id);
      }

      onAnalysisComplete();
    } catch (error) {
      console.error("Analysis error:", error);
      toast({ 
        title: "Erro ao analisar foto", 
        description: "Tente novamente em alguns instantes",
        variant: "destructive" 
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSeverityClass = (severity: string | null) => {
    switch (severity) {
      case "grave": return "severity-grave";
      case "moderada": return "severity-moderada";
      case "leve": return "severity-leve";
      default: return "";
    }
  };

  const getRiskClass = (risk: string | null) => {
    switch (risk) {
      case "alto": return "text-destructive";
      case "medio": return "text-warning";
      case "baixo": return "text-success";
      default: return "";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[90vh] p-0 flex flex-col">
        <DialogHeader className="px-6 py-4 border-b flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg">{photo.original_filename}</DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Enviado em {new Date(photo.created_at).toLocaleDateString("pt-BR")}
              </p>
            </div>
            {analysisData && (
              <div className="flex gap-2">
                <Badge className={getSeverityClass(analysisData.severity_overall)}>
                  Severidade: {analysisData.severity_overall || "N/A"}
                </Badge>
                <Badge variant="outline" className={getRiskClass(analysisData.risk_overall)}>
                  Risco: {analysisData.risk_overall || "N/A"}
                </Badge>
              </div>
            )}
          </div>
        </DialogHeader>

        {!analysisData ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="relative w-full max-w-md aspect-video rounded-lg overflow-hidden mb-6 bg-muted">
              {imageUrl && (
                <img 
                  src={imageUrl} 
                  alt={photo.original_filename}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <h3 className="text-lg font-medium mb-2">Foto ainda não analisada</h3>
            <p className="text-muted-foreground text-center mb-6 max-w-sm">
              Clique no botão abaixo para iniciar a análise com Inteligência Artificial
            </p>
            <Button 
              size="lg" 
              className="gap-2"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Analisando...
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  Analisar com IA
                </>
              )}
            </Button>
          </div>
        ) : (
          <Tabs defaultValue="image" className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="mx-6 mt-2 grid grid-cols-5 w-fit">
              <TabsTrigger value="image" className="gap-1.5">
                <Eye className="h-4 w-4" />
                <span className="hidden sm:inline">Imagem</span>
              </TabsTrigger>
              <TabsTrigger value="summary" className="gap-1.5">
                <FileText className="h-4 w-4" />
                <span className="hidden sm:inline">Resumo</span>
              </TabsTrigger>
              <TabsTrigger value="findings" className="gap-1.5">
                <Target className="h-4 w-4" />
                <span className="hidden sm:inline">Achados</span>
              </TabsTrigger>
              <TabsTrigger value="repair" className="gap-1.5">
                <Wrench className="h-4 w-4" />
                <span className="hidden sm:inline">Reparo</span>
              </TabsTrigger>
              <TabsTrigger value="budget" className="gap-1.5">
                <DollarSign className="h-4 w-4" />
                <span className="hidden sm:inline">Orçamento</span>
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="flex-1 p-6">
              <TabsContent value="image" className="mt-0 h-full">
                <AnalyzedImageOverlay 
                  imageUrl={imageUrl} 
                  findings={findings}
                  imageWidth={photo.width_px}
                  imageHeight={photo.height_px}
                />
              </TabsContent>

              <TabsContent value="summary" className="mt-0 space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Resumo Executivo
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground leading-relaxed">
                      {analysisData.summary || "Análise concluída. Verifique os achados para mais detalhes."}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-muted/50 border-dashed">
                  <CardContent className="pt-6">
                    <div className="flex gap-3">
                      <Shield className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-medium mb-1">Validação em Campo Recomendada</p>
                        <p className="text-muted-foreground">
                          Esta análise foi gerada por IA e deve ser validada por um profissional 
                          habilitado antes de qualquer intervenção.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="findings" className="mt-0">
                <FindingsList findings={findings} isLoading={isLoading} />
              </TabsContent>

              <TabsContent value="repair" className="mt-0">
                <RepairPlanList plans={repairPlans} isLoading={isLoading} />
              </TabsContent>

              <TabsContent value="budget" className="mt-0">
                <BudgetSection budget={budget} isLoading={isLoading} />
              </TabsContent>
            </ScrollArea>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

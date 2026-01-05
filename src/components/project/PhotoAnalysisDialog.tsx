import { 
  Sparkles,
  Loader2,
  FileText,
  Wrench,
  DollarSign,
  Eye,
  Shield,
  Download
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
import { useToast } from "@/hooks/use-toast";
import { usePhotoAnalysisViewModel } from "@/presentation/viewmodels/usePhotoAnalysisViewModel";
import { AnalyzedImageOverlay } from "./AnalyzedImageOverlay";
import { FindingsList } from "./FindingsList";
import { RepairPlanList } from "./RepairPlanList";
import { BudgetSection } from "./BudgetSection";
import { Photo } from "@/domain/entities/Photo";
import { generateAnalysisPDF } from "@/utils/pdfGenerator";

interface PhotoAnalysisDialogProps {
  photo: Photo;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAnalysisComplete: () => void;
}

export function PhotoAnalysisDialog({ 
  photo, 
  open, 
  onOpenChange,
  onAnalysisComplete 
}: PhotoAnalysisDialogProps) {
  const { toast } = useToast();
  const { state, actions } = usePhotoAnalysisViewModel(photo, onAnalysisComplete);

  const handleAnalyze = async () => {
    try {
      await actions.analyze();
      toast({ title: "Análise concluída com sucesso!" });
    } catch (error) {
      toast({ 
        title: "Erro ao analisar foto", 
        description: "Tente novamente em alguns instantes",
        variant: "destructive" 
      });
    }
  };

  const handleDownloadPDF = () => {
    if (!state.analysisData) return;
    
    if (!state.budget || state.budget.items.length === 0) {
      toast({
        title: "Orçamento não disponível",
        description: "A análise não possui orçamento. Tente analisar novamente.",
        variant: "destructive",
      });
      return;
    }

    try {
      generateAnalysisPDF({
        analysis: state.analysisData,
        findings: state.findings,
        repairPlans: state.repairPlans,
        budget: state.budget,
        photoFilename: photo.originalFilename,
      });
      toast({ title: "PDF gerado com sucesso!" });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        title: "Erro ao gerar PDF",
        description: "Tente novamente",
        variant: "destructive",
      });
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
              <DialogTitle className="text-lg">{photo.originalFilename}</DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Enviado em {new Date(photo.createdAt).toLocaleDateString("pt-BR")}
              </p>
            </div>
            {state.analysisData && (
              <div className="flex items-center gap-2">
                <Badge className={getSeverityClass(state.analysisData.severityOverall)}>
                  Severidade: {state.analysisData.severityOverall || "N/A"}
                </Badge>
                <Badge variant="outline" className={getRiskClass(state.analysisData.riskOverall)}>
                  Risco: {state.analysisData.riskOverall || "N/A"}
                </Badge>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="gap-1.5 ml-2"
                  onClick={handleDownloadPDF}
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">Baixar PDF</span>
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>

        {!state.analysisData ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="relative w-full max-w-md aspect-video rounded-lg overflow-hidden mb-6 bg-muted">
              {state.imageUrl && (
                <img 
                  src={state.imageUrl} 
                  alt={photo.originalFilename}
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
              disabled={state.isAnalyzing}
            >
              {state.isAnalyzing ? (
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
                <Eye className="h-4 w-4" />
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
                  imageUrl={state.imageUrl} 
                  findings={state.findings}
                  imageWidth={photo.widthPx}
                  imageHeight={photo.heightPx}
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
                      {state.analysisData.summary || "Análise concluída. Verifique os achados para mais detalhes."}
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
                <FindingsList findings={state.findings} isLoading={state.isLoading} />
              </TabsContent>

              <TabsContent value="repair" className="mt-0">
                <RepairPlanList plans={state.repairPlans} isLoading={state.isLoading} />
              </TabsContent>

              <TabsContent value="budget" className="mt-0">
                <BudgetSection budget={state.budget} isLoading={state.isLoading} />
              </TabsContent>
            </ScrollArea>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

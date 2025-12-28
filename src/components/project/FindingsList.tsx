import { 
  AlertTriangle, 
  CheckCircle2, 
  Target,
  Loader2,
  ChevronDown
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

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
}

interface FindingsListProps {
  findings: Finding[];
  isLoading: boolean;
}

const categoryLabels: Record<string, string> = {
  corrosao: "Corrosão",
  fissura: "Fissura/Trinca",
  umidade: "Umidade/Infiltração",
  vegetacao: "Vegetação Parasitária",
  bolor: "Bolor/Mofo",
};

const categoryColors: Record<string, string> = {
  corrosao: "bg-orange-500/10 text-orange-600 border-orange-500/30",
  fissura: "bg-purple-500/10 text-purple-600 border-purple-500/30",
  umidade: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  vegetacao: "bg-green-500/10 text-green-600 border-green-500/30",
  bolor: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30",
};

export function FindingsList({ findings, isLoading }: FindingsListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (findings.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <CheckCircle2 className="h-12 w-12 text-success mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">Nenhuma patologia identificada</h3>
          <p className="text-muted-foreground">
            A análise não encontrou manifestações patológicas nesta imagem
          </p>
        </CardContent>
      </Card>
    );
  }

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "grave":
        return <Badge className="severity-grave">Grave</Badge>;
      case "moderada":
        return <Badge className="severity-moderada">Moderada</Badge>;
      case "leve":
        return <Badge className="severity-leve">Leve</Badge>;
      default:
        return <Badge variant="secondary">{severity}</Badge>;
    }
  };

  const getRiskBadge = (risk: string) => {
    const colors = {
      alto: "bg-destructive/10 text-destructive border-destructive/30",
      medio: "bg-warning/10 text-warning border-warning/30",
      baixo: "bg-success/10 text-success border-success/30",
    };
    
    return (
      <Badge variant="outline" className={colors[risk as keyof typeof colors] || ""}>
        Risco {risk}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Target className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Achados Identificados ({findings.length})</h3>
      </div>

      <Accordion type="multiple" className="space-y-3">
        {findings.map((finding, index) => (
          <AccordionItem 
            key={finding.id} 
            value={finding.id}
            className="border rounded-lg px-4"
          >
            <AccordionTrigger className="hover:no-underline py-4">
              <div className="flex items-center gap-3 flex-1">
                <Badge 
                  variant="outline" 
                  className={categoryColors[finding.category] || ""}
                >
                  {categoryLabels[finding.category] || finding.category}
                </Badge>
                {finding.subtype && (
                  <span className="text-sm text-muted-foreground">
                    {finding.subtype}
                  </span>
                )}
                <div className="flex gap-2 ml-auto mr-2">
                  {getSeverityBadge(finding.severity)}
                  {getRiskBadge(finding.risk)}
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="space-y-4 pt-2">
                {/* Confidence */}
                {finding.confidence && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Confiança da IA:</span>
                    <div className="flex-1 h-2 bg-muted rounded-full max-w-[200px]">
                      <div 
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${finding.confidence * 100}%` }}
                      />
                    </div>
                    <span className="font-medium">{Math.round(finding.confidence * 100)}%</span>
                  </div>
                )}

                {/* Evidences */}
                {finding.evidences && finding.evidences.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Evidências Visuais</h4>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      {finding.evidences.map((evidence, i) => (
                        <li key={i}>{evidence}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Probable Causes */}
                {finding.probable_causes && finding.probable_causes.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Causas Prováveis</h4>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      {finding.probable_causes.map((cause, i) => (
                        <li key={i}>{cause}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Field Validations */}
                {finding.field_validations && finding.field_validations.length > 0 && (
                  <div className="bg-warning/10 border border-warning/30 rounded-lg p-3">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-warning" />
                      Validações em Campo Recomendadas
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {finding.field_validations.map((validation, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-warning">•</span>
                          {validation}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

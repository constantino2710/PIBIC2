import { useState, useEffect } from "react";
import { 
  Eye, 
  Trash2, 
  Sparkles, 
  Loader2, 
  AlertTriangle,
  CheckCircle2,
  Clock,
  LucideIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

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
  analysis?: Analysis | null;
}

interface StatusInfo {
  label: string;
  icon: LucideIcon;
  variant: "default" | "secondary" | "destructive";
  color: string;
}

interface PhotoCardProps {
  photo: Photo;
  statusInfo: StatusInfo;
  onView: () => void;
  onDelete: () => void;
  onAnalysisComplete: () => void;
}

export function PhotoCard({ 
  photo, 
  statusInfo, 
  onView, 
  onDelete,
  onAnalysisComplete 
}: PhotoCardProps) {
  const [imageUrl, setImageUrl] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { toast } = useToast();
  const StatusIcon = statusInfo.icon;

  useEffect(() => {
    const { data } = supabase.storage
      .from("photos")
      .getPublicUrl(photo.storage_path);
    
    setImageUrl(data.publicUrl);
  }, [photo.storage_path]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-photo", {
        body: { photoId: photo.id },
      });

      if (error) throw error;

      toast({ title: "Análise concluída com sucesso!" });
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

  return (
    <Card className="overflow-hidden card-hover group">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {imageUrl ? (
          <img 
            src={imageUrl} 
            alt={photo.original_filename}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}
        
        {/* Status Badge */}
        <div className="absolute top-2 left-2">
          <Badge 
            variant={statusInfo.variant}
            className={`gap-1 ${photo.analysis?.severity_overall ? getSeverityClass(photo.analysis.severity_overall) : ""}`}
          >
            <StatusIcon className="h-3 w-3" />
            {statusInfo.label}
          </Badge>
        </div>

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
          <div className="flex gap-2 w-full">
            <Button 
              size="sm" 
              className="flex-1 gap-1.5"
              onClick={onView}
            >
              <Eye className="h-4 w-4" />
              Ver Detalhes
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              className="bg-background/50"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <CardContent className="p-3">
        <p className="text-sm font-medium truncate mb-2" title={photo.original_filename}>
          {photo.original_filename}
        </p>
        
        {photo.analysis ? (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {photo.analysis.summary || "Análise disponível"}
          </p>
        ) : (
          <Button 
            size="sm" 
            variant="outline" 
            className="w-full gap-1.5"
            onClick={handleAnalyze}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analisando...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analisar com IA
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

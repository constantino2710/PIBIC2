import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  ArrowLeft, 
  Plus, 
  Camera, 
  Calendar, 
  MapPin, 
  Building2,
  Loader2,
  ImageIcon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AppLayout } from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PhotoUpload } from "@/components/project/PhotoUpload";
import { PhotoCard } from "@/components/project/PhotoCard";
import { PhotoAnalysisDialog } from "@/components/project/PhotoAnalysisDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Project {
  id: string;
  title: string;
  address: string | null;
  city: string | null;
  state_uf: string | null;
  notes: string | null;
  created_at: string;
}

interface Inspection {
  id: string;
  inspection_date: string;
  environment_type: string;
  status: "draft" | "processing" | "done" | "error";
  general_notes: string | null;
}

interface Photo {
  id: string;
  storage_path: string;
  original_filename: string;
  created_at: string;
  inspection_id: string;
  analysis?: Analysis | null;
}

interface Analysis {
  id: string;
  summary: string | null;
  severity_overall: "leve" | "moderada" | "grave" | null;
  risk_overall: "baixo" | "medio" | "alto" | null;
  created_at: string;
}

export default function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [photoToDelete, setPhotoToDelete] = useState<Photo | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { toast } = useToast();

  const fetchProjectData = useCallback(async () => {
    if (!projectId) return;

    try {
      // Fetch project
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .maybeSingle();

      if (projectError) throw projectError;
      if (!projectData) {
        toast({ title: "Projeto não encontrado", variant: "destructive" });
        return;
      }

      setProject(projectData);

      // Fetch or create default inspection
      let { data: inspectionData, error: inspectionError } = await supabase
        .from("inspections")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (inspectionError) throw inspectionError;

      if (!inspectionData) {
        // Create default inspection
        const { data: newInspection, error: createError } = await supabase
          .from("inspections")
          .insert({
            project_id: projectId,
            environment_type: "geral",
            status: "draft",
          })
          .select()
          .single();

        if (createError) throw createError;
        inspectionData = newInspection;
      }

      setInspection(inspectionData);

      // Fetch photos with analyses
      const { data: photosData, error: photosError } = await supabase
        .from("photos")
        .select(`
          *,
          analyses (
            id,
            summary,
            severity_overall,
            risk_overall,
            created_at
          )
        `)
        .eq("inspection_id", inspectionData.id)
        .order("created_at", { ascending: false });

      if (photosError) throw photosError;

      const photosWithAnalysis = (photosData || []).map(photo => ({
        ...photo,
        analysis: photo.analyses?.[0] || null,
      }));

      setPhotos(photosWithAnalysis);
    } catch (error) {
      console.error("Error fetching project:", error);
      toast({ title: "Erro ao carregar projeto", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    fetchProjectData();
  }, [fetchProjectData]);

  const handlePhotoUploaded = () => {
    fetchProjectData();
  };

  const handleDeletePhoto = async () => {
    if (!photoToDelete) return;

    setIsDeleting(true);
    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from("photos")
        .remove([photoToDelete.storage_path]);

      if (storageError) {
        console.error("Storage delete error:", storageError);
      }

      // Delete from database (cascades to analyses, findings, etc.)
      const { error: dbError } = await supabase
        .from("photos")
        .delete()
        .eq("id", photoToDelete.id);

      if (dbError) throw dbError;

      toast({ title: "Foto excluída com sucesso" });
      setPhotos(photos.filter(p => p.id !== photoToDelete.id));
    } catch (error) {
      console.error("Error deleting photo:", error);
      toast({ title: "Erro ao excluir foto", variant: "destructive" });
    } finally {
      setIsDeleting(false);
      setPhotoToDelete(null);
    }
  };

  const getStatusInfo = (photo: Photo) => {
    if (!photo.analysis) {
      return { 
        label: "Pendente", 
        icon: Clock, 
        variant: "secondary" as const,
        color: "text-muted-foreground" 
      };
    }
    
    const severity = photo.analysis.severity_overall;
    if (severity === "grave") {
      return { 
        label: "Grave", 
        icon: AlertTriangle, 
        variant: "destructive" as const,
        color: "text-destructive" 
      };
    }
    if (severity === "moderada") {
      return { 
        label: "Moderada", 
        icon: AlertTriangle, 
        variant: "default" as const,
        color: "text-warning" 
      };
    }
    return { 
      label: "Analisado", 
      icon: CheckCircle2, 
      variant: "secondary" as const,
      color: "text-success" 
    };
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!project) {
    return (
      <AppLayout>
        <div className="text-center py-24">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-lg font-medium mb-2">Projeto não encontrado</h2>
          <Link to="/dashboard">
            <Button variant="outline">Voltar ao Dashboard</Button>
          </Link>
        </div>
      </AppLayout>
    );
  }

  const analyzedCount = photos.filter(p => p.analysis).length;
  const pendingCount = photos.length - analyzedCount;

  return (
    <AppLayout>
      <div className="space-y-6 animate-in-up">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <Link 
            to="/dashboard" 
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors w-fit"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar aos Projetos
          </Link>
          
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">{project.title}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                {project.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {project.city}{project.state_uf ? `, ${project.state_uf}` : ""}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {new Date(project.created_at).toLocaleDateString("pt-BR")}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Camera className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{photos.length}</p>
                  <p className="text-xs text-muted-foreground">Total de Fotos</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                  <CheckCircle2 className="h-5 w-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{analyzedCount}</p>
                  <p className="text-xs text-muted-foreground">Analisadas</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
                  <Clock className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{pendingCount}</p>
                  <p className="text-xs text-muted-foreground">Pendentes</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {photos.filter(p => p.analysis?.severity_overall === "grave").length}
                  </p>
                  <p className="text-xs text-muted-foreground">Graves</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upload Section */}
        {inspection && (
          <PhotoUpload 
            inspectionId={inspection.id} 
            onUploadComplete={handlePhotoUploaded}
          />
        )}

        {/* Photos Grid */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Fotos do Projeto</h2>
          
          {photos.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <ImageIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Nenhuma foto adicionada</h3>
                <p className="text-muted-foreground">
                  Arraste fotos para a área acima ou clique para selecionar
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {photos.map((photo) => (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  statusInfo={getStatusInfo(photo)}
                  onView={() => setSelectedPhoto(photo)}
                  onDelete={() => setPhotoToDelete(photo)}
                  onAnalysisComplete={fetchProjectData}
                />
              ))}
            </div>
          )}
        </div>

        {/* Legal Disclaimer */}
        <Card className="bg-muted/50 border-dashed">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
              <div className="text-sm text-muted-foreground">
                <p className="font-medium text-foreground mb-1">Aviso Legal</p>
                <p>
                  Este sistema é uma ferramenta de apoio à triagem e análise preliminar de 
                  manifestações patológicas. As análises geradas por IA não substituem a 
                  vistoria técnica e o laudo de um engenheiro habilitado. Sempre consulte 
                  um profissional para diagnóstico definitivo e intervenções.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analysis Dialog */}
      {selectedPhoto && (
        <PhotoAnalysisDialog
          photo={selectedPhoto}
          open={!!selectedPhoto}
          onOpenChange={(open) => !open && setSelectedPhoto(null)}
          onAnalysisComplete={fetchProjectData}
        />
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!photoToDelete} onOpenChange={(open) => !open && setPhotoToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir foto?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. A foto e todas as análises relacionadas serão 
              permanentemente excluídas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeletePhoto}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}

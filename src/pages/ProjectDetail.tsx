import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  ArrowLeft, 
  Camera, 
  Calendar, 
  MapPin, 
  Building2,
  Loader2,
  ImageIcon,
  AlertTriangle,
  CheckCircle2,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AppLayout } from "@/components/layout/AppLayout";
import { useToast } from "@/hooks/use-toast";
import { PhotoUpload } from "@/components/project/PhotoUpload";
import { PhotoCard } from "@/components/project/PhotoCard";
import { PhotoAnalysisDialog } from "@/components/project/PhotoAnalysisDialog";
import { useProjectDetailViewModel } from "@/presentation/viewmodels/useProjectDetailViewModel";
import { Photo } from "@/domain/entities/Photo";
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

export default function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>();
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [photoToDelete, setPhotoToDelete] = useState<Photo | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { toast } = useToast();
  const { state, actions } = useProjectDetailViewModel(projectId);

  const handleDeletePhoto = async () => {
    if (!photoToDelete) return;

    setIsDeleting(true);
    try {
      await actions.deletePhoto(photoToDelete.id, photoToDelete.storagePath);
      toast({ title: "Foto excluída com sucesso" });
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
    
    const severity = photo.analysis.severityOverall;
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

  if (state.isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!state.project) {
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
              <h1 className="text-2xl font-bold">{state.project.title}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                {state.project.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {state.project.city}{state.project.stateUf ? `, ${state.project.stateUf}` : ""}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {new Date(state.project.createdAt).toLocaleDateString("pt-BR")}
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
                  <p className="text-2xl font-bold">{state.photos.length}</p>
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
                  <p className="text-2xl font-bold">{state.analyzedCount}</p>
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
                  <p className="text-2xl font-bold">{state.pendingCount}</p>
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
                  <p className="text-2xl font-bold">{state.severeCount}</p>
                  <p className="text-xs text-muted-foreground">Graves</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upload Section */}
        {state.inspection && (
          <PhotoUpload 
            inspectionId={state.inspection.id} 
            onUploadComplete={actions.refreshData}
          />
        )}

        {/* Photos Grid */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Fotos do Projeto</h2>
          
          {state.photos.length === 0 ? (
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
              {state.photos.map((photo) => (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  statusInfo={getStatusInfo(photo)}
                  onView={() => setSelectedPhoto(photo)}
                  onDelete={() => setPhotoToDelete(photo)}
                  onAnalysisComplete={actions.refreshData}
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
          onAnalysisComplete={actions.refreshData}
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

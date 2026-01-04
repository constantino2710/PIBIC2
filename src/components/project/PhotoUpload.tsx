import { Upload, ImagePlus, Loader2, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { usePhotoUploadViewModel } from "@/presentation/viewmodels/usePhotoUploadViewModel";

interface PhotoUploadProps {
  inspectionId: string;
  onUploadComplete: () => void;
}

export function PhotoUpload({ inspectionId, onUploadComplete }: PhotoUploadProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { state, actions } = usePhotoUploadViewModel(
    inspectionId,
    user?.id || "",
    onUploadComplete
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    actions.setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    actions.setDragActive(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    actions.setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      try {
        await actions.processFiles(e.dataTransfer.files);
      } catch (error) {
        if (error instanceof Error && error.message === "No image files selected") {
          toast({ title: "Selecione apenas arquivos de imagem", variant: "destructive" });
        } else {
          toast({ title: "Erro ao enviar arquivo", variant: "destructive" });
        }
      }
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      try {
        await actions.processFiles(e.target.files);
      } catch (error) {
        if (error instanceof Error && error.message === "No image files selected") {
          toast({ title: "Selecione apenas arquivos de imagem", variant: "destructive" });
        } else {
          toast({ title: "Erro ao enviar arquivo", variant: "destructive" });
        }
      }
      e.target.value = "";
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div
          className={`upload-zone ${state.isDragActive ? "active" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => document.getElementById("photo-input")?.click()}
        >
          <input
            id="photo-input"
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <ImagePlus className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="font-medium">Arraste fotos aqui ou clique para selecionar</p>
              <p className="text-sm text-muted-foreground mt-1">
                Formatos suportados: JPG, PNG, WEBP • Múltiplas fotos permitidas
              </p>
            </div>
          </div>
        </div>

        {/* Uploading Files Preview */}
        {state.uploadingFiles.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {state.uploadingFiles.map((file) => (
              <div 
                key={file.id} 
                className="relative rounded-lg overflow-hidden border bg-muted/50"
              >
                <img 
                  src={file.preview} 
                  alt={file.file.name}
                  className="w-full h-24 object-cover"
                />
                <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                  {file.status === "uploading" && (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  )}
                  {file.status === "done" && (
                    <div className="text-success text-sm font-medium">✓ Enviado</div>
                  )}
                  {file.status === "error" && (
                    <div className="text-destructive text-sm font-medium">Erro</div>
                  )}
                  {file.status === "pending" && (
                    <div className="text-muted-foreground text-sm">Aguardando...</div>
                  )}
                </div>
                {(file.status === "pending" || file.status === "error") && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      actions.cancelUpload(file.id);
                    }}
                    className="absolute top-1 right-1 p-1 rounded-full bg-background/80 hover:bg-background"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

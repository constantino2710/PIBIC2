import { useState, useCallback } from "react";
import { Upload, ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface PhotoUploadProps {
  inspectionId: string;
  onUploadComplete: () => void;
}

interface UploadingFile {
  id: string;
  file: File;
  preview: string;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
}

export function PhotoUpload({ inspectionId, onUploadComplete }: PhotoUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const { user } = useAuth();
  const { toast } = useToast();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  }, []);

  const processFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter(file => 
      file.type.startsWith("image/")
    );

    if (imageFiles.length === 0) {
      toast({ title: "Selecione apenas arquivos de imagem", variant: "destructive" });
      return;
    }

    const newUploadingFiles: UploadingFile[] = imageFiles.map(file => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
      progress: 0,
      status: "pending" as const,
    }));

    setUploadingFiles(prev => [...prev, ...newUploadingFiles]);

    // Upload each file
    for (const uploadFile of newUploadingFiles) {
      await uploadSingleFile(uploadFile);
    }

    onUploadComplete();
  };

  const uploadSingleFile = async (uploadFile: UploadingFile) => {
    setUploadingFiles(prev => 
      prev.map(f => f.id === uploadFile.id ? { ...f, status: "uploading" as const } : f)
    );

    try {
      const fileExt = uploadFile.file.name.split(".").pop();
      const fileName = `${user?.id}/${inspectionId}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("photos")
        .upload(fileName, uploadFile.file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Get image dimensions
      const dimensions = await getImageDimensions(uploadFile.file);

      // Create photo record
      const { error: dbError } = await supabase
        .from("photos")
        .insert({
          inspection_id: inspectionId,
          storage_path: fileName,
          original_filename: uploadFile.file.name,
          width_px: dimensions.width,
          height_px: dimensions.height,
        });

      if (dbError) throw dbError;

      setUploadingFiles(prev => 
        prev.map(f => f.id === uploadFile.id ? { ...f, status: "done" as const, progress: 100 } : f)
      );

      // Remove from list after short delay
      setTimeout(() => {
        setUploadingFiles(prev => prev.filter(f => f.id !== uploadFile.id));
        URL.revokeObjectURL(uploadFile.preview);
      }, 1000);

    } catch (error) {
      console.error("Upload error:", error);
      setUploadingFiles(prev => 
        prev.map(f => f.id === uploadFile.id ? { ...f, status: "error" as const } : f)
      );
      toast({ title: `Erro ao enviar ${uploadFile.file.name}`, variant: "destructive" });
    }
  };

  const getImageDimensions = (file: File): Promise<{ width: number; height: number }> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => {
        resolve({ width: 0, height: 0 });
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(file);
    });
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  }, [inspectionId]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      e.target.value = "";
    }
  };

  const cancelUpload = (id: string) => {
    setUploadingFiles(prev => {
      const file = prev.find(f => f.id === id);
      if (file) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter(f => f.id !== id);
    });
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div
          className={`upload-zone ${isDragActive ? "active" : ""}`}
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
        {uploadingFiles.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {uploadingFiles.map((file) => (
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
                      cancelUpload(file.id);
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

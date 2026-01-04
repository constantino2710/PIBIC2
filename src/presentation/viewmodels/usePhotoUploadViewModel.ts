import { useState, useCallback } from "react";
import { useUseCases, useRepositories } from "@/presentation/di/DependencyContainer";

export interface UploadingFile {
  id: string;
  file: File;
  preview: string;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
}

export interface PhotoUploadState {
  isDragActive: boolean;
  uploadingFiles: UploadingFile[];
}

export interface PhotoUploadActions {
  setDragActive: (active: boolean) => void;
  processFiles: (files: FileList | File[]) => Promise<void>;
  cancelUpload: (id: string) => void;
}

export interface UsePhotoUploadViewModelResult {
  state: PhotoUploadState;
  actions: PhotoUploadActions;
}

export function usePhotoUploadViewModel(
  inspectionId: string,
  userId: string,
  onUploadComplete: () => void
): UsePhotoUploadViewModelResult {
  const { uploadPhoto } = useUseCases();
  
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);

  const processFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((file) =>
      file.type.startsWith("image/")
    );

    if (imageFiles.length === 0) {
      throw new Error("No image files selected");
    }

    const newUploadingFiles: UploadingFile[] = imageFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
      progress: 0,
      status: "pending" as const,
    }));

    setUploadingFiles((prev) => [...prev, ...newUploadingFiles]);

    for (const uploadFile of newUploadingFiles) {
      await uploadSingleFile(uploadFile);
    }

    onUploadComplete();
  };

  const uploadSingleFile = async (uploadFile: UploadingFile) => {
    setUploadingFiles((prev) =>
      prev.map((f) =>
        f.id === uploadFile.id ? { ...f, status: "uploading" as const } : f
      )
    );

    try {
      await uploadPhoto.execute({
        inspectionId,
        file: uploadFile.file,
        userId,
      });

      setUploadingFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id
            ? { ...f, status: "done" as const, progress: 100 }
            : f
        )
      );

      setTimeout(() => {
        setUploadingFiles((prev) => prev.filter((f) => f.id !== uploadFile.id));
        URL.revokeObjectURL(uploadFile.preview);
      }, 1000);
    } catch (error) {
      console.error("Upload error:", error);
      setUploadingFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id ? { ...f, status: "error" as const } : f
        )
      );
      throw error;
    }
  };

  const cancelUpload = useCallback((id: string) => {
    setUploadingFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  return {
    state: {
      isDragActive,
      uploadingFiles,
    },
    actions: {
      setDragActive: setIsDragActive,
      processFiles,
      cancelUpload,
    },
  };
}

import { useState, useEffect } from "react";
import { useUseCases, useRepositories } from "@/presentation/di/DependencyContainer";
import { Photo } from "@/domain/entities/Photo";

export interface PhotoCardState {
  imageUrl: string;
  isAnalyzing: boolean;
}

export interface PhotoCardActions {
  analyze: () => Promise<void>;
}

export interface UsePhotoCardViewModelResult {
  state: PhotoCardState;
  actions: PhotoCardActions;
}

export function usePhotoCardViewModel(
  photo: Photo,
  onAnalysisComplete: () => void
): UsePhotoCardViewModelResult {
  const { analyzePhoto } = useUseCases();
  const { photo: photoRepository } = useRepositories();
  
  const [imageUrl, setImageUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    const url = photoRepository.getPublicUrl(photo.storagePath);
    setImageUrl(url);
  }, [photo.storagePath, photoRepository]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      await analyzePhoto.execute(photo.id);
      onAnalysisComplete();
    } catch (error) {
      console.error("Analysis error:", error);
      throw error;
    } finally {
      setIsAnalyzing(false);
    }
  };

  return {
    state: {
      imageUrl,
      isAnalyzing,
    },
    actions: {
      analyze: handleAnalyze,
    },
  };
}

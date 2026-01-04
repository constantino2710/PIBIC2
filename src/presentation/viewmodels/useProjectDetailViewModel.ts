import { useState, useEffect, useCallback } from "react";
import { useUseCases, useRepositories } from "@/presentation/di/DependencyContainer";
import { Project } from "@/domain/entities/Project";
import { Inspection } from "@/domain/entities/Inspection";
import { Photo } from "@/domain/entities/Photo";

export interface ProjectDetailState {
  project: Project | null;
  inspection: Inspection | null;
  photos: Photo[];
  isLoading: boolean;
  analyzedCount: number;
  pendingCount: number;
  severeCount: number;
}

export interface ProjectDetailActions {
  refreshData: () => Promise<void>;
  deletePhoto: (photoId: string, storagePath: string) => Promise<void>;
  getPhotoUrl: (storagePath: string) => string;
}

export interface UseProjectDetailViewModelResult {
  state: ProjectDetailState;
  actions: ProjectDetailActions;
}

export function useProjectDetailViewModel(projectId: string | undefined): UseProjectDetailViewModelResult {
  const { getProjectById, getOrCreateInspection, getPhotosByInspection, deletePhoto } = useUseCases();
  const { photo: photoRepository } = useRepositories();
  
  const [project, setProject] = useState<Project | null>(null);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!projectId) return;

    setIsLoading(true);
    try {
      const projectData = await getProjectById.execute(projectId);
      if (!projectData) {
        setProject(null);
        return;
      }

      setProject(projectData);

      const inspectionData = await getOrCreateInspection.execute(projectId);
      setInspection(inspectionData);

      const photosData = await getPhotosByInspection.execute(inspectionData.id);
      setPhotos(photosData);
    } catch (error) {
      console.error("Error fetching project data:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [projectId, getProjectById, getOrCreateInspection, getPhotosByInspection]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDeletePhoto = async (photoId: string, storagePath: string) => {
    await deletePhoto.execute(photoId, storagePath);
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const getPhotoUrl = (storagePath: string): string => {
    return photoRepository.getPublicUrl(storagePath);
  };

  const analyzedCount = photos.filter((p) => p.analysis).length;
  const pendingCount = photos.length - analyzedCount;
  const severeCount = photos.filter((p) => p.analysis?.severityOverall === "grave").length;

  return {
    state: {
      project,
      inspection,
      photos,
      isLoading,
      analyzedCount,
      pendingCount,
      severeCount,
    },
    actions: {
      refreshData: fetchData,
      deletePhoto: handleDeletePhoto,
      getPhotoUrl,
    },
  };
}

import { createContext, useContext, ReactNode, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";

// Data Sources
import { SupabaseDataSource, ISupabaseDataSource } from "@/data/datasources/SupabaseDataSource";

// Repositories
import { ProjectRepository } from "@/data/repositories/ProjectRepository";
import { InspectionRepository } from "@/data/repositories/InspectionRepository";
import { PhotoRepository } from "@/data/repositories/PhotoRepository";
import { AnalysisRepository } from "@/data/repositories/AnalysisRepository";
import { StorageRepository } from "@/data/repositories/StorageRepository";
import { ProfileRepository } from "@/data/repositories/ProfileRepository";

// Repository Interfaces
import { IProjectRepository } from "@/domain/repositories/IProjectRepository";
import { IInspectionRepository } from "@/domain/repositories/IInspectionRepository";
import { IPhotoRepository } from "@/domain/repositories/IPhotoRepository";
import { IAnalysisRepository } from "@/domain/repositories/IAnalysisRepository";
import { IStorageRepository } from "@/domain/repositories/IStorageRepository";
import { IProfileRepository } from "@/domain/repositories/IProfileRepository";

// Use Cases
import { GetProjectsUseCase } from "@/domain/usecases/GetProjectsUseCase";
import { GetProjectByIdUseCase } from "@/domain/usecases/GetProjectByIdUseCase";
import { CreateProjectUseCase } from "@/domain/usecases/CreateProjectUseCase";
import { GetOrCreateInspectionUseCase } from "@/domain/usecases/GetOrCreateInspectionUseCase";
import { GetPhotosByInspectionUseCase } from "@/domain/usecases/GetPhotosByInspectionUseCase";
import { UploadPhotoUseCase } from "@/domain/usecases/UploadPhotoUseCase";
import { DeletePhotoUseCase } from "@/domain/usecases/DeletePhotoUseCase";
import { GetAnalysisDetailsUseCase } from "@/domain/usecases/GetAnalysisDetailsUseCase";
import { AnalyzePhotoUseCase } from "@/domain/usecases/AnalyzePhotoUseCase";
import { GetUserProfileUseCase } from "@/domain/usecases/GetUserProfileUseCase";

export interface UseCases {
  getProjects: GetProjectsUseCase;
  getProjectById: GetProjectByIdUseCase;
  createProject: CreateProjectUseCase;
  getOrCreateInspection: GetOrCreateInspectionUseCase;
  getPhotosByInspection: GetPhotosByInspectionUseCase;
  uploadPhoto: UploadPhotoUseCase;
  deletePhoto: DeletePhotoUseCase;
  getAnalysisDetails: GetAnalysisDetailsUseCase;
  analyzePhoto: AnalyzePhotoUseCase;
  getUserProfile: GetUserProfileUseCase;
}

export interface Repositories {
  project: IProjectRepository;
  inspection: IInspectionRepository;
  photo: IPhotoRepository;
  analysis: IAnalysisRepository;
  storage: IStorageRepository;
  profile: IProfileRepository;
}

interface DependencyContainerValue {
  useCases: UseCases;
  repositories: Repositories;
}

const DependencyContext = createContext<DependencyContainerValue | undefined>(undefined);

export function DependencyProvider({ children }: { children: ReactNode }) {
  const container = useMemo(() => {
    // Create Data Source
    const dataSource: ISupabaseDataSource = new SupabaseDataSource(supabase);

    // Create Repositories
    const projectRepository = new ProjectRepository(dataSource);
    const inspectionRepository = new InspectionRepository(dataSource);
    const photoRepository = new PhotoRepository(dataSource);
    const analysisRepository = new AnalysisRepository(dataSource);
    const storageRepository = new StorageRepository(dataSource);
    const profileRepository = new ProfileRepository(dataSource);

    const repositories: Repositories = {
      project: projectRepository,
      inspection: inspectionRepository,
      photo: photoRepository,
      analysis: analysisRepository,
      storage: storageRepository,
      profile: profileRepository,
    };

    // Create Use Cases
    const useCases: UseCases = {
      getProjects: new GetProjectsUseCase(projectRepository),
      getProjectById: new GetProjectByIdUseCase(projectRepository),
      createProject: new CreateProjectUseCase(projectRepository),
      getOrCreateInspection: new GetOrCreateInspectionUseCase(inspectionRepository),
      getPhotosByInspection: new GetPhotosByInspectionUseCase(photoRepository),
      uploadPhoto: new UploadPhotoUseCase(photoRepository, storageRepository),
      deletePhoto: new DeletePhotoUseCase(photoRepository, storageRepository),
      getAnalysisDetails: new GetAnalysisDetailsUseCase(analysisRepository),
      analyzePhoto: new AnalyzePhotoUseCase(analysisRepository),
      getUserProfile: new GetUserProfileUseCase(profileRepository),
    };

    return { useCases, repositories };
  }, []);

  return (
    <DependencyContext.Provider value={container}>
      {children}
    </DependencyContext.Provider>
  );
}

export function useDependencies(): DependencyContainerValue {
  const context = useContext(DependencyContext);
  if (context === undefined) {
    throw new Error("useDependencies must be used within a DependencyProvider");
  }
  return context;
}

export function useUseCases(): UseCases {
  return useDependencies().useCases;
}

export function useRepositories(): Repositories {
  return useDependencies().repositories;
}

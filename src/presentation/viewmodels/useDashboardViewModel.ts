import { useState, useEffect, useCallback } from "react";
import { useUseCases } from "@/presentation/di/DependencyContainer";
import { Project } from "@/domain/entities/Project";

export interface DashboardState {
  projects: Project[];
  isLoading: boolean;
  searchQuery: string;
  filteredProjects: Project[];
}

export interface DashboardActions {
  setSearchQuery: (query: string) => void;
  createProject: (input: {
    title: string;
    address?: string;
    city?: string;
    stateUf?: string;
    notes?: string;
    ownerId: string;
  }) => Promise<void>;
  refreshProjects: () => Promise<void>;
}

export interface UseDashboardViewModelResult {
  state: DashboardState;
  actions: DashboardActions;
}

export function useDashboardViewModel(): UseDashboardViewModelResult {
  const { getProjects, createProject } = useUseCases();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getProjects.execute();
      setProjects(data);
    } catch (error) {
      console.error("Error fetching projects:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [getProjects]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const filteredProjects = projects.filter((p) =>
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.stateUf?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateProject = async (input: {
    title: string;
    address?: string;
    city?: string;
    stateUf?: string;
    notes?: string;
    ownerId: string;
  }) => {
    await createProject.execute({
      title: input.title,
      address: input.address || null,
      city: input.city || null,
      stateUf: input.stateUf || null,
      notes: input.notes || null,
      ownerId: input.ownerId,
    });
    await fetchProjects();
  };

  return {
    state: {
      projects,
      isLoading,
      searchQuery,
      filteredProjects,
    },
    actions: {
      setSearchQuery,
      createProject: handleCreateProject,
      refreshProjects: fetchProjects,
    },
  };
}

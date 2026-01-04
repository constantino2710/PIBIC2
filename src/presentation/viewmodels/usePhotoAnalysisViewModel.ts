import { useState, useEffect } from "react";
import { useUseCases, useRepositories } from "@/presentation/di/DependencyContainer";
import { Photo, Analysis } from "@/domain/entities";
import { Finding } from "@/domain/entities/Finding";
import { RepairPlan } from "@/domain/entities/RepairPlan";
import { Budget } from "@/domain/entities/Budget";

export interface PhotoAnalysisState {
  imageUrl: string;
  isAnalyzing: boolean;
  isLoading: boolean;
  analysisData: Analysis | null;
  findings: Finding[];
  repairPlans: RepairPlan[];
  budget: Budget | null;
}

export interface PhotoAnalysisActions {
  analyze: () => Promise<void>;
}

export interface UsePhotoAnalysisViewModelResult {
  state: PhotoAnalysisState;
  actions: PhotoAnalysisActions;
}

export function usePhotoAnalysisViewModel(
  photo: Photo,
  onAnalysisComplete: () => void
): UsePhotoAnalysisViewModelResult {
  const { analyzePhoto, getAnalysisDetails } = useUseCases();
  const { photo: photoRepository, analysis: analysisRepository } = useRepositories();
  
  const [imageUrl, setImageUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState<Analysis | null>(photo.analysis || null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [repairPlans, setRepairPlans] = useState<RepairPlan[]>([]);
  const [budget, setBudget] = useState<Budget | null>(null);

  useEffect(() => {
    const url = photoRepository.getPublicUrl(photo.storagePath);
    setImageUrl(url);
  }, [photo.storagePath, photoRepository]);

  useEffect(() => {
    if (photo.analysis?.id) {
      fetchAnalysisDetails(photo.analysis.id);
    }
  }, [photo.analysis?.id]);

  const fetchAnalysisDetails = async (analysisId: string) => {
    setIsLoading(true);
    try {
      const details = await getAnalysisDetails.execute(analysisId);
      if (details) {
        setAnalysisData(details.analysis);
        setFindings(details.findings);
        setRepairPlans(details.repairPlans);
        setBudget(details.budget);
      }
    } catch (error) {
      console.error("Error fetching analysis details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const result = await analyzePhoto.execute(photo.id);
      
      // Fetch updated analysis
      const latestAnalysis = await analysisRepository.findByPhotoId(photo.id);
      if (latestAnalysis) {
        setAnalysisData(latestAnalysis);
        await fetchAnalysisDetails(latestAnalysis.id);
      }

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
      isLoading,
      analysisData,
      findings,
      repairPlans,
      budget,
    },
    actions: {
      analyze: handleAnalyze,
    },
  };
}

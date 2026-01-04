import { Analysis } from "../entities/Analysis";
import { IAnalysisRepository } from "../repositories/IAnalysisRepository";

export class AnalyzePhotoUseCase {
  constructor(private readonly analysisRepository: IAnalysisRepository) {}

  async execute(photoId: string): Promise<{ analysisId: string }> {
    return this.analysisRepository.triggerAnalysis(photoId);
  }
}

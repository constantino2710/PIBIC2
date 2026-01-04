import { IAnalysisRepository, AnalysisDetails } from "../repositories/IAnalysisRepository";

export class GetAnalysisDetailsUseCase {
  constructor(private readonly analysisRepository: IAnalysisRepository) {}

  async execute(analysisId: string): Promise<AnalysisDetails | null> {
    return this.analysisRepository.getDetails(analysisId);
  }
}

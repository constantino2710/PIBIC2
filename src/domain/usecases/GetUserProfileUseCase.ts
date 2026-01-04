import { Profile } from "../entities/Profile";
import { IProfileRepository } from "../repositories/IProfileRepository";

export interface UserProfileResult {
  profile: Profile | null;
  isAdmin: boolean;
}

export class GetUserProfileUseCase {
  constructor(private readonly profileRepository: IProfileRepository) {}

  async execute(userId: string): Promise<UserProfileResult> {
    const [profile, isAdmin] = await Promise.all([
      this.profileRepository.findById(userId),
      this.profileRepository.hasAdminRole(userId),
    ]);

    return { profile, isAdmin };
  }
}

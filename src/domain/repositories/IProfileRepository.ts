import { Profile } from "../entities/Profile";

export interface IProfileRepository {
  findById(userId: string): Promise<Profile | null>;
  hasAdminRole(userId: string): Promise<boolean>;
}

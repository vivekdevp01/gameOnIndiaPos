// src/services/userSession.service.ts
//
// "Log this person out everywhere, now." JWTs are stateless, so the only way
// to end a session early is to change something the token is checked against.
// Each user has a token_version; the JWT carries the version it was issued
// with (claim "tv"); authenticate() rejects a token whose version no longer
// matches. Bumping the version therefore kills every token issued before it.
import User from "../db/models/user";
import { invalidateUserAuthCache } from "../utils/userAuthCache";

class UserSessionService {
  // Call after: password change/reset, role change, branch (location)
  // reassignment. Deactivation also calls this.
  async revokeAllSessions(userId: string): Promise<void> {
    await User.increment("tokenVersion", { by: 1, where: { id: userId } });
    invalidateUserAuthCache(userId);
  }

  // For a user who has just been deleted: nothing to bump, only drop the
  // cached entry so the very next request is rejected.
  forgetUser(userId: string): void {
    invalidateUserAuthCache(userId);
  }
}

export default new UserSessionService();

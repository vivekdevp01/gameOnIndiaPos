// src/utils/userAuthCache.ts
//
// authenticate() must now know, on every request, whether the user behind a
// still-valid JWT is still active and still on the same token_version. A
// plain DB lookup on every request is what the tenant cache was introduced
// to avoid, so this follows the same pattern: a short in-memory cache with
// explicit invalidation.
//
//   - TTL is short (15s). Deactivating a user, changing their password, role
//     or branches calls invalidateUserAuthCache() right away, so on one server
//     instance the change is effective on the NEXT request.
//   - If the app ever runs on several instances, another instance can serve a
//     stale entry for at most the TTL (15s). That is the worst case.
import User from "../db/models/user";

const CACHE_TTL_MS = 15_000;
const MAX_ENTRIES = 5_000;

export interface UserAuthState {
  isActive: boolean;
  tokenVersion: number;
}

interface Entry extends UserAuthState {
  cachedAt: number;
}

const cache = new Map<string, Entry>();

export function invalidateUserAuthCache(userId: string): void {
  cache.delete(userId);
}

// Returns null when the user no longer exists (e.g. deleted).
export async function getUserAuthState(
  userId: string,
): Promise<UserAuthState | null> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.cachedAt <= CACHE_TTL_MS) {
    return { isActive: hit.isActive, tokenVersion: hit.tokenVersion };
  }
  if (hit) cache.delete(userId);

  const row = await User.findByPk(userId, {
    attributes: ["id", "isActive", "tokenVersion"],
  });
  if (!row) return null;

  if (cache.size >= MAX_ENTRIES) cache.clear(); // crude but bounded
  const state: UserAuthState = {
    isActive: row.isActive,
    tokenVersion: row.tokenVersion ?? 0,
  };
  cache.set(userId, { ...state, cachedAt: Date.now() });
  return state;
}

// src/utils/normalizeKeys.util.ts
export function normalizeKeys<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(obj)) result[key.trim()] = obj[key];
  return result as T;
}
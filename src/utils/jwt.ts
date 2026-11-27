// // // import jwt, { SignOptions } from "jsonwebtoken";

// // // export interface AuthTokenPayload {
// // //   sub: string; // user id
// // //   tenantId: string | null;
// // //   role: string;
// // //   scopeLevel: "platform" | "tenant" | "location";
// // //   locationIds: string[];
// // //   kioskLocked?: boolean; // only populated for location-scoped roles
// // // }

// // // const SECRET = process.env.JWT_SECRET as string;

// // // // SignOptions["expiresIn"] only accepts a number (seconds) or a specific
// // // // template-literal string type like "8h"/"7d" - not a plain `string`,
// // // // which is what process.env values are always typed as. Cast once, here,
// // // // to the exact type jsonwebtoken expects. Do NOT use `+process.env...` -
// // // // that converts "8h" to NaN, it only works for pure numeric seconds.
// // // const EXPIRES_IN = (process.env.JWT_EXPIRES_IN || "8h") as SignOptions["expiresIn"];

// // // if (!SECRET) {
// // //   throw new Error("JWT_SECRET is not set - check your .env file");
// // // }

// // // export function signAuthToken(payload: AuthTokenPayload): string {
// // //   const options: SignOptions = { expiresIn: EXPIRES_IN };
// // //   return jwt.sign(payload, SECRET, options);
// // // }

// // // export function verifyAuthToken(token: string): AuthTokenPayload {
// // //   return jwt.verify(token, SECRET) as AuthTokenPayload;
// // // }
// // import jwt, { SignOptions } from "jsonwebtoken";

// // export interface AuthTokenPayload {
// //   sub: string; // user id
// //   tenantId: string | null;
// //   role: string;
// //   scopeLevel: "platform" | "tenant" | "location";
// //   locationIds: string[];
// //   kioskLocked?: boolean; // only populated for location-scoped roles
// //   // Phase 1A - the user's token_version when this token was issued. A token
// //   // without it (issued before this change) counts as version 0.
// //   tv?: number;
// // }

// // const SECRET = process.env.JWT_SECRET as string;

// // // SignOptions["expiresIn"] only accepts a number (seconds) or a specific
// // // template-literal string type like "8h"/"7d" - not a plain `string`,
// // // which is what process.env values are always typed as. Cast once, here,
// // // to the exact type jsonwebtoken expects. Do NOT use `+process.env...` -
// // // that converts "8h" to NaN, it only works for pure numeric seconds.
// // const EXPIRES_IN = (process.env.JWT_EXPIRES_IN ||
// //   "8h") as SignOptions["expiresIn"];

// // if (!SECRET) {
// //   throw new Error("JWT_SECRET is not set - check your .env file");
// // }

// // export function signAuthToken(payload: AuthTokenPayload): string {
// //   const options: SignOptions = { expiresIn: EXPIRES_IN };
// //   return jwt.sign(payload, SECRET, options);
// // }

// // export function verifyAuthToken(token: string): AuthTokenPayload {
// //   return jwt.verify(token, SECRET) as AuthTokenPayload;
// // }

// // import jwt, { SignOptions } from "jsonwebtoken";

// // export interface AuthTokenPayload {
// //   sub: string; // user id
// //   tenantId: string | null;
// //   role: string;
// //   scopeLevel: "platform" | "tenant" | "location";
// //   locationIds: string[];
// //   kioskLocked?: boolean; // only populated for location-scoped roles
// // }

// // const SECRET = process.env.JWT_SECRET as string;

// // // SignOptions["expiresIn"] only accepts a number (seconds) or a specific
// // // template-literal string type like "8h"/"7d" - not a plain `string`,
// // // which is what process.env values are always typed as. Cast once, here,
// // // to the exact type jsonwebtoken expects. Do NOT use `+process.env...` -
// // // that converts "8h" to NaN, it only works for pure numeric seconds.
// // const EXPIRES_IN = (process.env.JWT_EXPIRES_IN || "8h") as SignOptions["expiresIn"];

// // if (!SECRET) {
// //   throw new Error("JWT_SECRET is not set - check your .env file");
// // }

// // export function signAuthToken(payload: AuthTokenPayload): string {
// //   const options: SignOptions = { expiresIn: EXPIRES_IN };
// //   return jwt.sign(payload, SECRET, options);
// // }

// // export function verifyAuthToken(token: string): AuthTokenPayload {
// //   return jwt.verify(token, SECRET) as AuthTokenPayload;
// // }
// import jwt, { SignOptions } from "jsonwebtoken";

// export interface AuthTokenPayload {
//   sub: string; // user id
//   tenantId: string | null;
//   role: string;
//   scopeLevel: "platform" | "tenant" | "location";
//   locationIds: string[];
//   kioskLocked?: boolean; // only populated for location-scoped roles
//   // Phase 1A - the user's token_version when this token was issued. A token
//   // without it (issued before this change) counts as version 0.
//   tv?: number;
//   // NEW (sessions) - which sign-in this token belongs to (user_sessions.id).
//   // Tokens issued before sessions existed carry none and keep working until
//   // they expire.
//   sid?: string;
// }

// const SECRET = process.env.JWT_SECRET as string;

// // SignOptions["expiresIn"] only accepts a number (seconds) or a specific
// // template-literal string type like "8h"/"7d" - not a plain `string`,
// // which is what process.env values are always typed as. Cast once, here,
// // to the exact type jsonwebtoken expects. Do NOT use `+process.env...` -
// // that converts "8h" to NaN, it only works for pure numeric seconds.
// const EXPIRES_IN = (process.env.JWT_EXPIRES_IN ||
//   "8h") as SignOptions["expiresIn"];

// if (!SECRET) {
//   throw new Error("JWT_SECRET is not set - check your .env file");
// }

// // CHANGED - an optional second argument overrides the lifetime (the platform
// // console uses a shorter one, see utils/sessionPolicy.ts).
// export function signAuthToken(
//   payload: AuthTokenPayload,
//   expiresIn?: string,
// ): string {
//   const options: SignOptions = {
//     expiresIn: (expiresIn as SignOptions["expiresIn"]) || EXPIRES_IN,
//   };
//   return jwt.sign(payload, SECRET, options);
// }

// export function verifyAuthToken(token: string): AuthTokenPayload {
//   return jwt.verify(token, SECRET) as AuthTokenPayload;
// }

// // import jwt, { SignOptions } from "jsonwebtoken";

// // export interface AuthTokenPayload {
// //   sub: string; // user id
// //   tenantId: string | null;
// //   role: string;
// //   scopeLevel: "platform" | "tenant" | "location";
// //   locationIds: string[];
// //   kioskLocked?: boolean; // only populated for location-scoped roles
// // }

// // const SECRET = process.env.JWT_SECRET as string;

// // // SignOptions["expiresIn"] only accepts a number (seconds) or a specific
// // // template-literal string type like "8h"/"7d" - not a plain `string`,
// // // which is what process.env values are always typed as. Cast once, here,
// // // to the exact type jsonwebtoken expects. Do NOT use `+process.env...` -
// // // that converts "8h" to NaN, it only works for pure numeric seconds.
// // const EXPIRES_IN = (process.env.JWT_EXPIRES_IN || "8h") as SignOptions["expiresIn"];

// // if (!SECRET) {
// //   throw new Error("JWT_SECRET is not set - check your .env file");
// // }

// // export function signAuthToken(payload: AuthTokenPayload): string {
// //   const options: SignOptions = { expiresIn: EXPIRES_IN };
// //   return jwt.sign(payload, SECRET, options);
// // }

// // export function verifyAuthToken(token: string): AuthTokenPayload {
// //   return jwt.verify(token, SECRET) as AuthTokenPayload;
// // }
// import jwt, { SignOptions } from "jsonwebtoken";

// export interface AuthTokenPayload {
//   sub: string; // user id
//   tenantId: string | null;
//   role: string;
//   scopeLevel: "platform" | "tenant" | "location";
//   locationIds: string[];
//   kioskLocked?: boolean; // only populated for location-scoped roles
//   // Phase 1A - the user's token_version when this token was issued. A token
//   // without it (issued before this change) counts as version 0.
//   tv?: number;
// }

// const SECRET = process.env.JWT_SECRET as string;

// // SignOptions["expiresIn"] only accepts a number (seconds) or a specific
// // template-literal string type like "8h"/"7d" - not a plain `string`,
// // which is what process.env values are always typed as. Cast once, here,
// // to the exact type jsonwebtoken expects. Do NOT use `+process.env...` -
// // that converts "8h" to NaN, it only works for pure numeric seconds.
// const EXPIRES_IN = (process.env.JWT_EXPIRES_IN ||
//   "8h") as SignOptions["expiresIn"];

// if (!SECRET) {
//   throw new Error("JWT_SECRET is not set - check your .env file");
// }

// export function signAuthToken(payload: AuthTokenPayload): string {
//   const options: SignOptions = { expiresIn: EXPIRES_IN };
//   return jwt.sign(payload, SECRET, options);
// }

// export function verifyAuthToken(token: string): AuthTokenPayload {
//   return jwt.verify(token, SECRET) as AuthTokenPayload;
// }

// import jwt, { SignOptions } from "jsonwebtoken";

// export interface AuthTokenPayload {
//   sub: string; // user id
//   tenantId: string | null;
//   role: string;
//   scopeLevel: "platform" | "tenant" | "location";
//   locationIds: string[];
//   kioskLocked?: boolean; // only populated for location-scoped roles
// }

// const SECRET = process.env.JWT_SECRET as string;

// // SignOptions["expiresIn"] only accepts a number (seconds) or a specific
// // template-literal string type like "8h"/"7d" - not a plain `string`,
// // which is what process.env values are always typed as. Cast once, here,
// // to the exact type jsonwebtoken expects. Do NOT use `+process.env...` -
// // that converts "8h" to NaN, it only works for pure numeric seconds.
// const EXPIRES_IN = (process.env.JWT_EXPIRES_IN || "8h") as SignOptions["expiresIn"];

// if (!SECRET) {
//   throw new Error("JWT_SECRET is not set - check your .env file");
// }

// export function signAuthToken(payload: AuthTokenPayload): string {
//   const options: SignOptions = { expiresIn: EXPIRES_IN };
//   return jwt.sign(payload, SECRET, options);
// }

// export function verifyAuthToken(token: string): AuthTokenPayload {
//   return jwt.verify(token, SECRET) as AuthTokenPayload;
// }
import jwt, { SignOptions } from "jsonwebtoken";

export interface AuthTokenPayload {
  sub: string; // user id
  tenantId: string | null;
  role: string;
  scopeLevel: "platform" | "tenant" | "location";
  locationIds: string[];
  kioskLocked?: boolean; // only populated for location-scoped roles
  // Phase 1A - the user's token_version when this token was issued. A token
  // without it (issued before this change) counts as version 0.
  tv?: number;
  // NEW (sessions) - which sign-in this token belongs to (user_sessions.id).
  // Tokens issued before sessions existed carry none and keep working until
  // they expire.
  sid?: string;
  // counter (registered computer) this sign-in was opened on; absent for web logins
  cid?: string;
}

const SECRET = process.env.JWT_SECRET as string;

// SignOptions["expiresIn"] only accepts a number (seconds) or a specific
// template-literal string type like "8h"/"7d" - not a plain `string`,
// which is what process.env values are always typed as. Cast once, here,
// to the exact type jsonwebtoken expects. Do NOT use `+process.env...` -
// that converts "8h" to NaN, it only works for pure numeric seconds.
const EXPIRES_IN = (process.env.JWT_EXPIRES_IN ||
  "8h") as SignOptions["expiresIn"];

if (!SECRET) {
  throw new Error("JWT_SECRET is not set - check your .env file");
}

// CHANGED - an optional second argument overrides the lifetime (the platform
// console uses a shorter one, see utils/sessionPolicy.ts).
export function signAuthToken(
  payload: AuthTokenPayload,
  expiresIn?: string,
): string {
  const options: SignOptions = {
    expiresIn: (expiresIn as SignOptions["expiresIn"]) || EXPIRES_IN,
  };
  return jwt.sign(payload, SECRET, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, SECRET) as AuthTokenPayload;
}

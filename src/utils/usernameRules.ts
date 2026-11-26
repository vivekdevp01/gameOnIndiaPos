// // src/utils/usernameRules.ts
// //
// // Plain helpers (no database) for staff usernames and "Login IDs".
// //
// // A Login ID is   username@company-code   e.g.  ravi@gameon  /  ravi@zoopup.
// // The owner only picks the short part ("ravi"); the company code is added by
// // the system, so two companies can both have a "ravi" and nobody has to type
// // a separate company box.

// // Short usernames for NEW staff (only enforced once usernames are per-company,
// // see usernameScope.ts): lower-case letters, digits, dot, dash, underscore.
// // "@" is reserved as the separator in a Login ID.
// const STAFF_USERNAME_RE = /^[a-z0-9._-]{3,50}$/;

// export function normalizeStaffUsername(raw: string): string {
//   return String(raw ?? "")
//     .trim()
//     .toLowerCase();
// }

// // null = fine, otherwise a message that can be shown to the person typing it.
// export function staffUsernameProblem(username: string): string | null {
//   if (username.includes("@")) {
//     return "Username can't contain @ - the company code is added for you (e.g. ravi@yourcompany).";
//   }
//   if (!STAFF_USERNAME_RE.test(username)) {
//     return "Username can use letters, numbers, dot, dash and underscore only (3 to 50 characters, no spaces).";
//   }
//   return null;
// }

// export function loginIdFor(
//   username: string,
//   companyCode: string | null | undefined,
// ): string {
//   return companyCode ? `${username}@${companyCode}` : username;
// }

// // "ravi@gameon" -> { local: "ravi", company: "gameon" }. Splits at the LAST @
// // so a stored username that is itself an email still has a chance to be read
// // as an email first (callers always try the whole text as a username first).
// export function splitLoginId(
//   input: string,
// ): { local: string; company: string } | null {
//   const at = input.lastIndexOf("@");
//   if (at <= 0 || at === input.length - 1) return null;
//   const local = input.slice(0, at).trim();
//   const company = input
//     .slice(at + 1)
//     .trim()
//     .toLowerCase();
//   if (!local || !company) return null;
//   return { local, company };
// }

// // Ideas for a new person's username, best first, from their name. The caller
// // removes the ones already taken in the company.
// export function usernameIdeas(fullName: string): string[] {
//   const words = String(fullName ?? "")
//     .toLowerCase()
//     .replace(/[^a-z0-9\s]/g, " ")
//     .split(/\s+/)
//     .filter(Boolean);
//   if (words.length === 0) return [];
//   const first = words[0];
//   const last = words.length > 1 ? words[words.length - 1] : "";
//   const ideas: string[] = [];
//   const add = (u: string) => {
//     if (u.length >= 3 && u.length <= 50 && !ideas.includes(u)) ideas.push(u);
//   };
//   add(first);
//   if (last) {
//     add(`${first}.${last}`);
//     add(`${first}${last[0]}`);
//     add(`${first[0]}${last}`);
//     add(`${first}_${last}`);
//   }
//   if (ideas.length === 0) add(`${first}.staff`); // very short names ("Al")
//   return ideas;
// }

// src/utils/usernameRules.ts
//
// Plain helpers (no database) for staff usernames and "Login IDs".
//
// A Login ID is   username@company-code   e.g.  ravi@gameon  /  ravi@zoopup.
// The owner only picks the short part ("ravi"); the company code is added by
// the system, so two companies can both have a "ravi" and nobody has to type
// a separate company box.

// Short usernames for NEW staff (only enforced once usernames are per-company,
// see usernameScope.ts): lower-case letters, digits, dot, dash, underscore.
// "@" is reserved as the separator in a Login ID.
const STAFF_USERNAME_RE = /^[a-z0-9._-]{3,50}$/;

export function normalizeStaffUsername(raw: string): string {
  return String(raw ?? "")
    .trim()
    .toLowerCase();
}

// null = fine, otherwise a message that can be shown to the person typing it.
export function staffUsernameProblem(username: string): string | null {
  if (username.includes("@")) {
    return "Login ID can't contain @. Just type the name, for example ravi or ravi.kumar.";
  }
  if (!STAFF_USERNAME_RE.test(username)) {
    return "Login ID can use letters, numbers, dot, dash and underscore only (3 to 50 characters, no spaces).";
  }
  return null;
}

export function loginIdFor(
  username: string,
  companyCode: string | null | undefined,
): string {
  return companyCode ? `${username}@${companyCode}` : username;
}

// "ravi@gameon" -> { local: "ravi", company: "gameon" }. Splits at the LAST @
// so a stored username that is itself an email still has a chance to be read
// as an email first (callers always try the whole text as a username first).
export function splitLoginId(
  input: string,
): { local: string; company: string } | null {
  const at = input.lastIndexOf("@");
  if (at <= 0 || at === input.length - 1) return null;
  const local = input.slice(0, at).trim();
  const company = input
    .slice(at + 1)
    .trim()
    .toLowerCase();
  if (!local || !company) return null;
  return { local, company };
}

// Ideas for a new person's username, best first, from their name. The caller
// removes the ones already taken in the company.
export function usernameIdeas(fullName: string): string[] {
  const words = String(fullName ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [];
  const first = words[0];
  const last = words.length > 1 ? words[words.length - 1] : "";
  const ideas: string[] = [];
  const add = (u: string) => {
    if (u.length >= 3 && u.length <= 50 && !ideas.includes(u)) ideas.push(u);
  };
  add(first);
  if (last) {
    add(`${first}.${last}`);
    add(`${first}${last[0]}`);
    add(`${first[0]}${last}`);
    add(`${first}_${last}`);
  }
  if (ideas.length === 0) add(`${first}.staff`); // very short names ("Al")
  return ideas;
}

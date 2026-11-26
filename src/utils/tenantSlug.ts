// src/utils/tenantSlug.ts
//
// The tenant "slug" is also the company code staff type at sign-in, so it has
// to be unique. Two different companies can easily share a name ("Funtime"),
// so instead of failing with a raw database error the second one gets
// "funtime-2", the third "funtime-3", and so on.
import Tenant from "../db/models/tenant";

const MAX_SLUG = 80; // tenants.slug is VARCHAR(80)

// Codes that must never be handed to a company: they are (or will be) used by
// the platform itself - sign-in pages, API, sub-domains.
const RESERVED_CODES = new Set([
  "admin",
  "api",
  "app",
  "www",
  "platform",
  "login",
  "signin",
  "support",
  "help",
  "staff",
  "static",
  "assets",
  "mail",
  "billing",
  "status",
  "docs",
  "dashboard",
  "portal",
  "customer",
  "customers",
  "test",
  "demo",
  "root",
]);

export function isReservedCompanyCode(code: string): boolean {
  return RESERVED_CODES.has(code.toLowerCase());
}

// Company names carry legal words that make an ugly, long code.
const LEGAL_WORDS = new Set([
  "llp",
  "pvt",
  "ltd",
  "private",
  "limited",
  "inc",
  "llc",
  "co",
  "company",
  "corp",
  "corporation",
  "opc",
  "plc",
  "the",
  "and",
  "of",
]);

// A short, easy-to-say company code from the company name:
//   "GAME ON ENTERTAINMENT LLP"   -> "gameon"
//   "ZoopUp Technologies Pvt Ltd" -> "zoopup"
//   "Big Fun Arena"               -> "bigfun"
// One long-enough first word is used on its own; a short one is joined with
// the next ("game" + "on").
export function suggestCompanyCode(companyName: string): string {
  const words = String(companyName ?? "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !LEGAL_WORDS.has(w));
  if (words.length === 0) return "company";
  let code = words[0].length >= 5 ? words[0] : words.slice(0, 2).join("");
  code = code.slice(0, 20);
  return code.length >= 3 ? code : words.join("").slice(0, 20) || "company";
}

export async function uniqueTenantSlug(base: string): Promise<string> {
  const root = (base || "tenant").slice(0, MAX_SLUG - 6); // room for "-1234"
  let candidate = root;
  for (let n = 2; n < 10_000; n++) {
    const clash =
      isReservedCompanyCode(candidate) ||
      (await Tenant.findOne({
        where: { slug: candidate },
        attributes: ["id"],
      }));
    if (!clash) return candidate;
    candidate = `${root}-${n}`;
  }
  return `${root}-${Date.now()}`;
}

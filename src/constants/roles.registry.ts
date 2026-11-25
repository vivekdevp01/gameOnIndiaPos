// // src/constants/roles.registry.ts
// //
// // ONE place that defines every role in the product: who it is, how high it
// // sits, where it may exist, what it inherits, whether it is read-only.
// //
// // Nothing else in the codebase should invent role facts on its own. The
// // authorize() middleware, permissions.service and the login check all read
// // from here, so adding or changing a role is a change in THIS file (plus a
// // small additive migration when a brand new role row is needed).
// //
// // Rules this file encodes (see the Phase 1 design):
// //   - rank decides who may manage whom: only strictly LOWER rank, never equal.
// //   - "inherits" means: every route that allows the parent role also allows
// //     this role. That is how Controller works on the ~460 existing
// //     authorize("tenant_super_admin", "location_admin") calls without
// //     editing each of them.
// //   - "readOnly" roles are only ever allowed on GET / HEAD / OPTIONS.
// //   - "enabled: false" roles are defined here but nobody can be given them
// //     until they are switched on (code flag, or ENABLE_ROLES env below).
// //
// // This file must not import anything from the app (models, services, config)
// // so it can be imported from anywhere without creating an import cycle.

// export type RoleScope = "platform" | "tenant" | "location";

// // Where a role is allowed to exist.
// //   platform-only   - staff of the SaaS company, never inside a client tenant
// //   internal-tenant - only in a tenant flagged is_internal (GameOn's own stores)
// //   all-tenants     - any tenant, internal or client
// export type RoleAvailability =
//   | "platform-only"
//   | "internal-tenant"
//   | "all-tenants";

// // Which kind of app a role may sign in from. Defined now, ENFORCED in Phase 2
// // once a paired terminal can prove "this is the desktop counter".
// export type ClientKind = "web" | "desktop" | "terminal";

// export const ROLE_KEYS = [
//   // platform side (the SaaS company, tenantId is NULL)
//   "platform_admin",
//   "support_l2",
//   "support_l1",
//   "platform_onboarding",
//   "platform_billing",
//   "platform_engineer",
//   "platform_auditor",
//   // tenant side
//   "tenant_super_admin",
//   "controller",
//   "location_admin",
//   "auditor",
//   "cashier",
// ] as const;

// export type RoleKey = (typeof ROLE_KEYS)[number];

// export interface RoleDefinition {
//   key: RoleKey;
//   label: string;
//   description: string;
//   scope: RoleScope;
//   rank: number;
//   availableFor: RoleAvailability;
//   inherits?: RoleKey;
//   readOnly: boolean;
//   requires2fa: boolean; // data only until Phase 1D ships 2-step
//   allowedClients: ClientKind[]; // data only until Phase 2 (terminal pairing)
//   enabled: boolean; // false = defined but cannot be assigned/used yet
//   canManage: RoleKey[]; // roles this role may create / edit / grant to (Phase 1C)
// }

// const WEB_AND_DESKTOP: ClientKind[] = ["web", "desktop"];

// export const ROLE_REGISTRY: Record<RoleKey, RoleDefinition> = {
//   // ---------------------------------------------------------------- platform
//   platform_admin: {
//     key: "platform_admin",
//     label: "Platform Admin",
//     description: "Owner of the SaaS platform. Oversees every tenant.",
//     scope: "platform",
//     rank: 100,
//     availableFor: "platform-only",
//     readOnly: false,
//     requires2fa: true,
//     allowedClients: ["web", "desktop"],
//     enabled: true,
//     canManage: [
//       "support_l2",
//       "support_l1",
//       "platform_onboarding",
//       "platform_billing",
//       "platform_engineer",
//       "platform_auditor",
//       "tenant_super_admin",
//       "controller",
//       "location_admin",
//       "auditor",
//       "cashier",
//     ],
//   },
//   support_l2: {
//     key: "support_l2",
//     label: "Support L2",
//     description: "Diagnostics, and live screen after the tenant consents.",
//     scope: "platform",
//     rank: 80,
//     availableFor: "platform-only",
//     readOnly: false,
//     requires2fa: true,
//     allowedClients: ["web", "desktop"],
//     enabled: true,
//     canManage: ["support_l1"],
//   },
//   support_l1: {
//     key: "support_l1",
//     label: "Support L1",
//     description: "Tickets, read-only tenant info, view-as after consent.",
//     scope: "platform",
//     rank: 70,
//     availableFor: "platform-only",
//     readOnly: false,
//     requires2fa: true,
//     allowedClients: ["web", "desktop"],
//     enabled: true,
//     canManage: [],
//   },
//   platform_onboarding: {
//     key: "platform_onboarding",
//     label: "Onboarding",
//     description: "Creates tenants and sets plans. No access to tenant data.",
//     scope: "platform",
//     rank: 65,
//     availableFor: "platform-only",
//     readOnly: false,
//     requires2fa: true,
//     allowedClients: ["web"],
//     enabled: false,
//     canManage: [],
//   },
//   platform_billing: {
//     key: "platform_billing",
//     label: "Billing",
//     description: "Subscriptions and payments. No access to tenant data.",
//     scope: "platform",
//     rank: 65,
//     availableFor: "platform-only",
//     readOnly: false,
//     requires2fa: true,
//     allowedClients: ["web"],
//     enabled: false,
//     canManage: [],
//   },
//   platform_engineer: {
//     key: "platform_engineer",
//     label: "Engineer",
//     description: "Logs, health and app releases. No customer data.",
//     scope: "platform",
//     rank: 65,
//     availableFor: "platform-only",
//     readOnly: false,
//     requires2fa: true,
//     allowedClients: ["web"],
//     enabled: false,
//     canManage: [],
//   },
//   platform_auditor: {
//     key: "platform_auditor",
//     label: "Platform Auditor",
//     description: "Read-only view of the platform audit log.",
//     scope: "platform",
//     rank: 60,
//     availableFor: "platform-only",
//     readOnly: true,
//     requires2fa: true,
//     allowedClients: ["web"],
//     enabled: false,
//     canManage: [],
//   },

//   // ------------------------------------------------------------------ tenant
//   tenant_super_admin: {
//     key: "tenant_super_admin",
//     label: "Owner",
//     description: "Owner of one tenant. Everything inside that tenant.",
//     scope: "tenant",
//     rank: 60,
//     availableFor: "all-tenants",
//     readOnly: false,
//     requires2fa: true,
//     allowedClients: WEB_AND_DESKTOP,
//     enabled: true,
//     canManage: ["controller", "location_admin", "auditor", "cashier"],
//   },
//   controller: {
//     key: "controller",
//     label: "Controller",
//     description:
//       "Area manager over several stores. Sits between Owner and Store Manager.",
//     scope: "location",
//     rank: 50,
//     availableFor: "internal-tenant",
//     inherits: "location_admin",
//     readOnly: false,
//     requires2fa: true,
//     allowedClients: WEB_AND_DESKTOP,
//     // Defined and stored in the roles table, but nobody can be assigned this
//     // role yet: the create/update-user DTO still only accepts
//     // location_admin|cashier, and user.service still treats "not
//     // location_admin" as "unrestricted". Switch on in Phase 1C, after that
//     // audit is done (or early with ENABLE_ROLES=controller on a test box).
//     enabled: false,
//     canManage: ["location_admin", "auditor", "cashier"],
//   },
//   location_admin: {
//     key: "location_admin",
//     label: "Store Manager",
//     description: "Runs one store.",
//     scope: "location",
//     rank: 40,
//     availableFor: "all-tenants",
//     readOnly: false,
//     requires2fa: false,
//     allowedClients: WEB_AND_DESKTOP,
//     enabled: true,
//     canManage: ["cashier"],
//   },
//   auditor: {
//     key: "auditor",
//     label: "Auditor",
//     description: "Read-only view of a store's reports, expenses and drawer.",
//     scope: "location",
//     rank: 40,
//     availableFor: "all-tenants",
//     inherits: "location_admin",
//     readOnly: true,
//     requires2fa: false,
//     allowedClients: ["web"],
//     enabled: false,
//     canManage: [],
//   },
//   cashier: {
//     key: "cashier",
//     label: "Cashier",
//     description: "Counter staff.",
//     scope: "location",
//     rank: 20,
//     availableFor: "all-tenants",
//     readOnly: false,
//     requires2fa: false,
//     allowedClients: ["desktop", "terminal"],
//     enabled: true,
//     canManage: [],
//   },
// };

// const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// export function isKnownRole(key: string): key is RoleKey {
//   return Object.prototype.hasOwnProperty.call(ROLE_REGISTRY, key);
// }

// export function getRoleDefinition(key: string): RoleDefinition | undefined {
//   return isKnownRole(key) ? ROLE_REGISTRY[key] : undefined;
// }

// // ENABLE_ROLES="controller,auditor" switches defined-but-disabled roles on
// // without a code change (e.g. on a test box, or when a client buys the add-on).
// function envEnabledRoles(): Set<string> {
//   const raw = process.env.ENABLE_ROLES || "";
//   return new Set(
//     raw
//       .split(",")
//       .map((s) => s.trim())
//       .filter(Boolean),
//   );
// }

// export function isRoleEnabled(key: string): boolean {
//   const def = getRoleDefinition(key);
//   if (!def) return false;
//   return def.enabled || envEnabledRoles().has(key);
// }

// // [role, its parent, its parent's parent, ...]. Cycle-safe.
// export function getAccessRoles(roleKey: string): string[] {
//   const chain: string[] = [roleKey];
//   let current = getRoleDefinition(roleKey);
//   const seen = new Set<string>([roleKey]);
//   while (current?.inherits && !seen.has(current.inherits)) {
//     chain.push(current.inherits);
//     seen.add(current.inherits);
//     current = getRoleDefinition(current.inherits);
//   }
//   return chain;
// }

// // The decision authorize() makes. For the four original roles this is
// // exactly "is the role in the list", same as before:
// //   - not in the registry         -> plain list check (old behaviour)
// //   - in the list (or a parent is)-> allowed, unless the role is read-only
// //                                    and the request is not GET/HEAD/OPTIONS
// export function roleCanUseRoute(
//   userRole: string,
//   allowedRoles: readonly string[],
//   httpMethod: string,
// ): boolean {
//   const def = getRoleDefinition(userRole);
//   if (!def) return allowedRoles.includes(userRole);

//   const permittedByList = getAccessRoles(userRole).some((r) =>
//     allowedRoles.includes(r),
//   );
//   if (!permittedByList) return false;

//   if (def.readOnly && !SAFE_METHODS.has(httpMethod.toUpperCase())) {
//     return false;
//   }
//   return true;
// }

// // Can this role exist in this tenant? tenantIsInternal is null for platform
// // users (no tenant). Used at login so a Controller account can never work in
// // a client tenant even if a row is created by mistake.
// export function isRoleAvailableForTenant(
//   roleKey: string,
//   tenantIsInternal: boolean | null,
// ): boolean {
//   const def = getRoleDefinition(roleKey);
//   if (!def) return true; // unknown / legacy role: keep old behaviour
//   switch (def.availableFor) {
//     case "platform-only":
//       return tenantIsInternal === null;
//     case "internal-tenant":
//       return tenantIsInternal === true;
//     case "all-tenants":
//       return true;
//   }
// }

// // Phase 1C will call this when creating / editing users and granting
// // permissions: a role may only manage roles listed in canManage, and only
// // strictly lower rank.
// export function canManageRole(actorRole: string, targetRole: string): boolean {
//   const actor = getRoleDefinition(actorRole);
//   const target = getRoleDefinition(targetRole);
//   if (!actor || !target) return false;
//   if (actor.rank <= target.rank) return false;
//   return actor.canManage.includes(target.key);
// }

// src/constants/roles.registry.ts
//
// ONE place that defines every role in the product: who it is, how high it
// sits, where it may exist, what it inherits, whether it is read-only.
//
// Nothing else in the codebase should invent role facts on its own. The
// authorize() middleware, permissions.service and the login check all read
// from here, so adding or changing a role is a change in THIS file (plus a
// small additive migration when a brand new role row is needed).
//
// Rules this file encodes (see the Phase 1 design):
//   - rank decides who may manage whom: only strictly LOWER rank, never equal.
//   - "inherits" means: every route that allows the parent role also allows
//     this role. That is how Controller works on the ~460 existing
//     authorize("tenant_super_admin", "location_admin") calls without
//     editing each of them.
//   - "readOnly" roles are only ever allowed on GET / HEAD / OPTIONS.
//   - "enabled: false" roles are defined here but nobody can be given them
//     until they are switched on (code flag, or ENABLE_ROLES env below).
//
// This file must not import anything from the app (models, services, config)
// so it can be imported from anywhere without creating an import cycle.

export type RoleScope = "platform" | "tenant" | "location";

// Where a role is allowed to exist.
//   platform-only   - staff of the SaaS company, never inside a client tenant
//   internal-tenant - only in a tenant flagged is_internal (GameOn's own stores)
//   all-tenants     - any tenant, internal or client
export type RoleAvailability =
  | "platform-only"
  | "internal-tenant"
  | "all-tenants";

// Which kind of app a role may sign in from. Defined now, ENFORCED in Phase 2
// once a paired terminal can prove "this is the desktop counter".
export type ClientKind = "web" | "desktop" | "terminal";

export const ROLE_KEYS = [
  // platform side (the SaaS company, tenantId is NULL)
  "platform_admin",
  "support_l2",
  "support_l1",
  "platform_onboarding",
  "platform_billing",
  "platform_engineer",
  "platform_auditor",
  // tenant side
  "tenant_super_admin",
  "controller",
  "location_admin",
  "auditor",
  "cashier",
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

export interface RoleDefinition {
  key: RoleKey;
  label: string;
  description: string;
  scope: RoleScope;
  rank: number;
  availableFor: RoleAvailability;
  inherits?: RoleKey;
  readOnly: boolean;
  requires2fa: boolean; // data only until Phase 1D ships 2-step
  allowedClients: ClientKind[]; // data only until Phase 2 (terminal pairing)
  enabled: boolean; // false = defined but cannot be assigned/used yet
  canManage: RoleKey[]; // roles this role may create / edit / grant to (Phase 1C)
}

const WEB_AND_DESKTOP: ClientKind[] = ["web", "desktop"];

export const ROLE_REGISTRY: Record<RoleKey, RoleDefinition> = {
  // ---------------------------------------------------------------- platform
  platform_admin: {
    key: "platform_admin",
    label: "Platform Admin",
    description: "Owner of the SaaS platform. Oversees every tenant.",
    scope: "platform",
    rank: 100,
    availableFor: "platform-only",
    readOnly: false,
    requires2fa: true,
    allowedClients: ["web", "desktop"],
    enabled: true,
    canManage: [
      "support_l2",
      "support_l1",
      "platform_onboarding",
      "platform_billing",
      "platform_engineer",
      "platform_auditor",
      "tenant_super_admin",
      "controller",
      "location_admin",
      "auditor",
      "cashier",
    ],
  },
  support_l2: {
    key: "support_l2",
    label: "Support L2",
    description: "Diagnostics, and live screen after the tenant consents.",
    scope: "platform",
    rank: 80,
    availableFor: "platform-only",
    readOnly: false,
    requires2fa: true,
    allowedClients: ["web", "desktop"],
    enabled: true,
    canManage: ["support_l1"],
  },
  support_l1: {
    key: "support_l1",
    label: "Support L1",
    description: "Tickets, read-only tenant info, view-as after consent.",
    scope: "platform",
    rank: 70,
    availableFor: "platform-only",
    readOnly: false,
    requires2fa: true,
    allowedClients: ["web", "desktop"],
    enabled: true,
    canManage: [],
  },
  platform_onboarding: {
    key: "platform_onboarding",
    label: "Onboarding",
    description: "Creates tenants and sets plans. No access to tenant data.",
    scope: "platform",
    rank: 65,
    availableFor: "platform-only",
    readOnly: false,
    requires2fa: true,
    allowedClients: ["web"],
    enabled: false,
    canManage: [],
  },
  platform_billing: {
    key: "platform_billing",
    label: "Billing",
    description: "Subscriptions and payments. No access to tenant data.",
    scope: "platform",
    rank: 65,
    availableFor: "platform-only",
    readOnly: false,
    requires2fa: true,
    allowedClients: ["web"],
    enabled: false,
    canManage: [],
  },
  platform_engineer: {
    key: "platform_engineer",
    label: "Engineer",
    description: "Logs, health and app releases. No customer data.",
    scope: "platform",
    rank: 65,
    availableFor: "platform-only",
    readOnly: false,
    requires2fa: true,
    allowedClients: ["web"],
    enabled: false,
    canManage: [],
  },
  platform_auditor: {
    key: "platform_auditor",
    label: "Platform Auditor",
    description: "Read-only view of the platform audit log.",
    scope: "platform",
    rank: 60,
    availableFor: "platform-only",
    readOnly: true,
    requires2fa: true,
    allowedClients: ["web"],
    enabled: false,
    canManage: [],
  },

  // ------------------------------------------------------------------ tenant
  tenant_super_admin: {
    key: "tenant_super_admin",
    label: "Owner",
    description: "Owner of one tenant. Everything inside that tenant.",
    scope: "tenant",
    rank: 60,
    availableFor: "all-tenants",
    readOnly: false,
    requires2fa: true,
    allowedClients: WEB_AND_DESKTOP,
    enabled: true,
    canManage: ["controller", "location_admin", "auditor", "cashier"],
  },
  controller: {
    key: "controller",
    label: "Controller",
    description:
      "Area manager over several stores. Sits between Owner and Store Manager.",
    scope: "location",
    rank: 50,
    availableFor: "internal-tenant",
    inherits: "location_admin",
    readOnly: false,
    requires2fa: true,
    allowedClients: WEB_AND_DESKTOP,
    // Defined and stored in the roles table, but nobody can be assigned this
    // role yet: the create/update-user DTO still only accepts
    // location_admin|cashier, and user.service still treats "not
    // location_admin" as "unrestricted". Switch on in Phase 1C, after that
    // audit is done (or early with ENABLE_ROLES=controller on a test box).
    enabled: false,
    canManage: ["location_admin", "auditor", "cashier"],
  },
  location_admin: {
    key: "location_admin",
    label: "Store Manager",
    description: "Runs one store.",
    scope: "location",
    rank: 40,
    availableFor: "all-tenants",
    readOnly: false,
    requires2fa: false,
    allowedClients: WEB_AND_DESKTOP,
    enabled: true,
    canManage: ["cashier"],
  },
  auditor: {
    key: "auditor",
    label: "Auditor",
    description: "Read-only view of a store's reports, expenses and drawer.",
    scope: "location",
    rank: 40,
    availableFor: "all-tenants",
    inherits: "location_admin",
    readOnly: true,
    requires2fa: false,
    allowedClients: ["web"],
    enabled: false,
    canManage: [],
  },
  cashier: {
    key: "cashier",
    label: "Cashier",
    description: "Counter staff.",
    scope: "location",
    rank: 20,
    availableFor: "all-tenants",
    readOnly: false,
    requires2fa: false,
    allowedClients: ["desktop", "terminal"],
    enabled: true,
    canManage: [],
  },
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function isKnownRole(key: string): key is RoleKey {
  return Object.prototype.hasOwnProperty.call(ROLE_REGISTRY, key);
}

export function getRoleDefinition(key: string): RoleDefinition | undefined {
  return isKnownRole(key) ? ROLE_REGISTRY[key] : undefined;
}

// ENABLE_ROLES="controller,auditor" switches defined-but-disabled roles on
// without a code change (e.g. on a test box, or when a client buys the add-on).
function envEnabledRoles(): Set<string> {
  const raw = process.env.ENABLE_ROLES || "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

export function isRoleEnabled(key: string): boolean {
  const def = getRoleDefinition(key);
  if (!def) return false;
  return def.enabled || envEnabledRoles().has(key);
}

// [role, its parent, its parent's parent, ...]. Cycle-safe.
export function getAccessRoles(roleKey: string): string[] {
  const chain: string[] = [roleKey];
  let current = getRoleDefinition(roleKey);
  const seen = new Set<string>([roleKey]);
  while (current?.inherits && !seen.has(current.inherits)) {
    chain.push(current.inherits);
    seen.add(current.inherits);
    current = getRoleDefinition(current.inherits);
  }
  return chain;
}

// True for a Store Manager and for every role that works like one (Controller,
// Auditor): people whose data is limited to THEIR OWN branches. Services use
// this instead of `role === "location_admin"`, so a new manager-like role is
// automatically kept inside its own branches and is never treated as an owner.
export function isBranchScopedAdmin(roleKey: string): boolean {
  return getAccessRoles(roleKey).includes("location_admin");
}

// The decision authorize() makes. For the four original roles this is
// exactly "is the role in the list", same as before:
//   - not in the registry         -> plain list check (old behaviour)
//   - in the list (or a parent is)-> allowed, unless the role is read-only
//                                    and the request is not GET/HEAD/OPTIONS
export function roleCanUseRoute(
  userRole: string,
  allowedRoles: readonly string[],
  httpMethod: string,
): boolean {
  const def = getRoleDefinition(userRole);
  if (!def) return allowedRoles.includes(userRole);

  const permittedByList = getAccessRoles(userRole).some((r) =>
    allowedRoles.includes(r),
  );
  if (!permittedByList) return false;

  if (def.readOnly && !SAFE_METHODS.has(httpMethod.toUpperCase())) {
    return false;
  }
  return true;
}

// Can this role exist in this tenant? tenantIsInternal is null for platform
// users (no tenant). Used at login so a Controller account can never work in
// a client tenant even if a row is created by mistake.
export function isRoleAvailableForTenant(
  roleKey: string,
  tenantIsInternal: boolean | null,
): boolean {
  const def = getRoleDefinition(roleKey);
  if (!def) return true; // unknown / legacy role: keep old behaviour
  switch (def.availableFor) {
    case "platform-only":
      return tenantIsInternal === null;
    case "internal-tenant":
      return tenantIsInternal === true;
    case "all-tenants":
      return true;
  }
}

// Phase 1C will call this when creating / editing users and granting
// permissions: a role may only manage roles listed in canManage, and only
// strictly lower rank.
export function canManageRole(actorRole: string, targetRole: string): boolean {
  const actor = getRoleDefinition(actorRole);
  const target = getRoleDefinition(targetRole);
  if (!actor || !target) return false;
  if (actor.rank <= target.rank) return false;
  return actor.canManage.includes(target.key);
}

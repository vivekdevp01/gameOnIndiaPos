// // export const PERMISSION_CATALOG: Record<
// //   string,
// //   { key: string; label: string }[]
// // > = {
// //   customers: [
// //     { key: "customers.view", label: "View customers" },
// //     { key: "customers.create", label: "Register new customers" },
// //     { key: "customers.edit", label: "Edit customer details" },
// //     { key: "customers.delete", label: "Delete customer records" },
// //   ],
// //   staff: [
// //     { key: "staff.view", label: "View staff list" },
// //     { key: "staff.create", label: "Add staff members" },
// //     { key: "staff.edit", label: "Edit staff details" },
// //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// //   ],
// //   branches: [
// //     { key: "branches.view", label: "View branches" },
// //     { key: "branches.create", label: "Create new branches" },
// //     { key: "branches.edit", label: "Edit branch details" },
// //   ],
// //   devices: [
// //     { key: "devices.view", label: "View floor & devices" },
// //     { key: "devices.manage", label: "Manage device status" },
// //   ],
// //   packages: [
// //     { key: "packages.view", label: "View packages" },
// //     { key: "packages.create", label: "Create packages" },
// //     { key: "packages.edit", label: "Edit packages" },
// //     { key: "packages.deactivate", label: "Deactivate packages" },
// //   ],
// //   bookings: [
// //     { key: "bookings.view", label: "View bookings" },
// //     { key: "bookings.confirm", label: "Confirm party bookings" },
// //     { key: "bookings.cancel", label: "Cancel bookings" },
// //   ],
// //   redemption: [
// //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// //     { key: "redemption.view_prizes", label: "View prize catalog" },
// //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// //   ],
// //   inventory: [
// //     { key: "inventory.view", label: "View inventory" },
// //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// //   ],
// //   coupons: [
// //     { key: "coupons.view", label: "View coupons" },
// //     { key: "coupons.create", label: "Create coupons" },
// //     { key: "coupons.edit", label: "Edit coupons" },
// //   ],
// //   cash_shifts: [
// //     { key: "cash_shifts.open", label: "Open a cash shift" },
// //     { key: "cash_shifts.close", label: "Close a cash shift" },
// //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// //   ],
// //   expenses: [
// //     { key: "expenses.view", label: "View expenses" },
// //     { key: "expenses.create", label: "Record expenses" },
// //     { key: "expenses.approve", label: "Approve expenses" },
// //   ],
// //   reports: [
// //     { key: "reports.view", label: "View reports" },
// //     { key: "reports.export", label: "Export report data" },
// //   ],
// //   invoices: [
// //     { key: "invoices.view", label: "View invoices" },
// //     { key: "invoices.create", label: "Create invoices" },
// //     { key: "invoices.cancel", label: "Cancel invoices" },
// //   ],
// //   eod: [
// //     { key: "eod.run", label: "Run end-of-day close" },
// //     { key: "eod.view", label: "View past EOD reports" },
// //   ],
// //   branding: [
// //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// //   ],
// //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // };

// // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // export const ROLES = [
// //   { key: "tenant_super_admin", label: "Super Admin" },
// //   { key: "location_admin", label: "Store Manager" },
// //   { key: "cashier", label: "Cashier" },
// // ];

// // // Sensible starting point per role - matches the same role gates
// // // already enforced route-by-route elsewhere in the app (e.g. branches/
// // // invoices/branding staying super-admin-only). This is what a tenant
// // // sees before ever customizing anything, and what "Reset to Default"
// // // restores.
// // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// //   location_admin: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "customers.delete",
// //     "staff.view",
// //     "staff.create",
// //     "staff.edit",
// //     "devices.view",
// //     "devices.manage",
// //     "packages.view",
// //     "packages.create",
// //     "packages.edit",
// //     "packages.deactivate",
// //     "bookings.view",
// //     "bookings.confirm",
// //     "bookings.cancel",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "redemption.manage_prizes",
// //     "inventory.view",
// //     "inventory.adjust_stock",
// //     "inventory.manage_items",
// //     "coupons.view",
// //     "coupons.create",
// //     "coupons.edit",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
// //     "cash_shifts.view_all",
// //     "expenses.view",
// //     "expenses.create",
// //     "reports.view",
// //     "eod.run",
// //     "eod.view",
// //     "settings.edit",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
// //     // NEW - a cashier can now see Reports (restricted to just Game
// //     // Report / Customer Game Report / Peak Hours - see Reports.jsx's
// //     // own cashierAllowed filtering, which is what actually narrows
// //     // it down; this permission just governs whether the nav link and
// //     // route are reachable at all) and Bookings (view-only - see
// //     // Bookings.jsx for the edit-action lockout for this role).
// //     "reports.view",
// //     "bookings.view",
// //   ],
// // };

// // export function allPermissionKeys(): Set<string> {
// //   return new Set(
// //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// //       perms.map((p) => p.key),
// //     ),
// //   );
// // }

// export const PERMISSION_CATALOG: Record<
//   string,
//   { key: string; label: string }[]
// > = {
//   customers: [
//     { key: "customers.view", label: "View customers" },
//     { key: "customers.create", label: "Register new customers" },
//     { key: "customers.edit", label: "Edit customer details" },
//     { key: "customers.delete", label: "Delete customer records" },
//   ],
//   staff: [
//     { key: "staff.view", label: "View staff list" },
//     { key: "staff.create", label: "Add staff members" },
//     { key: "staff.edit", label: "Edit staff details" },
//     { key: "staff.deactivate", label: "Deactivate staff accounts" },
//   ],
//   branches: [
//     { key: "branches.view", label: "View branches" },
//     { key: "branches.create", label: "Create new branches" },
//     { key: "branches.edit", label: "Edit branch details" },
//   ],
//   devices: [
//     { key: "devices.view", label: "View floor & devices" },
//     { key: "devices.manage", label: "Manage device status" },
//   ],
//   packages: [
//     { key: "packages.view", label: "View packages" },
//     { key: "packages.create", label: "Create packages" },
//     { key: "packages.edit", label: "Edit packages" },
//     { key: "packages.deactivate", label: "Deactivate packages" },
//   ],
//   bookings: [
//     { key: "bookings.view", label: "View bookings" },
//     { key: "bookings.confirm", label: "Confirm party bookings" },
//     { key: "bookings.cancel", label: "Cancel bookings" },
//   ],
//   redemption: [
//     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
//     { key: "redemption.view_prizes", label: "View prize catalog" },
//     { key: "redemption.manage_prizes", label: "Manage prize stock" },
//   ],
//   inventory: [
//     { key: "inventory.view", label: "View inventory" },
//     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
//     { key: "inventory.manage_items", label: "Add/edit inventory items" },
//   ],
//   coupons: [
//     { key: "coupons.view", label: "View coupons" },
//     { key: "coupons.create", label: "Create coupons" },
//     { key: "coupons.edit", label: "Edit coupons" },
//   ],
//   cash_shifts: [
//     { key: "cash_shifts.open", label: "Open a cash shift" },
//     { key: "cash_shifts.close", label: "Close a cash shift" },
//     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
//   ],
//   expenses: [
//     { key: "expenses.view", label: "View expenses" },
//     { key: "expenses.create", label: "Record expenses" },
//     { key: "expenses.approve", label: "Approve expenses" },
//   ],
//   reports: [
//     { key: "reports.view", label: "View reports" },
//     { key: "reports.export", label: "Export report data" },
//   ],
//   invoices: [
//     { key: "invoices.view", label: "View invoices" },
//     { key: "invoices.create", label: "Create invoices" },
//     { key: "invoices.cancel", label: "Cancel invoices" },
//   ],
//   eod: [
//     { key: "eod.run", label: "Run end-of-day close" },
//     { key: "eod.view", label: "View past EOD reports" },
//   ],
//   branding: [
//     { key: "branding.edit", label: "Edit branding & white-label settings" },
//   ],
//   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// };

// export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// export type EditableRole = (typeof EDITABLE_ROLES)[number];

// export const ROLES = [
//   { key: "tenant_super_admin", label: "Super Admin" },
//   { key: "location_admin", label: "Store Manager" },
//   { key: "cashier", label: "Cashier" },
// ];

// export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
//   location_admin: [
//     "customers.view",
//     "customers.create",
//     "customers.edit",
//     "customers.delete",
//     "staff.view",
//     "staff.create",
//     "staff.edit",
//     "devices.view",
//     "devices.manage",
//     "packages.view",
//     "packages.create",
//     "packages.edit",
//     "packages.deactivate",
//     "bookings.view",
//     "bookings.confirm",
//     "bookings.cancel",
//     "redemption.redeem",
//     "redemption.view_prizes",
//     "redemption.manage_prizes",
//     "inventory.view",
//     "inventory.adjust_stock",
//     "inventory.manage_items",
//     "coupons.view",
//     "coupons.create",
//     "coupons.edit",
//     "cash_shifts.open",
//     "cash_shifts.close",
//     "cash_shifts.view_all",
//     "expenses.view",
//     "expenses.create",
//     "reports.view",
//     "eod.run",
//     "eod.view",
//     "settings.edit",
//   ],
//   cashier: [
//     "customers.view",
//     "customers.create",
//     "customers.edit",
//     "devices.view",
//     "packages.view",
//     "redemption.redeem",
//     "redemption.view_prizes",
//     "inventory.view",
//     "coupons.view",
//     "cash_shifts.open",
//     "cash_shifts.close",
//     "reports.view",
//     "bookings.view",
//   ],
// };

// export function allPermissionKeys(): Set<string> {
//   return new Set(
//     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
//       perms.map((p) => p.key),
//     ),
//   );
// }

// export const PERMISSION_CATALOG: Record<
//   string,
//   { key: string; label: string }[]
// > = {
//   customers: [
//     { key: "customers.view", label: "View customers" },
//     { key: "customers.create", label: "Register new customers" },
//     { key: "customers.edit", label: "Edit customer details" },
//     { key: "customers.delete", label: "Delete customer records" },
//   ],
//   staff: [
//     { key: "staff.view", label: "View staff list" },
//     { key: "staff.create", label: "Add staff members" },
//     { key: "staff.edit", label: "Edit staff details" },
//     { key: "staff.deactivate", label: "Deactivate staff accounts" },
//   ],
//   branches: [
//     { key: "branches.view", label: "View branches" },
//     { key: "branches.create", label: "Create new branches" },
//     { key: "branches.edit", label: "Edit branch details" },
//   ],
//   devices: [
//     { key: "devices.view", label: "View floor & devices" },
//     { key: "devices.manage", label: "Manage device status" },
//   ],
//   packages: [
//     { key: "packages.view", label: "View packages" },
//     { key: "packages.create", label: "Create packages" },
//     { key: "packages.edit", label: "Edit packages" },
//     { key: "packages.deactivate", label: "Deactivate packages" },
//   ],
//   bookings: [
//     { key: "bookings.view", label: "View bookings" },
//     { key: "bookings.confirm", label: "Confirm party bookings" },
//     { key: "bookings.cancel", label: "Cancel bookings" },
//   ],
//   redemption: [
//     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
//     { key: "redemption.view_prizes", label: "View prize catalog" },
//     { key: "redemption.manage_prizes", label: "Manage prize stock" },
//   ],
//   inventory: [
//     { key: "inventory.view", label: "View inventory" },
//     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
//     { key: "inventory.manage_items", label: "Add/edit inventory items" },
//   ],
//   coupons: [
//     { key: "coupons.view", label: "View coupons" },
//     { key: "coupons.create", label: "Create coupons" },
//     { key: "coupons.edit", label: "Edit coupons" },
//   ],
//   cash_shifts: [
//     { key: "cash_shifts.open", label: "Open a cash shift" },
//     { key: "cash_shifts.close", label: "Close a cash shift" },
//     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
//   ],
//   expenses: [
//     { key: "expenses.view", label: "View expenses" },
//     { key: "expenses.create", label: "Record expenses" },
//     { key: "expenses.approve", label: "Approve expenses" },
//   ],
//   reports: [
//     { key: "reports.view", label: "View reports" },
//     { key: "reports.export", label: "Export report data" },
//   ],
//   invoices: [
//     { key: "invoices.view", label: "View invoices" },
//     { key: "invoices.create", label: "Create invoices" },
//     { key: "invoices.cancel", label: "Cancel invoices" },
//   ],
//   eod: [
//     { key: "eod.run", label: "Run end-of-day close" },
//     { key: "eod.view", label: "View past EOD reports" },
//   ],
//   branding: [
//     { key: "branding.edit", label: "Edit branding & white-label settings" },
//   ],
//   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// };

// export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// export type EditableRole = (typeof EDITABLE_ROLES)[number];

// export const ROLES = [
//   { key: "tenant_super_admin", label: "Super Admin" },
//   { key: "location_admin", label: "Store Manager" },
//   { key: "cashier", label: "Cashier" },
// ];

// // Sensible starting point per role - matches the same role gates
// // already enforced route-by-route elsewhere in the app (e.g. branches/
// // invoices/branding staying super-admin-only). This is what a tenant
// // sees before ever customizing anything, and what "Reset to Default"
// // restores.
// export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
//   location_admin: [
//     "customers.view",
//     "customers.create",
//     "customers.edit",
//     "customers.delete",
//     "staff.view",
//     "staff.create",
//     "staff.edit",
//     "devices.view",
//     "devices.manage",
//     "packages.view",
//     "packages.create",
//     "packages.edit",
//     "packages.deactivate",
//     "bookings.view",
//     "bookings.confirm",
//     "bookings.cancel",
//     "redemption.redeem",
//     "redemption.view_prizes",
//     "redemption.manage_prizes",
//     "inventory.view",
//     "inventory.adjust_stock",
//     "inventory.manage_items",
//     "coupons.view",
//     "coupons.create",
//     "coupons.edit",
//     "cash_shifts.open",
//     "cash_shifts.close",
//     "cash_shifts.view_all",
//     "expenses.view",
//     "expenses.create",
//     "reports.view",
//     "eod.run",
//     "eod.view",
//     "settings.edit",
//   ],
//   cashier: [
//     "customers.view",
//     "customers.create",
//     "devices.view",
//     "packages.view",
//     "redemption.redeem",
//     "redemption.view_prizes",
//     "inventory.view",
//     "coupons.view",
//     "cash_shifts.open",
//     "cash_shifts.close",
//     // NEW - a cashier can now see Reports (restricted to just Game
//     // Report / Customer Game Report / Peak Hours - see Reports.jsx's
//     // own cashierAllowed filtering, which is what actually narrows
//     // it down; this permission just governs whether the nav link and
//     // route are reachable at all) and Bookings (view-only - see
//     // Bookings.jsx for the edit-action lockout for this role).
//     "reports.view",
//     "bookings.view",
//   ],
// };

// export function allPermissionKeys(): Set<string> {
//   return new Set(
//     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
//       perms.map((p) => p.key),
//     ),
//   );
// }

export const PERMISSION_CATALOG: Record<
  string,
  { key: string; label: string }[]
> = {
  customers: [
    { key: "customers.view", label: "View customers" },
    { key: "customers.create", label: "Register new customers" },
    { key: "customers.edit", label: "Edit customer details" },
    { key: "customers.delete", label: "Delete customer records" },
  ],
  staff: [
    { key: "staff.view", label: "View staff list" },
    { key: "staff.create", label: "Add staff members" },
    { key: "staff.edit", label: "Edit staff details" },
    { key: "staff.deactivate", label: "Deactivate staff accounts" },
  ],
  branches: [
    { key: "branches.view", label: "View branches" },
    { key: "branches.create", label: "Create new branches" },
    { key: "branches.edit", label: "Edit branch details" },
  ],
  devices: [
    { key: "devices.view", label: "View floor & devices" },
    { key: "devices.manage", label: "Manage device status" },
  ],
  packages: [
    { key: "packages.view", label: "View packages" },
    { key: "packages.create", label: "Create packages" },
    { key: "packages.edit", label: "Edit packages" },
    { key: "packages.deactivate", label: "Deactivate packages" },
  ],
  bookings: [
    { key: "bookings.view", label: "View bookings" },
    { key: "bookings.confirm", label: "Confirm party bookings" },
    { key: "bookings.cancel", label: "Cancel bookings" },
  ],
  redemption: [
    { key: "redemption.redeem", label: "Redeem tickets for prizes" },
    { key: "redemption.view_prizes", label: "View prize catalog" },
    { key: "redemption.manage_prizes", label: "Manage prize stock" },
  ],
  inventory: [
    { key: "inventory.view", label: "View inventory" },
    { key: "inventory.adjust_stock", label: "Adjust stock levels" },
    { key: "inventory.manage_items", label: "Add/edit inventory items" },
  ],
  coupons: [
    { key: "coupons.view", label: "View coupons" },
    { key: "coupons.create", label: "Create coupons" },
    { key: "coupons.edit", label: "Edit coupons" },
  ],
  cash_shifts: [
    { key: "cash_shifts.open", label: "Open a cash shift" },
    { key: "cash_shifts.close", label: "Close a cash shift" },
    { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
  ],
  expenses: [
    { key: "expenses.view", label: "View expenses" },
    { key: "expenses.create", label: "Record expenses" },
    { key: "expenses.approve", label: "Approve expenses" },
  ],
  reports: [
    { key: "reports.view", label: "View reports" },
    { key: "reports.export", label: "Export report data" },
  ],
  invoices: [
    { key: "invoices.view", label: "View invoices" },
    { key: "invoices.create", label: "Create invoices" },
    { key: "invoices.cancel", label: "Cancel invoices" },
  ],
  eod: [
    { key: "eod.run", label: "Run end-of-day close" },
    { key: "eod.view", label: "View past EOD reports" },
  ],
  // NEW - money-safety switches. A Store Manager keeps all of these by
  // default (nothing changes until the Super Admin untick one).
  reversals: [
    {
      key: "reversals.money",
      label: "Reverse recharges & money sales (give money back)",
    },
    { key: "reversals.game", label: "Reverse a wrong game / play charge" },
  ],
  cards: [
    { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
  ],
  branding: [
    { key: "branding.edit", label: "Edit branding & white-label settings" },
  ],
  settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
};

export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
export type EditableRole = (typeof EDITABLE_ROLES)[number];

export const ROLES = [
  { key: "tenant_super_admin", label: "Super Admin" },
  { key: "location_admin", label: "Store Manager" },
  { key: "cashier", label: "Cashier" },
];

export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
  location_admin: [
    "customers.view",
    "customers.create",
    "customers.edit",
    "customers.delete",
    "staff.view",
    "staff.create",
    "staff.edit",
    "devices.view",
    "devices.manage",
    "packages.view",
    "packages.create",
    "packages.edit",
    "packages.deactivate",
    "bookings.view",
    "bookings.confirm",
    "bookings.cancel",
    "redemption.redeem",
    "redemption.view_prizes",
    "redemption.manage_prizes",
    "inventory.view",
    "inventory.adjust_stock",
    "inventory.manage_items",
    "coupons.view",
    "coupons.create",
    "coupons.edit",
    "cash_shifts.open",
    "cash_shifts.close",
    "cash_shifts.view_all",
    "expenses.view",
    "expenses.create",
    "reports.view",
    "eod.run",
    "eod.view",
    "settings.edit",
    "reversals.money",
    "reversals.game",
    "cards.reset",
  ],
  cashier: [
    "customers.view",
    "customers.create",
    "customers.edit",
    "devices.view",
    "packages.view",
    "redemption.redeem",
    "redemption.view_prizes",
    "inventory.view",
    "coupons.view",
    "cash_shifts.open",
    "cash_shifts.close",
    "reports.view",
    "bookings.view",
  ],
};

export function allPermissionKeys(): Set<string> {
  return new Set(
    Object.values(PERMISSION_CATALOG).flatMap((perms) =>
      perms.map((p) => p.key),
    ),
  );
}

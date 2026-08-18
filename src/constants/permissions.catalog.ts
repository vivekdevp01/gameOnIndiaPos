// // The full set of permission keys that exist. Deliberately static/in-code,
// // not DB-editable - a tenant can customize WHICH of these each role has,
// // never invent new ones. Grouped by module to match the app's real nav
// // structure, so the catalog reads the same way the sidebar does.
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
//   ],
// };

// export function allPermissionKeys(): Set<string> {
//   return new Set(
//     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
//       perms.map((p) => p.key),
//     ),
//   );
// }

// The full set of permission keys that exist. Deliberately static/in-code,
// not DB-editable - a tenant can customize WHICH of these each role has,
// never invent new ones. Grouped by module to match the app's real nav
// structure, so the catalog reads the same way the sidebar does.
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

// Sensible starting point per role - matches the same role gates
// already enforced route-by-route elsewhere in the app (e.g. branches/
// invoices/branding staying super-admin-only). This is what a tenant
// sees before ever customizing anything, and what "Reset to Default"
// restores.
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
  ],
  cashier: [
    "customers.view",
    "customers.create",
    "devices.view",
    "packages.view",
    "redemption.redeem",
    "redemption.view_prizes",
    "inventory.view",
    "coupons.view",
    "cash_shifts.open",
    "cash_shifts.close",
  ],
};

export function allPermissionKeys(): Set<string> {
  return new Set(
    Object.values(PERMISSION_CATALOG).flatMap((perms) =>
      perms.map((p) => p.key),
    ),
  );
}

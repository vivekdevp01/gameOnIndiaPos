// // // // // // export const PERMISSION_CATALOG: Record<
// // // // // //   string,
// // // // // //   { key: string; label: string }[]
// // // // // // > = {
// // // // // //   customers: [
// // // // // //     { key: "customers.view", label: "View customers" },
// // // // // //     { key: "customers.create", label: "Register new customers" },
// // // // // //     { key: "customers.edit", label: "Edit customer details" },
// // // // // //     { key: "customers.delete", label: "Delete customer records" },
// // // // // //   ],
// // // // // //   staff: [
// // // // // //     { key: "staff.view", label: "View staff list" },
// // // // // //     { key: "staff.create", label: "Add staff members" },
// // // // // //     { key: "staff.edit", label: "Edit staff details" },
// // // // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // // // //   ],
// // // // // //   branches: [
// // // // // //     { key: "branches.view", label: "View branches" },
// // // // // //     { key: "branches.create", label: "Create new branches" },
// // // // // //     { key: "branches.edit", label: "Edit branch details" },
// // // // // //   ],
// // // // // //   devices: [
// // // // // //     { key: "devices.view", label: "View floor & devices" },
// // // // // //     { key: "devices.manage", label: "Manage device status" },
// // // // // //   ],
// // // // // //   packages: [
// // // // // //     { key: "packages.view", label: "View packages" },
// // // // // //     { key: "packages.create", label: "Create packages" },
// // // // // //     { key: "packages.edit", label: "Edit packages" },
// // // // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // // // //   ],
// // // // // //   bookings: [
// // // // // //     { key: "bookings.view", label: "View bookings" },
// // // // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // // // //   ],
// // // // // //   redemption: [
// // // // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // // // //   ],
// // // // // //   inventory: [
// // // // // //     { key: "inventory.view", label: "View inventory" },
// // // // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // // // //   ],
// // // // // //   coupons: [
// // // // // //     { key: "coupons.view", label: "View coupons" },
// // // // // //     { key: "coupons.create", label: "Create coupons" },
// // // // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // // // //   ],
// // // // // //   cash_shifts: [
// // // // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // // // //   ],
// // // // // //   expenses: [
// // // // // //     { key: "expenses.view", label: "View expenses" },
// // // // // //     { key: "expenses.create", label: "Record expenses" },
// // // // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // // // //   ],
// // // // // //   reports: [
// // // // // //     { key: "reports.view", label: "View reports" },
// // // // // //     { key: "reports.export", label: "Export report data" },
// // // // // //   ],
// // // // // //   invoices: [
// // // // // //     { key: "invoices.view", label: "View invoices" },
// // // // // //     { key: "invoices.create", label: "Create invoices" },
// // // // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // // // //   ],
// // // // // //   eod: [
// // // // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // // // //     { key: "eod.view", label: "View past EOD reports" },
// // // // // //   ],
// // // // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // // // //   // default (nothing changes until the Super Admin untick one).
// // // // // //   reversals: [
// // // // // //     {
// // // // // //       key: "reversals.money",
// // // // // //       label: "Reverse recharges & money sales (give money back)",
// // // // // //     },
// // // // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // // // //   ],
// // // // // //   cards: [
// // // // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // // // //   ],
// // // // // //   branding: [
// // // // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // // // //   ],
// // // // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // // // };

// // // // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // // // export const ROLES = [
// // // // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // // // //   { key: "location_admin", label: "Store Manager" },
// // // // // //   { key: "cashier", label: "Cashier" },
// // // // // // ];

// // // // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // // // //   location_admin: [
// // // // // //     "customers.view",
// // // // // //     "customers.create",
// // // // // //     "customers.edit",
// // // // // //     "customers.delete",
// // // // // //     "staff.view",
// // // // // //     "staff.create",
// // // // // //     "staff.edit",
// // // // // //     "devices.view",
// // // // // //     "devices.manage",
// // // // // //     "packages.view",
// // // // // //     "packages.create",
// // // // // //     "packages.edit",
// // // // // //     "packages.deactivate",
// // // // // //     "bookings.view",
// // // // // //     "bookings.confirm",
// // // // // //     "bookings.cancel",
// // // // // //     "redemption.redeem",
// // // // // //     "redemption.view_prizes",
// // // // // //     "redemption.manage_prizes",
// // // // // //     "inventory.view",
// // // // // //     "inventory.adjust_stock",
// // // // // //     "inventory.manage_items",
// // // // // //     "coupons.view",
// // // // // //     "coupons.create",
// // // // // //     "coupons.edit",
// // // // // //     "cash_shifts.open",
// // // // // //     "cash_shifts.close",
// // // // // //     "cash_shifts.view_all",
// // // // // //     "expenses.view",
// // // // // //     "expenses.create",
// // // // // //     "reports.view",
// // // // // //     "eod.run",
// // // // // //     "eod.view",
// // // // // //     "settings.edit",
// // // // // //     "reversals.money",
// // // // // //     "reversals.game",
// // // // // //     "cards.reset",
// // // // // //   ],
// // // // // //   cashier: [
// // // // // //     "customers.view",
// // // // // //     "customers.create",
// // // // // //     "customers.edit",
// // // // // //     "devices.view",
// // // // // //     "packages.view",
// // // // // //     "redemption.redeem",
// // // // // //     "redemption.view_prizes",
// // // // // //     "inventory.view",
// // // // // //     "coupons.view",
// // // // // //     "cash_shifts.open",
// // // // // //     "cash_shifts.close",
// // // // // //     "reports.view",
// // // // // //     "bookings.view",
// // // // // //   ],
// // // // // // };

// // // // // // export function allPermissionKeys(): Set<string> {
// // // // // //   return new Set(
// // // // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // // // //       perms.map((p) => p.key),
// // // // // //     ),
// // // // // //   );
// // // // // // }

// // // // // export const PERMISSION_CATALOG: Record<
// // // // //   string,
// // // // //   { key: string; label: string }[]
// // // // // > = {
// // // // //   customers: [
// // // // //     { key: "customers.view", label: "View customers" },
// // // // //     { key: "customers.create", label: "Register new customers" },
// // // // //     { key: "customers.edit", label: "Edit customer details" },
// // // // //     { key: "customers.delete", label: "Delete customer records" },
// // // // //   ],
// // // // //   staff: [
// // // // //     { key: "staff.view", label: "View staff list" },
// // // // //     { key: "staff.create", label: "Add staff members" },
// // // // //     { key: "staff.edit", label: "Edit staff details" },
// // // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // // //   ],
// // // // //   branches: [
// // // // //     { key: "branches.view", label: "View branches" },
// // // // //     { key: "branches.create", label: "Create new branches" },
// // // // //     { key: "branches.edit", label: "Edit branch details" },
// // // // //   ],
// // // // //   devices: [
// // // // //     { key: "devices.view", label: "View floor & devices" },
// // // // //     { key: "devices.manage", label: "Manage device status" },
// // // // //   ],
// // // // //   packages: [
// // // // //     { key: "packages.view", label: "View packages" },
// // // // //     { key: "packages.create", label: "Create packages" },
// // // // //     { key: "packages.edit", label: "Edit packages" },
// // // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // // //   ],
// // // // //   bookings: [
// // // // //     { key: "bookings.view", label: "View bookings" },
// // // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // // //   ],
// // // // //   redemption: [
// // // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // // //   ],
// // // // //   inventory: [
// // // // //     { key: "inventory.view", label: "View inventory" },
// // // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // // //   ],
// // // // //   coupons: [
// // // // //     { key: "coupons.view", label: "View coupons" },
// // // // //     { key: "coupons.create", label: "Create coupons" },
// // // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // // //   ],
// // // // //   cash_shifts: [
// // // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // // //   ],
// // // // //   expenses: [
// // // // //     { key: "expenses.view", label: "View expenses" },
// // // // //     { key: "expenses.create", label: "Record expenses" },
// // // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // // //   ],
// // // // //   reports: [
// // // // //     { key: "reports.view", label: "View reports" },
// // // // //     { key: "reports.export", label: "Export report data" },
// // // // //   ],
// // // // //   invoices: [
// // // // //     { key: "invoices.view", label: "View invoices" },
// // // // //     { key: "invoices.create", label: "Create invoices" },
// // // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // // //   ],
// // // // //   eod: [
// // // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // // //     { key: "eod.view", label: "View past EOD reports" },
// // // // //   ],
// // // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // // //   // default (nothing changes until the Super Admin untick one).
// // // // //   reversals: [
// // // // //     {
// // // // //       key: "reversals.money",
// // // // //       label: "Reverse recharges & money sales (give money back)",
// // // // //     },
// // // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // // //   ],
// // // // //   cards: [
// // // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // // //   ],
// // // // //   cash_handover: [
// // // // //     {
// // // // //       key: "cash_handover.receive",
// // // // //       label: "Confirm cash received from another branch (cash handover)",
// // // // //     },
// // // // //   ],
// // // // //   branding: [
// // // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // // //   ],
// // // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // // };

// // // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // // export const ROLES = [
// // // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // // //   { key: "location_admin", label: "Store Manager" },
// // // // //   { key: "cashier", label: "Cashier" },
// // // // // ];

// // // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // // //   location_admin: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "customers.delete",
// // // // //     "staff.view",
// // // // //     "staff.create",
// // // // //     "staff.edit",
// // // // //     "devices.view",
// // // // //     "devices.manage",
// // // // //     "packages.view",
// // // // //     "packages.create",
// // // // //     "packages.edit",
// // // // //     "packages.deactivate",
// // // // //     "bookings.view",
// // // // //     "bookings.confirm",
// // // // //     "bookings.cancel",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "redemption.manage_prizes",
// // // // //     "inventory.view",
// // // // //     "inventory.adjust_stock",
// // // // //     "inventory.manage_items",
// // // // //     "coupons.view",
// // // // //     "coupons.create",
// // // // //     "coupons.edit",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "cash_shifts.view_all",
// // // // //     "expenses.view",
// // // // //     "expenses.create",
// // // // //     "reports.view",
// // // // //     "eod.run",
// // // // //     "eod.view",
// // // // //     "settings.edit",
// // // // //     "reversals.money",
// // // // //     "reversals.game",
// // // // //     "cards.reset",
// // // // //     "cash_handover.receive",
// // // // //   ],
// // // // //   cashier: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "devices.view",
// // // // //     "packages.view",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "inventory.view",
// // // // //     "coupons.view",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "reports.view",
// // // // //     "bookings.view",
// // // // //   ],
// // // // // };

// // // // // export function allPermissionKeys(): Set<string> {
// // // // //   return new Set(
// // // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // // //       perms.map((p) => p.key),
// // // // //     ),
// // // // //   );
// // // // // }

// // // // // export const PERMISSION_CATALOG: Record<
// // // // //   string,
// // // // //   { key: string; label: string }[]
// // // // // > = {
// // // // //   customers: [
// // // // //     { key: "customers.view", label: "View customers" },
// // // // //     { key: "customers.create", label: "Register new customers" },
// // // // //     { key: "customers.edit", label: "Edit customer details" },
// // // // //     { key: "customers.delete", label: "Delete customer records" },
// // // // //   ],
// // // // //   staff: [
// // // // //     { key: "staff.view", label: "View staff list" },
// // // // //     { key: "staff.create", label: "Add staff members" },
// // // // //     { key: "staff.edit", label: "Edit staff details" },
// // // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // // //   ],
// // // // //   branches: [
// // // // //     { key: "branches.view", label: "View branches" },
// // // // //     { key: "branches.create", label: "Create new branches" },
// // // // //     { key: "branches.edit", label: "Edit branch details" },
// // // // //   ],
// // // // //   devices: [
// // // // //     { key: "devices.view", label: "View floor & devices" },
// // // // //     { key: "devices.manage", label: "Manage device status" },
// // // // //   ],
// // // // //   packages: [
// // // // //     { key: "packages.view", label: "View packages" },
// // // // //     { key: "packages.create", label: "Create packages" },
// // // // //     { key: "packages.edit", label: "Edit packages" },
// // // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // // //   ],
// // // // //   bookings: [
// // // // //     { key: "bookings.view", label: "View bookings" },
// // // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // // //   ],
// // // // //   redemption: [
// // // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // // //   ],
// // // // //   inventory: [
// // // // //     { key: "inventory.view", label: "View inventory" },
// // // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // // //   ],
// // // // //   coupons: [
// // // // //     { key: "coupons.view", label: "View coupons" },
// // // // //     { key: "coupons.create", label: "Create coupons" },
// // // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // // //   ],
// // // // //   cash_shifts: [
// // // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // // //   ],
// // // // //   expenses: [
// // // // //     { key: "expenses.view", label: "View expenses" },
// // // // //     { key: "expenses.create", label: "Record expenses" },
// // // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // // //   ],
// // // // //   reports: [
// // // // //     { key: "reports.view", label: "View reports" },
// // // // //     { key: "reports.export", label: "Export report data" },
// // // // //   ],
// // // // //   invoices: [
// // // // //     { key: "invoices.view", label: "View invoices" },
// // // // //     { key: "invoices.create", label: "Create invoices" },
// // // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // // //   ],
// // // // //   eod: [
// // // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // // //     { key: "eod.view", label: "View past EOD reports" },
// // // // //   ],
// // // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // // //   // default (nothing changes until the Super Admin untick one).
// // // // //   reversals: [
// // // // //     {
// // // // //       key: "reversals.money",
// // // // //       label: "Reverse recharges & money sales (give money back)",
// // // // //     },
// // // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // // //   ],
// // // // //   cards: [
// // // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // // //   ],
// // // // //   branding: [
// // // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // // //   ],
// // // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // // };

// // // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // // export const ROLES = [
// // // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // // //   { key: "location_admin", label: "Store Manager" },
// // // // //   { key: "cashier", label: "Cashier" },
// // // // // ];

// // // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // // //   location_admin: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "customers.delete",
// // // // //     "staff.view",
// // // // //     "staff.create",
// // // // //     "staff.edit",
// // // // //     "devices.view",
// // // // //     "devices.manage",
// // // // //     "packages.view",
// // // // //     "packages.create",
// // // // //     "packages.edit",
// // // // //     "packages.deactivate",
// // // // //     "bookings.view",
// // // // //     "bookings.confirm",
// // // // //     "bookings.cancel",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "redemption.manage_prizes",
// // // // //     "inventory.view",
// // // // //     "inventory.adjust_stock",
// // // // //     "inventory.manage_items",
// // // // //     "coupons.view",
// // // // //     "coupons.create",
// // // // //     "coupons.edit",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "cash_shifts.view_all",
// // // // //     "expenses.view",
// // // // //     "expenses.create",
// // // // //     "reports.view",
// // // // //     "eod.run",
// // // // //     "eod.view",
// // // // //     "settings.edit",
// // // // //     "reversals.money",
// // // // //     "reversals.game",
// // // // //     "cards.reset",
// // // // //   ],
// // // // //   cashier: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "devices.view",
// // // // //     "packages.view",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "inventory.view",
// // // // //     "coupons.view",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "reports.view",
// // // // //     "bookings.view",
// // // // //   ],
// // // // // };

// // // // // export function allPermissionKeys(): Set<string> {
// // // // //   return new Set(
// // // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // // //       perms.map((p) => p.key),
// // // // //     ),
// // // // //   );
// // // // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.edit", label: "Edit recorded expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //     {
// // // //       key: "cards.manage",
// // // //       label: "Block, unblock, archive, decommission or merge cards",
// // // //     },
// // // //   ],
// // // //   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
// // // //   // default; the Owner can untick them per role.
// // // //   cash_drawer: [
// // // //     {
// // // //       key: "cash_drawer.view",
// // // //       label: "View cash drawer, balances and reports",
// // // //     },
// // // //     {
// // // //       key: "cash_drawer.manage",
// // // //       label: "Set up the drawer, move cash to petty cash, close the day",
// // // //     },
// // // //   ],
// // // //   cash_handover: [
// // // //     {
// // // //       key: "cash_handover.receive",
// // // //       label: "Confirm cash received from another branch (cash handover)",
// // // //     },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "staff.deactivate",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "expenses.edit",
// // // //     "cash_drawer.view",
// // // //     "cash_drawer.manage",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //     "cards.manage",
// // // //     "cash_handover.receive",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // // // export const PERMISSION_CATALOG: Record<
// // // // //   string,
// // // // //   { key: string; label: string }[]
// // // // // > = {
// // // // //   customers: [
// // // // //     { key: "customers.view", label: "View customers" },
// // // // //     { key: "customers.create", label: "Register new customers" },
// // // // //     { key: "customers.edit", label: "Edit customer details" },
// // // // //     { key: "customers.delete", label: "Delete customer records" },
// // // // //   ],
// // // // //   staff: [
// // // // //     { key: "staff.view", label: "View staff list" },
// // // // //     { key: "staff.create", label: "Add staff members" },
// // // // //     { key: "staff.edit", label: "Edit staff details" },
// // // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // // //   ],
// // // // //   branches: [
// // // // //     { key: "branches.view", label: "View branches" },
// // // // //     { key: "branches.create", label: "Create new branches" },
// // // // //     { key: "branches.edit", label: "Edit branch details" },
// // // // //   ],
// // // // //   devices: [
// // // // //     { key: "devices.view", label: "View floor & devices" },
// // // // //     { key: "devices.manage", label: "Manage device status" },
// // // // //   ],
// // // // //   packages: [
// // // // //     { key: "packages.view", label: "View packages" },
// // // // //     { key: "packages.create", label: "Create packages" },
// // // // //     { key: "packages.edit", label: "Edit packages" },
// // // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // // //   ],
// // // // //   bookings: [
// // // // //     { key: "bookings.view", label: "View bookings" },
// // // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // // //   ],
// // // // //   redemption: [
// // // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // // //   ],
// // // // //   inventory: [
// // // // //     { key: "inventory.view", label: "View inventory" },
// // // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // // //   ],
// // // // //   coupons: [
// // // // //     { key: "coupons.view", label: "View coupons" },
// // // // //     { key: "coupons.create", label: "Create coupons" },
// // // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // // //   ],
// // // // //   cash_shifts: [
// // // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // // //   ],
// // // // //   expenses: [
// // // // //     { key: "expenses.view", label: "View expenses" },
// // // // //     { key: "expenses.create", label: "Record expenses" },
// // // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // // //   ],
// // // // //   reports: [
// // // // //     { key: "reports.view", label: "View reports" },
// // // // //     { key: "reports.export", label: "Export report data" },
// // // // //   ],
// // // // //   invoices: [
// // // // //     { key: "invoices.view", label: "View invoices" },
// // // // //     { key: "invoices.create", label: "Create invoices" },
// // // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // // //   ],
// // // // //   eod: [
// // // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // // //     { key: "eod.view", label: "View past EOD reports" },
// // // // //   ],
// // // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // // //   // default (nothing changes until the Super Admin untick one).
// // // // //   reversals: [
// // // // //     {
// // // // //       key: "reversals.money",
// // // // //       label: "Reverse recharges & money sales (give money back)",
// // // // //     },
// // // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // // //   ],
// // // // //   cards: [
// // // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // // //   ],
// // // // //   branding: [
// // // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // // //   ],
// // // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // // };

// // // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // // export const ROLES = [
// // // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // // //   { key: "location_admin", label: "Store Manager" },
// // // // //   { key: "cashier", label: "Cashier" },
// // // // // ];

// // // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // // //   location_admin: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "customers.delete",
// // // // //     "staff.view",
// // // // //     "staff.create",
// // // // //     "staff.edit",
// // // // //     "devices.view",
// // // // //     "devices.manage",
// // // // //     "packages.view",
// // // // //     "packages.create",
// // // // //     "packages.edit",
// // // // //     "packages.deactivate",
// // // // //     "bookings.view",
// // // // //     "bookings.confirm",
// // // // //     "bookings.cancel",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "redemption.manage_prizes",
// // // // //     "inventory.view",
// // // // //     "inventory.adjust_stock",
// // // // //     "inventory.manage_items",
// // // // //     "coupons.view",
// // // // //     "coupons.create",
// // // // //     "coupons.edit",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "cash_shifts.view_all",
// // // // //     "expenses.view",
// // // // //     "expenses.create",
// // // // //     "reports.view",
// // // // //     "eod.run",
// // // // //     "eod.view",
// // // // //     "settings.edit",
// // // // //     "reversals.money",
// // // // //     "reversals.game",
// // // // //     "cards.reset",
// // // // //   ],
// // // // //   cashier: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "devices.view",
// // // // //     "packages.view",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "inventory.view",
// // // // //     "coupons.view",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "reports.view",
// // // // //     "bookings.view",
// // // // //   ],
// // // // // };

// // // // // export function allPermissionKeys(): Set<string> {
// // // // //   return new Set(
// // // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // // //       perms.map((p) => p.key),
// // // // //     ),
// // // // //   );
// // // // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   cash_handover: [
// // // //     {
// // // //       key: "cash_handover.receive",
// // // //       label: "Confirm cash received from another branch (cash handover)",
// // // //     },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //     "cash_handover.receive",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     {
// // //       key: "devices.manage",
// // //       label: "Edit devices (price, VIP price, status, stock, theme, reboot)",
// // //     },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     {
// // //       key: "redemption.manage_prizes",
// // //       label: "Add / edit prizes (name, category, price, stock) and categories",
// // //     },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.edit", label: "Edit recorded expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //     // NEW - opt-in. Editing an already-ISSUED invoice (same invoice number,
// // //     // change is written to the audit log). Drafts only need invoices.create.
// // //     {
// // //       key: "invoices.edit",
// // //       label: "Edit issued invoices (keeps the invoice number, logged)",
// // //     },
// // //     // NEW - opt-in. Without it a Store Manager sees/handles only their own
// // //     // branch's invoices (and the ones they created).
// // //     {
// // //       key: "invoices.view_all",
// // //       label: "See & manage invoices of other branches",
// // //     },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //     {
// // //       key: "cards.manage",
// // //       label: "Block, unblock, archive, decommission or merge cards",
// // //     },
// // //   ],
// // //   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
// // //   // default; the Owner can untick them per role.
// // //   cash_drawer: [
// // //     {
// // //       key: "cash_drawer.view",
// // //       label: "View cash drawer, balances and reports",
// // //     },
// // //     {
// // //       key: "cash_drawer.manage",
// // //       label: "Set up the drawer, move cash to petty cash, close the day",
// // //     },
// // //     // NEW - opt-in (off by default). Lets a Store Manager add cash to their
// // //     // own branch's drawer (with a reason + confirmation). Removing cash
// // //     // always stays Super-Admin-only.
// // //     {
// // //       key: "cash_drawer.add_cash",
// // //       label: "Add cash to the drawer (own branch, with a reason)",
// // //     },
// // //   ],
// // //   cash_handover: [
// // //     {
// // //       key: "cash_handover.receive",
// // //       label: "Confirm cash received from another branch (cash handover)",
// // //     },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "staff.deactivate",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "expenses.edit",
// // //     "cash_drawer.view",
// // //     "cash_drawer.manage",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //     "cards.manage",
// // //     "cash_handover.receive",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

// // // // // export const PERMISSION_CATALOG: Record<
// // // // //   string,
// // // // //   { key: string; label: string }[]
// // // // // > = {
// // // // //   customers: [
// // // // //     { key: "customers.view", label: "View customers" },
// // // // //     { key: "customers.create", label: "Register new customers" },
// // // // //     { key: "customers.edit", label: "Edit customer details" },
// // // // //     { key: "customers.delete", label: "Delete customer records" },
// // // // //   ],
// // // // //   staff: [
// // // // //     { key: "staff.view", label: "View staff list" },
// // // // //     { key: "staff.create", label: "Add staff members" },
// // // // //     { key: "staff.edit", label: "Edit staff details" },
// // // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // // //   ],
// // // // //   branches: [
// // // // //     { key: "branches.view", label: "View branches" },
// // // // //     { key: "branches.create", label: "Create new branches" },
// // // // //     { key: "branches.edit", label: "Edit branch details" },
// // // // //   ],
// // // // //   devices: [
// // // // //     { key: "devices.view", label: "View floor & devices" },
// // // // //     { key: "devices.manage", label: "Manage device status" },
// // // // //   ],
// // // // //   packages: [
// // // // //     { key: "packages.view", label: "View packages" },
// // // // //     { key: "packages.create", label: "Create packages" },
// // // // //     { key: "packages.edit", label: "Edit packages" },
// // // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // // //   ],
// // // // //   bookings: [
// // // // //     { key: "bookings.view", label: "View bookings" },
// // // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // // //   ],
// // // // //   redemption: [
// // // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // // //   ],
// // // // //   inventory: [
// // // // //     { key: "inventory.view", label: "View inventory" },
// // // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // // //   ],
// // // // //   coupons: [
// // // // //     { key: "coupons.view", label: "View coupons" },
// // // // //     { key: "coupons.create", label: "Create coupons" },
// // // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // // //   ],
// // // // //   cash_shifts: [
// // // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // // //   ],
// // // // //   expenses: [
// // // // //     { key: "expenses.view", label: "View expenses" },
// // // // //     { key: "expenses.create", label: "Record expenses" },
// // // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // // //   ],
// // // // //   reports: [
// // // // //     { key: "reports.view", label: "View reports" },
// // // // //     { key: "reports.export", label: "Export report data" },
// // // // //   ],
// // // // //   invoices: [
// // // // //     { key: "invoices.view", label: "View invoices" },
// // // // //     { key: "invoices.create", label: "Create invoices" },
// // // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // // //   ],
// // // // //   eod: [
// // // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // // //     { key: "eod.view", label: "View past EOD reports" },
// // // // //   ],
// // // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // // //   // default (nothing changes until the Super Admin untick one).
// // // // //   reversals: [
// // // // //     {
// // // // //       key: "reversals.money",
// // // // //       label: "Reverse recharges & money sales (give money back)",
// // // // //     },
// // // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // // //   ],
// // // // //   cards: [
// // // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // // //   ],
// // // // //   branding: [
// // // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // // //   ],
// // // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // // };

// // // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // // export const ROLES = [
// // // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // // //   { key: "location_admin", label: "Store Manager" },
// // // // //   { key: "cashier", label: "Cashier" },
// // // // // ];

// // // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // // //   location_admin: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "customers.delete",
// // // // //     "staff.view",
// // // // //     "staff.create",
// // // // //     "staff.edit",
// // // // //     "devices.view",
// // // // //     "devices.manage",
// // // // //     "packages.view",
// // // // //     "packages.create",
// // // // //     "packages.edit",
// // // // //     "packages.deactivate",
// // // // //     "bookings.view",
// // // // //     "bookings.confirm",
// // // // //     "bookings.cancel",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "redemption.manage_prizes",
// // // // //     "inventory.view",
// // // // //     "inventory.adjust_stock",
// // // // //     "inventory.manage_items",
// // // // //     "coupons.view",
// // // // //     "coupons.create",
// // // // //     "coupons.edit",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "cash_shifts.view_all",
// // // // //     "expenses.view",
// // // // //     "expenses.create",
// // // // //     "reports.view",
// // // // //     "eod.run",
// // // // //     "eod.view",
// // // // //     "settings.edit",
// // // // //     "reversals.money",
// // // // //     "reversals.game",
// // // // //     "cards.reset",
// // // // //   ],
// // // // //   cashier: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "devices.view",
// // // // //     "packages.view",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "inventory.view",
// // // // //     "coupons.view",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "reports.view",
// // // // //     "bookings.view",
// // // // //   ],
// // // // // };

// // // // // export function allPermissionKeys(): Set<string> {
// // // // //   return new Set(
// // // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // // //       perms.map((p) => p.key),
// // // // //     ),
// // // // //   );
// // // // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   cash_handover: [
// // // //     {
// // // //       key: "cash_handover.receive",
// // // //       label: "Confirm cash received from another branch (cash handover)",
// // // //     },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //     "cash_handover.receive",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.edit", label: "Edit recorded expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //     {
// // //       key: "cards.manage",
// // //       label: "Block, unblock, archive, decommission or merge cards",
// // //     },
// // //   ],
// // //   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
// // //   // default; the Owner can untick them per role.
// // //   cash_drawer: [
// // //     {
// // //       key: "cash_drawer.view",
// // //       label: "View cash drawer, balances and reports",
// // //     },
// // //     {
// // //       key: "cash_drawer.manage",
// // //       label: "Set up the drawer, move cash to petty cash, close the day",
// // //     },
// // //   ],
// // //   cash_handover: [
// // //     {
// // //       key: "cash_handover.receive",
// // //       label: "Confirm cash received from another branch (cash handover)",
// // //     },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "staff.deactivate",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "expenses.edit",
// // //     "cash_drawer.view",
// // //     "cash_drawer.manage",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //     "cards.manage",
// // //     "cash_handover.receive",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   cash_handover: [
// // //     {
// // //       key: "cash_handover.receive",
// // //       label: "Confirm cash received from another branch (cash handover)",
// // //     },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //     "cash_handover.receive",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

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
// //   devices: [
// //     { key: "devices.view", label: "View floor & devices" },
// //     {
// //       key: "devices.manage",
// //       label: "Edit devices (price, VIP price, status, stock, theme, reboot)",
// //     },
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
// //     {
// //       key: "redemption.manage_prizes",
// //       label: "Add / edit prizes (name, category, price, stock) and categories",
// //     },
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
// //   expenses: [
// //     { key: "expenses.view", label: "View expenses" },
// //     { key: "expenses.create", label: "Record expenses" },
// //     { key: "expenses.edit", label: "Edit recorded expenses" },
// //   ],
// //   reports: [
// //     { key: "reports.view", label: "View reports" },
// //     {
// //       key: "reports.export",
// //       label:
// //         "Download / print reports (PDF, Excel, print) in Reports, EOD, Cash Drawer",
// //     },
// //   ],
// //   invoices: [
// //     { key: "invoices.view", label: "View invoices" },
// //     { key: "invoices.create", label: "Create invoices" },
// //     { key: "invoices.cancel", label: "Cancel invoices" },
// //     // NEW - opt-in. Editing an already-ISSUED invoice (same invoice number,
// //     // change is written to the audit log). Drafts only need invoices.create.
// //     {
// //       key: "invoices.edit",
// //       label: "Edit issued invoices (keeps the invoice number, logged)",
// //     },
// //     // NEW - opt-in. Without it a Store Manager sees/handles only their own
// //     // branch's invoices (and the ones they created).
// //     {
// //       key: "invoices.view_all",
// //       label: "See & manage invoices of other branches",
// //     },
// //   ],
// //   eod: [
// //     { key: "eod.run", label: "Run end-of-day close" },
// //     { key: "eod.view", label: "View past EOD reports" },
// //   ],
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// //     {
// //       key: "cards.manage",
// //       label: "Block, unblock, archive, decommission or merge cards",
// //     },
// //   ],
// //   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
// //   // default; the Owner can untick them per role.
// //   cash_drawer: [
// //     {
// //       key: "cash_drawer.view",
// //       label: "View cash drawer, balances and reports",
// //     },
// //     {
// //       key: "cash_drawer.manage",
// //       label: "Set up the drawer, move cash to petty cash, close the day",
// //     },
// //     // NEW - opt-in (off by default). Lets a Store Manager add cash to their
// //     // own branch's drawer (with a reason + confirmation). Removing cash
// //     // always stays Super-Admin-only.
// //     {
// //       key: "cash_drawer.add_cash",
// //       label: "Add cash to the drawer (own branch, with a reason)",
// //     },
// //   ],
// //   cash_handover: [
// //     {
// //       key: "cash_handover.receive",
// //       label: "Confirm cash received from another branch (cash handover)",
// //     },
// //   ],
// //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // };

// // /**
// //  * Permission keys that used to be in the catalog but were switches for things
// //  * that do not exist (or are Super-Admin-only by design): cash shifts, expense
// //  * approval, branches.*, branding.edit. They are never granted again; any saved
// //  * rows are ignored and cleaned up by the 20261208 migration.
// //  */
// // export const RETIRED_PERMISSION_KEYS: ReadonlySet<string> = new Set([
// //   "cash_shifts.open",
// //   "cash_shifts.close",
// //   "cash_shifts.view_all",
// //   "expenses.approve",
// //   "branches.view",
// //   "branches.create",
// //   "branches.edit",
// //   "branding.edit",
// // ]);

// // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // export const ROLES = [
// //   { key: "tenant_super_admin", label: "Super Admin" },
// //   { key: "location_admin", label: "Store Manager" },
// //   { key: "cashier", label: "Cashier" },
// // ];

// // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// //   location_admin: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "customers.delete",
// //     "staff.view",
// //     "staff.create",
// //     "staff.edit",
// //     "staff.deactivate",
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
// //     "expenses.view",
// //     "expenses.create",
// //     "expenses.edit",
// //     "cash_drawer.view",
// //     "cash_drawer.manage",
// //     "reports.view",
// //     "reports.export",
// //     "eod.run",
// //     "eod.view",
// //     "settings.edit",
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //     "cards.manage",
// //     "cash_handover.receive",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "reports.view",
// //     "reports.export",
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

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   cash_handover: [
// // //     {
// // //       key: "cash_handover.receive",
// // //       label: "Confirm cash received from another branch (cash handover)",
// // //     },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //     "cash_handover.receive",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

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
// //     { key: "expenses.edit", label: "Edit recorded expenses" },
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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// //     {
// //       key: "cards.manage",
// //       label: "Block, unblock, archive, decommission or merge cards",
// //     },
// //   ],
// //   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
// //   // default; the Owner can untick them per role.
// //   cash_drawer: [
// //     {
// //       key: "cash_drawer.view",
// //       label: "View cash drawer, balances and reports",
// //     },
// //     {
// //       key: "cash_drawer.manage",
// //       label: "Set up the drawer, move cash to petty cash, close the day",
// //     },
// //   ],
// //   cash_handover: [
// //     {
// //       key: "cash_handover.receive",
// //       label: "Confirm cash received from another branch (cash handover)",
// //     },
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

// // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// //   location_admin: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "customers.delete",
// //     "staff.view",
// //     "staff.create",
// //     "staff.edit",
// //     "staff.deactivate",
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
// //     "expenses.edit",
// //     "cash_drawer.view",
// //     "cash_drawer.manage",
// //     "reports.view",
// //     "eod.run",
// //     "eod.view",
// //     "settings.edit",
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //     "cards.manage",
// //     "cash_handover.receive",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// //   ],
// //   cash_handover: [
// //     {
// //       key: "cash_handover.receive",
// //       label: "Confirm cash received from another branch (cash handover)",
// //     },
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
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //     "cash_handover.receive",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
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
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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
//   devices: [
//     { key: "devices.view", label: "View floor & devices" },
//     {
//       key: "devices.manage",
//       label: "Edit devices (price, VIP price, status, stock, theme, reboot)",
//     },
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
//     {
//       key: "redemption.manage_prizes",
//       label: "Add / edit prizes (name, category, price, stock) and categories",
//     },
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
//   expenses: [
//     { key: "expenses.view", label: "View expenses" },
//     { key: "expenses.create", label: "Record expenses" },
//     { key: "expenses.edit", label: "Edit recorded expenses" },
//   ],
//   reports: [
//     { key: "reports.view", label: "View reports" },
//     {
//       key: "reports.export",
//       label:
//         "Download / print reports (PDF, Excel, print) in Reports, EOD, Cash Drawer",
//     },
//   ],
//   invoices: [
//     { key: "invoices.view", label: "View invoices" },
//     { key: "invoices.create", label: "Create invoices" },
//     { key: "invoices.cancel", label: "Cancel invoices" },
//     // NEW - opt-in. Editing an already-ISSUED invoice (same invoice number,
//     // change is written to the audit log). Drafts only need invoices.create.
//     {
//       key: "invoices.edit",
//       label: "Edit issued invoices (keeps the invoice number, logged)",
//     },
//     // NEW - opt-in. Without it a Store Manager sees/handles only their own
//     // branch's invoices (and the ones they created).
//     {
//       key: "invoices.view_all",
//       label: "See & manage invoices of other branches",
//     },
//   ],
//   eod: [
//     { key: "eod.run", label: "Run end-of-day close" },
//     { key: "eod.view", label: "View past EOD reports" },
//   ],
//   // NEW - money-safety switches. A Store Manager keeps all of these by
//   // default (nothing changes until the Super Admin untick one).
//   reversals: [
//     {
//       key: "reversals.money",
//       label: "Reverse recharges & money sales (give money back)",
//     },
//     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
//   ],
//   cards: [
//     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
//     {
//       key: "cards.manage",
//       label: "Block, unblock, archive, decommission or merge cards",
//     },
//   ],
//   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
//   // default; the Owner can untick them per role.
//   cash_drawer: [
//     {
//       key: "cash_drawer.view",
//       label: "View cash drawer, balances and reports",
//     },
//     {
//       key: "cash_drawer.manage",
//       label: "Set up the drawer, move cash to petty cash, close the day",
//     },
//     // NEW - opt-in (off by default). Lets a Store Manager add cash to their
//     // own branch's drawer (with a reason + confirmation). Removing cash
//     // always stays Super-Admin-only.
//     {
//       key: "cash_drawer.add_cash",
//       label: "Add cash to the drawer (own branch, with a reason)",
//     },
//   ],
//   cash_handover: [
//     {
//       key: "cash_handover.receive",
//       label: "Confirm cash received from another branch (cash handover)",
//     },
//   ],
//   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
//   support: [
//     { key: "support.create", label: "Raise support tickets and reply to them" },
//     {
//       key: "support.view_all",
//       label: "See all support tickets of their branch (not only their own)",
//     },
//   ],
//   live_access: [
//     {
//       key: "liveaccess.approve",
//       label: "Approve or stop a live-access request from GameOn support",
//     },
//   ],
// };

// /**
//  * Permission keys that used to be in the catalog but were switches for things
//  * that do not exist (or are Super-Admin-only by design): cash shifts, expense
//  * approval, branches.*, branding.edit. They are never granted again; any saved
//  * rows are ignored and cleaned up by the 20261208 migration.
//  */
// export const RETIRED_PERMISSION_KEYS: ReadonlySet<string> = new Set([
//   "cash_shifts.open",
//   "cash_shifts.close",
//   "cash_shifts.view_all",
//   "expenses.approve",
//   "branches.view",
//   "branches.create",
//   "branches.edit",
//   "branding.edit",
// ]);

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
//     "staff.deactivate",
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
//     "expenses.view",
//     "expenses.create",
//     "expenses.edit",
//     "cash_drawer.view",
//     "cash_drawer.manage",
//     "reports.view",
//     "reports.export",
//     "eod.run",
//     "eod.view",
//     "settings.edit",
//     "reversals.money",
//     "reversals.game",
//     "cards.reset",
//     "cards.manage",
//     "cash_handover.receive",
//     "support.create",
//     "support.view_all",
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
//     "reports.view",
//     "reports.export",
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

// // // // // export const PERMISSION_CATALOG: Record<
// // // // //   string,
// // // // //   { key: string; label: string }[]
// // // // // > = {
// // // // //   customers: [
// // // // //     { key: "customers.view", label: "View customers" },
// // // // //     { key: "customers.create", label: "Register new customers" },
// // // // //     { key: "customers.edit", label: "Edit customer details" },
// // // // //     { key: "customers.delete", label: "Delete customer records" },
// // // // //   ],
// // // // //   staff: [
// // // // //     { key: "staff.view", label: "View staff list" },
// // // // //     { key: "staff.create", label: "Add staff members" },
// // // // //     { key: "staff.edit", label: "Edit staff details" },
// // // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // // //   ],
// // // // //   branches: [
// // // // //     { key: "branches.view", label: "View branches" },
// // // // //     { key: "branches.create", label: "Create new branches" },
// // // // //     { key: "branches.edit", label: "Edit branch details" },
// // // // //   ],
// // // // //   devices: [
// // // // //     { key: "devices.view", label: "View floor & devices" },
// // // // //     { key: "devices.manage", label: "Manage device status" },
// // // // //   ],
// // // // //   packages: [
// // // // //     { key: "packages.view", label: "View packages" },
// // // // //     { key: "packages.create", label: "Create packages" },
// // // // //     { key: "packages.edit", label: "Edit packages" },
// // // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // // //   ],
// // // // //   bookings: [
// // // // //     { key: "bookings.view", label: "View bookings" },
// // // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // // //   ],
// // // // //   redemption: [
// // // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // // //   ],
// // // // //   inventory: [
// // // // //     { key: "inventory.view", label: "View inventory" },
// // // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // // //   ],
// // // // //   coupons: [
// // // // //     { key: "coupons.view", label: "View coupons" },
// // // // //     { key: "coupons.create", label: "Create coupons" },
// // // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // // //   ],
// // // // //   cash_shifts: [
// // // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // // //   ],
// // // // //   expenses: [
// // // // //     { key: "expenses.view", label: "View expenses" },
// // // // //     { key: "expenses.create", label: "Record expenses" },
// // // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // // //   ],
// // // // //   reports: [
// // // // //     { key: "reports.view", label: "View reports" },
// // // // //     { key: "reports.export", label: "Export report data" },
// // // // //   ],
// // // // //   invoices: [
// // // // //     { key: "invoices.view", label: "View invoices" },
// // // // //     { key: "invoices.create", label: "Create invoices" },
// // // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // // //   ],
// // // // //   eod: [
// // // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // // //     { key: "eod.view", label: "View past EOD reports" },
// // // // //   ],
// // // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // // //   // default (nothing changes until the Super Admin untick one).
// // // // //   reversals: [
// // // // //     {
// // // // //       key: "reversals.money",
// // // // //       label: "Reverse recharges & money sales (give money back)",
// // // // //     },
// // // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // // //   ],
// // // // //   cards: [
// // // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // // //   ],
// // // // //   branding: [
// // // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // // //   ],
// // // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // // };

// // // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // // export const ROLES = [
// // // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // // //   { key: "location_admin", label: "Store Manager" },
// // // // //   { key: "cashier", label: "Cashier" },
// // // // // ];

// // // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // // //   location_admin: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "customers.delete",
// // // // //     "staff.view",
// // // // //     "staff.create",
// // // // //     "staff.edit",
// // // // //     "devices.view",
// // // // //     "devices.manage",
// // // // //     "packages.view",
// // // // //     "packages.create",
// // // // //     "packages.edit",
// // // // //     "packages.deactivate",
// // // // //     "bookings.view",
// // // // //     "bookings.confirm",
// // // // //     "bookings.cancel",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "redemption.manage_prizes",
// // // // //     "inventory.view",
// // // // //     "inventory.adjust_stock",
// // // // //     "inventory.manage_items",
// // // // //     "coupons.view",
// // // // //     "coupons.create",
// // // // //     "coupons.edit",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "cash_shifts.view_all",
// // // // //     "expenses.view",
// // // // //     "expenses.create",
// // // // //     "reports.view",
// // // // //     "eod.run",
// // // // //     "eod.view",
// // // // //     "settings.edit",
// // // // //     "reversals.money",
// // // // //     "reversals.game",
// // // // //     "cards.reset",
// // // // //   ],
// // // // //   cashier: [
// // // // //     "customers.view",
// // // // //     "customers.create",
// // // // //     "customers.edit",
// // // // //     "devices.view",
// // // // //     "packages.view",
// // // // //     "redemption.redeem",
// // // // //     "redemption.view_prizes",
// // // // //     "inventory.view",
// // // // //     "coupons.view",
// // // // //     "cash_shifts.open",
// // // // //     "cash_shifts.close",
// // // // //     "reports.view",
// // // // //     "bookings.view",
// // // // //   ],
// // // // // };

// // // // // export function allPermissionKeys(): Set<string> {
// // // // //   return new Set(
// // // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // // //       perms.map((p) => p.key),
// // // // //     ),
// // // // //   );
// // // // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   cash_handover: [
// // // //     {
// // // //       key: "cash_handover.receive",
// // // //       label: "Confirm cash received from another branch (cash handover)",
// // // //     },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //     "cash_handover.receive",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.edit", label: "Edit recorded expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //     {
// // //       key: "cards.manage",
// // //       label: "Block, unblock, archive, decommission or merge cards",
// // //     },
// // //   ],
// // //   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
// // //   // default; the Owner can untick them per role.
// // //   cash_drawer: [
// // //     {
// // //       key: "cash_drawer.view",
// // //       label: "View cash drawer, balances and reports",
// // //     },
// // //     {
// // //       key: "cash_drawer.manage",
// // //       label: "Set up the drawer, move cash to petty cash, close the day",
// // //     },
// // //   ],
// // //   cash_handover: [
// // //     {
// // //       key: "cash_handover.receive",
// // //       label: "Confirm cash received from another branch (cash handover)",
// // //     },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "staff.deactivate",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "expenses.edit",
// // //     "cash_drawer.view",
// // //     "cash_drawer.manage",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //     "cards.manage",
// // //     "cash_handover.receive",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   cash_handover: [
// // //     {
// // //       key: "cash_handover.receive",
// // //       label: "Confirm cash received from another branch (cash handover)",
// // //     },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //     "cash_handover.receive",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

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
// //     {
// //       key: "devices.manage",
// //       label: "Edit devices (price, VIP price, status, stock, theme, reboot)",
// //     },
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
// //     {
// //       key: "redemption.manage_prizes",
// //       label: "Add / edit prizes (name, category, price, stock) and categories",
// //     },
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
// //     { key: "expenses.edit", label: "Edit recorded expenses" },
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
// //     // NEW - opt-in. Editing an already-ISSUED invoice (same invoice number,
// //     // change is written to the audit log). Drafts only need invoices.create.
// //     {
// //       key: "invoices.edit",
// //       label: "Edit issued invoices (keeps the invoice number, logged)",
// //     },
// //     // NEW - opt-in. Without it a Store Manager sees/handles only their own
// //     // branch's invoices (and the ones they created).
// //     {
// //       key: "invoices.view_all",
// //       label: "See & manage invoices of other branches",
// //     },
// //   ],
// //   eod: [
// //     { key: "eod.run", label: "Run end-of-day close" },
// //     { key: "eod.view", label: "View past EOD reports" },
// //   ],
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// //     {
// //       key: "cards.manage",
// //       label: "Block, unblock, archive, decommission or merge cards",
// //     },
// //   ],
// //   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
// //   // default; the Owner can untick them per role.
// //   cash_drawer: [
// //     {
// //       key: "cash_drawer.view",
// //       label: "View cash drawer, balances and reports",
// //     },
// //     {
// //       key: "cash_drawer.manage",
// //       label: "Set up the drawer, move cash to petty cash, close the day",
// //     },
// //     // NEW - opt-in (off by default). Lets a Store Manager add cash to their
// //     // own branch's drawer (with a reason + confirmation). Removing cash
// //     // always stays Super-Admin-only.
// //     {
// //       key: "cash_drawer.add_cash",
// //       label: "Add cash to the drawer (own branch, with a reason)",
// //     },
// //   ],
// //   cash_handover: [
// //     {
// //       key: "cash_handover.receive",
// //       label: "Confirm cash received from another branch (cash handover)",
// //     },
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

// // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// //   location_admin: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "customers.delete",
// //     "staff.view",
// //     "staff.create",
// //     "staff.edit",
// //     "staff.deactivate",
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
// //     "expenses.edit",
// //     "cash_drawer.view",
// //     "cash_drawer.manage",
// //     "reports.view",
// //     "eod.run",
// //     "eod.view",
// //     "settings.edit",
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //     "cards.manage",
// //     "cash_handover.receive",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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

// // // // export const PERMISSION_CATALOG: Record<
// // // //   string,
// // // //   { key: string; label: string }[]
// // // // > = {
// // // //   customers: [
// // // //     { key: "customers.view", label: "View customers" },
// // // //     { key: "customers.create", label: "Register new customers" },
// // // //     { key: "customers.edit", label: "Edit customer details" },
// // // //     { key: "customers.delete", label: "Delete customer records" },
// // // //   ],
// // // //   staff: [
// // // //     { key: "staff.view", label: "View staff list" },
// // // //     { key: "staff.create", label: "Add staff members" },
// // // //     { key: "staff.edit", label: "Edit staff details" },
// // // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // // //   ],
// // // //   branches: [
// // // //     { key: "branches.view", label: "View branches" },
// // // //     { key: "branches.create", label: "Create new branches" },
// // // //     { key: "branches.edit", label: "Edit branch details" },
// // // //   ],
// // // //   devices: [
// // // //     { key: "devices.view", label: "View floor & devices" },
// // // //     { key: "devices.manage", label: "Manage device status" },
// // // //   ],
// // // //   packages: [
// // // //     { key: "packages.view", label: "View packages" },
// // // //     { key: "packages.create", label: "Create packages" },
// // // //     { key: "packages.edit", label: "Edit packages" },
// // // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // // //   ],
// // // //   bookings: [
// // // //     { key: "bookings.view", label: "View bookings" },
// // // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // // //   ],
// // // //   redemption: [
// // // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // // //   ],
// // // //   inventory: [
// // // //     { key: "inventory.view", label: "View inventory" },
// // // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // // //   ],
// // // //   coupons: [
// // // //     { key: "coupons.view", label: "View coupons" },
// // // //     { key: "coupons.create", label: "Create coupons" },
// // // //     { key: "coupons.edit", label: "Edit coupons" },
// // // //   ],
// // // //   cash_shifts: [
// // // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // // //   ],
// // // //   expenses: [
// // // //     { key: "expenses.view", label: "View expenses" },
// // // //     { key: "expenses.create", label: "Record expenses" },
// // // //     { key: "expenses.approve", label: "Approve expenses" },
// // // //   ],
// // // //   reports: [
// // // //     { key: "reports.view", label: "View reports" },
// // // //     { key: "reports.export", label: "Export report data" },
// // // //   ],
// // // //   invoices: [
// // // //     { key: "invoices.view", label: "View invoices" },
// // // //     { key: "invoices.create", label: "Create invoices" },
// // // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // // //   ],
// // // //   eod: [
// // // //     { key: "eod.run", label: "Run end-of-day close" },
// // // //     { key: "eod.view", label: "View past EOD reports" },
// // // //   ],
// // // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // // //   // default (nothing changes until the Super Admin untick one).
// // // //   reversals: [
// // // //     {
// // // //       key: "reversals.money",
// // // //       label: "Reverse recharges & money sales (give money back)",
// // // //     },
// // // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // // //   ],
// // // //   cards: [
// // // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // // //   ],
// // // //   branding: [
// // // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // // //   ],
// // // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // // };

// // // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // // export const ROLES = [
// // // //   { key: "tenant_super_admin", label: "Super Admin" },
// // // //   { key: "location_admin", label: "Store Manager" },
// // // //   { key: "cashier", label: "Cashier" },
// // // // ];

// // // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // // //   location_admin: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "customers.delete",
// // // //     "staff.view",
// // // //     "staff.create",
// // // //     "staff.edit",
// // // //     "devices.view",
// // // //     "devices.manage",
// // // //     "packages.view",
// // // //     "packages.create",
// // // //     "packages.edit",
// // // //     "packages.deactivate",
// // // //     "bookings.view",
// // // //     "bookings.confirm",
// // // //     "bookings.cancel",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "redemption.manage_prizes",
// // // //     "inventory.view",
// // // //     "inventory.adjust_stock",
// // // //     "inventory.manage_items",
// // // //     "coupons.view",
// // // //     "coupons.create",
// // // //     "coupons.edit",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "cash_shifts.view_all",
// // // //     "expenses.view",
// // // //     "expenses.create",
// // // //     "reports.view",
// // // //     "eod.run",
// // // //     "eod.view",
// // // //     "settings.edit",
// // // //     "reversals.money",
// // // //     "reversals.game",
// // // //     "cards.reset",
// // // //   ],
// // // //   cashier: [
// // // //     "customers.view",
// // // //     "customers.create",
// // // //     "customers.edit",
// // // //     "devices.view",
// // // //     "packages.view",
// // // //     "redemption.redeem",
// // // //     "redemption.view_prizes",
// // // //     "inventory.view",
// // // //     "coupons.view",
// // // //     "cash_shifts.open",
// // // //     "cash_shifts.close",
// // // //     "reports.view",
// // // //     "bookings.view",
// // // //   ],
// // // // };

// // // // export function allPermissionKeys(): Set<string> {
// // // //   return new Set(
// // // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // // //       perms.map((p) => p.key),
// // // //     ),
// // // //   );
// // // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   cash_handover: [
// // //     {
// // //       key: "cash_handover.receive",
// // //       label: "Confirm cash received from another branch (cash handover)",
// // //     },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //     "cash_handover.receive",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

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
// //     { key: "expenses.edit", label: "Edit recorded expenses" },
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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// //     {
// //       key: "cards.manage",
// //       label: "Block, unblock, archive, decommission or merge cards",
// //     },
// //   ],
// //   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
// //   // default; the Owner can untick them per role.
// //   cash_drawer: [
// //     {
// //       key: "cash_drawer.view",
// //       label: "View cash drawer, balances and reports",
// //     },
// //     {
// //       key: "cash_drawer.manage",
// //       label: "Set up the drawer, move cash to petty cash, close the day",
// //     },
// //   ],
// //   cash_handover: [
// //     {
// //       key: "cash_handover.receive",
// //       label: "Confirm cash received from another branch (cash handover)",
// //     },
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

// // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// //   location_admin: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "customers.delete",
// //     "staff.view",
// //     "staff.create",
// //     "staff.edit",
// //     "staff.deactivate",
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
// //     "expenses.edit",
// //     "cash_drawer.view",
// //     "cash_drawer.manage",
// //     "reports.view",
// //     "eod.run",
// //     "eod.view",
// //     "settings.edit",
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //     "cards.manage",
// //     "cash_handover.receive",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// //   ],
// //   cash_handover: [
// //     {
// //       key: "cash_handover.receive",
// //       label: "Confirm cash received from another branch (cash handover)",
// //     },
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
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //     "cash_handover.receive",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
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
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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
//   devices: [
//     { key: "devices.view", label: "View floor & devices" },
//     {
//       key: "devices.manage",
//       label: "Edit devices (price, VIP price, status, stock, theme, reboot)",
//     },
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
//     {
//       key: "redemption.manage_prizes",
//       label: "Add / edit prizes (name, category, price, stock) and categories",
//     },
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
//   expenses: [
//     { key: "expenses.view", label: "View expenses" },
//     { key: "expenses.create", label: "Record expenses" },
//     { key: "expenses.edit", label: "Edit recorded expenses" },
//   ],
//   reports: [
//     { key: "reports.view", label: "View reports" },
//     {
//       key: "reports.export",
//       label:
//         "Download / print reports (PDF, Excel, print) in Reports, EOD, Cash Drawer",
//     },
//   ],
//   invoices: [
//     { key: "invoices.view", label: "View invoices" },
//     { key: "invoices.create", label: "Create invoices" },
//     { key: "invoices.cancel", label: "Cancel invoices" },
//     // NEW - opt-in. Editing an already-ISSUED invoice (same invoice number,
//     // change is written to the audit log). Drafts only need invoices.create.
//     {
//       key: "invoices.edit",
//       label: "Edit issued invoices (keeps the invoice number, logged)",
//     },
//     // NEW - opt-in. Without it a Store Manager sees/handles only their own
//     // branch's invoices (and the ones they created).
//     {
//       key: "invoices.view_all",
//       label: "See & manage invoices of other branches",
//     },
//   ],
//   eod: [
//     { key: "eod.run", label: "Run end-of-day close" },
//     { key: "eod.view", label: "View past EOD reports" },
//   ],
//   // NEW - money-safety switches. A Store Manager keeps all of these by
//   // default (nothing changes until the Super Admin untick one).
//   reversals: [
//     {
//       key: "reversals.money",
//       label: "Reverse recharges & money sales (give money back)",
//     },
//     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
//   ],
//   cards: [
//     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
//     {
//       key: "cards.manage",
//       label: "Block, unblock, archive, decommission or merge cards",
//     },
//   ],
//   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
//   // default; the Owner can untick them per role.
//   cash_drawer: [
//     {
//       key: "cash_drawer.view",
//       label: "View cash drawer, balances and reports",
//     },
//     {
//       key: "cash_drawer.manage",
//       label: "Set up the drawer, move cash to petty cash, close the day",
//     },
//     // NEW - opt-in (off by default). Lets a Store Manager add cash to their
//     // own branch's drawer (with a reason + confirmation). Removing cash
//     // always stays Super-Admin-only.
//     {
//       key: "cash_drawer.add_cash",
//       label: "Add cash to the drawer (own branch, with a reason)",
//     },
//   ],
//   cash_handover: [
//     {
//       key: "cash_handover.receive",
//       label: "Confirm cash received from another branch (cash handover)",
//     },
//   ],
//   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// };

// /**
//  * Permission keys that used to be in the catalog but were switches for things
//  * that do not exist (or are Super-Admin-only by design): cash shifts, expense
//  * approval, branches.*, branding.edit. They are never granted again; any saved
//  * rows are ignored and cleaned up by the 20261208 migration.
//  */
// export const RETIRED_PERMISSION_KEYS: ReadonlySet<string> = new Set([
//   "cash_shifts.open",
//   "cash_shifts.close",
//   "cash_shifts.view_all",
//   "expenses.approve",
//   "branches.view",
//   "branches.create",
//   "branches.edit",
//   "branding.edit",
// ]);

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
//     "staff.deactivate",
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
//     "expenses.view",
//     "expenses.create",
//     "expenses.edit",
//     "cash_drawer.view",
//     "cash_drawer.manage",
//     "reports.view",
//     "reports.export",
//     "eod.run",
//     "eod.view",
//     "settings.edit",
//     "reversals.money",
//     "reversals.game",
//     "cards.reset",
//     "cards.manage",
//     "cash_handover.receive",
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
//     "reports.view",
//     "reports.export",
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

// // // export const PERMISSION_CATALOG: Record<
// // //   string,
// // //   { key: string; label: string }[]
// // // > = {
// // //   customers: [
// // //     { key: "customers.view", label: "View customers" },
// // //     { key: "customers.create", label: "Register new customers" },
// // //     { key: "customers.edit", label: "Edit customer details" },
// // //     { key: "customers.delete", label: "Delete customer records" },
// // //   ],
// // //   staff: [
// // //     { key: "staff.view", label: "View staff list" },
// // //     { key: "staff.create", label: "Add staff members" },
// // //     { key: "staff.edit", label: "Edit staff details" },
// // //     { key: "staff.deactivate", label: "Deactivate staff accounts" },
// // //   ],
// // //   branches: [
// // //     { key: "branches.view", label: "View branches" },
// // //     { key: "branches.create", label: "Create new branches" },
// // //     { key: "branches.edit", label: "Edit branch details" },
// // //   ],
// // //   devices: [
// // //     { key: "devices.view", label: "View floor & devices" },
// // //     { key: "devices.manage", label: "Manage device status" },
// // //   ],
// // //   packages: [
// // //     { key: "packages.view", label: "View packages" },
// // //     { key: "packages.create", label: "Create packages" },
// // //     { key: "packages.edit", label: "Edit packages" },
// // //     { key: "packages.deactivate", label: "Deactivate packages" },
// // //   ],
// // //   bookings: [
// // //     { key: "bookings.view", label: "View bookings" },
// // //     { key: "bookings.confirm", label: "Confirm party bookings" },
// // //     { key: "bookings.cancel", label: "Cancel bookings" },
// // //   ],
// // //   redemption: [
// // //     { key: "redemption.redeem", label: "Redeem tickets for prizes" },
// // //     { key: "redemption.view_prizes", label: "View prize catalog" },
// // //     { key: "redemption.manage_prizes", label: "Manage prize stock" },
// // //   ],
// // //   inventory: [
// // //     { key: "inventory.view", label: "View inventory" },
// // //     { key: "inventory.adjust_stock", label: "Adjust stock levels" },
// // //     { key: "inventory.manage_items", label: "Add/edit inventory items" },
// // //   ],
// // //   coupons: [
// // //     { key: "coupons.view", label: "View coupons" },
// // //     { key: "coupons.create", label: "Create coupons" },
// // //     { key: "coupons.edit", label: "Edit coupons" },
// // //   ],
// // //   cash_shifts: [
// // //     { key: "cash_shifts.open", label: "Open a cash shift" },
// // //     { key: "cash_shifts.close", label: "Close a cash shift" },
// // //     { key: "cash_shifts.view_all", label: "View all shifts (not just own)" },
// // //   ],
// // //   expenses: [
// // //     { key: "expenses.view", label: "View expenses" },
// // //     { key: "expenses.create", label: "Record expenses" },
// // //     { key: "expenses.approve", label: "Approve expenses" },
// // //   ],
// // //   reports: [
// // //     { key: "reports.view", label: "View reports" },
// // //     { key: "reports.export", label: "Export report data" },
// // //   ],
// // //   invoices: [
// // //     { key: "invoices.view", label: "View invoices" },
// // //     { key: "invoices.create", label: "Create invoices" },
// // //     { key: "invoices.cancel", label: "Cancel invoices" },
// // //   ],
// // //   eod: [
// // //     { key: "eod.run", label: "Run end-of-day close" },
// // //     { key: "eod.view", label: "View past EOD reports" },
// // //   ],
// // //   // NEW - money-safety switches. A Store Manager keeps all of these by
// // //   // default (nothing changes until the Super Admin untick one).
// // //   reversals: [
// // //     {
// // //       key: "reversals.money",
// // //       label: "Reverse recharges & money sales (give money back)",
// // //     },
// // //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// // //   ],
// // //   cards: [
// // //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// // //   ],
// // //   branding: [
// // //     { key: "branding.edit", label: "Edit branding & white-label settings" },
// // //   ],
// // //   settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
// // // };

// // // export const EDITABLE_ROLES = ["location_admin", "cashier"] as const;
// // // export type EditableRole = (typeof EDITABLE_ROLES)[number];

// // // export const ROLES = [
// // //   { key: "tenant_super_admin", label: "Super Admin" },
// // //   { key: "location_admin", label: "Store Manager" },
// // //   { key: "cashier", label: "Cashier" },
// // // ];

// // // export const BASE_PERMISSIONS: Record<EditableRole, string[]> = {
// // //   location_admin: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "customers.delete",
// // //     "staff.view",
// // //     "staff.create",
// // //     "staff.edit",
// // //     "devices.view",
// // //     "devices.manage",
// // //     "packages.view",
// // //     "packages.create",
// // //     "packages.edit",
// // //     "packages.deactivate",
// // //     "bookings.view",
// // //     "bookings.confirm",
// // //     "bookings.cancel",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "redemption.manage_prizes",
// // //     "inventory.view",
// // //     "inventory.adjust_stock",
// // //     "inventory.manage_items",
// // //     "coupons.view",
// // //     "coupons.create",
// // //     "coupons.edit",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "cash_shifts.view_all",
// // //     "expenses.view",
// // //     "expenses.create",
// // //     "reports.view",
// // //     "eod.run",
// // //     "eod.view",
// // //     "settings.edit",
// // //     "reversals.money",
// // //     "reversals.game",
// // //     "cards.reset",
// // //   ],
// // //   cashier: [
// // //     "customers.view",
// // //     "customers.create",
// // //     "customers.edit",
// // //     "devices.view",
// // //     "packages.view",
// // //     "redemption.redeem",
// // //     "redemption.view_prizes",
// // //     "inventory.view",
// // //     "coupons.view",
// // //     "cash_shifts.open",
// // //     "cash_shifts.close",
// // //     "reports.view",
// // //     "bookings.view",
// // //   ],
// // // };

// // // export function allPermissionKeys(): Set<string> {
// // //   return new Set(
// // //     Object.values(PERMISSION_CATALOG).flatMap((perms) =>
// // //       perms.map((p) => p.key),
// // //     ),
// // //   );
// // // }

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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
// //   ],
// //   cash_handover: [
// //     {
// //       key: "cash_handover.receive",
// //       label: "Confirm cash received from another branch (cash handover)",
// //     },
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
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //     "cash_handover.receive",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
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
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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
//     { key: "expenses.edit", label: "Edit recorded expenses" },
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
//   // NEW - money-safety switches. A Store Manager keeps all of these by
//   // default (nothing changes until the Super Admin untick one).
//   reversals: [
//     {
//       key: "reversals.money",
//       label: "Reverse recharges & money sales (give money back)",
//     },
//     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
//   ],
//   cards: [
//     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
//     {
//       key: "cards.manage",
//       label: "Block, unblock, archive, decommission or merge cards",
//     },
//   ],
//   // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
//   // default; the Owner can untick them per role.
//   cash_drawer: [
//     {
//       key: "cash_drawer.view",
//       label: "View cash drawer, balances and reports",
//     },
//     {
//       key: "cash_drawer.manage",
//       label: "Set up the drawer, move cash to petty cash, close the day",
//     },
//   ],
//   cash_handover: [
//     {
//       key: "cash_handover.receive",
//       label: "Confirm cash received from another branch (cash handover)",
//     },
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
//     "staff.deactivate",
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
//     "expenses.edit",
//     "cash_drawer.view",
//     "cash_drawer.manage",
//     "reports.view",
//     "eod.run",
//     "eod.view",
//     "settings.edit",
//     "reversals.money",
//     "reversals.game",
//     "cards.reset",
//     "cards.manage",
//     "cash_handover.receive",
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
// //   // NEW - money-safety switches. A Store Manager keeps all of these by
// //   // default (nothing changes until the Super Admin untick one).
// //   reversals: [
// //     {
// //       key: "reversals.money",
// //       label: "Reverse recharges & money sales (give money back)",
// //     },
// //     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
// //   ],
// //   cards: [
// //     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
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
// //     "reversals.money",
// //     "reversals.game",
// //     "cards.reset",
// //   ],
// //   cashier: [
// //     "customers.view",
// //     "customers.create",
// //     "customers.edit",
// //     "devices.view",
// //     "packages.view",
// //     "redemption.redeem",
// //     "redemption.view_prizes",
// //     "inventory.view",
// //     "coupons.view",
// //     "cash_shifts.open",
// //     "cash_shifts.close",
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
//   // NEW - money-safety switches. A Store Manager keeps all of these by
//   // default (nothing changes until the Super Admin untick one).
//   reversals: [
//     {
//       key: "reversals.money",
//       label: "Reverse recharges & money sales (give money back)",
//     },
//     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
//   ],
//   cards: [
//     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
//   ],
//   cash_handover: [
//     {
//       key: "cash_handover.receive",
//       label: "Confirm cash received from another branch (cash handover)",
//     },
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
//     "reversals.money",
//     "reversals.game",
//     "cards.reset",
//     "cash_handover.receive",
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
//   // NEW - money-safety switches. A Store Manager keeps all of these by
//   // default (nothing changes until the Super Admin untick one).
//   reversals: [
//     {
//       key: "reversals.money",
//       label: "Reverse recharges & money sales (give money back)",
//     },
//     { key: "reversals.game", label: "Reverse a wrong game / play charge" },
//   ],
//   cards: [
//     { key: "cards.reset", label: "Reset / recycle a card (wipes its balance)" },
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
//     "reversals.money",
//     "reversals.game",
//     "cards.reset",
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
  devices: [
    { key: "devices.view", label: "View floor & devices" },
    {
      key: "devices.manage",
      label: "Edit devices (price, VIP price, status, stock, theme, reboot)",
    },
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
    {
      key: "redemption.manage_prizes",
      label: "Add / edit prizes (name, category, price, stock) and categories",
    },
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
  expenses: [
    { key: "expenses.view", label: "View expenses" },
    { key: "expenses.create", label: "Record expenses" },
    { key: "expenses.edit", label: "Edit recorded expenses" },
  ],
  reports: [
    { key: "reports.view", label: "View reports" },
    {
      key: "reports.export",
      label:
        "Download / print reports (PDF, Excel, print) in Reports, EOD, Cash Drawer",
    },
  ],
  invoices: [
    { key: "invoices.view", label: "View invoices" },
    { key: "invoices.create", label: "Create invoices" },
    { key: "invoices.cancel", label: "Cancel invoices" },
    // NEW - opt-in. Editing an already-ISSUED invoice (same invoice number,
    // change is written to the audit log). Drafts only need invoices.create.
    {
      key: "invoices.edit",
      label: "Edit issued invoices (keeps the invoice number, logged)",
    },
    // NEW - opt-in. Without it a Store Manager sees/handles only their own
    // branch's invoices (and the ones they created).
    {
      key: "invoices.view_all",
      label: "See & manage invoices of other branches",
    },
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
    {
      key: "cards.manage",
      label: "Block, unblock, archive, decommission or merge cards",
    },
    {
      key: "cards.refund",
      label:
        "Refund a customer's card balance, and record how a reversed sale was paid back",
    },
  ],
  // Ticket / bonus / main conversion. Off for everyone except the owner until
  // the owner ticks it for a role.
  conversion: [
    {
      key: "conversion.execute",
      label: "Convert tickets, bonus and main balance on a customer's card",
    },
    {
      key: "conversion.configure",
      label: "Set conversion rates for their own branch",
    },
  ],
  // Phase 1B+ - the day-to-day cash drawer. A Store Manager keeps both by
  // default; the Owner can untick them per role.
  cash_drawer: [
    {
      key: "cash_drawer.view",
      label: "View cash drawer, balances and reports",
    },
    {
      key: "cash_drawer.manage",
      label: "Set up the drawer, move cash to petty cash, close the day",
    },
    // NEW - opt-in (off by default). Lets a Store Manager add cash to their
    // own branch's drawer (with a reason + confirmation). Removing cash
    // always stays Super-Admin-only.
    {
      key: "cash_drawer.add_cash",
      label: "Add cash to the drawer (own branch, with a reason)",
    },
  ],
  cash_handover: [
    {
      key: "cash_handover.receive",
      label: "Confirm cash received from another branch (cash handover)",
    },
  ],
  settings: [{ key: "settings.edit", label: "Edit branch/tenant settings" }],
  support: [
    { key: "support.create", label: "Raise support tickets and reply to them" },
    {
      key: "support.view_all",
      label: "See all support tickets of their branch (not only their own)",
    },
  ],
  live_access: [
    {
      key: "liveaccess.approve",
      label: "Approve or stop a live-access request from GameOn support",
    },
  ],
};

/**
 * Permission keys that used to be in the catalog but were switches for things
 * that do not exist (or are Super-Admin-only by design): cash shifts, expense
 * approval, branches.*, branding.edit. They are never granted again; any saved
 * rows are ignored and cleaned up by the 20261208 migration.
 */
export const RETIRED_PERMISSION_KEYS: ReadonlySet<string> = new Set([
  "cash_shifts.open",
  "cash_shifts.close",
  "cash_shifts.view_all",
  "expenses.approve",
  "branches.view",
  "branches.create",
  "branches.edit",
  "branding.edit",
]);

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
    "staff.deactivate",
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
    "expenses.view",
    "expenses.create",
    "expenses.edit",
    "cash_drawer.view",
    "cash_drawer.manage",
    "reports.view",
    "reports.export",
    "eod.run",
    "eod.view",
    "settings.edit",
    "reversals.money",
    "reversals.game",
    "cards.reset",
    "cards.manage",
    "cash_handover.receive",
    "support.create",
    "support.view_all",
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
    "reports.view",
    "reports.export",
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

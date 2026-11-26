// src/utils/usernameScope.ts
//
// Who a username has to be unique among.
//   "global" (default) - the rule the system has always had: one username can
//                        exist only once on the whole platform.
//   "tenant"           - unique inside one company; two companies may both
//                        have a "cashier1". Only flip this to "tenant" AFTER
//                        the old global unique index has been dropped and
//                        every client sends the company code at login.
//
// Platform staff (no tenant) form their own group, so a platform username is
// still unique among platform staff.
export function usernamesAreTenantScoped(): boolean {
  return (process.env.USERNAME_SCOPE || "global").toLowerCase() === "tenant";
}

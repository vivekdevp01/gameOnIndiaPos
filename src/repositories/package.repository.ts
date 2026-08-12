// // import Package from "../db/models/package";
// // import TenantScopedRepository from "./tenant.scoped.repository";

// // class PackageRepository extends TenantScopedRepository<Package> {
// //   constructor() {
// //     super(Package);
// //   }
// //   async findActiveForTenant(tenantId: string) {
// //     return this.findAllForTenant(tenantId, {
// //       where: { status: "active" } as any,
// //     });
// //   }
// // }
// // export default new PackageRepository();

// import Package from "../db/models/package";
// import TenantScopedRepository from "./tenant.scoped.repository";

// class PackageRepository extends TenantScopedRepository<Package> {
//   constructor() {
//     super(Package);
//   }
//   async findActiveForTenant(tenantId: string) {
//     return this.findAllForTenant(tenantId, {
//       where: { status: "active" } as any,
//     });
//   }
//   async findAllIncludingInactive(tenantId: string) {
//     return this.findAllForTenant(tenantId, { order: [["name", "ASC"]] });
//   }
// }
// export default new PackageRepository();

import Package from "../db/models/package";
import User from "../db/models/user";
import TenantScopedRepository from "./tenant.scoped.repository";

class PackageRepository extends TenantScopedRepository<Package> {
  constructor() {
    super(Package);
  }

  // NEW - eager-loads the creator's name for the "who created this"
  // column, same pattern as Expense's creatorName resolution.
  async findAllForTenantWithCreator(tenantId: string, options: any) {
    return this.findAllForTenant(tenantId, {
      ...options,
      include: [{ model: User, as: "creator", attributes: ["id", "name"] }],
    });
  }
}
export default new PackageRepository();

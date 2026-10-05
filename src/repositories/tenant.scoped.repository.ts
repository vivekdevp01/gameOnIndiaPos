// import {
//   Model,
//   CreationAttributes,
//   ModelStatic,
//   WhereOptions,
//   FindOptions,
//   Transaction,
//   LOCK,
// } from "sequelize";

// interface QueryOptions {
//   transaction?: Transaction;
//   lock?: LOCK;
// }

// // T must have a tenantId attribute - enforced at compile time, so you
// // literally cannot extend this for a model that has no tenant_id column
// // at all (e.g. Role). Allows `string | null` on the column itself (User's
// // tenantId is nullable, for platform_admin) - the safety guarantee here
// // comes from every method below requiring a real, non-null tenantId
// // STRING ARGUMENT, not from the underlying column being non-nullable.
// abstract class TenantScopedRepository<
//   T extends Model & { tenantId: string | null },
// > {
//   protected model: ModelStatic<T>;

//   constructor(model: ModelStatic<T>) {
//     this.model = model;
//   }

//   // Every method below takes tenantId as the FIRST required argument.
//   // There is no findById(id) here on purpose - only findByIdForTenant.
//   // A repository built on this class cannot accidentally fetch, update,
//   // or delete a row belonging to a different tenant, because there is
//   // no method signature that allows a query without a tenantId.

//   async findByIdForTenant(
//     tenantId: string,
//     id: string,
//     options: FindOptions<T> & QueryOptions = {},
//   ): Promise<T | null> {
//     const where = { ...(options.where ?? {}), id, tenantId };
//     return this.model.findOne({
//       ...options,
//       where: where as unknown as WhereOptions<T>,
//     });
//   }

//   async findOneForTenant(
//     tenantId: string,
//     where: WhereOptions<T>,
//     options: FindOptions<T> & QueryOptions = {},
//   ): Promise<T | null> {
//     const mergedWhere = { ...(where as unknown as object), tenantId };
//     return this.model.findOne({
//       ...options,
//       where: mergedWhere as unknown as WhereOptions<T>,
//     });
//   }

//   async findAllForTenant(
//     tenantId: string,
//     options: FindOptions<T> & QueryOptions = {},
//   ): Promise<T[]> {
//     const where = { ...(options.where ?? {}), tenantId };
//     return this.model.findAll({
//       ...options,
//       where: where as unknown as WhereOptions<T>,
//     });
//   }

//   // Paginated variant of findAllForTenant - returns both the page of rows
//   // AND the total count matching the filter, in one query. Without this,
//   // every list endpoint either returns everything unbounded (fine at 20
//   // users, not fine at 2000 customers) or has to run two separate queries
//   // by hand every time it needs a total for a "Page 1 of 12" UI.
//   async findAndCountForTenant(
//     tenantId: string,
//     options: FindOptions<T> & QueryOptions = {},
//   ): Promise<{ rows: T[]; count: number }> {
//     const where = { ...(options.where ?? {}), tenantId };
//     return this.model.findAndCountAll({
//       ...options,
//       where: where as unknown as WhereOptions<T>,
//     });
//   }

//   async countForTenant(
//     tenantId: string,
//     where: WhereOptions<T> = {} as WhereOptions<T>,
//   ): Promise<number> {
//     const mergedWhere = { ...(where as unknown as object), tenantId };
//     return this.model.count({
//       where: mergedWhere as unknown as WhereOptions<T>,
//     });
//   }

//   async existsForTenant(
//     tenantId: string,
//     where: WhereOptions<T>,
//   ): Promise<boolean> {
//     const mergedWhere = { ...(where as unknown as object), tenantId };
//     const record = await this.model.findOne({
//       where: mergedWhere as unknown as WhereOptions<T>,
//       attributes: ["id"] as any,
//     });
//     return record !== null;
//   }

//   // tenantId is injected here, not accepted from the caller's data payload -
//   // this is what stops a client from passing a different tenantId in the
//   // request body to write into someone else's tenant.
//   async createForTenant(
//     tenantId: string,
//     data: Omit<CreationAttributes<T>, "tenantId">,
//     options: QueryOptions = {},
//   ): Promise<T> {
//     const payload = { ...(data as unknown as object), tenantId };
//     return this.model.create(
//       payload as unknown as CreationAttributes<T>,
//       options,
//     );
//   }

//   async updateForTenant(
//     tenantId: string,
//     id: string,
//     data: Partial<T>,
//     options: QueryOptions = {},
//   ): Promise<T> {
//     console.log("[updateForTenant] ENTERED", {
//       model: this.model.name,
//       tenantId,
//       id,
//     });
//     const record = await this.findByIdForTenant(tenantId, id, {
//       transaction: options.transaction,
//       lock: options.lock,
//     });
//     if (!record) {
//       throw new Error(
//         `${this.model.name} with id ${id} not found for this tenant`,
//       );
//     }
//     record.set(data);
//     await record.save({ transaction: options.transaction });
//     return record;
//   }

//   async deleteForTenant(
//     tenantId: string,
//     id: string,
//     options: QueryOptions = {},
//   ): Promise<void> {
//     const where = { id, tenantId };
//     const deletedCount = await this.model.destroy({
//       where: where as unknown as WhereOptions<T>,
//       transaction: options.transaction,
//     });
//     if (deletedCount === 0) {
//       throw new Error(
//         `${this.model.name} with id ${id} not found for this tenant, nothing deleted`,
//       );
//     }
//   }

//   async restoreForTenant(tenantId: string, id: string): Promise<void> {
//     const where = { id, tenantId };
//     await (this.model as any).restore({ where });
//   }
// }

// export default TenantScopedRepository;
import {
  Model,
  CreationAttributes,
  ModelStatic,
  WhereOptions,
  FindOptions,
  Transaction,
  LOCK,
} from "sequelize";

interface QueryOptions {
  transaction?: Transaction;
  lock?: LOCK;
}

// T must have a tenantId attribute - enforced at compile time, so you
// literally cannot extend this for a model that has no tenant_id column
// at all (e.g. Role). Allows `string | null` on the column itself (User's
// tenantId is nullable, for platform_admin) - the safety guarantee here
// comes from every method below requiring a real, non-null tenantId
// STRING ARGUMENT, not from the underlying column being non-nullable.
abstract class TenantScopedRepository<
  T extends Model & { tenantId: string | null },
> {
  protected model: ModelStatic<T>;

  constructor(model: ModelStatic<T>) {
    this.model = model;
  }

  // Every method below takes tenantId as the FIRST required argument.
  // There is no findById(id) here on purpose - only findByIdForTenant.
  // A repository built on this class cannot accidentally fetch, update,
  // or delete a row belonging to a different tenant, because there is
  // no method signature that allows a query without a tenantId.

  async findByIdForTenant(
    tenantId: string,
    id: string,
    options: FindOptions<T> & QueryOptions = {},
  ): Promise<T | null> {
    const where = { ...(options.where ?? {}), id, tenantId };
    return this.model.findOne({
      ...options,
      where: where as unknown as WhereOptions<T>,
    });
  }

  async findOneForTenant(
    tenantId: string,
    where: WhereOptions<T>,
    options: FindOptions<T> & QueryOptions = {},
  ): Promise<T | null> {
    const mergedWhere = { ...(where as unknown as object), tenantId };
    return this.model.findOne({
      ...options,
      where: mergedWhere as unknown as WhereOptions<T>,
    });
  }

  async findAllForTenant(
    tenantId: string,
    options: FindOptions<T> & QueryOptions = {},
  ): Promise<T[]> {
    const where = { ...(options.where ?? {}), tenantId };
    return this.model.findAll({
      ...options,
      where: where as unknown as WhereOptions<T>,
    });
  }

  // Paginated variant of findAllForTenant - returns both the page of rows
  // AND the total count matching the filter, in one query. Without this,
  // every list endpoint either returns everything unbounded (fine at 20
  // users, not fine at 2000 customers) or has to run two separate queries
  // by hand every time it needs a total for a "Page 1 of 12" UI.
  async findAndCountForTenant(
    tenantId: string,
    options: FindOptions<T> & QueryOptions = {},
  ): Promise<{ rows: T[]; count: number }> {
    const where = { ...(options.where ?? {}), tenantId };
    return this.model.findAndCountAll({
      ...options,
      where: where as unknown as WhereOptions<T>,
    });
  }

  // NEW (Phase A) - options is additive and optional, so every
  // existing call site (none of which passes a third argument) keeps
  // working exactly as before. Needed so a count can run on the SAME
  // connection as a transaction that's holding a lock elsewhere (see
  // coupon.service.ts's per-customer-limit check, which runs while
  // the coupon row itself is locked).
  async countForTenant(
    tenantId: string,
    where: WhereOptions<T> = {} as WhereOptions<T>,
    options: QueryOptions = {},
  ): Promise<number> {
    const mergedWhere = { ...(where as unknown as object), tenantId };
    return this.model.count({
      where: mergedWhere as unknown as WhereOptions<T>,
      transaction: options.transaction,
    });
  }

  async existsForTenant(
    tenantId: string,
    where: WhereOptions<T>,
  ): Promise<boolean> {
    const mergedWhere = { ...(where as unknown as object), tenantId };
    const record = await this.model.findOne({
      where: mergedWhere as unknown as WhereOptions<T>,
      attributes: ["id"] as any,
    });
    return record !== null;
  }

  // tenantId is injected here, not accepted from the caller's data payload -
  // this is what stops a client from passing a different tenantId in the
  // request body to write into someone else's tenant.
  async createForTenant(
    tenantId: string,
    data: Omit<CreationAttributes<T>, "tenantId">,
    options: QueryOptions = {},
  ): Promise<T> {
    const payload = { ...(data as unknown as object), tenantId };
    return this.model.create(
      payload as unknown as CreationAttributes<T>,
      options,
    );
  }

  async updateForTenant(
    tenantId: string,
    id: string,
    data: Partial<T>,
    options: QueryOptions = {},
  ): Promise<T> {
    console.log("[updateForTenant] ENTERED", {
      model: this.model.name,
      tenantId,
      id,
    });
    const record = await this.findByIdForTenant(tenantId, id, {
      transaction: options.transaction,
      lock: options.lock,
    });
    if (!record) {
      throw new Error(
        `${this.model.name} with id ${id} not found for this tenant`,
      );
    }
    record.set(data);
    await record.save({ transaction: options.transaction });
    return record;
  }

  async deleteForTenant(
    tenantId: string,
    id: string,
    options: QueryOptions = {},
  ): Promise<void> {
    const where = { id, tenantId };
    const deletedCount = await this.model.destroy({
      where: where as unknown as WhereOptions<T>,
      transaction: options.transaction,
    });
    if (deletedCount === 0) {
      throw new Error(
        `${this.model.name} with id ${id} not found for this tenant, nothing deleted`,
      );
    }
  }

  async restoreForTenant(tenantId: string, id: string): Promise<void> {
    const where = { id, tenantId };
    await (this.model as any).restore({ where });
  }
}

export default TenantScopedRepository;

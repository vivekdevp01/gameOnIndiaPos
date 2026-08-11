// import expenseRepository from "../repositories/expense.repository";
// import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Expense from "../db/models/expense";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// class ExpenseService {
//   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
//     // Store manager can only log expenses for their own branch -
//     // tenant_super_admin isn't restricted to any single branch.
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError("You can only log expenses for your own branch");
//     }

//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     const expense = await expenseRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       category: data.category,
//       amount: data.amount.toFixed(2),
//       description: data.description ?? null,
//       expenseDate: data.expenseDate,
//       paymentMode: data.paymentMode ?? null,
//       receiptUrl: data.receiptUrl ?? null,
//       createdBy: creator.userId,
//     } as any);

//     return this.toSummary(expense);
//   }

//   // tenant_super_admin sees every branch; location_admin (Store Manager)
//   // sees only their own - same visibility rule as Staff and Customers.
//   async listExpenses(creator: CreatorContext, page = 1, pageSize = 20) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };

//     const { rows, count } = await expenseRepository.findAndCountForTenant(
//       creator.tenantId,
//       {
//         where: where as any,
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         order: [["expenseDate", "DESC"]],
//       },
//     );

//     return {
//       expenses: rows.map((e) => this.toSummary(e)),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.ceil(count / pageSize),
//       },
//     };
//   }

//   async getExpenseById(creator: CreatorContext, expenseId: string) {
//     const expense = await this.findAccessible(creator, expenseId);
//     return this.toSummary(expense);
//   }

//   // The core of the audit requirement: every update is compared against
//   // the row's current state, the diff (old + new) is permanently logged
//   // alongside the caller's remarks, and only THEN is the expense itself
//   // updated. If the log write fails, the update should fail with it -
//   // there is deliberately no path where an edit lands without a reason
//   // attached to it.
//   async updateExpense(
//     creator: CreatorContext,
//     expenseId: string,
//     data: UpdateExpenseDTO,
//   ) {
//     const expense = await this.findAccessible(creator, expenseId);

//     const { remarks, ...changes } = data;
//     const previousData = this.toSummary(expense);

//     const updatePayload: any = {};
//     if (changes.category !== undefined)
//       updatePayload.category = changes.category;
//     if (changes.amount !== undefined)
//       updatePayload.amount = changes.amount.toFixed(2);
//     if (changes.description !== undefined)
//       updatePayload.description = changes.description;
//     if (changes.expenseDate !== undefined)
//       updatePayload.expenseDate = changes.expenseDate;
//     if (changes.paymentMode !== undefined)
//       updatePayload.paymentMode = changes.paymentMode;
//     if (changes.receiptUrl !== undefined)
//       updatePayload.receiptUrl = changes.receiptUrl;

//     const updated = await expenseRepository.updateForTenant(
//       creator.tenantId,
//       expenseId,
//       updatePayload,
//     );
//     const newData = this.toSummary(updated!);

//     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
//       expenseId,
//       editedBy: creator.userId,
//       remarks,
//       previousData,
//       newData,
//     } as any);

//     return newData;
//   }

//   async getEditHistory(creator: CreatorContext, expenseId: string) {
//     await this.findAccessible(creator, expenseId); // confirms access before revealing history
//     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     return logs.map((log) => ({
//       id: log.id,
//       editedBy: log.editedBy,
//       remarks: log.remarks,
//       previousData: log.previousData,
//       newData: log.newData,
//       createdAt: log.createdAt,
//     }));
//   }

//   async deleteExpense(tenantId: string, expenseId: string) {
//     const expense = await expenseRepository.findByIdForTenant(
//       tenantId,
//       expenseId,
//     );
//     if (!expense) {
//       throw new NotFoundError("Expense not found");
//     }
//     await expenseRepository.deleteForTenant(tenantId, expenseId);
//   }

//   // A location_admin can only reach expenses tied to their own
//   // branch(es) - reused by get/update/history so all three enforce the
//   // exact same boundary, not three separately-written checks that could
//   // drift out of sync with each other.
//   private async findAccessible(
//     creator: CreatorContext,
//     expenseId: string,
//   ): Promise<Expense> {
//     const expense = await expenseRepository.findByIdForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     if (!expense) {
//       throw new NotFoundError("Expense not found");
//     }
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(expense.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's expenses",
//       );
//     }
//     return expense;
//   }

//   private toSummary(expense: Expense) {
//     return {
//       id: expense.id,
//       locationId: expense.locationId,
//       category: expense.category,
//       amount: expense.amount,
//       description: expense.description,
//       expenseDate: expense.expenseDate,
//       paymentMode: expense.paymentMode,
//       receiptUrl: expense.receiptUrl,
//       createdBy: expense.createdBy,
//     };
//   }
// }

// export default new ExpenseService();

import expenseRepository from "../repositories/expense.repository";
import expenseAuditLogRepository from "../repositories/expense.audit.repository";
import { LocationRepository } from "../repositories/location.repository";
import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Expense from "../db/models/expense";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const locationRepository = new LocationRepository();

class ExpenseService {
  async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new ForbiddenError("You can only log expenses for your own branch");
    }

    const location = await locationRepository.findByIdForTenant(
      creator.tenantId,
      data.locationId,
    );
    if (!location) {
      throw new BadRequestError(
        `Location ${data.locationId} not found for this tenant`,
      );
    }

    const expense = await expenseRepository.createForTenant(creator.tenantId, {
      locationId: data.locationId,
      category: data.category,
      amount: data.amount.toFixed(2),
      description: data.description ?? null,
      expenseDate: data.expenseDate,
      paymentMode: data.paymentMode ?? null,
      receiptUrl: data.receiptUrl ?? null,
      createdBy: creator.userId,
    } as any);

    return this.toSummary(expense);
  }

  async listExpenses(creator: CreatorContext, page = 1, pageSize = 20) {
    const where =
      creator.role === "tenant_super_admin"
        ? {}
        : { locationId: creator.locationIds };

    const { rows, count } =
      await expenseRepository.findAndCountForTenantWithCreator(
        creator.tenantId,
        {
          where: where as any,
          limit: pageSize,
          offset: (page - 1) * pageSize,
          order: [["expenseDate", "DESC"]],
        },
      );

    return {
      expenses: rows.map((e) => this.toSummary(e)),
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.ceil(count / pageSize),
      },
    };
  }

  async getExpenseById(creator: CreatorContext, expenseId: string) {
    const expense = await this.findAccessible(creator, expenseId);
    return this.toSummary(expense);
  }

  async updateExpense(
    creator: CreatorContext,
    expenseId: string,
    data: UpdateExpenseDTO,
  ) {
    const expense = await this.findAccessible(creator, expenseId);

    const { remarks, ...changes } = data;
    const previousData = this.toSummary(expense);

    const updatePayload: any = {};
    if (changes.category !== undefined)
      updatePayload.category = changes.category;
    if (changes.amount !== undefined)
      updatePayload.amount = changes.amount.toFixed(2);
    if (changes.description !== undefined)
      updatePayload.description = changes.description;
    if (changes.expenseDate !== undefined)
      updatePayload.expenseDate = changes.expenseDate;
    if (changes.paymentMode !== undefined)
      updatePayload.paymentMode = changes.paymentMode;
    if (changes.receiptUrl !== undefined)
      updatePayload.receiptUrl = changes.receiptUrl;

    const updated = await expenseRepository.updateForTenant(
      creator.tenantId,
      expenseId,
      updatePayload,
    );
    const newData = this.toSummary(updated!);

    await expenseAuditLogRepository.createForTenant(creator.tenantId, {
      expenseId,
      editedBy: creator.userId,
      remarks,
      previousData,
      newData,
    } as any);

    return newData;
  }

  async getEditHistory(creator: CreatorContext, expenseId: string) {
    await this.findAccessible(creator, expenseId);
    const logs = await expenseAuditLogRepository.findByExpenseForTenant(
      creator.tenantId,
      expenseId,
    );
    return logs.map((log) => ({
      id: log.id,
      editedBy: log.editedBy,
      editorName: (log as any).editor?.name ?? null, // NEW
      remarks: log.remarks,
      previousData: log.previousData,
      newData: log.newData,
      createdAt: log.createdAt,
    }));
  }

  async deleteExpense(tenantId: string, expenseId: string) {
    const expense = await expenseRepository.findByIdForTenant(
      tenantId,
      expenseId,
    );
    if (!expense) {
      throw new NotFoundError("Expense not found");
    }
    await expenseRepository.deleteForTenant(tenantId, expenseId);
  }

  private async findAccessible(
    creator: CreatorContext,
    expenseId: string,
  ): Promise<Expense> {
    const expense = await expenseRepository.findByIdForTenant(
      creator.tenantId,
      expenseId,
    );
    if (!expense) {
      throw new NotFoundError("Expense not found");
    }
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(expense.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's expenses",
      );
    }
    return expense;
  }

  private toSummary(expense: Expense) {
    return {
      id: expense.id,
      locationId: expense.locationId,
      category: expense.category,
      amount: expense.amount,
      description: expense.description,
      expenseDate: expense.expenseDate,
      paymentMode: expense.paymentMode,
      receiptUrl: expense.receiptUrl,
      createdBy: expense.createdBy,
      creatorName: (expense as any).creator?.name ?? null, // NEW - only populated where eager-loaded (listExpenses)
    };
  }
}

export default new ExpenseService();

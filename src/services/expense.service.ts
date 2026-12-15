// // // // export default new ExpenseService();
// // // import expenseRepository from "../repositories/expense.repository";
// // // import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Expense from "../db/models/expense";
// // // import cashDrawerService from "./cashDrawer.service";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // const locationRepository = new LocationRepository();

// // // // The cash-drawer ledger's "note" field is a permanent, immutable
// // // // string written once at movement time - it can never retroactively
// // // // benefit from categoryLabel logic that only exists in
// // // // expenseReport.service.ts. This resolves the SAME custom-label-aware
// // // // label at the exact moment the note is written, so "China Payment"
// // // // shows up in the ledger, not the raw "other" enum key.
// // // const CATEGORY_LABEL: Record<string, string> = {
// // //   rent: "Rent",
// // //   utilities: "Utilities",
// // //   salaries: "Salaries",
// // //   maintenance: "Maintenance",
// // //   inventory: "Inventory",
// // //   marketing: "Marketing",
// // //   other: "Other",
// // // };

// // // function resolveCategoryLabel(
// // //   category: string,
// // //   customCategoryLabel: string | null | undefined,
// // // ) {
// // //   if (category === "other" && customCategoryLabel) return customCategoryLabel;
// // //   return CATEGORY_LABEL[category] ?? category;
// // // }

// // // // NEW - the one rule that keeps billType honest everywhere it's
// // // // written: it can only ever be "gst" or "non_gst" when a receiptUrl
// // // // actually exists alongside it. A bill type with no bill photo makes
// // // // no sense, so rather than trust the client to never send that
// // // // combination, this normalizes it server-side on every create/update.
// // // function resolveBillType(
// // //   receiptUrl: string | null | undefined,
// // //   billType: "gst" | "non_gst" | null | undefined,
// // // ): "gst" | "non_gst" | null {
// // //   if (!receiptUrl) return null;
// // //   return billType ?? null;
// // // }

// // // class ExpenseService {
// // //   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only log expenses for your own branch");
// // //     }

// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     const expense = await expenseRepository.createForTenant(creator.tenantId, {
// // //       locationId: data.locationId,
// // //       category: data.category,
// // //       // Only genuinely stored when category is "other". The DTO's own
// // //       // refine() already guarantees this is present and non-empty
// // //       // whenever category === "other", so no extra validation needed
// // //       // here.
// // //       customCategoryLabel:
// // //         data.category === "other" ? (data as any).customCategoryLabel : null,
// // //       amount: data.amount.toFixed(2),
// // //       description: data.description ?? null,
// // //       expenseDate: data.expenseDate,
// // //       paymentMode: data.paymentMode ?? null,
// // //       receiptUrl: data.receiptUrl ?? null,
// // //       // NEW - normalized through resolveBillType so it's never set
// // //       // without a receiptUrl.
// // //       billType: resolveBillType(data.receiptUrl, (data as any).billType),
// // //       createdBy: creator.userId,
// // //       fundSource: (data as any).fundSource ?? "petty",
// // //     } as any);

// // //     if (expense.paymentMode === "CASH") {
// // //       // FIXED - the actual bug. This used to write
// // //       // `${expense.category}: ...` directly, so an "Other" expense
// // //       // with a custom label like "China Payment" showed up in the
// // //       // ledger as the raw literal "other: China Payment description"
// // //       // instead of "China Payment: description". resolveCategoryLabel()
// // //       // now genuinely picks the custom label whenever one exists.
// // //       const label = resolveCategoryLabel(
// // //         expense.category,
// // //         expense.customCategoryLabel,
// // //       );
// // //       await cashDrawerService.applyCashMovement({
// // //         tenantId: creator.tenantId,
// // //         locationId: data.locationId,
// // //         account: expense.fundSource,
// // //         amount: -Number(expense.amount),
// // //         movementType: "expense",
// // //         sourceType: "expense",
// // //         sourceId: expense.id,
// // //         performedBy: creator.userId,
// // //         note: `${label}: ${expense.description || "no description"}`,
// // //       });
// // //     }

// // //     return this.toSummary(expense);
// // //   }

// // //   // NEW - optional billType filter, additive and backward compatible:
// // //   // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
// // //   // the tagged column directly; "no_bill" filters on receiptUrl being
// // //   // empty (the literal "no bill photo uploaded" case) rather than on
// // //   // billType being null, because an OLDER receipt uploaded before this
// // //   // field existed has a bill but no tag yet - that expense has a real
// // //   // bill, so it shouldn't show up under "No Bill".
// // //   async listExpenses(
// // //     creator: CreatorContext,
// // //     page = 1,
// // //     pageSize = 20,
// // //     billType?: "gst" | "non_gst" | "no_bill",
// // //   ) {
// // //     const where: any =
// // //       creator.role === "tenant_super_admin"
// // //         ? {}
// // //         : { locationId: creator.locationIds };

// // //     if (billType === "gst" || billType === "non_gst") {
// // //       where.billType = billType;
// // //     } else if (billType === "no_bill") {
// // //       where.receiptUrl = null;
// // //     }

// // //     const { rows, count } =
// // //       await expenseRepository.findAndCountForTenantWithCreator(
// // //         creator.tenantId,
// // //         {
// // //           where,
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["expenseDate", "DESC"]],
// // //         },
// // //       );

// // //     return {
// // //       expenses: rows.map((e) => this.toSummary(e)),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.ceil(count / pageSize),
// // //       },
// // //     };
// // //   }

// // //   async getExpenseById(creator: CreatorContext, expenseId: string) {
// // //     const expense = await this.findAccessible(creator, expenseId);
// // //     return this.toSummary(expense);
// // //   }

// // //   async updateExpense(
// // //     creator: CreatorContext,
// // //     expenseId: string,
// // //     data: UpdateExpenseDTO,
// // //   ) {
// // //     const expense = await this.findAccessible(creator, expenseId);

// // //     const { remarks, ...changes } = data;
// // //     const previousData = this.toSummary(expense);
// // //     const wasCashBefore = expense.paymentMode === "CASH";

// // //     const updatePayload: any = {};
// // //     if (changes.category !== undefined)
// // //       updatePayload.category = changes.category;
// // //     // Genuinely cleared whenever category or the label itself
// // //     // changes, so stale custom text from a PREVIOUS "other" edit
// // //     // can't linger if the category later moves off "other".
// // //     if (
// // //       (changes as any).customCategoryLabel !== undefined ||
// // //       changes.category !== undefined
// // //     ) {
// // //       const effectiveCategory = changes.category ?? expense.category;
// // //       updatePayload.customCategoryLabel =
// // //         effectiveCategory === "other"
// // //           ? ((changes as any).customCategoryLabel ??
// // //             expense.customCategoryLabel)
// // //           : null;
// // //     }
// // //     if (changes.amount !== undefined)
// // //       updatePayload.amount = changes.amount.toFixed(2);
// // //     if (changes.description !== undefined)
// // //       updatePayload.description = changes.description;
// // //     if (changes.expenseDate !== undefined)
// // //       updatePayload.expenseDate = changes.expenseDate;
// // //     if (changes.paymentMode !== undefined)
// // //       updatePayload.paymentMode = changes.paymentMode;
// // //     if (changes.receiptUrl !== undefined)
// // //       updatePayload.receiptUrl = changes.receiptUrl;
// // //     if ((changes as any).fundSource !== undefined)
// // //       updatePayload.fundSource = (changes as any).fundSource;
// // //     // NEW - re-normalized the same way createExpense does. Re-runs
// // //     // whenever EITHER receiptUrl or billType is actually present in
// // //     // this edit, using whichever value wasn't changed from the
// // //     // existing row - so clearing receiptUrl on an edit also clears
// // //     // billType, and changing just billType on an expense that already
// // //     // has a receipt works too.
// // //     if (
// // //       changes.receiptUrl !== undefined ||
// // //       (changes as any).billType !== undefined
// // //     ) {
// // //       const effectiveReceiptUrl =
// // //         changes.receiptUrl !== undefined
// // //           ? changes.receiptUrl
// // //           : expense.receiptUrl;
// // //       const effectiveBillType =
// // //         (changes as any).billType !== undefined
// // //           ? (changes as any).billType
// // //           : expense.billType;
// // //       updatePayload.billType = resolveBillType(
// // //         effectiveReceiptUrl,
// // //         effectiveBillType,
// // //       );
// // //     }

// // //     const updated = await expenseRepository.updateForTenant(
// // //       creator.tenantId,
// // //       expenseId,
// // //       updatePayload,
// // //     );
// // //     const newData = this.toSummary(updated!);

// // //     const isCashNow = updated!.paymentMode === "CASH";
// // //     if (wasCashBefore || isCashNow) {
// // //       await cashDrawerService.reverseMovementsForSource(
// // //         "expense",
// // //         expenseId,
// // //         creator.userId,
// // //         `Expense edited: ${remarks || "no remarks given"}`,
// // //       );
// // //       if (isCashNow) {
// // //         // FIXED - same resolved-label fix, applied on edit too.
// // //         const label = resolveCategoryLabel(
// // //           updated!.category,
// // //           updated!.customCategoryLabel,
// // //         );
// // //         await cashDrawerService.applyCashMovement({
// // //           tenantId: creator.tenantId,
// // //           locationId: updated!.locationId,
// // //           account: updated!.fundSource,
// // //           amount: -Number(updated!.amount),
// // //           movementType: "expense",
// // //           sourceType: "expense",
// // //           sourceId: expenseId,
// // //           performedBy: creator.userId,
// // //           note: `${label} (edited): ${updated!.description || "no description"}`,
// // //         });
// // //       }
// // //     }

// // //     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
// // //       expenseId,
// // //       editedBy: creator.userId,
// // //       remarks,
// // //       previousData,
// // //       newData,
// // //     } as any);

// // //     return newData;
// // //   }

// // //   async getEditHistory(creator: CreatorContext, expenseId: string) {
// // //     await this.findAccessible(creator, expenseId);
// // //     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
// // //       creator.tenantId,
// // //       expenseId,
// // //     );
// // //     return logs.map((log) => ({
// // //       id: log.id,
// // //       editedBy: log.editedBy,
// // //       editorName: (log as any).editor?.name ?? null,
// // //       remarks: log.remarks,
// // //       previousData: log.previousData,
// // //       newData: log.newData,
// // //       createdAt: log.createdAt,
// // //     }));
// // //   }

// // //   async deleteExpense(tenantId: string, expenseId: string) {
// // //     const expense = await expenseRepository.findByIdForTenant(
// // //       tenantId,
// // //       expenseId,
// // //     );
// // //     if (!expense) {
// // //       throw new NotFoundError("Expense not found");
// // //     }

// // //     if (expense.paymentMode === "CASH") {
// // //       await cashDrawerService.reverseMovementsForSource(
// // //         "expense",
// // //         expenseId,
// // //         expense.createdBy,
// // //         "Expense deleted",
// // //       );
// // //     }

// // //     await expenseRepository.deleteForTenant(tenantId, expenseId);
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     expenseId: string,
// // //   ): Promise<Expense> {
// // //     const expense = await expenseRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       expenseId,
// // //     );
// // //     if (!expense) {
// // //       throw new NotFoundError("Expense not found");
// // //     }
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(expense.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You don't have access to this branch's expenses",
// // //       );
// // //     }
// // //     return expense;
// // //   }

// // //   private toSummary(expense: Expense) {
// // //     return {
// // //       id: expense.id,
// // //       locationId: expense.locationId,
// // //       category: expense.category,
// // //       customCategoryLabel: expense.customCategoryLabel,
// // //       amount: expense.amount,
// // //       description: expense.description,
// // //       expenseDate: expense.expenseDate,
// // //       paymentMode: expense.paymentMode,
// // //       fundSource: expense.fundSource,
// // //       receiptUrl: expense.receiptUrl,
// // //       // NEW
// // //       billType: expense.billType,
// // //       createdBy: expense.createdBy,
// // //       creatorName: (expense as any).creator?.name ?? null,
// // //     };
// // //   }
// // // }

// // // export default new ExpenseService();

// // // export default new ExpenseService();
// // import expenseRepository from "../repositories/expense.repository";
// // import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Expense from "../db/models/expense";
// // import cashDrawerService from "./cashDrawer.service";
// // import expenseCategoryService from "./expenseCategory.service";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // // The cash-drawer ledger's "note" field is a permanent, immutable
// // // string written once at movement time - it can never retroactively
// // // benefit from categoryLabel logic that only exists in
// // // expenseReport.service.ts. This resolves the SAME custom-label-aware
// // // label at the exact moment the note is written, so "China Payment"
// // // shows up in the ledger, not the raw "other" enum key.
// // const CATEGORY_LABEL: Record<string, string> = {
// //   rent: "Rent",
// //   utilities: "Utilities",
// //   salaries: "Salaries",
// //   maintenance: "Maintenance",
// //   inventory: "Inventory",
// //   marketing: "Marketing",
// //   other: "Other",
// // };

// // function resolveCategoryLabel(
// //   category: string,
// //   customCategoryLabel: string | null | undefined,
// // ) {
// //   if (category === "other" && customCategoryLabel) return customCategoryLabel;
// //   return CATEGORY_LABEL[category] ?? category;
// // }

// // // NEW - the one rule that keeps billType honest everywhere it's
// // // written: it can only ever be "gst" or "non_gst" when a receiptUrl
// // // actually exists alongside it. A bill type with no bill photo makes
// // // no sense, so rather than trust the client to never send that
// // // combination, this normalizes it server-side on every create/update.
// // function resolveBillType(
// //   receiptUrl: string | null | undefined,
// //   billType: "gst" | "non_gst" | null | undefined,
// // ): "gst" | "non_gst" | null {
// //   if (!receiptUrl) return null;
// //   return billType ?? null;
// // }

// // class ExpenseService {
// //   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only log expenses for your own branch");
// //     }

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     // NEW - a typed custom name is stored in the owner's own spelling if
// //     // it matches a managed category. Never throws (falls back to the typed
// //     // text), so it cannot block saving an expense or its cash-drawer entry.
// //     const customLabel =
// //       data.category === "other" && (data as any).customCategoryLabel
// //         ? await expenseCategoryService.canonicalLabel(
// //             creator.tenantId,
// //             (data as any).customCategoryLabel,
// //           )
// //         : null;

// //     const expense = await expenseRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       category: data.category,
// //       // Only genuinely stored when category is "other". The DTO's own
// //       // refine() already guarantees this is present and non-empty
// //       // whenever category === "other", so no extra validation needed
// //       // here.
// //       customCategoryLabel: data.category === "other" ? customLabel : null,
// //       amount: data.amount.toFixed(2),
// //       description: data.description ?? null,
// //       expenseDate: data.expenseDate,
// //       paymentMode: data.paymentMode ?? null,
// //       receiptUrl: data.receiptUrl ?? null,
// //       // NEW - normalized through resolveBillType so it's never set
// //       // without a receiptUrl.
// //       billType: resolveBillType(data.receiptUrl, (data as any).billType),
// //       createdBy: creator.userId,
// //       fundSource: (data as any).fundSource ?? "petty",
// //     } as any);

// //     if (expense.paymentMode === "CASH") {
// //       // FIXED - the actual bug. This used to write
// //       // `${expense.category}: ...` directly, so an "Other" expense
// //       // with a custom label like "China Payment" showed up in the
// //       // ledger as the raw literal "other: China Payment description"
// //       // instead of "China Payment: description". resolveCategoryLabel()
// //       // now genuinely picks the custom label whenever one exists.
// //       const label = resolveCategoryLabel(
// //         expense.category,
// //         expense.customCategoryLabel,
// //       );
// //       await cashDrawerService.applyCashMovement({
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         account: expense.fundSource,
// //         amount: -Number(expense.amount),
// //         movementType: "expense",
// //         sourceType: "expense",
// //         sourceId: expense.id,
// //         performedBy: creator.userId,
// //         note: `${label}: ${expense.description || "no description"}`,
// //       });
// //     }

// //     return this.toSummary(expense);
// //   }

// //   // NEW - optional billType filter, additive and backward compatible:
// //   // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
// //   // the tagged column directly; "no_bill" filters on receiptUrl being
// //   // empty (the literal "no bill photo uploaded" case) rather than on
// //   // billType being null, because an OLDER receipt uploaded before this
// //   // field existed has a bill but no tag yet - that expense has a real
// //   // bill, so it shouldn't show up under "No Bill".
// //   async listExpenses(
// //     creator: CreatorContext,
// //     page = 1,
// //     pageSize = 20,
// //     billType?: "gst" | "non_gst" | "no_bill",
// //   ) {
// //     const where: any =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };

// //     if (billType === "gst" || billType === "non_gst") {
// //       where.billType = billType;
// //     } else if (billType === "no_bill") {
// //       where.receiptUrl = null;
// //     }

// //     const { rows, count } =
// //       await expenseRepository.findAndCountForTenantWithCreator(
// //         creator.tenantId,
// //         {
// //           where,
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["expenseDate", "DESC"]],
// //         },
// //       );

// //     return {
// //       expenses: rows.map((e) => this.toSummary(e)),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.ceil(count / pageSize),
// //       },
// //     };
// //   }

// //   async getExpenseById(creator: CreatorContext, expenseId: string) {
// //     const expense = await this.findAccessible(creator, expenseId);
// //     return this.toSummary(expense);
// //   }

// //   async updateExpense(
// //     creator: CreatorContext,
// //     expenseId: string,
// //     data: UpdateExpenseDTO,
// //   ) {
// //     const expense = await this.findAccessible(creator, expenseId);

// //     const { remarks, ...changes } = data;
// //     const previousData = this.toSummary(expense);
// //     const wasCashBefore = expense.paymentMode === "CASH";

// //     const updatePayload: any = {};
// //     if (changes.category !== undefined)
// //       updatePayload.category = changes.category;
// //     // Genuinely cleared whenever category or the label itself
// //     // changes, so stale custom text from a PREVIOUS "other" edit
// //     // can't linger if the category later moves off "other".
// //     if (
// //       (changes as any).customCategoryLabel !== undefined ||
// //       changes.category !== undefined
// //     ) {
// //       const effectiveCategory = changes.category ?? expense.category;
// //       let nextLabel =
// //         (changes as any).customCategoryLabel ?? expense.customCategoryLabel;
// //       // NEW - same canonical-spelling rule as createExpense.
// //       if (effectiveCategory === "other" && nextLabel) {
// //         nextLabel = await expenseCategoryService.canonicalLabel(
// //           creator.tenantId,
// //           nextLabel,
// //         );
// //       }
// //       updatePayload.customCategoryLabel =
// //         effectiveCategory === "other" ? nextLabel : null;
// //     }
// //     if (changes.amount !== undefined)
// //       updatePayload.amount = changes.amount.toFixed(2);
// //     if (changes.description !== undefined)
// //       updatePayload.description = changes.description;
// //     if (changes.expenseDate !== undefined)
// //       updatePayload.expenseDate = changes.expenseDate;
// //     if (changes.paymentMode !== undefined)
// //       updatePayload.paymentMode = changes.paymentMode;
// //     if (changes.receiptUrl !== undefined)
// //       updatePayload.receiptUrl = changes.receiptUrl;
// //     if ((changes as any).fundSource !== undefined)
// //       updatePayload.fundSource = (changes as any).fundSource;
// //     // NEW - re-normalized the same way createExpense does. Re-runs
// //     // whenever EITHER receiptUrl or billType is actually present in
// //     // this edit, using whichever value wasn't changed from the
// //     // existing row - so clearing receiptUrl on an edit also clears
// //     // billType, and changing just billType on an expense that already
// //     // has a receipt works too.
// //     if (
// //       changes.receiptUrl !== undefined ||
// //       (changes as any).billType !== undefined
// //     ) {
// //       const effectiveReceiptUrl =
// //         changes.receiptUrl !== undefined
// //           ? changes.receiptUrl
// //           : expense.receiptUrl;
// //       const effectiveBillType =
// //         (changes as any).billType !== undefined
// //           ? (changes as any).billType
// //           : expense.billType;
// //       updatePayload.billType = resolveBillType(
// //         effectiveReceiptUrl,
// //         effectiveBillType,
// //       );
// //     }

// //     const updated = await expenseRepository.updateForTenant(
// //       creator.tenantId,
// //       expenseId,
// //       updatePayload,
// //     );
// //     const newData = this.toSummary(updated!);

// //     const isCashNow = updated!.paymentMode === "CASH";
// //     if (wasCashBefore || isCashNow) {
// //       await cashDrawerService.reverseMovementsForSource(
// //         "expense",
// //         expenseId,
// //         creator.userId,
// //         `Expense edited: ${remarks || "no remarks given"}`,
// //       );
// //       if (isCashNow) {
// //         // FIXED - same resolved-label fix, applied on edit too.
// //         const label = resolveCategoryLabel(
// //           updated!.category,
// //           updated!.customCategoryLabel,
// //         );
// //         await cashDrawerService.applyCashMovement({
// //           tenantId: creator.tenantId,
// //           locationId: updated!.locationId,
// //           account: updated!.fundSource,
// //           amount: -Number(updated!.amount),
// //           movementType: "expense",
// //           sourceType: "expense",
// //           sourceId: expenseId,
// //           performedBy: creator.userId,
// //           note: `${label} (edited): ${updated!.description || "no description"}`,
// //         });
// //       }
// //     }

// //     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
// //       expenseId,
// //       editedBy: creator.userId,
// //       remarks,
// //       previousData,
// //       newData,
// //     } as any);

// //     return newData;
// //   }

// //   async getEditHistory(creator: CreatorContext, expenseId: string) {
// //     await this.findAccessible(creator, expenseId);
// //     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
// //       creator.tenantId,
// //       expenseId,
// //     );
// //     return logs.map((log) => ({
// //       id: log.id,
// //       editedBy: log.editedBy,
// //       editorName: (log as any).editor?.name ?? null,
// //       remarks: log.remarks,
// //       previousData: log.previousData,
// //       newData: log.newData,
// //       createdAt: log.createdAt,
// //     }));
// //   }

// //   async deleteExpense(tenantId: string, expenseId: string) {
// //     const expense = await expenseRepository.findByIdForTenant(
// //       tenantId,
// //       expenseId,
// //     );
// //     if (!expense) {
// //       throw new NotFoundError("Expense not found");
// //     }

// //     if (expense.paymentMode === "CASH") {
// //       await cashDrawerService.reverseMovementsForSource(
// //         "expense",
// //         expenseId,
// //         expense.createdBy,
// //         "Expense deleted",
// //       );
// //     }

// //     await expenseRepository.deleteForTenant(tenantId, expenseId);
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     expenseId: string,
// //   ): Promise<Expense> {
// //     const expense = await expenseRepository.findByIdForTenant(
// //       creator.tenantId,
// //       expenseId,
// //     );
// //     if (!expense) {
// //       throw new NotFoundError("Expense not found");
// //     }
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(expense.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's expenses",
// //       );
// //     }
// //     return expense;
// //   }

// //   private toSummary(expense: Expense) {
// //     return {
// //       id: expense.id,
// //       locationId: expense.locationId,
// //       category: expense.category,
// //       customCategoryLabel: expense.customCategoryLabel,
// //       amount: expense.amount,
// //       description: expense.description,
// //       expenseDate: expense.expenseDate,
// //       paymentMode: expense.paymentMode,
// //       fundSource: expense.fundSource,
// //       receiptUrl: expense.receiptUrl,
// //       // NEW
// //       billType: expense.billType,
// //       createdBy: expense.createdBy,
// //       creatorName: (expense as any).creator?.name ?? null,
// //     };
// //   }
// // }

// // export default new ExpenseService();

// // // export default new ExpenseService();
// // import expenseRepository from "../repositories/expense.repository";
// // import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Expense from "../db/models/expense";
// // import cashDrawerService from "./cashDrawer.service";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // // The cash-drawer ledger's "note" field is a permanent, immutable
// // // string written once at movement time - it can never retroactively
// // // benefit from categoryLabel logic that only exists in
// // // expenseReport.service.ts. This resolves the SAME custom-label-aware
// // // label at the exact moment the note is written, so "China Payment"
// // // shows up in the ledger, not the raw "other" enum key.
// // const CATEGORY_LABEL: Record<string, string> = {
// //   rent: "Rent",
// //   utilities: "Utilities",
// //   salaries: "Salaries",
// //   maintenance: "Maintenance",
// //   inventory: "Inventory",
// //   marketing: "Marketing",
// //   other: "Other",
// // };

// // function resolveCategoryLabel(
// //   category: string,
// //   customCategoryLabel: string | null | undefined,
// // ) {
// //   if (category === "other" && customCategoryLabel) return customCategoryLabel;
// //   return CATEGORY_LABEL[category] ?? category;
// // }

// // // NEW - the one rule that keeps billType honest everywhere it's
// // // written: it can only ever be "gst" or "non_gst" when a receiptUrl
// // // actually exists alongside it. A bill type with no bill photo makes
// // // no sense, so rather than trust the client to never send that
// // // combination, this normalizes it server-side on every create/update.
// // function resolveBillType(
// //   receiptUrl: string | null | undefined,
// //   billType: "gst" | "non_gst" | null | undefined,
// // ): "gst" | "non_gst" | null {
// //   if (!receiptUrl) return null;
// //   return billType ?? null;
// // }

// // class ExpenseService {
// //   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only log expenses for your own branch");
// //     }

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     const expense = await expenseRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       category: data.category,
// //       // Only genuinely stored when category is "other". The DTO's own
// //       // refine() already guarantees this is present and non-empty
// //       // whenever category === "other", so no extra validation needed
// //       // here.
// //       customCategoryLabel:
// //         data.category === "other" ? (data as any).customCategoryLabel : null,
// //       amount: data.amount.toFixed(2),
// //       description: data.description ?? null,
// //       expenseDate: data.expenseDate,
// //       paymentMode: data.paymentMode ?? null,
// //       receiptUrl: data.receiptUrl ?? null,
// //       // NEW - normalized through resolveBillType so it's never set
// //       // without a receiptUrl.
// //       billType: resolveBillType(data.receiptUrl, (data as any).billType),
// //       createdBy: creator.userId,
// //       fundSource: (data as any).fundSource ?? "petty",
// //     } as any);

// //     if (expense.paymentMode === "CASH") {
// //       // FIXED - the actual bug. This used to write
// //       // `${expense.category}: ...` directly, so an "Other" expense
// //       // with a custom label like "China Payment" showed up in the
// //       // ledger as the raw literal "other: China Payment description"
// //       // instead of "China Payment: description". resolveCategoryLabel()
// //       // now genuinely picks the custom label whenever one exists.
// //       const label = resolveCategoryLabel(
// //         expense.category,
// //         expense.customCategoryLabel,
// //       );
// //       await cashDrawerService.applyCashMovement({
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         account: expense.fundSource,
// //         amount: -Number(expense.amount),
// //         movementType: "expense",
// //         sourceType: "expense",
// //         sourceId: expense.id,
// //         performedBy: creator.userId,
// //         note: `${label}: ${expense.description || "no description"}`,
// //       });
// //     }

// //     return this.toSummary(expense);
// //   }

// //   // NEW - optional billType filter, additive and backward compatible:
// //   // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
// //   // the tagged column directly; "no_bill" filters on receiptUrl being
// //   // empty (the literal "no bill photo uploaded" case) rather than on
// //   // billType being null, because an OLDER receipt uploaded before this
// //   // field existed has a bill but no tag yet - that expense has a real
// //   // bill, so it shouldn't show up under "No Bill".
// //   async listExpenses(
// //     creator: CreatorContext,
// //     page = 1,
// //     pageSize = 20,
// //     billType?: "gst" | "non_gst" | "no_bill",
// //   ) {
// //     const where: any =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };

// //     if (billType === "gst" || billType === "non_gst") {
// //       where.billType = billType;
// //     } else if (billType === "no_bill") {
// //       where.receiptUrl = null;
// //     }

// //     const { rows, count } =
// //       await expenseRepository.findAndCountForTenantWithCreator(
// //         creator.tenantId,
// //         {
// //           where,
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["expenseDate", "DESC"]],
// //         },
// //       );

// //     return {
// //       expenses: rows.map((e) => this.toSummary(e)),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.ceil(count / pageSize),
// //       },
// //     };
// //   }

// //   async getExpenseById(creator: CreatorContext, expenseId: string) {
// //     const expense = await this.findAccessible(creator, expenseId);
// //     return this.toSummary(expense);
// //   }

// //   async updateExpense(
// //     creator: CreatorContext,
// //     expenseId: string,
// //     data: UpdateExpenseDTO,
// //   ) {
// //     const expense = await this.findAccessible(creator, expenseId);

// //     const { remarks, ...changes } = data;
// //     const previousData = this.toSummary(expense);
// //     const wasCashBefore = expense.paymentMode === "CASH";

// //     const updatePayload: any = {};
// //     if (changes.category !== undefined)
// //       updatePayload.category = changes.category;
// //     // Genuinely cleared whenever category or the label itself
// //     // changes, so stale custom text from a PREVIOUS "other" edit
// //     // can't linger if the category later moves off "other".
// //     if (
// //       (changes as any).customCategoryLabel !== undefined ||
// //       changes.category !== undefined
// //     ) {
// //       const effectiveCategory = changes.category ?? expense.category;
// //       updatePayload.customCategoryLabel =
// //         effectiveCategory === "other"
// //           ? ((changes as any).customCategoryLabel ??
// //             expense.customCategoryLabel)
// //           : null;
// //     }
// //     if (changes.amount !== undefined)
// //       updatePayload.amount = changes.amount.toFixed(2);
// //     if (changes.description !== undefined)
// //       updatePayload.description = changes.description;
// //     if (changes.expenseDate !== undefined)
// //       updatePayload.expenseDate = changes.expenseDate;
// //     if (changes.paymentMode !== undefined)
// //       updatePayload.paymentMode = changes.paymentMode;
// //     if (changes.receiptUrl !== undefined)
// //       updatePayload.receiptUrl = changes.receiptUrl;
// //     if ((changes as any).fundSource !== undefined)
// //       updatePayload.fundSource = (changes as any).fundSource;
// //     // NEW - re-normalized the same way createExpense does. Re-runs
// //     // whenever EITHER receiptUrl or billType is actually present in
// //     // this edit, using whichever value wasn't changed from the
// //     // existing row - so clearing receiptUrl on an edit also clears
// //     // billType, and changing just billType on an expense that already
// //     // has a receipt works too.
// //     if (
// //       changes.receiptUrl !== undefined ||
// //       (changes as any).billType !== undefined
// //     ) {
// //       const effectiveReceiptUrl =
// //         changes.receiptUrl !== undefined
// //           ? changes.receiptUrl
// //           : expense.receiptUrl;
// //       const effectiveBillType =
// //         (changes as any).billType !== undefined
// //           ? (changes as any).billType
// //           : expense.billType;
// //       updatePayload.billType = resolveBillType(
// //         effectiveReceiptUrl,
// //         effectiveBillType,
// //       );
// //     }

// //     const updated = await expenseRepository.updateForTenant(
// //       creator.tenantId,
// //       expenseId,
// //       updatePayload,
// //     );
// //     const newData = this.toSummary(updated!);

// //     const isCashNow = updated!.paymentMode === "CASH";
// //     if (wasCashBefore || isCashNow) {
// //       await cashDrawerService.reverseMovementsForSource(
// //         "expense",
// //         expenseId,
// //         creator.userId,
// //         `Expense edited: ${remarks || "no remarks given"}`,
// //       );
// //       if (isCashNow) {
// //         // FIXED - same resolved-label fix, applied on edit too.
// //         const label = resolveCategoryLabel(
// //           updated!.category,
// //           updated!.customCategoryLabel,
// //         );
// //         await cashDrawerService.applyCashMovement({
// //           tenantId: creator.tenantId,
// //           locationId: updated!.locationId,
// //           account: updated!.fundSource,
// //           amount: -Number(updated!.amount),
// //           movementType: "expense",
// //           sourceType: "expense",
// //           sourceId: expenseId,
// //           performedBy: creator.userId,
// //           note: `${label} (edited): ${updated!.description || "no description"}`,
// //         });
// //       }
// //     }

// //     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
// //       expenseId,
// //       editedBy: creator.userId,
// //       remarks,
// //       previousData,
// //       newData,
// //     } as any);

// //     return newData;
// //   }

// //   async getEditHistory(creator: CreatorContext, expenseId: string) {
// //     await this.findAccessible(creator, expenseId);
// //     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
// //       creator.tenantId,
// //       expenseId,
// //     );
// //     return logs.map((log) => ({
// //       id: log.id,
// //       editedBy: log.editedBy,
// //       editorName: (log as any).editor?.name ?? null,
// //       remarks: log.remarks,
// //       previousData: log.previousData,
// //       newData: log.newData,
// //       createdAt: log.createdAt,
// //     }));
// //   }

// //   async deleteExpense(tenantId: string, expenseId: string) {
// //     const expense = await expenseRepository.findByIdForTenant(
// //       tenantId,
// //       expenseId,
// //     );
// //     if (!expense) {
// //       throw new NotFoundError("Expense not found");
// //     }

// //     if (expense.paymentMode === "CASH") {
// //       await cashDrawerService.reverseMovementsForSource(
// //         "expense",
// //         expenseId,
// //         expense.createdBy,
// //         "Expense deleted",
// //       );
// //     }

// //     await expenseRepository.deleteForTenant(tenantId, expenseId);
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     expenseId: string,
// //   ): Promise<Expense> {
// //     const expense = await expenseRepository.findByIdForTenant(
// //       creator.tenantId,
// //       expenseId,
// //     );
// //     if (!expense) {
// //       throw new NotFoundError("Expense not found");
// //     }
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(expense.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's expenses",
// //       );
// //     }
// //     return expense;
// //   }

// //   private toSummary(expense: Expense) {
// //     return {
// //       id: expense.id,
// //       locationId: expense.locationId,
// //       category: expense.category,
// //       customCategoryLabel: expense.customCategoryLabel,
// //       amount: expense.amount,
// //       description: expense.description,
// //       expenseDate: expense.expenseDate,
// //       paymentMode: expense.paymentMode,
// //       fundSource: expense.fundSource,
// //       receiptUrl: expense.receiptUrl,
// //       // NEW
// //       billType: expense.billType,
// //       createdBy: expense.createdBy,
// //       creatorName: (expense as any).creator?.name ?? null,
// //     };
// //   }
// // }

// // export default new ExpenseService();

// // export default new ExpenseService();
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
// import cashDrawerService from "./cashDrawer.service";
// import { Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import expenseCategoryService from "./expenseCategory.service";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// // The cash-drawer ledger's "note" field is a permanent, immutable
// // string written once at movement time - it can never retroactively
// // benefit from categoryLabel logic that only exists in
// // expenseReport.service.ts. This resolves the SAME custom-label-aware
// // label at the exact moment the note is written, so "China Payment"
// // shows up in the ledger, not the raw "other" enum key.
// const CATEGORY_LABEL: Record<string, string> = {
//   rent: "Rent",
//   utilities: "Utilities",
//   salaries: "Salaries",
//   maintenance: "Maintenance",
//   inventory: "Inventory",
//   marketing: "Marketing",
//   other: "Other",
// };

// function resolveCategoryLabel(
//   category: string,
//   customCategoryLabel: string | null | undefined,
// ) {
//   if (category === "other" && customCategoryLabel) return customCategoryLabel;
//   return CATEGORY_LABEL[category] ?? category;
// }

// // NEW - the one rule that keeps billType honest everywhere it's
// // written: it can only ever be "gst" or "non_gst" when a receiptUrl
// // actually exists alongside it. A bill type with no bill photo makes
// // no sense, so rather than trust the client to never send that
// // combination, this normalizes it server-side on every create/update.
// function resolveBillType(
//   receiptUrl: string | null | undefined,
//   billType: "gst" | "non_gst" | null | undefined,
// ): "gst" | "non_gst" | null {
//   if (!receiptUrl) return null;
//   return billType ?? null;
// }

// // Runs an expense change and its cash-drawer entry as ONE transaction. When
// // the drawer refuses (not enough cash / day closed), nothing is saved and the
// // message says so plainly - a cashier or manager must never be left guessing
// // whether the expense "went through".
// function drawerTx<T>(fn: (t: Transaction) => Promise<T>): Promise<T> {
//   return sequelize.transaction(fn).catch((e: any) => {
//     if (
//       e instanceof BadRequestError &&
//       /balance negative/i.test(String(e.message))
//     ) {
//       throw new BadRequestError(
//         `${e.message} Nothing was saved. Add cash to the drawer first, or choose another payment mode for this expense.`,
//       );
//     }
//     throw e;
//   });
// }

// class ExpenseService {
//   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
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

//     // NEW - a typed custom name is stored in the owner's own spelling if
//     // it matches a managed category. Never throws (falls back to the typed
//     // text), so it cannot block saving an expense or its cash-drawer entry.
//     const customLabel =
//       data.category === "other" && (data as any).customCategoryLabel
//         ? await expenseCategoryService.canonicalLabel(
//             creator.tenantId,
//             (data as any).customCategoryLabel,
//           )
//         : null;

//     // FIXED (expense <-> cash drawer mismatch) - the expense row and its
//     // cash-drawer entry now save in ONE transaction. Before, the expense was
//     // saved first and the drawer entry second, so when the drawer didn't have
//     // enough cash the drawer refused ("balance negative") but the expense row
//     // was already saved - it showed up in Expenses/reports while the drawer
//     // never moved, and a retry then created a second copy. Now either both
//     // happen or neither does.
//     const expense = await drawerTx(async (t) => {
//       const created = await expenseRepository.createForTenant(
//         creator.tenantId,
//         {
//           locationId: data.locationId,
//           category: data.category,
//           // Only genuinely stored when category is "other". The DTO's own
//           // refine() already guarantees this is present and non-empty
//           // whenever category === "other", so no extra validation needed
//           // here.
//           customCategoryLabel: data.category === "other" ? customLabel : null,
//           amount: data.amount.toFixed(2),
//           description: data.description ?? null,
//           expenseDate: data.expenseDate,
//           paymentMode: data.paymentMode ?? null,
//           receiptUrl: data.receiptUrl ?? null,
//           // NEW - normalized through resolveBillType so it's never set
//           // without a receiptUrl.
//           billType: resolveBillType(data.receiptUrl, (data as any).billType),
//           createdBy: creator.userId,
//           fundSource: (data as any).fundSource ?? "petty",
//         } as any,
//         { transaction: t },
//       );

//       if (created.paymentMode === "CASH") {
//         // FIXED - the actual bug. This used to write
//         // `${expense.category}: ...` directly, so an "Other" expense
//         // with a custom label like "China Payment" showed up in the
//         // ledger as the raw literal "other: China Payment description"
//         // instead of "China Payment: description". resolveCategoryLabel()
//         // now genuinely picks the custom label whenever one exists.
//         const label = resolveCategoryLabel(
//           created.category,
//           created.customCategoryLabel,
//         );
//         await cashDrawerService.applyCashMovementInTx(
//           {
//             tenantId: creator.tenantId,
//             locationId: data.locationId,
//             account: created.fundSource,
//             amount: -Number(created.amount),
//             movementType: "expense",
//             sourceType: "expense",
//             sourceId: created.id,
//             performedBy: creator.userId,
//             note: `${label}: ${created.description || "no description"}`,
//           },
//           t,
//         );
//       }
//       return created;
//     });

//     return this.toSummary(expense);
//   }

//   // NEW - optional billType filter, additive and backward compatible:
//   // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
//   // the tagged column directly; "no_bill" filters on receiptUrl being
//   // empty (the literal "no bill photo uploaded" case) rather than on
//   // billType being null, because an OLDER receipt uploaded before this
//   // field existed has a bill but no tag yet - that expense has a real
//   // bill, so it shouldn't show up under "No Bill".
//   async listExpenses(
//     creator: CreatorContext,
//     page = 1,
//     pageSize = 20,
//     billType?: "gst" | "non_gst" | "no_bill",
//   ) {
//     const where: any =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };

//     if (billType === "gst" || billType === "non_gst") {
//       where.billType = billType;
//     } else if (billType === "no_bill") {
//       where.receiptUrl = null;
//     }

//     const { rows, count } =
//       await expenseRepository.findAndCountForTenantWithCreator(
//         creator.tenantId,
//         {
//           where,
//           limit: pageSize,
//           offset: (page - 1) * pageSize,
//           order: [["expenseDate", "DESC"]],
//         },
//       );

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

//   async updateExpense(
//     creator: CreatorContext,
//     expenseId: string,
//     data: UpdateExpenseDTO,
//   ) {
//     const expense = await this.findAccessible(creator, expenseId);

//     const { remarks, ...changes } = data;
//     const previousData = this.toSummary(expense);
//     const wasCashBefore = expense.paymentMode === "CASH";

//     const updatePayload: any = {};
//     if (changes.category !== undefined)
//       updatePayload.category = changes.category;
//     // Genuinely cleared whenever category or the label itself
//     // changes, so stale custom text from a PREVIOUS "other" edit
//     // can't linger if the category later moves off "other".
//     if (
//       (changes as any).customCategoryLabel !== undefined ||
//       changes.category !== undefined
//     ) {
//       const effectiveCategory = changes.category ?? expense.category;
//       let nextLabel =
//         (changes as any).customCategoryLabel ?? expense.customCategoryLabel;
//       // NEW - same canonical-spelling rule as createExpense.
//       if (effectiveCategory === "other" && nextLabel) {
//         nextLabel = await expenseCategoryService.canonicalLabel(
//           creator.tenantId,
//           nextLabel,
//         );
//       }
//       updatePayload.customCategoryLabel =
//         effectiveCategory === "other" ? nextLabel : null;
//     }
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
//     if ((changes as any).fundSource !== undefined)
//       updatePayload.fundSource = (changes as any).fundSource;
//     // NEW - re-normalized the same way createExpense does. Re-runs
//     // whenever EITHER receiptUrl or billType is actually present in
//     // this edit, using whichever value wasn't changed from the
//     // existing row - so clearing receiptUrl on an edit also clears
//     // billType, and changing just billType on an expense that already
//     // has a receipt works too.
//     if (
//       changes.receiptUrl !== undefined ||
//       (changes as any).billType !== undefined
//     ) {
//       const effectiveReceiptUrl =
//         changes.receiptUrl !== undefined
//           ? changes.receiptUrl
//           : expense.receiptUrl;
//       const effectiveBillType =
//         (changes as any).billType !== undefined
//           ? (changes as any).billType
//           : expense.billType;
//       updatePayload.billType = resolveBillType(
//         effectiveReceiptUrl,
//         effectiveBillType,
//       );
//     }

//     // FIXED - the edit, the undo of the old drawer entry and the new drawer
//     // entry are ONE transaction now. Before, a bigger amount than the drawer
//     // could take was refused AFTER the old amount had already been handed back
//     // to the drawer, so the expense stayed and the drawer got free cash.
//     const updated = await drawerTx(async (t) => {
//       const upd = await expenseRepository.updateForTenant(
//         creator.tenantId,
//         expenseId,
//         updatePayload,
//         { transaction: t },
//       );

//       const isCashNow = upd!.paymentMode === "CASH";
//       if (wasCashBefore || isCashNow) {
//         await cashDrawerService.reverseMovementsForSourceInTx(
//           "expense",
//           expenseId,
//           creator.userId,
//           `Expense edited: ${remarks || "no remarks given"}`,
//           t,
//         );
//         if (isCashNow) {
//           // FIXED - same resolved-label fix, applied on edit too.
//           const label = resolveCategoryLabel(
//             upd!.category,
//             upd!.customCategoryLabel,
//           );
//           await cashDrawerService.applyCashMovementInTx(
//             {
//               tenantId: creator.tenantId,
//               locationId: upd!.locationId,
//               account: upd!.fundSource,
//               amount: -Number(upd!.amount),
//               movementType: "expense",
//               sourceType: "expense",
//               sourceId: expenseId,
//               performedBy: creator.userId,
//               note: `${label} (edited): ${upd!.description || "no description"}`,
//             },
//             t,
//           );
//         }
//       }
//       return upd;
//     });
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
//     await this.findAccessible(creator, expenseId);
//     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     return logs.map((log) => ({
//       id: log.id,
//       editedBy: log.editedBy,
//       editorName: (log as any).editor?.name ?? null,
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

//     // FIXED - hand the cash back and delete the row in ONE transaction, so a
//     // failed delete can never leave the drawer with money that is still
//     // logged as spent (or the reverse).
//     await drawerTx(async (t) => {
//       if (expense.paymentMode === "CASH") {
//         await cashDrawerService.reverseMovementsForSourceInTx(
//           "expense",
//           expenseId,
//           expense.createdBy,
//           "Expense deleted",
//           t,
//         );
//       }
//       await expenseRepository.deleteForTenant(tenantId, expenseId, {
//         transaction: t,
//       });
//     });
//   }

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
//       customCategoryLabel: expense.customCategoryLabel,
//       amount: expense.amount,
//       description: expense.description,
//       expenseDate: expense.expenseDate,
//       paymentMode: expense.paymentMode,
//       fundSource: expense.fundSource,
//       receiptUrl: expense.receiptUrl,
//       // NEW
//       billType: expense.billType,
//       createdBy: expense.createdBy,
//       creatorName: (expense as any).creator?.name ?? null,
//     };
//   }
// }

// export default new ExpenseService();

// // // export default new ExpenseService();
// // import expenseRepository from "../repositories/expense.repository";
// // import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Expense from "../db/models/expense";
// // import cashDrawerService from "./cashDrawer.service";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // // The cash-drawer ledger's "note" field is a permanent, immutable
// // // string written once at movement time - it can never retroactively
// // // benefit from categoryLabel logic that only exists in
// // // expenseReport.service.ts. This resolves the SAME custom-label-aware
// // // label at the exact moment the note is written, so "China Payment"
// // // shows up in the ledger, not the raw "other" enum key.
// // const CATEGORY_LABEL: Record<string, string> = {
// //   rent: "Rent",
// //   utilities: "Utilities",
// //   salaries: "Salaries",
// //   maintenance: "Maintenance",
// //   inventory: "Inventory",
// //   marketing: "Marketing",
// //   other: "Other",
// // };

// // function resolveCategoryLabel(
// //   category: string,
// //   customCategoryLabel: string | null | undefined,
// // ) {
// //   if (category === "other" && customCategoryLabel) return customCategoryLabel;
// //   return CATEGORY_LABEL[category] ?? category;
// // }

// // // NEW - the one rule that keeps billType honest everywhere it's
// // // written: it can only ever be "gst" or "non_gst" when a receiptUrl
// // // actually exists alongside it. A bill type with no bill photo makes
// // // no sense, so rather than trust the client to never send that
// // // combination, this normalizes it server-side on every create/update.
// // function resolveBillType(
// //   receiptUrl: string | null | undefined,
// //   billType: "gst" | "non_gst" | null | undefined,
// // ): "gst" | "non_gst" | null {
// //   if (!receiptUrl) return null;
// //   return billType ?? null;
// // }

// // class ExpenseService {
// //   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only log expenses for your own branch");
// //     }

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     const expense = await expenseRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       category: data.category,
// //       // Only genuinely stored when category is "other". The DTO's own
// //       // refine() already guarantees this is present and non-empty
// //       // whenever category === "other", so no extra validation needed
// //       // here.
// //       customCategoryLabel:
// //         data.category === "other" ? (data as any).customCategoryLabel : null,
// //       amount: data.amount.toFixed(2),
// //       description: data.description ?? null,
// //       expenseDate: data.expenseDate,
// //       paymentMode: data.paymentMode ?? null,
// //       receiptUrl: data.receiptUrl ?? null,
// //       // NEW - normalized through resolveBillType so it's never set
// //       // without a receiptUrl.
// //       billType: resolveBillType(data.receiptUrl, (data as any).billType),
// //       createdBy: creator.userId,
// //       fundSource: (data as any).fundSource ?? "petty",
// //     } as any);

// //     if (expense.paymentMode === "CASH") {
// //       // FIXED - the actual bug. This used to write
// //       // `${expense.category}: ...` directly, so an "Other" expense
// //       // with a custom label like "China Payment" showed up in the
// //       // ledger as the raw literal "other: China Payment description"
// //       // instead of "China Payment: description". resolveCategoryLabel()
// //       // now genuinely picks the custom label whenever one exists.
// //       const label = resolveCategoryLabel(
// //         expense.category,
// //         expense.customCategoryLabel,
// //       );
// //       await cashDrawerService.applyCashMovement({
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         account: expense.fundSource,
// //         amount: -Number(expense.amount),
// //         movementType: "expense",
// //         sourceType: "expense",
// //         sourceId: expense.id,
// //         performedBy: creator.userId,
// //         note: `${label}: ${expense.description || "no description"}`,
// //       });
// //     }

// //     return this.toSummary(expense);
// //   }

// //   // NEW - optional billType filter, additive and backward compatible:
// //   // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
// //   // the tagged column directly; "no_bill" filters on receiptUrl being
// //   // empty (the literal "no bill photo uploaded" case) rather than on
// //   // billType being null, because an OLDER receipt uploaded before this
// //   // field existed has a bill but no tag yet - that expense has a real
// //   // bill, so it shouldn't show up under "No Bill".
// //   async listExpenses(
// //     creator: CreatorContext,
// //     page = 1,
// //     pageSize = 20,
// //     billType?: "gst" | "non_gst" | "no_bill",
// //   ) {
// //     const where: any =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };

// //     if (billType === "gst" || billType === "non_gst") {
// //       where.billType = billType;
// //     } else if (billType === "no_bill") {
// //       where.receiptUrl = null;
// //     }

// //     const { rows, count } =
// //       await expenseRepository.findAndCountForTenantWithCreator(
// //         creator.tenantId,
// //         {
// //           where,
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["expenseDate", "DESC"]],
// //         },
// //       );

// //     return {
// //       expenses: rows.map((e) => this.toSummary(e)),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.ceil(count / pageSize),
// //       },
// //     };
// //   }

// //   async getExpenseById(creator: CreatorContext, expenseId: string) {
// //     const expense = await this.findAccessible(creator, expenseId);
// //     return this.toSummary(expense);
// //   }

// //   async updateExpense(
// //     creator: CreatorContext,
// //     expenseId: string,
// //     data: UpdateExpenseDTO,
// //   ) {
// //     const expense = await this.findAccessible(creator, expenseId);

// //     const { remarks, ...changes } = data;
// //     const previousData = this.toSummary(expense);
// //     const wasCashBefore = expense.paymentMode === "CASH";

// //     const updatePayload: any = {};
// //     if (changes.category !== undefined)
// //       updatePayload.category = changes.category;
// //     // Genuinely cleared whenever category or the label itself
// //     // changes, so stale custom text from a PREVIOUS "other" edit
// //     // can't linger if the category later moves off "other".
// //     if (
// //       (changes as any).customCategoryLabel !== undefined ||
// //       changes.category !== undefined
// //     ) {
// //       const effectiveCategory = changes.category ?? expense.category;
// //       updatePayload.customCategoryLabel =
// //         effectiveCategory === "other"
// //           ? ((changes as any).customCategoryLabel ??
// //             expense.customCategoryLabel)
// //           : null;
// //     }
// //     if (changes.amount !== undefined)
// //       updatePayload.amount = changes.amount.toFixed(2);
// //     if (changes.description !== undefined)
// //       updatePayload.description = changes.description;
// //     if (changes.expenseDate !== undefined)
// //       updatePayload.expenseDate = changes.expenseDate;
// //     if (changes.paymentMode !== undefined)
// //       updatePayload.paymentMode = changes.paymentMode;
// //     if (changes.receiptUrl !== undefined)
// //       updatePayload.receiptUrl = changes.receiptUrl;
// //     if ((changes as any).fundSource !== undefined)
// //       updatePayload.fundSource = (changes as any).fundSource;
// //     // NEW - re-normalized the same way createExpense does. Re-runs
// //     // whenever EITHER receiptUrl or billType is actually present in
// //     // this edit, using whichever value wasn't changed from the
// //     // existing row - so clearing receiptUrl on an edit also clears
// //     // billType, and changing just billType on an expense that already
// //     // has a receipt works too.
// //     if (
// //       changes.receiptUrl !== undefined ||
// //       (changes as any).billType !== undefined
// //     ) {
// //       const effectiveReceiptUrl =
// //         changes.receiptUrl !== undefined
// //           ? changes.receiptUrl
// //           : expense.receiptUrl;
// //       const effectiveBillType =
// //         (changes as any).billType !== undefined
// //           ? (changes as any).billType
// //           : expense.billType;
// //       updatePayload.billType = resolveBillType(
// //         effectiveReceiptUrl,
// //         effectiveBillType,
// //       );
// //     }

// //     const updated = await expenseRepository.updateForTenant(
// //       creator.tenantId,
// //       expenseId,
// //       updatePayload,
// //     );
// //     const newData = this.toSummary(updated!);

// //     const isCashNow = updated!.paymentMode === "CASH";
// //     if (wasCashBefore || isCashNow) {
// //       await cashDrawerService.reverseMovementsForSource(
// //         "expense",
// //         expenseId,
// //         creator.userId,
// //         `Expense edited: ${remarks || "no remarks given"}`,
// //       );
// //       if (isCashNow) {
// //         // FIXED - same resolved-label fix, applied on edit too.
// //         const label = resolveCategoryLabel(
// //           updated!.category,
// //           updated!.customCategoryLabel,
// //         );
// //         await cashDrawerService.applyCashMovement({
// //           tenantId: creator.tenantId,
// //           locationId: updated!.locationId,
// //           account: updated!.fundSource,
// //           amount: -Number(updated!.amount),
// //           movementType: "expense",
// //           sourceType: "expense",
// //           sourceId: expenseId,
// //           performedBy: creator.userId,
// //           note: `${label} (edited): ${updated!.description || "no description"}`,
// //         });
// //       }
// //     }

// //     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
// //       expenseId,
// //       editedBy: creator.userId,
// //       remarks,
// //       previousData,
// //       newData,
// //     } as any);

// //     return newData;
// //   }

// //   async getEditHistory(creator: CreatorContext, expenseId: string) {
// //     await this.findAccessible(creator, expenseId);
// //     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
// //       creator.tenantId,
// //       expenseId,
// //     );
// //     return logs.map((log) => ({
// //       id: log.id,
// //       editedBy: log.editedBy,
// //       editorName: (log as any).editor?.name ?? null,
// //       remarks: log.remarks,
// //       previousData: log.previousData,
// //       newData: log.newData,
// //       createdAt: log.createdAt,
// //     }));
// //   }

// //   async deleteExpense(tenantId: string, expenseId: string) {
// //     const expense = await expenseRepository.findByIdForTenant(
// //       tenantId,
// //       expenseId,
// //     );
// //     if (!expense) {
// //       throw new NotFoundError("Expense not found");
// //     }

// //     if (expense.paymentMode === "CASH") {
// //       await cashDrawerService.reverseMovementsForSource(
// //         "expense",
// //         expenseId,
// //         expense.createdBy,
// //         "Expense deleted",
// //       );
// //     }

// //     await expenseRepository.deleteForTenant(tenantId, expenseId);
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     expenseId: string,
// //   ): Promise<Expense> {
// //     const expense = await expenseRepository.findByIdForTenant(
// //       creator.tenantId,
// //       expenseId,
// //     );
// //     if (!expense) {
// //       throw new NotFoundError("Expense not found");
// //     }
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(expense.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's expenses",
// //       );
// //     }
// //     return expense;
// //   }

// //   private toSummary(expense: Expense) {
// //     return {
// //       id: expense.id,
// //       locationId: expense.locationId,
// //       category: expense.category,
// //       customCategoryLabel: expense.customCategoryLabel,
// //       amount: expense.amount,
// //       description: expense.description,
// //       expenseDate: expense.expenseDate,
// //       paymentMode: expense.paymentMode,
// //       fundSource: expense.fundSource,
// //       receiptUrl: expense.receiptUrl,
// //       // NEW
// //       billType: expense.billType,
// //       createdBy: expense.createdBy,
// //       creatorName: (expense as any).creator?.name ?? null,
// //     };
// //   }
// // }

// // export default new ExpenseService();

// // export default new ExpenseService();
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
// import cashDrawerService from "./cashDrawer.service";
// import expenseCategoryService from "./expenseCategory.service";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// // The cash-drawer ledger's "note" field is a permanent, immutable
// // string written once at movement time - it can never retroactively
// // benefit from categoryLabel logic that only exists in
// // expenseReport.service.ts. This resolves the SAME custom-label-aware
// // label at the exact moment the note is written, so "China Payment"
// // shows up in the ledger, not the raw "other" enum key.
// const CATEGORY_LABEL: Record<string, string> = {
//   rent: "Rent",
//   utilities: "Utilities",
//   salaries: "Salaries",
//   maintenance: "Maintenance",
//   inventory: "Inventory",
//   marketing: "Marketing",
//   other: "Other",
// };

// function resolveCategoryLabel(
//   category: string,
//   customCategoryLabel: string | null | undefined,
// ) {
//   if (category === "other" && customCategoryLabel) return customCategoryLabel;
//   return CATEGORY_LABEL[category] ?? category;
// }

// // NEW - the one rule that keeps billType honest everywhere it's
// // written: it can only ever be "gst" or "non_gst" when a receiptUrl
// // actually exists alongside it. A bill type with no bill photo makes
// // no sense, so rather than trust the client to never send that
// // combination, this normalizes it server-side on every create/update.
// function resolveBillType(
//   receiptUrl: string | null | undefined,
//   billType: "gst" | "non_gst" | null | undefined,
// ): "gst" | "non_gst" | null {
//   if (!receiptUrl) return null;
//   return billType ?? null;
// }

// class ExpenseService {
//   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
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

//     // NEW - a typed custom name is stored in the owner's own spelling if
//     // it matches a managed category. Never throws (falls back to the typed
//     // text), so it cannot block saving an expense or its cash-drawer entry.
//     const customLabel =
//       data.category === "other" && (data as any).customCategoryLabel
//         ? await expenseCategoryService.canonicalLabel(
//             creator.tenantId,
//             (data as any).customCategoryLabel,
//           )
//         : null;

//     const expense = await expenseRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       category: data.category,
//       // Only genuinely stored when category is "other". The DTO's own
//       // refine() already guarantees this is present and non-empty
//       // whenever category === "other", so no extra validation needed
//       // here.
//       customCategoryLabel: data.category === "other" ? customLabel : null,
//       amount: data.amount.toFixed(2),
//       description: data.description ?? null,
//       expenseDate: data.expenseDate,
//       paymentMode: data.paymentMode ?? null,
//       receiptUrl: data.receiptUrl ?? null,
//       // NEW - normalized through resolveBillType so it's never set
//       // without a receiptUrl.
//       billType: resolveBillType(data.receiptUrl, (data as any).billType),
//       createdBy: creator.userId,
//       fundSource: (data as any).fundSource ?? "petty",
//     } as any);

//     if (expense.paymentMode === "CASH") {
//       // FIXED - the actual bug. This used to write
//       // `${expense.category}: ...` directly, so an "Other" expense
//       // with a custom label like "China Payment" showed up in the
//       // ledger as the raw literal "other: China Payment description"
//       // instead of "China Payment: description". resolveCategoryLabel()
//       // now genuinely picks the custom label whenever one exists.
//       const label = resolveCategoryLabel(
//         expense.category,
//         expense.customCategoryLabel,
//       );
//       await cashDrawerService.applyCashMovement({
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         account: expense.fundSource,
//         amount: -Number(expense.amount),
//         movementType: "expense",
//         sourceType: "expense",
//         sourceId: expense.id,
//         performedBy: creator.userId,
//         note: `${label}: ${expense.description || "no description"}`,
//       });
//     }

//     return this.toSummary(expense);
//   }

//   // NEW - optional billType filter, additive and backward compatible:
//   // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
//   // the tagged column directly; "no_bill" filters on receiptUrl being
//   // empty (the literal "no bill photo uploaded" case) rather than on
//   // billType being null, because an OLDER receipt uploaded before this
//   // field existed has a bill but no tag yet - that expense has a real
//   // bill, so it shouldn't show up under "No Bill".
//   async listExpenses(
//     creator: CreatorContext,
//     page = 1,
//     pageSize = 20,
//     billType?: "gst" | "non_gst" | "no_bill",
//   ) {
//     const where: any =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };

//     if (billType === "gst" || billType === "non_gst") {
//       where.billType = billType;
//     } else if (billType === "no_bill") {
//       where.receiptUrl = null;
//     }

//     const { rows, count } =
//       await expenseRepository.findAndCountForTenantWithCreator(
//         creator.tenantId,
//         {
//           where,
//           limit: pageSize,
//           offset: (page - 1) * pageSize,
//           order: [["expenseDate", "DESC"]],
//         },
//       );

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

//   async updateExpense(
//     creator: CreatorContext,
//     expenseId: string,
//     data: UpdateExpenseDTO,
//   ) {
//     const expense = await this.findAccessible(creator, expenseId);

//     const { remarks, ...changes } = data;
//     const previousData = this.toSummary(expense);
//     const wasCashBefore = expense.paymentMode === "CASH";

//     const updatePayload: any = {};
//     if (changes.category !== undefined)
//       updatePayload.category = changes.category;
//     // Genuinely cleared whenever category or the label itself
//     // changes, so stale custom text from a PREVIOUS "other" edit
//     // can't linger if the category later moves off "other".
//     if (
//       (changes as any).customCategoryLabel !== undefined ||
//       changes.category !== undefined
//     ) {
//       const effectiveCategory = changes.category ?? expense.category;
//       let nextLabel =
//         (changes as any).customCategoryLabel ?? expense.customCategoryLabel;
//       // NEW - same canonical-spelling rule as createExpense.
//       if (effectiveCategory === "other" && nextLabel) {
//         nextLabel = await expenseCategoryService.canonicalLabel(
//           creator.tenantId,
//           nextLabel,
//         );
//       }
//       updatePayload.customCategoryLabel =
//         effectiveCategory === "other" ? nextLabel : null;
//     }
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
//     if ((changes as any).fundSource !== undefined)
//       updatePayload.fundSource = (changes as any).fundSource;
//     // NEW - re-normalized the same way createExpense does. Re-runs
//     // whenever EITHER receiptUrl or billType is actually present in
//     // this edit, using whichever value wasn't changed from the
//     // existing row - so clearing receiptUrl on an edit also clears
//     // billType, and changing just billType on an expense that already
//     // has a receipt works too.
//     if (
//       changes.receiptUrl !== undefined ||
//       (changes as any).billType !== undefined
//     ) {
//       const effectiveReceiptUrl =
//         changes.receiptUrl !== undefined
//           ? changes.receiptUrl
//           : expense.receiptUrl;
//       const effectiveBillType =
//         (changes as any).billType !== undefined
//           ? (changes as any).billType
//           : expense.billType;
//       updatePayload.billType = resolveBillType(
//         effectiveReceiptUrl,
//         effectiveBillType,
//       );
//     }

//     const updated = await expenseRepository.updateForTenant(
//       creator.tenantId,
//       expenseId,
//       updatePayload,
//     );
//     const newData = this.toSummary(updated!);

//     const isCashNow = updated!.paymentMode === "CASH";
//     if (wasCashBefore || isCashNow) {
//       await cashDrawerService.reverseMovementsForSource(
//         "expense",
//         expenseId,
//         creator.userId,
//         `Expense edited: ${remarks || "no remarks given"}`,
//       );
//       if (isCashNow) {
//         // FIXED - same resolved-label fix, applied on edit too.
//         const label = resolveCategoryLabel(
//           updated!.category,
//           updated!.customCategoryLabel,
//         );
//         await cashDrawerService.applyCashMovement({
//           tenantId: creator.tenantId,
//           locationId: updated!.locationId,
//           account: updated!.fundSource,
//           amount: -Number(updated!.amount),
//           movementType: "expense",
//           sourceType: "expense",
//           sourceId: expenseId,
//           performedBy: creator.userId,
//           note: `${label} (edited): ${updated!.description || "no description"}`,
//         });
//       }
//     }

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
//     await this.findAccessible(creator, expenseId);
//     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     return logs.map((log) => ({
//       id: log.id,
//       editedBy: log.editedBy,
//       editorName: (log as any).editor?.name ?? null,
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

//     if (expense.paymentMode === "CASH") {
//       await cashDrawerService.reverseMovementsForSource(
//         "expense",
//         expenseId,
//         expense.createdBy,
//         "Expense deleted",
//       );
//     }

//     await expenseRepository.deleteForTenant(tenantId, expenseId);
//   }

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
//       customCategoryLabel: expense.customCategoryLabel,
//       amount: expense.amount,
//       description: expense.description,
//       expenseDate: expense.expenseDate,
//       paymentMode: expense.paymentMode,
//       fundSource: expense.fundSource,
//       receiptUrl: expense.receiptUrl,
//       // NEW
//       billType: expense.billType,
//       createdBy: expense.createdBy,
//       creatorName: (expense as any).creator?.name ?? null,
//     };
//   }
// }

// export default new ExpenseService();

// // export default new ExpenseService();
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
// import cashDrawerService from "./cashDrawer.service";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// // The cash-drawer ledger's "note" field is a permanent, immutable
// // string written once at movement time - it can never retroactively
// // benefit from categoryLabel logic that only exists in
// // expenseReport.service.ts. This resolves the SAME custom-label-aware
// // label at the exact moment the note is written, so "China Payment"
// // shows up in the ledger, not the raw "other" enum key.
// const CATEGORY_LABEL: Record<string, string> = {
//   rent: "Rent",
//   utilities: "Utilities",
//   salaries: "Salaries",
//   maintenance: "Maintenance",
//   inventory: "Inventory",
//   marketing: "Marketing",
//   other: "Other",
// };

// function resolveCategoryLabel(
//   category: string,
//   customCategoryLabel: string | null | undefined,
// ) {
//   if (category === "other" && customCategoryLabel) return customCategoryLabel;
//   return CATEGORY_LABEL[category] ?? category;
// }

// // NEW - the one rule that keeps billType honest everywhere it's
// // written: it can only ever be "gst" or "non_gst" when a receiptUrl
// // actually exists alongside it. A bill type with no bill photo makes
// // no sense, so rather than trust the client to never send that
// // combination, this normalizes it server-side on every create/update.
// function resolveBillType(
//   receiptUrl: string | null | undefined,
//   billType: "gst" | "non_gst" | null | undefined,
// ): "gst" | "non_gst" | null {
//   if (!receiptUrl) return null;
//   return billType ?? null;
// }

// class ExpenseService {
//   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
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
//       // Only genuinely stored when category is "other". The DTO's own
//       // refine() already guarantees this is present and non-empty
//       // whenever category === "other", so no extra validation needed
//       // here.
//       customCategoryLabel:
//         data.category === "other" ? (data as any).customCategoryLabel : null,
//       amount: data.amount.toFixed(2),
//       description: data.description ?? null,
//       expenseDate: data.expenseDate,
//       paymentMode: data.paymentMode ?? null,
//       receiptUrl: data.receiptUrl ?? null,
//       // NEW - normalized through resolveBillType so it's never set
//       // without a receiptUrl.
//       billType: resolveBillType(data.receiptUrl, (data as any).billType),
//       createdBy: creator.userId,
//       fundSource: (data as any).fundSource ?? "petty",
//     } as any);

//     if (expense.paymentMode === "CASH") {
//       // FIXED - the actual bug. This used to write
//       // `${expense.category}: ...` directly, so an "Other" expense
//       // with a custom label like "China Payment" showed up in the
//       // ledger as the raw literal "other: China Payment description"
//       // instead of "China Payment: description". resolveCategoryLabel()
//       // now genuinely picks the custom label whenever one exists.
//       const label = resolveCategoryLabel(
//         expense.category,
//         expense.customCategoryLabel,
//       );
//       await cashDrawerService.applyCashMovement({
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         account: expense.fundSource,
//         amount: -Number(expense.amount),
//         movementType: "expense",
//         sourceType: "expense",
//         sourceId: expense.id,
//         performedBy: creator.userId,
//         note: `${label}: ${expense.description || "no description"}`,
//       });
//     }

//     return this.toSummary(expense);
//   }

//   // NEW - optional billType filter, additive and backward compatible:
//   // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
//   // the tagged column directly; "no_bill" filters on receiptUrl being
//   // empty (the literal "no bill photo uploaded" case) rather than on
//   // billType being null, because an OLDER receipt uploaded before this
//   // field existed has a bill but no tag yet - that expense has a real
//   // bill, so it shouldn't show up under "No Bill".
//   async listExpenses(
//     creator: CreatorContext,
//     page = 1,
//     pageSize = 20,
//     billType?: "gst" | "non_gst" | "no_bill",
//   ) {
//     const where: any =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };

//     if (billType === "gst" || billType === "non_gst") {
//       where.billType = billType;
//     } else if (billType === "no_bill") {
//       where.receiptUrl = null;
//     }

//     const { rows, count } =
//       await expenseRepository.findAndCountForTenantWithCreator(
//         creator.tenantId,
//         {
//           where,
//           limit: pageSize,
//           offset: (page - 1) * pageSize,
//           order: [["expenseDate", "DESC"]],
//         },
//       );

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

//   async updateExpense(
//     creator: CreatorContext,
//     expenseId: string,
//     data: UpdateExpenseDTO,
//   ) {
//     const expense = await this.findAccessible(creator, expenseId);

//     const { remarks, ...changes } = data;
//     const previousData = this.toSummary(expense);
//     const wasCashBefore = expense.paymentMode === "CASH";

//     const updatePayload: any = {};
//     if (changes.category !== undefined)
//       updatePayload.category = changes.category;
//     // Genuinely cleared whenever category or the label itself
//     // changes, so stale custom text from a PREVIOUS "other" edit
//     // can't linger if the category later moves off "other".
//     if (
//       (changes as any).customCategoryLabel !== undefined ||
//       changes.category !== undefined
//     ) {
//       const effectiveCategory = changes.category ?? expense.category;
//       updatePayload.customCategoryLabel =
//         effectiveCategory === "other"
//           ? ((changes as any).customCategoryLabel ??
//             expense.customCategoryLabel)
//           : null;
//     }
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
//     if ((changes as any).fundSource !== undefined)
//       updatePayload.fundSource = (changes as any).fundSource;
//     // NEW - re-normalized the same way createExpense does. Re-runs
//     // whenever EITHER receiptUrl or billType is actually present in
//     // this edit, using whichever value wasn't changed from the
//     // existing row - so clearing receiptUrl on an edit also clears
//     // billType, and changing just billType on an expense that already
//     // has a receipt works too.
//     if (
//       changes.receiptUrl !== undefined ||
//       (changes as any).billType !== undefined
//     ) {
//       const effectiveReceiptUrl =
//         changes.receiptUrl !== undefined
//           ? changes.receiptUrl
//           : expense.receiptUrl;
//       const effectiveBillType =
//         (changes as any).billType !== undefined
//           ? (changes as any).billType
//           : expense.billType;
//       updatePayload.billType = resolveBillType(
//         effectiveReceiptUrl,
//         effectiveBillType,
//       );
//     }

//     const updated = await expenseRepository.updateForTenant(
//       creator.tenantId,
//       expenseId,
//       updatePayload,
//     );
//     const newData = this.toSummary(updated!);

//     const isCashNow = updated!.paymentMode === "CASH";
//     if (wasCashBefore || isCashNow) {
//       await cashDrawerService.reverseMovementsForSource(
//         "expense",
//         expenseId,
//         creator.userId,
//         `Expense edited: ${remarks || "no remarks given"}`,
//       );
//       if (isCashNow) {
//         // FIXED - same resolved-label fix, applied on edit too.
//         const label = resolveCategoryLabel(
//           updated!.category,
//           updated!.customCategoryLabel,
//         );
//         await cashDrawerService.applyCashMovement({
//           tenantId: creator.tenantId,
//           locationId: updated!.locationId,
//           account: updated!.fundSource,
//           amount: -Number(updated!.amount),
//           movementType: "expense",
//           sourceType: "expense",
//           sourceId: expenseId,
//           performedBy: creator.userId,
//           note: `${label} (edited): ${updated!.description || "no description"}`,
//         });
//       }
//     }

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
//     await this.findAccessible(creator, expenseId);
//     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     return logs.map((log) => ({
//       id: log.id,
//       editedBy: log.editedBy,
//       editorName: (log as any).editor?.name ?? null,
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

//     if (expense.paymentMode === "CASH") {
//       await cashDrawerService.reverseMovementsForSource(
//         "expense",
//         expenseId,
//         expense.createdBy,
//         "Expense deleted",
//       );
//     }

//     await expenseRepository.deleteForTenant(tenantId, expenseId);
//   }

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
//       customCategoryLabel: expense.customCategoryLabel,
//       amount: expense.amount,
//       description: expense.description,
//       expenseDate: expense.expenseDate,
//       paymentMode: expense.paymentMode,
//       fundSource: expense.fundSource,
//       receiptUrl: expense.receiptUrl,
//       // NEW
//       billType: expense.billType,
//       createdBy: expense.createdBy,
//       creatorName: (expense as any).creator?.name ?? null,
//     };
//   }
// }

// export default new ExpenseService();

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
import cashDrawerService from "./cashDrawer.service";
import { Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import expenseCategoryService from "./expenseCategory.service";

// NEW - the calendar day (YYYY-MM-DD) of a moment in India time.
const istDay = (d: Date | string): string =>
  new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const locationRepository = new LocationRepository();

// The cash-drawer ledger's "note" field is a permanent, immutable
// string written once at movement time - it can never retroactively
// benefit from categoryLabel logic that only exists in
// expenseReport.service.ts. This resolves the SAME custom-label-aware
// label at the exact moment the note is written, so "China Payment"
// shows up in the ledger, not the raw "other" enum key.
const CATEGORY_LABEL: Record<string, string> = {
  rent: "Rent",
  utilities: "Utilities",
  salaries: "Salaries",
  maintenance: "Maintenance",
  inventory: "Inventory",
  marketing: "Marketing",
  other: "Other",
};

function resolveCategoryLabel(
  category: string,
  customCategoryLabel: string | null | undefined,
) {
  if (category === "other" && customCategoryLabel) return customCategoryLabel;
  return CATEGORY_LABEL[category] ?? category;
}

// NEW - the one rule that keeps billType honest everywhere it's
// written: it can only ever be "gst" or "non_gst" when a receiptUrl
// actually exists alongside it. A bill type with no bill photo makes
// no sense, so rather than trust the client to never send that
// combination, this normalizes it server-side on every create/update.
function resolveBillType(
  receiptUrl: string | null | undefined,
  billType: "gst" | "non_gst" | null | undefined,
): "gst" | "non_gst" | null {
  if (!receiptUrl) return null;
  return billType ?? null;
}

// Runs an expense change and its cash-drawer entry as ONE transaction. When
// the drawer refuses (not enough cash / day closed), nothing is saved and the
// message says so plainly - a cashier or manager must never be left guessing
// whether the expense "went through".
function drawerTx<T>(fn: (t: Transaction) => Promise<T>): Promise<T> {
  return sequelize.transaction(fn).catch((e: any) => {
    if (
      e instanceof BadRequestError &&
      /balance negative/i.test(String(e.message))
    ) {
      throw new BadRequestError(
        `${e.message} Nothing was saved. Add cash to the drawer first, or choose another payment mode for this expense.`,
      );
    }
    throw e;
  });
}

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

    // NEW - a typed custom name is stored in the owner's own spelling if
    // it matches a managed category. Never throws (falls back to the typed
    // text), so it cannot block saving an expense or its cash-drawer entry.
    const customLabel =
      data.category === "other" && (data as any).customCategoryLabel
        ? await expenseCategoryService.canonicalLabel(
            creator.tenantId,
            (data as any).customCategoryLabel,
          )
        : null;

    // FIXED (expense <-> cash drawer mismatch) - the expense row and its
    // cash-drawer entry now save in ONE transaction. Before, the expense was
    // saved first and the drawer entry second, so when the drawer didn't have
    // enough cash the drawer refused ("balance negative") but the expense row
    // was already saved - it showed up in Expenses/reports while the drawer
    // never moved, and a retry then created a second copy. Now either both
    // happen or neither does.
    const expense = await drawerTx(async (t) => {
      const created = await expenseRepository.createForTenant(
        creator.tenantId,
        {
          locationId: data.locationId,
          category: data.category,
          // Only genuinely stored when category is "other". The DTO's own
          // refine() already guarantees this is present and non-empty
          // whenever category === "other", so no extra validation needed
          // here.
          customCategoryLabel: data.category === "other" ? customLabel : null,
          amount: data.amount.toFixed(2),
          description: data.description ?? null,
          expenseDate: data.expenseDate,
          paymentMode: data.paymentMode ?? null,
          receiptUrl: data.receiptUrl ?? null,
          // NEW - normalized through resolveBillType so it's never set
          // without a receiptUrl.
          billType: resolveBillType(data.receiptUrl, (data as any).billType),
          createdBy: creator.userId,
          fundSource: (data as any).fundSource ?? "petty",
        } as any,
        { transaction: t },
      );

      if (created.paymentMode === "CASH") {
        // FIXED - the actual bug. This used to write
        // `${expense.category}: ...` directly, so an "Other" expense
        // with a custom label like "China Payment" showed up in the
        // ledger as the raw literal "other: China Payment description"
        // instead of "China Payment: description". resolveCategoryLabel()
        // now genuinely picks the custom label whenever one exists.
        const label = resolveCategoryLabel(
          created.category,
          created.customCategoryLabel,
        );
        await cashDrawerService.applyCashMovementInTx(
          {
            tenantId: creator.tenantId,
            locationId: data.locationId,
            account: created.fundSource,
            amount: -Number(created.amount),
            movementType: "expense",
            sourceType: "expense",
            sourceId: created.id,
            performedBy: creator.userId,
            note: `${label}: ${created.description || "no description"}`,
          },
          t,
        );
      }
      return created;
    });

    return this.toSummary(expense);
  }

  // NEW - optional billType filter, additive and backward compatible:
  // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
  // the tagged column directly; "no_bill" filters on receiptUrl being
  // empty (the literal "no bill photo uploaded" case) rather than on
  // billType being null, because an OLDER receipt uploaded before this
  // field existed has a bill but no tag yet - that expense has a real
  // bill, so it shouldn't show up under "No Bill".
  async listExpenses(
    creator: CreatorContext,
    page = 1,
    pageSize = 20,
    billType?: "gst" | "non_gst" | "no_bill",
  ) {
    const where: any =
      creator.role === "tenant_super_admin"
        ? {}
        : { locationId: creator.locationIds };

    if (billType === "gst" || billType === "non_gst") {
      where.billType = billType;
    } else if (billType === "no_bill") {
      where.receiptUrl = null;
    }

    const { rows, count } =
      await expenseRepository.findAndCountForTenantWithCreator(
        creator.tenantId,
        {
          where,
          limit: pageSize,
          offset: (page - 1) * pageSize,
          order: [["expenseDate", "DESC"]],
        },
      );

    return {
      // NEW - moneyLocked tells the screen to grey out amount / mode / Pay From /
      // date (the server enforces it too).
      expenses: rows.map((e) => ({
        ...this.toSummary(e),
        moneyLocked: istDay(e.createdAt) !== istDay(new Date()),
      })),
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
    const wasCashBefore = expense.paymentMode === "CASH";

    // NEW - money fields are frozen once the business day (IST) in which the
    // expense was entered is over. Past days' drawer / EOD figures were
    // already closed on those numbers; changing them later silently rewrote
    // history. Category, reason and bill photo never touch the drawer, so
    // they stay editable for ever. The super admin can still change anything.
    const moneyChanged =
      (changes.amount !== undefined &&
        Math.abs(Number(changes.amount) - Number(expense.amount)) > 0.004) ||
      (changes.paymentMode !== undefined &&
        changes.paymentMode !== expense.paymentMode) ||
      ((changes as any).fundSource !== undefined &&
        (changes as any).fundSource !== expense.fundSource) ||
      (changes.expenseDate !== undefined &&
        String(changes.expenseDate).slice(0, 10) !==
          String(expense.expenseDate).slice(0, 10));
    if (
      moneyChanged &&
      creator.role !== "tenant_super_admin" &&
      istDay(expense.createdAt) !== istDay(new Date())
    ) {
      throw new ForbiddenError(
        "Amount, payment mode, Pay From and date can only be changed on the day the expense was entered. You can still edit the category, reason and bill photo. For a wrong amount, ask the super admin.",
      );
    }

    const updatePayload: any = {};
    if (changes.category !== undefined)
      updatePayload.category = changes.category;
    // Genuinely cleared whenever category or the label itself
    // changes, so stale custom text from a PREVIOUS "other" edit
    // can't linger if the category later moves off "other".
    if (
      (changes as any).customCategoryLabel !== undefined ||
      changes.category !== undefined
    ) {
      const effectiveCategory = changes.category ?? expense.category;
      let nextLabel =
        (changes as any).customCategoryLabel ?? expense.customCategoryLabel;
      // NEW - same canonical-spelling rule as createExpense.
      if (effectiveCategory === "other" && nextLabel) {
        nextLabel = await expenseCategoryService.canonicalLabel(
          creator.tenantId,
          nextLabel,
        );
      }
      updatePayload.customCategoryLabel =
        effectiveCategory === "other" ? nextLabel : null;
    }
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
    if ((changes as any).fundSource !== undefined)
      updatePayload.fundSource = (changes as any).fundSource;
    // NEW - re-normalized the same way createExpense does. Re-runs
    // whenever EITHER receiptUrl or billType is actually present in
    // this edit, using whichever value wasn't changed from the
    // existing row - so clearing receiptUrl on an edit also clears
    // billType, and changing just billType on an expense that already
    // has a receipt works too.
    if (
      changes.receiptUrl !== undefined ||
      (changes as any).billType !== undefined
    ) {
      const effectiveReceiptUrl =
        changes.receiptUrl !== undefined
          ? changes.receiptUrl
          : expense.receiptUrl;
      const effectiveBillType =
        (changes as any).billType !== undefined
          ? (changes as any).billType
          : expense.billType;
      updatePayload.billType = resolveBillType(
        effectiveReceiptUrl,
        effectiveBillType,
      );
    }

    // FIXED - the edit, the undo of the old drawer entry and the new drawer
    // entry are ONE transaction now. Before, a bigger amount than the drawer
    // could take was refused AFTER the old amount had already been handed back
    // to the drawer, so the expense stayed and the drawer got free cash.
    const updated = await drawerTx(async (t) => {
      const upd = await expenseRepository.updateForTenant(
        creator.tenantId,
        expenseId,
        updatePayload,
        { transaction: t },
      );

      const isCashNow = upd!.paymentMode === "CASH";
      // CHANGED - the drawer is touched only when the money part changed
      // (amount / mode / Pay From / date). A category, reason or photo edit
      // leaves the drawer alone, so it cannot move an old entry to today.
      if (moneyChanged && (wasCashBefore || isCashNow)) {
        await cashDrawerService.reverseMovementsForSourceInTx(
          "expense",
          expenseId,
          creator.userId,
          `Expense edited: ${remarks || "no remarks given"}`,
          t,
        );
        if (isCashNow) {
          // FIXED - same resolved-label fix, applied on edit too.
          const label = resolveCategoryLabel(
            upd!.category,
            upd!.customCategoryLabel,
          );
          await cashDrawerService.applyCashMovementInTx(
            {
              tenantId: creator.tenantId,
              locationId: upd!.locationId,
              account: upd!.fundSource,
              amount: -Number(upd!.amount),
              movementType: "expense",
              sourceType: "expense",
              sourceId: expenseId,
              performedBy: creator.userId,
              note: `${label} (edited): ${upd!.description || "no description"}`,
            },
            t,
          );
        }
      }
      return upd;
    });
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
      editorName: (log as any).editor?.name ?? null,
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

    // FIXED - hand the cash back and delete the row in ONE transaction, so a
    // failed delete can never leave the drawer with money that is still
    // logged as spent (or the reverse).
    await drawerTx(async (t) => {
      if (expense.paymentMode === "CASH") {
        await cashDrawerService.reverseMovementsForSourceInTx(
          "expense",
          expenseId,
          expense.createdBy,
          "Expense deleted",
          t,
        );
      }
      await expenseRepository.deleteForTenant(tenantId, expenseId, {
        transaction: t,
      });
    });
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
      customCategoryLabel: expense.customCategoryLabel,
      amount: expense.amount,
      description: expense.description,
      expenseDate: expense.expenseDate,
      paymentMode: expense.paymentMode,
      fundSource: expense.fundSource,
      receiptUrl: expense.receiptUrl,
      // NEW
      billType: expense.billType,
      createdBy: expense.createdBy,
      creatorName: (expense as any).creator?.name ?? null,
    };
  }
}

export default new ExpenseService();

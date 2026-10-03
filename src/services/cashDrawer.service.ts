// // // export default new CashDrawerService();
// // import { Op, Transaction } from "sequelize";
// // import sequelize from "../db/models/sequelize";
// // import CashDrawerBalance from "../db/models/cashDrawerBalance";
// // import CashDrawerLedger, {
// //   CashMovementType,
// // } from "../db/models/cashDrawerLedger";
// // import CashDrawerDay from "../db/models/cashDrawerDay";
// // import User from "../db/models/user";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   //   NotFoundError,
// // } from "../utils/errors/app.error";

// // type Account = "main" | "petty";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ApplyMovementParams {
// //   tenantId: string;
// //   locationId: string;
// //   account: Account;
// //   amount: number; // signed - positive=inflow, negative=outflow
// //   movementType: CashMovementType;
// //   sourceType:
// //     | "wallet_transaction"
// //     | "expense"
// //     | "transfer"
// //     | "manual"
// //     | "opening";
// //   sourceId?: string | null;
// //   performedBy?: string | null;
// //   note?: string | null;
// //   entryDate?: string; // defaults to today
// //   allowNegative?: boolean;
// // }

// // // The actual fix for the "No connection to the server" incident.
// // // Serializes cash movements per (tenant, location, account) in this
// // // process's own memory. Several near-simultaneous cash recharges at
// // // one branch were each opening their own DB transaction and piling
// // // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // // one row per branch+account) - many connections all "open but
// // // blocked waiting for a lock" put the same pressure on the DB server
// // // as a too-small pool, regardless of what pool.max is actually
// // // configured to. Now only one DB transaction for a given balance row
// // // is ever in flight from this process; everything else queues
// // // cheaply in memory instead of holding a DB connection hostage.
// // //
// // // Note: this protects a single running server instance. If this app
// // // is ever scaled to multiple instances/replicas, the DB-level row
// // // lock inside applyCashMovementLocked() remains the correctness
// // // guarantee across instances - this queue is a performance layer on
// // // top of it, not a replacement for it.
// // const movementQueues = new Map<string, Promise<unknown>>();

// // function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
// //   const previous = movementQueues.get(key) ?? Promise.resolve();
// //   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
// //   // Store a version that never rejects, so one failed movement never
// //   // poisons the queue for the NEXT caller on the same key.
// //   movementQueues.set(
// //     key,
// //     run.catch(() => undefined),
// //   );
// //   return run;
// // }

// // class CashDrawerService {
// //   // ══════════════════════════════════════════════════════════════
// //   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
// //   // cash sales, expenses, transfers, manual adjustments, opening
// //   // seeds - goes through this one function. No other code anywhere
// //   // is allowed to touch cash_drawer_balances directly.
// //   // ══════════════════════════════════════════════════════════════
// //   async applyCashMovement(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
// //     return serializeMovement(key, () => this.applyCashMovementLocked(params));
// //   }

// //   private async applyCashMovementLocked(
// //     params: ApplyMovementParams,
// //   ): Promise<CashDrawerLedger> {
// //     const entryDate = params.entryDate ?? new Date().toISOString().slice(0, 10);

// //     // Quick unlocked pre-check, outside the transaction - keeps the
// //     // actual lock-holding transaction below as short as possible.
// //     const dayCheck = await CashDrawerDay.findOne({
// //       where: {
// //         tenantId: params.tenantId,
// //         locationId: params.locationId,
// //         drawerDate: entryDate,
// //       },
// //     });
// //     if (dayCheck && dayCheck.status === "closed") {
// //       throw new BadRequestError(
// //         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
// //       );
// //     }

// //     return sequelize.transaction(async (t: Transaction) => {
// //       // Row-lock the balance record - this is what makes two
// //       // simultaneous expenses/transfers safe. FOR UPDATE blocks any
// //       // other transaction from reading this same row until this one
// //       // commits or rolls back. Now serialized in-process too (above),
// //       // so this lock is genuinely rarely contended in practice.
// //       let balanceRow = await CashDrawerBalance.findOne({
// //         where: {
// //           tenantId: params.tenantId,
// //           locationId: params.locationId,
// //           account: params.account,
// //         },
// //         transaction: t,
// //         lock: t.LOCK.UPDATE,
// //       });

// //       if (!balanceRow) {
// //         // First-ever movement for this branch+account - genuinely
// //         // only legitimate for an "opening" seed.
// //         if (params.sourceType !== "opening") {
// //           throw new BadRequestError(
// //             "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //           );
// //         }
// //         balanceRow = await CashDrawerBalance.create(
// //           {
// //             tenantId: params.tenantId,
// //             locationId: params.locationId,
// //             account: params.account,
// //             currentBalance: "0.00",
// //           } as any,
// //           { transaction: t },
// //         );
// //       }

// //       const currentBalance = parseFloat(balanceRow.currentBalance);
// //       const newBalance = Number((currentBalance + params.amount).toFixed(2));

// //       if (newBalance < 0 && !params.allowNegative) {
// //         throw new BadRequestError(
// //           `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
// //         );
// //       }

// //       await balanceRow.update(
// //         { currentBalance: newBalance.toFixed(2) },
// //         { transaction: t },
// //       );

// //       return CashDrawerLedger.create(
// //         {
// //           tenantId: params.tenantId,
// //           locationId: params.locationId,
// //           entryDate,
// //           account: params.account,
// //           movementType: params.movementType,
// //           amount: params.amount.toFixed(2),
// //           balanceAfter: newBalance.toFixed(2),
// //           sourceType: params.sourceType,
// //           sourceId: params.sourceId ?? null,
// //           performedBy: params.performedBy ?? null,
// //           note: params.note ?? null,
// //         } as any,
// //         { transaction: t },
// //       );
// //     });
// //   }

// //   // Reverses every still-active ledger entry tied to a given source
// //   // (an expense being edited/deleted, a wallet transaction being
// //   // reversed) by inserting offsetting entries - never touches the
// //   // original rows.
// //   async reverseMovementsForSource(
// //     sourceType: "wallet_transaction" | "expense",
// //     sourceId: string,
// //     performedBy: string | null,
// //     note: string,
// //   ) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { sourceType, sourceId },
// //     });
// //     const netByAccount: Record<string, number> = {};
// //     for (const e of entries) {
// //       netByAccount[e.account] =
// //         (netByAccount[e.account] || 0) + parseFloat(e.amount);
// //     }
// //     for (const [account, net] of Object.entries(netByAccount)) {
// //       if (Math.abs(net) < 0.005) continue;
// //       const sample = entries.find((e) => e.account === account)!;
// //       const reversalType: CashMovementType =
// //         sourceType === "wallet_transaction"
// //           ? "cash_sale_reversal"
// //           : "expense_reversal";
// //       await this.applyCashMovement({
// //         tenantId: sample.tenantId,
// //         locationId: sample.locationId,
// //         account: account as Account,
// //         amount: -net,
// //         movementType: reversalType,
// //         sourceType,
// //         sourceId,
// //         performedBy,
// //         note,
// //         allowNegative: true,
// //       });
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Called from WalletTransaction's Sequelize hooks (see
// //   // src/services/cashDrawerHooks.service.ts) - never called directly
// //   // by any controller.
// //   // ══════════════════════════════════════════════════════════════
// //   async recordCashSaleFromTransaction(tx: {
// //     id: string;
// //     tenantId: string;
// //     locationId: string;
// //     type: string;
// //     paymentMode: string | null;
// //     finalAmount: string;
// //     isReversed: boolean;
// //     cashierId: string | null;
// //   }) {
// //     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
// //     if (!isRevenueType || tx.paymentMode !== "CASH" || tx.isReversed) return;

// //     const already = await CashDrawerLedger.findOne({
// //       where: {
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         movementType: "cash_sale",
// //       },
// //     });
// //     if (already) return;

// //     try {
// //       await this.applyCashMovement({
// //         tenantId: tx.tenantId,
// //         locationId: tx.locationId,
// //         account: "main",
// //         amount: Number(tx.finalAmount),
// //         movementType: "cash_sale",
// //         sourceType: "wallet_transaction",
// //         sourceId: tx.id,
// //         performedBy: tx.cashierId,
// //         note: `Cash ${tx.type}`,
// //         allowNegative: true,
// //       });
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to record cash sale:", err);
// //     }
// //   }

// //   async reverseCashSaleForTransaction(
// //     transactionId: string,
// //     performedBy: string | null,
// //   ) {
// //     try {
// //       await this.reverseMovementsForSource(
// //         "wallet_transaction",
// //         transactionId,
// //         performedBy,
// //         "Transaction reversed",
// //       );
// //     } catch (err) {
// //       console.error("[CashDrawer] Failed to reverse cash sale:", err);
// //     }
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Public API - called from cashDrawer.controller.ts
// //   // ══════════════════════════════════════════════════════════════

// //   private assertCanAccess(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only manage your own branch's cash drawer",
// //       );
// //     }
// //   }

// //   async getBalances(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const rows = await CashDrawerBalance.findAll({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     const main = rows.find((r) => r.account === "main");
// //     const petty = rows.find((r) => r.account === "petty");
// //     return {
// //       initialized: rows.length > 0,
// //       main: main ? Number(main.currentBalance) : 0,
// //       petty: petty ? Number(petty.currentBalance) : 0,
// //     };
// //   }

// //   async initializeDrawer(
// //     creator: CreatorContext,
// //     locationId: string,
// //     openingMain: number,
// //     openingPetty: number,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can set up a branch's cash drawer",
// //       );
// //     }
// //     const existing = await CashDrawerBalance.findOne({
// //       where: { tenantId: creator.tenantId, locationId },
// //     });
// //     if (existing) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
// //       );
// //     }
// //     if (openingMain < 0 || openingPetty < 0) {
// //       throw new BadRequestError("Opening amounts can't be negative");
// //     }

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: openingMain,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount: openingPetty,
// //       movementType: "opening_balance",
// //       sourceType: "opening",
// //       performedBy: creator.userId,
// //       note: "Initial drawer setup",
// //       allowNegative: true,
// //     });

// //     return this.getBalances(creator, locationId);
// //   }

// //   async transferToPetty(
// //     creator: CreatorContext,
// //     locationId: string,
// //     amount: number,
// //     note?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     if (amount <= 0)
// //       throw new BadRequestError("Transfer amount must be positive");

// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "main",
// //       amount: -amount,
// //       movementType: "transfer_out",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer to petty cash",
// //     });
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account: "petty",
// //       amount,
// //       movementType: "transfer_in",
// //       sourceType: "transfer",
// //       performedBy: creator.userId,
// //       note: note || "Transfer from main cash",
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   async manualAdjustment(
// //     creator: CreatorContext,
// //     locationId: string,
// //     account: Account,
// //     amount: number,
// //     reason: string,
// //   ) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError(
// //         "Only a super admin can make a manual cash adjustment",
// //       );
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required for a manual adjustment",
// //       );
// //     }
// //     await this.applyCashMovement({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       account,
// //       amount,
// //       movementType: "manual_adjustment",
// //       sourceType: "manual",
// //       performedBy: creator.userId,
// //       note: reason,
// //       allowNegative: true,
// //     });
// //     return this.getBalances(creator, locationId);
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Daily open/close/reconcile
// //   // ══════════════════════════════════════════════════════════════

// //   async getOrOpenToday(creator: CreatorContext, locationId: string) {
// //     this.assertCanAccess(creator, locationId);
// //     const today = new Date().toISOString().slice(0, 10);

// //     let day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (day) return day;

// //     const balances = await this.getBalances(creator, locationId);
// //     if (!balances.initialized) {
// //       throw new BadRequestError(
// //         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
// //       );
// //     }

// //     day = await CashDrawerDay.create({
// //       tenantId: creator.tenantId,
// //       locationId,
// //       drawerDate: today,
// //       openingMain: balances.main.toFixed(2),
// //       openingPetty: balances.petty.toFixed(2),
// //     } as any);
// //     return day;
// //   }

// //   async closeDay(
// //     creator: CreatorContext,
// //     locationId: string,
// //     countedMain: number,
// //     countedPetty: number,
// //     varianceNote?: string,
// //   ) {
// //     this.assertCanAccess(creator, locationId);
// //     const day = await this.getOrOpenToday(creator, locationId);
// //     if (day.status === "closed") {
// //       throw new BadRequestError("Today's drawer is already closed");
// //     }

// //     const balances = await this.getBalances(creator, locationId);
// //     const varianceMain = Number((countedMain - balances.main).toFixed(2));
// //     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
// //     const hasVariance =
// //       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

// //     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
// //       throw new BadRequestError(
// //         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
// //       );
// //     }

// //     await day.update({
// //       status: "closed",
// //       systemClosingMain: balances.main.toFixed(2),
// //       systemClosingPetty: balances.petty.toFixed(2),
// //       countedMain: countedMain.toFixed(2),
// //       countedPetty: countedPetty.toFixed(2),
// //       varianceMain: varianceMain.toFixed(2),
// //       variancePetty: variancePetty.toFixed(2),
// //       varianceNote: varianceNote || null,
// //       closedBy: creator.userId,
// //       closedAt: new Date(),
// //     });

// //     return day;
// //   }

// //   // Unlocks today's drawer if it was closed by mistake or genuinely
// //   // too early. Super-admin only, real reason mandatory - reopening is
// //   // a meaningful audit event in its own right, exactly like closing
// //   // is.
// //   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
// //     if (creator.role !== "tenant_super_admin") {
// //       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
// //     }
// //     if (!reason || reason.trim().length < 5) {
// //       throw new BadRequestError(
// //         "A genuine reason (5+ characters) is required to reopen a closed day",
// //       );
// //     }
// //     this.assertCanAccess(creator, locationId);
// //     const today = new Date().toISOString().slice(0, 10);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
// //     });
// //     if (!day) {
// //       throw new BadRequestError("No drawer record exists for today to reopen");
// //     }
// //     if (day.status !== "closed") {
// //       throw new BadRequestError("Today's drawer isn't closed");
// //     }

// //     await day.update({
// //       status: "open",
// //       reopenedBy: creator.userId,
// //       reopenedAt: new Date(),
// //       reopenReason: reason.trim(),
// //     });
// //     return day;
// //   }

// //   // ══════════════════════════════════════════════════════════════
// //   // Reports / listing
// //   // ══════════════════════════════════════════════════════════════

// //   async listLedger(
// //     creator: CreatorContext,
// //     filters: {
// //       locationId?: string;
// //       account?: Account;
// //       movementType?: CashMovementType;
// //       startDate?: string;
// //       endDate?: string;
// //       page?: number;
// //       pageSize?: number;
// //     },
// //   ) {
// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     if (filters.account) where.account = filters.account;
// //     if (filters.movementType) where.movementType = filters.movementType;

// //     const now = new Date();
// //     const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
// //       .toISOString()
// //       .slice(0, 10);
// //     where.entryDate = {
// //       [Op.between]: [
// //         filters.startDate || defaultStart,
// //         filters.endDate || now.toISOString().slice(0, 10),
// //       ],
// //     };

// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const { rows, count } = await CashDrawerLedger.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
// //       order: [["createdAt", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     return {
// //       entries: rows,
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.max(1, Math.ceil(count / pageSize)),
// //       },
// //     };
// //   }

// //   // FIXED - the actual bug behind the email showing stale numbers
// //   // ("Closing balance: ₹49,000" when the live page genuinely already
// //   // showed ₹38,050). day.systemClosingMain/Petty are frozen SNAPSHOTS
// //   // taken at whatever moment closeDay() last ran - genuinely stale
// //   // the instant the drawer is reopened (reopenDay()) and anything new
// //   // happens after that, since nothing re-freezes them until the day
// //   // is properly closed again. Same story for varianceMain/Petty - a
// //   // variance number is only meaningful right after an actual close;
// //   // it describes nothing real once the day has been reopened and
// //   // more activity has happened since.
// //   //
// //   // Fix: only trust the frozen snapshot when the day is GENUINELY
// //   // closed right now. Otherwise, read the real, current balance
// //   // straight from cash_drawer_balances - the exact same authoritative
// //   // source getBalances() (and the Cash Drawer page itself) already
// //   // reads from, so the email and the live page can never disagree
// //   // again. This only changes what THIS function returns - it doesn't
// //   // touch applyCashMovement, closeDay, reopenDay, or any balance
// //   // writes, so nothing about how money actually moves is affected.
// //   async getDailySummary(tenantId: string, locationId: string, date: string) {
// //     const entries = await CashDrawerLedger.findAll({
// //       where: { tenantId, locationId, entryDate: date },
// //       order: [["createdAt", "ASC"]],
// //     });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const day = await CashDrawerDay.findOne({
// //       where: { tenantId, locationId, drawerDate: date },
// //     });

// //     const isClosed = day?.status === "closed";

// //     let closingMain: number | null = null;
// //     let closingPetty: number | null = null;

// //     if (
// //       isClosed &&
// //       day?.systemClosingMain != null &&
// //       day?.systemClosingPetty != null
// //     ) {
// //       closingMain = Number(day.systemClosingMain);
// //       closingPetty = Number(day.systemClosingPetty);
// //     } else {
// //       const liveBalances = await CashDrawerBalance.findAll({
// //         where: { tenantId, locationId },
// //       });
// //       const main = liveBalances.find((b) => b.account === "main");
// //       const petty = liveBalances.find((b) => b.account === "petty");
// //       closingMain = main ? Number(main.currentBalance) : null;
// //       closingPetty = petty ? Number(petty.currentBalance) : null;
// //     }

// //     return {
// //       date,
// //       openingMain: day ? Number(day.openingMain) : null,
// //       openingPetty: day ? Number(day.openingPetty) : null,
// //       cashSalesTotal:
// //         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //       expensesFromMain: Math.abs(
// //         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //       ),
// //       expensesFromPetty: Math.abs(
// //         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //       ),
// //       transferredToPetty: sumOf("transfer_in", "petty"),
// //       closingMain,
// //       closingPetty,
// //       isClosed,
// //       varianceMain:
// //         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
// //       variancePetty:
// //         isClosed && day?.variancePetty != null
// //           ? Number(day.variancePetty)
// //           : null,
// //     };
// //   }

// //   async getRangeReport(
// //     creator: CreatorContext,
// //     filters: { locationId?: string; startDate?: string; endDate?: string },
// //   ) {
// //     if (
// //       filters.locationId &&
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(filters.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's cash drawer",
// //       );
// //     }

// //     const where: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     } else if (filters.locationId) {
// //       where.locationId = filters.locationId;
// //     }

// //     const now = new Date();
// //     const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
// //       .toISOString()
// //       .slice(0, 10);
// //     const startDate = filters.startDate || defaultStart;
// //     const endDate = filters.endDate || now.toISOString().slice(0, 10);
// //     where.entryDate = { [Op.between]: [startDate, endDate] };

// //     const entries = await CashDrawerLedger.findAll({ where });

// //     const sumOf = (type: CashMovementType, account: Account) =>
// //       entries
// //         .filter((e) => e.movementType === type && e.account === account)
// //         .reduce((s, e) => s + parseFloat(e.amount), 0);

// //     const dayWhere: any = {
// //       tenantId: creator.tenantId,
// //       drawerDate: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (where.locationId) dayWhere.locationId = where.locationId;

// //     const days = await CashDrawerDay.findAll({
// //       where: dayWhere,
// //       include: [
// //         { model: User, as: "closer", attributes: ["id", "name"] },
// //         { model: User, as: "reopener", attributes: ["id", "name"] },
// //       ],
// //       order: [["drawerDate", "ASC"]],
// //     });

// //     return {
// //       startDate,
// //       endDate,
// //       summary: {
// //         totalCashSales:
// //           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
// //         totalExpensesFromMain: Math.abs(
// //           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
// //         ),
// //         totalExpensesFromPetty: Math.abs(
// //           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
// //         ),
// //         totalTransferredToPetty: sumOf("transfer_in", "petty"),
// //         totalManualAdjustments:
// //           sumOf("manual_adjustment", "main") +
// //           sumOf("manual_adjustment", "petty"),
// //         daysWithVariance: days.filter(
// //           (d) =>
// //             (d.varianceMain != null &&
// //               Math.abs(Number(d.varianceMain)) >= 0.01) ||
// //             (d.variancePetty != null &&
// //               Math.abs(Number(d.variancePetty)) >= 0.01),
// //         ).length,
// //       },
// //       dailyBreakdown: days.map((d) => ({
// //         date: d.drawerDate,
// //         openingMain: Number(d.openingMain),
// //         openingPetty: Number(d.openingPetty),
// //         closingMain:
// //           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
// //         closingPetty:
// //           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
// //         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
// //         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
// //         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
// //         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
// //         varianceNote: d.varianceNote,
// //         status: d.status,
// //         closedByName: (d as any).closer?.name ?? null,
// //         closedAt: d.closedAt,
// //         reopenedByName: (d as any).reopener?.name ?? null,
// //         reopenedAt: d.reopenedAt,
// //         reopenReason: d.reopenReason,
// //       })),
// //     };
// //   }
// // }

// // export default new CashDrawerService();

// import { Op, Transaction } from "sequelize";
// import sequelize from "../db/models/sequelize";
// import CashDrawerBalance from "../db/models/cashDrawerBalance";
// import CashDrawerLedger, {
//   CashMovementType,
// } from "../db/models/cashDrawerLedger";
// import CashDrawerDay from "../db/models/cashDrawerDay";
// import User from "../db/models/user";
// import {
//   BadRequestError,
//   ForbiddenError,
//   //   NotFoundError,
// } from "../utils/errors/app.error";

// type Account = "main" | "petty";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface ApplyMovementParams {
//   tenantId: string;
//   locationId: string;
//   account: Account;
//   amount: number; // signed - positive=inflow, negative=outflow
//   movementType: CashMovementType;
//   sourceType:
//     | "wallet_transaction"
//     | "expense"
//     | "transfer"
//     | "manual"
//     | "opening";
//   sourceId?: string | null;
//   performedBy?: string | null;
//   note?: string | null;
//   entryDate?: string; // defaults to today
//   allowNegative?: boolean;
// }

// // The actual fix for the "No connection to the server" incident.
// // Serializes cash movements per (tenant, location, account) in this
// // process's own memory. Several near-simultaneous cash recharges at
// // one branch were each opening their own DB transaction and piling
// // up waiting on the SAME row's lock (cash_drawer_balances has exactly
// // one row per branch+account) - many connections all "open but
// // blocked waiting for a lock" put the same pressure on the DB server
// // as a too-small pool, regardless of what pool.max is actually
// // configured to. Now only one DB transaction for a given balance row
// // is ever in flight from this process; everything else queues
// // cheaply in memory instead of holding a DB connection hostage.
// //
// // Note: this protects a single running server instance. If this app
// // is ever scaled to multiple instances/replicas, the DB-level row
// // lock inside applyCashMovementLocked() remains the correctness
// // guarantee across instances - this queue is a performance layer on
// // top of it, not a replacement for it.
// const movementQueues = new Map<string, Promise<unknown>>();

// function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
//   const previous = movementQueues.get(key) ?? Promise.resolve();
//   const run = previous.then(fn, fn); // run fn regardless of the previous call's outcome
//   // Store a version that never rejects, so one failed movement never
//   // poisons the queue for the NEXT caller on the same key.
//   movementQueues.set(
//     key,
//     run.catch(() => undefined),
//   );
//   return run;
// }

// class CashDrawerService {
//   // ══════════════════════════════════════════════════════════════
//   // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
//   // cash sales, expenses, transfers, manual adjustments, opening
//   // seeds - goes through this one function. No other code anywhere
//   // is allowed to touch cash_drawer_balances directly.
//   // ══════════════════════════════════════════════════════════════
//   async applyCashMovement(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     const key = `${params.tenantId}:${params.locationId}:${params.account}`;
//     return serializeMovement(key, () => this.applyCashMovementLocked(params));
//   }

//   private async applyCashMovementLocked(
//     params: ApplyMovementParams,
//   ): Promise<CashDrawerLedger> {
//     const entryDate = params.entryDate ?? new Date().toISOString().slice(0, 10);

//     // Quick unlocked pre-check, outside the transaction - keeps the
//     // actual lock-holding transaction below as short as possible.
//     const dayCheck = await CashDrawerDay.findOne({
//       where: {
//         tenantId: params.tenantId,
//         locationId: params.locationId,
//         drawerDate: entryDate,
//       },
//     });
//     if (dayCheck && dayCheck.status === "closed") {
//       throw new BadRequestError(
//         `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
//       );
//     }

//     return sequelize.transaction(async (t: Transaction) => {
//       // Row-lock the balance record - this is what makes two
//       // simultaneous expenses/transfers safe. FOR UPDATE blocks any
//       // other transaction from reading this same row until this one
//       // commits or rolls back. Now serialized in-process too (above),
//       // so this lock is genuinely rarely contended in practice.
//       let balanceRow = await CashDrawerBalance.findOne({
//         where: {
//           tenantId: params.tenantId,
//           locationId: params.locationId,
//           account: params.account,
//         },
//         transaction: t,
//         lock: t.LOCK.UPDATE,
//       });

//       if (!balanceRow) {
//         // First-ever movement for this branch+account - genuinely
//         // only legitimate for an "opening" seed.
//         if (params.sourceType !== "opening") {
//           throw new BadRequestError(
//             "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//           );
//         }
//         balanceRow = await CashDrawerBalance.create(
//           {
//             tenantId: params.tenantId,
//             locationId: params.locationId,
//             account: params.account,
//             currentBalance: "0.00",
//           } as any,
//           { transaction: t },
//         );
//       }

//       const currentBalance = parseFloat(balanceRow.currentBalance);
//       const newBalance = Number((currentBalance + params.amount).toFixed(2));

//       if (newBalance < 0 && !params.allowNegative) {
//         throw new BadRequestError(
//           `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
//         );
//       }

//       await balanceRow.update(
//         { currentBalance: newBalance.toFixed(2) },
//         { transaction: t },
//       );

//       return CashDrawerLedger.create(
//         {
//           tenantId: params.tenantId,
//           locationId: params.locationId,
//           entryDate,
//           account: params.account,
//           movementType: params.movementType,
//           amount: params.amount.toFixed(2),
//           balanceAfter: newBalance.toFixed(2),
//           sourceType: params.sourceType,
//           sourceId: params.sourceId ?? null,
//           performedBy: params.performedBy ?? null,
//           note: params.note ?? null,
//         } as any,
//         { transaction: t },
//       );
//     });
//   }

//   // Reverses every still-active ledger entry tied to a given source
//   // (an expense being edited/deleted, a wallet transaction being
//   // reversed) by inserting offsetting entries - never touches the
//   // original rows.
//   async reverseMovementsForSource(
//     sourceType: "wallet_transaction" | "expense",
//     sourceId: string,
//     performedBy: string | null,
//     note: string,
//   ) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { sourceType, sourceId },
//     });
//     const netByAccount: Record<string, number> = {};
//     for (const e of entries) {
//       netByAccount[e.account] =
//         (netByAccount[e.account] || 0) + parseFloat(e.amount);
//     }
//     for (const [account, net] of Object.entries(netByAccount)) {
//       if (Math.abs(net) < 0.005) continue;
//       const sample = entries.find((e) => e.account === account)!;
//       const reversalType: CashMovementType =
//         sourceType === "wallet_transaction"
//           ? "cash_sale_reversal"
//           : "expense_reversal";
//       await this.applyCashMovement({
//         tenantId: sample.tenantId,
//         locationId: sample.locationId,
//         account: account as Account,
//         amount: -net,
//         movementType: reversalType,
//         sourceType,
//         sourceId,
//         performedBy,
//         note,
//         allowNegative: true,
//       });
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Called from WalletTransaction's Sequelize hooks (see
//   // src/services/cashDrawerHooks.service.ts) - never called directly
//   // by any controller.
//   // ══════════════════════════════════════════════════════════════
//   async recordCashSaleFromTransaction(tx: {
//     id: string;
//     tenantId: string;
//     locationId: string;
//     type: string;
//     paymentMode: string | null;
//     finalAmount: string;
//     isReversed: boolean;
//     cashierId: string | null;
//   }) {
//     const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
//     if (!isRevenueType || tx.paymentMode !== "CASH" || tx.isReversed) return;

//     const already = await CashDrawerLedger.findOne({
//       where: {
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         movementType: "cash_sale",
//       },
//     });
//     if (already) return;

//     try {
//       await this.applyCashMovement({
//         tenantId: tx.tenantId,
//         locationId: tx.locationId,
//         account: "main",
//         amount: Number(tx.finalAmount),
//         movementType: "cash_sale",
//         sourceType: "wallet_transaction",
//         sourceId: tx.id,
//         performedBy: tx.cashierId,
//         note: `Cash ${tx.type}`,
//         allowNegative: true,
//       });
//     } catch (err) {
//       console.error("[CashDrawer] Failed to record cash sale:", err);
//     }
//   }

//   async reverseCashSaleForTransaction(
//     transactionId: string,
//     performedBy: string | null,
//   ) {
//     try {
//       await this.reverseMovementsForSource(
//         "wallet_transaction",
//         transactionId,
//         performedBy,
//         "Transaction reversed",
//       );
//     } catch (err) {
//       console.error("[CashDrawer] Failed to reverse cash sale:", err);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Public API - called from cashDrawer.controller.ts
//   // ══════════════════════════════════════════════════════════════

//   private assertCanAccess(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only manage your own branch's cash drawer",
//       );
//     }
//   }

//   async getBalances(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const rows = await CashDrawerBalance.findAll({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     const main = rows.find((r) => r.account === "main");
//     const petty = rows.find((r) => r.account === "petty");
//     return {
//       initialized: rows.length > 0,
//       main: main ? Number(main.currentBalance) : 0,
//       petty: petty ? Number(petty.currentBalance) : 0,
//     };
//   }

//   async initializeDrawer(
//     creator: CreatorContext,
//     locationId: string,
//     openingMain: number,
//     openingPetty: number,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can set up a branch's cash drawer",
//       );
//     }
//     const existing = await CashDrawerBalance.findOne({
//       where: { tenantId: creator.tenantId, locationId },
//     });
//     if (existing) {
//       throw new BadRequestError(
//         "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
//       );
//     }
//     if (openingMain < 0 || openingPetty < 0) {
//       throw new BadRequestError("Opening amounts can't be negative");
//     }

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: openingMain,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount: openingPetty,
//       movementType: "opening_balance",
//       sourceType: "opening",
//       performedBy: creator.userId,
//       note: "Initial drawer setup",
//       allowNegative: true,
//     });

//     return this.getBalances(creator, locationId);
//   }

//   async transferToPetty(
//     creator: CreatorContext,
//     locationId: string,
//     amount: number,
//     note?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     if (amount <= 0)
//       throw new BadRequestError("Transfer amount must be positive");

//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "main",
//       amount: -amount,
//       movementType: "transfer_out",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer to petty cash",
//     });
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account: "petty",
//       amount,
//       movementType: "transfer_in",
//       sourceType: "transfer",
//       performedBy: creator.userId,
//       note: note || "Transfer from main cash",
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   async manualAdjustment(
//     creator: CreatorContext,
//     locationId: string,
//     account: Account,
//     amount: number,
//     reason: string,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a super admin can make a manual cash adjustment",
//       );
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required for a manual adjustment",
//       );
//     }
//     await this.applyCashMovement({
//       tenantId: creator.tenantId,
//       locationId,
//       account,
//       amount,
//       movementType: "manual_adjustment",
//       sourceType: "manual",
//       performedBy: creator.userId,
//       note: reason,
//       allowNegative: true,
//     });
//     return this.getBalances(creator, locationId);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Daily open/close/reconcile
//   // ══════════════════════════════════════════════════════════════

//   async getOrOpenToday(creator: CreatorContext, locationId: string) {
//     this.assertCanAccess(creator, locationId);
//     const today = new Date().toISOString().slice(0, 10);

//     let day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (day) return day;

//     const balances = await this.getBalances(creator, locationId);
//     if (!balances.initialized) {
//       throw new BadRequestError(
//         "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
//       );
//     }

//     day = await CashDrawerDay.create({
//       tenantId: creator.tenantId,
//       locationId,
//       drawerDate: today,
//       openingMain: balances.main.toFixed(2),
//       openingPetty: balances.petty.toFixed(2),
//     } as any);
//     return day;
//   }

//   async closeDay(
//     creator: CreatorContext,
//     locationId: string,
//     countedMain: number,
//     countedPetty: number,
//     varianceNote?: string,
//   ) {
//     this.assertCanAccess(creator, locationId);
//     const day = await this.getOrOpenToday(creator, locationId);
//     if (day.status === "closed") {
//       throw new BadRequestError("Today's drawer is already closed");
//     }

//     const balances = await this.getBalances(creator, locationId);
//     const varianceMain = Number((countedMain - balances.main).toFixed(2));
//     const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
//     const hasVariance =
//       Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

//     if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
//       throw new BadRequestError(
//         `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
//       );
//     }

//     await day.update({
//       status: "closed",
//       systemClosingMain: balances.main.toFixed(2),
//       systemClosingPetty: balances.petty.toFixed(2),
//       countedMain: countedMain.toFixed(2),
//       countedPetty: countedPetty.toFixed(2),
//       varianceMain: varianceMain.toFixed(2),
//       variancePetty: variancePetty.toFixed(2),
//       varianceNote: varianceNote || null,
//       closedBy: creator.userId,
//       closedAt: new Date(),
//     });

//     return day;
//   }

//   // Unlocks today's drawer if it was closed by mistake or genuinely
//   // too early. Super-admin only, real reason mandatory - reopening is
//   // a meaningful audit event in its own right, exactly like closing
//   // is.
//   async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a super admin can reopen a closed drawer");
//     }
//     if (!reason || reason.trim().length < 5) {
//       throw new BadRequestError(
//         "A genuine reason (5+ characters) is required to reopen a closed day",
//       );
//     }
//     this.assertCanAccess(creator, locationId);
//     const today = new Date().toISOString().slice(0, 10);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId: creator.tenantId, locationId, drawerDate: today },
//     });
//     if (!day) {
//       throw new BadRequestError("No drawer record exists for today to reopen");
//     }
//     if (day.status !== "closed") {
//       throw new BadRequestError("Today's drawer isn't closed");
//     }

//     await day.update({
//       status: "open",
//       reopenedBy: creator.userId,
//       reopenedAt: new Date(),
//       reopenReason: reason.trim(),
//     });
//     return day;
//   }

//   // ══════════════════════════════════════════════════════════════
//   // Reports / listing
//   // ══════════════════════════════════════════════════════════════

//   async listLedger(
//     creator: CreatorContext,
//     filters: {
//       locationId?: string;
//       account?: Account;
//       movementType?: CashMovementType;
//       startDate?: string;
//       endDate?: string;
//       page?: number;
//       pageSize?: number;
//     },
//   ) {
//     const where: any = { tenantId: creator.tenantId };

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     if (filters.account) where.account = filters.account;
//     if (filters.movementType) where.movementType = filters.movementType;

//     const now = new Date();
//     const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
//       .toISOString()
//       .slice(0, 10);
//     where.entryDate = {
//       [Op.between]: [
//         filters.startDate || defaultStart,
//         filters.endDate || now.toISOString().slice(0, 10),
//       ],
//     };

//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const { rows, count } = await CashDrawerLedger.findAndCountAll({
//       where,
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     return {
//       entries: rows,
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.max(1, Math.ceil(count / pageSize)),
//       },
//     };
//   }

//   // FIXED - the actual bug behind the email showing stale numbers
//   // ("Closing balance: ₹49,000" when the live page genuinely already
//   // showed ₹38,050). day.systemClosingMain/Petty are frozen SNAPSHOTS
//   // taken at whatever moment closeDay() last ran - genuinely stale
//   // the instant the drawer is reopened (reopenDay()) and anything new
//   // happens after that, since nothing re-freezes them until the day
//   // is properly closed again. Same story for varianceMain/Petty - a
//   // variance number is only meaningful right after an actual close;
//   // it describes nothing real once the day has been reopened and
//   // more activity has happened since.
//   //
//   // Fix: only trust the frozen snapshot when the day is GENUINELY
//   // closed right now. Otherwise, read the real, current balance
//   // straight from cash_drawer_balances - the exact same authoritative
//   // source getBalances() (and the Cash Drawer page itself) already
//   // reads from, so the email and the live page can never disagree
//   // again. This only changes what THIS function returns - it doesn't
//   // touch applyCashMovement, closeDay, reopenDay, or any balance
//   // writes, so nothing about how money actually moves is affected.
//   //
//   // NEW - genuinely also now returns `expenseEntries`, an itemized
//   // list of every individual expense logged today (time, account,
//   // amount, reason, who logged it) - needed for the new Cash Drawer
//   // PDF report, which previously only had aggregate totals to work
//   // with and couldn't show "what was actually spent on, one line at
//   // a time." The User join below is the same `performer` association
//   // listLedger() already uses, so no new model relation is needed.
//   async getDailySummary(tenantId: string, locationId: string, date: string) {
//     const entries = await CashDrawerLedger.findAll({
//       where: { tenantId, locationId, entryDate: date },
//       include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
//       order: [["createdAt", "ASC"]],
//     });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const day = await CashDrawerDay.findOne({
//       where: { tenantId, locationId, drawerDate: date },
//     });

//     const isClosed = day?.status === "closed";

//     let closingMain: number | null = null;
//     let closingPetty: number | null = null;

//     if (
//       isClosed &&
//       day?.systemClosingMain != null &&
//       day?.systemClosingPetty != null
//     ) {
//       closingMain = Number(day.systemClosingMain);
//       closingPetty = Number(day.systemClosingPetty);
//     } else {
//       const liveBalances = await CashDrawerBalance.findAll({
//         where: { tenantId, locationId },
//       });
//       const main = liveBalances.find((b) => b.account === "main");
//       const petty = liveBalances.find((b) => b.account === "petty");
//       closingMain = main ? Number(main.currentBalance) : null;
//       closingPetty = petty ? Number(petty.currentBalance) : null;
//     }

//     // NEW - genuinely only real, active "expense" rows (not their
//     // offsetting "expense_reversal" rows, which would otherwise show
//     // up as a second, confusing line item - a reversal already nets
//     // out correctly in expensesFromMain/Petty below).
//     const expenseEntries = entries
//       .filter((e) => e.movementType === "expense")
//       .map((e) => ({
//         time: e.createdAt,
//         account: e.account as Account,
//         amount: Math.abs(parseFloat(e.amount)),
//         note: e.note || "Expense",
//         performedByName: (e as any).performer?.name ?? "—",
//       }));

//     return {
//       date,
//       openingMain: day ? Number(day.openingMain) : null,
//       openingPetty: day ? Number(day.openingPetty) : null,
//       cashSalesTotal:
//         sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//       expensesFromMain: Math.abs(
//         sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//       ),
//       expensesFromPetty: Math.abs(
//         sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//       ),
//       transferredToPetty: sumOf("transfer_in", "petty"),
//       expenseEntries, // NEW
//       closingMain,
//       closingPetty,
//       isClosed,
//       varianceMain:
//         isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
//       variancePetty:
//         isClosed && day?.variancePetty != null
//           ? Number(day.variancePetty)
//           : null,
//     };
//   }

//   async getRangeReport(
//     creator: CreatorContext,
//     filters: { locationId?: string; startDate?: string; endDate?: string },
//   ) {
//     if (
//       filters.locationId &&
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(filters.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's cash drawer",
//       );
//     }

//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     } else if (filters.locationId) {
//       where.locationId = filters.locationId;
//     }

//     const now = new Date();
//     const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
//       .toISOString()
//       .slice(0, 10);
//     const startDate = filters.startDate || defaultStart;
//     const endDate = filters.endDate || now.toISOString().slice(0, 10);
//     where.entryDate = { [Op.between]: [startDate, endDate] };

//     const entries = await CashDrawerLedger.findAll({ where });

//     const sumOf = (type: CashMovementType, account: Account) =>
//       entries
//         .filter((e) => e.movementType === type && e.account === account)
//         .reduce((s, e) => s + parseFloat(e.amount), 0);

//     const dayWhere: any = {
//       tenantId: creator.tenantId,
//       drawerDate: { [Op.between]: [startDate, endDate] },
//     };
//     if (where.locationId) dayWhere.locationId = where.locationId;

//     const days = await CashDrawerDay.findAll({
//       where: dayWhere,
//       include: [
//         { model: User, as: "closer", attributes: ["id", "name"] },
//         { model: User, as: "reopener", attributes: ["id", "name"] },
//       ],
//       order: [["drawerDate", "ASC"]],
//     });

//     return {
//       startDate,
//       endDate,
//       summary: {
//         totalCashSales:
//           sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
//         totalExpensesFromMain: Math.abs(
//           sumOf("expense", "main") + sumOf("expense_reversal", "main"),
//         ),
//         totalExpensesFromPetty: Math.abs(
//           sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
//         ),
//         totalTransferredToPetty: sumOf("transfer_in", "petty"),
//         totalManualAdjustments:
//           sumOf("manual_adjustment", "main") +
//           sumOf("manual_adjustment", "petty"),
//         daysWithVariance: days.filter(
//           (d) =>
//             (d.varianceMain != null &&
//               Math.abs(Number(d.varianceMain)) >= 0.01) ||
//             (d.variancePetty != null &&
//               Math.abs(Number(d.variancePetty)) >= 0.01),
//         ).length,
//       },
//       dailyBreakdown: days.map((d) => ({
//         date: d.drawerDate,
//         openingMain: Number(d.openingMain),
//         openingPetty: Number(d.openingPetty),
//         closingMain:
//           d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
//         closingPetty:
//           d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
//         countedMain: d.countedMain != null ? Number(d.countedMain) : null,
//         countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
//         varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
//         variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
//         varianceNote: d.varianceNote,
//         status: d.status,
//         closedByName: (d as any).closer?.name ?? null,
//         closedAt: d.closedAt,
//         reopenedByName: (d as any).reopener?.name ?? null,
//         reopenedAt: d.reopenedAt,
//         reopenReason: d.reopenReason,
//       })),
//     };
//   }
// }

// export default new CashDrawerService();
import { Op, Transaction } from "sequelize";
import sequelize from "../db/models/sequelize";
import CashDrawerBalance from "../db/models/cashDrawerBalance";
import CashDrawerLedger, {
  CashMovementType,
} from "../db/models/cashDrawerLedger";
import CashDrawerDay from "../db/models/cashDrawerDay";
import User from "../db/models/user";
import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

type Account = "main" | "petty";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface ApplyMovementParams {
  tenantId: string;
  locationId: string;
  account: Account;
  amount: number; // signed - positive=inflow, negative=outflow
  movementType: CashMovementType;
  sourceType:
    | "wallet_transaction"
    | "expense"
    | "transfer"
    | "manual"
    | "opening";
  sourceId?: string | null;
  performedBy?: string | null;
  note?: string | null;
  entryDate?: string; // defaults to today
  allowNegative?: boolean;
}

// The actual fix for the "No connection to the server" incident.
// Serializes cash movements per (tenant, location, account) in this
// process's own memory. Several near-simultaneous cash recharges at
// one branch were each opening their own DB transaction and piling
// up waiting on the SAME row's lock (cash_drawer_balances has exactly
// one row per branch+account) - many connections all "open but
// blocked waiting for a lock" put the same pressure on the DB server
// as a too-small pool, regardless of what pool.max is actually
// configured to. Now only one DB transaction for a given balance row
// is ever in flight from this process; everything else queues
// cheaply in memory instead of holding a DB connection hostage.
//
// Note: this protects a single running server instance. If this app
// is ever scaled to multiple instances/replicas, the DB-level row
// lock inside applyCashMovementLocked() remains the correctness
// guarantee across instances - this queue is a performance layer on
// top of it, not a replacement for it.
const movementQueues = new Map<string, Promise<unknown>>();

function serializeMovement<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = movementQueues.get(key) ?? Promise.resolve();
  const run = previous.then(fn, fn);
  movementQueues.set(
    key,
    run.catch(() => undefined),
  );
  return run;
}

class CashDrawerService {
  // ══════════════════════════════════════════════════════════════
  // THE SINGLE CHOKE POINT. Every cash movement in the ENTIRE app -
  // cash sales, expenses, transfers, manual adjustments, opening
  // seeds - goes through this one function. No other code anywhere
  // is allowed to touch cash_drawer_balances directly.
  // ══════════════════════════════════════════════════════════════
  async applyCashMovement(
    params: ApplyMovementParams,
  ): Promise<CashDrawerLedger> {
    const key = `${params.tenantId}:${params.locationId}:${params.account}`;
    return serializeMovement(key, () => this.applyCashMovementLocked(params));
  }

  private async applyCashMovementLocked(
    params: ApplyMovementParams,
  ): Promise<CashDrawerLedger> {
    const entryDate = params.entryDate ?? new Date().toISOString().slice(0, 10);

    const dayCheck = await CashDrawerDay.findOne({
      where: {
        tenantId: params.tenantId,
        locationId: params.locationId,
        drawerDate: entryDate,
      },
    });
    if (dayCheck && dayCheck.status === "closed") {
      throw new BadRequestError(
        `${entryDate} has already been closed and reconciled for this branch - a super admin needs to reopen the day first.`,
      );
    }

    return sequelize.transaction(async (t: Transaction) => {
      let balanceRow = await CashDrawerBalance.findOne({
        where: {
          tenantId: params.tenantId,
          locationId: params.locationId,
          account: params.account,
        },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!balanceRow) {
        if (params.sourceType !== "opening") {
          throw new BadRequestError(
            "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
          );
        }
        balanceRow = await CashDrawerBalance.create(
          {
            tenantId: params.tenantId,
            locationId: params.locationId,
            account: params.account,
            currentBalance: "0.00",
          } as any,
          { transaction: t },
        );
      }

      const currentBalance = parseFloat(balanceRow.currentBalance);
      const newBalance = Number((currentBalance + params.amount).toFixed(2));

      if (newBalance < 0 && !params.allowNegative) {
        throw new BadRequestError(
          `This would take the ${params.account === "main" ? "main cash" : "petty cash"} balance negative (currently ₹${currentBalance.toFixed(2)}, this would deduct ₹${Math.abs(params.amount).toFixed(2)}). Not allowed.`,
        );
      }

      await balanceRow.update(
        { currentBalance: newBalance.toFixed(2) },
        { transaction: t },
      );

      return CashDrawerLedger.create(
        {
          tenantId: params.tenantId,
          locationId: params.locationId,
          entryDate,
          account: params.account,
          movementType: params.movementType,
          amount: params.amount.toFixed(2),
          balanceAfter: newBalance.toFixed(2),
          sourceType: params.sourceType,
          sourceId: params.sourceId ?? null,
          performedBy: params.performedBy ?? null,
          note: params.note ?? null,
        } as any,
        { transaction: t },
      );
    });
  }

  async reverseMovementsForSource(
    sourceType: "wallet_transaction" | "expense",
    sourceId: string,
    performedBy: string | null,
    note: string,
  ) {
    const entries = await CashDrawerLedger.findAll({
      where: { sourceType, sourceId },
    });
    const netByAccount: Record<string, number> = {};
    for (const e of entries) {
      netByAccount[e.account] =
        (netByAccount[e.account] || 0) + parseFloat(e.amount);
    }
    for (const [account, net] of Object.entries(netByAccount)) {
      if (Math.abs(net) < 0.005) continue;
      const sample = entries.find((e) => e.account === account)!;
      const reversalType: CashMovementType =
        sourceType === "wallet_transaction"
          ? "cash_sale_reversal"
          : "expense_reversal";
      await this.applyCashMovement({
        tenantId: sample.tenantId,
        locationId: sample.locationId,
        account: account as Account,
        amount: -net,
        movementType: reversalType,
        sourceType,
        sourceId,
        performedBy,
        note,
        allowNegative: true,
      });
    }
  }

  async recordCashSaleFromTransaction(tx: {
    id: string;
    tenantId: string;
    locationId: string;
    type: string;
    paymentMode: string | null;
    finalAmount: string;
    isReversed: boolean;
    cashierId: string | null;
  }) {
    const isRevenueType = tx.type === "recharge" || tx.type === "reissue_fee";
    if (!isRevenueType || tx.paymentMode !== "CASH" || tx.isReversed) return;

    const already = await CashDrawerLedger.findOne({
      where: {
        sourceType: "wallet_transaction",
        sourceId: tx.id,
        movementType: "cash_sale",
      },
    });
    if (already) return;

    try {
      await this.applyCashMovement({
        tenantId: tx.tenantId,
        locationId: tx.locationId,
        account: "main",
        amount: Number(tx.finalAmount),
        movementType: "cash_sale",
        sourceType: "wallet_transaction",
        sourceId: tx.id,
        performedBy: tx.cashierId,
        note: `Cash ${tx.type}`,
        allowNegative: true,
      });
    } catch (err) {
      console.error("[CashDrawer] Failed to record cash sale:", err);
    }
  }

  async reverseCashSaleForTransaction(
    transactionId: string,
    performedBy: string | null,
  ) {
    try {
      await this.reverseMovementsForSource(
        "wallet_transaction",
        transactionId,
        performedBy,
        "Transaction reversed",
      );
    } catch (err) {
      console.error("[CashDrawer] Failed to reverse cash sale:", err);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // Public API - called from cashDrawer.controller.ts
  // ══════════════════════════════════════════════════════════════

  private assertCanAccess(creator: CreatorContext, locationId: string) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only manage your own branch's cash drawer",
      );
    }
  }

  async getBalances(creator: CreatorContext, locationId: string) {
    this.assertCanAccess(creator, locationId);
    const rows = await CashDrawerBalance.findAll({
      where: { tenantId: creator.tenantId, locationId },
    });
    const main = rows.find((r) => r.account === "main");
    const petty = rows.find((r) => r.account === "petty");
    return {
      initialized: rows.length > 0,
      main: main ? Number(main.currentBalance) : 0,
      petty: petty ? Number(petty.currentBalance) : 0,
    };
  }

  async initializeDrawer(
    creator: CreatorContext,
    locationId: string,
    openingMain: number,
    openingPetty: number,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can set up a branch's cash drawer",
      );
    }
    const existing = await CashDrawerBalance.findOne({
      where: { tenantId: creator.tenantId, locationId },
    });
    if (existing) {
      throw new BadRequestError(
        "This branch's cash drawer is already set up. Use an adjustment entry for corrections instead.",
      );
    }
    if (openingMain < 0 || openingPetty < 0) {
      throw new BadRequestError("Opening amounts can't be negative");
    }

    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "main",
      amount: openingMain,
      movementType: "opening_balance",
      sourceType: "opening",
      performedBy: creator.userId,
      note: "Initial drawer setup",
      allowNegative: true,
    });
    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "petty",
      amount: openingPetty,
      movementType: "opening_balance",
      sourceType: "opening",
      performedBy: creator.userId,
      note: "Initial drawer setup",
      allowNegative: true,
    });

    return this.getBalances(creator, locationId);
  }

  async transferToPetty(
    creator: CreatorContext,
    locationId: string,
    amount: number,
    note?: string,
  ) {
    this.assertCanAccess(creator, locationId);
    if (amount <= 0)
      throw new BadRequestError("Transfer amount must be positive");

    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "main",
      amount: -amount,
      movementType: "transfer_out",
      sourceType: "transfer",
      performedBy: creator.userId,
      note: note || "Transfer to petty cash",
    });
    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account: "petty",
      amount,
      movementType: "transfer_in",
      sourceType: "transfer",
      performedBy: creator.userId,
      note: note || "Transfer from main cash",
      allowNegative: true,
    });
    return this.getBalances(creator, locationId);
  }

  async manualAdjustment(
    creator: CreatorContext,
    locationId: string,
    account: Account,
    amount: number,
    reason: string,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can make a manual cash adjustment",
      );
    }
    if (!reason || reason.trim().length < 5) {
      throw new BadRequestError(
        "A genuine reason (5+ characters) is required for a manual adjustment",
      );
    }
    await this.applyCashMovement({
      tenantId: creator.tenantId,
      locationId,
      account,
      amount,
      movementType: "manual_adjustment",
      sourceType: "manual",
      performedBy: creator.userId,
      note: reason,
      allowNegative: true,
    });
    return this.getBalances(creator, locationId);
  }

  // ══════════════════════════════════════════════════════════════
  // Daily open/close/reconcile
  // ══════════════════════════════════════════════════════════════

  // FIXED - the "Opened today at ₹49,100" bug (genuinely proven
  // against the ledger to be ₹38,050). This record is created
  // LAZILY - whenever someone FIRST opens the Cash Drawer page (or
  // hits this endpoint) that day. If that happened AFTER some cash
  // sales/expenses already occurred, the old code snapshotted
  // whatever the LIVE balance happened to be AT THAT MOMENT as
  // "opening" - silently baking every transaction that happened
  // before the page was first opened into a wrong "opening" figure,
  // instead of counting it as today's genuine activity.
  //
  // Fix: genuinely derive the TRUE start-of-day balance by
  // subtracting out everything that's already happened today (per
  // the immutable, provably-correct ledger) from the current live
  // balance - regardless of WHEN during the day this function first
  // happens to run. This is independent of close/reopen status by
  // design - auto-closing is deliberately NOT done (closing is a
  // meaningful human check that cash was physically counted; the
  // "open" status itself, kept visible in getRangeReport() below,
  // is the genuine signal that a manager hasn't reconciled yet).
  async getOrOpenToday(creator: CreatorContext, locationId: string) {
    this.assertCanAccess(creator, locationId);
    const today = new Date().toISOString().slice(0, 10);

    let day = await CashDrawerDay.findOne({
      where: { tenantId: creator.tenantId, locationId, drawerDate: today },
    });
    if (day) return day;

    const balances = await this.getBalances(creator, locationId);
    if (!balances.initialized) {
      throw new BadRequestError(
        "This branch's cash drawer hasn't been set up yet - a super admin needs to set the opening balance first.",
      );
    }

    const todaysEntries = await CashDrawerLedger.findAll({
      where: { tenantId: creator.tenantId, locationId, entryDate: today },
    });
    const todaysNet = (account: Account) =>
      todaysEntries
        .filter((e) => e.account === account)
        .reduce((s, e) => s + parseFloat(e.amount), 0);

    const trueOpeningMain = Number(
      (balances.main - todaysNet("main")).toFixed(2),
    );
    const trueOpeningPetty = Number(
      (balances.petty - todaysNet("petty")).toFixed(2),
    );

    day = await CashDrawerDay.create({
      tenantId: creator.tenantId,
      locationId,
      drawerDate: today,
      openingMain: trueOpeningMain.toFixed(2),
      openingPetty: trueOpeningPetty.toFixed(2),
    } as any);
    return day;
  }

  async closeDay(
    creator: CreatorContext,
    locationId: string,
    countedMain: number,
    countedPetty: number,
    varianceNote?: string,
  ) {
    this.assertCanAccess(creator, locationId);
    const day = await this.getOrOpenToday(creator, locationId);
    if (day.status === "closed") {
      throw new BadRequestError("Today's drawer is already closed");
    }

    const balances = await this.getBalances(creator, locationId);
    const varianceMain = Number((countedMain - balances.main).toFixed(2));
    const variancePetty = Number((countedPetty - balances.petty).toFixed(2));
    const hasVariance =
      Math.abs(varianceMain) >= 0.01 || Math.abs(variancePetty) >= 0.01;

    if (hasVariance && (!varianceNote || varianceNote.trim().length < 5)) {
      throw new BadRequestError(
        `There's a variance (Main: ₹${varianceMain}, Petty: ₹${variancePetty}) - a note explaining it is required before closing.`,
      );
    }

    await day.update({
      status: "closed",
      systemClosingMain: balances.main.toFixed(2),
      systemClosingPetty: balances.petty.toFixed(2),
      countedMain: countedMain.toFixed(2),
      countedPetty: countedPetty.toFixed(2),
      varianceMain: varianceMain.toFixed(2),
      variancePetty: variancePetty.toFixed(2),
      varianceNote: varianceNote || null,
      closedBy: creator.userId,
      closedAt: new Date(),
    });

    return day;
  }

  async reopenDay(creator: CreatorContext, locationId: string, reason: string) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a super admin can reopen a closed drawer");
    }
    if (!reason || reason.trim().length < 5) {
      throw new BadRequestError(
        "A genuine reason (5+ characters) is required to reopen a closed day",
      );
    }
    this.assertCanAccess(creator, locationId);
    const today = new Date().toISOString().slice(0, 10);

    const day = await CashDrawerDay.findOne({
      where: { tenantId: creator.tenantId, locationId, drawerDate: today },
    });
    if (!day) {
      throw new BadRequestError("No drawer record exists for today to reopen");
    }
    if (day.status !== "closed") {
      throw new BadRequestError("Today's drawer isn't closed");
    }

    await day.update({
      status: "open",
      reopenedBy: creator.userId,
      reopenedAt: new Date(),
      reopenReason: reason.trim(),
    });
    return day;
  }

  // ══════════════════════════════════════════════════════════════
  // NEW - Super-admin correction tool. Recalculates a given day's
  // opening balance from the ledger itself (the same provably-
  // correct logic getOrOpenToday() now uses) and overwrites whatever
  // is currently stored - genuinely for fixing a day whose
  // CashDrawerDay record was already created BEFORE this fix
  // shipped, since the fix above only protects records created
  // AFTER deployment. Only works on an OPEN day - a closed day's
  // numbers are a finalized audit record, so this is deliberately
  // blocked until reopenDay() is used first.
  // ══════════════════════════════════════════════════════════════
  // async recalculateDayOpening(
  //   creator: CreatorContext,
  //   locationId: string,
  //   date: string,
  // ) {
  //   if (creator.role !== "tenant_super_admin") {
  //     throw new ForbiddenError(
  //       "Only a super admin can correct a day's opening balance",
  //     );
  //   }
  //   this.assertCanAccess(creator, locationId);

  //   const day = await CashDrawerDay.findOne({
  //     where: { tenantId: creator.tenantId, locationId, drawerDate: date },
  //   });
  //   if (!day) {
  //     throw new BadRequestError(
  //       `No drawer record exists for ${date} to correct`,
  //     );
  //   }
  //   if (day.status === "closed") {
  //     throw new BadRequestError(
  //       `${date} is closed - reopen it first before correcting its opening balance`,
  //     );
  //   }

  //   const balances = await this.getBalances(creator, locationId);
  //   const daysEntries = await CashDrawerLedger.findAll({
  //     where: { tenantId: creator.tenantId, locationId, entryDate: date },
  //   });
  //   const netOf = (account: Account) =>
  //     daysEntries
  //       .filter((e) => e.account === account)
  //       .reduce((s, e) => s + parseFloat(e.amount), 0);

  //   const correctedOpeningMain = Number(
  //     (balances.main - netOf("main")).toFixed(2),
  //   );
  //   const correctedOpeningPetty = Number(
  //     (balances.petty - netOf("petty")).toFixed(2),
  //   );

  //   const before = {
  //     openingMain: Number(day.openingMain),
  //     openingPetty: Number(day.openingPetty),
  //   };

  //   await day.update({
  //     openingMain: correctedOpeningMain.toFixed(2),
  //     openingPetty: correctedOpeningPetty.toFixed(2),
  //   });

  //   return {
  //     date,
  //     before,
  //     after: {
  //       openingMain: correctedOpeningMain,
  //       openingPetty: correctedOpeningPetty,
  //     },
  //     corrected: true,
  //   };
  // }
  async recalculateDayOpening(
    creator: CreatorContext,
    locationId: string,
    date: string,
    // NEW - optional manual override. When provided, these are used
    // AS-IS instead of the ledger-derived values below - genuinely for
    // a case where the manager/super-admin already knows the real
    // physical opening amount (e.g. from a paper record) and the
    // ledger-derived math still doesn't match reality for some other
    // reason (a missing/unlogged movement that predates the ledger
    // itself). Auto-calculation stays the DEFAULT path - this is an
    // explicit opt-in escape hatch, not the normal flow.
    manualOpeningMain?: number,
    manualOpeningPetty?: number,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a super admin can correct a day's opening balance",
      );
    }
    this.assertCanAccess(creator, locationId);

    const day = await CashDrawerDay.findOne({
      where: { tenantId: creator.tenantId, locationId, drawerDate: date },
    });
    if (!day) {
      throw new BadRequestError(
        `No drawer record exists for ${date} to correct`,
      );
    }
    if (day.status === "closed") {
      throw new BadRequestError(
        `${date} is closed - reopen it first before correcting its opening balance`,
      );
    }

    const isManual =
      manualOpeningMain !== undefined && manualOpeningPetty !== undefined;

    if (isManual) {
      if (manualOpeningMain < 0 || manualOpeningPetty < 0) {
        throw new BadRequestError("Opening amounts can't be negative");
      }
    }

    let correctedOpeningMain: number;
    let correctedOpeningPetty: number;

    if (isManual) {
      correctedOpeningMain = Number(manualOpeningMain.toFixed(2));
      correctedOpeningPetty = Number(manualOpeningPetty.toFixed(2));
    } else {
      // Genuinely the same auto-derivation getOrOpenToday() uses: true
      // opening = current live balance minus everything that has
      // happened on this date per the immutable ledger.
      const balances = await this.getBalances(creator, locationId);
      const daysEntries = await CashDrawerLedger.findAll({
        where: { tenantId: creator.tenantId, locationId, entryDate: date },
      });
      const netOf = (account: Account) =>
        daysEntries
          .filter((e) => e.account === account)
          .reduce((s, e) => s + parseFloat(e.amount), 0);

      correctedOpeningMain = Number((balances.main - netOf("main")).toFixed(2));
      correctedOpeningPetty = Number(
        (balances.petty - netOf("petty")).toFixed(2),
      );
    }

    const before = {
      openingMain: Number(day.openingMain),
      openingPetty: Number(day.openingPetty),
    };

    await day.update({
      openingMain: correctedOpeningMain.toFixed(2),
      openingPetty: correctedOpeningPetty.toFixed(2),
    });

    return {
      date,
      before,
      after: {
        openingMain: correctedOpeningMain,
        openingPetty: correctedOpeningPetty,
      },
      isManual,
      corrected: true,
    };
  }
  // ══════════════════════════════════════════════════════════════
  // Reports / listing
  // ══════════════════════════════════════════════════════════════

  async listLedger(
    creator: CreatorContext,
    filters: {
      locationId?: string;
      account?: Account;
      movementType?: CashMovementType;
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    const where: any = { tenantId: creator.tenantId };

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    } else if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    if (filters.account) where.account = filters.account;
    if (filters.movementType) where.movementType = filters.movementType;

    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    where.entryDate = {
      [Op.between]: [
        filters.startDate || defaultStart,
        filters.endDate || now.toISOString().slice(0, 10),
      ],
    };

    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const { rows, count } = await CashDrawerLedger.findAndCountAll({
      where,
      include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return {
      entries: rows,
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / pageSize)),
      },
    };
  }

  // Trusts the frozen closeDay() snapshot only when the day is
  // GENUINELY closed right now - otherwise reads the live balance,
  // the exact same authoritative source getBalances() reads from, so
  // this can never disagree with the live page.
  async getDailySummary(tenantId: string, locationId: string, date: string) {
    const entries = await CashDrawerLedger.findAll({
      where: { tenantId, locationId, entryDate: date },
      include: [{ model: User, as: "performer", attributes: ["id", "name"] }],
      order: [["createdAt", "ASC"]],
    });

    const sumOf = (type: CashMovementType, account: Account) =>
      entries
        .filter((e) => e.movementType === type && e.account === account)
        .reduce((s, e) => s + parseFloat(e.amount), 0);

    const day = await CashDrawerDay.findOne({
      where: { tenantId, locationId, drawerDate: date },
    });

    const isClosed = day?.status === "closed";

    let closingMain: number | null = null;
    let closingPetty: number | null = null;

    if (
      isClosed &&
      day?.systemClosingMain != null &&
      day?.systemClosingPetty != null
    ) {
      closingMain = Number(day.systemClosingMain);
      closingPetty = Number(day.systemClosingPetty);
    } else {
      const liveBalances = await CashDrawerBalance.findAll({
        where: { tenantId, locationId },
      });
      const main = liveBalances.find((b) => b.account === "main");
      const petty = liveBalances.find((b) => b.account === "petty");
      closingMain = main ? Number(main.currentBalance) : null;
      closingPetty = petty ? Number(petty.currentBalance) : null;
    }

    const expenseEntries = entries
      .filter((e) => e.movementType === "expense")
      .map((e) => ({
        time: e.createdAt,
        account: e.account as Account,
        amount: Math.abs(parseFloat(e.amount)),
        note: e.note || "Expense",
        performedByName: (e as any).performer?.name ?? "—",
      }));

    return {
      date,
      openingMain: day ? Number(day.openingMain) : null,
      openingPetty: day ? Number(day.openingPetty) : null,
      cashSalesTotal:
        sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
      expensesFromMain: Math.abs(
        sumOf("expense", "main") + sumOf("expense_reversal", "main"),
      ),
      expensesFromPetty: Math.abs(
        sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
      ),
      transferredToPetty: sumOf("transfer_in", "petty"),
      expenseEntries,
      closingMain,
      closingPetty,
      isClosed,
      varianceMain:
        isClosed && day?.varianceMain != null ? Number(day.varianceMain) : null,
      variancePetty:
        isClosed && day?.variancePetty != null
          ? Number(day.variancePetty)
          : null,
    };
  }

  async getRangeReport(
    creator: CreatorContext,
    filters: { locationId?: string; startDate?: string; endDate?: string },
  ) {
    if (
      filters.locationId &&
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(filters.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's cash drawer",
      );
    }

    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    } else if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const startDate = filters.startDate || defaultStart;
    const endDate = filters.endDate || now.toISOString().slice(0, 10);
    where.entryDate = { [Op.between]: [startDate, endDate] };

    const entries = await CashDrawerLedger.findAll({ where });

    const sumOf = (type: CashMovementType, account: Account) =>
      entries
        .filter((e) => e.movementType === type && e.account === account)
        .reduce((s, e) => s + parseFloat(e.amount), 0);

    const dayWhere: any = {
      tenantId: creator.tenantId,
      drawerDate: { [Op.between]: [startDate, endDate] },
    };
    if (where.locationId) dayWhere.locationId = where.locationId;

    const days = await CashDrawerDay.findAll({
      where: dayWhere,
      include: [
        { model: User, as: "closer", attributes: ["id", "name"] },
        { model: User, as: "reopener", attributes: ["id", "name"] },
      ],
      order: [["drawerDate", "ASC"]],
    });

    return {
      startDate,
      endDate,
      summary: {
        totalCashSales:
          sumOf("cash_sale", "main") + sumOf("cash_sale_reversal", "main"),
        totalExpensesFromMain: Math.abs(
          sumOf("expense", "main") + sumOf("expense_reversal", "main"),
        ),
        totalExpensesFromPetty: Math.abs(
          sumOf("expense", "petty") + sumOf("expense_reversal", "petty"),
        ),
        totalTransferredToPetty: sumOf("transfer_in", "petty"),
        totalManualAdjustments:
          sumOf("manual_adjustment", "main") +
          sumOf("manual_adjustment", "petty"),
        daysWithVariance: days.filter(
          (d) =>
            (d.varianceMain != null &&
              Math.abs(Number(d.varianceMain)) >= 0.01) ||
            (d.variancePetty != null &&
              Math.abs(Number(d.variancePetty)) >= 0.01),
        ).length,
        // NEW - genuinely the direct count of "manager didn't check"
        // days asked about, so this surfaces at a glance in the range
        // summary rather than requiring someone to scan every row's
        // status in dailyBreakdown below.
        daysNotClosed: days.filter((d) => d.status !== "closed").length,
      },
      dailyBreakdown: days.map((d) => ({
        date: d.drawerDate,
        openingMain: Number(d.openingMain),
        openingPetty: Number(d.openingPetty),
        closingMain:
          d.systemClosingMain != null ? Number(d.systemClosingMain) : null,
        closingPetty:
          d.systemClosingPetty != null ? Number(d.systemClosingPetty) : null,
        countedMain: d.countedMain != null ? Number(d.countedMain) : null,
        countedPetty: d.countedPetty != null ? Number(d.countedPetty) : null,
        varianceMain: d.varianceMain != null ? Number(d.varianceMain) : null,
        variancePetty: d.variancePetty != null ? Number(d.variancePetty) : null,
        varianceNote: d.varianceNote,
        status: d.status,
        closedByName: (d as any).closer?.name ?? null,
        closedAt: d.closedAt,
        reopenedByName: (d as any).reopener?.name ?? null,
        reopenedAt: d.reopenedAt,
        reopenReason: d.reopenReason,
      })),
    };
  }
}

export default new CashDrawerService();

// import { Op, Transaction, QueryTypes } from "sequelize";
// import { v4 as uuidv4 } from "uuid";
// import sequelize from "../db/models/sequelize";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";
// import Party from "../db/models/party";
// import PartyCardAssignment from "../db/models/partyCardAssignment";
// import CardGameEntitlement from "../db/models/cardEntitlement";
// import cardRepository from "../repositories/card.repository";
// import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import cardReissueRepository from "../repositories/cardReissue.repository";
// import Tenant from "../db/models/tenant";
// import locationReceiptSettingsService from "./locationReceiptSettings.service";
// import cardCategoryService from "./cardCategory.service";
// import cardService from "./card.service";
// import auditLogService from "./auditLog.service";
// import { istTodayISO } from "../utils/date.util";
// import logger from "../config/logger.config";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import {
//   CardLike,
//   GAME_CARD_TYPES,
//   planMerge,
//   planMergeIntoNew,
//   planReplace,
// } from "./cardOps.logic";
// import type {
//   MergeByRfidDTO,
//   MergeIntoNewDTO,
//   MergePreviewDTO,
//   ReplaceFaultyCardDTO,
// } from "../dto/cardOps.dto";

// interface Creator {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const toLike = (c: any): CardLike => ({
//   id: c.id,
//   rfidUid: c.rfidUid,
//   cardType: c.cardType,
//   status: c.status,
//   customerId: c.customerId ?? null,
//   customerPhone: c.Customer?.phone ?? null,
//   customerName: c.Customer?.name ?? null,
//   mainBalance: c.mainBalance,
//   bonusBalance: c.bonusBalance,
//   ticketBalance: c.ticketBalance,
//   timePlayBalance: c.timePlayBalance,
//   expireDate: c.expireDate ?? null,
//   issuedLocationId: c.issuedLocationId,
// });

// const escLike = (s: string) => s.replace(/[\\%_]/g, (m) => `\\${m}`);

// class CardOpsService {
//   /* ───────────────────────── find ANY card (no tap needed) ─────────────── */

//   /**
//    * Finds customer AND party/master/technician cards, in any status, by ANY
//    * part of the card number, customer name/phone or party name. This is what
//    * the old customer-only prefix search could not do.
//    */
//   async searchAnyCard(
//     creator: Creator,
//     rawQuery: string,
//     opts: { type?: string; status?: string; limit?: number } = {},
//   ) {
//     const q = (rawQuery ?? "").trim();
//     if (q.length < 3) return { items: [], hasMore: false };
//     const limit = Math.min(Math.max(opts.limit ?? 25, 1), 80);
//     const like = `%${escLike(q)}%`;

//     const where: any = { tenantId: creator.tenantId };
//     // Customer cards are visible to every branch (a customer can recharge /
//     // play anywhere). Party / game cards stay with their own branch.
//     const branchScope =
//       creator.role !== "tenant_super_admin"
//         ? [
//             { cardType: "customer" },
//             { issuedLocationId: { [Op.in]: creator.locationIds ?? [] } },
//           ]
//         : null;
//     if (opts.type && opts.type !== "all") {
//       where.cardType =
//         opts.type === "game" ? { [Op.in]: GAME_CARD_TYPES } : opts.type;
//     }
//     if (opts.status && opts.status !== "all") where.status = opts.status;
//     const textMatch = [
//       { rfidUid: { [Op.like]: like } },
//       { partyLabel: { [Op.like]: like } },
//       { "$Customer.name$": { [Op.like]: like } },
//       { "$Customer.phone$": { [Op.like]: like } },
//     ];
//     if (branchScope)
//       where[Op.and as any] = [{ [Op.or]: branchScope }, { [Op.or]: textMatch }];
//     else where[Op.or as any] = textMatch;

//     const rows = await Card.findAll({
//       where,
//       include: [
//         { model: Customer, required: false },
//         { model: Location, required: false },
//       ],
//       order: [
//         ["status", "ASC"],
//         ["lastPunchAt", "DESC"],
//       ],
//       limit: limit + 1,
//       subQuery: false,
//     });
//     const hasMore = rows.length > limit;
//     const page = rows.slice(0, limit);
//     const ids = page.map((c) => c.id);

//     // plays summary + replacement trail, one query each (not per card)
//     const plays = new Map<
//       string,
//       { used: number; max: number | null; games: number }
//     >();
//     const trail = new Map<string, { replacedBy?: string; replaces?: string }>();
//     if (ids.length) {
//       const ents = await CardGameEntitlement.findAll({
//         where: {
//           tenantId: creator.tenantId,
//           cardId: { [Op.in]: ids },
//           isActive: true,
//         },
//       });
//       for (const e of ents) {
//         const p = plays.get(e.cardId) ?? {
//           used: 0,
//           max: 0 as number | null,
//           games: 0,
//         };
//         p.used += e.playsUsed ?? 0;
//         p.max = e.maxPlays == null || p.max == null ? null : p.max + e.maxPlays;
//         p.games += 1;
//         plays.set(e.cardId, p);
//       }
//       const reps: any[] = await sequelize
//         .query(
//           `SELECT old_card_id, old_rfid, new_card_id, new_rfid FROM card_replacements
//           WHERE tenant_id = :t AND (old_card_id IN (:ids) OR new_card_id IN (:ids))`,
//           {
//             replacements: { t: creator.tenantId, ids },
//             type: QueryTypes.SELECT,
//           },
//         )
//         .catch(() => []);
//       for (const r of reps) {
//         trail.set(r.old_card_id, {
//           ...(trail.get(r.old_card_id) ?? {}),
//           replacedBy: r.new_rfid,
//         });
//         trail.set(r.new_card_id, {
//           ...(trail.get(r.new_card_id) ?? {}),
//           replaces: r.old_rfid,
//         });
//       }
//     }

//     const now = Date.now();
//     const items = page.map((c: any) => ({
//       id: c.id,
//       rfidUid: c.rfidUid,
//       cardType: c.cardType,
//       status: c.status,
//       partyId: c.partyId ?? null,
//       partyLabel: c.partyLabel ?? null,
//       expiresAt: c.expiresAt ?? null,
//       isExpired: !!c.expiresAt && new Date(c.expiresAt).getTime() <= now,
//       lastPunchAt: c.lastPunchAt ?? null,
//       mainBalance: c.mainBalance,
//       bonusBalance: c.bonusBalance,
//       ticketBalance: c.ticketBalance,
//       customerId: c.customerId ?? null,
//       customerName: c.Customer?.name ?? null,
//       customerPhone: c.Customer?.phone ?? null,
//       locationId: c.issuedLocationId,
//       locationName: c.Location?.name ?? null,
//       plays: plays.get(c.id) ?? null,
//       replacedBy: trail.get(c.id)?.replacedBy ?? null,
//       replaces: trail.get(c.id)?.replaces ?? null,
//     }));
//     return { items, hasMore };
//   }

//   /* ─────────────────────────────── merge ───────────────────────────────── */

//   private async loadByRfids(
//     creator: Creator,
//     rfids: string[],
//     transaction?: Transaction,
//     lock = false,
//   ) {
//     const uniq = [...new Set(rfids.map((r) => r.trim()))];
//     const rows = await Card.findAll({
//       where: { tenantId: creator.tenantId, rfidUid: { [Op.in]: uniq } },
//       include: [{ model: Customer, required: false }],
//       order: [["id", "ASC"]], // fixed order = no deadlocks between two cashiers
//       transaction,
//       lock: lock && transaction ? transaction.LOCK.UPDATE : undefined,
//       // MySQL can't lock a LEFT JOINed row set cleanly - lock only the cards
//       ...(lock ? { subQuery: false } : {}),
//     } as any);
//     const missing = uniq.filter((u) => !rows.some((r) => r.rfidUid === u));
//     if (missing.length)
//       throw new NotFoundError(`Card not found: ${missing.join(", ")}`);
//     return rows as any[];
//   }

//   private async assertNoOpenSoftPlay(
//     tenantId: string,
//     cardIds: string[],
//     transaction: Transaction,
//   ) {
//     try {
//       const rows: any[] = await sequelize.query(
//         `SELECT card_id FROM soft_play_sessions
//           WHERE tenant_id = :t AND card_id IN (:ids) AND status = 'active' LIMIT 1`,
//         {
//           replacements: { t: tenantId, ids: cardIds },
//           type: QueryTypes.SELECT,
//           transaction,
//         },
//       );
//       if (rows.length)
//         throw new BadRequestError(
//           "A soft-play session is still running on one of these cards - check the child out first",
//         );
//     } catch (e: any) {
//       if (/doesn't exist|ER_NO_SUCH_TABLE/i.test(String(e?.message ?? e)))
//         return;
//       throw e;
//     }
//   }

//   async previewMerge(
//     creator: Creator,
//     dto: MergePreviewDTO & Partial<MergeByRfidDTO>,
//   ) {
//     const cards = await this.loadByRfids(creator, [
//       dto.targetRfid,
//       ...dto.sourceRfids,
//     ]);
//     const byRfid = new Map(cards.map((c) => [c.rfidUid, c]));
//     const target = byRfid.get(dto.targetRfid.trim())!;
//     const sources = [...new Set(dto.sourceRfids.map((r) => r.trim()))].map(
//       (r) => byRfid.get(r)!,
//     );
//     const plan = planMerge({
//       role: creator.role,
//       allowedLocationIds: creator.locationIds ?? [],
//       target: toLike(target),
//       sources: sources.map(toLike),
//       todayISO: istTodayISO(),
//       confirmDifferentPhone: dto.confirmDifferentPhone,
//       reason: dto.reason,
//     });
//     return {
//       ...plan,
//       target: toLike(target),
//       sources: sources.map(toLike),
//     };
//   }

//   async mergeByRfid(creator: Creator, dto: MergeByRfidDTO) {
//     if (dto.sourceRfids.map((r) => r.trim()).includes(dto.targetRfid.trim()))
//       throw new BadRequestError("The surviving card can't also be merged away");

//     return sequelize.transaction(async (transaction) => {
//       // lock cards in a fixed order, then validate on the LOCKED, fresh data
//       const cards = await this.loadByRfids(
//         creator,
//         [dto.targetRfid, ...dto.sourceRfids],
//         transaction,
//         true,
//       );
//       const byRfid = new Map(cards.map((c) => [c.rfidUid, c]));
//       const target = byRfid.get(dto.targetRfid.trim())!;
//       const sources = [...new Set(dto.sourceRfids.map((r) => r.trim()))].map(
//         (r) => byRfid.get(r)!,
//       );

//       const plan = planMerge({
//         role: creator.role,
//         allowedLocationIds: creator.locationIds ?? [],
//         target: toLike(target),
//         sources: sources.map(toLike),
//         todayISO: istTodayISO(),
//         confirmDifferentPhone: dto.confirmDifferentPhone,
//         reason: dto.reason,
//       });
//       if (!plan.ok) throw new BadRequestError(plan.errors.join(" · "));
//       await this.assertNoOpenSoftPlay(
//         creator.tenantId,
//         [target.id, ...sources.map((s) => s.id)],
//         transaction,
//       );

//       const groupId = uuidv4();
//       for (const s of sources) {
//         await sequelize.query(
//           `INSERT INTO card_merge_logs
//              (id, merge_group_id, tenant_id, location_id, target_card_id, target_rfid,
//               target_customer_id, source_card_id, source_rfid, source_customer_id,
//               source_customer_name, source_customer_phone, moved_main, moved_bonus,
//               moved_tickets, moved_time_play, cross_customer, different_phone, reason, merged_by)
//            VALUES (:id, :g, :t, :loc, :tc, :tr, :tcu, :sc, :sr, :scu, :scn, :scp,
//                    :m, :b, :tk, :tp, :cross, :diff, :reason, :by)`,
//           {
//             transaction,
//             replacements: {
//               id: uuidv4(),
//               g: groupId,
//               t: creator.tenantId,
//               loc: target.issuedLocationId,
//               tc: target.id,
//               tr: target.rfidUid,
//               tcu: target.customerId,
//               sc: s.id,
//               sr: s.rfidUid,
//               scu: s.customerId,
//               scn: s.Customer?.name ?? null,
//               scp: s.Customer?.phone ?? null,
//               m: s.mainBalance,
//               b: s.bonusBalance,
//               tk: s.ticketBalance,
//               tp: s.timePlayBalance,
//               cross: plan.crossCustomer ? 1 : 0,
//               diff: plan.differentPhone ? 1 : 0,
//               reason: dto.reason?.trim() || null,
//               by: creator.userId,
//             },
//           },
//         );

//         // Source goes back to a BLANK card - same reset the old merge did.
//         await s.update(
//           {
//             customerId: null,
//             mainBalance: "0.00",
//             bonusBalance: "0.00",
//             ticketBalance: 0,
//             timePlayBalance: "0.00",
//             status: "unassigned",
//             assignedAt: null,
//             previousCardId: null,
//           } as any,
//           { transaction },
//         );
//         await cardCategoryService.releaseStockWithinTransaction(
//           creator.tenantId,
//           s.issuedLocationId,
//           s.categoryId,
//           transaction,
//         );
//       }

//       await target.update(
//         {
//           mainBalance: plan.totals.mainBalance,
//           bonusBalance: plan.totals.bonusBalance,
//           ticketBalance: plan.totals.ticketBalance,
//           timePlayBalance: plan.totals.timePlayBalance,
//         } as any,
//         { transaction },
//       );

//       if (
//         Number(plan.added.main) !== 0 ||
//         Number(plan.added.bonus) !== 0 ||
//         plan.added.tickets !== 0
//       ) {
//         await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           {
//             cardId: target.id,
//             locationId: target.issuedLocationId,
//             cashierId: creator.userId,
//             type: "merge_credit" as const,
//             amountMain: plan.added.main,
//             amountBonus: plan.added.bonus,
//             amountTickets: plan.added.tickets,
//             discountPct: "0.00",
//             finalAmount: "0.00", // no cash moved - never counted as sale
//             paymentMode: null,
//             packageId: null,
//             referenceId: `merge-${groupId}`,
//             receiptNumber: null,
//             balanceAfterMain: plan.totals.mainBalance,
//             balanceAfterBonus: plan.totals.bonusBalance,
//             balanceAfterTickets: plan.totals.ticketBalance,
//           } as any,
//           transaction,
//         );
//       }

//       return {
//         mergeGroupId: groupId,
//         targetCardId: target.id,
//         targetRfid: target.rfidUid,
//         mergedRfids: sources.map((s) => s.rfidUid),
//         crossCustomer: plan.crossCustomer,
//         newBalances: plan.totals,
//         warnings: plan.warnings,
//       };
//     });
//   }

//   /* ───────────────── merge into a NEW blank card (reissue) ────────────────── */

//   /** Same rule reissueCard uses: the picked category, else the single one. */
//   private async pickCategoryForNewCard(
//     tenantId: string,
//     locationId: string,
//     primaryCategoryId: string | null,
//     explicit?: string | null,
//   ): Promise<string | null> {
//     if (explicit) return explicit;
//     const cross = await cardCategoryService.resolveCrossBranchCategoryId(
//       tenantId,
//       locationId,
//       primaryCategoryId,
//     );
//     if (cross) return cross;
//     const available = await cardCategoryService.listAvailableForLocation(
//       tenantId,
//       locationId,
//     );
//     return available.length === 1 ? available[0].categoryId : null;
//   }

//   private mergeIntoNewPlan(
//     creator: Creator,
//     dto: MergeIntoNewDTO,
//     cards: any[],
//     newCard: any | null,
//     tenantMinimum: number,
//   ) {
//     const byRfid = new Map(cards.map((c) => [c.rfidUid, c]));
//     const rfids = [...new Set(dto.cardRfids.map((r) => r.trim()))];
//     const primaryRfid = (dto.primaryRfid ?? rfids[0]).trim();
//     if (!rfids.includes(primaryRfid))
//       throw new BadRequestError(
//         "The main card must be one of the cards being merged",
//       );
//     const primary = byRfid.get(primaryRfid)!;
//     const others = rfids
//       .filter((r) => r !== primaryRfid)
//       .map((r) => byRfid.get(r)!);
//     const plan = planMergeIntoNew({
//       role: creator.role,
//       allowedLocationIds: creator.locationIds ?? [],
//       primary: toLike(primary),
//       others: others.map(toLike),
//       newRfid: dto.newRfid,
//       newCard: newCard ? toLike(newCard) : null,
//       todayISO: istTodayISO(),
//       confirmDifferentPhone: dto.confirmDifferentPhone,
//       reason: dto.reason,
//       fee: {
//         tenantMinimum,
//         feeAmount: dto.feeAmount ?? null,
//         waive: dto.waiveFee,
//         waiveReason: dto.waiveReason,
//         paymentMode: dto.paymentMode ?? null,
//       },
//     });
//     return { plan, primary, others };
//   }

//   private async tenantReissueFee(tenantId: string, transaction?: Transaction) {
//     const tenant: any = await Tenant.findByPk(tenantId, { transaction });
//     const v = tenant ? parseFloat(tenant.cardReissueFee) : 50;
//     return Number.isFinite(v) ? v : 50;
//   }

//   async previewMergeIntoNew(creator: Creator, dto: MergeIntoNewDTO) {
//     const cards = await this.loadByRfids(creator, dto.cardRfids);
//     const newCard: any = await Card.findOne({
//       where: { tenantId: creator.tenantId, rfidUid: dto.newRfid.trim() },
//       include: [{ model: Customer, required: false }],
//     });
//     const minimum = await this.tenantReissueFee(creator.tenantId);
//     const { plan, primary, others } = this.mergeIntoNewPlan(
//       creator,
//       dto,
//       cards,
//       newCard,
//       minimum,
//     );
//     return {
//       ...plan,
//       reissueFeeDefault: minimum,
//       primary: toLike(primary),
//       others: others.map(toLike),
//       newCardState: !newCard
//         ? "new"
//         : newCard.status === "unassigned"
//           ? "blank"
//           : "taken",
//     };
//   }

//   async mergeIntoNewCard(creator: Creator, dto: MergeIntoNewDTO) {
//     const newRfid = dto.newRfid.trim();
//     const minimum = await this.tenantReissueFee(creator.tenantId);

//     const result = await sequelize.transaction(async (transaction) => {
//       const cards = await this.loadByRfids(
//         creator,
//         dto.cardRfids,
//         transaction,
//         true,
//       );
//       const existingNew: any = await Card.findOne({
//         where: { tenantId: creator.tenantId, rfidUid: newRfid },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });

//       const { plan, primary, others } = this.mergeIntoNewPlan(
//         creator,
//         dto,
//         cards,
//         existingNew,
//         minimum,
//       );
//       if (!plan.ok) throw new BadRequestError(plan.errors.join(" · "));

//       const oldCards = [primary, ...others];
//       await this.assertNoOpenSoftPlay(
//         creator.tenantId,
//         oldCards.map((c) => c.id),
//         transaction,
//       );

//       const locationId: string = primary.issuedLocationId;

//       // 1) old plastic goes back to the pool FIRST, so its stock can be reused
//       //    by the new card and a branch with 0 stock isn't blocked for no reason.
//       for (const c of oldCards) {
//         await cardCategoryService.releaseStockWithinTransaction(
//           creator.tenantId,
//           c.issuedLocationId,
//           c.categoryId,
//           transaction,
//         );
//       }
//       const pickedCategoryId = await this.pickCategoryForNewCard(
//         creator.tenantId,
//         locationId,
//         primary.categoryId ?? null,
//         dto.categoryId,
//       );
//       let newCategoryId: string | null = pickedCategoryId;
//       let categorySubstituted = false;
//       if (pickedCategoryId) {
//         const stock = await cardCategoryService.resolveAndReserveStock(
//           creator.tenantId,
//           locationId,
//           transaction,
//           { explicitCategoryId: pickedCategoryId },
//         );
//         newCategoryId = stock.categoryId;
//         categorySubstituted = stock.substituted;
//       }

//       // 2) the new card - gets the customer, the combined balances, the
//       //    main card's expiry. Same fields reissueCard sets.
//       const fields: any = {
//         customerId: primary.customerId,
//         issuedLocationId: locationId,
//         mainBalance: plan.totals.mainBalance,
//         bonusBalance: plan.totals.bonusBalance,
//         ticketBalance: plan.totals.ticketBalance,
//         timePlayBalance: plan.totals.timePlayBalance,
//         expireDate: primary.expireDate ?? null,
//         categoryId: newCategoryId,
//         status: "active",
//         assignedAt: new Date(),
//         previousCardId: primary.id,
//       };
//       let newCard: any;
//       if (existingNew) {
//         await cardRepository.updateForTenant(
//           creator.tenantId,
//           existingNew.id,
//           fields,
//           {
//             transaction,
//           },
//         );
//         newCard = await cardRepository.findByIdForTenant(
//           creator.tenantId,
//           existingNew.id,
//           {
//             transaction,
//           },
//         );
//       } else {
//         newCard = await cardRepository.createForTenant(
//           creator.tenantId,
//           { ...fields, rfidUid: newRfid, legacyGuid: null } as any,
//           { transaction },
//         );
//       }

//       // 3) every old card -> blank, reusable (same reset the normal merge does).
//       //    Snapshot first: after the reset the instances no longer hold the
//       //    customer / balances that the history rows below must record.
//       const snap = oldCards.map((c) => ({
//         id: c.id as string,
//         rfidUid: c.rfidUid as string,
//         customerId: c.customerId as string,
//         mainBalance: c.mainBalance as string,
//         bonusBalance: c.bonusBalance as string,
//         ticketBalance: c.ticketBalance as number,
//       }));
//       const groupId = uuidv4();
//       const reasonText = dto.reason?.trim() || null;
//       for (const c of oldCards) {
//         await sequelize.query(
//           `INSERT INTO card_merge_logs
//              (id, merge_group_id, tenant_id, location_id, target_card_id, target_rfid,
//               target_customer_id, source_card_id, source_rfid, source_customer_id,
//               source_customer_name, source_customer_phone, moved_main, moved_bonus,
//               moved_tickets, moved_time_play, cross_customer, different_phone,
//               into_new_card, fee_amount, reason, merged_by)
//            VALUES (:id, :g, :t, :loc, :tc, :tr, :tcu, :sc, :sr, :scu, :scn, :scp,
//                    :m, :b, :tk, :tp, :cross, :diff, 1, :fee, :reason, :by)`,
//           {
//             transaction,
//             replacements: {
//               id: uuidv4(),
//               g: groupId,
//               t: creator.tenantId,
//               loc: locationId,
//               tc: newCard.id,
//               tr: newRfid,
//               tcu: primary.customerId,
//               sc: c.id,
//               sr: c.rfidUid,
//               scu: c.customerId,
//               scn: c.Customer?.name ?? null,
//               scp: c.Customer?.phone ?? null,
//               m: c.mainBalance,
//               b: c.bonusBalance,
//               tk: c.ticketBalance,
//               tp: c.timePlayBalance,
//               cross: plan.crossCustomer ? 1 : 0,
//               diff: plan.differentPhone ? 1 : 0,
//               fee: plan.fee.toFixed(2),
//               reason: reasonText,
//               by: creator.userId,
//             },
//           },
//         );
//       }
//       for (const c of oldCards) {
//         await c.update(
//           {
//             customerId: null,
//             mainBalance: "0.00",
//             bonusBalance: "0.00",
//             ticketBalance: 0,
//             timePlayBalance: "0.00",
//             status: "unassigned",
//             assignedAt: null,
//             previousCardId: null,
//           } as any,
//           { transaction },
//         );
//       }

//       // 4) money rows. merge_credit = balances moved (never a sale),
//       //    reissue_fee = the only real cash (counted exactly like a reissue).
//       await walletTransactionRepository.createWithinTransaction(
//         creator.tenantId,
//         {
//           cardId: newCard.id,
//           locationId,
//           cashierId: creator.userId,
//           type: "merge_credit" as const,
//           amountMain: plan.totals.mainBalance,
//           amountBonus: plan.totals.bonusBalance,
//           amountTickets: plan.totals.ticketBalance,
//           discountPct: "0.00",
//           finalAmount: "0.00",
//           paymentMode: null,
//           packageId: null,
//           referenceId: `merge-${groupId}`,
//           receiptNumber: null,
//           balanceAfterMain: plan.totals.mainBalance,
//           balanceAfterBonus: plan.totals.bonusBalance,
//           balanceAfterTickets: plan.totals.ticketBalance,
//         } as any,
//         transaction,
//       );

//       let feeTransactionId: string | null = null;
//       let receiptNumber: string | null = null;
//       if (plan.fee > 0) {
//         receiptNumber =
//           await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
//             creator.tenantId,
//             locationId,
//             transaction,
//           );
//         const tx = await walletTransactionRepository.createWithinTransaction(
//           creator.tenantId,
//           {
//             cardId: newCard.id,
//             locationId,
//             cashierId: creator.userId,
//             type: "reissue_fee",
//             amountMain: "0.00",
//             amountBonus: "0.00",
//             amountTickets: 0,
//             discountPct: "0.00",
//             finalAmount: plan.fee.toFixed(2),
//             paymentMode: dto.paymentMode ?? null,
//             packageId: null,
//             referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
//             receiptNumber,
//             balanceAfterMain: newCard.mainBalance,
//             balanceAfterBonus: newCard.bonusBalance,
//             balanceAfterTickets: newCard.ticketBalance,
//           } as any,
//           transaction,
//         );
//         feeTransactionId = tx.id;
//       }

//       await Customer.update(
//         { locationId },
//         {
//           where: { id: primary.customerId, tenantId: creator.tenantId },
//           transaction,
//         },
//       );

//       // 5) show up in the existing "Card reissue" report: one row per old card,
//       //    the fee is attached to the first row only (never counted twice).
//       const remark = [
//         `Merged ${snap.length} cards into ${newRfid}`,
//         plan.feeWaived ? `fee waived: ${dto.waiveReason?.trim()}` : null,
//         reasonText,
//       ]
//         .filter(Boolean)
//         .join(" | ")
//         .slice(0, 250);
//       let first = true;
//       for (const c of snap) {
//         await cardReissueRepository.createForTenant(
//           creator.tenantId,
//           {
//             oldCardId: c.id,
//             newCardId: newCard.id,
//             customerId: c.customerId,
//             locationId,
//             reissuedBy: creator.userId,
//             reason: "other",
//             remarks: remark,
//             feeTransactionId: first ? feeTransactionId : null,
//             mainBalanceCarried: c.mainBalance,
//             bonusBalanceCarried: c.bonusBalance,
//             ticketBalanceCarried: c.ticketBalance,
//           } as any,
//           { transaction },
//         );
//         first = false;
//       }

//       return {
//         mergeGroupId: groupId,
//         locationId,
//         newCardId: newCard.id as string,
//         newRfid,
//         mergedRfids: snap.map((c) => c.rfidUid),
//         crossCustomer: plan.crossCustomer,
//         newBalances: plan.totals,
//         feeCharged: plan.fee,
//         feeWaived: plan.feeWaived,
//         receiptNumber,
//         categorySubstituted,
//         warnings: plan.warnings,
//       };
//     });

//     try {
//       await auditLogService.log({
//         tenantId: creator.tenantId,
//         locationId: result.locationId,
//         actorId: creator.userId,
//         actorRole: creator.role,
//         action: "update",
//         entityType: "card",
//         entityId: result.newCardId,
//         summary:
//           `${result.mergedRfids.length} cards (${result.mergedRfids.join(", ")}) merged into NEW card ${result.newRfid}, fee ₹${result.feeCharged}${result.feeWaived ? " (waived)" : ""}`.slice(
//             0,
//             300,
//           ),
//         meta: {
//           event: "card_merge_into_new",
//           ...result,
//           waiveReason: dto.waiveReason ?? null,
//         },
//       } as any);
//     } catch (e) {
//       logger.warn("merge-into-new audit failed", e as any);
//     }
//     return result;
//   }

//   /* ──────────────────────── replace faulty game card ───────────────────── */

//   async replaceFaultyCard(creator: Creator, dto: ReplaceFaultyCardDTO) {
//     const oldRfid = dto.oldRfid.trim();
//     const newRfid = dto.newRfid.trim();

//     const result = await sequelize.transaction(async (transaction) => {
//       const old: any = await Card.findOne({
//         where: { tenantId: creator.tenantId, rfidUid: oldRfid },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });
//       if (!old) throw new NotFoundError(`Card ${oldRfid} not found`);

//       const existingNew: any = await Card.findOne({
//         where: { tenantId: creator.tenantId, rfidUid: newRfid },
//         transaction,
//         lock: transaction.LOCK.UPDATE,
//       });

//       const ents = await CardGameEntitlement.findAll({
//         where: { tenantId: creator.tenantId, cardId: old.id, isActive: true },
//         transaction,
//       });
//       const party = old.partyId
//         ? await Party.findOne({
//             where: { id: old.partyId, tenantId: creator.tenantId },
//             transaction,
//           })
//         : null;

//       const plan = planReplace({
//         role: creator.role,
//         allowedLocationIds: creator.locationIds ?? [],
//         oldCard: {
//           ...toLike(old),
//           partyId: old.partyId,
//           expiresAt: old.expiresAt,
//         },
//         newCard: existingNew ? toLike(existingNew) : null,
//         newRfid,
//         entitlements: ents.map((e) => ({
//           deviceId: e.deviceId,
//           maxPlays: e.maxPlays,
//           playsUsed: e.playsUsed ?? 0,
//         })),
//         party: party
//           ? {
//               id: party.id,
//               status: party.status as string,
//               settledAt: party.settledAt as any,
//             }
//           : null,
//         reason: dto.reason,
//         remarks: dto.remarks,
//         now: new Date(),
//       });
//       if (!plan.ok) throw new BadRequestError(plan.errors.join(" · "));

//       // abuse guard: a party that keeps "losing" cards needs the owner's eye
//       if (old.partyId && creator.role !== "tenant_super_admin") {
//         const [{ c }]: any = await sequelize.query(
//           `SELECT COUNT(*) AS c FROM card_replacements WHERE tenant_id = :t AND party_id = :p`,
//           {
//             replacements: { t: creator.tenantId, p: old.partyId },
//             type: QueryTypes.SELECT,
//             transaction,
//           },
//         );
//         if (Number(c) >= 5)
//           throw new ForbiddenError(
//             "This party already had 5 card replacements - ask the owner to approve more",
//           );
//       }
//       await this.assertNoOpenSoftPlay(creator.tenantId, [old.id], transaction);

//       // 1) bring the new card up through the SAME routine used for normal
//       //    game-card issue (stock, assignment row...). Crucially this does NOT
//       //    go through addCardsToParty, so the party bill / cardCount stay put.
//       const newCard: any = await cardService.issueGameCardWithinTransaction(
//         creator,
//         {
//           cardType: old.cardType,
//           locationId: old.issuedLocationId,
//           rfidUid: newRfid,
//           devices: plan.entitlements
//             .filter((e) => e.deviceId)
//             .map((e) => ({
//               deviceId: e.deviceId as string,
//               maxPlays: e.maxPlays ?? undefined,
//             })),
//           partyLabel: old.partyLabel ?? undefined,
//           customerPackageId: old.customerPackageId ?? undefined,
//           partyId: old.partyId ?? null,
//         } as any,
//         transaction,
//       );

//       // 2) exact same time window + plays already used (no free extra plays)
//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         newCard.id,
//         { expiresAt: plan.expiresAt, previousCardId: old.id } as any,
//         { transaction },
//       );
//       const newEnts = await CardGameEntitlement.findAll({
//         where: {
//           tenantId: creator.tenantId,
//           cardId: newCard.id,
//           isActive: true,
//         },
//         transaction,
//       });
//       for (const ne of newEnts) {
//         const src = plan.entitlements.find((e) => e.deviceId === ne.deviceId);
//         if (src && src.playsUsed > 0)
//           await ne.update({ playsUsed: src.playsUsed } as any, { transaction });
//       }

//       // 3) retire the faulty card: reader rejects non-active cards
//       await cardGameEntitlementRepository.deactivateAllForCard(
//         creator.tenantId,
//         old.id,
//         transaction,
//       );
//       await cardRepository.updateForTenant(
//         creator.tenantId,
//         old.id,
//         { status: "lost", partyId: null } as any,
//         { transaction },
//       );
//       await PartyCardAssignment.update(
//         {
//           isVoided: true,
//           voidedAt: new Date(),
//           voidedBy: creator.userId,
//           voidReason: `Replaced by ${newRfid} (${dto.reason})`.slice(0, 250),
//         } as any,
//         {
//           where: {
//             tenantId: creator.tenantId,
//             cardId: old.id,
//             isVoided: false,
//           },
//           transaction,
//         },
//       );
//       try {
//         await sequelize.query(
//           `UPDATE soft_play_sessions SET card_id = :n WHERE card_id = :o AND tenant_id = :t AND status = 'active'`,
//           {
//             replacements: { n: newCard.id, o: old.id, t: creator.tenantId },
//             transaction,
//           },
//         );
//       } catch (e: any) {
//         if (!/doesn't exist|ER_NO_SUCH_TABLE/i.test(String(e?.message ?? e)))
//           throw e;
//       }

//       const playsUsedTotal = plan.entitlements.reduce(
//         (a, e) => a + e.playsUsed,
//         0,
//       );
//       await sequelize.query(
//         `INSERT INTO card_replacements
//            (id, tenant_id, location_id, old_card_id, old_rfid, new_card_id, new_rfid,
//             card_type, party_id, party_label, reason, remarks, plays_used_total, replaced_by)
//          VALUES (:id,:t,:loc,:oc,:or,:nc,:nr,:ct,:pid,:pl,:reason,:rem,:pu,:by)`,
//         {
//           transaction,
//           replacements: {
//             id: uuidv4(),
//             t: creator.tenantId,
//             loc: old.issuedLocationId,
//             oc: old.id,
//             or: old.rfidUid,
//             nc: newCard.id,
//             nr: newRfid,
//             ct: old.cardType,
//             pid: old.partyId ?? null,
//             pl: old.partyLabel ?? null,
//             reason: dto.reason,
//             rem: dto.remarks?.trim() || null,
//             pu: playsUsedTotal,
//             by: creator.userId,
//           },
//         },
//       );

//       return {
//         locationId: old.issuedLocationId as string,
//         oldCardId: old.id,
//         oldRfid: old.rfidUid,
//         newCardId: newCard.id,
//         newRfid,
//         partyId: old.partyId ?? null,
//         partyLabel: old.partyLabel ?? null,
//         playsCarriedOver: playsUsedTotal,
//         expiresAt: plan.expiresAt,
//         warnings: plan.warnings,
//         billChanged: false,
//       };
//     });

//     try {
//       await auditLogService.log({
//         tenantId: creator.tenantId,
//         locationId: result.locationId,
//         actorId: creator.userId,
//         actorRole: creator.role,
//         action: "update",
//         entityType: "card",
//         entityId: result.newCardId,
//         summary:
//           `Faulty card ${result.oldRfid} replaced by ${result.newRfid}${result.partyLabel ? ` (party ${result.partyLabel})` : ""}`.slice(
//             0,
//             300,
//           ),
//         meta: { event: "card_replaced_faulty", ...result, reason: dto.reason },
//       } as any);
//     } catch (e) {
//       logger.warn("card replace audit failed", e as any);
//     }
//     return result;
//   }
// }

// export default new CardOpsService();

import { filterVisible, getPrivateLocationIds } from "./customerVisibility";
import { Op, Transaction, QueryTypes } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import sequelize from "../db/models/sequelize";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import Party from "../db/models/party";
import PartyCardAssignment from "../db/models/partyCardAssignment";
import CardGameEntitlement from "../db/models/cardEntitlement";
import cardRepository from "../repositories/card.repository";
import cardGameEntitlementRepository from "../repositories/cardGameEntitlement.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import cardReissueRepository from "../repositories/cardReissue.repository";
import Tenant from "../db/models/tenant";
import locationReceiptSettingsService from "./locationReceiptSettings.service";
import cardCategoryService from "./cardCategory.service";
import cardService from "./card.service";
import auditLogService from "./auditLog.service";
import { istTodayISO } from "../utils/date.util";
import logger from "../config/logger.config";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import {
  CardLike,
  GAME_CARD_TYPES,
  planMerge,
  planMergeIntoNew,
  planReplace,
} from "./cardOps.logic";
import type {
  MergeByRfidDTO,
  MergeIntoNewDTO,
  MergePreviewDTO,
  ReplaceFaultyCardDTO,
} from "../dto/cardOps.dto";

interface Creator {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const toLike = (c: any): CardLike => ({
  id: c.id,
  rfidUid: c.rfidUid,
  cardType: c.cardType,
  status: c.status,
  customerId: c.customerId ?? null,
  customerPhone: c.Customer?.phone ?? null,
  customerName: c.Customer?.name ?? null,
  mainBalance: c.mainBalance,
  bonusBalance: c.bonusBalance,
  ticketBalance: c.ticketBalance,
  timePlayBalance: c.timePlayBalance,
  expireDate: c.expireDate ?? null,
  issuedLocationId: c.issuedLocationId,
});

const escLike = (s: string) => s.replace(/[\\%_]/g, (m) => `\\${m}`);

class CardOpsService {
  /* ───────────────────────── find ANY card (no tap needed) ─────────────── */

  /**
   * Finds customer AND party/master/technician cards, in any status, by ANY
   * part of the card number, customer name/phone or party name. This is what
   * the old customer-only prefix search could not do.
   */
  async searchAnyCard(
    creator: Creator,
    rawQuery: string,
    opts: { type?: string; status?: string; limit?: number } = {},
  ) {
    const q = (rawQuery ?? "").trim();
    if (q.length < 3) return { items: [], hasMore: false };
    const limit = Math.min(Math.max(opts.limit ?? 25, 1), 80);
    const like = `%${escLike(q)}%`;

    const where: any = { tenantId: creator.tenantId };
    // Customer cards are visible to every branch (a customer can recharge /
    // play anywhere). Party / game cards stay with their own branch.
    const branchScope =
      creator.role !== "tenant_super_admin"
        ? [
            { cardType: "customer" },
            { issuedLocationId: { [Op.in]: creator.locationIds ?? [] } },
          ]
        : null;
    if (opts.type && opts.type !== "all") {
      where.cardType =
        opts.type === "game" ? { [Op.in]: GAME_CARD_TYPES } : opts.type;
    }
    if (opts.status && opts.status !== "all") where.status = opts.status;
    const textMatch = [
      { rfidUid: { [Op.like]: like } },
      { partyLabel: { [Op.like]: like } },
      { "$Customer.name$": { [Op.like]: like } },
      { "$Customer.phone$": { [Op.like]: like } },
    ];
    if (branchScope)
      where[Op.and as any] = [{ [Op.or]: branchScope }, { [Op.or]: textMatch }];
    else where[Op.or as any] = textMatch;

    const rows = await Card.findAll({
      where,
      include: [
        { model: Customer, required: false },
        { model: Location, required: false },
      ],
      order: [
        ["status", "ASC"],
        ["lastPunchAt", "DESC"],
      ],
      limit: limit + 1,
      subQuery: false,
    });
    // Private-branch rule (no-op unless some branch is private).
    const visibleRows = await filterVisible(
      creator,
      rows as any[],
      (c: any) => c.Customer?.locationId,
      (c: any) => c.customerId,
    );
    const hasMore = visibleRows.length > limit;
    const page = (visibleRows as typeof rows).slice(0, limit);
    const ids = page.map((c) => c.id);

    // plays summary + replacement trail, one query each (not per card)
    const plays = new Map<
      string,
      { used: number; max: number | null; games: number }
    >();
    const trail = new Map<string, { replacedBy?: string; replaces?: string }>();
    if (ids.length) {
      const ents = await CardGameEntitlement.findAll({
        where: {
          tenantId: creator.tenantId,
          cardId: { [Op.in]: ids },
          isActive: true,
        },
      });
      for (const e of ents) {
        const p = plays.get(e.cardId) ?? {
          used: 0,
          max: 0 as number | null,
          games: 0,
        };
        p.used += e.playsUsed ?? 0;
        p.max = e.maxPlays == null || p.max == null ? null : p.max + e.maxPlays;
        p.games += 1;
        plays.set(e.cardId, p);
      }
      const reps: any[] = await sequelize
        .query(
          `SELECT old_card_id, old_rfid, new_card_id, new_rfid FROM card_replacements
          WHERE tenant_id = :t AND (old_card_id IN (:ids) OR new_card_id IN (:ids))`,
          {
            replacements: { t: creator.tenantId, ids },
            type: QueryTypes.SELECT,
          },
        )
        .catch(() => []);
      for (const r of reps) {
        trail.set(r.old_card_id, {
          ...(trail.get(r.old_card_id) ?? {}),
          replacedBy: r.new_rfid,
        });
        trail.set(r.new_card_id, {
          ...(trail.get(r.new_card_id) ?? {}),
          replaces: r.old_rfid,
        });
      }
    }

    const now = Date.now();
    const items = page.map((c: any) => ({
      id: c.id,
      rfidUid: c.rfidUid,
      cardType: c.cardType,
      status: c.status,
      partyId: c.partyId ?? null,
      partyLabel: c.partyLabel ?? null,
      expiresAt: c.expiresAt ?? null,
      isExpired: !!c.expiresAt && new Date(c.expiresAt).getTime() <= now,
      lastPunchAt: c.lastPunchAt ?? null,
      mainBalance: c.mainBalance,
      bonusBalance: c.bonusBalance,
      ticketBalance: c.ticketBalance,
      customerId: c.customerId ?? null,
      customerName: c.Customer?.name ?? null,
      customerPhone: c.Customer?.phone ?? null,
      locationId: c.issuedLocationId,
      locationName: c.Location?.name ?? null,
      plays: plays.get(c.id) ?? null,
      replacedBy: trail.get(c.id)?.replacedBy ?? null,
      replaces: trail.get(c.id)?.replaces ?? null,
    }));
    return { items, hasMore };
  }

  /* ─────────────────────────────── merge ───────────────────────────────── */

  private async loadByRfids(
    creator: Creator,
    rfids: string[],
    transaction?: Transaction,
    lock = false,
  ) {
    const uniq = [...new Set(rfids.map((r) => r.trim()))];
    const rows = await Card.findAll({
      where: { tenantId: creator.tenantId, rfidUid: { [Op.in]: uniq } },
      include: [{ model: Customer, required: false }],
      order: [["id", "ASC"]], // fixed order = no deadlocks between two cashiers
      transaction,
      lock: lock && transaction ? transaction.LOCK.UPDATE : undefined,
      // MySQL can't lock a LEFT JOINed row set cleanly - lock only the cards
      ...(lock ? { subQuery: false } : {}),
    } as any);
    // Private-branch rule: a private branch's customer cards look "not found"
    // to other branches, and private/shared customers can never be merged.
    const seen = await filterVisible(
      creator,
      rows as any[],
      (c: any) => c.Customer?.locationId,
      (c: any) => c.customerId,
    );
    const missing = uniq.filter((u) => !seen.some((r: any) => r.rfidUid === u));
    if (missing.length)
      throw new NotFoundError(`Card not found: ${missing.join(", ")}`);
    const privateIds = await getPrivateLocationIds(creator.tenantId);
    if (privateIds.size > 0) {
      const homes = new Set(
        (seen as any[])
          .filter((c) => c.Customer)
          .map((c) => c.Customer.locationId as string),
      );
      if (homes.size > 1 && [...homes].some((h) => privateIds.has(h))) {
        throw new BadRequestError(
          "Cards of a private branch can only be merged with cards of the same branch",
        );
      }
    }
    return seen as any[];
  }

  private async assertNoOpenSoftPlay(
    tenantId: string,
    cardIds: string[],
    transaction: Transaction,
  ) {
    try {
      const rows: any[] = await sequelize.query(
        `SELECT card_id FROM soft_play_sessions
          WHERE tenant_id = :t AND card_id IN (:ids) AND status = 'active' LIMIT 1`,
        {
          replacements: { t: tenantId, ids: cardIds },
          type: QueryTypes.SELECT,
          transaction,
        },
      );
      if (rows.length)
        throw new BadRequestError(
          "A soft-play session is still running on one of these cards - check the child out first",
        );
    } catch (e: any) {
      if (/doesn't exist|ER_NO_SUCH_TABLE/i.test(String(e?.message ?? e)))
        return;
      throw e;
    }
  }

  async previewMerge(
    creator: Creator,
    dto: MergePreviewDTO & Partial<MergeByRfidDTO>,
  ) {
    const cards = await this.loadByRfids(creator, [
      dto.targetRfid,
      ...dto.sourceRfids,
    ]);
    const byRfid = new Map(cards.map((c) => [c.rfidUid, c]));
    const target = byRfid.get(dto.targetRfid.trim())!;
    const sources = [...new Set(dto.sourceRfids.map((r) => r.trim()))].map(
      (r) => byRfid.get(r)!,
    );
    const plan = planMerge({
      role: creator.role,
      allowedLocationIds: creator.locationIds ?? [],
      target: toLike(target),
      sources: sources.map(toLike),
      todayISO: istTodayISO(),
      confirmDifferentPhone: dto.confirmDifferentPhone,
      reason: dto.reason,
    });
    return {
      ...plan,
      target: toLike(target),
      sources: sources.map(toLike),
    };
  }

  async mergeByRfid(creator: Creator, dto: MergeByRfidDTO) {
    if (dto.sourceRfids.map((r) => r.trim()).includes(dto.targetRfid.trim()))
      throw new BadRequestError("The surviving card can't also be merged away");

    return sequelize.transaction(async (transaction) => {
      // lock cards in a fixed order, then validate on the LOCKED, fresh data
      const cards = await this.loadByRfids(
        creator,
        [dto.targetRfid, ...dto.sourceRfids],
        transaction,
        true,
      );
      const byRfid = new Map(cards.map((c) => [c.rfidUid, c]));
      const target = byRfid.get(dto.targetRfid.trim())!;
      const sources = [...new Set(dto.sourceRfids.map((r) => r.trim()))].map(
        (r) => byRfid.get(r)!,
      );

      const plan = planMerge({
        role: creator.role,
        allowedLocationIds: creator.locationIds ?? [],
        target: toLike(target),
        sources: sources.map(toLike),
        todayISO: istTodayISO(),
        confirmDifferentPhone: dto.confirmDifferentPhone,
        reason: dto.reason,
      });
      if (!plan.ok) throw new BadRequestError(plan.errors.join(" · "));
      await this.assertNoOpenSoftPlay(
        creator.tenantId,
        [target.id, ...sources.map((s) => s.id)],
        transaction,
      );

      const groupId = uuidv4();
      for (const s of sources) {
        await sequelize.query(
          `INSERT INTO card_merge_logs
             (id, merge_group_id, tenant_id, location_id, target_card_id, target_rfid,
              target_customer_id, source_card_id, source_rfid, source_customer_id,
              source_customer_name, source_customer_phone, moved_main, moved_bonus,
              moved_tickets, moved_time_play, cross_customer, different_phone, reason, merged_by)
           VALUES (:id, :g, :t, :loc, :tc, :tr, :tcu, :sc, :sr, :scu, :scn, :scp,
                   :m, :b, :tk, :tp, :cross, :diff, :reason, :by)`,
          {
            transaction,
            replacements: {
              id: uuidv4(),
              g: groupId,
              t: creator.tenantId,
              loc: target.issuedLocationId,
              tc: target.id,
              tr: target.rfidUid,
              tcu: target.customerId,
              sc: s.id,
              sr: s.rfidUid,
              scu: s.customerId,
              scn: s.Customer?.name ?? null,
              scp: s.Customer?.phone ?? null,
              m: s.mainBalance,
              b: s.bonusBalance,
              tk: s.ticketBalance,
              tp: s.timePlayBalance,
              cross: plan.crossCustomer ? 1 : 0,
              diff: plan.differentPhone ? 1 : 0,
              reason: dto.reason?.trim() || null,
              by: creator.userId,
            },
          },
        );

        // Source goes back to a BLANK card - same reset the old merge did.
        await s.update(
          {
            customerId: null,
            mainBalance: "0.00",
            bonusBalance: "0.00",
            ticketBalance: 0,
            timePlayBalance: "0.00",
            status: "unassigned",
            assignedAt: null,
            previousCardId: null,
          } as any,
          { transaction },
        );
        await cardCategoryService.releaseStockWithinTransaction(
          creator.tenantId,
          s.issuedLocationId,
          s.categoryId,
          transaction,
        );
      }

      await target.update(
        {
          mainBalance: plan.totals.mainBalance,
          bonusBalance: plan.totals.bonusBalance,
          ticketBalance: plan.totals.ticketBalance,
          timePlayBalance: plan.totals.timePlayBalance,
        } as any,
        { transaction },
      );

      if (
        Number(plan.added.main) !== 0 ||
        Number(plan.added.bonus) !== 0 ||
        plan.added.tickets !== 0
      ) {
        await walletTransactionRepository.createWithinTransaction(
          creator.tenantId,
          {
            cardId: target.id,
            locationId: target.issuedLocationId,
            cashierId: creator.userId,
            type: "merge_credit" as const,
            amountMain: plan.added.main,
            amountBonus: plan.added.bonus,
            amountTickets: plan.added.tickets,
            discountPct: "0.00",
            finalAmount: "0.00", // no cash moved - never counted as sale
            paymentMode: null,
            packageId: null,
            referenceId: `merge-${groupId}`,
            receiptNumber: null,
            balanceAfterMain: plan.totals.mainBalance,
            balanceAfterBonus: plan.totals.bonusBalance,
            balanceAfterTickets: plan.totals.ticketBalance,
          } as any,
          transaction,
        );
      }

      return {
        mergeGroupId: groupId,
        targetCardId: target.id,
        targetRfid: target.rfidUid,
        mergedRfids: sources.map((s) => s.rfidUid),
        crossCustomer: plan.crossCustomer,
        newBalances: plan.totals,
        warnings: plan.warnings,
      };
    });
  }

  /* ───────────────── merge into a NEW blank card (reissue) ────────────────── */

  /** Same rule reissueCard uses: the picked category, else the single one. */
  private async pickCategoryForNewCard(
    tenantId: string,
    locationId: string,
    primaryCategoryId: string | null,
    explicit?: string | null,
  ): Promise<string | null> {
    if (explicit) return explicit;
    const cross = await cardCategoryService.resolveCrossBranchCategoryId(
      tenantId,
      locationId,
      primaryCategoryId,
    );
    if (cross) return cross;
    const available = await cardCategoryService.listAvailableForLocation(
      tenantId,
      locationId,
    );
    return available.length === 1 ? available[0].categoryId : null;
  }

  private mergeIntoNewPlan(
    creator: Creator,
    dto: MergeIntoNewDTO,
    cards: any[],
    newCard: any | null,
    tenantMinimum: number,
  ) {
    const byRfid = new Map(cards.map((c) => [c.rfidUid, c]));
    const rfids = [...new Set(dto.cardRfids.map((r) => r.trim()))];
    const primaryRfid = (dto.primaryRfid ?? rfids[0]).trim();
    if (!rfids.includes(primaryRfid))
      throw new BadRequestError(
        "The main card must be one of the cards being merged",
      );
    const primary = byRfid.get(primaryRfid)!;
    const others = rfids
      .filter((r) => r !== primaryRfid)
      .map((r) => byRfid.get(r)!);
    const plan = planMergeIntoNew({
      role: creator.role,
      allowedLocationIds: creator.locationIds ?? [],
      primary: toLike(primary),
      others: others.map(toLike),
      newRfid: dto.newRfid,
      newCard: newCard ? toLike(newCard) : null,
      todayISO: istTodayISO(),
      confirmDifferentPhone: dto.confirmDifferentPhone,
      reason: dto.reason,
      fee: {
        tenantMinimum,
        feeAmount: dto.feeAmount ?? null,
        waive: dto.waiveFee,
        waiveReason: dto.waiveReason,
        paymentMode: dto.paymentMode ?? null,
      },
    });
    return { plan, primary, others };
  }

  private async tenantReissueFee(tenantId: string, transaction?: Transaction) {
    const tenant: any = await Tenant.findByPk(tenantId, { transaction });
    const v = tenant ? parseFloat(tenant.cardReissueFee) : 50;
    return Number.isFinite(v) ? v : 50;
  }

  async previewMergeIntoNew(creator: Creator, dto: MergeIntoNewDTO) {
    const cards = await this.loadByRfids(creator, dto.cardRfids);
    const newCard: any = await Card.findOne({
      where: { tenantId: creator.tenantId, rfidUid: dto.newRfid.trim() },
      include: [{ model: Customer, required: false }],
    });
    const minimum = await this.tenantReissueFee(creator.tenantId);
    const { plan, primary, others } = this.mergeIntoNewPlan(
      creator,
      dto,
      cards,
      newCard,
      minimum,
    );
    return {
      ...plan,
      reissueFeeDefault: minimum,
      primary: toLike(primary),
      others: others.map(toLike),
      newCardState: !newCard
        ? "new"
        : newCard.status === "unassigned"
          ? "blank"
          : "taken",
    };
  }

  async mergeIntoNewCard(creator: Creator, dto: MergeIntoNewDTO) {
    const newRfid = dto.newRfid.trim();
    const minimum = await this.tenantReissueFee(creator.tenantId);

    const result = await sequelize.transaction(async (transaction) => {
      const cards = await this.loadByRfids(
        creator,
        dto.cardRfids,
        transaction,
        true,
      );
      const existingNew: any = await Card.findOne({
        where: { tenantId: creator.tenantId, rfidUid: newRfid },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      const { plan, primary, others } = this.mergeIntoNewPlan(
        creator,
        dto,
        cards,
        existingNew,
        minimum,
      );
      if (!plan.ok) throw new BadRequestError(plan.errors.join(" · "));

      const oldCards = [primary, ...others];
      await this.assertNoOpenSoftPlay(
        creator.tenantId,
        oldCards.map((c) => c.id),
        transaction,
      );

      const locationId: string = primary.issuedLocationId;

      // 1) old plastic goes back to the pool FIRST, so its stock can be reused
      //    by the new card and a branch with 0 stock isn't blocked for no reason.
      for (const c of oldCards) {
        await cardCategoryService.releaseStockWithinTransaction(
          creator.tenantId,
          c.issuedLocationId,
          c.categoryId,
          transaction,
        );
      }
      const pickedCategoryId = await this.pickCategoryForNewCard(
        creator.tenantId,
        locationId,
        primary.categoryId ?? null,
        dto.categoryId,
      );
      let newCategoryId: string | null = pickedCategoryId;
      let categorySubstituted = false;
      if (pickedCategoryId) {
        const stock = await cardCategoryService.resolveAndReserveStock(
          creator.tenantId,
          locationId,
          transaction,
          { explicitCategoryId: pickedCategoryId },
        );
        newCategoryId = stock.categoryId;
        categorySubstituted = stock.substituted;
      }

      // 2) the new card - gets the customer, the combined balances, the
      //    main card's expiry. Same fields reissueCard sets.
      const fields: any = {
        customerId: primary.customerId,
        issuedLocationId: locationId,
        mainBalance: plan.totals.mainBalance,
        bonusBalance: plan.totals.bonusBalance,
        ticketBalance: plan.totals.ticketBalance,
        timePlayBalance: plan.totals.timePlayBalance,
        expireDate: primary.expireDate ?? null,
        categoryId: newCategoryId,
        status: "active",
        assignedAt: new Date(),
        previousCardId: primary.id,
      };
      let newCard: any;
      if (existingNew) {
        await cardRepository.updateForTenant(
          creator.tenantId,
          existingNew.id,
          fields,
          {
            transaction,
          },
        );
        newCard = await cardRepository.findByIdForTenant(
          creator.tenantId,
          existingNew.id,
          {
            transaction,
          },
        );
      } else {
        newCard = await cardRepository.createForTenant(
          creator.tenantId,
          { ...fields, rfidUid: newRfid, legacyGuid: null } as any,
          { transaction },
        );
      }

      // 3) every old card -> blank, reusable (same reset the normal merge does).
      //    Snapshot first: after the reset the instances no longer hold the
      //    customer / balances that the history rows below must record.
      const snap = oldCards.map((c) => ({
        id: c.id as string,
        rfidUid: c.rfidUid as string,
        customerId: c.customerId as string,
        mainBalance: c.mainBalance as string,
        bonusBalance: c.bonusBalance as string,
        ticketBalance: c.ticketBalance as number,
      }));
      const groupId = uuidv4();
      const reasonText = dto.reason?.trim() || null;
      for (const c of oldCards) {
        await sequelize.query(
          `INSERT INTO card_merge_logs
             (id, merge_group_id, tenant_id, location_id, target_card_id, target_rfid,
              target_customer_id, source_card_id, source_rfid, source_customer_id,
              source_customer_name, source_customer_phone, moved_main, moved_bonus,
              moved_tickets, moved_time_play, cross_customer, different_phone,
              into_new_card, fee_amount, reason, merged_by)
           VALUES (:id, :g, :t, :loc, :tc, :tr, :tcu, :sc, :sr, :scu, :scn, :scp,
                   :m, :b, :tk, :tp, :cross, :diff, 1, :fee, :reason, :by)`,
          {
            transaction,
            replacements: {
              id: uuidv4(),
              g: groupId,
              t: creator.tenantId,
              loc: locationId,
              tc: newCard.id,
              tr: newRfid,
              tcu: primary.customerId,
              sc: c.id,
              sr: c.rfidUid,
              scu: c.customerId,
              scn: c.Customer?.name ?? null,
              scp: c.Customer?.phone ?? null,
              m: c.mainBalance,
              b: c.bonusBalance,
              tk: c.ticketBalance,
              tp: c.timePlayBalance,
              cross: plan.crossCustomer ? 1 : 0,
              diff: plan.differentPhone ? 1 : 0,
              fee: plan.fee.toFixed(2),
              reason: reasonText,
              by: creator.userId,
            },
          },
        );
      }
      for (const c of oldCards) {
        await c.update(
          {
            customerId: null,
            mainBalance: "0.00",
            bonusBalance: "0.00",
            ticketBalance: 0,
            timePlayBalance: "0.00",
            status: "unassigned",
            assignedAt: null,
            previousCardId: null,
          } as any,
          { transaction },
        );
      }

      // 4) money rows. merge_credit = balances moved (never a sale),
      //    reissue_fee = the only real cash (counted exactly like a reissue).
      await walletTransactionRepository.createWithinTransaction(
        creator.tenantId,
        {
          cardId: newCard.id,
          locationId,
          cashierId: creator.userId,
          type: "merge_credit" as const,
          amountMain: plan.totals.mainBalance,
          amountBonus: plan.totals.bonusBalance,
          amountTickets: plan.totals.ticketBalance,
          discountPct: "0.00",
          finalAmount: "0.00",
          paymentMode: null,
          packageId: null,
          referenceId: `merge-${groupId}`,
          receiptNumber: null,
          balanceAfterMain: plan.totals.mainBalance,
          balanceAfterBonus: plan.totals.bonusBalance,
          balanceAfterTickets: plan.totals.ticketBalance,
        } as any,
        transaction,
      );

      let feeTransactionId: string | null = null;
      let receiptNumber: string | null = null;
      if (plan.fee > 0) {
        receiptNumber =
          await locationReceiptSettingsService.generateReceiptNumberWithinTransaction(
            creator.tenantId,
            locationId,
            transaction,
          );
        const tx = await walletTransactionRepository.createWithinTransaction(
          creator.tenantId,
          {
            cardId: newCard.id,
            locationId,
            cashierId: creator.userId,
            type: "reissue_fee",
            amountMain: "0.00",
            amountBonus: "0.00",
            amountTickets: 0,
            discountPct: "0.00",
            finalAmount: plan.fee.toFixed(2),
            paymentMode: dto.paymentMode ?? null,
            packageId: null,
            referenceId: `reissue-fee-${newCard.id}-${uuidv4()}`,
            receiptNumber,
            balanceAfterMain: newCard.mainBalance,
            balanceAfterBonus: newCard.bonusBalance,
            balanceAfterTickets: newCard.ticketBalance,
          } as any,
          transaction,
        );
        feeTransactionId = tx.id;
      }

      await Customer.update(
        { locationId },
        {
          where: { id: primary.customerId, tenantId: creator.tenantId },
          transaction,
        },
      );

      // 5) show up in the existing "Card reissue" report: one row per old card,
      //    the fee is attached to the first row only (never counted twice).
      const remark = [
        `Merged ${snap.length} cards into ${newRfid}`,
        plan.feeWaived ? `fee waived: ${dto.waiveReason?.trim()}` : null,
        reasonText,
      ]
        .filter(Boolean)
        .join(" | ")
        .slice(0, 250);
      let first = true;
      for (const c of snap) {
        await cardReissueRepository.createForTenant(
          creator.tenantId,
          {
            oldCardId: c.id,
            newCardId: newCard.id,
            customerId: c.customerId,
            locationId,
            reissuedBy: creator.userId,
            reason: "other",
            remarks: remark,
            feeTransactionId: first ? feeTransactionId : null,
            mainBalanceCarried: c.mainBalance,
            bonusBalanceCarried: c.bonusBalance,
            ticketBalanceCarried: c.ticketBalance,
          } as any,
          { transaction },
        );
        first = false;
      }

      return {
        mergeGroupId: groupId,
        locationId,
        newCardId: newCard.id as string,
        newRfid,
        mergedRfids: snap.map((c) => c.rfidUid),
        crossCustomer: plan.crossCustomer,
        newBalances: plan.totals,
        feeCharged: plan.fee,
        feeWaived: plan.feeWaived,
        receiptNumber,
        categorySubstituted,
        warnings: plan.warnings,
      };
    });

    try {
      await auditLogService.log({
        tenantId: creator.tenantId,
        locationId: result.locationId,
        actorId: creator.userId,
        actorRole: creator.role,
        action: "update",
        entityType: "card",
        entityId: result.newCardId,
        summary:
          `${result.mergedRfids.length} cards (${result.mergedRfids.join(", ")}) merged into NEW card ${result.newRfid}, fee ₹${result.feeCharged}${result.feeWaived ? " (waived)" : ""}`.slice(
            0,
            300,
          ),
        meta: {
          event: "card_merge_into_new",
          ...result,
          waiveReason: dto.waiveReason ?? null,
        },
      } as any);
    } catch (e) {
      logger.warn("merge-into-new audit failed", e as any);
    }
    return result;
  }

  /* ──────────────────────── replace faulty game card ───────────────────── */

  async replaceFaultyCard(creator: Creator, dto: ReplaceFaultyCardDTO) {
    const oldRfid = dto.oldRfid.trim();
    const newRfid = dto.newRfid.trim();

    const result = await sequelize.transaction(async (transaction) => {
      const old: any = await Card.findOne({
        where: { tenantId: creator.tenantId, rfidUid: oldRfid },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!old) throw new NotFoundError(`Card ${oldRfid} not found`);

      const existingNew: any = await Card.findOne({
        where: { tenantId: creator.tenantId, rfidUid: newRfid },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      const ents = await CardGameEntitlement.findAll({
        where: { tenantId: creator.tenantId, cardId: old.id, isActive: true },
        transaction,
      });
      const party = old.partyId
        ? await Party.findOne({
            where: { id: old.partyId, tenantId: creator.tenantId },
            transaction,
          })
        : null;

      const plan = planReplace({
        role: creator.role,
        allowedLocationIds: creator.locationIds ?? [],
        oldCard: {
          ...toLike(old),
          partyId: old.partyId,
          expiresAt: old.expiresAt,
        },
        newCard: existingNew ? toLike(existingNew) : null,
        newRfid,
        entitlements: ents.map((e) => ({
          deviceId: e.deviceId,
          maxPlays: e.maxPlays,
          playsUsed: e.playsUsed ?? 0,
        })),
        party: party
          ? {
              id: party.id,
              status: party.status as string,
              settledAt: party.settledAt as any,
            }
          : null,
        reason: dto.reason,
        remarks: dto.remarks,
        now: new Date(),
      });
      if (!plan.ok) throw new BadRequestError(plan.errors.join(" · "));

      // abuse guard: a party that keeps "losing" cards needs the owner's eye
      if (old.partyId && creator.role !== "tenant_super_admin") {
        const [{ c }]: any = await sequelize.query(
          `SELECT COUNT(*) AS c FROM card_replacements WHERE tenant_id = :t AND party_id = :p`,
          {
            replacements: { t: creator.tenantId, p: old.partyId },
            type: QueryTypes.SELECT,
            transaction,
          },
        );
        if (Number(c) >= 5)
          throw new ForbiddenError(
            "This party already had 5 card replacements - ask the owner to approve more",
          );
      }
      await this.assertNoOpenSoftPlay(creator.tenantId, [old.id], transaction);

      // 1) bring the new card up through the SAME routine used for normal
      //    game-card issue (stock, assignment row...). Crucially this does NOT
      //    go through addCardsToParty, so the party bill / cardCount stay put.
      const newCard: any = await cardService.issueGameCardWithinTransaction(
        creator,
        {
          cardType: old.cardType,
          locationId: old.issuedLocationId,
          rfidUid: newRfid,
          devices: plan.entitlements
            .filter((e) => e.deviceId)
            .map((e) => ({
              deviceId: e.deviceId as string,
              maxPlays: e.maxPlays ?? undefined,
            })),
          partyLabel: old.partyLabel ?? undefined,
          customerPackageId: old.customerPackageId ?? undefined,
          partyId: old.partyId ?? null,
        } as any,
        transaction,
      );

      // 2) exact same time window + plays already used (no free extra plays)
      await cardRepository.updateForTenant(
        creator.tenantId,
        newCard.id,
        { expiresAt: plan.expiresAt, previousCardId: old.id } as any,
        { transaction },
      );
      const newEnts = await CardGameEntitlement.findAll({
        where: {
          tenantId: creator.tenantId,
          cardId: newCard.id,
          isActive: true,
        },
        transaction,
      });
      for (const ne of newEnts) {
        const src = plan.entitlements.find((e) => e.deviceId === ne.deviceId);
        if (src && src.playsUsed > 0)
          await ne.update({ playsUsed: src.playsUsed } as any, { transaction });
      }

      // 3) retire the faulty card: reader rejects non-active cards
      await cardGameEntitlementRepository.deactivateAllForCard(
        creator.tenantId,
        old.id,
        transaction,
      );
      await cardRepository.updateForTenant(
        creator.tenantId,
        old.id,
        { status: "lost", partyId: null } as any,
        { transaction },
      );
      await PartyCardAssignment.update(
        {
          isVoided: true,
          voidedAt: new Date(),
          voidedBy: creator.userId,
          voidReason: `Replaced by ${newRfid} (${dto.reason})`.slice(0, 250),
        } as any,
        {
          where: {
            tenantId: creator.tenantId,
            cardId: old.id,
            isVoided: false,
          },
          transaction,
        },
      );
      try {
        await sequelize.query(
          `UPDATE soft_play_sessions SET card_id = :n WHERE card_id = :o AND tenant_id = :t AND status = 'active'`,
          {
            replacements: { n: newCard.id, o: old.id, t: creator.tenantId },
            transaction,
          },
        );
      } catch (e: any) {
        if (!/doesn't exist|ER_NO_SUCH_TABLE/i.test(String(e?.message ?? e)))
          throw e;
      }

      const playsUsedTotal = plan.entitlements.reduce(
        (a, e) => a + e.playsUsed,
        0,
      );
      await sequelize.query(
        `INSERT INTO card_replacements
           (id, tenant_id, location_id, old_card_id, old_rfid, new_card_id, new_rfid,
            card_type, party_id, party_label, reason, remarks, plays_used_total, replaced_by)
         VALUES (:id,:t,:loc,:oc,:or,:nc,:nr,:ct,:pid,:pl,:reason,:rem,:pu,:by)`,
        {
          transaction,
          replacements: {
            id: uuidv4(),
            t: creator.tenantId,
            loc: old.issuedLocationId,
            oc: old.id,
            or: old.rfidUid,
            nc: newCard.id,
            nr: newRfid,
            ct: old.cardType,
            pid: old.partyId ?? null,
            pl: old.partyLabel ?? null,
            reason: dto.reason,
            rem: dto.remarks?.trim() || null,
            pu: playsUsedTotal,
            by: creator.userId,
          },
        },
      );

      return {
        locationId: old.issuedLocationId as string,
        oldCardId: old.id,
        oldRfid: old.rfidUid,
        newCardId: newCard.id,
        newRfid,
        partyId: old.partyId ?? null,
        partyLabel: old.partyLabel ?? null,
        playsCarriedOver: playsUsedTotal,
        expiresAt: plan.expiresAt,
        warnings: plan.warnings,
        billChanged: false,
      };
    });

    try {
      await auditLogService.log({
        tenantId: creator.tenantId,
        locationId: result.locationId,
        actorId: creator.userId,
        actorRole: creator.role,
        action: "update",
        entityType: "card",
        entityId: result.newCardId,
        summary:
          `Faulty card ${result.oldRfid} replaced by ${result.newRfid}${result.partyLabel ? ` (party ${result.partyLabel})` : ""}`.slice(
            0,
            300,
          ),
        meta: { event: "card_replaced_faulty", ...result, reason: dto.reason },
      } as any);
    } catch (e) {
      logger.warn("card replace audit failed", e as any);
    }
    return result;
  }
}

export default new CardOpsService();

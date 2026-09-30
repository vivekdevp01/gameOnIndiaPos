import WalletTransaction from "../db/models/walletTransaction";
import cashDrawerService from "./cashDrawer.service";

// Never runs cash-drawer logic synchronously inside the wallet
// transaction's own lifecycle - registers via the outer transaction's
// afterCommit hook instead (when one exists), so a recharge's own DB
// connection is released and its HTTP response returned BEFORE the
// drawer update even starts. Combined with the in-process
// serialization inside cashDrawer.service.ts (applyCashMovement), a
// burst of near-simultaneous cash recharges at one branch can never
// hold multiple overlapping DB connections/locks against the same
// balance row.
export function registerCashDrawerHooks() {
  WalletTransaction.addHook(
    "afterCreate",
    "cashDrawerCapture",
    (tx: WalletTransaction, options: any) => {
      const payload = {
        id: tx.id,
        tenantId: tx.tenantId,
        locationId: tx.locationId,
        type: tx.type,
        paymentMode: tx.paymentMode,
        finalAmount: tx.finalAmount,
        isReversed: tx.isReversed,
        cashierId: tx.cashierId,
      };

      const capture = () =>
        cashDrawerService
          .recordCashSaleFromTransaction(payload)
          .catch((err) =>
            console.error("[CashDrawer] afterCommit capture failed:", err),
          );

      if (options?.transaction) {
        options.transaction.afterCommit(capture);
      } else {
        capture();
      }
      // Deliberately NOT returning/awaiting this - the hook itself
      // must resolve immediately so Sequelize's afterCreate lifecycle
      // (and the outer recharge transaction/response) is never held
      // up by cash-drawer work.
    },
  );

  // Handles two edge cases after a transaction already exists:
  // reversal (isReversed flips true), and payment-mode correction
  // (CASH<->non-CASH edit) - same afterCommit deferral applies here.
  WalletTransaction.addHook(
    "afterUpdate",
    "cashDrawerReconcile",
    (tx: WalletTransaction, options: any) => {
      const changed = tx.changed() || [];
      const previousMode = (tx as any)._previousDataValues?.paymentMode;

      const run = () => {
        if (changed.includes("isReversed") && tx.isReversed) {
          cashDrawerService
            .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
            .catch((err) =>
              console.error("[CashDrawer] reversal failed:", err),
            );
          return;
        }

        if (changed.includes("paymentMode")) {
          const isRevenueType =
            tx.type === "recharge" || tx.type === "reissue_fee";
          if (!isRevenueType || tx.isReversed) return;

          if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
            cashDrawerService
              .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
              .catch((err) =>
                console.error("[CashDrawer] mode-change reversal failed:", err),
              );
          } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
            cashDrawerService
              .recordCashSaleFromTransaction({
                id: tx.id,
                tenantId: tx.tenantId,
                locationId: tx.locationId,
                type: tx.type,
                paymentMode: tx.paymentMode,
                finalAmount: tx.finalAmount,
                isReversed: tx.isReversed,
                cashierId: tx.paymentModeEditedBy,
              })
              .catch((err) =>
                console.error("[CashDrawer] mode-change capture failed:", err),
              );
          }
        }
      };

      if (options?.transaction) {
        options.transaction.afterCommit(run);
      } else {
        run();
      }
    },
  );
}

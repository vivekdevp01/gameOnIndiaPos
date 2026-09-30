import WalletTransaction from "../db/models/walletTransaction";
import cashDrawerService from "./cashDrawer.service";

// FIXED - the production incident (recharges failing with "No
// connection to the server"). Never runs cash-drawer logic
// synchronously inside the wallet transaction's own lifecycle -
// applyCashMovement() opens its own nested transaction with
// row-locking on cash_drawer_balances, and running that WHILE the
// outer recharge transaction (card.service.ts / payment.service.ts)
// was still open meant every cash recharge held a DB connection open
// waiting on a second connection + a row lock. Under any real
// concurrent load (two cashiers ringing up cash sales at the same
// branch at once), this serialized recharges against each other and
// exhausted the connection pool.
//
// The fix: if a transaction context is present (options.transaction -
// true for every real POS recharge, since card.service.ts/
// payment.service.ts always create the WalletTransaction inside their
// own transaction), register the cash-drawer update via THAT
// transaction's own afterCommit hook instead of running it inline.
// afterCommit only fires once the outer transaction has actually
// committed and released its connection - so the recharge's own HTTP
// response is never delayed by the drawer update, even by a
// millisecond, and there's no nested transaction running concurrently
// with the outer one at all. If there's genuinely no transaction
// context (a rare direct call with no `transaction` option), it falls
// back to running inline, since there's no commit to wait for.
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
            // Was counted as cash, no longer is - remove it.
            cashDrawerService
              .reverseCashSaleForTransaction(tx.id, tx.paymentModeEditedBy)
              .catch((err) =>
                console.error("[CashDrawer] mode-change reversal failed:", err),
              );
          } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
            // Wasn't cash before, genuinely is now - add it.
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

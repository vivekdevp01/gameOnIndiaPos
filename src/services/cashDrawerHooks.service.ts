import WalletTransaction from "../db/models/walletTransaction";
import cashDrawerService from "./cashDrawer.service";

// The actual "automatic" part. Registered ONCE at app startup (see
// server.ts) - covers card recharges, new-card initial balance,
// package purchases, reissue fees, ANY code path that creates a CASH
// wallet_transaction row, without that code ever calling into the
// cash drawer itself.
export function registerCashDrawerHooks() {
  WalletTransaction.addHook(
    "afterCreate",
    "cashDrawerCapture",
    async (tx: WalletTransaction) => {
      await cashDrawerService.recordCashSaleFromTransaction({
        id: tx.id,
        tenantId: tx.tenantId,
        locationId: tx.locationId,
        type: tx.type,
        paymentMode: tx.paymentMode,
        finalAmount: tx.finalAmount,
        isReversed: tx.isReversed,
        cashierId: tx.cashierId,
      });
    },
  );

  // Handles two edge cases after a transaction already exists:
  // reversal (isReversed flips true), and payment-mode correction
  // (CASH<->non-CASH edit).
  WalletTransaction.addHook(
    "afterUpdate",
    "cashDrawerReconcile",
    async (tx: WalletTransaction) => {
      const changed = tx.changed() || [];

      if (changed.includes("isReversed") && tx.isReversed) {
        await cashDrawerService.reverseCashSaleForTransaction(
          tx.id,
          tx.paymentModeEditedBy,
        );
        return;
      }

      if (changed.includes("paymentMode")) {
        const previousMode = (tx as any)._previousDataValues?.paymentMode;
        const isRevenueType =
          tx.type === "recharge" || tx.type === "reissue_fee";
        if (!isRevenueType || tx.isReversed) return;

        if (previousMode === "CASH" && tx.paymentMode !== "CASH") {
          await cashDrawerService.reverseCashSaleForTransaction(
            tx.id,
            tx.paymentModeEditedBy,
          );
        } else if (previousMode !== "CASH" && tx.paymentMode === "CASH") {
          await cashDrawerService.recordCashSaleFromTransaction({
            id: tx.id,
            tenantId: tx.tenantId,
            locationId: tx.locationId,
            type: tx.type,
            paymentMode: tx.paymentMode,
            finalAmount: tx.finalAmount,
            isReversed: tx.isReversed,
            cashierId: tx.paymentModeEditedBy,
          });
        }
      }
    },
  );
}

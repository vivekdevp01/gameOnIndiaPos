// Runs the REAL services against a REAL local database and prints PASS / FAIL.
// Proves that the Payment Report's new "overall" figure adds up to the same
// number as the EOD report's gross collection (recharges + card replacement
// fees + direct sales), per payment mode, and that the existing figures are
// untouched. It CREATES AND DELETES rows (tenants named "chk-*"), so it
// refuses to run anywhere except a local DB.
//
// Run (local MySQL with all migrations + seeds applied):
//   ALLOW_TEST_DB=yes npx ts-node --transpile-only scripts/check-payment-report-tally.ts
import bcrypt from "bcryptjs";

const host = process.env.DB_HOST || "localhost";
if (
  process.env.ALLOW_TEST_DB !== "yes" ||
  !["localhost", "127.0.0.1"].includes(host)
) {
  console.error(
    "Refusing to run: set ALLOW_TEST_DB=yes and use a LOCAL database (DB_HOST=localhost or 127.0.0.1).",
  );
  process.exit(2);
}

/* eslint-disable @typescript-eslint/no-var-requires */
const Tenant = require("../src/db/models/tenant").default;
const Location = require("../src/db/models/location").default;
const Role = require("../src/db/models/role").default;
const User = require("../src/db/models/user").default;
const UserLocation = require("../src/db/models/userLocation").default;
const Customer = require("../src/db/models/customer").default;
const Card = require("../src/db/models/card").default;
const WalletTransaction = require("../src/db/models/walletTransaction").default;
const PaymentSplit = require("../src/db/models/paymentSplit").default;
const InventoryItem = require("../src/db/models/inventoryItem").default;
const CashDrawerBalance = require("../src/db/models/cashDrawerBalance").default;
const Booking = require("../src/db/models/booking").default;
const BookingPayment = require("../src/db/models/bookingPayment").default;
const sequelize = require("../src/db/models/sequelize").default;
const directSaleService = require("../src/services/directSale.service").default;
const reportService = require("../src/services/report.service").default;
const eodService = require("../src/services/eod.service").default;
const {
  registerCashDrawerHooks,
} = require("../src/services/cashDrawerHooks.service");

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) failures++;
}

async function main() {
  registerCashDrawerHooks();
  const stamp = Date.now().toString(36);
  const t = await Tenant.create({
    name: `chk-pr-${stamp}`,
    slug: `chk-pr-${stamp}`,
    plan: "enterprise",
    billingEmail: `chk-pr-${stamp}@example.com`,
    isInternal: false,
  });
  const loc = await Location.create({
    tenantId: t.id,
    name: "chk branch",
    city: "x",
  });
  for (const account of ["main", "petty"]) {
    await CashDrawerBalance.create({
      tenantId: t.id,
      locationId: loc.id,
      account,
      currentBalance: "0.00",
    });
  }
  const role = await Role.findOne({ where: { name: "cashier" } });
  const cashier = await User.create({
    tenantId: t.id,
    roleId: role.id,
    name: `chk-c-${stamp}`,
    username: `chk-c-${stamp}`,
    passwordHash: bcrypt.hashSync("Correct-Horse-1", 4),
  });
  await UserLocation.create({ userId: cashier.id, locationId: loc.id });
  const cust = await Customer.create({
    tenantId: t.id,
    locationId: loc.id,
    name: "Chk Customer",
    phone: `9${Date.now().toString().slice(-9)}`,
  });
  const card = await Card.create({
    tenantId: t.id,
    issuedLocationId: loc.id,
    rfidUid: `CHK${stamp}`,
    cardType: "customer",
    status: "active",
    mainBalance: "0.00",
    bonusBalance: "0.00",
    customerId: cust.id,
  });
  const ctx = {
    tenantId: t.id,
    userId: cashier.id,
    role: "cashier",
    locationIds: [loc.id],
  };
  const admin = {
    tenantId: t.id,
    userId: cashier.id,
    role: "tenant_super_admin",
    locationIds: [loc.id],
  };

  const tx = (type: string, mode: string, amount: string, extra: any = {}) =>
    WalletTransaction.create({
      tenantId: t.id,
      cardId: card.id,
      locationId: loc.id,
      cashierId: cashier.id,
      type,
      amountMain: type === "recharge" ? amount : "0.00",
      amountBonus: "0.00",
      finalAmount: amount,
      paymentMode: mode,
      referenceId: `chk-${type}-${Math.random().toString(36).slice(2)}`,
      balanceAfterMain: "0.00",
      balanceAfterBonus: "0.00",
      ...extra,
    });

  // 1) card money: recharges
  await tx("recharge", "CASH", "2000.00");
  await tx("recharge", "UPI", "5000.00");
  // 2) card replacement fees: one plain cash, one split 60 cash + 40 card
  await tx("reissue_fee", "CASH", "50.00");
  const mixedFee = await tx("reissue_fee", "MIXED", "100.00");
  await PaymentSplit.create({
    tenantId: t.id,
    transactionId: mixedFee.id,
    sourceType: "wallet_transaction",
    paymentMode: "CASH",
    amount: "60.00",
  });
  await PaymentSplit.create({
    tenantId: t.id,
    transactionId: mixedFee.id,
    sourceType: "wallet_transaction",
    paymentMode: "CARD",
    amount: "40.00",
  });
  // 3) direct sales: cash 15, card 5, UPI 800, and a split 30 cash + 20 UPI
  const water = await InventoryItem.create({
    tenantId: t.id,
    locationId: loc.id,
    name: "Water",
    stockQty: 500,
    salePrice: "5.00",
    costPrice: "2.00",
  });
  const sell = (qty: number, price: number, extra: any) =>
    directSaleService.createDirectSale(ctx, {
      locationId: loc.id,
      items: [
        {
          itemType: "inventory",
          inventoryItemId: water.id,
          qty,
          unitPrice: price,
        },
      ],
      ...extra,
    });
  await sell(3, 5, { paymentMode: "CASH" });
  await sell(1, 5, { paymentMode: "CARD" });
  await sell(160, 5, { paymentMode: "UPI" });
  await sell(10, 5, {
    splits: [
      { paymentMode: "CASH", amount: 30 },
      { paymentMode: "UPI", amount: 20 },
    ],
  });

  // 4) an app (online) recharge - no cashier involved
  await tx("recharge", "UPI", "1500.00", { cashierId: null });
  // 5) a recharge that was reversed (counted only when "include reversed" is on)
  const reversedRecharge = await tx("recharge", "CASH", "300.00", {
    isReversed: true,
  });
  // ...and the matching "reversal" row, exactly as card.service.ts writes it
  await tx("reversal", null as any, "300.00", {
    amountMain: "-300.00",
    paymentMode: null,
    referenceId: `reversal-${reversedRecharge.id}`,
  });
  // 6) party money: cash 3000 + UPI 2000 on a live party, and 700 cash on a
  //    party that was cancelled afterwards (voided - never counted as collected)
  const mkBooking = (status: string) =>
    Booking.create({
      tenantId: t.id,
      locationId: loc.id,
      guestName: "Chk Party",
      eventDate: "2026-12-20",
      startTime: "14:00:00",
      durationHours: "2.0",
      price: "10000.00",
      status,
    });
  const live = await mkBooking("confirmed");
  const cancelled = await mkBooking("cancelled");
  const pay = (bookingId: string, amount: string, tender: string) =>
    BookingPayment.create({
      tenantId: t.id,
      bookingId,
      amount,
      tender,
      recordedBy: cashier.id,
    });
  await pay(live.id, "3000.00", "cash");
  await pay(live.id, "2000.00", "upi");
  await pay(cancelled.id, "700.00", "cash");

  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const report = await reportService.getPaymentReport(admin, {
    startDate: today,
    endDate: today,
    page: 1,
    pageSize: 50,
  });

  console.log("\n--- existing numbers are untouched ---");
  check(
    "summary.totalCollected is still recharges only, reversed one left out (8500)",
    report.summary.totalCollected === "8500.00",
    report.summary.totalCollected,
  );
  check(
    "summary.transactionCount is still 3 (2 counter + 1 app)",
    report.summary.transactionCount === 3,
    String(report.summary.transactionCount),
  );
  check(
    "transactions list still holds only the 3 recharges",
    report.transactions.length === 3,
  );
  check(
    "summary.byTender CASH 2000 / CARD 0 / UPI 6500",
    report.summary.byTender.CASH === "2000.00" &&
      report.summary.byTender.CARD === "0.00" &&
      report.summary.byTender.UPI === "6500.00",
    JSON.stringify(report.summary.byTender),
  );
  check(
    "online block still shows the app recharge (1500)",
    report.online.total === "1500.00" && report.online.count === 1,
  );
  check(
    "party block still shows 5000 (the cancelled party's 700 is left out)",
    report.party.total === "5000.00" && report.party.count === 2,
    `${report.party.total}/${report.party.count}`,
  );

  console.log("\n--- direct sales block ---");
  check(
    "direct sale total = 15 + 5 + 800 + 50 = 870",
    report.directSale.total === "870.00",
    report.directSale.total,
  );
  check("direct sale count 4", report.directSale.count === 4);
  check(
    "direct sale by mode: CASH 45 (15 + 30), CARD 5, UPI 820 (800 + 20)",
    report.directSale.byTender.CASH === "45.00" &&
      report.directSale.byTender.CARD === "5.00" &&
      report.directSale.byTender.UPI === "820.00",
    JSON.stringify(report.directSale.byTender),
  );
  check(
    "direct sale rows carry item names",
    report.directSale.sales.every(
      (s: any) => s.items.length === 1 && s.items[0].name === "Water",
    ),
  );

  console.log("\n--- card replacement fees block ---");
  check(
    "reissue total = 50 + 100 = 150",
    report.reissue.total === "150.00",
    report.reissue.total,
  );
  check(
    "reissue by mode: CASH 110 (50 + 60), CARD 40, UPI 0",
    report.reissue.byTender.CASH === "110.00" &&
      report.reissue.byTender.CARD === "40.00" &&
      report.reissue.byTender.UPI === "0.00",
    JSON.stringify(report.reissue.byTender),
  );

  console.log("\n--- overall = everything that came in ---");
  check(
    "overall total = 8500 recharges/app + 5000 party + 870 direct + 150 fees = 14520",
    report.overall.total === "14520.00",
    report.overall.total,
  );
  check(
    "overall count = 3 + 2 + 4 + 2 = 11",
    report.overall.count === 11,
    String(report.overall.count),
  );
  check(
    "overall by mode: CASH 5155, CARD 45, UPI 9320",
    report.overall.byTender.CASH === "5155.00" &&
      report.overall.byTender.CARD === "45.00" &&
      report.overall.byTender.UPI === "9320.00",
    JSON.stringify(report.overall.byTender),
  );
  const parts =
    Number(report.overall.byTender.CASH) +
    Number(report.overall.byTender.CARD) +
    Number(report.overall.byTender.UPI);
  check(
    "Cash + Card + UPI add up to the overall total",
    Math.abs(parts - Number(report.overall.total)) < 0.005,
    String(parts),
  );

  console.log("\n--- ties out with the EOD report ---");
  const eod = await eodService.getEODSummary(admin, {
    startDate: today,
    endDate: today,
  });
  check(
    "EOD NET collection equals the Payment Report overall total (default view)",
    Math.abs(
      Number(eod.financial.netTotalCollection) - Number(report.overall.total),
    ) < 0.005,
    `eod net ${eod.financial.netTotalCollection} vs report ${report.overall.total}`,
  );
  const withReversed = await reportService.getPaymentReport(admin, {
    startDate: today,
    endDate: today,
    includeReversed: true,
    page: 1,
    pageSize: 50,
  });
  check(
    '"Include reversed" adds exactly the reversed 300 to the overall total',
    Math.abs(
      Number(withReversed.overall.total) - Number(report.overall.total) - 300,
    ) < 0.005,
    `${withReversed.overall.total} vs ${report.overall.total}`,
  );

  console.log("\n--- filters apply to the new blocks too ---");
  const cashOnly = await reportService.getPaymentReport(admin, {
    startDate: today,
    endDate: today,
    paymentMode: "CASH",
    page: 1,
    pageSize: 50,
  });
  check(
    "CASH filter: direct sales = only the plain cash sale (15)",
    cashOnly.directSale.total === "15.00",
    cashOnly.directSale.total,
  );
  check(
    "CASH filter: reissue = only the plain cash fee (50)",
    cashOnly.reissue.total === "50.00",
    cashOnly.reissue.total,
  );
  const otherCashier = await reportService.getPaymentReport(admin, {
    startDate: today,
    endDate: today,
    cashierId: "00000000-0000-0000-0000-000000000000",
    page: 1,
    pageSize: 50,
  });
  check(
    "another cashier's filter: new blocks are empty",
    otherCashier.directSale.total === "0.00" &&
      otherCashier.reissue.total === "0.00",
  );

  // clean up
  await sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
  for (const sql of [
    "DELETE FROM cash_drawer_ledger WHERE tenant_id = :t",
    "DELETE FROM cash_drawer_days WHERE tenant_id = :t",
    "DELETE FROM cash_drawer_balances WHERE tenant_id = :t",
    "DELETE FROM booking_payments WHERE tenant_id = :t",
    "DELETE FROM bookings WHERE tenant_id = :t",
    "DELETE FROM payment_splits WHERE tenant_id = :t",
    "DELETE FROM direct_sale_items WHERE direct_sale_id IN (SELECT id FROM direct_sales WHERE tenant_id = :t)",
    "DELETE FROM direct_sales WHERE tenant_id = :t",
    "DELETE FROM inventory_movements WHERE tenant_id = :t",
    "DELETE FROM wallet_transactions WHERE tenant_id = :t",
    "DELETE FROM cards WHERE tenant_id = :t",
    "DELETE FROM customers WHERE tenant_id = :t",
    "DELETE FROM inventory_items WHERE tenant_id = :t",
    "DELETE FROM user_locations WHERE user_id IN (SELECT id FROM users WHERE tenant_id = :t)",
    "DELETE FROM users WHERE tenant_id = :t",
    "DELETE FROM locations WHERE tenant_id = :t",
    "DELETE FROM tenants WHERE id = :t",
  ]) {
    await sequelize.query(sql, { replacements: { t: t.id } }).catch(() => {});
  }
  await sequelize.query("SET FOREIGN_KEY_CHECKS = 1");

  console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILED`);
}

main()
  .catch((e) => {
    console.error(e);
    failures++;
  })
  .finally(async () => {
    await sequelize.close();
    process.exit(failures ? 1 : 0);
  });

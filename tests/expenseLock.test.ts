/**
 * Old-day expenses: amount / mode / Pay From / date are frozen for everyone
 * except the super admin. Category / reason / photo stay editable. Throw-away DB only.
 */
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { Op } from "sequelize";
import Tenant from "../src/db/models/tenant";
import { ensureTestUser } from "./_testUser";
import Location from "../src/db/models/location";
import Expense from "../src/db/models/expense";
import CashDrawerLedger from "../src/db/models/cashDrawerLedger";
import expenseService from "../src/services/expense.service";
import cashDrawerService from "../src/services/cashDrawer.service";
import { registerCashDrawerHooks } from "../src/services/cashDrawerHooks.service";

let T: any, L: any, E: any;
const USER = "00000000-0000-4000-8000-000000000001";
const ctx = (role: string) => ({
  tenantId: T.id,
  userId: USER,
  role,
  locationIds: [L.id],
});
const today = new Date().toISOString().slice(0, 10);
const rej = async (p: Promise<any>, re: RegExp) => {
  try {
    await p;
  } catch (e: any) {
    assert.match(String(e?.message), re);
    return;
  }
  assert.fail("expected rejection " + re);
};
const bal = async () => {
  const b: any = await cashDrawerService.getBalances(
    ctx("tenant_super_admin"),
    L.id,
  );
  const row = (b.balances ?? b).petty ?? b.petty;
  return Number(
    typeof row === "object" ? (row.currentBalance ?? row.balance) : row,
  );
};
const ledgerRows = () =>
  CashDrawerLedger.count({ where: { sourceType: "expense", sourceId: E.id } });

before(async () => {
  registerCashDrawerHooks();
  T = await Tenant.create({ name: "T", slug: "lk" + Date.now() } as any);
  await ensureTestUser(T.id);
  L = await Location.create({
    tenantId: T.id,
    name: "Test",
    city: "RSK",
    branchCode: "LCK",
  } as any);
  await cashDrawerService.initializeDrawer(
    ctx("tenant_super_admin"),
    L.id,
    0,
    1000,
  );
  E = await expenseService.createExpense(ctx("location_admin"), {
    locationId: L.id,
    category: "maintenance",
    amount: 200,
    description: "bulb",
    expenseDate: today,
    paymentMode: "CASH",
    fundSource: "petty",
  } as any);
});

test("same day: manager can change the amount, drawer follows", async () => {
  assert.equal(await bal(), 800);
  await expenseService.updateExpense(ctx("location_admin"), E.id, {
    amount: 300,
    remarks: "typo",
  } as any);
  assert.equal(await bal(), 700);
});

test("next day: manager cannot change amount / mode / Pay From / date", async () => {
  await Expense.sequelize!.query(
    "UPDATE expenses SET created_at = created_at - INTERVAL 2 DAY WHERE id = :id",
    { replacements: { id: E.id } },
  );
  const rows = await ledgerRows();
  for (const ch of [
    { amount: 50 },
    { paymentMode: "UPI" },
    { fundSource: "main" },
    { expenseDate: "2020-01-01" },
  ]) {
    await rej(
      expenseService.updateExpense(ctx("location_admin"), E.id, {
        ...ch,
        remarks: "late",
      } as any),
      /only be changed on the day/i,
    );
  }
  assert.equal(Number(((await Expense.findByPk(E.id)) as any).amount), 300);
  assert.equal(await bal(), 700);
  assert.equal(await ledgerRows(), rows, "no drawer entry may be added");
});

test("next day: category / reason / photo are editable and the drawer is untouched; sending the SAME amount is fine", async () => {
  const rows = await ledgerRows();
  const u: any = await expenseService.updateExpense(
    ctx("location_admin"),
    E.id,
    {
      category: "other",
      customCategoryLabel: "Cleaning",
      description: "bulb + holder",
      receiptUrl: "https://x/y.jpg",
      amount: 300,
      paymentMode: "CASH",
      fundSource: "petty",
      expenseDate: today,
      remarks: "reason fix",
    } as any,
  );
  assert.equal(u.description, "bulb + holder");
  assert.equal(await bal(), 700);
  assert.equal(await ledgerRows(), rows);
});

test("next day: super admin may still change the amount; drawer adjusts", async () => {
  await expenseService.updateExpense(ctx("tenant_super_admin"), E.id, {
    amount: 100,
    remarks: "owner fix",
  } as any);
  assert.equal(await bal(), 900);
});

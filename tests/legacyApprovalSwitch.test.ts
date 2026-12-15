/**
 * Super-admin switch "require second-person approval".
 * ON (default) = exactly the old rules. OFF = no approval is ever asked, but the
 * OTP, ID note and (for risky cases) the written reason are still required.
 */
import test from "node:test";
import assert from "node:assert/strict";
import service from "../src/services/legacyMigration.service";

const eff = (over: any = {}) => ({
  mode: "enforce",
  secret: "s".repeat(32),
  sourceLabel: "legacy",
  codeTtlMin: 15,
  maxCards: 5,
  requirePhoneMatch: true,
  oldUidRe: null,
  newUidRe: null,
  otpAbove: null,
  approvalAbove: 10000,
  idCheckAbove: 17000,
  noCardApprovalAbove: 5000,
  noCardIdCheckAbove: 10000,
  dormantDays: 365,
  dormantAbove: 2000,
  manualMax: 40000,
  manualRoles: ["tenant_super_admin", "location_admin"],
  otpTemplate: null,
  velocityHour: 25,
  velocityDay: 25,
  requireApproval: true,
  vipBonusEnabled: false,
  vipBonusPct: 10,
  vipBonusLocationIds: null,
  ...over,
});
const pay = (o: any = {}) => ({
  recordKey: "k" + Math.random(),
  main: 6000,
  bonus: 0,
  tickets: 0,
  phoneHash: "aa",
  jti: "j" + Math.random(),
  lastActivity: null,
  flags: {},
  ...o,
});
const run = (e: any, role: string, payloads: any[]) =>
  (service as any).analyze(
    e,
    { tenantId: "t", userId: "u", role, locationIds: ["l"] },
    "l",
    payloads,
    "9876543210",
  );

test("ON: a no-card migration above the limit asks for a different person's approval (unchanged)", () => {
  const a = run(eff(), "cashier", [pay({ flags: { noCard: true } })]);
  assert.equal(a.needs.approval, true);
  assert.equal(a.needs.approvalMustBeDifferentPerson, true);
  assert.equal(a.needs.otp, true);
});

test("OFF: same case asks NO approval, but the OTP is still required and it is recorded as waived", () => {
  const a = run(eff({ requireApproval: false }), "cashier", [
    pay({ flags: { noCard: true } }),
  ]);
  assert.equal(a.needs.approval, false);
  assert.equal(a.needs.approvalMustBeDifferentPerson, false);
  assert.equal(a.needs.otp, true, "OTP must stay");
  assert.equal(a.waivedApproval, true);
});

test("OFF: ID note and OTP limits are untouched; mixed phones / ambiguous cards still need a written reason", () => {
  const e = eff({ requireApproval: false });
  const big = run(e, "cashier", [
    pay({ main: 20000, flags: { noCard: true } }),
  ]);
  assert.equal(big.needs.idProof, true);
  const mixed = run(e, "cashier", [
    pay({ phoneHash: "aa" }),
    pay({ phoneHash: "bb" }),
  ]);
  assert.equal(mixed.needs.approval, false);
  assert.equal(mixed.needs.otp, true);
  assert.equal(mixed.needs.reason, true);
  const amb = run(e, "cashier", [pay({ flags: { ambiguous: true } })]);
  assert.equal(amb.needs.approval, false);
  assert.equal(amb.needs.reason, true);
});

test("ON: mixed phones still need approval (unchanged)", () => {
  const a = run(eff(), "cashier", [
    pay({ phoneHash: "aa" }),
    pay({ phoneHash: "bb" }),
  ]);
  assert.equal(a.needs.approval, true);
});

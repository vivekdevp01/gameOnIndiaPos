/**
 * Disable / Enable a reader  ->  automatic restart + immediate refusal.
 * Real MariaDB. Run:  npx tsx --test --test-force-exit tests/deviceDisableReboot.integration.test.ts
 */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import sequelize from "../src/db/models/sequelize";
import redis from "../src/config/redis";
import Tenant from "../src/db/models/tenant";
import Location from "../src/db/models/location";
import Customer from "../src/db/models/customer";
import Card from "../src/db/models/card";
import Device from "../src/db/models/device";
import deviceService from "../src/services/device.service";
import readerGateway from "../src/services/readerGateway.service";

let T: any, L: any, CU: any;
let seq = 0;
const uid = () =>
  String(++seq).padStart(6, "0") + Date.now().toString().slice(-5);
const admin = () =>
  ({
    tenantId: T.id,
    userId: randomUUID(),
    role: "tenant_super_admin",
    locationIds: [L.id],
  }) as any;
const mk = (status: "active" | "inactive" = "active") =>
  Device.create({
    tenantId: T.id,
    locationId: L.id,
    name: "R" + uid(),
    macAddress: "00:" + uid(),
    deviceId: "RD" + uid(),
    status,
    price: "99.00",
  } as any);

before(async () => {
  T = await Tenant.create({ name: "DR", slug: "dr" + uid() } as any);
  L = await Location.create({
    tenantId: T.id,
    name: "Jalandhar",
    city: "JAL",
  } as any);
  CU = await Customer.create({
    tenantId: T.id,
    locationId: L.id,
    name: "Vansh",
    phone: "9317422306",
  } as any);
});
after(async () => {
  await redis.quit().catch(() => {});
});

test("DISABLE -> the restart flag is raised automatically (same flag as the Restart button)", async () => {
  const d: any = await mk("active");
  await deviceService.updateDevice(admin(), d.id, {
    status: "inactive",
  } as any);
  const x: any = await Device.findByPk(d.id);
  assert.equal(x.status, "inactive");
  assert.ok(x.rebootRequestedAt, "restart requested");
  assert.equal(x.rebootSentAt, null);
  // the reader's next GET_BPARAM poll is told reboot:1
  const r: any = await readerGateway.getBusinessParams(x);
  assert.equal(r.result.reboot, 1);
});

test("after the restart (DEV_INFO) the reader comes back DISABLED and the flag clears", async () => {
  const d: any = await mk("active");
  await deviceService.updateDevice(admin(), d.id, {
    status: "inactive",
  } as any);
  let x: any = await Device.findByPk(d.id);
  await readerGateway.getBusinessParams(x); // delivered
  x = await Device.findByPk(d.id);
  const info: any = await readerGateway.getDeviceInfo(x, {});
  assert.equal(info.result.disableState, 1);
  x = await Device.findByPk(d.id);
  assert.equal(x.rebootRequestedAt, null);
});

test("ENABLE -> restart flag raised too, reader comes back ENABLED", async () => {
  const d: any = await mk("inactive");
  await deviceService.updateDevice(admin(), d.id, { status: "active" } as any);
  let x: any = await Device.findByPk(d.id);
  assert.ok(x.rebootRequestedAt);
  await readerGateway.getBusinessParams(x);
  x = await Device.findByPk(d.id);
  const info: any = await readerGateway.getDeviceInfo(x, {});
  assert.equal(info.result.disableState, 0);
});

test("saving OTHER settings (price, name) does NOT restart the reader", async () => {
  const d: any = await mk("active");
  await deviceService.updateDevice(admin(), d.id, { price: 149 } as any);
  let x: any = await Device.findByPk(d.id);
  assert.equal(x.rebootRequestedAt, null);
  // same status sent again = not a change
  await deviceService.updateDevice(admin(), d.id, { status: "active" } as any);
  x = await Device.findByPk(d.id);
  assert.equal(x.rebootRequestedAt, null);
});

test("a DISABLED reader refuses a tap straight away (even before it has restarted)", async () => {
  const card: any = await Card.create({
    tenantId: T.id,
    issuedLocationId: L.id,
    rfidUid: "R" + uid(),
    cardType: "customer",
    customerId: CU.id,
    status: "active",
    mainBalance: "500.00",
    bonusBalance: "0.00",
    ticketBalance: 0,
    timePlayBalance: "0.00",
  } as any);
  const d: any = await mk("active");
  const mkDev = (x: any) =>
    ({
      ...x.toJSON(),
      tenantId: T.id,
      locationId: L.id,
      id: x.id,
      deviceId: x.deviceId,
      price: "99.00",
      vipPrice: null,
      balanceCheckDevice: 0,
      secretKey: "k",
      deviceType: "game",
      config: null,
      status: x.status,
    }) as any;
  // active: plays
  let r: any = await readerGateway.cardSwipe(mkDev(d), {
    cardNo: card.rfidUid,
    requestId: 1,
  });
  assert.equal(r.result.authorisedToPlay, 1);
  await readerGateway.confirmPlay(mkDev(d), {
    cardNo: card.rfidUid,
    requestId: 1,
    gameStatus: "0",
  });
  // admin clicks Disable
  await deviceService.updateDevice(admin(), d.id, {
    status: "inactive",
  } as any);
  const off: any = await Device.findByPk(d.id);
  r = await readerGateway.cardSwipe(mkDev(off), {
    cardNo: card.rfidUid,
    requestId: 2,
  });
  assert.equal(r.result.authorisedToPlay, 0);
  assert.equal(r.result.scTmpTxtId30, "OUT OF");
  // nothing was charged for the refused tap
  const c: any = await Card.findByPk(card.id);
  assert.equal(Number(c.mainBalance), 401);
});

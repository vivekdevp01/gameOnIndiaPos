/**
 * Device list tells the UI which readers need a firmware update.
 * Real MariaDB. Run:  npx tsx --test --test-force-exit tests/deviceFirmwareList.integration.test.ts
 */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import sequelize from "../src/db/models/sequelize";
import redis from "../src/config/redis";
import Tenant from "../src/db/models/tenant";
import Location from "../src/db/models/location";
import Device from "../src/db/models/device";
import DeviceFirmwareVersion from "../src/db/models/deviceFirmwareVersion";
import deviceService from "../src/services/device.service";

let T: any, L: any;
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
const mk = (fw: string | null) =>
  Device.create({
    tenantId: T.id,
    locationId: L.id,
    name: "R" + uid(),
    macAddress: "00:" + uid(),
    deviceId: "RD" + uid(),
    status: "active",
    price: "10.00",
    reportedFirmwareVersion: fw,
  } as any);

before(async () => {
  await DeviceFirmwareVersion.destroy({ where: {} });
  T = await Tenant.create({ name: "FW", slug: "fw" + uid() } as any);
  L = await Location.create({
    tenantId: T.id,
    name: "Jalandhar",
    city: "JAL",
  } as any);
});
after(async () => {
  await redis.quit().catch(() => {});
});

test("no firmware uploaded -> state no_firmware, nothing flagged", async () => {
  await mk("V2.3.8");
  const rows: any[] = await deviceService.listDevices(admin());
  assert.equal(rows[0].firmware.state, "no_firmware");
  assert.equal(rows[0].firmware.updateAvailable, false);
});

test("current firmware set -> outdated / up_to_date / unknown per reader", async () => {
  await DeviceFirmwareVersion.create({
    version: "V2.4.1",
    fileUrl: "https://x/f.bin",
    fileSizeBytes: 10,
    isCurrent: true,
  } as any);
  const old = await mk("V2.3.8"),
    cur = await mk("V2.4.1"),
    none = await mk(null);
  const rows: any[] = await deviceService.listDevices(admin());
  const by = (id: string) => rows.find((r) => r.id === id).firmware;
  assert.equal(by(old.id).state, "outdated");
  assert.equal(by(old.id).updateAvailable, true);
  assert.equal(by(old.id).latest, "V2.4.1");
  assert.equal(by(cur.id).state, "up_to_date");
  assert.equal(by(cur.id).updateAvailable, false);
  assert.equal(by(none.id).state, "unknown");
  assert.equal(by(none.id).updateAvailable, false);
});

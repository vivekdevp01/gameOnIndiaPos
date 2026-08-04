// import { Transaction } from "sequelize";
// import { v4 as uuidv4 } from "uuid";
// import sequelize from "../db/models/sequelize";
// import Device from "../db/models/device";
// import cardRepository from "../repositories/card.repository";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }

// class DeviceService {
//   // ---------- Listing / management ----------

//   async listDevices(creator: CreatorContext) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { tenantId: creator.tenantId }
//         : { tenantId: creator.tenantId, locationId: creator.locationIds };
//     const devices = await Device.findAll({
//       where: where as any,
//       order: [["name", "ASC"]],
//     });
//     return devices.map((d) => this.toSummary(d));
//   }

//   async createDevice(
//     creator: CreatorContext,
//     data: {
//       name: string;
//       macAddress: string;
//       locationId: string;
//       price: number;
//     },
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new BadRequestError("You can only add devices to your own branch");
//     }
//     const device = await Device.create({
//       tenantId: creator.tenantId,
//       locationId: data.locationId,
//       name: data.name,
//       macAddress: data.macAddress.toUpperCase(),
//       price: data.price.toFixed(2),
//     } as any);
//     return this.toSummary(device);
//   }

//   private toSummary(device: Device) {
//     return {
//       id: device.id,
//       name: device.name,
//       macAddress: device.macAddress,
//       locationId: device.locationId,
//       price: device.price,
//       status: device.status,
//     };
//   }

//   // ---------- MQTT: incoming messages from real devices ----------

//   // A device's MAC is physically unique regardless of which tenant owns
//   // it in software - look it up without a tenantId filter, then use
//   // whatever tenant the matching row belongs to for everything after.
//   async findByMac(macAddress: string) {
//     return Device.findOne({ where: { macAddress: macAddress.toUpperCase() } });
//   }

//   // Short-window de-dupe for identical (topic, payload) pairs - protects
//   // against a network-level duplicate delivery of the exact same MQTT
//   // message (which DOES happen, MQTT QoS 1 guarantees "at least once,"
//   // not "exactly once"). Deliberately a short window, not permanent:
//   // we don't yet know if the real device protocol includes its own
//   // unique-per-tap field, so a *permanent* dedupe key based only on
//   // payload content would wrongly block a genuine second tap of the
//   // same card on the same device minutes later.
//   private recentMessages = new Map<string, number>();
//   private isDuplicateMessage(topic: string, payload: string): boolean {
//     const key = `${topic}:${payload}`;
//     const now = Date.now();
//     const lastSeen = this.recentMessages.get(key);
//     this.recentMessages.set(key, now);
//     // Clean up old entries opportunistically so this Map doesn't grow forever.
//     if (this.recentMessages.size > 500) {
//       for (const [k, t] of this.recentMessages) {
//         if (now - t > 10000) this.recentMessages.delete(k);
//       }
//     }
//     return lastSeen !== undefined && now - lastSeen < 5000;
//   }

//   async handleIncomingMessage(topic: string, rawPayload: string) {
//     if (this.isDuplicateMessage(topic, rawPayload)) {
//       console.log(
//         `[Device] Ignoring duplicate message (same topic+payload within 5s): ${topic}`,
//       );
//       return;
//     }

//     let decoded = rawPayload;
//     if (/^[0-9a-fA-F]+$/.test(rawPayload) && rawPayload.length % 2 === 0) {
//       decoded = rawPayload
//         .match(/.{2}/g)!
//         .map((b) => String.fromCharCode(parseInt(b, 16)))
//         .join("");
//     }

//     const macMatch = topic.match(/^[I0]([0-9A-F:]{17})$/i);
//     if (!macMatch) return;

//     const device = await this.findByMac(macMatch[1]);
//     if (!device) {
//       console.log(`[Device] No device registered for MAC ${macMatch[1]}`);
//       return;
//     }

//     // TODO: placeholder until a real tap-report payload is captured and
//     // confirmed via Wireshark. Every real message seen so far (*01d#,
//     // V@152], (OK)) is a short code, not a raw RFID - this check is a
//     // best guess, update it once the real format is known.
//     const looksLikeRfid = /^[0-9A-F]{6,10}$/i.test(decoded);
//     if (looksLikeRfid) {
//       console.log(
//         `[Device] Possible tap on ${device.name}, RFID guess: ${decoded}`,
//       );
//       await this.deductForDeviceTap(device.tenantId, decoded, device);
//     } else {
//       console.log(
//         `[Device] Message from ${device.name}: "${decoded}" (not recognized as a tap yet)`,
//       );
//     }
//   }

//   // ---------- MQTT: outgoing commands TO devices ----------

//   // Pushes this device's current price/config out to the hardware -
//   // the same action as the old software's "Sync" button. Payload format
//   // is reconstructed from the Sync commands we captured via Wireshark
//   // (e.g. "02N#" for a device with trigger count 2) - confirmed for
//   // that one case, not guaranteed correct for every device/config yet.
//   async syncDevice(creator: CreatorContext, deviceId: string) {
//     const device = await Device.findOne({
//       where: { id: deviceId, tenantId: creator.tenantId },
//     });
//     if (!device) {
//       throw new NotFoundError("Device not found");
//     }

//     const { getMqttClient } = await import("../devices/mqtt.client");
//     const client = getMqttClient();

//     const topic = `I${device.macAddress}`;
//     // Best-effort reconstruction of the observed Sync payload shape.
//     const payload = `'01N#`;

//     return new Promise((resolve, reject) => {
//       client.publish(topic, payload, (err) => {
//         if (err) reject(err);
//         else {
//           console.log(
//             `[Device] Synced ${device.name} (${topic} -> ${payload})`,
//           );
//           resolve({ synced: true, device: device.name, topic, payload });
//         }
//       });
//     });
//   }

//   // ---------- The actual deduction, on a confirmed real tap ----------

//   async deductForDeviceTap(
//     tenantId: string,
//     rfidUid: string,
//     device: Device,
//     referenceIdOverride?: string,
//   ) {
//     const referenceId = referenceIdOverride ?? uuidv4();
//     const alreadyProcessed = await walletTransactionRepository.referenceExists(
//       tenantId,
//       referenceId,
//     );
//     if (alreadyProcessed) {
//       console.log(
//         `[Device] Deduction ${referenceId} already processed - ignoring duplicate`,
//       );
//       return null;
//     }

//     return sequelize.transaction(async (transaction: Transaction) => {
//       const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
//       if (!card) {
//         console.error(
//           `[Device] ${device.name} reported unknown RFID: ${rfidUid}`,
//         );
//         return null;
//       }
//       if (card.status !== "active") {
//         console.error(
//           `[Device] Card ${rfidUid} is ${card.status} - play denied at ${device.name}`,
//         );
//         return null;
//       }

//       const price = parseFloat(device.price);
//       const currentMain = parseFloat(card.mainBalance);
//       const currentBonus = parseFloat(card.bonusBalance);
//       if (currentMain + currentBonus < price) {
//         console.error(
//           `[Device] Card ${rfidUid} has insufficient balance for ${device.name}`,
//         );
//         return null;
//       }

//       const bonusUsed = Math.min(currentBonus, price);
//       const mainUsed = price - bonusUsed;
//       const newBonus = (currentBonus - bonusUsed).toFixed(2);
//       const newMain = (currentMain - mainUsed).toFixed(2);

//       await cardRepository.updateForTenant(
//         tenantId,
//         card.id,
//         {
//           mainBalance: newMain,
//           bonusBalance: newBonus,
//           lastPunchAt: new Date(),
//         } as any,
//         { transaction },
//       );

//       const tx = await walletTransactionRepository.createWithinTransaction(
//         tenantId,
//         {
//           cardId: card.id,
//           locationId: device.locationId,
//           cashierId: null,
//           type: "deduct",
//           amountMain: mainUsed.toFixed(2),
//           amountBonus: bonusUsed.toFixed(2),
//           discountPct: "0.00",
//           finalAmount: price.toFixed(2),
//           paymentMode: null,
//           packageId: null,
//           referenceId,
//           balanceAfterMain: newMain,
//           balanceAfterBonus: newBonus,
//         },
//         transaction,
//       );

//       console.log(
//         `[Device] Deducted Rs ${price} from ${rfidUid} at ${device.name}`,
//       );
//       return tx;
//     });
//   }
// }

// export default new DeviceService();

import { Transaction } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import sequelize from "../db/models/sequelize";
import Device from "../db/models/device";
import UnlistedDevice from "../db/models/unlistedDevice";
import cardRepository from "../repositories/card.repository";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
}

class DeviceService {
  // ---------- Listing / management ----------

  async listDevices(creator: CreatorContext) {
    const where =
      creator.role === "tenant_super_admin"
        ? { tenantId: creator.tenantId }
        : { tenantId: creator.tenantId, locationId: creator.locationIds };
    const devices = await Device.findAll({
      where: where as any,
      order: [["name", "ASC"]],
    });
    return devices.map((d) => this.toSummary(d));
  }

  // ---------- Unlisted devices ----------

  async listUnlisted() {
    return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
  }

  async createDevice(
    creator: CreatorContext,
    data: {
      name: string;
      macAddress: string;
      locationId: string;
      price: number;
    },
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new BadRequestError("You can only add devices to your own branch");
    }
    const device = await Device.create({
      tenantId: creator.tenantId,
      locationId: data.locationId,
      name: data.name,
      macAddress: data.macAddress.toUpperCase(),
      price: data.price.toFixed(2),
    } as any);

    // This MAC is now a real, claimed Device - remove it from the
    // unlisted pool so it doesn't linger in both tables at once.
    await UnlistedDevice.destroy({
      where: { macAddress: data.macAddress.toUpperCase() },
    });

    return this.toSummary(device);
  }

  private toSummary(device: Device) {
    return {
      id: device.id,
      name: device.name,
      macAddress: device.macAddress,
      locationId: device.locationId,
      price: device.price,
      status: device.status,
    };
  }

  // ---------- MQTT: incoming messages from real devices ----------

  // A device's MAC is physically unique regardless of which tenant owns
  // it in software - look it up without a tenantId filter, then use
  // whatever tenant the matching row belongs to for everything after.
  async findByMac(macAddress: string) {
    return Device.findOne({ where: { macAddress: macAddress.toUpperCase() } });
  }

  // Short-window de-dupe for identical (topic, payload) pairs - protects
  // against a network-level duplicate delivery of the exact same MQTT
  // message (which DOES happen, MQTT QoS 1 guarantees "at least once,"
  // not "exactly once"). Deliberately a short window, not permanent:
  // we don't yet know if the real device protocol includes its own
  // unique-per-tap field, so a *permanent* dedupe key based only on
  // payload content would wrongly block a genuine second tap of the
  // same card on the same device minutes later.
  private recentMessages = new Map<string, number>();
  private isDuplicateMessage(topic: string, payload: string): boolean {
    const key = `${topic}:${payload}`;
    const now = Date.now();
    const lastSeen = this.recentMessages.get(key);
    this.recentMessages.set(key, now);
    // Clean up old entries opportunistically so this Map doesn't grow forever.
    if (this.recentMessages.size > 500) {
      for (const [k, t] of this.recentMessages) {
        if (now - t > 10000) this.recentMessages.delete(k);
      }
    }
    return lastSeen !== undefined && now - lastSeen < 5000;
  }

  async handleIncomingMessage(topic: string, rawPayload: string) {
    if (this.isDuplicateMessage(topic, rawPayload)) {
      console.log(
        `[Device] Ignoring duplicate message (same topic+payload within 5s): ${topic}`,
      );
      return;
    }

    let decoded = rawPayload;
    if (/^[0-9a-fA-F]+$/.test(rawPayload) && rawPayload.length % 2 === 0) {
      decoded = rawPayload
        .match(/.{2}/g)!
        .map((b) => String.fromCharCode(parseInt(b, 16)))
        .join("");
    }

    const macMatch = topic.match(/^[I0]([0-9A-F:]{17})$/i);
    if (!macMatch) return;

    const device = await this.findByMac(macMatch[1]);
    if (!device) {
      // Not a claimed Device yet - record/refresh it in the unlisted
      // pool so it surfaces in the UI for someone to accept. upsert
      // handles both "first time seen" and "seen again" in one call.
      await UnlistedDevice.upsert({
        macAddress: macMatch[1],
        lastSeen: new Date(),
      });
      console.log(`[Device] Unlisted device seen: ${macMatch[1]}`);
      return;
    }

    // TODO: placeholder until a real tap-report payload is captured and
    // confirmed via Wireshark. Every real message seen so far (*01d#,
    // V@152], (OK)) is a short code, not a raw RFID - this check is a
    // best guess, update it once the real format is known.
    const looksLikeRfid = /^[0-9A-F]{6,10}$/i.test(decoded);
    if (looksLikeRfid) {
      console.log(
        `[Device] Possible tap on ${device.name}, RFID guess: ${decoded}`,
      );
      await this.deductForDeviceTap(device.tenantId, decoded, device);
    } else {
      console.log(
        `[Device] Message from ${device.name}: "${decoded}" (not recognized as a tap yet)`,
      );
    }
  }

  // ---------- MQTT: outgoing commands TO devices ----------

  // Pushes this device's current price/config out to the hardware -
  // the same action as the old software's "Sync" button. Payload format
  // is reconstructed from the Sync commands we captured via Wireshark
  // (e.g. "02N#" for a device with trigger count 2) - confirmed for
  // that one case, not guaranteed correct for every device/config yet.
  async syncDevice(creator: CreatorContext, deviceId: string) {
    const device = await Device.findOne({
      where: { id: deviceId, tenantId: creator.tenantId },
    });
    if (!device) {
      throw new NotFoundError("Device not found");
    }

    const { getMqttClient } = await import("../devices/mqtt.client");
    const client = getMqttClient();

    const topic = `I${device.macAddress}`;
    // Best-effort reconstruction of the observed Sync payload shape.
    const payload = `'01N#`;

    return new Promise((resolve, reject) => {
      client.publish(topic, payload, (err) => {
        if (err) reject(err);
        else {
          console.log(
            `[Device] Synced ${device.name} (${topic} -> ${payload})`,
          );
          resolve({ synced: true, device: device.name, topic, payload });
        }
      });
    });
  }

  // ---------- The actual deduction, on a confirmed real tap ----------

  async deductForDeviceTap(
    tenantId: string,
    rfidUid: string,
    device: Device,
    referenceIdOverride?: string,
  ) {
    const referenceId = referenceIdOverride ?? uuidv4();
    const alreadyProcessed = await walletTransactionRepository.referenceExists(
      tenantId,
      referenceId,
    );
    if (alreadyProcessed) {
      console.log(
        `[Device] Deduction ${referenceId} already processed - ignoring duplicate`,
      );
      return null;
    }

    return sequelize.transaction(async (transaction: Transaction) => {
      const card = await cardRepository.findByRfidForTenant(tenantId, rfidUid);
      if (!card) {
        console.error(
          `[Device] ${device.name} reported unknown RFID: ${rfidUid}`,
        );
        return null;
      }
      if (card.status !== "active") {
        console.error(
          `[Device] Card ${rfidUid} is ${card.status} - play denied at ${device.name}`,
        );
        return null;
      }

      const price = parseFloat(device.price);
      const currentMain = parseFloat(card.mainBalance);
      const currentBonus = parseFloat(card.bonusBalance);
      if (currentMain + currentBonus < price) {
        console.error(
          `[Device] Card ${rfidUid} has insufficient balance for ${device.name}`,
        );
        return null;
      }

      const bonusUsed = Math.min(currentBonus, price);
      const mainUsed = price - bonusUsed;
      const newBonus = (currentBonus - bonusUsed).toFixed(2);
      const newMain = (currentMain - mainUsed).toFixed(2);

      await cardRepository.updateForTenant(
        tenantId,
        card.id,
        {
          mainBalance: newMain,
          bonusBalance: newBonus,
          lastPunchAt: new Date(),
        } as any,
        { transaction },
      );

      const tx = await walletTransactionRepository.createWithinTransaction(
        tenantId,
        {
          cardId: card.id,
          locationId: device.locationId,
          cashierId: null,
          type: "deduct",
          amountMain: mainUsed.toFixed(2),
          amountBonus: bonusUsed.toFixed(2),
          discountPct: "0.00",
          finalAmount: price.toFixed(2),
          paymentMode: null,
          packageId: null,
          referenceId,
          balanceAfterMain: newMain,
          balanceAfterBonus: newBonus,
        },
        transaction,
      );

      console.log(
        `[Device] Deducted Rs ${price} from ${rfidUid} at ${device.name}`,
      );
      return tx;
    });
  }
}

export default new DeviceService();

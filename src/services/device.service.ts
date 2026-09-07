// // src/services/device.service.ts
// import { UniqueConstraintError } from "sequelize";
// import Device from "../db/models/device";
// import UnlistedDevice from "../db/models/unlistedDevice";
// import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   role: string;
//   locationIds: string[];
// }

// class DeviceService {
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

//   async listUnlisted() {
//     return UnlistedDevice.findAll({ order: [["lastSeen", "DESC"]] });
//   }

//   async createDevice(
//     creator: CreatorContext,
//     data: {
//       name: string;
//       macAddress: string;
//       locationId: string;
//       price: number;
//       deviceId: string;
//       machineNo?: string;
//       secretKey?: string;
//       balanceCheckDevice?: 0 | 1 | 2 | 3;
//     },
//   ) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new BadRequestError("You can only add devices to your own branch");
//     }

//     try {
//       const device = await Device.create({
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         name: data.name,
//         macAddress: data.macAddress.toUpperCase(),
//         price: data.price.toFixed(2),
//         deviceId: data.deviceId,
//         machineNo: data.machineNo,
//         secretKey: data.secretKey,
//         balanceCheckDevice: data.balanceCheckDevice ?? 0,
//       } as any);

//       await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
//       return this.toSummary(device);
//     } catch (err) {
//       if (err instanceof UniqueConstraintError) {
//         throw new BadRequestError(
//           `deviceId "${data.deviceId}" is already registered to another device`,
//         );
//       }
//       throw err;
//     }
//   }

//   // NEW - this is the piece that was missing. The reader-gateway's
//   // GET_BPARAM/DEV_INFO responses read straight from this row, so
//   // editing here is how price/mode changes actually reach the hardware -
//   // there is no separate "push" step, the reader picks it up on its
//   // next poll.
//   async updateDevice(
//     creator: CreatorContext,
//     id: string,
//     data: Partial<{
//       name: string;
//       price: number;
//       status: "active" | "inactive";
//       machineNo: string;
//       secretKey: string;
//       balanceCheckDevice: 0 | 1 | 2 | 3;
//     }>,
//   ) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? { id, tenantId: creator.tenantId }
//         : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

//     const device = await Device.findOne({ where: where as any });
//     if (!device) throw new NotFoundError("Device not found");

//     await device.update({
//       ...data,
//       price: data.price !== undefined ? data.price.toFixed(2) : undefined,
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
//       deviceId: device.deviceId,
//       balanceCheckDevice: device.balanceCheckDevice,
//     };
//   }
// }

// export default new DeviceService();

// src/services/device.service.ts
import { UniqueConstraintError } from "sequelize";
import Device from "../db/models/device";
import UnlistedDevice from "../db/models/unlistedDevice";
import { BadRequestError, NotFoundError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
}

class DeviceService {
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
      deviceId: string;
      machineNo?: string;
      secretKey?: string;
      balanceCheckDevice?: 0 | 1 | 2 | 3;
    },
  ) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new BadRequestError("You can only add devices to your own branch");
    }

    try {
      const device = await Device.create({
        tenantId: creator.tenantId,
        locationId: data.locationId,
        name: data.name,
        macAddress: data.macAddress.toUpperCase(),
        price: data.price.toFixed(2),
        deviceId: data.deviceId,
        machineNo: data.machineNo,
        secretKey: data.secretKey,
        balanceCheckDevice: data.balanceCheckDevice ?? 0,
      } as any);

      await UnlistedDevice.destroy({ where: { deviceId: data.deviceId } });
      return this.toSummary(device);
    } catch (err) {
      if (err instanceof UniqueConstraintError) {
        throw new BadRequestError(
          `deviceId "${data.deviceId}" is already registered to another device`,
        );
      }
      throw err;
    }
  }

  // NEW - this is the piece that was missing. The reader-gateway's
  // GET_BPARAM/DEV_INFO responses read straight from this row, so
  // editing here is how price/mode changes actually reach the hardware -
  // there is no separate "push" step, the reader picks it up on its
  // next poll.
  async updateDevice(
    creator: CreatorContext,
    id: string,
    data: Partial<{
      name: string;
      price: number;
      status: "active" | "inactive";
      machineNo: string;
      secretKey: string;
      balanceCheckDevice: 0 | 1 | 2 | 3;
      // NEW - mark this exact device row as the soft-play entrance
      // reader. Every other device defaults to 'game' and needs no
      // change at all.
      deviceType: "game" | "soft_play";
      // NEW - only meaningful when deviceType is 'soft_play'. Merged
      // into the existing config JSON column (same column
      // getDeviceInfo already reads device-specific overrides from)
      // rather than a new dedicated column - one place for "extra
      // settings a device might have."
      softPlayDurationMinutes: number;
    }>,
  ) {
    const where =
      creator.role === "tenant_super_admin"
        ? { id, tenantId: creator.tenantId }
        : { id, tenantId: creator.tenantId, locationId: creator.locationIds };

    const device = await Device.findOne({ where: where as any });
    if (!device) throw new NotFoundError("Device not found");

    const { softPlayDurationMinutes, ...rest } = data;
    const nextConfig =
      softPlayDurationMinutes !== undefined
        ? {
            ...((device.config as Record<string, unknown>) ?? {}),
            softPlayDurationMinutes,
          }
        : undefined;

    await device.update({
      ...rest,
      price: rest.price !== undefined ? rest.price.toFixed(2) : undefined,
      config: nextConfig,
    } as any);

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
      deviceId: device.deviceId,
      balanceCheckDevice: device.balanceCheckDevice,
    };
  }
}

export default new DeviceService();

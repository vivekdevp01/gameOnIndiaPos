// // src/services/deviceFirmware.service.ts
// import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
// import User from "../db/models/user";
// import Tenant from "../db/models/tenant";
// import uploadService from "./upload.service";
// import sequelize from "../db/models/sequelize";
// import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
// }

// class DeviceFirmwareService {
//   // Deliberately NOT branch-scoped - firmware is a hardware-model
//   // concern (T12A/P08A), shared across every tenant's readers, not
//   // per-tenant business data.
//   //
//   // FIXED - firmware being global (no tenantId column at all) means
//   // a plain tenant_super_admin check was a real cross-tenant risk:
//   // any future paying tenant's own admin could push firmware that
//   // breaks every OTHER tenant's hardware too. Restricted to the
//   // platform owner's own internal tenant, same gate as
//   // eodEmailSettings.controller.ts's isInternal check - not just
//   // "an admin somewhere," but specifically this company's own admin.
//   async uploadNewVersion(
//     creator: CreatorContext,
//     version: string,
//     file: Express.Multer.File,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError("Only a tenant admin can upload firmware");
//     }
//     const tenant = await Tenant.findByPk(creator.tenantId);
//     if (!tenant?.isInternal) {
//       throw new ForbiddenError(
//         "Firmware management is available for internal tenants only",
//       );
//     }
//     if (!version || !version.trim()) {
//       throw new BadRequestError("A version string is required");
//     }

//     const existing = await DeviceFirmwareVersion.findOne({
//       where: { version: version.trim() },
//     });
//     if (existing) {
//       throw new BadRequestError(
//         `Version "${version}" was already uploaded - use a different version string`,
//       );
//     }

//     const uploaded = await uploadService.uploadRawFile(file, "device-firmware");

//     return sequelize.transaction(async (transaction) => {
//       // Never delete history - flip the old current row's flag,
//       // insert the new one as current. Same pattern as
//       // wallet_transactions.isReversed elsewhere in this codebase.
//       await DeviceFirmwareVersion.update(
//         { isCurrent: false },
//         { where: { isCurrent: true }, transaction },
//       );
//       const created = await DeviceFirmwareVersion.create(
//         {
//           version: version.trim(),
//           fileUrl: uploaded.url,
//           fileSizeBytes: uploaded.sizeBytes,
//           isCurrent: true,
//           uploadedBy: creator.userId,
//         } as any,
//         { transaction },
//       );
//       return created;
//     });
//   }

//   async listVersions() {
//     return DeviceFirmwareVersion.findAll({
//       order: [["createdAt", "DESC"]],
//       include: [{ model: User, attributes: ["id", "name"] }],
//     });
//   }

//   async getCurrent() {
//     return DeviceFirmwareVersion.findOne({ where: { isCurrent: true } });
//   }

//   // Lets a super admin manually roll back to an older version
//   // without re-uploading the same file again (the file is already
//   // sitting in Cloudinary from its original upload) - just flips
//   // which row is marked current.
//   //
//   // FIXED - same isInternal gate as uploadNewVersion above, for the
//   // same reason: this also mutates the single GLOBAL current-firmware
//   // pointer that every tenant's readers check against.
//   async setCurrentVersion(creator: CreatorContext, id: string) {
//     if (creator.role !== "tenant_super_admin") {
//       throw new ForbiddenError(
//         "Only a tenant admin can change the active firmware version",
//       );
//     }
//     const tenant = await Tenant.findByPk(creator.tenantId);
//     if (!tenant?.isInternal) {
//       throw new ForbiddenError(
//         "Firmware management is available for internal tenants only",
//       );
//     }

//     const target = await DeviceFirmwareVersion.findByPk(id);
//     if (!target) {
//       throw new BadRequestError("Firmware version not found");
//     }
//     if (target.isCurrent) return target;

//     return sequelize.transaction(async (transaction) => {
//       await DeviceFirmwareVersion.update(
//         { isCurrent: false },
//         { where: { isCurrent: true }, transaction },
//       );
//       await target.update({ isCurrent: true } as any, { transaction });
//       return target;
//     });
//   }
// }

// export default new DeviceFirmwareService();

// src/services/deviceFirmware.service.ts
import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
import User from "../db/models/user";
import Tenant from "../db/models/tenant";
import uploadService from "./upload.service";
import sequelize from "../db/models/sequelize";
import { BadRequestError, ForbiddenError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
}

class DeviceFirmwareService {
  // Deliberately NOT branch-scoped - firmware is a hardware-model
  // concern (T12A/P08A), shared across every tenant's readers, not
  // per-tenant business data. Restricted to the platform owner's own
  // internal tenant (isInternal check) - not just "an admin
  // somewhere," but specifically this company's own admin, since a
  // bad push here affects every reader everywhere.
  async uploadNewVersion(
    creator: CreatorContext,
    version: string,
    file: Express.Multer.File,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a tenant admin can upload firmware");
    }
    const tenant = await Tenant.findByPk(creator.tenantId);
    if (!tenant?.isInternal) {
      throw new ForbiddenError(
        "Firmware management is available for internal tenants only",
      );
    }
    if (!version || !version.trim()) {
      throw new BadRequestError("A version string is required");
    }

    const existing = await DeviceFirmwareVersion.findOne({
      where: { version: version.trim() },
    });
    if (existing) {
      throw new BadRequestError(
        `Version "${version}" was already uploaded - use a different version string`,
      );
    }

    const uploaded = await uploadService.uploadRawFile(file, "device-firmware");

    return sequelize.transaction(async (transaction) => {
      // Never delete history - flip the old current row's flag,
      // insert the new one as current. Same pattern as
      // wallet_transactions.isReversed elsewhere in this codebase.
      await DeviceFirmwareVersion.update(
        { isCurrent: false },
        { where: { isCurrent: true }, transaction },
      );
      const created = await DeviceFirmwareVersion.create(
        {
          version: version.trim(),
          // FIXED - uploadRawFile now returns { key, sizeBytes }, not
          // { url, sizeBytes } (Railway Buckets are private, so
          // there's no direct-fetchable URL to store). fileUrl now
          // holds the raw S3 KEY - readerGateway.service.ts's
          // getUpdateFile() fetches it via the S3 SDK directly, not
          // a plain fetch(url) like it did under Cloudinary.
          fileUrl: uploaded.key,
          fileSizeBytes: uploaded.sizeBytes,
          isCurrent: true,
          uploadedBy: creator.userId,
        } as any,
        { transaction },
      );
      return created;
    });
  }

  async listVersions() {
    return DeviceFirmwareVersion.findAll({
      order: [["createdAt", "DESC"]],
      include: [{ model: User, attributes: ["id", "name"] }],
    });
  }

  async getCurrent() {
    return DeviceFirmwareVersion.findOne({ where: { isCurrent: true } });
  }

  // Lets a super admin manually roll back to an older version
  // without re-uploading the same file again (the file is already
  // sitting in the Bucket from its original upload) - just flips
  // which row is marked current.
  async setCurrentVersion(creator: CreatorContext, id: string) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a tenant admin can change the active firmware version",
      );
    }
    const tenant = await Tenant.findByPk(creator.tenantId);
    if (!tenant?.isInternal) {
      throw new ForbiddenError(
        "Firmware management is available for internal tenants only",
      );
    }

    const target = await DeviceFirmwareVersion.findByPk(id);
    if (!target) {
      throw new BadRequestError("Firmware version not found");
    }
    if (target.isCurrent) return target;

    return sequelize.transaction(async (transaction) => {
      await DeviceFirmwareVersion.update(
        { isCurrent: false },
        { where: { isCurrent: true }, transaction },
      );
      await target.update({ isCurrent: true } as any, { transaction });
      return target;
    });
  }
  // NEW - a genuine hard-delete, unlike this codebase's usual
  // never-delete/flip-a-flag pattern (wallet_transactions.isReversed,
  // party_card_assignments.isVoided). Those exist for audit/reporting
  // trails; a firmware row has none of that significance - it's
  // purely "which file does a reader currently download," and a row
  // pointing at a now-stale storage backend (e.g. the old Cloudinary
  // upload, from before the S3 migration) has zero value once
  // replaced. Lets a version string be reused immediately - the
  // device's own ModuleVer is a fixed real-world number we don't
  // control, so "just pick a different version string" isn't a real
  // option here the way it would be for most unique-constraint
  // conflicts.
  async deleteVersion(creator: CreatorContext, id: string) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a tenant admin can delete firmware");
    }
    const tenant = await Tenant.findByPk(creator.tenantId);
    if (!tenant?.isInternal) {
      throw new ForbiddenError(
        "Firmware management is available for internal tenants only",
      );
    }

    const target = await DeviceFirmwareVersion.findByPk(id);
    if (!target) {
      throw new BadRequestError("Firmware version not found");
    }

    await target.destroy();
    return { deleted: true, version: target.version };
  }
}

export default new DeviceFirmwareService();

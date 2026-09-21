// src/services/deviceFirmware.service.ts
import DeviceFirmwareVersion from "../db/models/deviceFirmwareVersion";
import User from "../db/models/user";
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
  // per-tenant business data. Only tenant_super_admin can upload,
  // precisely because a bad firmware push could affect every reader
  // everywhere, not just one branch - unlike device theme, which is
  // scoped per-branch and open to location_admin too.
  async uploadNewVersion(
    creator: CreatorContext,
    version: string,
    file: Express.Multer.File,
  ) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError("Only a tenant admin can upload firmware");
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
          fileUrl: uploaded.url,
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

  // NEW - lets a super admin manually roll back to an older version
  // without re-uploading the same file again (the file is already
  // sitting in Cloudinary from its original upload) - just flips
  // which row is marked current.
  async setCurrentVersion(creator: CreatorContext, id: string) {
    if (creator.role !== "tenant_super_admin") {
      throw new ForbiddenError(
        "Only a tenant admin can change the active firmware version",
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
}

export default new DeviceFirmwareService();

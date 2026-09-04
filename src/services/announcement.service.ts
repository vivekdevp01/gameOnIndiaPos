import { Op } from "sequelize";
import Announcement from "../db/models/announcement";
import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
import {
  CreateAnnouncementDTO,
  UpdateAnnouncementDTO,
} from "../dto/announcement.dto";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class AnnouncementService {
  private assertLocationAllowed(
    creator: CreatorContext,
    locationId: string | null,
  ) {
    if (creator.role !== "tenant_super_admin") {
      if (!locationId || !creator.locationIds.includes(locationId)) {
        throw new ForbiddenError(
          "You can only post announcements for your own branch",
        );
      }
    }
  }

  async create(creator: CreatorContext, data: CreateAnnouncementDTO) {
    const locationId = data.locationId ?? null;
    this.assertLocationAllowed(creator, locationId);
    return Announcement.create({
      tenantId: creator.tenantId,
      locationId,
      title: data.title,
      body: data.body,
      type: data.type,
      imageUrl: data.imageUrl ?? null,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : new Date(),
      createdBy: creator.userId,
    });
  }

  async list(creator: CreatorContext) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      where[Op.or as any] = [
        { locationId: { [Op.in]: creator.locationIds } },
        { locationId: null },
      ];
    }
    return Announcement.findAll({ where, order: [["publishedAt", "DESC"]] });
  }

  async update(
    creator: CreatorContext,
    id: string,
    data: UpdateAnnouncementDTO,
  ) {
    const announcement = await this.findAccessible(creator, id);
    if (data.locationId !== undefined) {
      this.assertLocationAllowed(creator, data.locationId);
    }
    await announcement.update({
      locationId:
        data.locationId !== undefined
          ? data.locationId
          : announcement.locationId,
      title: data.title ?? announcement.title,
      body: data.body ?? announcement.body,
      type: data.type ?? announcement.type,
      imageUrl:
        data.imageUrl !== undefined ? data.imageUrl : announcement.imageUrl,
      isActive: data.isActive ?? announcement.isActive,
      publishedAt: data.publishedAt
        ? new Date(data.publishedAt)
        : announcement.publishedAt,
    });
    return announcement;
  }

  async remove(creator: CreatorContext, id: string) {
    const announcement = await this.findAccessible(creator, id);
    await announcement.destroy();
  }

  private async findAccessible(creator: CreatorContext, id: string) {
    const announcement = await Announcement.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!announcement) throw new NotFoundError("Announcement not found");
    if (creator.role !== "tenant_super_admin") {
      if (
        announcement.locationId &&
        !creator.locationIds.includes(announcement.locationId)
      ) {
        throw new ForbiddenError(
          "You can only manage announcements for your own branch",
        );
      }
    }
    return announcement;
  }

  async getActiveForCustomer(tenantId: string, locationId: string) {
    return Announcement.findAll({
      where: {
        tenantId,
        isActive: true,
        publishedAt: { [Op.lte]: new Date() },
        [Op.or]: [{ locationId }, { locationId: null }],
      },
      order: [["publishedAt", "DESC"]],
      limit: 20,
    });
  }
}

export default new AnnouncementService();

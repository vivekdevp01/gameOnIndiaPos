import { Op } from "sequelize";
import PromoSlide from "../db/models/promoSlide";
import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
import {
  CreatePromoSlideDTO,
  UpdatePromoSlideDTO,
} from "../dto/promoSlide.dto";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class PromoSlideService {
  // Identical pattern to announcement.service.ts's
  // assertLocationAllowed - a superadmin can target any branch or
  // "all branches" (null); a location_admin can only ever post to
  // their own.
  private assertLocationAllowed(
    creator: CreatorContext,
    locationId: string | null,
  ) {
    if (creator.role !== "tenant_super_admin") {
      if (!locationId || !creator.locationIds.includes(locationId)) {
        throw new ForbiddenError(
          "You can only manage carousel slides for your own branch",
        );
      }
    }
  }

  async create(creator: CreatorContext, data: CreatePromoSlideDTO) {
    const locationId = data.locationId ?? null;
    this.assertLocationAllowed(creator, locationId);
    return PromoSlide.create({
      tenantId: creator.tenantId,
      locationId,
      title: data.title,
      subtitle: data.subtitle ?? null,
      imageUrl: data.imageUrl,
      displayOrder: data.displayOrder ?? 0,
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
    return PromoSlide.findAll({
      where,
      order: [
        ["displayOrder", "ASC"],
        ["createdAt", "DESC"],
      ],
    });
  }

  async update(creator: CreatorContext, id: string, data: UpdatePromoSlideDTO) {
    const slide = await this.findAccessible(creator, id);
    if (data.locationId !== undefined) {
      this.assertLocationAllowed(creator, data.locationId);
    }
    await slide.update({
      locationId:
        data.locationId !== undefined ? data.locationId : slide.locationId,
      title: data.title ?? slide.title,
      subtitle: data.subtitle !== undefined ? data.subtitle : slide.subtitle,
      imageUrl: data.imageUrl ?? slide.imageUrl,
      displayOrder: data.displayOrder ?? slide.displayOrder,
      isActive: data.isActive ?? slide.isActive,
    });
    return slide;
  }

  async remove(creator: CreatorContext, id: string) {
    const slide = await this.findAccessible(creator, id);
    await slide.destroy();
  }

  private async findAccessible(creator: CreatorContext, id: string) {
    const slide = await PromoSlide.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!slide) throw new NotFoundError("Carousel slide not found");
    if (creator.role !== "tenant_super_admin") {
      if (slide.locationId && !creator.locationIds.includes(slide.locationId)) {
        throw new ForbiddenError(
          "You can only manage carousel slides for your own branch",
        );
      }
    }
    return slide;
  }

  // Customer-facing: only active slides for their branch plus any
  // all-branch ones, ordered the way staff arranged them.
  async getActiveForCustomer(tenantId: string, locationId: string) {
    return PromoSlide.findAll({
      where: {
        tenantId,
        isActive: true,
        [Op.or]: [{ locationId }, { locationId: null }],
      },
      order: [["displayOrder", "ASC"]],
    });
  }
}

export default new PromoSlideService();

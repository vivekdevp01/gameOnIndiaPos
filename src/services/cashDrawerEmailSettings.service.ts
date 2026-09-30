import Location from "../db/models/location";
import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
import { UpdateCashDrawerEmailSettingsDTO } from "../dto/cashDrawerEmailSettings.dto";
import cashDrawerEmailService from "./cashDrawerEmail.service";

interface CreatorContext {
  tenantId: string;
  role: string;
  locationIds: string[];
}

class CashDrawerEmailSettingsService {
  private async findAccessible(creator: CreatorContext, locationId: string) {
    const location = await Location.findOne({
      where: { id: locationId, tenantId: creator.tenantId },
    });
    if (!location) throw new NotFoundError("Branch not found");
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only manage your own branch's settings",
      );
    }
    return location;
  }

  async getSettings(creator: CreatorContext, locationId: string) {
    const location = await this.findAccessible(creator, locationId);
    return {
      cashDrawerEmailEnabled: location.cashDrawerEmailEnabled,
      cashDrawerEmailRecipients: location.cashDrawerEmailRecipients ?? [],
      cashDrawerEmailSendTime: location.cashDrawerEmailSendTime,
      cashDrawerEmailLastSentDate: location.cashDrawerEmailLastSentDate,
    };
  }

  async updateSettings(
    creator: CreatorContext,
    locationId: string,
    data: UpdateCashDrawerEmailSettingsDTO,
  ) {
    const location = await this.findAccessible(creator, locationId);

    // NEW - changing the send time resets the dedupe flag, same
    // reasoning as EOD email settings: a manager who moves the send
    // time later THIS SAME DAY should genuinely still get one email
    // today at the new time, not have it silently skipped because
    // "today" was already marked sent under the old time.
    const timeChanged =
      data.cashDrawerEmailSendTime !== location.cashDrawerEmailSendTime;

    await location.update({
      cashDrawerEmailEnabled: data.cashDrawerEmailEnabled,
      cashDrawerEmailRecipients: data.cashDrawerEmailRecipients,
      cashDrawerEmailSendTime: data.cashDrawerEmailSendTime,
      ...(timeChanged ? { cashDrawerEmailLastSentDate: null } : {}),
    } as any);

    return this.getSettings(creator, locationId);
  }

  // Bypasses the dedupe check entirely - genuinely for "send me a
  // preview right now" testing, same as EOD email's test-send.
  async sendTestNow(creator: CreatorContext, locationId: string) {
    await this.findAccessible(creator, locationId);
    await cashDrawerEmailService.sendForLocation(creator.tenantId, locationId);
  }
}

export default new CashDrawerEmailSettingsService();

import { Op } from "sequelize";
import Device from "../db/models/device";
import { BadRequestError } from "./errors/app.error";

// NEW - one place that decides "may this user hand out THESE games?".
//
// A game card is tied to games (devices), not to a branch, so a party or a
// package can include games from MORE THAN ONE branch of the same tenant
// (e.g. two branches in one building: one card plays at both). Rules:
//   - every device must exist and belong to the caller's tenant
//   - super admin: any branch of the tenant
//   - everyone else: only devices of the branches they are assigned to
// Throws a clear BadRequestError instead of silently issuing a card that
// would never work.
//
// `preApprovedIds`: games the super admin already approved by putting them in
// a package's preset (e.g. a 2-branch package). A branch manager/cashier who
// uses THAT package may hand out exactly those games even if some belong to
// another branch - but still nothing else outside their own branch.
export async function assertDevicesUsable(
  creator: { tenantId: string; role: string; locationIds: string[] },
  deviceIds: string[],
  preApprovedIds: string[] = [],
): Promise<void> {
  const ids = [...new Set(deviceIds)];
  if (ids.length === 0) return;
  const found = await Device.findAll({
    where: { id: { [Op.in]: ids }, tenantId: creator.tenantId },
    attributes: ["id", "name", "locationId"],
  });
  if (found.length !== ids.length) {
    throw new BadRequestError(
      "One or more selected games don't exist (or were removed). Re-select the games and try again.",
    );
  }
  if (creator.role !== "tenant_super_admin") {
    const approved = new Set(preApprovedIds);
    const bad = found.filter(
      (d: any) =>
        !creator.locationIds.includes(d.locationId) && !approved.has(d.id),
    );
    if (bad.length > 0) {
      throw new BadRequestError(
        `You can only use games from your own branch (not allowed: ${bad
          .map((d: any) => d.name)
          .join(", ")}). Ask the super admin to include other branches' games.`,
      );
    }
  }
}

import Customer from "../db/models/customer";
import Card from "../db/models/card";
import { NotFoundError } from "../utils/errors/app.error";

class CustomerProfileService {
  async getMe(tenantId: string, customerId: string) {
    const customer = await Customer.findOne({
      where: { id: customerId, tenantId },
      include: [Card],
    });
    if (!customer) throw new NotFoundError("Customer not found");

    const card = (customer as any).Cards?.[0];
    const balance = card
      ? Number(card.mainBalance) + Number(card.bonusBalance)
      : 0;

    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      dob: customer.dob,
      isVip: customer.isVip,
      // Maps to the frontend Profile type's "homeBranchId" - same field,
      // different name at the API boundary.
      homeBranchId: customer.locationId,
      balance,
      // avatarUrl / vipTier / vipPoints / vipNextThreshold / referralCode
      // are NOT columns on customers yet - intentionally omitted rather
      // than returned as fake nulls. They're all optional on the frontend
      // Profile type already, so this is a valid response as-is.
    };
  }
}

export default new CustomerProfileService();

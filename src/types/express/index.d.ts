export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        tenantId: string | null;
        role:
          | "platform_admin"
          | "tenant_super_admin"
          | "location_admin"
          | "cashier";
        scopeLevel: "platform" | "tenant" | "location";
        locationIds: string[];
        kioskLocked?: boolean; // NEW
      };
    }
  }
}

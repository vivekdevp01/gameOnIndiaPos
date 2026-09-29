// import bcrypt from "bcryptjs";
// import { userRepository } from "../repositories/user.repository";
// import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
// import {
//   UnauthorizedError,
//   NotFoundError,
//   BadRequestError,
//   ForbiddenError,
// } from "../utils/errors/app.error";
// import Tenant from "../db/models/tenant";
// import Plan from "../db/models/plan";

// interface AuthResult {
//   token: string;
//   user: {
//     id: string;
//     name: string;
//     username: string;
//     role: string;
//     tenantId: string | null;
//     locationIds: string[];
//     is_internal: boolean;
//     plan_features: string[];
//     kioskLocked: boolean; // NEW
//   };
// }

// class AuthService {
//   async login(username: string, password: string): Promise<AuthResult> {
//     const user = await userRepository.findByUsernameWithRole(username);
//     if (!user || !user.isActive) {
//       // Same error for "no such user" and "wrong password" on purpose -
//       // never reveal which one it was, that leaks which usernames exist.
//       throw new UnauthorizedError("Invalid username or password");
//     }

//     const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
//     if (!passwordMatches) {
//       throw new UnauthorizedError("Invalid username or password");
//     }

//     // NEW - the actual gap that let a suspended tenant's staff keep
//     // logging in freely. platform_admin has tenantId: null and skips
//     // this entirely - there's no tenant to check for them.
//     let tenantFeatureInfo: {
//       isInternal: boolean;
//       planFeatures: string[];
//     } | null = null;
//     if (user.tenantId) {
//       const tenant = await Tenant.findByPk(user.tenantId);
//       if (!tenant || tenant.status !== "active") {
//         throw new ForbiddenError(
//           "Your company's account is currently suspended. Contact support to restore access.",
//         );
//       }
//       // NEW - resolved once here (reusing the same tenant row already
//       // fetched for the suspension check above) and returned to the
//       // frontend, so it knows which features this tenant's plan
//       // actually includes without a separate round-trip.
//       const plan = await Plan.findByPk(tenant.plan);
//       tenantFeatureInfo = {
//         isInternal: tenant.isInternal,
//         planFeatures: plan?.features ?? [],
//       };
//     }

//     const role = (user as any).Role;
//     const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

//     const token = signAuthToken({
//       sub: user.id,
//       tenantId: user.tenantId,
//       role: role.name,
//       scopeLevel: role.scopeLevel,
//       locationIds,
//       kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
//     });

//     return {
//       token,
//       user: {
//         id: user.id,
//         name: user.name,
//         username: user.username,
//         role: role.name,
//         tenantId: user.tenantId,
//         locationIds,
//         kioskLocked: user.kioskLocked, // NEW
//         // NEW - lets the frontend gate nav/UI without a separate
//         // round-trip. Both null/empty for platform_admin (no tenant).
//         is_internal: tenantFeatureInfo?.isInternal ?? false,
//         plan_features: tenantFeatureInfo?.planFeatures ?? [],
//       },
//     };
//   }

//   // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
//   // logged-in user's current profile using only the token, no separate
//   // username/password needed.
//   async getCurrentUser(userId: string) {
//     const user = await userRepository.findByIdWithRole(userId);
//     if (!user || !user.isActive) {
//       throw new NotFoundError("User not found");
//     }

//     const role = (user as any).Role;

//     let isInternal = false;
//     let planFeatures: string[] = [];
//     if (user.tenantId) {
//       const tenant = await Tenant.findByPk(user.tenantId);
//       if (tenant) {
//         isInternal = tenant.isInternal;
//         const plan = await Plan.findByPk(tenant.plan);
//         planFeatures = plan?.features ?? [];
//       }
//     }

//     return {
//       id: user.id,
//       name: user.name,
//       username: user.username,
//       role: role.name,
//       tenantId: user.tenantId,
//       is_internal: isInternal,
//       plan_features: planFeatures,
//       kioskLocked: user.kioskLocked, // NEW
//     };
//   }

//   // Every seeded user starts on "ChangeMe123!" - this is what forces
//   // that to actually change, rather than being a suggestion nobody acts on.
//   async changePassword(
//     userId: string,
//     oldPassword: string,
//     newPassword: string,
//   ): Promise<void> {
//     const user = await userRepository.findById(userId);
//     if (!user) {
//       throw new NotFoundError("User not found");
//     }

//     const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
//     if (!matches) {
//       throw new BadRequestError("Current password is incorrect");
//     }

//     if (newPassword.length < 8) {
//       throw new BadRequestError("New password must be at least 8 characters");
//     }

//     user.passwordHash = bcrypt.hashSync(newPassword, 10);
//     await user.save();
//   }

//   // Issues a fresh token from a still-valid one, without re-asking for
//   // username/password - lets a frontend silently extend a session.
//   async refreshToken(oldToken: string): Promise<{ token: string }> {
//     let payload: AuthTokenPayload;
//     try {
//       payload = verifyAuthToken(oldToken);
//     } catch {
//       throw new UnauthorizedError("Invalid or expired token");
//     }

//     const token = signAuthToken({
//       sub: payload.sub,
//       tenantId: payload.tenantId,
//       role: payload.role,
//       scopeLevel: payload.scopeLevel,
//       locationIds: payload.locationIds,
//     });

//     return { token };
//   }

//   private async resolveLocationIds(
//     userId: string,
//     scopeLevel: string,
//   ): Promise<string[]> {
//     if (scopeLevel === "location") {
//       return userRepository.getLocationIds(userId);
//     }
//     return [];
//   }
// }

// export default new AuthService();

import bcrypt from "bcryptjs";
import { userRepository } from "../repositories/user.repository";
import { signAuthToken, verifyAuthToken, AuthTokenPayload } from "../utils/jwt";
import {
  UnauthorizedError,
  NotFoundError,
  BadRequestError,
  ForbiddenError,
} from "../utils/errors/app.error";
import Tenant from "../db/models/tenant";
import Plan from "../db/models/plan";
import loginLogService from "./loginLog.service";

interface AuthResult {
  token: string;
  user: {
    id: string;
    name: string;
    username: string;
    role: string;
    tenantId: string | null;
    locationIds: string[];
    is_internal: boolean;
    plan_features: string[];
    kioskLocked: boolean;
  };
}

class AuthService {
  async login(
    username: string,
    password: string,
    ipAddress: string | null,
    userAgent: string | null,
  ): Promise<AuthResult> {
    const user = await userRepository.findByUsernameWithRole(username);
    if (!user || !user.isActive) {
      // Same error for "no such user" and "wrong password" on purpose -
      // never reveal which one it was, that leaks which usernames exist.
      throw new UnauthorizedError("Invalid username or password");
    }

    const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError("Invalid username or password");
    }

    // NEW - the actual gap that let a suspended tenant's staff keep
    // logging in freely. platform_admin has tenantId: null and skips
    // this entirely - there's no tenant to check for them.
    let tenantFeatureInfo: {
      isInternal: boolean;
      planFeatures: string[];
    } | null = null;
    if (user.tenantId) {
      const tenant = await Tenant.findByPk(user.tenantId);
      if (!tenant || tenant.status !== "active") {
        throw new ForbiddenError(
          "Your company's account is currently suspended. Contact support to restore access.",
        );
      }
      // NEW - resolved once here (reusing the same tenant row already
      // fetched for the suspension check above) and returned to the
      // frontend, so it knows which features this tenant's plan
      // actually includes without a separate round-trip.
      const plan = await Plan.findByPk(tenant.plan);
      tenantFeatureInfo = {
        isInternal: tenant.isInternal,
        planFeatures: plan?.features ?? [],
      };
    }

    const role = (user as any).Role;
    const locationIds = await this.resolveLocationIds(user.id, role.scopeLevel);

    const token = signAuthToken({
      sub: user.id,
      tenantId: user.tenantId,
      role: role.name,
      scopeLevel: role.scopeLevel,
      locationIds,
      kioskLocked: user.kioskLocked, // NEW - only populated for location-scoped roles
    });

    // NEW - records this login for the audit trail (Login/Logout
    // Activity Log). Placed here, after every validation above has
    // already succeeded, so a failed attempt (wrong password,
    // suspended tenant) never gets logged as a "login". Fire-and-
    // forget by design (loginLogService.record() never throws) - a
    // logging hiccup must never block a real login.
    loginLogService.record({
      userId: user.id,
      tenantId: user.tenantId,
      roleName: role.name,
      action: "login",
      ipAddress,
      userAgent,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: role.name,
        tenantId: user.tenantId,
        locationIds,
        kioskLocked: user.kioskLocked, // NEW
        // NEW - lets the frontend gate nav/UI without a separate
        // round-trip. Both null/empty for platform_admin (no tenant).
        is_internal: tenantFeatureInfo?.isInternal ?? false,
        plan_features: tenantFeatureInfo?.planFeatures ?? [],
      },
    };
  }

  // Powers a "GET /auth/me" endpoint - lets the frontend re-fetch the
  // logged-in user's current profile using only the token, no separate
  // username/password needed.
  async getCurrentUser(userId: string) {
    const user = await userRepository.findByIdWithRole(userId);
    if (!user || !user.isActive) {
      throw new NotFoundError("User not found");
    }

    const role = (user as any).Role;

    let isInternal = false;
    let planFeatures: string[] = [];
    if (user.tenantId) {
      const tenant = await Tenant.findByPk(user.tenantId);
      if (tenant) {
        isInternal = tenant.isInternal;
        const plan = await Plan.findByPk(tenant.plan);
        planFeatures = plan?.features ?? [];
      }
    }

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      role: role.name,
      tenantId: user.tenantId,
      is_internal: isInternal,
      plan_features: planFeatures,
      kioskLocked: user.kioskLocked, // NEW
    };
  }

  // Every seeded user starts on "ChangeMe123!" - this is what forces
  // that to actually change, rather than being a suggestion nobody acts on.
  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    const matches = bcrypt.compareSync(oldPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestError("Current password is incorrect");
    }

    if (newPassword.length < 8) {
      throw new BadRequestError("New password must be at least 8 characters");
    }

    user.passwordHash = bcrypt.hashSync(newPassword, 10);
    await user.save();
  }

  // Issues a fresh token from a still-valid one, without re-asking for
  // username/password - lets a frontend silently extend a session.
  async refreshToken(oldToken: string): Promise<{ token: string }> {
    let payload: AuthTokenPayload;
    try {
      payload = verifyAuthToken(oldToken);
    } catch {
      throw new UnauthorizedError("Invalid or expired token");
    }

    const token = signAuthToken({
      sub: payload.sub,
      tenantId: payload.tenantId,
      role: payload.role,
      scopeLevel: payload.scopeLevel,
      locationIds: payload.locationIds,
    });

    return { token };
  }

  // NEW - the actual logout endpoint's backing logic. Tokens are
  // stateless (no server-side session to invalidate), so this doesn't
  // technically "log the user out" - the frontend discards its own
  // token regardless of what happens here. What this genuinely does
  // is record that a logout HAPPENED, so the Login/Logout Activity
  // Log shows a complete login+logout picture instead of logins only.
  async logout(
    userId: string,
    tenantId: string | null,
    roleName: string,
    ipAddress: string | null,
    userAgent: string | null,
  ): Promise<void> {
    await loginLogService.record({
      userId,
      tenantId,
      roleName,
      action: "logout",
      ipAddress,
      userAgent,
    });
  }

  private async resolveLocationIds(
    userId: string,
    scopeLevel: string,
  ): Promise<string[]> {
    if (scopeLevel === "location") {
      return userRepository.getLocationIds(userId);
    }
    return [];
  }
}

export default new AuthService();

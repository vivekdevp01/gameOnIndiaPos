// src/services/counterPin.service.ts
//
// Cashier PIN login on a registered counter:
//   * the counter's login screen lists the cashiers of ITS branch (names only)
//   * the cashier taps their name and types a 6-digit PIN
//   * a PIN works ONLY on a registered counter (every PIN request must carry the
//     counter's signature) - a 6-digit number is far too small to protect a web
//     login, so it is never accepted anywhere else
//   * 5 wrong PINs lock that cashier for 5 / 10 / 20 / 40 / 60 minutes
//   * only an owner / controller / the branch's store manager can set, change or
//     remove a PIN. The password login of the cashier stays untouched.
import { Op } from "sequelize";
import User from "../db/models/user";
import UserPin from "../db/models/userPin";
import UserLocation from "../db/models/userLocation";
import counterSettings from "./counterSettings.service";
import authService from "./auth.service";
import auditLogService from "./auditLog.service";
import loginLogService from "./loginLog.service";
import counterPairing, { Actor } from "./counterPairing.service";
import { userRepository } from "../repositories/user.repository";
import { VerifiedCounter } from "../utils/counterContext";
import { CounterError } from "../utils/counterError";
import * as limiter from "../utils/counterLimiter";
import {
  DUMMY_PIN_HASH,
  hashPin,
  verifyPin,
  weakPinReason,
} from "../utils/counterCrypto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

const MAX_WRONG = 5;
const LOCK_MINUTES = [5, 10, 20, 40, 60];
const BAD_LOGIN = "That name or PIN is not correct.";

function lockMsg(until: Date): string {
  const min = Math.max(1, Math.ceil((until.getTime() - Date.now()) / 60_000));
  return `Too many wrong PINs. Try again in ${min} minute${min === 1 ? "" : "s"}, or ask your manager.`;
}

class CounterPinService {
  // ---- the login screen of a counter ------------------------------------------

  async loginList(counter: VerifiedCounter) {
    const links = await UserLocation.findAll({
      where: { locationId: counter.locationId },
      attributes: ["userId"],
    });
    const ids = links.map((l) => l.userId);
    if (ids.length === 0) return [];
    const users = await User.findAll({
      where: {
        id: { [Op.in]: ids },
        tenantId: counter.tenantId,
        isActive: true,
        kioskLocked: false,
      },
      attributes: ["id", "name"],
      include: [{ association: "Role", attributes: ["name"], required: true }],
    } as any);
    const cashiers = users.filter((u: any) => u.Role?.name === "cashier");
    const pins = cashiers.length
      ? await UserPin.findAll({
          where: { userId: cashiers.map((u) => u.id) },
          attributes: ["userId"],
        })
      : [];
    const has = new Set(pins.map((p) => p.userId));
    return cashiers
      .map((u) => ({ id: u.id, name: u.name, hasPin: has.has(u.id) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async loginWithPin(
    counter: VerifiedCounter,
    userId: unknown,
    pin: unknown,
    ip: string | null,
    ua: string | null,
  ) {
    const rl = await limiter.hit(`pin:counter:${counter.id}`, 40, 600);
    if (!rl.ok)
      throw new CounterError(
        429,
        "RATE_LIMIT",
        "Too many tries on this computer. Please wait a few minutes.",
      );

    const uid = String(userId ?? "");
    const code = String(pin ?? "");
    const pol = await counterSettings.policy(counter.tenantId);
    void pol;
    const user = /^[0-9a-f-]{36}$/i.test(uid)
      ? await userRepository.findByIdWithRole(uid)
      : null;
    const role = (user as any)?.Role;
    let allowed =
      !!user &&
      !!role &&
      user.isActive &&
      role.name === "cashier" &&
      !user.kioskLocked &&
      user.tenantId === counter.tenantId;
    if (allowed) {
      const link = await UserLocation.count({
        where: { userId: uid, locationId: counter.locationId },
      });
      allowed = link > 0;
    }
    const row = allowed ? await UserPin.findByPk(uid) : null;

    if (!allowed || !row) {
      await verifyPin(uid || "x", code || "000000", DUMMY_PIN_HASH).catch(
        () => false,
      ); // same time taken
      if (user) {
        loginLogService.record({
          userId: user.id,
          tenantId: user.tenantId,
          roleName: role?.name ?? "cashier",
          action: "login_failed",
          reason: "wrong_pin",
          ipAddress: ip,
          userAgent: ua,
        });
      }
      throw new CounterError(401, "PIN_INVALID", BAD_LOGIN);
    }

    if (row.lockedUntil && row.lockedUntil.getTime() > Date.now()) {
      throw new CounterError(429, "PIN_LOCKED", lockMsg(row.lockedUntil));
    }

    const ok =
      /^\d{6}$/.test(code) && (await verifyPin(uid, code, row.pinHash));
    if (!ok) {
      const failed = row.failedCount + 1;
      if (failed >= MAX_WRONG) {
        const level = row.lockLevel + 1;
        const mins = LOCK_MINUTES[Math.min(level - 1, LOCK_MINUTES.length - 1)];
        const until = new Date(Date.now() + mins * 60_000);
        await row.update({
          failedCount: 0,
          lockLevel: level,
          lockedUntil: until,
        });
        loginLogService.record({
          userId: uid,
          tenantId: user!.tenantId,
          roleName: "cashier",
          action: "login_failed",
          reason: "pin_locked",
          ipAddress: ip,
          userAgent: ua,
        });
        throw new CounterError(429, "PIN_LOCKED", lockMsg(until));
      }
      await row.update({ failedCount: failed });
      loginLogService.record({
        userId: uid,
        tenantId: user!.tenantId,
        roleName: "cashier",
        action: "login_failed",
        reason: "wrong_pin",
        ipAddress: ip,
        userAgent: ua,
      });
      throw new CounterError(401, "PIN_INVALID", BAD_LOGIN);
    }

    await row.update({
      failedCount: 0,
      lockLevel: 0,
      lockedUntil: null,
      lastUsedAt: new Date(),
    });
    // Same finishing steps as every other sign-in (tenant still active, session,
    // login log). The counter proof of THIS request is what makes it a
    // registered-counter session.
    return authService.completeTwoFactorLogin(uid, ip, ua);
  }

  // ---- the manager's side --------------------------------------------------------

  private async loadCashier(actor: Actor, userId: string) {
    if (!/^[0-9a-f-]{36}$/i.test(String(userId)))
      throw new NotFoundError("Staff member not found");
    const target = await userRepository.findByIdWithRole(userId);
    const role = (target as any)?.Role;
    if (!target || !role) throw new NotFoundError("Staff member not found");
    if (actor.role !== "platform_admin" && target.tenantId !== actor.tenantId) {
      throw new NotFoundError("Staff member not found");
    }
    if (role.name !== "cashier")
      throw new BadRequestError("A PIN is only for cashiers.");
    if (target.kioskLocked)
      throw new BadRequestError(
        "A soft-play display account does not use a PIN.",
      );
    if (actor.role !== "platform_admin" && actor.scopeLevel !== "tenant") {
      const theirs = await userRepository.getLocationIds(target.id);
      if (!theirs.some((l) => actor.locationIds.includes(l))) {
        throw new ForbiddenError("This cashier belongs to another branch.");
      }
    }
    return target;
  }

  async setPin(actor: Actor, userId: string, pin: unknown, ip: string | null) {
    const target = await this.loadCashier(actor, userId);
    const p = String(pin ?? "");
    const weak = weakPinReason(p);
    if (weak) throw new BadRequestError(weak);
    const hash = await hashPin(target.id, p);
    const existed = await UserPin.findByPk(target.id);
    await UserPin.upsert({
      userId: target.id,
      pinHash: hash,
      setBy: actor.id,
      setAt: new Date(),
      failedCount: 0,
      lockLevel: 0,
      lockedUntil: null,
      lastUsedAt: existed?.lastUsedAt ?? null,
    } as any);
    await auditLogService.log({
      tenantId: target.tenantId as string,
      actorId: actor.id,
      actorName: actor.name ?? null,
      actorRole: actor.role,
      action: "update",
      entityType: "cashier_pin",
      entityId: target.id,
      summary: `${existed ? "Changed" : "Set"} the PIN of ${target.name}`,
      meta: { targetName: target.name },
      ipAddress: ip,
    });
    return { userId: target.id, hasPin: true };
  }

  async clearPin(actor: Actor, userId: string, ip: string | null) {
    const target = await this.loadCashier(actor, userId);
    const n = await UserPin.destroy({ where: { userId: target.id } });
    if (n > 0) {
      await auditLogService.log({
        tenantId: target.tenantId as string,
        actorId: actor.id,
        actorName: actor.name ?? null,
        actorRole: actor.role,
        action: "update",
        entityType: "cashier_pin",
        entityId: target.id,
        summary: `Removed the PIN of ${target.name}`,
        meta: { targetName: target.name },
        ipAddress: ip,
      });
    }
    return { userId: target.id, hasPin: false };
  }

  // Unlock after the wrong-PIN lock (the manager may do it before the wait ends).
  async unlock(actor: Actor, userId: string) {
    const target = await this.loadCashier(actor, userId);
    await UserPin.update(
      { failedCount: 0, lockLevel: 0, lockedUntil: null },
      { where: { userId: target.id } },
    );
    return { userId: target.id, locked: false };
  }

  // Cashiers of a branch with their PIN state, for the manager's screen.
  async listCashiers(
    actor: Actor,
    locationId: unknown,
    tenantIdParam: unknown,
  ) {
    const tenantId = counterPairing.resolveTenant(actor, tenantIdParam);
    const allowed = await counterPairing.allowedLocations(actor, tenantId);
    const loc = String(locationId ?? "");
    if (!allowed.some((l) => l.id === loc))
      throw new ForbiddenError("You cannot see that branch.");
    const links = await UserLocation.findAll({
      where: { locationId: loc },
      attributes: ["userId"],
    });
    const ids = links.map((l) => l.userId);
    if (ids.length === 0) return [];
    const users = await User.findAll({
      where: {
        id: { [Op.in]: ids },
        tenantId,
        isActive: true,
        kioskLocked: false,
      },
      attributes: ["id", "name", "username"],
      include: [{ association: "Role", attributes: ["name"], required: true }],
    } as any);
    const cashiers = users.filter((u: any) => u.Role?.name === "cashier");
    const pins = cashiers.length
      ? await UserPin.findAll({ where: { userId: cashiers.map((u) => u.id) } })
      : [];
    const byUser = new Map(pins.map((p) => [p.userId, p]));
    return cashiers
      .map((u) => {
        const p = byUser.get(u.id);
        const locked = !!p?.lockedUntil && p.lockedUntil.getTime() > Date.now();
        return {
          id: u.id,
          name: u.name,
          username: u.username,
          hasPin: !!p,
          setAt: p?.setAt ?? null,
          locked,
          lockedUntil: locked ? p!.lockedUntil : null,
          lastUsedAt: p?.lastUsedAt ?? null,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }
}

export default new CounterPinService();

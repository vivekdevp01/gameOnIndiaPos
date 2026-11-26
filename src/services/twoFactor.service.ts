// src/services/twoFactor.service.ts
//
// Phase 3 - two-step verification (TOTP authenticator app).
//
// WHO needs it
//   platform_admin      always (cannot be switched off by anyone)
//   tenant_super_admin  optional; the owner can turn it on for themselves, or
//                       platform support can switch it on / off
//   location_admin     optional; the company owner (or platform support) can
//   (controller/manager) switch it on / off per person
//   cashier / kiosk     never (shared front-desk logins)
//
// ON / OFF is only "is a code asked at sign-in". Switching OFF keeps the
// linked authenticator (paused): switching ON again just works with the SAME
// app, no new QR. "Reset" is the lost-phone action: it removes the
// authenticator so the person links a new one at next sign-in.
//
// Safety valves: env TWOFA=off switches the whole feature off (nobody is asked
// anything); TWOFA_PLATFORM=off drops only the platform-admin requirement.
import { randomUUID } from "crypto";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import bcrypt from "bcryptjs";
import User from "../db/models/user";
import Role from "../db/models/role";
import sequelize from "../db/models/sequelize";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
} from "../utils/errors/app.error";
import {
  challengeSigningKey,
  generateSecret,
  hashRecoveryCode,
  hashTrustToken,
  looksLikeRecoveryCode,
  newRecoveryCode,
  newTrustToken,
  openSecret,
  otpauthUrl,
  sealSecret,
  verifyTotp,
} from "../utils/totp";
import { describeDevice } from "../utils/sessionPolicy";

const ISSUER = process.env.TWOFA_ISSUER || "GameOn POS";
const CHALLENGE_TTL = "5m";
const SETUP_TTL = "15m";
const RECOVERY_CODE_COUNT = 8;
const MAX_TRUSTED_DEVICES = 10;
const LOCK_AFTER_FAILS = 5;

export type TwoFactorPurpose = "challenge" | "setup";

function lockMinutes(fails: number): number {
  // 5th wrong code: 5 min, then 10, 20, 40, never more than 60.
  const n = Math.max(0, fails - LOCK_AFTER_FAILS);
  return Math.min(60, 5 * 2 ** n);
}

function whenText(until: Date): string {
  const mins = Math.max(1, Math.ceil((until.getTime() - Date.now()) / 60000));
  return mins === 1 ? "1 minute" : `${mins} minutes`;
}

export interface TwoFactorStatus {
  supported: boolean; // false: feature off, or this login type cannot use it
  linked: boolean; // an authenticator is linked
  required: boolean; // a code is asked at sign-in right now
  requiredBy: "role" | "self" | "owner" | "platform" | null;
  mandatory: boolean; // required by role (platform admin) - cannot be turned off
  canDisable: boolean; // the person may remove it themselves
  recoveryCodesLeft: number;
  trustedDevices: number;
  trustDays: number;
  lockedUntil: string | null;
}

class TwoFactorService {
  // ---- policy -------------------------------------------------------------

  enabled(): boolean {
    return String(process.env.TWOFA || "").toLowerCase() !== "off";
  }

  platformEnforced(): boolean {
    return (
      this.enabled() &&
      String(process.env.TWOFA_PLATFORM || "").toLowerCase() !== "off"
    );
  }

  // Can this kind of login use 2-step at all?
  eligible(roleName: string, kioskLocked?: boolean): boolean {
    if (!this.enabled()) return false;
    if (kioskLocked) return false;
    if (roleName === "cashier") return false;
    return true;
  }

  isLinked(user: User): boolean {
    return !!user.twofaSecret && !!user.twofaConfirmedAt;
  }

  // Is a code asked at sign-in for this person right now?
  requiredFor(user: User, roleName: string): boolean {
    if (!this.eligible(roleName, user.kioskLocked)) return false;
    if (roleName === "platform_admin") return this.platformEnforced();
    return !!user.twofaRequired;
  }

  trustDaysFor(roleName: string): number {
    const raw =
      roleName === "platform_admin"
        ? process.env.TWOFA_TRUST_DAYS_PLATFORM
        : process.env.TWOFA_TRUST_DAYS;
    const fallback = roleName === "platform_admin" ? 7 : 30;
    if (raw === undefined || raw === "") return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
  }

  // ---- short-lived tokens (never usable as a login token) ------------------

  signToken(purpose: TwoFactorPurpose, user: User): string {
    return jwt.sign(
      { sub: user.id, tv: user.tokenVersion ?? 0, p: purpose },
      challengeSigningKey(),
      {
        expiresIn: purpose === "challenge" ? CHALLENGE_TTL : SETUP_TTL,
        audience: `2fa-${purpose}`,
      },
    );
  }

  // Returns the user the token was issued for, or throws a friendly 401.
  async userFromToken(token: string, purpose: TwoFactorPurpose): Promise<User> {
    let payload: any;
    try {
      payload = jwt.verify(String(token || ""), challengeSigningKey(), {
        audience: `2fa-${purpose}`,
      });
    } catch {
      throw new UnauthorizedError(
        "This step has expired. Please sign in again.",
      );
    }
    const user = await User.findByPk(payload.sub, {
      include: [{ model: Role }],
    });
    if (
      !user ||
      !user.isActive ||
      (payload.tv ?? 0) !== (user.tokenVersion ?? 0)
    ) {
      throw new UnauthorizedError(
        "This step has expired. Please sign in again.",
      );
    }
    return user;
  }

  // ---- login gate ---------------------------------------------------------

  // Called by AuthService.login AFTER the password was accepted. Returns
  //   null                       -> carry on and sign in
  //   { twoFactorRequired }      -> the app must ask for a code
  //   { twoFactorSetupRequired } -> required but not linked yet: link now
  async gateLogin(params: {
    user: User;
    roleName: string;
    trustedDevice?: string | null;
  }): Promise<null | {
    twoFactorRequired?: true;
    twoFactorSetupRequired?: true;
    challengeToken?: string;
    setupToken?: string;
    trustDays: number;
  }> {
    const { user, roleName } = params;
    if (!this.requiredFor(user, roleName)) return null;
    const trustDays = this.trustDaysFor(roleName);

    if (!this.isLinked(user)) {
      return {
        twoFactorSetupRequired: true,
        setupToken: this.signToken("setup", user),
        trustDays,
      };
    }
    if (
      trustDays > 0 &&
      params.trustedDevice &&
      (await this.useTrustedDevice(user.id, params.trustedDevice))
    ) {
      return null;
    }
    return {
      twoFactorRequired: true,
      challengeToken: this.signToken("challenge", user),
      trustDays,
    };
  }

  // ---- checking a code (login, disable, regenerate) -------------------------

  // Accepts a 6-digit authenticator code OR a recovery code. Throws on a wrong
  // code / lock. Returns how it was proved.
  async checkCode(
    user: User,
    code: string,
    opts: { allowRecovery?: boolean } = {},
  ): Promise<{ method: "totp" | "recovery"; recoveryLeft: number | null }> {
    if (user.twofaLockedUntil && user.twofaLockedUntil.getTime() > Date.now()) {
      throw new TooManyRequestsError(
        `Too many wrong codes. Try again in ${whenText(user.twofaLockedUntil)}.`,
      );
    }
    const raw = String(code || "").trim();
    if (!raw) throw new BadRequestError("Enter the 6-digit code.");

    const secret = openSecret(user.twofaSecret);
    if (!secret) {
      throw new BadRequestError(
        "This account's authenticator needs to be reset. Please contact your administrator.",
      );
    }

    // 1) authenticator code
    const digits = raw.replace(/\s/g, "");
    if (/^\d{6}$/.test(digits)) {
      const step = verifyTotp(secret, digits, {
        lastStep:
          user.twofaLastStep === null || user.twofaLastStep === undefined
            ? null
            : Number(user.twofaLastStep),
      });
      if (step !== null) {
        // Atomic replay guard: only one request can move last_step forward.
        const [moved] = await User.update(
          { twofaLastStep: step, twofaFailedCount: 0, twofaLockedUntil: null },
          {
            where: {
              id: user.id,
              [Op.or]: [
                { twofaLastStep: null },
                { twofaLastStep: { [Op.lt]: step } },
              ],
            },
          },
        );
        if (moved === 1) {
          return { method: "totp", recoveryLeft: null };
        }
      }
    } else if (opts.allowRecovery !== false && looksLikeRecoveryCode(raw)) {
      // 2) recovery code (one use)
      const [, meta] = (await sequelize.query(
        `UPDATE user_recovery_codes SET used_at = NOW()
          WHERE user_id = :uid AND code_hash = :h AND used_at IS NULL`,
        { replacements: { uid: user.id, h: hashRecoveryCode(raw) } },
      )) as any;
      if (Number(meta?.affectedRows ?? meta ?? 0) === 1) {
        await User.update(
          { twofaFailedCount: 0, twofaLockedUntil: null },
          { where: { id: user.id } },
        );
        return {
          method: "recovery",
          recoveryLeft: await this.recoveryCodesLeft(user.id),
        };
      }
    }

    // wrong
    const fails = (user.twofaFailedCount ?? 0) + 1;
    const lockUntil =
      fails >= LOCK_AFTER_FAILS
        ? new Date(Date.now() + lockMinutes(fails) * 60000)
        : null;
    await User.update(
      { twofaFailedCount: fails, twofaLockedUntil: lockUntil },
      { where: { id: user.id } },
    );
    if (lockUntil) {
      throw new TooManyRequestsError(
        `Too many wrong codes. Try again in ${whenText(lockUntil)}.`,
      );
    }
    throw new UnauthorizedError("That code is not correct. Please try again.");
  }

  // ---- linking an authenticator ---------------------------------------------

  private async qrFor(url: string): Promise<string | null> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const QR = require("qrcode");
      return await QR.toDataURL(url, { margin: 1, width: 220 });
    } catch {
      return null; // the app still shows the secret to type in by hand
    }
  }

  // Makes a fresh pending secret (not active until confirmed).
  async beginEnroll(user: User) {
    if (this.isLinked(user)) {
      throw new BadRequestError("An authenticator is already linked.");
    }
    const secret = generateSecret();
    await User.update(
      {
        twofaSecret: sealSecret(secret),
        twofaConfirmedAt: null,
        twofaLastStep: null,
      },
      { where: { id: user.id } },
    );
    const url = otpauthUrl({
      secret,
      account: user.username,
      issuer: ISSUER,
    });
    return {
      secret: secret.match(/.{1,4}/g)!.join(" "),
      otpauthUrl: url,
      qrDataUrl: await this.qrFor(url),
    };
  }

  // Confirms the pending secret with a first code. Returns recovery codes
  // (shown once).
  async confirmEnroll(user: User, code: string): Promise<string[]> {
    if (this.isLinked(user)) {
      throw new BadRequestError("An authenticator is already linked.");
    }
    const secret = openSecret(user.twofaSecret);
    if (!secret) {
      throw new BadRequestError(
        "Start again: scan the code first, then enter the 6-digit number.",
      );
    }
    const step = verifyTotp(secret, code);
    if (step === null) {
      throw new UnauthorizedError(
        "That code is not correct. Check the time on your phone and try again.",
      );
    }
    await User.update(
      {
        twofaConfirmedAt: new Date(),
        twofaLastStep: step,
        twofaFailedCount: 0,
        twofaLockedUntil: null,
      },
      { where: { id: user.id } },
    );
    return this.regenerateRecoveryCodes(user.id);
  }

  // ---- change my phone ----------------------------------------------------------

  // Step 1. Proof = password + a CURRENT code (authenticator code, or a
  // recovery code if the old phone is gone). Makes a NEW secret and parks it
  // as "pending": the old phone keeps working until step 2 succeeds, so
  // quitting half-way can never lock anybody out.
  async beginReplace(user: User, password: string, code: string) {
    if (!this.isLinked(user)) {
      throw new BadRequestError("Link an authenticator first.");
    }
    if (!(await bcrypt.compare(String(password || ""), user.passwordHash))) {
      throw new UnauthorizedError("Password is not correct.");
    }
    await this.checkCode(user, code); // wrong code / lock -> throws
    const secret = generateSecret();
    await User.update(
      { twofaPendingSecret: sealSecret(secret) },
      { where: { id: user.id } },
    );
    const url = otpauthUrl({ secret, account: user.username, issuer: ISSUER });
    return {
      secret: secret.match(/.{1,4}/g)!.join(" "),
      otpauthUrl: url,
      qrDataUrl: await this.qrFor(url),
    };
  }

  // Step 2. The first code from the NEW phone makes it the active one. The old
  // phone, every old recovery code and every remembered device stop working.
  async confirmReplace(user: User, code: string): Promise<string[]> {
    const pending = openSecret(user.twofaPendingSecret);
    if (!pending) {
      throw new BadRequestError(
        "Start again: enter your password and current code first.",
      );
    }
    const step = verifyTotp(pending, code);
    if (step === null) {
      throw new UnauthorizedError(
        "That code is not correct. Check the time on your phone and try again.",
      );
    }
    await User.update(
      {
        twofaSecret: user.twofaPendingSecret,
        twofaPendingSecret: null,
        twofaConfirmedAt: new Date(),
        twofaLastStep: step,
        twofaFailedCount: 0,
        twofaLockedUntil: null,
      },
      { where: { id: user.id } },
    );
    await this.revokeAllTrustedDevices(user.id);
    return this.regenerateRecoveryCodes(user.id);
  }

  // ---- recovery codes ---------------------------------------------------------

  async regenerateRecoveryCodes(userId: string): Promise<string[]> {
    const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
      newRecoveryCode(),
    );
    await sequelize.query(
      `DELETE FROM user_recovery_codes WHERE user_id = :u`,
      {
        replacements: { u: userId },
      },
    );
    for (const c of codes) {
      await sequelize.query(
        `INSERT INTO user_recovery_codes (id, user_id, code_hash) VALUES (:id, :u, :h)`,
        {
          replacements: { id: randomUUID(), u: userId, h: hashRecoveryCode(c) },
        },
      );
    }
    return codes;
  }

  async recoveryCodesLeft(userId: string): Promise<number> {
    const [rows] = (await sequelize.query(
      `SELECT COUNT(*) AS c FROM user_recovery_codes WHERE user_id = :u AND used_at IS NULL`,
      { replacements: { u: userId } },
    )) as any;
    return Number(rows[0]?.c ?? 0);
  }

  // ---- trusted devices --------------------------------------------------------

  async createTrustedDevice(
    user: User,
    roleName: string,
    ip: string | null,
    userAgent: string | null,
  ): Promise<{ token: string; expiresAt: Date; days: number } | null> {
    const days = this.trustDaysFor(roleName);
    if (days <= 0) return null;
    const token = newTrustToken();
    const expiresAt = new Date(Date.now() + days * 86400_000);
    await sequelize.query(
      `INSERT INTO user_trusted_devices (id, user_id, token_hash, label, ip_address, expires_at)
       VALUES (:id, :u, :h, :label, :ip, :exp)`,
      {
        replacements: {
          id: randomUUID(),
          u: user.id,
          h: hashTrustToken(token),
          label: describeDevice(userAgent).label.slice(0, 120),
          ip: ip ? ip.slice(0, 64) : null,
          exp: expiresAt,
        },
      },
    );
    // keep only the newest MAX_TRUSTED_DEVICES
    await sequelize.query(
      `UPDATE user_trusted_devices SET revoked_at = NOW()
        WHERE user_id = :u AND revoked_at IS NULL AND id NOT IN (
          SELECT id FROM (
            SELECT id FROM user_trusted_devices
             WHERE user_id = :u AND revoked_at IS NULL
             ORDER BY created_at DESC LIMIT ${MAX_TRUSTED_DEVICES}
          ) t
        )`,
      { replacements: { u: user.id } },
    );
    return { token, expiresAt, days };
  }

  private async useTrustedDevice(
    userId: string,
    token: string,
  ): Promise<boolean> {
    const [rows] = (await sequelize.query(
      `SELECT id FROM user_trusted_devices
        WHERE user_id = :u AND token_hash = :h AND revoked_at IS NULL AND expires_at > NOW()
        LIMIT 1`,
      { replacements: { u: userId, h: hashTrustToken(String(token)) } },
    )) as any;
    if (!rows.length) return false;
    await sequelize.query(
      `UPDATE user_trusted_devices SET last_used_at = NOW() WHERE id = :id`,
      { replacements: { id: rows[0].id } },
    );
    return true;
  }

  async listTrustedDevices(userId: string) {
    const [rows] = (await sequelize.query(
      `SELECT id, label, ip_address AS ipAddress, created_at AS createdAt,
              last_used_at AS lastUsedAt, expires_at AS expiresAt
         FROM user_trusted_devices
        WHERE user_id = :u AND revoked_at IS NULL AND expires_at > NOW()
        ORDER BY last_used_at DESC`,
      { replacements: { u: userId } },
    )) as any;
    return rows as Array<{
      id: string;
      label: string | null;
      ipAddress: string | null;
      createdAt: Date;
      lastUsedAt: Date;
      expiresAt: Date;
    }>;
  }

  async revokeTrustedDevice(userId: string, id: string): Promise<boolean> {
    const [, meta] = (await sequelize.query(
      `UPDATE user_trusted_devices SET revoked_at = NOW()
        WHERE id = :id AND user_id = :u AND revoked_at IS NULL`,
      { replacements: { id, u: userId } },
    )) as any;
    return Number(meta?.affectedRows ?? meta ?? 0) > 0;
  }

  async revokeAllTrustedDevices(userId: string): Promise<void> {
    await sequelize.query(
      `UPDATE user_trusted_devices SET revoked_at = NOW()
        WHERE user_id = :u AND revoked_at IS NULL`,
      { replacements: { u: userId } },
    );
  }

  // Rows of a deleted user (no foreign keys, see the migration).
  async purgeUser(userId: string): Promise<void> {
    for (const t of ["user_recovery_codes", "user_trusted_devices"]) {
      await sequelize
        .query(`DELETE FROM ${t} WHERE user_id = :u`, {
          replacements: { u: userId },
        })
        .catch((e) => console.error(`[2fa] could not purge ${t}:`, e));
    }
  }

  // ---- status -------------------------------------------------------------------

  async status(user: User, roleName: string): Promise<TwoFactorStatus> {
    const supported = this.eligible(roleName, user.kioskLocked);
    const linked = this.isLinked(user);
    const mandatory = roleName === "platform_admin" && this.platformEnforced();
    const required = this.requiredFor(user, roleName);
    const by = mandatory
      ? "role"
      : required
        ? ((user.twofaRequiredBy as any) ?? "self")
        : null;
    return {
      supported,
      linked: supported && linked,
      required,
      requiredBy: by,
      mandatory,
      canDisable:
        supported && !mandatory && required && (by === "self" || by === null),
      recoveryCodesLeft: linked ? await this.recoveryCodesLeft(user.id) : 0,
      trustedDevices: linked
        ? (await this.listTrustedDevices(user.id)).length
        : 0,
      trustDays: this.trustDaysFor(roleName),
      lockedUntil:
        user.twofaLockedUntil && user.twofaLockedUntil.getTime() > Date.now()
          ? user.twofaLockedUntil.toISOString()
          : null,
    };
  }

  // ---- self service -----------------------------------------------------------------

  // Turn the code requirement back on for someone whose authenticator is still
  // linked (it was paused). Needs a valid code, so a stolen session cannot do it
  // for someone else's phone.
  async enableSelf(user: User, code: string): Promise<void> {
    if (!this.isLinked(user)) {
      throw new BadRequestError("Link an authenticator first.");
    }
    await this.checkCode(user, code, { allowRecovery: false });
    await User.update(
      { twofaRequired: true, twofaRequiredBy: "self" },
      { where: { id: user.id } },
    );
  }

  // Remove the authenticator for good (needs the password AND a code).
  async disableSelf(
    user: User,
    roleName: string,
    password: string,
    code: string,
  ) {
    const st = await this.status(user, roleName);
    if (st.mandatory) {
      throw new ForbiddenError(
        "Two-step verification is required for this account.",
      );
    }
    if (st.required && !st.canDisable) {
      throw new ForbiddenError(
        "Two-step verification was switched on by your administrator. Ask them to switch it off.",
      );
    }
    if (!(await bcrypt.compare(String(password || ""), user.passwordHash))) {
      throw new UnauthorizedError("Password is not correct.");
    }
    if (this.isLinked(user)) await this.checkCode(user, code);
    await this.wipe(user.id);
  }

  // The authenticator + every recovery code + every trusted device, gone.
  async wipe(userId: string): Promise<void> {
    await User.update(
      {
        twofaSecret: null,
        twofaPendingSecret: null,
        twofaConfirmedAt: null,
        twofaRequired: false,
        twofaRequiredBy: null,
        twofaLastStep: null,
        twofaFailedCount: 0,
        twofaLockedUntil: null,
      },
      { where: { id: userId } },
    );
    await sequelize.query(
      `DELETE FROM user_recovery_codes WHERE user_id = :u`,
      {
        replacements: { u: userId },
      },
    );
    await this.revokeAllTrustedDevices(userId);
  }

  // ---- admin actions --------------------------------------------------------------------

  // Who may change this person's 2-step? Platform admin: anyone except another
  // platform admin's requirement (always on). Company owner: the controllers /
  // managers of their own company only.
  assertCanManage(
    actor: { id: string; role: string; tenantId: string | null },
    target: {
      id: string;
      tenantId: string | null;
      roleName: string;
      kioskLocked?: boolean;
    },
    action: "toggle" | "reset",
  ) {
    if (!this.enabled()) {
      throw new BadRequestError(
        "Two-step verification is switched off for now.",
      );
    }
    if (target.roleName === "cashier" || target.kioskLocked) {
      throw new BadRequestError(
        "Front-desk and kiosk logins do not use two-step verification.",
      );
    }
    if (target.roleName === "platform_admin") {
      if (action === "toggle") {
        throw new BadRequestError(
          "Platform admin accounts always need two-step verification.",
        );
      }
      if (actor.role !== "platform_admin" || actor.id === target.id) {
        throw new ForbiddenError(
          "Another platform admin must reset this account.",
        );
      }
      return;
    }
    if (actor.role === "platform_admin") return;
    if (
      actor.role === "tenant_super_admin" &&
      target.tenantId === actor.tenantId &&
      target.id !== actor.id &&
      target.roleName !== "tenant_super_admin"
    ) {
      return; // the controllers / store managers of their own company
    }
    throw new NotFoundError("User not found");
  }

  async setRequired(
    actor: { id: string; role: string; tenantId: string | null },
    user: User,
    roleName: string,
    required: boolean,
  ): Promise<void> {
    this.assertCanManage(
      actor,
      {
        id: user.id,
        tenantId: user.tenantId,
        roleName,
        kioskLocked: user.kioskLocked,
      },
      "toggle",
    );
    const by = actor.role === "platform_admin" ? "platform" : "owner";
    if (!required) {
      if (
        user.twofaRequiredBy === "platform" &&
        actor.role !== "platform_admin"
      ) {
        throw new ForbiddenError(
          "This was switched on by platform support. Ask them to switch it off.",
        );
      }
      // Paused: the authenticator stays linked.
      await User.update(
        { twofaRequired: false, twofaRequiredBy: null },
        { where: { id: user.id } },
      );
      await this.revokeAllTrustedDevices(user.id);
      return;
    }
    await User.update(
      { twofaRequired: true, twofaRequiredBy: by },
      { where: { id: user.id } },
    );
    await this.revokeAllTrustedDevices(user.id);
  }

  async resetFor(
    actor: { id: string; role: string; tenantId: string | null },
    user: User,
    roleName: string,
  ): Promise<void> {
    this.assertCanManage(
      actor,
      {
        id: user.id,
        tenantId: user.tenantId,
        roleName,
        kioskLocked: user.kioskLocked,
      },
      "reset",
    );
    // Keep the requirement itself (so the next sign-in links a new phone);
    // only remove what was linked.
    const keepRequired = !!user.twofaRequired;
    const keepBy = user.twofaRequiredBy;
    await this.wipe(user.id);
    if (keepRequired) {
      await User.update(
        { twofaRequired: true, twofaRequiredBy: keepBy },
        { where: { id: user.id } },
      );
    }
  }

  async statusForUsers(userIds: string[]) {
    if (!userIds.length) return [];
    const users = await User.findAll({
      where: { id: userIds },
      include: [{ model: Role, attributes: ["name"] }],
      attributes: [
        "id",
        "tenantId",
        "kioskLocked",
        "twofaSecret",
        "twofaConfirmedAt",
        "twofaRequired",
        "twofaRequiredBy",
      ],
    });
    return users.map((u) => {
      const roleName = (u as any).Role?.name as string;
      const supported = this.eligible(roleName, u.kioskLocked);
      return {
        userId: u.id,
        tenantId: u.tenantId,
        role: roleName,
        supported,
        linked: supported && this.isLinked(u),
        required: this.requiredFor(u, roleName),
        requiredBy:
          roleName === "platform_admin"
            ? "role"
            : u.twofaRequired
              ? (u.twofaRequiredBy ?? "self")
              : null,
      };
    });
  }
}

export default new TwoFactorService();

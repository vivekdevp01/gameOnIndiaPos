// // src/services/counterGuard.service.ts
// //
// // The "is this a registered counter?" checks, in three places:
// //
// //   1. verifyRequest()/middleware  - runs on EVERY request. A request from the
// //      desktop app carries X-Counter-* headers: the counter's id, a timestamp,
// //      a one-time nonce and a signature made with the computer's private key.
// //      Requests without those headers cost nothing and behave as before.
// //   2. gateLogin()                 - called while a sign-in is being finished.
// //      Decides (by the company's mode) whether THIS computer may sign THIS
// //      person in, and whether the session counts as a desktop session.
// //   3. enforceOnRequest()          - called by authenticate() for every signed
// //      in request. A session opened on a counter only works with that counter's
// //      signature, so a copied token is useless on any other computer.
// //
// // Nothing here does anything while the company is "off" or while the global
// // switch DEVICE_MAPPING=off is set.
// import { NextFunction, Request, Response } from "express";
// import { Op } from "sequelize";
// import Counter from "../db/models/counter";
// import SessionCounter from "../db/models/sessionCounter";
// import UserSession from "../db/models/userSession";
// import counterSettings from "./counterSettings.service";
// import userSessionService from "./userSession.service";
// import { CounterError } from "../utils/counterError";
// import {
//   canonicalRequest,
//   tokenHash,
//   verifySignature,
// } from "../utils/counterCrypto";
// import * as limiter from "../utils/counterLimiter";
// import {
//   VerifiedCounter,
//   currentCounter,
//   isActivationOnly,
//   runWithCounter,
// } from "../utils/counterContext";

// const UUID_RE =
//   /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// const NONCE_RE = /^[A-Za-z0-9_-]{16,64}$/;
// const MAX_SKEW_MS = 60_000;
// const COUNTER_CACHE_MS = 5_000; // a revoke is felt within this on other instances
// const TOUCH_EVERY_MS = 60_000;

// const counterCache = new Map<string, { at: number; row: Counter | null }>();
// const lastTouch = new Map<string, number>();

// function bearer(req: Request): string | null {
//   const h = req.get("authorization");
//   return h && h.startsWith("Bearer ") ? h.slice(7) : null;
// }

// class CounterGuardService {
//   async getCounter(id: string): Promise<Counter | null> {
//     const hit = counterCache.get(id);
//     if (hit && Date.now() - hit.at < COUNTER_CACHE_MS) return hit.row;
//     const row = await Counter.findByPk(id);
//     if (counterCache.size > 5000) counterCache.clear();
//     counterCache.set(id, { at: Date.now(), row });
//     return row;
//   }

//   dropCache(id: string) {
//     counterCache.delete(id);
//   }

//   // Returns the verified counter, or undefined when the request carries no
//   // (usable) counter proof. Throws CounterError for a proof that is present
//   // but wrong, replayed, expired or from a removed computer.
//   async verifyRequest(req: Request): Promise<VerifiedCounter | undefined> {
//     if (counterSettings.globalOff()) return undefined;
//     const id = req.get("x-counter-id");
//     if (!id) return undefined;
//     if (!UUID_RE.test(id)) {
//       throw new CounterError(
//         401,
//         "COUNTER_PROOF_INVALID",
//         "This request could not be verified.",
//       );
//     }

//     const counter = await this.getCounter(id);
//     if (!counter) {
//       throw new CounterError(
//         401,
//         "COUNTER_UNKNOWN",
//         "This computer is not registered. Please activate it again.",
//       );
//     }
//     const policy = await counterSettings.policy(counter.tenantId);
//     if (policy.mode === "off") return undefined; // the company switched it off

//     if (counter.status !== "active") {
//       throw new CounterError(
//         401,
//         "COUNTER_REVOKED",
//         "This computer was removed from your account. It must be activated again before it can be used.",
//       );
//     }

//     const ts = req.get("x-counter-ts") || "";
//     const nonce = req.get("x-counter-nonce") || "";
//     const sig = req.get("x-counter-sig") || "";
//     const tsNum = Number(ts);
//     if (
//       !/^\d{10,16}$/.test(ts) ||
//       !Number.isFinite(tsNum) ||
//       !NONCE_RE.test(nonce) ||
//       !sig
//     ) {
//       throw new CounterError(
//         401,
//         "COUNTER_PROOF_INVALID",
//         "This request could not be verified.",
//       );
//     }
//     const skew = Math.abs(Date.now() - tsNum);
//     if (skew > MAX_SKEW_MS) {
//       throw new CounterError(
//         401,
//         "COUNTER_CLOCK",
//         "The clock on this computer is wrong. Please correct the date and time (Windows settings) and try again.",
//         { serverTime: Date.now() },
//       );
//     }

//     const canonical = canonicalRequest({
//       method: req.method,
//       path: req.originalUrl,
//       ts,
//       nonce,
//       tokenHash: tokenHash(bearer(req)),
//       counterId: counter.id,
//     });
//     if (!verifySignature(counter.publicKey, canonical, sig)) {
//       throw new CounterError(
//         401,
//         "COUNTER_PROOF_INVALID",
//         "This request could not be verified.",
//       );
//     }
//     // only a request whose signature is valid may use up a nonce
//     if (!(await limiter.firstUse(counter.id, nonce, 150))) {
//       throw new CounterError(
//         401,
//         "COUNTER_REPLAY",
//         "This request was already used.",
//       );
//     }

//     this.touch(counter, req);
//     return {
//       id: counter.id,
//       tenantId: counter.tenantId,
//       locationId: counter.locationId,
//       name: counter.name,
//     };
//   }

//   // "last seen", app version and IP - written at most once a minute per counter
//   private touch(counter: Counter, req: Request) {
//     const now = Date.now();
//     const last = lastTouch.get(counter.id) || 0;
//     if (now - last < TOUCH_EVERY_MS) return;
//     if (lastTouch.size > 5000) lastTouch.clear();
//     lastTouch.set(counter.id, now);
//     const v =
//       (req.get("x-app-version") || "").slice(0, 30) || counter.appVersion;
//     Counter.update(
//       {
//         lastSeenAt: new Date(now),
//         lastIp: (req.ip || "").slice(0, 64) || null,
//         appVersion: v,
//       },
//       { where: { id: counter.id } },
//     ).catch((err) => console.error("[counter] last-seen write failed:", err));
//   }

//   // Express middleware, mounted once, early. Always opens the request context.
//   middleware = async (req: Request, _res: Response, next: NextFunction) => {
//     try {
//       const counter = await this.verifyRequest(req);
//       if (counter) (req as any).counter = counter;
//       runWithCounter({ counter }, () => next());
//     } catch (err) {
//       next(err);
//     }
//   };

//   // ---- sign-in ---------------------------------------------------------------

//   // Decides whether this computer may finish THIS person's sign-in and what
//   // kind of session it becomes. Throws when the answer is no.
//   async gateLogin(a: {
//     tenantId: string | null;
//     roleName: string;
//     kioskLocked?: boolean;
//     scopeLevel: string;
//     locationIds: string[];
//     uaClient: "desktop" | "web";
//   }): Promise<{ counter: VerifiedCounter | null; client: "desktop" | "web" }> {
//     const plain = { counter: null, client: a.uaClient };
//     if (counterSettings.globalOff() || isActivationOnly()) return plain;
//     if (!a.tenantId || a.kioskLocked || a.roleName === "platform_admin")
//       return plain;

//     const policy = await counterSettings.policy(a.tenantId);
//     if (policy.mode === "off") return plain;
//     const counter = currentCounter();

//     if (counter) {
//       if (counter.tenantId !== a.tenantId) {
//         throw new CounterError(
//           403,
//           "COUNTER_WRONG_COMPANY",
//           "This computer belongs to another company.",
//         );
//       }
//       const outside =
//         a.scopeLevel === "location" &&
//         !a.locationIds.includes(counter.locationId);
//       if (outside && policy.mode === "enforce") {
//         throw new CounterError(
//           403,
//           "COUNTER_WRONG_BRANCH",
//           "This computer is set up for another branch. Please sign in on a counter of your own branch.",
//         );
//       }
//       return { counter, client: "desktop" };
//     }

//     if (policy.mode === "enforce") {
//       if (a.uaClient === "desktop") {
//         throw new CounterError(
//           403,
//           "COUNTER_NOT_ACTIVATED",
//           "This computer is not activated yet. Ask your manager to activate it.",
//         );
//       }
//       if (a.roleName === "cashier" && !policy.cashierWebLogin) {
//         throw new CounterError(
//           403,
//           "COUNTER_CASHIER_WEB",
//           "Cashier sign-in works only on an activated counter.",
//         );
//       }
//       // a browser is a browser: never granted the desktop perks
//       return { counter: null, client: "web" };
//     }
//     return plain; // monitor: nothing changes
//   }

//   async bindSession(sessionId: string, counterId: string): Promise<void> {
//     try {
//       await SessionCounter.upsert({ sessionId, counterId });
//     } catch (err) {
//       console.error(
//         "[counter] could not link the session to the counter:",
//         err,
//       );
//     }
//   }

//   // ---- every signed-in request -------------------------------------------------

//   // Called by authenticate(). `cid` is the counter id inside the token (only
//   // present for a session opened on a counter).
//   async enforceOnRequest(a: {
//     tenantId: string | null;
//     role: string;
//     kioskLocked?: boolean;
//     cid?: string;
//     sessionClient?: string;
//   }): Promise<void> {
//     if (counterSettings.globalOff() || !a.tenantId) return;
//     if (a.role === "platform_admin" || a.kioskLocked) return;
//     const policy = await counterSettings.policy(a.tenantId);
//     if (policy.mode === "off") return;
//     const proven = currentCounter();

//     if (a.cid) {
//       if (!proven || proven.id !== a.cid) {
//         throw new CounterError(
//           401,
//           "COUNTER_PROOF_REQUIRED",
//           "This sign-in only works on the computer it was opened on. Please sign in again.",
//         );
//       }
//       return;
//     }
//     if (policy.mode !== "enforce") return;
//     // enforce: a desktop (or cashier) session opened BEFORE the switch has no
//     // counter - it must sign in again on an activated computer.
//     if (a.sessionClient === "desktop") {
//       throw new CounterError(
//         401,
//         "COUNTER_NOT_ACTIVATED",
//         "This computer is not activated yet. Ask your manager to activate it, then sign in again.",
//       );
//     }
//     if (a.role === "cashier" && !policy.cashierWebLogin) {
//       throw new CounterError(
//         401,
//         "COUNTER_CASHIER_WEB",
//         "Cashier sign-in works only on an activated counter. Please sign in again.",
//       );
//     }
//   }

//   // ---- ending a counter's sessions -----------------------------------------------

//   async endSessionsOf(counterId: string, by: string | null): Promise<number> {
//     const links = await SessionCounter.findAll({ where: { counterId } });
//     let n = 0;
//     for (const l of links) {
//       try {
//         if (await userSessionService.revoke(l.sessionId, by, "admin")) n++;
//       } catch (err) {
//         console.error("[counter] could not end a session:", err);
//       }
//     }
//     return n;
//   }

//   // Sessions opened on a desktop, with no counter - for the monitor report.
//   async unregisteredDesktopSessions(
//     tenantId: string,
//     sinceDays: number,
//   ): Promise<UserSession[]> {
//     const since = new Date(Date.now() - sinceDays * 24 * 3600_000);
//     const rows = await UserSession.findAll({
//       where: { tenantId, client: "desktop", createdAt: { [Op.gte]: since } },
//       order: [["createdAt", "DESC"]],
//       limit: 500,
//     });
//     if (rows.length === 0) return [];
//     const bound = await SessionCounter.findAll({
//       where: { sessionId: rows.map((r) => r.id) },
//       attributes: ["sessionId"],
//     });
//     const boundSet = new Set(bound.map((b) => b.sessionId));
//     return rows.filter((r) => !boundSet.has(r.id));
//   }

//   _clear() {
//     counterCache.clear();
//     lastTouch.clear();
//   }
// }

// export default new CounterGuardService();

// src/services/counterGuard.service.ts
//
// The "is this a registered counter?" checks, in three places:
//
//   1. verifyRequest()/middleware  - runs on EVERY request. A request from the
//      desktop app carries X-Counter-* headers: the counter's id, a timestamp,
//      a one-time nonce and a signature made with the computer's private key.
//      Requests without those headers cost nothing and behave as before.
//   2. gateLogin()                 - called while a sign-in is being finished.
//      Decides (by the company's mode) whether THIS computer may sign THIS
//      person in, and whether the session counts as a desktop session.
//   3. enforceOnRequest()          - called by authenticate() for every signed
//      in request. A session opened on a counter only works with that counter's
//      signature, so a copied token is useless on any other computer.
//
// Nothing here does anything while the company is "off" or while the global
// switch DEVICE_MAPPING=off is set.
import { NextFunction, Request, Response } from "express";
import { Op } from "sequelize";
import Counter from "../db/models/counter";
import SessionCounter from "../db/models/sessionCounter";
import UserSession from "../db/models/userSession";
import counterSettings from "./counterSettings.service";
import userSessionService from "./userSession.service";
import { CounterError } from "../utils/counterError";
import {
  canonicalRequest,
  tokenHash,
  verifySignature,
} from "../utils/counterCrypto";
import * as limiter from "../utils/counterLimiter";
import {
  VerifiedCounter,
  currentCounter,
  isActivationOnly,
  runWithCounter,
} from "../utils/counterContext";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NONCE_RE = /^[A-Za-z0-9_-]{16,64}$/;
const MAX_SKEW_MS = 60_000;
const COUNTER_CACHE_MS = 5_000; // a revoke is felt within this on other instances
const TOUCH_EVERY_MS = 60_000;

const counterCache = new Map<string, { at: number; row: Counter | null }>();
const lastTouch = new Map<string, number>();

function bearer(req: Request): string | null {
  const h = req.get("authorization");
  return h && h.startsWith("Bearer ") ? h.slice(7) : null;
}

class CounterGuardService {
  async getCounter(id: string): Promise<Counter | null> {
    const hit = counterCache.get(id);
    if (hit && Date.now() - hit.at < COUNTER_CACHE_MS) return hit.row;
    const row = await Counter.findByPk(id);
    if (counterCache.size > 5000) counterCache.clear();
    counterCache.set(id, { at: Date.now(), row });
    return row;
  }

  dropCache(id: string) {
    counterCache.delete(id);
  }

  // Returns the verified counter, or undefined when the request carries no
  // (usable) counter proof. Throws CounterError for a proof that is present
  // but wrong, replayed, expired or from a removed computer.
  async verifyRequest(req: Request): Promise<VerifiedCounter | undefined> {
    if (counterSettings.globalOff()) return undefined;
    const id = req.get("x-counter-id");
    if (!id) return undefined;
    if (!UUID_RE.test(id)) {
      throw new CounterError(
        401,
        "COUNTER_PROOF_INVALID",
        "This request could not be verified.",
      );
    }

    const counter = await this.getCounter(id);
    if (!counter) {
      throw new CounterError(
        401,
        "COUNTER_UNKNOWN",
        "This computer is not registered. Please activate it again.",
      );
    }
    const policy = await counterSettings.policy(counter.tenantId);
    if (policy.mode === "off") return undefined; // the company switched it off

    if (counter.status !== "active") {
      throw new CounterError(
        401,
        "COUNTER_REVOKED",
        "This computer was removed from your account. It must be activated again before it can be used.",
      );
    }

    const ts = req.get("x-counter-ts") || "";
    const nonce = req.get("x-counter-nonce") || "";
    const sig = req.get("x-counter-sig") || "";
    const tsNum = Number(ts);
    if (
      !/^\d{10,16}$/.test(ts) ||
      !Number.isFinite(tsNum) ||
      !NONCE_RE.test(nonce) ||
      !sig
    ) {
      throw new CounterError(
        401,
        "COUNTER_PROOF_INVALID",
        "This request could not be verified.",
      );
    }
    const skew = Math.abs(Date.now() - tsNum);
    if (skew > MAX_SKEW_MS) {
      throw new CounterError(
        401,
        "COUNTER_CLOCK",
        "The clock on this computer is wrong. Please correct the date and time (Windows settings) and try again.",
        { serverTime: Date.now() },
      );
    }

    const canonical = canonicalRequest({
      method: req.method,
      path: req.originalUrl,
      ts,
      nonce,
      tokenHash: tokenHash(bearer(req)),
      counterId: counter.id,
    });
    if (!verifySignature(counter.publicKey, canonical, sig)) {
      throw new CounterError(
        401,
        "COUNTER_PROOF_INVALID",
        "This request could not be verified.",
      );
    }
    // only a request whose signature is valid may use up a nonce
    if (!(await limiter.firstUse(counter.id, nonce, 150))) {
      throw new CounterError(
        401,
        "COUNTER_REPLAY",
        "This request was already used.",
      );
    }

    this.touch(counter, req);
    return {
      id: counter.id,
      tenantId: counter.tenantId,
      locationId: counter.locationId,
      name: counter.name,
    };
  }

  // "last seen", app version and IP - written at most once a minute per counter
  private touch(counter: Counter, req: Request) {
    const now = Date.now();
    const last = lastTouch.get(counter.id) || 0;
    if (now - last < TOUCH_EVERY_MS) return;
    if (lastTouch.size > 5000) lastTouch.clear();
    lastTouch.set(counter.id, now);
    const v =
      (req.get("x-app-version") || "").slice(0, 30) || counter.appVersion;
    Counter.update(
      {
        lastSeenAt: new Date(now),
        lastIp: (req.ip || "").slice(0, 64) || null,
        appVersion: v,
      },
      { where: { id: counter.id } },
    ).catch((err) => console.error("[counter] last-seen write failed:", err));
  }

  // Express middleware, mounted once, early. Always opens the request context.
  middleware = async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const counter = await this.verifyRequest(req);
      if (counter) (req as any).counter = counter;
      runWithCounter({ counter }, () => next());
    } catch (err) {
      next(err);
    }
  };

  // ---- sign-in ---------------------------------------------------------------

  // Decides whether this computer may finish THIS person's sign-in and what
  // kind of session it becomes. Throws when the answer is no.
  async gateLogin(a: {
    tenantId: string | null;
    roleName: string;
    kioskLocked?: boolean;
    scopeLevel: string;
    locationIds: string[];
    uaClient: "desktop" | "web";
  }): Promise<{ counter: VerifiedCounter | null; client: "desktop" | "web" }> {
    const plain = { counter: null, client: a.uaClient };
    if (counterSettings.globalOff() || isActivationOnly()) return plain;
    if (!a.tenantId || a.kioskLocked || a.roleName === "platform_admin")
      return plain;

    // A computer that proved it is registered to company A is for company A's
    // staff only. This is checked BEFORE looking at the signing-in person's own
    // company setting: otherwise a company that has the feature switched off
    // could sign in on another company's counter.
    const counter = currentCounter();
    if (counter && counter.tenantId !== a.tenantId) {
      throw new CounterError(
        403,
        "COUNTER_WRONG_COMPANY",
        "This computer belongs to another company.",
      );
    }

    const policy = await counterSettings.policy(a.tenantId);
    if (policy.mode === "off") return plain;

    if (counter) {
      const outside =
        a.scopeLevel === "location" &&
        !a.locationIds.includes(counter.locationId);
      if (outside && policy.mode === "enforce") {
        throw new CounterError(
          403,
          "COUNTER_WRONG_BRANCH",
          "This computer is set up for another branch. Please sign in on a counter of your own branch.",
        );
      }
      return { counter, client: "desktop" };
    }

    if (policy.mode === "enforce") {
      if (a.uaClient === "desktop") {
        throw new CounterError(
          403,
          "COUNTER_NOT_ACTIVATED",
          "This computer is not activated yet. Ask your manager to activate it.",
        );
      }
      if (a.roleName === "cashier" && !policy.cashierWebLogin) {
        throw new CounterError(
          403,
          "COUNTER_CASHIER_WEB",
          "Cashier sign-in works only on an activated counter.",
        );
      }
      // a browser is a browser: never granted the desktop perks
      return { counter: null, client: "web" };
    }
    return plain; // monitor: nothing changes
  }

  async bindSession(sessionId: string, counterId: string): Promise<void> {
    try {
      await SessionCounter.upsert({ sessionId, counterId });
    } catch (err) {
      console.error(
        "[counter] could not link the session to the counter:",
        err,
      );
    }
  }

  // ---- every signed-in request -------------------------------------------------

  // Called by authenticate(). `cid` is the counter id inside the token (only
  // present for a session opened on a counter).
  async enforceOnRequest(a: {
    tenantId: string | null;
    role: string;
    kioskLocked?: boolean;
    cid?: string;
    sessionClient?: string;
  }): Promise<void> {
    if (counterSettings.globalOff() || !a.tenantId) return;
    if (a.role === "platform_admin" || a.kioskLocked) return;
    const policy = await counterSettings.policy(a.tenantId);
    if (policy.mode === "off") return;
    const proven = currentCounter();

    if (a.cid) {
      if (!proven || proven.id !== a.cid) {
        throw new CounterError(
          401,
          "COUNTER_PROOF_REQUIRED",
          "This sign-in only works on the computer it was opened on. Please sign in again.",
        );
      }
      return;
    }
    if (policy.mode !== "enforce") return;
    // enforce: a desktop (or cashier) session opened BEFORE the switch has no
    // counter - it must sign in again on an activated computer.
    if (a.sessionClient === "desktop") {
      throw new CounterError(
        401,
        "COUNTER_NOT_ACTIVATED",
        "This computer is not activated yet. Ask your manager to activate it, then sign in again.",
      );
    }
    if (a.role === "cashier" && !policy.cashierWebLogin) {
      throw new CounterError(
        401,
        "COUNTER_CASHIER_WEB",
        "Cashier sign-in works only on an activated counter. Please sign in again.",
      );
    }
  }

  // ---- ending a counter's sessions -----------------------------------------------

  async endSessionsOf(counterId: string, by: string | null): Promise<number> {
    const links = await SessionCounter.findAll({ where: { counterId } });
    let n = 0;
    for (const l of links) {
      try {
        if (await userSessionService.revoke(l.sessionId, by, "admin")) n++;
      } catch (err) {
        console.error("[counter] could not end a session:", err);
      }
    }
    return n;
  }

  // Sessions opened on a desktop, with no counter - for the monitor report.
  async unregisteredDesktopSessions(
    tenantId: string,
    sinceDays: number,
  ): Promise<UserSession[]> {
    const since = new Date(Date.now() - sinceDays * 24 * 3600_000);
    const rows = await UserSession.findAll({
      where: { tenantId, client: "desktop", createdAt: { [Op.gte]: since } },
      order: [["createdAt", "DESC"]],
      limit: 500,
    });
    if (rows.length === 0) return [];
    const bound = await SessionCounter.findAll({
      where: { sessionId: rows.map((r) => r.id) },
      attributes: ["sessionId"],
    });
    const boundSet = new Set(bound.map((b) => b.sessionId));
    return rows.filter((r) => !boundSet.has(r.id));
  }

  _clear() {
    counterCache.clear();
    lastTouch.clear();
  }
}

export default new CounterGuardService();

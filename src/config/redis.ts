// import Redis from "ioredis";

// // Same client, same code, in WSL and on Railway - Railway's Redis
// // plugin injects REDIS_URL into the app's environment automatically
// // the moment you attach it to this service, no other config needed.
// // Locally (WSL), set REDIS_URL in your .env, or this falls back to
// // the default local Redis address.
// const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

// const redis = new Redis(REDIS_URL, {
//   // Keeps the app usable even if Redis is briefly unreachable -
//   // callers (otpStore.service.ts) catch connection errors and fall
//   // back to MySQL rather than the whole request hanging.
//   maxRetriesPerRequest: 2,
//   retryStrategy: (times) => Math.min(times * 200, 2000),
//   lazyConnect: false,
// });

// redis.on("error", (err) => {
//   // eslint-disable-next-line no-console
//   console.error("[redis] connection error:", err.message);
// });

// redis.on("connect", () => {
//   // eslint-disable-next-line no-console
//   console.log("[redis] connected");
// });

// export default redis;

import Redis from "ioredis";

// Same client, same code, in WSL and on Railway - Railway's Redis
// plugin injects REDIS_URL into the app's environment automatically
// the moment you attach it to this service, no other config needed.
// Locally (WSL), set REDIS_URL in your .env, or this falls back to
// the default local Redis address.
const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

const redis = new Redis(REDIS_URL, {
  // Keeps the app usable even if Redis is briefly unreachable -
  // callers (otpStore.service.ts) catch connection errors and fall
  // back to MySQL rather than the whole request hanging.
  maxRetriesPerRequest: 2,
  retryStrategy: (times) => Math.min(times * 200, 2000),
  lazyConnect: false,

  // NEW - a single Redis command that does not answer within 700 ms now
  // fails (and the caller's existing try/catch falls back to the database)
  // instead of waiting. The reader device only waits ~3 s for a reply, so a
  // slow Redis must never be allowed to eat that whole budget.
  commandTimeout: 700,
  // NEW - give up on a connection attempt after 5 s instead of the long default.
  connectTimeout: 5000,
});

redis.on("error", (err) => {
  // eslint-disable-next-line no-console
  console.error("[redis] connection error:", err.message);
});

redis.on("connect", () => {
  // eslint-disable-next-line no-console
  console.log("[redis] connected");
});

export default redis;

// scripts/gen-request.js — run with: node scripts/gen-request.js <EVENT_NAME>
// Deliberately plain JS, deliberately outside src/ - this is a manual test
// tool, not application code, and should never be type-checked or built.
const crypto = require("crypto");

const APIKEY = "test-api-key-123456"; // must exactly match devices.secret_key
const DEVICE_ID = "TESTDEV01";
const CARD_NO = "TESTCARD01";
// const BASE_URL =
//   "https://gameonindiapos-production.up.railway.app/api/v1/reader-gateway";
const BASE_URL = "http://localhost:3001/api/v1/reader-gateway";

function buildSignSource(fields, apiKey) {
  const sorted = Object.keys(fields)
    .filter((k) => fields[k] !== undefined && fields[k] !== null)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("&");
  return `${sorted}&key=${apiKey}`;
}

function sha1Lower(input) {
  return crypto.createHash("sha1").update(input).digest("hex").toLowerCase();
}

const eventName = process.argv[2];
if (!eventName) {
  console.error("Usage: node scripts/gen-request.js <EVENT_NAME>");
  console.error(
    "Events: DEV_INFO, GET_BPARAM, CARD_SWIPE, CONFIRM_PLAY, WIN_TICKETS, SAVE_TICKET",
  );
  process.exit(1);
}

const requestId = Date.now();

let pkg;
switch (eventName) {
  case "DEV_INFO":
    pkg = {
      deviceId: DEVICE_ID,
      macAddress: "AA:BB:CC:DD:EE:FF",
      deviceType: "T10P",
      softVersion: "1.002",
      machineNo: "01",
    };
    break;
  case "GET_BPARAM":
    pkg = { deviceId: DEVICE_ID, machineNo: "01" };
    break;
  case "CARD_SWIPE":
    pkg = {
      deviceId: DEVICE_ID,
      cardNo: CARD_NO,
      requestId,
      requestTime: new Date().toISOString(),
    };
    break;
  case "CONFIRM_PLAY":
    pkg = {
      deviceId: DEVICE_ID,
      cardNo: CARD_NO,
      requestId,
      requestTime: new Date().toISOString(),
      gameStatus: "0",
    };
    break;
  case "WIN_TICKETS":
    pkg = {
      deviceId: DEVICE_ID,
      cardNo: CARD_NO,
      requestId,
      requestTime: new Date().toISOString(),
      ticketsWon: 25,
      ticketType: 0,
    };
    break;
  case "SAVE_TICKET":
    pkg = { deviceId: DEVICE_ID, value: 50, cardNo: CARD_NO, comment: "" };
    break;
  default:
    console.error(`Unknown event: ${eventName}`);
    process.exit(1);
}

const timestamp = Date.now();
const sign = sha1Lower(buildSignSource({ ...pkg, timestamp }, APIKEY));
const body = { package: pkg, timestamp, sign };

console.log("\n--- Request body ---");
console.log(JSON.stringify(body, null, 2));

console.log("\n--- curl command (copy this whole thing) ---");
console.log(
  `curl -X POST "${BASE_URL}?eventName=${eventName}" -H "Content-Type: application/json" -d '${JSON.stringify(body)}'`,
);

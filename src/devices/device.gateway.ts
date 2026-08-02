/**
 * Device gateway - the real integration point between GameOn and the
 * arcade hardware's MQTT broker. Right now points at your TEST broker
 * (port 1884) - once proven, the only change needed for the real
 * cutover is MQTT_BROKER_URL in .env, nothing in this file.
 *
 * Run standalone for testing: npx ts-node src/devices/deviceGateway.ts
 */
import mqtt from "mqtt";

const BROKER_URL = process.env.MQTT_BROKER_URL || "mqtt://localhost:1884";

const client = mqtt.connect(BROKER_URL);

client.on("connect", () => {
  console.log(`Connected to MQTT broker at ${BROKER_URL}`);
  // "#" is MQTT's wildcard for "every topic" - while testing, we want
  // to see EVERYTHING, not guess at specific topic names in advance.
  client.subscribe("#", (err) => {
    if (err) console.error("Subscribe failed:", err);
    else console.log("Subscribed to all topics (#) - waiting for messages...");
  });
});

client.on("message", (topic, payload) => {
  const raw = payload.toString();
  console.log(`\n[${new Date().toISOString()}]`);
  console.log(`  Topic:   ${topic}`);
  console.log(`  Payload (raw): ${raw}`);

  // The real devices send hex-pair-encoded ASCII (e.g. "2a30316423"
  // decodes to "*01d#") - decode it automatically if it looks like hex.
  if (/^[0-9a-fA-F]+$/.test(raw) && raw.length % 2 === 0) {
    const decoded = raw
      .match(/.{2}/g)!
      .map((byte) => String.fromCharCode(parseInt(byte, 16)))
      .join("");
    console.log(`  Payload (decoded): ${decoded}`);
  }

  const macMatch = topic.match(/^I([0-9A-F:]{17})$/i);
  if (macMatch) {
    console.log(`  -> This is a device topic, MAC: ${macMatch[1]}`);
  }
});

client.on("error", (err) => {
  console.error("MQTT connection error:", err.message);
});

// Publishing a test command - proves this code can send, not just
// receive. Only fires once, 3 seconds after connecting, so you can
// watch it arrive in a separate mosquitto_sub window.
setTimeout(() => {
  client.publish("test/from-nodejs", "hello from the GameOn backend");
  console.log("\nPublished a test message to test/from-nodejs");
}, 3000);

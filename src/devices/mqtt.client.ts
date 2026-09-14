// /**
//  * Single shared MQTT connection for the whole app - both the main
//  * Express server (so API endpoints like "Sync" can publish) and the
//  * standalone deviceGateway.ts test script import THIS, instead of each
//  * opening their own separate connection to the broker.
//  */
// import mqtt, { MqttClient } from "mqtt";
// import deviceService from "../services/device.service";

// const BROKER_URL = process.env.MQTT_BROKER_URL || "mqtt://localhost:1884";

// let client: MqttClient | null = null;

// export function getMqttClient(): MqttClient {
//   if (client) return client;

//   client = mqtt.connect(BROKER_URL);

//   client.on("connect", () => {
//     console.log(`[MQTT] Connected to broker at ${BROKER_URL}`);
//     client!.subscribe("#", (err) => {
//       if (err) console.error("[MQTT] Subscribe failed:", err);
//       else console.log("[MQTT] Subscribed to all topics");
//     });
//   });

//   client.on("message", (topic, payload) => {
//     deviceService
//       .handleIncomingMessage(topic, payload.toString())
//       .catch((err) => {
//         console.error("[MQTT] Error handling message:", err);
//       });
//   });

//   client.on("error", (err) => {
//     console.error("[MQTT] Connection error:", err.message);
//   });

//   return client;
// }

import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "GameOn India API",
      version: "1.0.0",
      description: "POS and device integration API for GameOn India",
    },
    servers: [
      { url: "http://localhost:3001/api/v1", description: "Local development" },
      {
        url: "https://gameonindiapos-production.up.railway.app/api/v1",
        description: "Live (Railway)",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Staff login token, used for admin/cashier endpoints",
        },
        deviceApiKey: {
          type: "apiKey",
          in: "header",
          name: "X-Device-Api-Key",
          description:
            "Per-device key, used for external hardware integration endpoints",
        },
      },
    },
  },
  // Glob pattern - swagger-jsdoc scans every file matching this and pulls
  // out any comment block starting with "@openapi" to build the spec.
  apis: ["./src/routers/**/*.ts", "./src/routes/**/*.ts"],
};

export const swaggerSpec = swaggerJsdoc(options);

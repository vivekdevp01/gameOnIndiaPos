// // export {};

// // declare global {
// //   namespace Express {
// //     interface Request {
// //       user?: {
// //         id: string;
// //         tenantId: string | null;
// //         role:
// //           | "platform_admin"
// //           | "tenant_super_admin"
// //           | "location_admin"
// //           | "cashier";
// //         scopeLevel: "platform" | "tenant" | "location";
// //         locationIds: string[];
// //         kioskLocked?: boolean; // NEW
// //       };
// //     }
// //   }
// // }

// import type { RoleKey } from "../../constants/roles.registry";

// export {};

// declare global {
//   namespace Express {
//     interface Request {
//       user?: {
//         id: string;
//         tenantId: string | null;
//         role: RoleKey;
//         scopeLevel: "platform" | "tenant" | "location";
//         locationIds: string[];
//         kioskLocked?: boolean; // NEW
//       };
//     }
//   }
// }

// export {};

// declare global {
//   namespace Express {
//     interface Request {
//       user?: {
//         id: string;
//         tenantId: string | null;
//         role:
//           | "platform_admin"
//           | "tenant_super_admin"
//           | "location_admin"
//           | "cashier";
//         scopeLevel: "platform" | "tenant" | "location";
//         locationIds: string[];
//         kioskLocked?: boolean; // NEW
//       };
//     }
//   }
// }

import type { RoleKey } from "../../constants/roles.registry";

export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        tenantId: string | null;
        role: RoleKey;
        scopeLevel: "platform" | "tenant" | "location";
        locationIds: string[];
        kioskLocked?: boolean; // NEW
        sessionId?: string; // NEW (sessions)
      };
    }
  }
}

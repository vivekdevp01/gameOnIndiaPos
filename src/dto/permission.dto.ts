// import { z } from "zod";
// import { EDITABLE_ROLES } from "../constants/permissions.catalog";

// export const updatePermissionsMatrixSchema = z.object({
//   role: z.enum(EDITABLE_ROLES, {
//     message: `role must be one of: ${EDITABLE_ROLES.join(", ")}`,
//   }),
//   permissions: z.array(z.string()),
// });

// export type UpdatePermissionsMatrixDTO = z.infer<
//   typeof updatePermissionsMatrixSchema
// >;

import { z } from "zod";
import { EDITABLE_ROLES } from "../constants/permissions.catalog";

export const updatePermissionsMatrixSchema = z.object({
  role: z.enum(EDITABLE_ROLES, {
    message: `role must be one of: ${EDITABLE_ROLES.join(", ")}`,
  }),
  permissions: z.array(z.string()),
});

export type UpdatePermissionsMatrixDTO = z.infer<
  typeof updatePermissionsMatrixSchema
>;

// Phase 1C - per-person overrides: permissions added on top of the role
// ("grants") and permissions taken away from it ("denies").
export const updateUserPermissionsSchema = z.object({
  grants: z.array(z.string().min(1).max(100)).max(200).default([]),
  denies: z.array(z.string().min(1).max(100)).max(200).default([]),
});

export type UpdateUserPermissionsDTO = z.infer<
  typeof updateUserPermissionsSchema
>;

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

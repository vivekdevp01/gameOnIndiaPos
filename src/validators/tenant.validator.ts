// Single source of truth for the shape lives in dto/tenant.dto.ts, since the
// service layer's TypeScript types (CreateTenantDTO/UpdateTenantDTO) are
// inferred from these same schemas. Re-exporting here just gives the route
// layer a validators/ path to import from, matching your existing convention.
export { createTenantSchema, updateTenantSchema } from "../dto/tenant.dto";
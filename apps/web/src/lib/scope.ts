import type { UserRole } from "./schema";

/**
 * Role-based scope helpers. `platform_*` roles see everything across all tenants;
 * `tenant_*` roles only see what's in the tenants they're members of (via
 * user_tenants).
 *
 * This is intentionally a separate module — query files import it instead of
 * reimplementing the check inline. If you switch to RLS later, this is also
 * the file that translates app roles into PG roles.
 */
const PLATFORM_ROLES: ReadonlySet<UserRole> = new Set([
  "platform_admin",
  "platform_operator",
]);

export function isPlatformRole(role: UserRole): boolean {
  return PLATFORM_ROLES.has(role);
}

export function canWrite(role: UserRole): boolean {
  return role === "platform_admin" || role === "tenant_admin";
}

/**
 * Helper for building a query filter:
 *   const filter = scopeFilter(session);
 *   db.select().from(tickets).where(filter ? eq(tickets.tenantId, filter.tenantId) : undefined)
 *
 * Returns null when the caller is a platform_* role (i.e. no filter at all).
 */
export function scopeFilter(
  role: UserRole,
  tenantIds: readonly string[],
): { tenantIds: readonly string[] } | null {
  if (isPlatformRole(role)) return null;
  return { tenantIds };
}

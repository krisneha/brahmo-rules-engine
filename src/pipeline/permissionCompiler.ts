import type { PermissionLookup, User, UserRole } from "@/lib/types";

const MAX_LEVEL = 15;

/**
 * Compile permissions once per session into O(1) lookup by hierarchy level.
 *
 * VIEWER: can_read levels >= ceiling, can_write nothing
 * EDITOR: can_read levels >= ceiling, can_write levels >= write_ceiling
 * HOD: can_read all levels, can_write levels >= ceiling
 * ADMIN: can_read and can_write all levels
 * QUALITY: same read/write pattern as EDITOR
 * AUDITOR: read-only at levels >= ceiling (profile-driven clearance)
 */
export function compilePermissions(user: User): PermissionLookup {
  const lookup: PermissionLookup = {};

  for (let level = 1; level <= MAX_LEVEL; level++) {
    lookup[level] = getPermissionForLevel(user, level);
  }

  return lookup;
}

function getPermissionForLevel(
  user: User,
  level: number
): { can_read: boolean; can_write: boolean } {
  const role = user.role as UserRole;

  switch (role) {
    case "VIEWER":
      return {
        can_read: level >= user.ceiling_level,
        can_write: false,
      };
    case "EDITOR":
      return {
        can_read: level >= user.ceiling_level,
        can_write:
          user.write_ceiling !== null && level >= user.write_ceiling,
      };
    case "HOD":
      return {
        can_read: true,
        can_write: level >= user.ceiling_level,
      };
    case "ADMIN":
      return {
        can_read: true,
        can_write: true,
      };
    case "QUALITY":
      return {
        can_read: level >= user.ceiling_level,
        can_write:
          user.write_ceiling !== null && level >= user.write_ceiling,
      };
    case "AUDITOR":
      return {
        can_read: level >= user.ceiling_level,
        can_write: false,
      };
    default:
      return { can_read: false, can_write: false };
  }
}

/** O(1) permission check for a node's hierarchy level */
export function canReadLevel(
  permissions: PermissionLookup,
  hierarchyLevel: number
): boolean {
  const entry = permissions[hierarchyLevel];
  return entry?.can_read ?? false;
}

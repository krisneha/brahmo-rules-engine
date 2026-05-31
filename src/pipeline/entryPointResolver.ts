import type { HierarchyLevel, User } from "@/lib/types";

/**
 * Resolve the DAG starting node based on user role and department.
 */
export function resolveEntryPoint(
  user: User,
  hierarchyLevels: HierarchyLevel[]
): string | null {
  const orgLevels = hierarchyLevels.filter((h) => h.org_id === user.org_id);

  if (user.role === "ADMIN" || user.department === "admin") {
    return orgLevels.find((h) => h.level_number === 1)?.id ?? null;
  }

  if (user.role === "HOD") {
    const deptLevels = orgLevels.filter(
      (h) => h.department === user.department && h.level_number >= user.ceiling_level
    );
    if (deptLevels.length > 0) {
      return deptLevels.reduce((best, h) =>
        h.level_number < best.level_number ? h : best
      ).id;
    }
  }

  const exactMatch = orgLevels.find(
    (h) =>
      h.department === user.department &&
      h.level_number === user.ceiling_level
  );
  if (exactMatch) {
    return exactMatch.id;
  }

  const deptLevels = orgLevels.filter(
    (h) =>
      h.department === user.department &&
      h.level_number >= user.ceiling_level
  );
  if (deptLevels.length > 0) {
    return deptLevels.reduce((best, h) =>
      h.level_number < best.level_number ? h : best
    ).id;
  }

  if (user.department === "quality" || user.department === "pharmacy") {
    return (
      orgLevels.find((h) => h.id === "HL-GLOBAL")?.id ??
      orgLevels.find((h) => h.level_number === 1)?.id ??
      null
    );
  }

  return orgLevels.find((h) => h.level_number === 1)?.id ?? null;
}

export function getLevelName(
  levelId: string,
  hierarchyLevels: HierarchyLevel[]
): string {
  return hierarchyLevels.find((h) => h.id === levelId)?.level_name ?? levelId;
}

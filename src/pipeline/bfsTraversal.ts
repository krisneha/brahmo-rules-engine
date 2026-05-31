import type { BfsResult, HierarchyLevel } from "@/lib/types";

export interface BfsOptions {
  /** Restrict downward expansion to this department (null = structural only) */
  department?: string;
  /** ADMIN: include all department branches when expanding down */
  includeAllDepartments?: boolean;
}

function canIncludeChild(
  child: HierarchyLevel,
  options: BfsOptions
): boolean {
  if (options.includeAllDepartments) return true;
  if (child.department === null) return true;
  return child.department === options.department;
}

/**
 * Upward BFS through the hierarchy DAG from the entry point, then expand
 * downward within the user's department branch.
 * FIFO queues, visited set, multi-parent support.
 */
export function bfsTraversal(
  entryPointId: string,
  hierarchyLevels: HierarchyLevel[],
  options: BfsOptions = {}
): BfsResult {
  const levelById = new Map(hierarchyLevels.map((h) => [h.id, h]));
  const reachableLevelIds = new Set<string>();
  const distanceMap = new Map<string, number>();

  const upQueue: Array<{ id: string; distance: number }> = [];
  const visited = new Set<string>();

  upQueue.push({ id: entryPointId, distance: 0 });
  visited.add(entryPointId);

  while (upQueue.length > 0) {
    const current = upQueue.shift()!;
    reachableLevelIds.add(current.id);
    distanceMap.set(current.id, current.distance);

    const level = levelById.get(current.id);
    if (!level) continue;

    for (const parentId of level.parent_ids) {
      if (visited.has(parentId)) continue;
      visited.add(parentId);
      upQueue.push({ id: parentId, distance: current.distance + 1 });
    }
  }

  const downQueue = [...reachableLevelIds];
  while (downQueue.length > 0) {
    const parentId = downQueue.shift()!;
    const parentDistance = distanceMap.get(parentId) ?? 0;

    for (const level of hierarchyLevels) {
      if (!level.parent_ids.includes(parentId)) continue;
      if (!canIncludeChild(level, options)) continue;
      if (visited.has(level.id)) continue;
      visited.add(level.id);
      reachableLevelIds.add(level.id);
      distanceMap.set(level.id, parentDistance + 1);
      downQueue.push(level.id);
    }
  }

  return { reachableLevelIds, distanceMap };
}
